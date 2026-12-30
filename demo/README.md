# Shipfitter Trainer — demo (Slice 2 cockpit)

Static `npm run build` output from the head of PR #10 (`workbench/cockpit-slice2`). Same build as `/preview-slice2/` and the public preview proof site.
Replaces the old phone game (app.js / problems.js / shopMath.js) that lived here before.

- Offline: `sw.js` caches only under `sf-trainer:/…/demo/:<version>` and deletes only this exact folder's older caches
  (plus the old game's `sft-v7-atomic-workbench`). It never deletes another folder's cache or `sf-paper-shell-v4`.
- Saved progress: localStorage key `sf-trainer-v2@/…/demo/`, separate from `/preview-slice2/`.
- Rebuild: `npm run build`, then copy `dist/` here.
