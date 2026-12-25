# before-after-page-size

Logged: 23 Dec 2026 2:41 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the Before and after page stopped updating halfway on 23 Dec: its artifact holds 256 MiB a version, and eight kept pushes went past that.
**Fix:** `scripts/before-after/page.py` drops the oldest pushes until the page is under 220 MB (the newest always stays). The live page was trimmed by hand the same way.
**To test:** open the Before and after page; "Latest pushes" shows the newest pictures. The next scheduled refresh goes through without a size error. Scripts only, the app is unchanged.
