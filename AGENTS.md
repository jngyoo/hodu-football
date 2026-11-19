# Working on Hodu

- Source of truth: `jngyoo/hodu-football` on GitHub. Read the latest branch and open PRs before editing; preserve uncommitted work.
- Product: a football game for beginners. Keep dialogue brief, controls consistent, and implemented scope separate from future plans.
- Read `README.md` and the relevant files in `docs/product/` before changing gameplay.
- Runtime: static HTML/CSS/JavaScript in `dist/`; Three.js is vendored. No installation or build is required to run locally.
- Run: `python3 -m http.server 8000 --directory dist`.
- Test: `node --test tests/*.test.mjs`. For gameplay or visual changes, also check the browser. Passing tests does not prove learning or enjoyment.
- Deployment: Vercel project `ppang/hodu-football` is connected to this repository. `main` deploys to production; other branches get previews. `vercel.json` runs tests and publishes only `dist/`.
- Keep Vercel Authentication enabled for All Deployments unless the owner explicitly requests public access. Do not add secrets to Git.
- Use a branch and PR for meaningful changes. Keep documentation in concise English. Record unfinished work in the PR so another chat can continue.
- The earlier ChatGPT Sites deployment is separate; updating GitHub does not update that old site.
