# Preview: Shipfitter Trainer Slice 1

Built from PR #6 branch workbench/jit-atomic-tutor at fix/orient-label-collision (npm run build). Static files only. Does not touch /demo/. NOT the official demo. Will judges on phone before any demo change.


Service worker: cache ownership is scoped to `/preview-slice1/` (`sf-trainer:/preview-slice1/:v4-slice1`); activation cleans only that prefix and never wipes `/demo/` or `/preview-slice2/` caches.
