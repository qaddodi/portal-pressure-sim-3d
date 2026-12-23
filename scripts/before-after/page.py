#!/usr/bin/env python3
"""Compare the pictures of two builds and write the before and after page's data (docs/before-after.md). Needs Pillow.

  python3 scripts/before-after/page.py --store <dir> --new <capture dir> --sha <commit> [--main <capture dir> --main-sha <commit>]
      [--confirm <capture dir>] [--subjects <file of commit subjects>]

First run without --confirm lists the doubtful slides in <store>/confirm.txt and writes nothing else. Take those again,
then run with --confirm: a difference must be there both times to count, so animation and chance are left out.
"""
import argparse, base64, collections, concurrent.futures, datetime, itertools, json, pathlib, re, shutil, tempfile, zoneinfo
from PIL import Image, ImageChops, ImageDraw, ImageFilter

WIDTH, QUALITY = 560, 70
STRONG, STRONG_PIXELS = 40, 220      # a clear change in one place (a digit, a label)
SOFT, SOFT_PIXELS = 12, 3000         # a faint change over a large area (a tint, a shadow)
KEEP_UPDATES = 8
KEEP_BYTES = 220e6                   # one version of the artifact holds 256 MiB, so old pushes are dropped before that
READS = 2                            # how the words were read; two readings of different kinds are never compared
EDGE, FAINT = 70, 18
MOVED_PIXELS = 900                   # outlines that came or went outside the title and the bar: something moved, not only changed colour
EVERYWHERE = 0.6                     # a change to the title or the bar on this share of the slides is shown once
SHARED = 0.25                        # a line that went or came on this share of the slides is shown once, not counted against each
PLACES = {'title': 'Card titles', 'bar': 'The bottom bar: pressure key and slide count'}
ORDER = {'new': 0, 'gone': 0, 'words': 1, 'figure': 2, 'numbers': 3, 'same': 4}


def manifest(folder):
    out = {}
    for f in sorted(pathlib.Path(folder).glob('manifest-*.json')):
        out.update(json.loads(f.read_text()))
    return out


def shrink(src, dst):
    im = Image.open(src).convert('RGB')
    im = im.resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS)
    im.save(dst, 'WEBP', quality=QUALITY, method=4)


def take(folder, into):
    """One capture folder as a stored set: small pictures and one record a slide."""
    into.mkdir(parents=True, exist_ok=True)
    recs = {}
    for key, rec in manifest(folder).items():
        png = pathlib.Path(folder) / f'{key}.png'
        if rec.get('ok') and png.exists():
            shrink(png, into / f'{key}.webp')
        else:
            rec = {**rec, 'ok': False}
        recs[key] = {**rec, 'reads': READS if 'places' in rec else rec.get('reads')}
    return recs


def lines(words):
    return [ln.strip() for ln in words.split('\n') if ln.strip()]


def words_change(a, b):
    """The lines that went and came, or None when the same words are on screen (wherever they moved)."""
    bare_lines = lambda words: {''.join(x.split()): x for x in lines(words)}                  # spacing alone is not a change
    la, lb = bare_lines(a), bare_lines(b)
    ca, cb = (collections.Counter(''.join(x.split()) for x in lines(w)) for w in (a, b))
    gone, came = [la[k] for k in (ca - cb).elements()], [lb[k] for k in (cb - ca).elements()]
    return (gone, came) if gone or came else None


def bare(xs):
    return collections.Counter(w for x in xs for w in re.sub(r'[\d.,:≥≤<>+−–-]+', ' ', x).split())


def kind_of(f):
    """'words', 'numbers', or for a slide whose own lines did not change, 'figure' or 'same'."""
    if f.get('gone') or f.get('came'):
        if bare(f['gone']) != bare(f['came']):
            return 'words'
        return 'figure' if f['moved'] else 'numbers'
    return 'figure' if f['moved'] else 'same'


def mask_of(pa, pb, level):
    d = ImageChops.difference(Image.open(pa).convert('RGB'), Image.open(pb).convert('RGB'))
    r, g, b = d.split()
    return ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 255 if v > level else 0)


def boxes_of(mask, cell=20):
    """Rough outlines of the changed places, as parts of the picture's width and height."""
    w, h = mask.size
    small = mask.resize((max(1, w // cell), max(1, h // cell)), Image.BOX).point(lambda v: 255 if v > 3 else 0)
    sw, sh = small.size
    px, seen, out = small.load(), set(), []
    for y in range(sh):
        for x in range(sw):
            if not px[x, y] or (x, y) in seen:
                continue
            stack, x0, y0, x1, y1 = [(x, y)], x, y, x, y
            seen.add((x, y))
            while stack:
                cx, cy = stack.pop()
                x0, y0, x1, y1 = min(x0, cx), min(y0, cy), max(x1, cx), max(y1, cy)
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        n = (cx + dx, cy + dy)
                        if 0 <= n[0] < sw and 0 <= n[1] < sh and n not in seen and px[n]:
                            seen.add(n)
                            stack.append(n)
            out.append((x0 / sw, y0 / sh, (x1 + 1) / sw, (y1 + 1) / sh))
    out.sort(key=lambda b: (b[2] - b[0]) * (b[3] - b[1]), reverse=True)
    if sum((b[2] - b[0]) * (b[3] - b[1]) for b in out) > 0.45:
        return []                    # most of the screen differs: outlines would say nothing
    return [[round(v, 4) for v in b] for b in out[:8]]


def pixel_box(box, size, pad=4):
    w, h = size
    return (max(0, int(box[0] * w) - pad), max(0, int(box[1] * h) - pad), min(w, int(box[2] * w) + pad), min(h, int(box[3] * h) + pad))


def outlines(path):
    """A picture's clear outlines, and every outline down to the faint ones, widened by two pixels."""
    edges = Image.open(path).convert('L').filter(ImageFilter.FIND_EDGES)
    return edges.point(lambda v: 255 if v > EDGE else 0), edges.point(lambda v: 255 if v > FAINT else 0).filter(ImageFilter.MaxFilter(5))


def moved_pixels(pa, pb, masked):
    """Clear outlines in one picture with not even a faint one near them in the other, outside the masked boxes: a change of shape or place, not of colour."""
    (clear_a, near_a), (clear_b, near_b) = outlines(pa), outlines(pb)
    both = ImageChops.lighter(ImageChops.subtract(clear_a, near_b), ImageChops.subtract(clear_b, near_a))
    draw = ImageDraw.Draw(both)
    for box in masked:
        draw.rectangle(pixel_box(box, both.size), fill=0)
    return both.histogram()[255]


def compare(key, a, b, dir_a, dir_b):
    """What differs between two records of one slide, or None."""
    if a is None:
        return {'why': 'new'}
    if b is None:
        return {'why': 'gone'}
    if not a['ok'] or not b['ok']:
        return None
    words = words_change(a['words'], b['words']) if a.get('reads') == b.get('reads') == READS else None
    pa, pb = dir_a / f'{key}.webp', dir_b / f'{key}.webp'
    moving = a.get('moving') or b.get('moving')
    strong = soft = moved = 0
    places = []
    same_size = Image.open(pa).size == Image.open(pb).size
    if not moving and same_size:
        change = mask_of(pa, pb, STRONG)
        strong = change.histogram()[255]
        soft = mask_of(pa, pb, SOFT).histogram()[255]
        both = [r['places'] for r in (a, b) if r.get('places')]
        for name in PLACES:
            boxes = [p[name] for p in both if name in p]
            if boxes and any(change.crop(pixel_box(x, change.size)).histogram()[255] >= 40 for x in boxes):
                places.append(name)
        # (the pressure key stands beside the bar, so the bar's whole row is set aside)
        moved = moved_pixels(pa, pb, [[0, x[1], 1, x[3]] if name == 'bar' else x for p in both for name, x in p.items()])
    looks = not moving and (not same_size or strong >= STRONG_PIXELS or soft >= SOFT_PIXELS)
    if not words and not looks:
        return None
    found = {'size': soft, 'places': places, 'moved': moved >= MOVED_PIXELS or not same_size, 'gone': [], 'came': []}
    if words:
        found['gone'], found['came'] = words
    if looks and same_size:
        found['boxes'] = boxes_of(mask_of(pa, pb, STRONG if strong >= STRONG_PIXELS else SOFT))
    found['why'] = kind_of(found)
    return found


def differences(before, after, dir_before, dir_after):
    keys = list(after) + [k for k in before if k not in after]
    with concurrent.futures.ProcessPoolExecutor() as pool:
        every = pool.map(compare, keys, [before.get(k) for k in keys], [after.get(k) for k in keys], itertools.repeat(dir_before), itertools.repeat(dir_after), chunksize=8)
        return {key: found for key, found in zip(keys, every) if found}


def lift_shared(found):
    """Takes out of each slide the lines that went or came on many slides, and returns them to be shown once."""
    changed = [f for f in found.values() if 'gone' in f]
    least = max(10, SHARED * len(found))
    shared = {}
    for side in ('gone', 'came'):
        count = collections.Counter(line for f in changed for line in set(f[side]))
        shared[side] = [line for line, n in count.most_common(4) if n >= least]
    with_them = []
    for key, f in found.items():
        if 'gone' not in f:
            continue
        if any(line in shared[side] for side in shared for line in f[side]):
            with_them.append(key)
        for side in shared:
            f[side] = [line for line in f[side] if line not in shared[side]]
        f['why'] = kind_of(f)
    return (shared, with_them) if with_them else None


def doubtful(found, whole_small_only):
    """Slides worth a second picture. Against the live app only the faint ones, for there nearly every slide differs."""
    if found['why'] in ('new', 'gone'):
        return False
    return not whole_small_only or (found['why'] == 'same' and found.get('size', 0) < 8000)


def uri(path):
    return 'data:image/webp;base64,' + base64.b64encode(path.read_bytes()).decode() if path.exists() else None


def write_set(site, set_id, found, before, after, dir_before, dir_after):
    """The pictures of one comparison, a file a talk, and the list the page reads: first one example of each change that is everywhere, then the rest by kind."""
    shared = lift_shared(found)
    slides, files = [], collections.defaultdict(dict)
    order = {k: i for i, k in enumerate(after)}
    for key in sorted(found, key=lambda k: (ORDER[found[k]['why']], order.get(k, len(order)))):
        rec = after.get(key) or before.get(key)
        f = found[key]
        files[rec['deck']][key] = {'b': uri(dir_before / f'{key}.webp') if key in before else None,
                                   'a': uri(dir_after / f'{key}.webp') if key in after else None}
        said = {side: sorted(f[side], key=len, reverse=True)[:4] for side in ('gone', 'came') if side in f}
        slides.append({'key': key, 'deck': rec['deck'], 'talk': rec['talk'], 'n': rec['stop'], 'title': rec['title'], 'file': f'data/{set_id}-{rec["deck"]}.json',
                       **{k: v for k, v in f.items() if k not in ('size', 'places', 'moved')}, **said})
    for deck, pics in files.items():
        (site / 'data' / f'{set_id}-{deck}.json').write_text(json.dumps(pics))
    examples = []
    for name, said in PLACES.items():
        with_it = [x for x in slides if name in found[x['key']].get('places', [])]
        if len(found) >= 10 and len(with_it) >= EVERYWHERE * len(found):
            x = next((x for x in reversed(with_it) if x['why'] == 'same'), with_it[-1])
            box = (after.get(x['key']) or {}).get('places', {}).get(name)
            examples.append({**{k: x[k] for k in ('key', 'deck', 'talk', 'n', 'file')}, 'title': said, 'why': 'every',
                             'count': len(with_it), 'boxes': [box] if box else [], 'gone': None, 'came': None})
    if shared:
        lifted, keys = shared
        x = next((x for x in slides if x['key'] in keys and x['why'] == 'same'), next(x for x in slides if x['key'] in keys))
        examples.append({**{k: x[k] for k in ('key', 'deck', 'talk', 'n', 'file')}, 'title': 'Text that changed on many slides', 'why': 'every',
                         'count': len(keys), 'boxes': x.get('boxes', []), 'gone': lifted['gone'], 'came': lifted['came']})
    return examples + slides


def drop_old(site, updates):
    """Drops the oldest pushes until there are at most KEEP_UPDATES and the page fits. The newest always stays."""
    removed = []
    while len(updates) > 1 and (len(updates) > KEEP_UPDATES or sum(f.stat().st_size for f in site.glob('data/*.json')) > KEEP_BYTES):
        gone = updates.pop()
        for f in site.glob(f'data/{gone["id"]}-*.json'):
            f.unlink()
            removed.append(f'data/{f.name}')
    return removed


def main():
    ap = argparse.ArgumentParser()
    for name in ('store', 'new', 'sha'):
        ap.add_argument(f'--{name}', required=True)
    for name in ('main', 'main-sha', 'format', 'confirm', 'subjects'):
        ap.add_argument(f'--{name}')
    o = ap.parse_args()
    store = pathlib.Path(o.store)
    work = pathlib.Path(tempfile.mkdtemp(prefix='before-after-'))     # the project folder is a network mount: pictures are compared from local copies
    site = store / 'site'
    (site / 'data').mkdir(parents=True, exist_ok=True)

    new = take(o.new, work / 'new')
    missed = sum(1 for r in new.values() if not r['ok'])
    if not new or missed > len(new) * 0.1:
        raise SystemExit(f'{missed} of {len(new)} slides were not taken: nothing written, take them again')
    if o.main:
        shutil.rmtree(store / 'main', ignore_errors=True)
        main_recs = take(o.main, store / 'main')
        (store / 'main' / 'shots.json').write_text(json.dumps({'sha': o.main_sha, 'format': int(o.format), 'slides': main_recs}))
    shutil.copytree(store / 'main', work / 'main')
    main_set = json.loads((work / 'main' / 'shots.json').read_text())
    if (store / 'last' / 'shots.json').exists():
        shutil.copytree(store / 'last', work / 'last')
    last_set = json.loads((work / 'last' / 'shots.json').read_text()) if (work / 'last').exists() else None

    against_main = differences(main_set['slides'], new, work / 'main', work / 'new')
    since_last = differences(last_set['slides'], new, work / 'last', work / 'new') if last_set else {}

    if not o.confirm:
        again = {k for k, f in since_last.items() if doubtful(f, False)} | {k for k, f in against_main.items() if doubtful(f, True)}
        only = [f'{new[k]["deck"]}/{new[k]["slide"]}' for k in sorted(again)]
        (store / 'confirm.txt').write_text(','.join(only))
        print(f'against main {len(against_main)}, since last {len(since_last)}; {len(only)} to take again')
        return

    second = take(o.confirm, work / 'confirm')
    for found, base, folder in ((against_main, main_set['slides'], work / 'main'),
                                (since_last, last_set['slides'] if last_set else {}, work / 'last')):
        for key in [k for k in found if k in second and second[k]['ok']]:
            if found[key]['why'] not in ('new', 'gone') and not compare(key, base.get(key), second[key], folder, work / 'confirm'):
                del found[key]

    index_file = site / 'data' / 'index.json'
    index = json.loads(index_file.read_text()) if index_file.exists() else {'updates': []}
    now = datetime.datetime.now(zoneinfo.ZoneInfo('America/New_York'))
    stamp = now.strftime('%d%H%M')
    removed = []
    for old in site.glob('data/main-*.json'):
        old.unlink()
        removed.append(f'data/{old.name}')
    index['built'] = now.strftime('%-d %b, %-I:%M %p ET')
    index['sha'], index['mainSha'] = o.sha[:8], main_set['sha'][:8]
    index['taken'], index['missed'] = len(new) - missed, missed
    index['main'] = write_set(site, 'main', against_main, main_set['slides'], new, work / 'main', work / 'new')
    if since_last:
        subjects = pathlib.Path(o.subjects).read_text().split('\n') if o.subjects else []
        slides = write_set(site, f'u{stamp}', since_last, last_set['slides'], new, work / 'last', work / 'new')
        index['updates'].insert(0, {'id': f'u{stamp}', 'at': index['built'], 'sha': o.sha[:8], 'from': last_set['sha'][:8],
                                    'subjects': [s for s in subjects if s][:12], 'slides': slides})
    removed += drop_old(site, index['updates'])
    index_file.write_text(json.dumps(index))
    shutil.copyfile(pathlib.Path(__file__).with_name('index.html'), site / 'index.html')

    shutil.rmtree(store / 'last', ignore_errors=True)
    shutil.copytree(work / 'new', store / 'last')
    # a slide not taken this time keeps its earlier picture, so it is still compared next time
    for key, rec in new.items():
        if not rec['ok'] and last_set and last_set['slides'].get(key, {}).get('ok'):
            new[key] = last_set['slides'][key]
    (store / 'last' / 'shots.json').write_text(json.dumps({'sha': o.sha, 'slides': new}))

    now_there = sorted(f'data/{f.name}' for f in (site / 'data').glob('*.json'))
    fresh = ['index.html', 'data/index.json'] + [f for f in now_there if f.startswith('data/main-') or (since_last and f.startswith(f'data/u{stamp}-'))]
    batches, size = [[]], 0
    for f in fresh:                                                   # one publishing call holds 64 MB
        n = (site / f).stat().st_size
        if batches[-1] and size + n > 55e6:
            batches.append([])
            size = 0
        batches[-1].append(f)
        size += n
    (store / 'publish.json').write_text(json.dumps({'batches': batches, 'remove': sorted(set(removed) - set(now_there))}))
    size = sum((site / f).stat().st_size for f in fresh)
    kinds = collections.Counter(x['why'] for x in index['main'])
    print(f'against main {dict(kinds)}, since last {len(since_last)}, missed {missed}; {len(fresh)} files, {size / 1e6:.1f} MB to publish')


if __name__ == '__main__':
    main()
