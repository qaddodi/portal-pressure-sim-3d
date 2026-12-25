# The Privacy page is true again

**Problem** The page said the app contacts no other site, but any talk open on a Mac connected to 0.peerjs.com. "Clear my data" left remote keys, databases, the kept session and notes PDFs.
The remote waited for ever on a silent connection and retried every 3 s with no network.

**Fix** The computer goes to the service only once the code is asked for in that tab. Privacy names the services and the host's IP log. Clear my data takes every store (the offline app stays).
A line unproven after 10 s is closed; retries back off to 15 s. `noai` meta.

**To test** `node --test tests/remote-lecture.test.ts tests/pages.test.ts`. Status: pushed, not yet seen.
