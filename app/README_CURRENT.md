## v8.1 update (fur/hair fringe)
Puppy test-e edge-e fur+checker mishrito pale/white patch (5-8px chora, opaque) thakto. Ekhon edge band 6px, local bg/fg un-mix + depth ramp (halka fur highlight yate transparent na hoy). Result: soft fur edge, white blob onek kome gechhe. Sob-kichu 100% thik hobe eta boli na: bohut pale pixel ba generator noise kichu thakte pare.

## v8.2 update — AI Upscale (HD/8K tab) + Adobe Stock preset

HD / 4K / 8K Upscale tab-e notun **AI Super-Res engine** (Real-ESRGAN `realesr-general-x4v3`, BSD-3-Clause, onnxruntime-web WASM — Background Remover-er BgAI-er moto pattern). Ager upscale sudhu stepped bilinear + halka box sharpen chhilo; Adobe-grade chhilo na. Ekhon:

- **Tiled x4 inference**: 192px tile + 12px overlap pad → seam-bihin. Source ≤3.5 MP hole AI chale; boro hole automatic Lanczos3 path (warn message-er sathe).
- **Alpha-aware**: transparent PNG-hole alpha channel-o model diye grey hishebe x4 hoy → cutout edge (chul/hath) jagged na hoye smooth thake. Tarpor gentle alpha contrast.
- **75/25 blend**: AI result-er sathe true Lanczos3 blend — natural colour, "over-sharpen/AI-look" kom.
- **Lanczos3 fallback**: `upEngineSelect` e "Lanczos3 + edge sharpen" — true separable Lanczos3 (float precision) + gradient-gated edge-aware unsharp (flat area/noise touch kore na). AI download fail korle auto-fallback.
- **"Classic" option** ager v5.2 pipeline (unchanged behaviour).
- **Adobe Stock preset** (`upAdobeInput`, default on): transparent PNG-er target **auto ≥4.1 MP** bump; PNG output-e **300 dpi pHYs** inject (Size Increaser-er format); **≤45 MB guard** — boro hole 3 bar porjonto 85% resize retry. JPG/WebP output untouched thake (PNG-tuk replace hoy).
- Engine note/description UI-te update; progress-e "AI model download — x%" ar "tile n/N" dekhay. Model Cache API-te ekbar cache hoy, porer bar offline.
- Sthiro limitation: WASM memory-er jonno AI engine source ≤3.5 MP; video frame/vector-eo AI chale jodi source chhoto hoy. 8K target-e AI x4 + Lanczos-er sathe final resize hoy.

**AI model source**: https://huggingface.co/thisismert/real-esrgan-onnx (BSD-3-Clause). Model-ti browser-e ekbar download hoy (jsdelivr ORT v1.20.1-er sathe), Cache API-te thake.

# VectorPro Background Remover — v8 (Checker Pro)

## Ki problem chhilo (businessman PNG-te)
Source PNG-te checkerboard "baked-in" (asol transparency na). v7 Exact Keep-e:
1. Palette-e checker-er AA ramp-er gray shade-gulo alada colour hishebe dhora hoto → tolerance ~23 hoye jato, ar white↔gray blend line-e **je kono neutral shade** (shirt, collar, cuff) bg hishebe mark hoto → **shirt/collar/cuff kete jachchilo**.
2. `haloPeel` neutral-light pixel 50 layer porjonto khaito (safed cuff-er kinara).
3. Bg-r chhoto crumb/smudge, hair-er curl-er majher bg pocket ar floating dot theke jachchilo.
4. Auto mode ei image-ke "soft/graded" dhore AI-te pathato (model download lagto, result onishchit).

## Ki fix hoyeche (index.html, Exact Keep engine)
- **Checker Pro** (notun): border theke 2-tone neutral checker detect kore. Bg = tile-colour pixel jar chaarpashe **dui tile colour-i** dekha jay (flat safed shirt-e 2nd colour thake na → protected), border-connected.
- Chhoto neutral-light crumb, hair-er bhitorer enclosed pocket, edge sliver remove — shudhu choto + neutral + (pocket hole-e) charpashe dark hole hole. Boro safed ongsho (shirt, cuff, collar), chokh, dat chhoto hoy na.
- Closing-er karone pagla chul/pator line eraser bug fix (thin dark line ar kete jay na).
- 2px edge band: local bg-er against un-mix → soft alpha + white fringe remove (dark bg-te bhalo dekhay).
- Auto mode ekhon baked-in checker-e Checker Pro bechhe nei (AI na).
- Flat/coloured bg, already-transparent PNG, "Exact clean input" (legacy) path **onno rokom** — unchanged.
- "Conservative Exact Keep" tick dile Checker Pro shudhu main backdrop remove kore (crumb/edge pass bad).

## Chalano
ZIP extract → `index.html` + `studio.js` ekoi folder-e → `python -m http.server 8007` → Chrome-e `http://localhost:8007/#/tools` → Background Remover → Engine: Auto (ba Exact Keep).

## Shimabodhota (sotti kotha)
- Eta "100% error-free" guarantee na. Sample image-e test kora hoyeche; sob image-e perfect hobe dhora jay na.
- **Safed object + safed tile** sparsho korle bhetorer disha dekha jay na; kinara 1–1.5 tile (~10–15px) porjonto kete jete pare. Isolated pure-white object ei case-e risky.
- Hair-er bhitore real bright/dark mixed pixel (generator-er noise) puro remove hoy na; unmix shudhu bg-er sathe lagano 2px-e kaj kore. Professional hair matting alada kaj.
- Checker jodi neutral (gray/white) na, ba border-e < 2 colour dominant na → purono code cholbe.
- AI mode (U²-Net) ei sandbox-e download kora jayni, tai test hoyni; ager moto-i ache.
- Chromium (Playwright) e test; tomar i5/16GB Windows-e benchmark na. vtracer.wasm ei ZIP-e nai (ager moto).

---- (neeche v7 README) ----
# VectorPro Background Remover — v7 update

এটি বিদ্যমান VectorPro অ্যাপের incremental update, নতুন অ্যাপ নয়। Original ও পুরোনো backup অপরিবর্তিত। এই ZIP-এ original-backup.zip ও আগের সম্পূর্ণ সংস্করণ backup-v6.zip রয়েছে; আগের আরও backup v6 ZIP-এর মধ্যে আছে। **এটি সম্পূর্ণ error-free বা Adobe Stock-ready বলে নিশ্চিত করা যায় না।** বিস্তারিত `TEST_REPORT_CURRENT.md` দেখুন।

## চালানোর নিয়ম

1. ZIP extract করে `index.html` ও `studio.js` একই folder-এ রাখুন। Python থাকলে সেই folder-এ `python -m http.server 8007` চালিয়ে Chrome/Chromium-এ `http://localhost:8007/#/tools` খুলুন। Background Remover নির্বাচন করুন।
2. AI runtime ও model প্রথমবার ইন্টারনেট থেকে প্রয়োজন হতে পারে; cache সব browser বা session-এ নিশ্চিত নয়। Background removal browser-এ হয়, ছবি AI server-এ পাঠানো হয় না। পুরো সাইটকে offline বলবেন না। Metadata/SEO tool configured external provider-এ text পাঠাতে পারে; তথ্য নিজে যাচাই করুন।
3. এই supplied project-এ `vtracer.wasm` নেই; আগের বৈধ ফাইলটি থাকলে পাশেই রাখতে হবে। Local hosting-এ আগের Cloudflare script-গুলোর 404 দেখা যেতে পারে। Vector tool সম্পূর্ণ পরীক্ষা করা যায়নি।

## v7: Connected BG erase — নির্দিষ্ট background পরিষ্কার

এই tool **automatic all-object segmentation নয়**; যে জায়গায় আগের result-এ background থেকে গেছে সেখানে ব্যবহারকারীর সাহায্যে কাজ করে।

1. ছবি process করে **Manual correction → Connected BG erase** চাপুন। দৃশ্যমান background-এর চারপাশে কমপক্ষে ৩টি point দিয়ে polygon আঁকুন। নির্বাচনের bounding rectangle সর্বোচ্চ 4 MP।
2. **Pick BG seed** চাপুন এবং polygon-এর ভিতর যে দৃশ্যমান background সরাতে চান তার ওপর ক্লিক করুন। Color tolerance কম থেকে শুরু করুন।
3. **Apply selection** চাপলে মিল থাকা *seed-এর সঙ্গে সংযুক্ত* pixel-গুলো গোলাপি রঙে preview হবে; তখনও mask বদলায় না। সব object-এর edge ভালো করে যাচাই করুন। Tolerance, seed বা polygon বদলালে preview বাতিল হয়; আবার Apply দিয়ে preview দেখুন।
4. ঠিক থাকলে **Confirm erase**, এরপর confirmation দিন। ভুল হলে **Undo** বা Restore brush/lasso ব্যবহার করুন; শেষে **Apply correction** দিন। বাইরের pixel এই operation কাটে না।

চারপাশে বাধা দিয়ে বিচ্ছিন্ন একই রঙের object seed-এর সঙ্গে না যুক্ত হলে এই tool সেটি সাধারণত কাটে না। কিন্তু এটি রঙ ও সংযুক্তির নিয়ম, semantic object recognition নয়: object-এর রঙ background-এর মতো হলে এবং যুক্ত থাকলে object-ও মুছতে পারে। Textured/gradient background এক ক্লিকে সম্পূর্ণ নাও যেতে পারে; নরম hair/edge সঠিকভাবে তৈরি করে না। Zoom করে pink preview দেখুন; প্রয়োজন হলে ছোট অঞ্চল বেছে কাজ করুন। সব ছবি বা সব object নিখুঁতভাবে রাখার নিশ্চয়তা নেই।

### দেওয়া উদাহরণগুলোর ফল

Tree, dog+cat ও তিন পাতার RGB reference-এ Auto/Exact Keep এবং AI Fast তুলনা করা হয়েছে। Existing Auto প্রক্রিয়ায় তিনটি ছবির মূল object দৃশ্যমান থাকলেও fur/edge-এ white fringe/specks আছে; input-এ original alpha নেই, ground-truth mask নেই। Complex cat scene-এ Auto এবং AI Fast উভয়েই tree/basket/সাজসজ্জার অংশে ভুল স্বচ্ছতা তৈরি করেছে; এটি আপনার চাওয়া পরিষ্কার result নয়। V7-এর automatic algorithm বদলানো হয়নি, তাই নতুন manual tool একা পুরো complex scene স্বয়ংক্রিয়ভাবে ঠিক করবে না। `TEST_REPORT_CURRENT.md` পড়ুন।

আপনার তিনটি isolated reference 320×240, 320×240 ও 752×240; cat scene 1408×768—সবই Adobe-এর 4 MP minimum-এর নিচে। এগুলো screenshot/preview হলে আসল high-resolution, নিজস্ব বা ব্যবহারের অনুমতিপ্রাপ্ত source ও (সম্ভব হলে) প্রকৃত transparent reference দিন। ছোট ছবি বড় করলেই হারানো detail ফিরে আসে না।

## v6: একাধিক object রাখার কাজের ধাপ

**স্বয়ংক্রিয় segmentation engine আগের সংস্করণ থেকে বদলানো হয়নি।** এটি সব ছবিতে, সব সংখ্যক object নিখুঁতভাবে শনাক্ত করতে পারে না। V6-এর নতুন recovery হলো একটি **ঐচ্ছিক, ব্যবহারকারী-নির্দেশিত correction**, সর্বজনীন স্বয়ংক্রিয় সমাধান নয়।

1. প্রথমে ছবি process করে **Before / After** ও **Manual correction**-এর Original/Mask overlay দিয়ে সব ছোট ও বিচ্ছিন্ন object, gaps ও edges দেখুন। Flat/checker backdrop-এ Exact Keep কাজে লাগতে পারে; অন্য ছবি ও বহু-object scene-এ AI mode 1-এর overlapping tiles কাজে লাগতে পারে। কোনো mode সবার জন্য শ্রেষ্ঠ নয়। Auto যদি Exact Keep বেছে নেয়, AI mode 1 তখন কাজ করে না।
2. কোনো object হারিয়ে গেলে **Manual correction → Recover object (AI)** চাপুন। Red mask overlay-এ original দেখা যায়; সেই object-এর চারপাশে সামান্য background-সহ ৩ বা বেশি point ক্লিক করে polygon তৈরি করুন। **Apply selection** চাপুন।
3. Existing U²-Netp model/runtime প্রয়োজন হলে ইন্টারনেট থেকে download হবে, প্রথম confirmation-এ এটি জানানো হয়। Processing browser-এর মধ্যে, ছবিটি সার্ভারে upload করা হয় না। Model-এর কাজ শেষ হলে প্রস্তাবিত mask পরিবর্তনের pixel count দেখাবে; অনুমোদন দিলে তবেই তা প্রয়োগ হবে।
4. Result-এ ফিরে বা বিভিন্ন background/zoom-এ যাচাই করুন। এই tool শুধু নির্বাচনের ভিতরে alpha **বাড়ায়**, আগে থাকা mask থেকে কিছু কাটে না বা source alpha-এর উপরে নতুন alpha যোগ করে না। তবুও ভুল করে **background ফিরিয়ে আনতে পারে**, আর object-এর অংশ বাদও যেতে পারে। দরকারে Undo, Restore brush/lasso ও Erase ব্যবহার করুন; **Apply correction** চাপলে output update হবে।
5. একাধিক object-এর জন্য একই কাজ প্রয়োজনমতো পুনরাবৃত্তি করা যায়। একটি নির্বাচনের bounding rectangle সর্বোচ্চ **4 MP**; বড় নির্বাচনে memory ও latency কমানোর জন্য ছোট অংশে কাজ করুন। বড় ছবিতে আগেই original এবং output download করুন।

বাস্তব `2.jpg`-এর একটি ইচ্ছাকৃতভাবে মুছে দেওয়া ছোট heart recovery test-এ পুরোনো result-এর তুলনায় বেশির ভাগ ফিরে এলেও কিছু pixels ফেরেনি ও কিছু background ফিরেছে। Portrait-এর একটি suit region-এ AI কোনো বাড়তি foreground খুঁজে পায়নি। তাই প্রয়োজনে হাতে Restore লাগবে; কোনো সম্পূর্ণ object বা background-removal guarantee নয়।

## v5-এ নতুন বা সংশোধিত

- **বড় ছবির editor memory fix:** 16 MP-এর বড় output-এ display canvas শুধু দৃশ্যমান অংশ আঁকে; mask ও exported image সম্পূর্ণ resolution-এ থাকে। Original image-এর RGB/alpha bounded strips-এ পড়া হয়, আর brush-এ বদলানো অংশই মূল canvas-এ লেখা হয়। Preview-র mask ও overlay screen-resolution sample; zoom করে দেখলে আরও detail দেখা যায়। Undo, redo, lasso, split, crop coordinate এবং RGB restoration-সহ কাজ অবশ্যই নিজে পরখ করুন।
- 39.32 MP portrait-এ পূর্বের zoom crash এই environment-এ পুনরায় ঘটেনি: 110%, 215% ও 419% zoom এবং brush/undo/redo/full-resolution apply/export পরীক্ষা হয়েছে। এটি সব image, browser বা device-এ crash হবে না তার নিশ্চয়তা নয়। 16 MP-এর বেশি ছবি খুলতে warning রয়ে গেছে; কাজ শুরুর আগে ডাউনলোড রাখুন।
- Crop করা result-এর comparison-এ আগে original পুরো frame দেখানোয় before/after-এর alignment বিভ্রান্তিকর ছিল। এখন comparison-এ source-এর সংশ্লিষ্ট crop অংশ দেখায়; side-by-side original অপরিবর্তিত থাকে।
- Editor-এ অসংরক্ষিত mask edit থাকলে Close/Cancel/Escape-এ discard confirmation আসে। Browser সমর্থন করলে tab reload/close-এর আগেও সতর্কবার্তার চেষ্টা করে; browser সেটি suppress করতে পারে, তাই নিয়মিত Apply এবং download করুন।

## v4 থেকে থাকা বৈশিষ্ট্য

- **Pause after current** / **Resume queue**: চলমান image শেষ হলে batch থামে; **Stop after current** বাকি image-গুলো pending রাখে। Synchronous কাজ বা বর্তমানে চলমান inference তাৎক্ষণিকভাবে interrupt হয় না। Retry আগের মতো আছে।
- **Custom rectangle crop**: Crop setting-এ Custom নির্বাচন করে original image pixel-এ x/y/width/height দিন; সব ছবিতে একই coordinate প্রয়োগ হবে। Confirmation লাগে; out-of-bounds হলে error হয়, source বদলায় না। Default crop নেই; default output মূল dimension-এ থাকে। Cropping subject কাটতে পারে।
- **Dark halo reduction**: default 0, ঐচ্ছিক partial-alpha edge RGB adjustment। কালো চুল, ছায়া বা অন্য আসল details পরিবর্তিত হতে পারে; contrasting backgrounds ও zoom-এ নিজে যাচাই করুন। White halo, smoothing, edge shift-ও অপশনাল।
- Refinement হিসাব চলাকালে download/editor/queue-এর conflicting controls locked থাকে। Editor apply-এ double click বা close আটকানো হয়; encode/inspection ব্যর্থ হলে পূর্বের result বদলায় না এবং editor-এ retry করা যায়। JPEG editor-এর transparent base ভুল করে পুনরায় refine হওয়ার সমস্যা সংশোধিত।
- একই output name হলে ZIP-এ স্বতন্ত্র numbered নাম দেওয়া হয়। কিছু অস্থায়ী canvas আগেই release করা হয়, আর unchanged PNG দুবার encode করা হয় না। **এতে memory exhaustion পুরোপুরি দূর হয় না।**
- আগের mask brush, lasso, sampled-color erase, undo/redo, PNG inspector, original download ও Quality CSV আছে। Sampled-color erase একই রঙের আসল subject-ও মুছতে পারে; ছোট এলাকা ও Undo ব্যবহার করুন। Settings পরিবর্তনে manual corrections বাতিল হওয়ার আগে confirmation আসে।

## অতি জরুরি সীমাবদ্ধতা

- আপনার 7680×5120 portrait-এ 39.32 MP Exact Keep এবং U²-Netp processing এই test environment-এ শেষ হয়েছে। Exact Keep-এ দৃশ্যমান background specks এবং পোশাকের অংশ কাটা গেছে; AI ফল ছোট preview-তে ভালো দেখালেও hand/hair edge ও অন্য artifacts সম্পূর্ণ যাচাই হয়নি। কোনোটিকেই stock-ready certificate নয়।
- v4-এ এই environment-এ 39 MP editor zoom করতে গিয়ে Chromium renderer crash করেছিল। v5 viewport-rendering-এর পর সীমিত পুনঃপরীক্ষায় zoom/edit/export শেষ হয়েছে; তবুও বড় ছবি যথেষ্ট memory নেয় ও অন্য পরিস্থিতিতে crash করতে পারে। আগে result ও original download করুন। বাস্তব Windows machine-এ আলাদা পরীক্ষা প্রয়োজন; এখানকার performance i5-6400/16 GB-এর benchmark নয়।
- Inspector heuristics কেবল technical checks ও warning; baked checkerboard, missing subject, fine hair/holes, artifacts, logos, noise বা visual quality নির্ভরযোগ্যভাবে certify করে না। Cropping/upscaling স্বয়ংক্রিয় নয়। AI fallback ও নির্বাচিত method পরীক্ষা করুন; বিভিন্ন background-এ 100%, 200% ও 400% zoom করে পর্যালোচনা করুন।
- Adobe-এর নিয়ম অনুযায়ী transparent PNG সাধারণত sRGB, 4–100 MP, সর্বোচ্চ 45 MB; অন্যান্য visual/IP/release নিয়মও প্রযোজ্য। Cake ও 1024×1024 samples 4 MP-এর নিচে; upscale করে নতুন বাস্তব detail তৈরি হয় না। নিয়ম পরিবর্তিত হতে পারে। Adobe approval নিশ্চিত নয়।
- নতুন SAM 2/BiRefNet/RMBG-2.0 যোগ করা হয়নি; লাইসেন্স, আকার, CPU performance ও ফলের benchmark ছাড়া পরিবর্তন করা নিরাপদ নয়। Fully non-destructive project/mask file, semantic object selection, automatic acceptance verification, সব browser ও category-এর benchmark এখনও হয়নি। Manual editor PNG canvas-এ partial/transparent pixels-এর RGB precision বদলাতে পারে। Batch ZIP অনেক memory নিতে পারে।

Adobe official references: https://helpx.adobe.com/stock/contributor/submit-your-content/submit-pngs/technical-requirements-png-submission.html and https://helpx.adobe.com/stock/contributor/get-started/manage-your-account/account-submission-guidelines.html

## Tests

Browser tests-এর জন্য development-only `npm install --no-save playwright@1.55.1` ও `npx playwright install chromium`, এরপর server port 8007-এ চালু রাখুন। `node tests/v7-wand-unit.js`, `node tests/v7-wand-browser.js`, `node tests/v6-recovery-unit.js`, `node tests/v6-recovery-browser.js`, `node tests/v6-recovery-failure.js`, `node tests/v5-discard-test.js`, `node tests/v5-compare-test.js`, `node tests/v4-test.js`, `node tests/v4-race-test.js`, `node tests/v4-stop-test.js`, `node tests/v4-jpeg-test.js`, `node tests/unit-test.js` এবং অন্য tests চালানো যায়। Portrait scripts-এর `/home/user/uploads/1.png` আপনার environment অনুযায়ী বদলাতে হবে; ব্যক্তিগত ছবি ZIP-এ নেই।

Viewport threshold ও crop mapping যাচাইয়ের জন্য `tests/v5-forced-viewport-test.js` একটি **আলাদা test copy**-তে threshold 16 MP থেকে 1 pixel করে port 8005-এ চালাতে হয়। Release `index.html` পরিবর্তন করবেন না। Real portrait/tech tests-এর absolute file paths আপনার environment অনুযায়ী বদলাতে হবে। আগের v4 report `TEST_REPORT_V4_ARCHIVE.md`-এ আছে; `TEST_REPORT_CURRENT.md` হলো এই সংস্করণের রিপোর্ট।

V6 results-এর জন্য `TEST_REPORT_CURRENT.md`; v5-এর ফল `TEST_REPORT_V5_ARCHIVE.md`। কিছু পরীক্ষায় বাস্তব ছবি ZIP-এ নেই এবং absolute file path পরিবর্তন করতে হবে।

V7-এর বাস্তব ছবি পরীক্ষার paths আপনার environment অনুযায়ী বদলাতে হবে। `v7-wand-viewport.js` শুধুমাত্র 8005-এ পৃথক forced-threshold test copy-তে চালানোর জন্য; release `index.html` বদলাবেন না।
