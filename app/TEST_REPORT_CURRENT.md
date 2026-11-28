# v8 test report

## v8.2 — Upscale AI engine (code-level test)

Environment: sandbox, 2 CPU, node v20; Chromium/Playwright nei — tai browser runtime test hoy **ni**. Je kichu verify kora hoy:

- `node --check`: extracted full script **SYNTAX OK** (462 KB script block).
- Audit: ager upscale pipeline = stepped bilinear + 3x3 box unsharp 0.55 + 3x3 mean denoise (>20MP skip) — AI super-resolution nei, alpha-specific handling nei → Adobe-grade chhilo na. v8.2-e Real-ESRGAN tiled engine + alpha pass + true Lanczos3 fallback + 300 dpi/45 MB Adobe pack jog kora hoyeche.
- Pipeline logic Python prototytpe-e (same algorithm: tiled x4 ONNX, alpha-as-grey, 0.75/0.25 blend, alpha contrast 1.25) on a 1536×1024 RGBA cutout: 4096×2731 output, 83s (2 CPU thread). Edges smooth, no seam, no jagged contour. Eta browser WASM performance-er proxy, benchmark na.
- Adobe preset unit-check Python-e: pHYs inject → PIL dpi (300,300) read back OK; 4.1 MP bump formula OK; 45 MB guard logic OK.
- **Not tested in-browser**: ORT session create, Cache API quota, UI progress, actual model download from HF (CORS HEAD check kora hoyeche: `access-control-allow-origin: *` on the CDN redirect — browser fetch expected OK), 8K memory profile. Real Chrome-e test korte hobe.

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
