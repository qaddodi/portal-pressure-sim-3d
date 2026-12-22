#!/usr/bin/env python3
"""Compare the pictures of two builds and write the before and after page's data (docs/before-after.md). Needs Pillow.

  python3 scripts/before-after/page.py --store <dir> --new <capture dir> --sha <commit> [--main <capture dir> --main-sha <commit>]
      [--confirm <capture dir>] [--subjects <file of commit subjects>]

First run without --confirm lists the doubtful slides in <store>/confirm.txt and writes nothing else. Take those again,
then run with --confirm: a difference must be there both times to count, so animation and chance are left out.
"""
import argparse, base64, collections, datetime, io, json, pathlib, shutil, zoneinfo
from PIL import Image, ImageChops

WIDTH, QUALITY = 660, 76
STRONG, STRONG_PIXELS = 40, 220      # a clear change in one place (a digit, a label)
SOFT, SOFT_PIXELS = 12, 3000         # a faint change over a large area (a tint, a shadow)
KEEP_UPDATES = 8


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
        recs[key] = rec
    return recs


def lines(words):
    return [ln.strip() for ln in words.split('\n') if ln.strip()]


def words_change(a, b):
    """The lines that went and came, or None when the same words are on screen (wherever they moved)."""
    if collections.Counter(a.split()) == collections.Counter(b.split()):
        return None
    la, lb = lines(a), lines(b)
    ca, cb = collections.Counter(la), collections.Counter(lb)
    gone, came = list((ca - cb).elements()), list((cb - ca).elements())
    if not gone and not came:
        return None
    longest = lambda xs: sorted(xs, key=len, reverse=True)[:4]
    return longest(gone), longest(came)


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


def compare(key, a, b, dir_a, dir_b):
    """What differs between two records of one slide, or None."""
    if a is None:
        return {'why': 'new'}
    if b is None:
        return {'why': 'gone'}
    if not a['ok'] or not b['ok']:
        return None
    words = words_change(a['words'], b['words'])
    pa, pb = dir_a / f'{key}.webp', dir_b / f'{key}.webp'
    moving = a.get('moving') or b.get('moving')
    strong = soft = 0
    same_size = Image.open(pa).size == Image.open(pb).size
    if not moving and same_size:
        strong = mask_of(pa, pb, STRONG).histogram()[255]
        soft = mask_of(pa, pb, SOFT).histogram()[255]
    looks = not moving and (not same_size or strong >= STRONG_PIXELS or soft >= SOFT_PIXELS)
    if not words and not looks:
        return None
    found = {'why': 'words' if words else 'look', 'size': soft}
    if words:
        found['gone'], found['came'] = words
    if looks and same_size:
        found['boxes'] = boxes_of(mask_of(pa, pb, STRONG if strong >= STRONG_PIXELS else SOFT))
    return found


def differences(before, after, dir_before, dir_after):
    keys = list(after) + [k for k in before if k not in after]
    out = {}
    for key in keys:
        found = compare(key, before.get(key), after.get(key), dir_before, dir_after)
        if found:
            out[key] = found
    return out


def doubtful(found, whole_small_only):
    """Slides worth a second picture. Against the live app only the faint ones, for there nearly every slide differs."""
    if found['why'] in ('new', 'gone'):
        return False
    return not whole_small_only or (found['why'] == 'look' and found.get('size', 0) < 8000)


def uri(path):
    return 'data:image/webp;base64,' + base64.b64encode(path.read_bytes()).decode() if path.exists() else None


def write_set(site, set_id, found, before, after, dir_before, dir_after):
    """The pictures of one comparison, a file a talk, and the list the page reads."""
    slides, files = [], collections.defaultdict(dict)
    order = {k: i for i, k in enumerate(after)}
    for key in sorted(found, key=lambda k: order.get(k, len(order))):
        rec = after.get(key) or before.get(key)
        f = found[key]
        files[rec['deck']][key] = {'b': uri(dir_before / f'{key}.webp') if key in before else None,
                                   'a': uri(dir_after / f'{key}.webp') if key in after else None}
        slides.append({'key': key, 'deck': rec['deck'], 'talk': rec['talk'], 'n': rec['stop'], 'title': rec['title'],
                       'file': f'data/{set_id}-{rec["deck"]}.json', **{k: v for k, v in f.items() if k != 'size'}})
    for deck, pics in files.items():
        (site / 'data' / f'{set_id}-{deck}.json').write_text(json.dumps(pics))
    return slides


def main():
    ap = argparse.ArgumentParser()
    for name in ('store', 'new', 'sha'):
        ap.add_argument(f'--{name}', required=True)
    for name in ('main', 'main-sha', 'confirm', 'subjects'):
        ap.add_argument(f'--{name}')
    o = ap.parse_args()
    store = pathlib.Path(o.store)
    work = store / 'work'
    site = store / 'site'
    (site / 'data').mkdir(parents=True, exist_ok=True)

    new = take(o.new, work / 'new')
    missed = sum(1 for r in new.values() if not r['ok'])
    if not new or missed > len(new) * 0.1:
        raise SystemExit(f'{missed} of {len(new)} slides were not taken: nothing written, take them again')
    if o.main:
        shutil.rmtree(store / 'main', ignore_errors=True)
        main_recs = take(o.main, store / 'main')
        (store / 'main' / 'shots.json').write_text(json.dumps({'sha': o.main_sha, 'slides': main_recs}))
    main_set = json.loads((store / 'main' / 'shots.json').read_text())
    last_file = store / 'last' / 'shots.json'
    last_set = json.loads(last_file.read_text()) if last_file.exists() else None

    against_main = differences(main_set['slides'], new, store / 'main', work / 'new')
    since_last = differences(last_set['slides'], new, store / 'last', work / 'new') if last_set else {}

    if not o.confirm:
        again = {k for k, f in since_last.items() if doubtful(f, False)} | {k for k, f in against_main.items() if doubtful(f, True)}
        only = [f'{new[k]["deck"]}/{new[k]["slide"]}' for k in sorted(again)]
        (store / 'confirm.txt').write_text(','.join(only))
        print(f'against main {len(against_main)}, since last {len(since_last)}; {len(only)} to take again')
        return

    second = take(o.confirm, work / 'confirm')
    for found, base, folder in ((against_main, main_set['slides'], store / 'main'),
                                (since_last, last_set['slides'] if last_set else {}, store / 'last')):
        for key in [k for k in found if k in second and second[k]['ok']]:
            if found[key]['why'] in ('words', 'look') and not compare(key, base.get(key), second[key], folder, work / 'confirm'):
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
    index['main'] = write_set(site, 'main', against_main, main_set['slides'], new, store / 'main', work / 'new')
    if since_last:
        subjects = pathlib.Path(o.subjects).read_text().split('\n') if o.subjects else []
        slides = write_set(site, f'u{stamp}', since_last, last_set['slides'], new, store / 'last', work / 'new')
        index['updates'].insert(0, {'id': f'u{stamp}', 'at': index['built'], 'sha': o.sha[:8], 'from': last_set['sha'][:8],
                                    'subjects': [s for s in subjects if s][:12], 'slides': slides})
    for gone in index['updates'][KEEP_UPDATES:]:
        for f in site.glob(f'data/{gone["id"]}-*.json'):
            f.unlink()
            removed.append(f'data/{f.name}')
    index['updates'] = index['updates'][:KEEP_UPDATES]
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
    (store / 'publish.json').write_text(json.dumps({'files': fresh, 'remove': sorted(set(removed) - set(now_there))}))
    size = sum((site / f).stat().st_size for f in fresh)
    print(f'against main {len(index["main"])}, since last {len(since_last)}, missed {missed}; {len(fresh)} files, {size / 1e6:.1f} MB to publish')


if __name__ == '__main__':
    main()
