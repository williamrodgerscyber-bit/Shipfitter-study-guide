# Preview: Shipfitter Trainer Slice 2 (cockpit)

Static `npm run build` output from the head of PR #10 (`workbench/cockpit-slice2`). Same build as `/demo/` and the public preview proof site.
This is the merge artifact: merging the PR publishes this build at `/preview-slice2/` and `/demo/`.

Its service worker caches only under its own folder name (`sf-trainer:<this folder>:<version>`) and cleans up only that
exact folder's older caches, so it never deletes `/demo/`, `/preview-slice1/` or other folders' offline files. Saved progress is also kept per folder.
Does not touch /preview-slice1/.
