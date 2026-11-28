# v8 test report

Environment: headless Chromium (Playwright), local server. Input: Businessman_Presenting_with_Open_Palm.png, 1536x1024 RGB, baked-in checker (tile about 10-13 px, drifting, not strictly periodic).

## Result on the supplied image
- Auto engine: v7 chose AI (backdrop judged "soft/graded"); v8 chooses Exact Keep - Checker Pro.
- Shirt, collar, cuffs: v7 had visible holes; v8 keeps them.
- Floating crumbs: v7 left many (strict) or a hazy halo; v8 removes them (largest leftover island 46 px, touching the hair).
- Edge: v7 binary alpha; v8 0.34 % soft alpha, no white fringe when placed on black.
- Time: about 0.5 s at 1536x1024, about 2.8 s at 3994x2662.
- Full UI flow (upload, Auto, Remove, download RGBA PNG): 0 page errors.

## Regressions (synthetic)
- Flat white, flat green with white object, flat grey, already-transparent input, pink/white checker: old path, unchanged.
- Checker with a white disc touching the border, a red box and a 3 px dark line: disc and line kept, backdrop removed.
- Noisy checker: Checker Pro. Conservative and legacy-clean options still run.

## Not tested
AI model download (sandbox has no access), real Windows hardware, a wide set of real checker images, hair matting quality beyond this sample.
