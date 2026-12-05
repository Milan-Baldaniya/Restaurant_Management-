# Free and free-tier AI media tools for the Restonu site (India, December 2026)

<!-- Written 2026-12-05 by the free-tools research task. Read-only: no sign-up, no install, no generation, no Canva tool called. Companion of ai-media-tools-2026-12.md (paid stack, India law, watermarks) and strategy/taste-rules.md. -->

**Question.** Which FREE (or free-tier) AI media tools can the owner use in India in December 2026 for a premium website, beyond Google AI Pro + ChatGPT Plus? **Method.** WebSearch + WebFetch of vendor pricing, terms, docs, GitHub and Hugging Face pages on 2026-12-05; read-only PowerShell and ffmpeg checks on this laptop; Canva MCP tool schemas read (none called).

**How claims are marked.** `[ID]` points to a row in section 12 (URL, date, type). Types: **V** read on the vendor's or maintainer's own page; **S** only a search-result snippet of an official page (page itself blocked); **T** third-party or vendor-marketing blog or press = a claim, never treated as fact; **B** vendor's own marketing blog (same rule as T); **M** measured here; **C** connected-tool schema; **PF** project file. `(U)` = unverified. `(derived)` = my arithmetic from cited numbers. **Method limits:** WebFetch returns a model-written summary of a page, not raw HTML, so quotes are as that summary printed them; JS-only shells came back empty; every 403/404/JS page is listed in section 12 so "not readable" is never confused with "not true".

---

## 0. Seedha nateeja (bottom line)

1. **Free video = previz lane only.** Every closed free tier I could read is watermarked, non-commercial, or both. Luma: "personal use only" + a watermark that "cannot be removed" [L2]. Vidu: the free licence to use the service and "Vidu Content" is "for personal, non-commercial purposes" [V1] (ToS 3.4; the ToS never names generated output, so output rights on free are (U) and treated as non-commercial; fixed 2026-12-05, Verification 6). Kling ToS 4.6 bars commercial use of Output without written permission [K1]. Runway Free = 125 one-time credits + watermark [R1][R2]. Pika Free has zero credits ("credit packs only") and no commercial licence [P1]. Higgsfield Free has no monthly credits and "can" carry a visible watermark [HG1]. Hailuo, PixVerse and LTX Studio free terms could not be read (JS shell, 403 or 404), and Dreamina's CapCut ToS is readable but silent on free-tier commercial use [D3]: treat all four the same until proven otherwise (U).
2. **Finals stay in Flow (Pro).** The only clean lane the project already accepted (D-05, `RESUME-HERE.md` [PF3]; the owner's 2026-12-05 message widens D-05 to free tools, so the decision log needs a line from the parent agent). Flow gives 50 credits/day to everyone plus 1,000/month on his Pro [F1]. Pehle previz, phir final: an Omni 1.2 clip costs 1 credit/s at 360p vs 3 credits/s at 720p [F1], so test motion at one third of the price.
3. **Independent quality ranking says the free-but-restricted tools look better than Flow's cheap model.** Artificial Analysis image-to-video Elo: Seedance 2.5 1161 (#2), Kling 4.0 1137 (#6), MiniMax H3 1135 (#7), Omni Flash 1.2 1086 (#19), Veo 3.1 Lite 932 (#34) [AA1]. Useful for previz and for deciding whether paying one month elsewhere is worth it (owner decision, not researched). It is generic-prompt voting, not food-specific.
4. **Stills are already solved by what he owns.** GPT Image 2.6 is #1 and Nano Banana 2.1 is #10 on the text-to-image board [AA3]. Even a Google account with NO plan gets 400 NB 2.1/Lite images/day + 20 NB Pro/day in Flow, using no credits [F6]. Free extras (Bing MAI-Image-2.6-Flash, 15 fast/day [B1]) are second opinions, not finals (their commercial status is unclear [B2][B3]).
5. **3D: CC0 first.** Kenney Food Kit (CC0), Poly Haven (CC0), ambientCG (CC0) [KN2][PH1][AC1]; Quaternius has its own licence (QAL v1.0) [QU1]; Meshy free = CC BY 4.0 + attribution, no private ownership (a public listing is not stated (U)), and only untextured Meshy 6 Lite downloads [ME1][ME2] (fixed 2026-12-05, Verification 8); Hunyuan3D licence excludes the EU, UK and South Korea (India is fine) [HU2].
6. **Local CPU is for post, not generation.** Depth Anything V2 Small (Apache-2.0), Real-ESRGAN ncnn (BSD-3), RIFE ncnn (MIT), rembg + BiRefNet (MIT) and ffmpeg loops/WebP should fit this laptop (ffmpeg measured here; the model tools were not run, so speeds are (U)); local video generation does not fit at all (section 4).
7. **Corrections to the brief.** The laptop is not GPU-less: Windows reports an **NVIDIA GeForce MX550 (2 GB)** plus Intel Iris Xe [M1]; useless for diffusion, fine for Vulkan upscalers. Free RAM was **3.61 GB** at check time [M1] (the earlier ~0.8 GB figure [PF4] depends on open apps).
8. **Flow in India: visible watermark is automatic** (only AI Ultra 20x is excluded) and SynthID is always embedded [F2]. Project rule stays: crop it with the frame edge, never inpaint [PF3].
9. **Today (2026-12-05) Veo 3.1 Fast, Veo 3.1 Quality and Omni Flash 1.1 retire** [F1]; plan with Omni 1.2 and Veo 3.1 Lite only.

---

## 1. AI VIDEO

### 1.1 Free allowance and limits (free tier only)

| Tool | Free allowance | Length / resolution / ratios | Start + end frame | India, sign-up, payment | Src |
|---|---|---|---|---|---|
| **Google Flow** (no plan; owner has Pro) | 50 credits/day, refreshed after the first generation of the day, no rollover. Omni 1.2 <=10 s: 360p 1 credit/s, 720p 3 credits/s. Veo 3.1 Lite: 10 credits per clip. No video upscale without a plan. Peak ~14:00-17:00 UTC (19:30-22:30 IST): "you may not be able to generate videos without a subscription" (images still work). Pro adds 1,000/month | Omni 3-10 s free (3-15 s paid); Veo Lite 4/6/8 s at 720p; "both aspect ratios" (16:9 and 9:16 per PF1) | Veo 3.1 Lite: first, or first+last. Omni 1.2: "Frames" web only | India is a supported country; English prompts advised; visible watermark automatic in India; the 50/day needs no subscription | [F1][F2][F3][F4] |
| **Kling** | Blogs say 66 credits/day, resets every 24 h, no rollover (U: account-dependent; 5 s cap and 720p-vs-1080p cap conflict between blogs). Official consumer pricing page is JS-only | (U) | App (U). Kling 3.0 takes first+last via Runway API [R3] | International card only per one blog, UPI unclear (T, U). Sign-up not tried | [K3][K4] |
| **Hailuo / MiniMax H3** | One-time trial credits, no refill; 150 seen on a sign-up prompt by a competing reseller (T, U) | API doc: H3 4-15 s, 768P or 2K [H1]; free-app caps (U) | H3 API: first_frame / last_frame roles [H1]; free-app gating (U) | Site is a JS shell [H2]; India (U) | [H1][H2][H3] |
| **Luma** | Pricing page lists NO free plan (Plus $30/mo, Pro $90, Ultra $300) [L1]. Help page (updated 2026-01-25) still lists "Free Plans": "Limited to creating images with Photon and Ray3.14 video draft resolution", 720p, watermarked [L3] | 720p, watermarked, draft-resolution video only [L3] | Ray 2 API: frame0 / frame1 keyframes + `loop` flag [L4] (newer Ray (U)) | Stripe cards or Apple IAP; no India note [L3] | [L1][L3][L4] |
| **Runway** | Free = "125 one-time credits", never expire, 5 GB storage. Standard $15/mo ($12 annual) [R1] | Gen-4.5 and Gen-4 Turbo: 2-10 s, 1280:720 / 720:1280 etc. [R3] | Gen-4.5 / Gen-4 Turbo: first frame only [R3] | Not tried | [R1][R3] |
| **Pika** | Free = $0 and **no monthly credits** ("Try all models with credit packs"). Starter $10/mo = 600 credits | - | - | - | [P1] |
| **Vidu** | Blogs: ~80 credits/month, 540p-720p (T, U). Pricing page is JS-only ("Loading pricing plans...") | (U) | (U) | (U) | [V2][V3] |
| **PixVerse** | Reseller blog: 90 sign-up + 60/day; another comparison: 60 initial + 30/day, 540p (T, U) | 5 s clips (U) | "first-last frame" exists in the product (T); free access (U) | App page 403 | [PX1][PX2] |
| **Dreamina (Seedance)** | Vendor blog: "US free accounts receive 120 credits each day"; "varies by region"; India not listed (B) | (U) | Seedance 2/2.5 take first+last via Runway API [R3] | **India access unknown.** CapCut is reported blocked in India since 2020 (T, disputed). Test from his own connection; no VPN | [D1][D2][D4] |
| **Higgsfield** | "The free plan doesn't include a monthly credit allowance"; "limited set of models"; one generation at a time. Starter $19/mo = 270 credits | - | - | - | [HG1][HG2] |
| **Wan hosted** | wan.video is a JS shell: no terms readable [W3]. Wan 3.0 is #1 on the T2V board (closed weights) [AA2] | Wan 3 via Runway API: 2-30 s [R3] | Wan 3: first+last, keyframes need an `auto_*` ratio [R3] | (U) | [W3][AA2][R3] |
| **LTX Studio** | "800 one-time credits", watermark, lower resolution (search snippet of the official help page; page 403) (U) | - | - | - | [LT3] |
| **HunyuanVideo hosted** | The GitHub README links an official site ("Try our model!") plus TensorArt and tusi.cn; no quota, watermark or terms readable (U) | Model: 480p/720p, 121 frames default, 1080p via super-resolution [HV1] | (U) | (U) | [HV1] |
| **HF Spaces (ZeroGPU)** | Unauthenticated 2 min/day GPU, free account 5 min/day, PRO 40 min/day; one call = half an RTX Pro 6000 Blackwell (48 GB); Gradio only | Open-weights models only | Per Space | Hugging Face account (U) | [HF1] |
| **Canva create-video** (connected MCP) | Engines `seedance` and `h3max`; 5-30 s; 9:16 or 16:9; 480p/720p/768p; up to 8 reference images, 12 shots; the seedance path "may use a significant portion or all of your monthly AI limit"; free-plan allowance (U) | as left | reference images with roles; no explicit last-frame field | Owner's Canva plan unknown (U) | [C1] |
| Not worth chasing | Bing Video Creator (launched on Sora in 2025 (T); Sora app/API closed [PF1]) (U); Grok Imagine (free tier reportedly removed 2026-03-19 (T, U)); Meta AI video ("Muse Video" in development (T)) | | | | |

### 1.2 Terms on the free tier: watermark, commercial use (quotes) and one-line verdict

Verdicts are my inference from the Elo rank in 1.3 plus the known AI food tells in `ai-media-tools-2026-12.md` [PF1]; nobody hand-tested these tools (no sign-up allowed).

| Tool | Watermark on free output | Commercial use on free (quote) | Verdict for food / product / cinematic hero |
|---|---|---|---|
| **Flow** | "A visible watermark will be applied automatically for users in India, South Korea, and Vietnam" (a "Visible watermarking" toggle exists in the profile menu, but PF1 records that Pro accounts in India cannot remove the mark (U: F2 says only "applied automatically" for users not on the Ultra 20x plan and does not say the toggle is locked; tagged 2026-12-05, Verification 2); Ultra 20x excluded); invisible SynthID always [F2][PF1] | Flow help answer to "commercial purposes?": "The Terms of Service govern how these tools may be used, and must be consulted and followed in their entirety"; "Google won't claim ownership over that content" [F2]. Google's "Generative AI Additional Terms" "no longer apply" since 2024-05-22 [F7]. No explicit commercial-use grant on consumer plans found (U) [PF1] | Clean lane we already accepted. Omni 1.2 = mid-rank (#19), Veo 3.1 Lite = near the bottom of the board (#34): fine for pushes and reveals, risky for pours and cheese pulls |
| **Kling** | "Free exports include a Kling watermark" (T) [K4] | ToS 4.6: you may not use the Output "for any commercial purposes" unless Kling gives written permission; 4.5: label Output "Kling AI"; 4.4: "You own all intellectual property rights" [K1]. A second Kling document (path sits under the API docs, so its scope may be API customers only (U)) says 6.4 "commercial purposes is not restricted" [K2]. Member terms (not readable) reportedly allow paid members (T) | Kling 4.0 is top-6 for image-to-video: strongest previz; do not ship |
| **Luma** | "Generated content includes a watermark that cannot be removed, even if you later upgrade your subscription." | "Content generated under these plans is for personal use only. You do not have commercial usage rights." (page updated 2025-05-28) [L2] | No usable free video; not ranked on AA |
| **Runway** | "All videos generated on a Free plan feature a Runway watermark" (S) [R2] | Usage-rights page (S): "yours to use without any non-commercial restrictions from us"; plan-specific text not readable (403) (U) [R2] | 125 credits = a few tests; Gen-4.5 is first-frame only; not on AA |
| **Pika** | "Free plan exports have no watermark" [P1] | Free: "Not included: Commercial license" [P1] | Useless without paid credit packs |
| **Vidu** | ToS describes none but forbids removing "watermarks associated with the Services" (5.3.5) [V1] | 3.4 (the licence "to access and use Vidu and Vidu Content"): "personal, non-commercial purposes, for paid users, this license extends to commercial use". The ToS never says "Output", and 3.2 says Vidu "does not claim ownership" of content you create through the Services, so the free-tier status of generated clips is not spelled out (U): treat as non-commercial. 3.3 licence includes "artificial intelligence training" [V1] (scope fixed 2026-12-05, Verification 6) | Q4 Preview #26 = mid; no |
| **Hailuo** | Watermark on free (T) | (U) | MiniMax H3 is #7 I2V and #3 T2V [AA1][AA2]: best look among hosted free lanes if India access works; previz only |
| **PixVerse** | Watermark (T) | Free output limited to non-commercial (T, U) | V6 #33, V6 Max #22: cheap B-roll previz |
| **Dreamina / Seedance** | (U) | CapCut ToS (2026-04-15): commercial use "may vary depending on the CapCut product"; "We don't own your User Content." [D3] | Seedance 2.5 is #2 I2V: the best-looking free lane if reachable from India (U); previz until terms are read in the app |
| **Higgsfield** | "generations can carry a visible Higgsfield watermark" [HG1] | Help page silent; pricing table says Free "Not included" while a help article is reported to say plans do not matter (T) -> conflicting (U) [HG3] | Aggregator; free tier too thin |
| **LTX Studio** | Watermark (S) | "not suitable for commercial use" (S) [LT3] | LTX-2.5 is #33-#38: weakest |
| **Open weights** (Wan 2.1/2.2, HunyuanVideo-1.5, LTX-2.x) | none from the model | Wan 2.1 and 2.2: "licensed under the Apache 2.0 License" [W1][W2]. HunyuanVideo-1.5: territory excludes EU, UK, South Korea; >100 million MAU needs a licence; "Tencent claims no rights in Outputs You generate" [HV2]. LTX-2: "ltx-2-community-license-agreement", terms not read (U) [LT2] | Cleanest licences, weakest quality and a 5 min/day GPU quota on Spaces [HF1] |

### 1.3 Independent quality anchor (Artificial Analysis video arenas, fetched 2026-12-05)

| Model | Image-to-video Elo (rank) | Text-to-video Elo (rank) | Free route |
|---|---|---|---|
| Dreamina Seedance 2.5 | 1161 (#2) | 1153 (#5) | Dreamina (India (U)); Canva engine `seedance` [C1] |
| Kling 4.0 | 1137 (#6) | 1145 (#11) | Kling free (not shippable) |
| MiniMax H3 (768p) | 1135 (#7) | 1164 (#3) | Hailuo free (U); open weights, 33B (T) [MM1] |
| Wan 3.0 | 1112 (#16) | 1174 (#1) | wan.video (U); closed weights |
| Gemini Omni Flash 1.2 | 1086 (#19) | 1152 (#6) | Flow (his) |
| PixVerse V6 Max / V6 | 1051 (#22) / 933 (#33) | 1041 (#22) / 977 (#29) | PixVerse free |
| Grok Imagine Video 1.5 | 1048 (#23) | 1051 (#20) | free tier reportedly gone (T) |
| Vidu Q4 Preview | 1026 (#26) | (Q3 Pro 934, #34; Q4 not listed) | Vidu free |
| Veo 3.1 Lite / Veo 3.1 | 932 (#34) / 949 (#32) | 953 (#32) / 965 (#30) | Flow (his) |
| LTX-2.5 Pro / Fast | 912 (#38) / 916 (#37) | 933 (#35) / 939 (#33) | open weights |
| Runway, Luma, HunyuanVideo | not on either board | not on either board | - |

[AA1][AA2]. The pages show no snapshot date (only "(c) 2026"). Reading Elo the standard way, a 100-point gap is about a 64% preference (AA's exact scale (U)). Generic prompts, not food or product shots.

### 1.4 Open-weights video (the clean-licence lane) and why it is not a plan

- **Weights that exist:** Wan 2.1/2.2 (Apache-2.0), HunyuanVideo-1.5 (8.3B, 14 GB VRAM with offloading, 480p/720p, 1080p via super-resolution) [W1][W2][HV1], LTX-2 (19B params) and LTX-2.5 (released 2026-08-11) [LT1][LT2], MiniMax H3 (33B, "MiniMax H3 Community License", territory exclusions reported but disputed) (T, U) [MM1].
- **Where he can run them free:** HF Spaces on ZeroGPU: 5 min of GPU/day on a free account, queue priority "Medium"; the curated list is `huggingface.co/spaces/enzostvs/zero-gpu-spaces` [HF1]. One 720p clip can eat a big part of 5 minutes (U), so expect a handful of tries per day. HF's $0.10 free Inference Providers credit was reportedly removed on 2026-10-15 (T, U).
- **Quality:** LTX-2.5 sits at #33-#38, and Wan 2.2 is not on the boards; both are far below Omni 1.2. Use only if a licence-clean clip is required and Flow is out.

### 1.5 Canva MCP path (read, not called)

`create-video` can run Seedance or H3 Max from a production spec (5-30 s, 9:16 or 16:9, up to 8 reference images, 12 shots, `camera_movement` per shot); the H3 Max route is described without the "AI limit" warning and has a "Free film" style list, which may mean it is cheap or free inside Canva (U). The Seedance route is flagged as using "a significant portion or all of your monthly AI limit" [C1]. This is the only route I found to Seedance that does not depend on opening Dreamina from India. Canva's own terms and pricing pages returned 403 [CV1], so commercial status and the owner's allowance are (U) until he checks Settings, Billing.

### 1.6 Video verdict

No free video tool is both clean (no watermark) and commercially licensed at hero quality. Use the free lanes for previz and animatics, regenerate finals in Flow, and never publish watermarked pixels. Do not open extra accounts to farm daily credits (ToS risk, U).

---

## 2. AI IMAGES

| Tool | Free allowance and specs | Watermark | Commercial use on free (quote) | India / friction | Elo verdict [AA3] |
|---|---|---|---|---|---|
| **Flow images** (no plan) | Nano Banana Pro up to 20/day; NB 2.1 + NB 2 Lite up to 400/day combined; 2K upscale up to 200/day; 4K not available; "doesn't use monthly Flow credits"; resets 24 h after first use of a model. Plus/Pro: 100 and 1,000/day [F6]. Ingredients feed Frames/Ingredients video directly; refs work best on a plain or segmented background [F5] | SynthID always [F2]; visible mark on images (U) | "Google won't claim ownership over that content"; commercial use is deferred to the Terms of Service [F2]; no explicit grant found (U) [PF1] | India supported [F3] | NB 2.1 #10 (1172). Best free stills tool, and he has more on Pro |
| **Bing Image Creator** | 15 free fast creations/day; up to 200 prompts per 24 h in standard mode; model MAI-Image-2.6-Flash; image upload for edits; Microsoft account needed [B1] | Optional visible mark ("Choose whether to show a watermark"); content credentials may not be removed (Code of Conduct) [B1][B2] | "Microsoft does not claim ownership of Prompts, Creations"; no explicit commercial clause in the Mar 2026 terms [B2]; archived terms: "any legal personal, non-commercial purpose" (S) [B3]; Designer supplement "personal use only" (S) [B3] -> treat as non-commercial (U) | Regions not listed [B1] | MAI-Image-2.6-Flash #19 (1123). Good second opinion, no finals |
| **Adobe Firefly** | "Limited free daily generations for images and video" (no number); partner models "limited"; Standard US$9.99/mo = 2,000 credits [FF1] | Content Credentials attached automatically [FF1] | "Outputs generated with Adobe Firefly AI models can be used for commercial purposes." (general FAQ, not plan-specific). Partner models: the creator must check the partner's terms (S) [FF2] | Prices shown in USD only [FF1] | Not on the board: quality (U). Safest legal story for stills |
| **Canva AI image** | Free = limited monthly uses; one regional help page says "up to 20 uses" of Standard OR Premium AI tools (S) [CV2]. MCP `generate-image`: text or reference-image edit, 11 aspect ratios (1:1, 16:9, 9:16, 4:3, 3:2, 3:4, 2:3, 5:4, 4:5, 2:1, 1:2), returns a job id [C1] | (U) | Pricing, help and content-licence pages 403 [CV1] -> (U) | `en_in` help page exists (S) | "Canva Craft" #14 (1154). Launched 2026-10-22 as Canva's in-house model, "available to all Canva users" via Dream Lab, up to 2K, 30+ ratios, MCP support "coming" (T) [CV3]: whether `generate-image` uses Craft today (U) |
| **Ideogram** | **New accounts without a creator badge "start with zero free credits"**; accounts created before 2026-11-26 03:30 UTC may keep 30 credits/week if already eligible; weekly-credit images are public; Plus $20/mo [I1] | - | "We do not claim ownership of your generated images"; commercial not addressed (U) [I2] | - | Ideogram 4.0 #44 (1024): skip |
| **Leonardo** | Pricing and FAQ returned 403 [LE1]; blogs: 150 tokens/day, public generations (T, U) | - | (U) | - | Lucid Origin Ultra #102 (875): skip |
| **Krea** | "Free accounts get free compute units at signup" only [KR1] | - | Commercial-licence FAQ lists Basic, Pro, Max, Business, Enterprise and "does not include Free" [KR1] | - | skip |
| **Recraft** | Pricing table did not load [RC1] | - | "Images generated on the Free plan are owned by Recraft"; public gallery; "not licensed for commercial use" [RC1] | - | V4.1 #43: skip on free |
| **Meta AI** | Free across India via Facebook, Instagram, WhatsApp; limit unpublished; visible "Imagined with Meta AI" mark (T, U) [MT1] | (T) | (U) | - | Muse Image #17 (1126) |
| **Freepik** | Up to 20 AI images/day, Free plan "for personal use only" with attribution (S) [FP1] | (U) | personal only | - | skip |
| **Cloudflare Workers AI** (free API) | "10,000 Neurons per day at no charge", reset 00:00 UTC; Workers Free cannot go past it. flux-1-schnell 4.80 neurons per 512x512 tile + 9.60 per step; steps max 8 (default 4); prompt <= 2,048 chars; output base64 JPEG [CF1][CF2]. A 1024x1024 image at 4 steps = 4x4.8 + 4x9.6 = 57.6 neurons, about 170 images/day (derived; assumes tile and step charges add) | none stated (U) | Model page points to BFL's terms [CF2]; hosted-output status (U) | Needs a Cloudflare account (not created) | Older FLUX.1 class: bulk textures, bokeh, grain plates only |
| **BFL API / FLUX weights** | No free tier found. "All images generated through the BFL API include full commercial usage rights." Local: FLUX.2 klein 4B Apache-2.0; klein 9B, FLUX.2 dev and Kontext dev need a commercial licence [BFL1]. FLUX 3 Image Klein (5.6B) = "FLUX Kommunity License", free commercial use under US$5M annual revenue (press, 2026-10-15) [BFL2] | - | as left | - | FLUX 3.1 Image #7-#8 (closed), Klein #34 |

**Licence chain rule.** A still from a non-commercial tool, used as the start frame of a clip, makes the clip non-commercial in practice. Keep a per-asset ledger (tool, plan, date, licence, attribution text) before any asset enters the site.

---

## 3. FREE 3D ASSETS and image-to-3D (for a plain three.js scene)

| Source | Free offer | Licence (quote) | Notes / traps |
|---|---|---|---|
| **Kenney** | Food Kit: "200 assets" in the 3D category [KN2] | "all game assets on the asset pages are public domain licensed (CC0)"; "even in commercial projects"; "Attribution is not required" [KN1][KN2] | Formats not stated on the page (U): check the zip for GLB |
| **Poly Haven** | CC0 "assets" (HDRIs, textures, models; catalogue not re-checked) [PH1] | "Our assets are all licensed as CC0"; "You can use our assets for any purpose" incl. commercial; credit not required [PH1] | HDRIs and PBR textures are the real win for photoreal plates and three.js environment maps |
| **ambientCG** | CC0 PBR materials | "All ambientCG assets are provided under the Creative Commons CC0 1.0 Universal License"; commercial allowed [AC1] | Table, wood, steel, tile textures |
| **Quaternius** | Packs incl. "Ultimate Food Pack", "Junk Food Pack", "Sushi Restaurant Kit" [QU2] | **Not CC0**: Quaternius Asset License v1.0: "free of charge, in personal, educational, and commercial games"; "No attribution is required"; "You just can't resell or redistribute the assets themselves as assets" [QU1] | A GLB on a public site is downloadable by every visitor: ship modified, merged, optimised meshes, never the raw pack (QAL 3a applies "regardless of how much the Assets have been modified" and exempts only "a completed Product that merely incorporates the Assets", so the safeguard is shipping them inside the finished site, not the modification; clarified 2026-12-05) |
| **Sketchfab** | "500,000+ free models, licensed under Creative Commons", Download API (Beta), most usable commercially [SK2]. Epic announced the sale to KitBash on 2026-08-10 and reports say downloads continue (T) [SK3]; the 2024 plan to end free licensing [SK1] is not confirmed for 2026 (U) | Per model: use only CC0 and CC BY; avoid BY-SA, BY-NC, BY-ND. The 2024 plan said CC0 and BY-SA/NC/ND models cannot migrate to Fab and stay downloadable only until Sketchfab ends licensing [SK1] (status after the KitBash sale (U)). API users must show the licence and credit Sketchfab (S) | Attribution page needed for CC BY; OAuth login for downloads (S) |
| **Meshy** (image/text to 3D) | Free: 100 credits/month (reset 00:00 UTC on the 1st), up to 10 assets/month, 10 "Meshy 6 Lite" downloads (untextured models only; textured models and Meshy 6, Meshy 7, T2.5 and 3D Agent models "can't be downloaded on the Free plan" [ME2]), 1 concurrent task, low priority, no API. Prices shown in INR (Starter Rs 850) [ME1] | "CC BY 4.0 license (commercial use with attribution)" [ME1]; "All models generated on the Free plan are licensed under CC BY 4.0. You may use them commercially, but you must credit Meshy when doing so. For private asset ownership with no attribution requirement, you'll need a paid plan." [ME2]. (The earlier quote "Free-plan assets are not private" is not on any Meshy page I could read; fixed 2026-12-05, Verification 8.) | Attribution required. Free = untextured downloads only, weak for a food hero. Whether Free outputs are listed publicly is not stated (U). Mesh quality needs review (U) |
| **Tripo** | Pricing page 403 [TR1]; blogs: 300 (or 200) credits/month, CC BY 4.0 on free, public (T, U) | (U) | Do not use until terms are read in-app |
| **Hunyuan3D** | Open weights: ~6 GB VRAM shape, ~16 GB shape+texture [HU1]; hosted site 3d.hunyuan.tencent.com, "20 complimentary generations per day" at the 2025-11 launch (T, U) [HU3] | Territory "excluding the territory of the European Union, United Kingdom and South Korea" (India OK); licence request above 1 million MAU; "Tencent claims no rights in Outputs You generate" [HU2] | Cannot run locally (VRAM) |
| **Rodin / Hyper3D** | Free: "Free previews for some models"; "Direct credits cost $1.5 per credit"; commercial licence listed only in the Business column; Creator $30/mo ($24 yearly) [RO1] | Free commercial rights not shown -> (U) | Pay-per-download: not free in practice |
| **TRELLIS (Microsoft)** | Open weights 342M-2.0B params; "at least 16GB" NVIDIA GPU; exports textured GLB; live demo Space [TL1] | "MIT License" for models and most code; submodules "may have different licenses" [TL1] | Best clean-licence image-to-3D, via the HF Space (ZeroGPU quota [HF1]) |

Web pipeline: optimise every GLB with gltf-transform (Draco or meshopt, KTX2, WebP) as in the installed `threejs-asset-pipeline` skill, pinned `@gltf-transform/cli@4.5.1` [PF4].

---

## 4. LOCAL / OPEN-SOURCE on THIS machine (CPU only)

**Measured facts [M1] (2026-12-05).** Intel Core i5-1235U (10 cores / 12 threads); GPUs: **NVIDIA GeForce MX550 (reported 2 GB)** and Intel Iris Xe; RAM 15.7 GB, **3.61 GB free** at the check; C: 70.7 GB and D: 77.9 GB free. ffmpeg 9.1 (gyan.dev full build) has libwebp, libwebp_anim, libvpx-vp9, libsvtav1, libaom, libx264/265, Vulkan, libplacebo, libvmaf, vidstab, and the filters xfade, minterpolate, loop, tpad, tmix, cas, deband, zscale [M2].

| Task | Verdict on this machine | Evidence |
|---|---|---|
| **Depth for parallax** | **Feasible.** Depth Anything V2 Small: 24.8M params, Apache-2.0 (Base/Large/Giant are CC-BY-NC-4.0). Depth Anything 3 Small: Apache-2.0 on its model card (the card prints both 0.08B and 34.3M params) [DA1][DA2]. CPU speed per image not published: expect seconds, not minutes (U, not run) | Official Transformers support for V2-Small-hf [DA1] |
| **The still-to-film skill** | Its `prep_plate.py` pulls Swin2SR x4 (`caidas/swin2SR-realworld-sr-x4-64-bsrgan-psnr`, Apache-2.0 [SW1]) and **Depth-Anything-V2-Large (non-commercial)** [PF5][PF4]. Switch the depth model to V2-Small before any run. Swin2SR on CPU is slow (U); prefer Real-ESRGAN ncnn | [PF4][PF5] |
| **Upscale stills** | Feasible via Vulkan: `realesrgan-ncnn-vulkan` needs "No CUDA or PyTorch", works on "Intel/AMD/Nvidia GPU", BSD-3-Clause [RE1]. Use small tiles because VRAM is 2 GB. Upscayl (AGPL-3.0 app) says "many integrated graphics chips won't work" [UP1] | Speed on Iris Xe / MX550 not measured (U) |
| **Small image models** | Borderline. FastSD CPU: SDXS-512 1 step 0.82 s on an i7-12700 with OpenVINO + TAESD; LCM minimum 2 GB RAM; FLUX.3 Image Klein 512x512 needs "around 8 to 9 GB" RAM; FLUX.1-schnell "around 30GB" [FS1]. This laptop has a low-power U-series chip and 3.6 GB free RAM: SD1.5-class or SDXS only, probably 2-3x slower than that i7 (U), quality far below web tools. stable-diffusion.cpp (MIT) lists SD1.x, SDXL, FLUX and Wan2.1/2.2 plus a CPU (AVX/AVX2/AVX512) backend but publishes no speeds [SD1] | Weight licences differ per model (SD Turbo family (U), Fibo 2.0 Edit Turbo CC BY-NC [FS1]) |
| **Local video generation** | **Not feasible.** Wan 2.1 1.3B needs "8.19 GB VRAM" and takes "about 4 minutes" for 5 s of 480p on an RTX 4090 [W1]; Wan 2.2 TI2V-5B needs "at least 24GB VRAM" [W2]; HunyuanVideo-1.5 "14 GB (with model offloading)" [HV1]; LTX-2 is 19B params [LT2]; MiniMax H3 is 33B (T) [MM1]. This machine has 2 GB VRAM and 3.6 GB free RAM, so even the weights do not fit; CPU offload would take hours per clip (derived, U) | [W1][W2][HV1][LT2] |

---

## 5. POST tools (upscale, cut-outs, interpolation, loops, frame sequences)

| Job | Tool and licence | Runs here? | Traps |
|---|---|---|---|
| Upscale stills | Flow 2K upscale up to 200/day even with no plan [F6]; Real-ESRGAN ncnn (BSD-3-Clause) [RE1]; Swin2SR (Apache-2.0) [SW1] | yes | Real-ESRGAN weight licences are not stated on the repo page [RE1] (U); Upscayl bundles community models with their own licences [UP1] |
| Upscale clips | Flow: 720p/1080p upscale is 0 credits for 1-10 s but Plus/Pro/Ultra only [F1]; Omni 360p clips can go to 1080p [F4] | yes (cloud) | Free no-plan users cannot upscale video |
| Cut-outs | `rembg` is MIT but "Model weights carry their own licenses" [RM1]. Use **BiRefNet** (MIT repo and HF card [BR1][BR2]; inference 4.8 GB FP32 / 3.5 GB FP16 on GPU, so use the lite model or close apps) or **U2-Net / u2netp 4.7 MB** (repo Apache-2.0, weights licence not stated (U)) [U2]. IS-Net `isnet-general-use`: code Apache-2.0, weights licence not stated, dataset terms separate [DIS]. Canva `remove-background` (needs the image in his Canva account; plan limits (U)) [C1] | yes (CPU, slow for BiRefNet full) | **BRIA RMBG-2.0 = CC BY-NC 4.0** ("Commercial use is subject to a commercial agreement with BRIA") [RMBG]; rembg itself warns the same [RM1]. **@imgly/background-removal = AGPL-3.0** [IM]. `ben3` carries DINOv3-licence restrictions [RM1] |
| Frame interpolation | RIFE (MIT) [RF1]; `rife-ncnn-vulkan` portable build, "Intel, AMD, Nvidia GPUs", folder mode `-i in/ -o out/` [RF2]; ffmpeg `minterpolate` (below) | ncnn: expected yes (U, not run); ffmpeg: measured | AI clips with fast motion ghost after interpolation (U) |
| Loops | ffmpeg `xfade` loop or ping-pong (below) | measured | Needs RAM: ping-pong `reverse` holds the whole clip (8 s of 1080p is about 0.6 GB per copy, derived) |
| Video to WebP | ffmpeg `libwebp` / `libwebp_anim` | measured | 96 frames x file size is the real payload: check before committing (U) |

**Commands tested on this machine** (synthetic `testsrc2` input, `-f null` output, nothing written; ffmpeg prints progress on stderr so PowerShell shows "NativeCommandError" noise that is harmless) [M2]:

```
# A. Seamless loop: crossfade the last 1 s into the first 1 s (8 s in -> 7 s loop). Tested: 168 frames out in 2.4 s wall at 1280x720.
ffmpeg -i clip.mp4 -filter_complex "[0:v]split=3[a][b][c];[a]trim=start=0:end=1,setpts=PTS-STARTPTS[head];[b]trim=start=7:end=8,setpts=PTS-STARTPTS[tail];[c]trim=start=1:end=7,setpts=PTS-STARTPTS[body];[tail][head]xfade=transition=fade:duration=1:offset=0[x];[x][body]concat=n=2:v=1:a=0[out]" -map "[out]" -an -c:v libx264 -crf 20 -pix_fmt yuv420p -movflags +faststart loop.mp4

# B. Ping-pong (forward + reversed): only for non-physical motion (rotate, float). Tested: 384 frames out for an 8 s source.
ffmpeg -i clip.mp4 -filter_complex "[0:v]split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1:a=0[out]" -map "[out]" -an pingpong.mp4

# C. Scroll-scrub frame sequence (Lime Duo style): 12 fps, 960 px wide, WebP. Tested: 96 frames in 5.6 s (about 17 fps encode) on a synthetic source.
ffmpeg -i clip.mp4 -vf "fps=12,scale=960:-2:flags=lanczos" -c:v libwebp -quality 78 -compression_level 5 -preset picture frames/f_%04d.webp

# D. Short animated WebP for small UI loops (libwebp_anim tested; no audio).
ffmpeg -i clip.mp4 -vf "fps=15,scale=640:-2" -c:v libwebp_anim -loop 0 -quality 70 -compression_level 4 out.webp

# E. Interpolation fallback. Tested at 640x360, 24 -> 48 fps: 0.36x real time, so about 4x slower at 720p (derived, U): roughly 1-2 minutes per 8 s clip.
ffmpeg -i in.mp4 -vf "minterpolate=fps=48:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1" out48.mp4

# F. (not run) all-intra video for fast currentTime scrubbing instead of 96 images
ffmpeg -i clip.mp4 -an -c:v libx264 -g 1 -crf 23 -preset slow -pix_fmt yuv420p -movflags +faststart scrub.mp4
```

Synthetic test sources compress far better than real footage, so file sizes and encode times on real clips will differ.

---

## 6. INDIA notes

- **Availability.** Flow lists India as supported [F3]. Dreamina/CapCut India status is unclear and some blogs say CapCut is blocked (disputed) [D4]: test from his own connection and do not use a VPN to get around a block (ToS and legal risk (U)). CapCut's newsroom lists the Seedance 2.0 rollout markets without India (T); Seedance reaches Indian users officially only through paid API resellers such as Segmind and BytePlus ModelArk (T) [D5], not researched here. No India block was found for Kling, Hailuo, Vidu, PixVerse, Runway, Pika, Higgsfield or Luma, but nothing was tested (U).
- **Payment.** Meshy prices in INR [ME1]; Adobe shows USD only [FF1]; one blog says Kling takes international cards and UPI is unclear (T) [K4]. Indian-card failures on foreign subscriptions are commonly reported (U). Whether free sign-ups ask for a card or phone OTP is unverified (no sign-up allowed); paid upgrades were not researched.
- **Visible watermark.** Automatic in Flow for India, South Korea and Vietnam, except AI Ultra 20x [F2].
- **Law and labelling.** IT Rules synthetic-media amendment and ASCI guidelines are summarised in [PF1]; not legal advice.

## 7. Five owner-side checks (about 10 minutes, no purchase)

I could not sign up, so sign-up friction (phone OTP, card on file, region lock) is unverified for every closed tool. If he wants, he can screenshot and paste:
1. Flow credits panel (confirms 50/day + 1,000/month and per-model costs).
2. `dreamina.capcut.com` from his own network without VPN: does it load, can he sign in, what daily credits, is Seedance selectable, what do its pricing and terms say about watermark and commercial use.
3. Kling: sign in with Google, screenshot the credits panel and the Membership page lines on commercial use and watermark.
4. Canva: Settings, Billing, AI usage. Decides whether Claude's Canva MCP (`generate-image`, `remove-background`, `create-video`) is worth using.
5. Bing Image Creator: only if he wants it for finals, ask Microsoft support for the commercial status in writing.

---

## 8. DECISION TABLE (task -> best free option -> fallback -> limits / risks)

| Task | Best free option | Fallback | Limits / risks |
|---|---|---|---|
| Hero stills and plates (photoreal food, objects) | Flow images: NB 2.1 / NB Pro (no plan: 400 + 20 per day; Pro: 1,000 + 100) [F6] | ChatGPT Images (his Plus); Bing MAI-Image 15 fast/day for ideas [B1] | Text gibberish (Hindi/English); Bing commercial status unclear [B2]; keep type as DOM text [PF3] |
| One consistent look across 6-10 stills | Flow Ingredients, subject on plain or segmented background [F5] | ChatGPT saved references [PF1] | Drift between batches; log every prompt and seed |
| 8-s hero clip from a still (final) | Flow Veo 3.1 Lite (first+last, 10 credits) or Omni 1.2 (Frames, web) [F1][F4] | Same still, other tool only for previz | India visible watermark: crop by composition [F2][PF3]; Veo Lite ranks low (#34) [AA1] |
| Cheap previz of motion and camera | Flow Omni 1.2 at 360p, 1 credit/s [F1] | Kling / Hailuo / Dreamina / Runway free lanes [K4][H3][D1][R1] | Watermarked, non-commercial, never ship; India access (U) |
| Seamless background loop | ffmpeg xfade loop (A) [M2] | Ping-pong (B) for rotating or floating objects; start frame = end frame in Flow Frames (U) | RAM at 1080p; AI clips may drift |
| One object travelling through sections (ROSSO / Wake the Beans) | Chain clips: last frame of clip N = first frame of N+1 via Flow Frames [F4] | Single long Omni clip 3-15 s on Pro [F4] | Identity drift between clips; extract the last frame with ffmpeg (not run here) |
| Raise frame rate 24 -> 48/60 | `rife-ncnn-vulkan` (MIT) [RF2] | ffmpeg minterpolate (E) [M2] | Ghosting; ncnn speed on Iris Xe not measured |
| Clip 720p -> 1080p | Flow upscale, 0 credits for 1-10 s on Pro [F1] | Real-ESRGAN per frame (slow) [RE1] | No-plan accounts cannot upscale video |
| Still -> scroll-scrub frames | ffmpeg WebP 12 fps, 960 px (C) [M2] | All-intra MP4 (F, not run) | Payload: 96 images; test on a throttled phone in Q pass |
| Product cut-out with alpha | rembg + BiRefNet-lite or u2netp [RM1][BR1][U2] | Canva remove-background (plan (U)) [C1] | RMBG-2.0 NC and imgly AGPL are banned [RMBG][IM] |
| Depth map for 2.5D parallax | Depth Anything V2 Small (Apache-2.0) [DA1] | Depth Anything 3 Small (Apache-2.0) [DA2] | V2 Base/Large are NC; the skill defaults to Large [PF4] |
| 3D props in three.js | Kenney Food Kit + Poly Haven + ambientCG (CC0) [KN2][PH1][AC1] | Quaternius (QAL), Sketchfab filtered to CC0/CC BY [QU1][SK2] | Attribution list for CC BY; do not ship raw packs; optimise GLBs |
| Hero object from one image | TRELLIS (MIT) on a HF Space [TL1] | Meshy free (10 assets/month, CC BY 4.0, untextured downloads only) [ME1][ME2] | Mesh quality (U); Meshy needs attribution |
| Jelly hover / cursor UI components | React Bits "MIT + Commons Clause, free for personal and commercial use" [RB] | Own spring system with the GSAP skills [PF3] | Commons Clause: do not resell the components; read per-effect third-party notices [RB] |
| Bulk textures and backgrounds by API | Cloudflare Workers AI FLUX.1 schnell, ~170 x 1024 px per day free (derived) [CF1] | FastSD CPU locally [FS1] | Older model class; hosted-output terms (U) |

---

## 9. STACK for Restonu (what to generate where)

- **Stills.** Master in Flow (Nano Banana, Ingredients with plain-background references), ChatGPT Images for layout-heavy boards. Free extras only for ideas: Bing MAI-Image. No Ideogram (zero free credits for new accounts), no Recraft/Krea/Leonardo free (public, not commercial). Generate text-free; Hindi and Gujarati stay DOM text [PF3].
- **8-s clips.** Finals only in Flow Pro. Budget (derived from [F1]): Omni 1.2 8 s = 24 credits at 720p or 8 at 360p; Veo 3.1 Lite = 10 per clip. Plan: previz at 360p (8 credits), final at 720p (24), then free 1080p upscale (Pro). The daily 50 alone buys two 8-s Omni finals or five Veo Lite clips. Dreamina / Kling / Hailuo / Runway free lanes = previz and a second opinion; never publish their pixels.
- **Loops.** ffmpeg A for steam, light, ambient; ping-pong B only for non-physical motion; try Flow Frames with start = end frame for a native loop (U).
- **3D props.** CC0 first (Kenney, Poly Haven, ambientCG), Quaternius second (modify and optimise), one-off hero objects via TRELLIS or Meshy with the attribution cost; plain three.js, `next/dynamic({ssr:false})` per the skills [PF4].
- **UI** (read as: interaction components, icons, motion art). React Bits for the hover/cursor feel he liked in RasoiDesk cards [PF2][RB]; Lottie Creator MCP and the free asset licences already listed (unDraw, Open Peeps CC0; avoid Storyset attribution and Mixkit non-commercial) [PF1].
- **Guardrails.** Per-asset licence ledger (tool, plan, date, licence, attribution). No VPN to bypass geo-blocks. Keep "AI-generated / illustrative" credit line and no fabricated faces or testimonials [PF3]. A paid month on Kling or Dreamina is an owner decision (not researched).

---

## 10. TRAPS ranked (watermark and commercial use, worst first)

1. **Shipping explicitly non-commercial free output:** Luma [L2], Kling ToS 4.6 [K1], Vidu free (its licence to use the service and Vidu Content is non-commercial; generated output is not named, so (U) and treated the same; fixed 2026-12-05) [V1], Recraft free ("owned by Recraft", not licensed for commercial use) [RC1], Krea Free (outside the commercial list) [KR1], Freepik Free (S) [FP1], Pika Free ("Not included: Commercial license") [P1].
2. **Licence chain:** a non-commercial still seeding a clip (or the reverse) contaminates the clip.
3. **Removing watermarks or provenance:** Vidu forbids it (5.3.5) [V1]; Bing forbids removing content credentials [B2]; Luma's mark is permanent [L2]; project rule is crop-by-composition only [PF3]. Free-tier marks on Kling, Runway, Higgsfield, PixVerse, Hailuo cannot be shipped.
4. **Unclear commercial status treated as clear:** Bing Image Creator, Dreamina, PixVerse, Hailuo, Higgsfield (docs conflict), Runway free, Canva AI, Meta AI, Tripo free, Cloudflare-hosted FLUX. Default = previz only until written confirmation.
5. **Public, or no private ownership:** Ideogram free is public [I1]; Recraft gallery [RC1]; Leonardo free (T); Meshy free has no private ownership (a paid plan is needed [ME2]) but a public listing is not stated (U; fixed 2026-12-05): unreleased brand work can become visible.
6. **Training licences on what you upload:** Vidu licence includes "artificial intelligence training" [V1]; Kling holds a licence to Input and Output (4.7.1) [K1]; Microsoft may use Prompts and Creations [B2]. Do not upload customer data or unreleased brand assets.
7. **Weight licences:** Depth Anything V2 Base/Large CC-BY-NC [DA1] (still-to-film default is Large [PF4]); RMBG-2.0 CC BY-NC [RMBG]; imgly AGPL-3.0 [IM]; FLUX.2 dev / klein 9B / Kontext dev need a commercial licence for self-hosting (BFL API output is covered) [BFL1]; Hunyuan3D and HunyuanVideo exclude the EU, UK, South Korea [HU2][HV2]; MiniMax H3 territory terms disputed (U) [MM1]; LTX-2 terms unread (U).
8. **CC BY attribution debt:** Meshy free, Tripo free (U), Sketchfab CC BY [ME1][SK2]; filter out CC BY-SA, BY-NC, BY-ND.
9. **Quaternius redistribution clause** ("can't resell or redistribute the assets themselves as assets") when GLBs ship to browsers [QU1].
10. **Throttles and retirements:** Flow free video can be blocked 19:30-22:30 IST [F1]; ZeroGPU 5 min/day [HF1]; Runway credits are one-time [R1]; Veo Fast/Quality and Omni 1.1 retire today [F1]; Pika is credit-packs-only [P1]; Ideogram new accounts get nothing [I1].
11. **AI disclosure:** SynthID/C2PA stay; ASCI and IT-Rules labelling duties are summarised in `ai-media-tools-2026-12.md` [PF1].

---

## 11. PROMPT-COMPATIBILITY notes

Camera words: write one main move per shot with the vocabulary in `.claude/skills/shot-director/references/moves.md` [PF6]; tools differ in how literally they obey it.

| Tool or model | First frame | Last frame | Reference images | Camera words and syntax | Notes |
|---|---|---|---|---|---|
| Flow Omni Flash 1.2 | Yes ("Frames", web only) [F4] | The Frames UI has an end-frame slot [F5]; first+last for Omni 1.2 is not spelled out in the matrix [F4] (U) | Ingredients; `@name`; up to 6 images and 2 characters per PF1 (U) | No camera-control UI; prompt = subject, action, environment, lighting, style [F5] | 3-10 s free, 3-15 s paid; voices only with ingredients [F5] |
| Flow Veo 3.1 Lite | Yes | First+last [F4]; Veo 3.1 and Fast do not support last-only [R3], Lite assumed the same (U) | Ingredients allowed, "8s only" [F4] | same | 4/6/8 s, 720p |
| MiniMax H3 (API docs) | `role: first_frame` | `role: last_frame` | up to 9 images + 3 videos + 3 audio, 12 files max [H1] | Lowercase tags after key phrases: `[pan]`, `[zoom]`, `[static]` [H1] | 4-15 s integers; 768P / 2K |
| Luma Ray 2 (older API docs) | `frame0` | `frame1` | - | Phrase such as "camera orbit left"; list at `GET /generations/camera_motion/list`; `concepts` e.g. `dolly_zoom`; `loop: true` [L4] | Ray 3.x docs not read (U) |
| Runway API models [R3] | First only: gen4.5, gen4_turbo, happyhorse_1_0, gemini_omni_flash, grok_imagine_1_5 (+lite), kling_4_flash | First+last: veo3.1 (+fast), kling3.0 and klingO3 families, kling2.5_turbo_pro, seedance2 / 2.5 families, gemini_omni_flash_1.1/1.2, h3_max, kling_4 (also a middle frame), hailuo3 family, wan3 (+prime) | seedance2/2.5, hailuo3, wan3: keyframes and references cannot be mixed | - | wan3 keyframes need an `auto_*` ratio. These are model capabilities in Runway's paid API; the vendors' free apps may expose fewer |
| Kling app | (U) | (U) | (U) | Official API doc is a JS shell [K3] | Previz only |
| Dreamina Seedance | App (U); Seedance 2/2.5 API: yes [R3] | App (U); API: yes [R3] | App (U); not mixable with keyframes on seedance2/2.5 [R3] | (U) | Canva exposes it with up to 8 reference images and per-shot `camera_movement` (one move, "or locked-off") [C1] |
| PixVerse | (T) | (T) "requires both" frames | (U) | (U) | Free access (U) |
| Wan 2.1 / 2.2 open | I2V yes [W2] | First-last not mentioned on the README (U) [W2] | - | - | |
| Images -> video seeds | Nano Banana output goes straight into Flow Frames/Ingredients [F5] | | Canva `generate-image` accepts reference images and 11 ratios [C1] | | Plain or segmented backgrounds for product references [F5] |

---

## 12. SOURCES (appendix; all fetched 2026-12-05 unless the note gives another date)

| ID | URL or path | Type | Page date and note |
|---|---|---|---|
| F1 | support.google.com/flow/answer/16526234 | V | no date shown ((c) 2026): credits, costs, retirements, peak hours |
| F2 | support.google.com/flow/answer/16353333 | V | requirements, India watermark, SynthID |
| F3 | support.google.com/flow/answer/16353544 | V | supported countries incl. India |
| F4 | support.google.com/flow/answer/16352836 | V | models and features matrix |
| F5 | support.google.com/flow/answer/16353334 | V | create videos, Frames, Ingredients |
| F6 | support.google.com/flow/answer/16729550 | V | image models and daily caps |
| F7 | policies.google.com/terms/generative-ai | V | last modified 2023-08-09; no longer applies since 2024-05-22 |
| K1 | kling.ai/docs/user-policy | V | ToS, last updated 2026/04/21 |
| K2 | kling.ai/document-api/guides/protocols/paid-service.md | V | paid-service terms, release 2026-04-21; path sits under the API docs, scope (U) |
| K3 | kling.ai/dev/pricing; kling.ai/membership/membership-plan; kling.ai/document-api/apiReference/model/imageToVideo | blocked | API-only or JS shells; kling.ai/docs/payment-policy returned only navigation |
| K4 | aireiter.com/blog/kling-ai-free-tier-2026; marcandrews.com/kling-ai-free-plan-2026-what-66-credits-buys/; pollo.ai/hub/how-to-use-kling-ai-in-india | T | seen in search results, not fetched |
| L1 | lumalabs.ai/pricing | V | no free plan listed |
| L2 | lumalabs.ai/learning-hub/licensing | V | updated 2025-05-28 (older than the pricing change) |
| L3 | lumalabs.ai/learning-hub/payments-subscriptions | V | updated 2026-01-25 |
| L4 | docs.lumalabs.ai/docs/video-generation | V | Ray 2 era docs |
| R1 | runway.com/pricing | V | |
| R2 | help.runwayml.com/hc/en-us/articles/50404627334547-Free-plan-details and .../18927776141715-Usage-rights | S | both 403; wording from search snippets |
| R3 | docs.dev.runwayml.com/api/ | V | first 100,000 of 331,869 characters read |
| P1 | pika.art/pricing | V | |
| V1 | vidu.com/terms | V | "July 3, 2026" |
| V2 | vidu.com/pricing | blocked | JS: "Loading pricing plans..." |
| V3 | wavespeed.ai/blog/cost-and-billing/vidu-ai-pricing-2026/; autogpt.net/ai-tool/vidu-ai/ | T | search results only; reseller |
| H1 | platform.minimax.io/docs/guides/video-generation | V | API doc for MiniMax-H3 |
| H2 | hailuoai.video/pricing and /protocol?type=terms | blocked | JS shell |
| H3 | wavespeed.ai/blog/cost-and-billing/hailuo-ai-pricing-2026/ | T | 2026-11-18, competing reseller |
| PX1 | atlascloud.ai/blog/guides/pixverse-ai-free | T | 2026-07-14, reseller; says PixVerse publishes no free-tier terms page |
| PX2 | app.pixverse.ai/subscribe (403); pixverse.ai/en/terms (404); docs.platform.pixverse.ai (billing page only) | blocked | |
| D1 | dreamina.capcut.com/ai-image/dreamina-daily-credits-for-image-and-video | B | 2026-11-13, vendor marketing |
| D2 | dreamina.capcut.com/seedance/how-to-access-seedance-2-5 | B | 2026-10-23, vendor marketing |
| D3 | dreamina.capcut.com/clause/terms-of-service | V | CapCut ToS, last updated 2026-04-15 |
| D4 | search results on CapCut/Dreamina in India (dicloak.com, fluxnote.io, videowizardtools.com) | T | CapCut ban status disputed; Dreamina India not stated |
| D5 | capcut.com/newsroom/dreamina-seedance-2; blog.segmind.com/seedance-2-0-by-bytedance-is-now-available-for-indian-users-via-segmind/; byteplus.com/blog/dreamina-seedance2-0 | T | search results only; rollout list excludes India; reseller and API routes |
| HG1 | higgsfield.ai/creator-hub/help-center/plans/what-does-the-free-plan-include | V | last modified 2026-11-11 |
| HG2 | higgsfield.ai/pricing.md | V | USD, US customers |
| HG3 | creatify.ai/blog/is-higgsfield-free-free-plan-trials-and-promo-codes-explained-(2026); roborhythms.com; zsky.ai | T | search results only; conflicting |
| W1 | github.com/Wan-Video/Wan2.1 | V | Apache-2.0, VRAM, 4 min on RTX 4090 |
| W2 | github.com/Wan-Video/Wan2.2 | V | Apache-2.0, TI2V-5B 24 GB |
| W3 | wan.video | blocked | JS shell |
| LT1 | github.com/Lightricks/LTX-Video | V | LTX-2.5 released 2026-08-11 |
| LT2 | huggingface.co/Lightricks/LTX-2 | V | 19B params, community licence |
| LT3 | help.ltx.io/hc/en-us/articles/32039381455122 and ltx.io/studio/pricing | S | 403 / parse error; wording from search snippet |
| HV1 | github.com/Tencent-Hunyuan/HunyuanVideo-1.5 | V | 8.3B, 14 GB with offloading |
| HV2 | raw.githubusercontent.com/Tencent-Hunyuan/HunyuanVideo-1.5/main/LICENSE | V | territory and MAU clauses |
| MM1 | rits.shanghai.nyu.edu/ai/minimax-ships-h3-weights-with-the-us-and-eu-excluded/ and related | T | search results only; H3 weights released 2026-08-03 per reports |
| HF1 | huggingface.co/docs/hub/spaces-zerogpu | V | quotas and hardware |
| AA1 | artificialanalysis.ai/video/leaderboard/image-to-video | V | no snapshot date |
| AA2 | artificialanalysis.ai/video/leaderboard/text-to-video | V | no snapshot date |
| AA3 | artificialanalysis.ai/image/leaderboard/text-to-image | V | no snapshot date |
| I1 | docs.ideogram.ai/plans-and-pricing/available-plans | V | prices verified 2026-10-15; credit rules from 2026-11-26 |
| I2 | ideogram.ai/pricing | V | |
| KR1 | krea.ai/pricing | V | |
| FF1 | adobe.com/products/firefly/plans.html | V | promo "Ends Dec 6" |
| FF2 | helpx.adobe.com/firefly/get-set-up/learn-the-basics/non-adobe-models-in-adobe-products.html | S | search snippets; helpx credits FAQ returned 403 |
| RC1 | recraft.ai/pricing | V | pricing table did not load |
| B1 | bing.com/images/create/ai-image-generator/faq | V | |
| B2 | bing.com/new/termsofuseimagecreator | V | "Last Updated: March, 2026" |
| B3 | microsoft.com/en-us/microsoft-copilot/for-individuals/termsofuse/archives; designer.microsoft.com/consumerTermsOfUse | S | archived terms and Designer supplement, snippets |
| LE1 | leonardo.ai/pricing/ and leonardo.ai/faq | blocked | 403; blog figures (dev.to/techsifted, dailyaifixs.com, flowith.io) are T |
| BFL1 | help.bfl.ai/articles/4375863104-can-i-use-the-api-for-a-commercial-application | V | "Last updated 5 months ago" |
| BFL2 | venturebeat.com/technology/black-forest-labs-opens-flux-3-image-klein-weights-with-free-commercial-use-limited-to-smaller-businesses | T | press, 2026-10-15 |
| CF1 | developers.cloudflare.com/workers-ai/platform/pricing/ | V | dateModified 2026-11-18 |
| CF2 | developers.cloudflare.com/workers-ai/models/flux-1-schnell/ | V | |
| CV1 | canva.com/pricing, /help/ai-access/, /en_in/help/ai-access/, /policies/ai-product-terms/, /policies/content-license-agreement/ | blocked | all 403 |
| CV2 | canva.com help pages "ai-access" in search results | S | wording differs by region |
| CV3 | canva.com/newsroom/news/canva-craft/; techradar.com/pro/canva-launches-craft-its-first-image-generation-model-trained-on-human-designed-templates | T | launch 2026-10-22 per search results; not fetched |
| MT1 | thebridgechronicle.com/tech/meta-ai-create-star-any-scene-free-india; morphed.app/blog/meta-ai-image-generator-limits | T | search results only |
| FP1 | freepik.com/ai/faq/how-can-i-use-the-ai-tools-as-a-free-user (403); freepik.es/ai/docs/ai-credits-and-limits | S | search snippets |
| PH1 | polyhaven.com/license | V | no date |
| KN1 | kenney.nl/support | V | |
| KN2 | kenney.nl/assets/food-kit | V | "CC0 License", 200 assets |
| QU1 | quaternius.com/license.html | V | QAL v1.0 |
| QU2 | quaternius.com | V | pack list; no licence text on the page |
| AC1 | docs.ambientcg.com/license/ | V | |
| SK1 | sketchfab.com/blogs/community/fab-publishing-portal-open-for-sketchfab-migration | V | published 2024-10-01 |
| SK2 | help.sketchfab.com/en/articles/16152031-api-overview | V | no date; Download API (Beta) |
| SK3 | epicgames.com/site/news/kitbash-acquires-artstation-and-sketchfab; gamesbeat.com/kitbash-acquires-artstation-and-sketchfab-art-platforms-from-epic-games/ | T | Epic announcement dated 2026-08-10 per search results; not fetched |
| ME1 | meshy.ai/pricing | V | INR prices shown |
| ME2 | help.meshy.ai/en/articles/15696428-what-is-included-on-the-free-plan; help.meshy.ai/en/articles/16102098-can-i-use-meshy-assets-commercially; docs.meshy.ai/en/webapp/pricing | V | added by the 2026-12-05 verification; both articles dated 2026-11-09 ("Updated over 3 weeks ago") |
| TR1 | tripo3d.ai/pricing (403); tripo3d.ai/blog/commercial-use-ai-3d-models (403) | blocked | figures from search results are T |
| HU1 | github.com/Tencent-Hunyuan/Hunyuan3D-2 | V | 6 GB / 16 GB VRAM |
| HU2 | raw.githubusercontent.com/Tencent-Hunyuan/Hunyuan3D-2/main/LICENSE | V | territory, 1M MAU, outputs |
| HU3 | tencent.com/en-us/articles/2202235.html and search results | T | 2025-11 launch, 20 free generations/day |
| RO1 | hyper3d.ai/pricing | V | "Prices can't be shown right now" notice in the capture |
| TL1 | github.com/microsoft/TRELLIS | V | MIT, 16 GB |
| DA1 | github.com/DepthAnything/Depth-Anything-V2 | V | sizes and licences |
| DA2 | huggingface.co/depth-anything/da3-small | V | Apache-2.0; collection updated 2025-12-11 |
| SW1 | huggingface.co/caidas/swin2SR-realworld-sr-x4-64-bsrgan-psnr | V | Apache-2.0 |
| FS1 | github.com/rupeshs/fastsdcpu | V | CPU timings and RAM |
| SD1 | github.com/leejet/stable-diffusion.cpp | V | MIT, CPU backends, Wan support |
| RE1 | github.com/xinntao/Real-ESRGAN | V | BSD-3-Clause, ncnn-vulkan build |
| UP1 | github.com/upscayl/upscayl | V | AGPL-3.0 |
| RF1 | github.com/hzwer/ECCV2022-RIFE | V | MIT |
| RF2 | github.com/nihui/rife-ncnn-vulkan | V | MIT, portable |
| RM1 | github.com/danielgatis/rembg | V | MIT, per-model licence warning |
| BR1 | github.com/ZhengPeng7/BiRefNet | V | MIT |
| BR2 | huggingface.co/ZhengPeng7/BiRefNet | V | "License: mit" |
| U2 | github.com/xuebinqin/U-2-Net | V | Apache-2.0 (code) |
| DIS | github.com/xuebinqin/DIS | V | Apache-2.0 (code) |
| RMBG | huggingface.co/briaai/RMBG-2.0 | V | CC BY-NC 4.0 |
| IM | github.com/imgly/background-removal-js | V | AGPL-3.0 |
| RB | github.com/DavidHDev/react-bits | V | MIT + Commons Clause |
| M1 | PowerShell Get-CimInstance Win32_Processor / Win32_VideoController / Win32_OperatingSystem | M | 2026-12-05 |
| M2 | ffmpeg 9.1 gyan.dev full build: feature listing and five null-output tests | M | 2026-12-05 |
| C1 | Canva MCP tool schemas (generate-image, remove-background, separate-image-layers, create-video, get-video-production-guide) read with ToolSearch; none called | C | 2026-12-05 |
| PF1 | docs/website/research/ai-media-tools-2026-12.md | PF | 2026-12-05 |
| PF2 | docs/website/strategy/taste-rules.md | PF | G0 verdicts |
| PF3 | docs/website/RESUME-HERE.md | PF | D-05, watermark rule |
| PF4 | docs/website/research/third-party-skills.md | PF | still-to-film local edits, RAM note |
| PF5 | .claude/skills/still-to-film/scripts/prep_plate.py | PF | Swin2SR + DA-V2-Large |
| PF6 | .claude/skills/shot-director/references/moves.md | PF | 22 camera moves |

**Also seen, not researched:** Midjourney (no free tier I know of (U)), NightCafe, Tensor.art, SeaArt, Civitai, Playground, Photoroom, remove.bg, Pollinations. `separate-image-layers` (Canva) is for flat graphics; its description says photographs "convert poorly" [C1], so it is not a plate tool.

---

## Verification (2026-12-05)

**Who and how.** Second pass by a fact-checker who did not write this note, same day. From the claims that carry a free-tier limit, a licence statement, a price or credit number, a watermark rule or a dependency requirement, I picked the ten that most change what the owner pays for, ships or installs, and re-opened each primary source. Server-rendered pages and raw files were fetched directly (curl) and searched for the exact strings, so the wording below is not a model summary. `meshy.ai/pricing` answers curl with 403, so it was read through WebFetch (a model-written summary) and cross-checked against Meshy's help-centre pages, which curl could read. Verdicts: **confirmed** = the source says it and the numbers match; **corrected** = fixed in place above and marked "fixed 2026-12-05"; **unclear** = could not be re-read, stays tagged (U). Pages are as they read on 2026-12-05; vendors change them without notice.

**Result: 8 confirmed, 2 corrected (Vidu scope, Meshy visibility), 0 unclear.** Two confirmed items carry a sub-claim that stays tagged (U): the Flow toggle lock (item 2) and the Runway Free watermark and commercial wording (item 7).

| # | Claim as written in this note | Primary source re-opened | Verdict |
|---|---|---|---|
| 1 | Flow, no plan: 50 credits/day; Pro +1,000/month; Omni 1.2 = 1 credit/s at 360p and 3 at 720p; Veo 3.1 Lite = 10 credits; video can be blocked 14:00-17:00 UTC without a subscription; Veo 3.1 Fast/Quality and Omni Flash 1.1 retire 2026-12-05 [F1] | support.google.com/flow/answer/16526234 (raw HTML) | confirmed |
| 2 | Flow shows a visible watermark automatically in India unless the user is on AI Ultra 20x; SynthID always [F2] | support.google.com/flow/answer/16353333 (raw HTML) | confirmed; "Pro cannot remove it" tagged (U) |
| 3 | Flow images, no plan: 20 NB Pro/day + 400 NB 2.1/Lite per day (combined), no credits used; 2K upscale 200/day, 4K none; Plus/Pro 100 + 1,000 [F6] | support.google.com/flow/answer/16729550 (raw HTML) | confirmed |
| 4 | Luma free: "personal use only", watermark "cannot be removed"; no free plan on the pricing page (Plus $30, Pro $90, Ultra $300) [L2][L1] | lumalabs.ai/learning-hub/licensing and lumalabs.ai/pricing (raw HTML) | confirmed |
| 5 | Kling ToS 4.6 bars commercial use of Output without written permission (plus 4.5, 4.4, 4.7.1) [K1] | kling.ai/docs/user-policy (raw page text); kling.ai/document-api/guides/protocols/paid-service.md | confirmed |
| 6 | Vidu free = "personal, non-commercial purposes" (3.4), AI-training licence (3.3), no watermark removal (5.3.5) [V1] | vidu.com/terms (raw HTML) | corrected (scope) |
| 7 | Runway Free = 125 one-time credits + watermark; Standard $15/mo ($12 annual) [R1][R2] | runway.com/pricing (raw HTML); help article 403, search text only | confirmed; watermark wording stays (S) |
| 8 | Meshy free: 100 credits/month, 10 assets, 10 Meshy 6 Lite downloads, CC BY 4.0, "Free-plan assets are not private" [ME1] | meshy.ai/pricing (403 to curl, read via WebFetch); help.meshy.ai and docs.meshy.ai (raw HTML) | corrected (quote; downloads are untextured only) |
| 9 | Depth Anything V2 Small is Apache-2.0, Base/Large/Giant are CC-BY-NC-4.0, DA3 Small is Apache-2.0, and the still-to-film skill pulls V2-Large [DA1][DA2][PF5] | github.com/DepthAnything/Depth-Anything-V2 README; huggingface.co model cards; prep_plate.py | confirmed |
| 10 | React Bits is "MIT + Commons Clause, free for personal and commercial use"; do not resell the components [RB] | github.com/DavidHDev/react-bits README, LICENSE.md, package.json (raw) | confirmed; adoption check added (U) |

**1. Flow free tier and credit costs [F1], confirmed.** Quoted from the raw page: "With or without a subscription, you receive 50 Google Flow credits per day"; "Your daily credit refresh is triggered by your first generation" (its example: first use on August 12, next 50 on August 13); unused credits "don't roll over"; "Google AI Pro subscribers receive an extra 1,000 Google Flow credits each month". Omni Flash 1.2 table: "Generate or edit videos up to 10s", "All users", 360p "1 credit per second", 720p "3 credits per second" (up to 15 s is Plus/Pro/Ultra only). Veo 3.1 Lite: "all users can generate 4s, 6s, or 8s videos in 720p"; Ultra 5 credits, "All other users" 10 credits. Upscale to 720p or 1080p is "Google AI Plus, Pro & Ultra subscribers only" (0 credits for 1-10 s). "During peak hours, roughly 2 PM to 5 PM UTC, you may not be able to generate videos without a subscription" (= 19:30-22:30 IST; images and the Flow Agent still work). "On December 5, 2026, Veo 3.1 Fast, Veo 3.1 Quality, and Omni Flash 1.1 will be retired." F4 adds "3 to 10s video length" and "Currently only available at Google Flow on web" (Frames) for Omni 1.2 without a subscription. The page warns "Limits are subject to change at any time." Section 9 arithmetic re-done: 8 s x 3 = 24 credits (50/24 = 2.08 finals), 8 s x 1 = 8, 50/10 = 5 Veo Lite clips. No change.

**2. Visible watermark in India [F2], confirmed; one sub-claim tagged (U).** "A visible watermark will be applied automatically for users in India, South Korea, and Vietnam who are not on the Google One AI Ultra 20x Plan"; "All outputs generated in Google Flow using Veo, Omni, or Nano Banana include invisible SynthID watermarks"; the profile-menu toggle appears as "You can control this with the "Visible watermarking" toggle". The page does not say whether that toggle can switch the mark off for an India account, so "Pro accounts in India cannot remove the mark" (carried over from PF1) is consistent with F2 but not stated by it; tagged (U) in section 1.2. The commercial-use quotes in 1.2 are verbatim ("The Terms of Service govern how these tools may be used, and must be consulted and followed in their entirety"; "Google won't claim ownership over that content"). F3 lists India under "Supported countries & territories".

**3. Flow image caps [F6], confirmed.** Column "Without a Google AI plan": Nano Banana Pro "Up to 20 / day"; "Nano Banana 2.1 + Nano Banana 2 Lite (shared limit)" "Up to 400 / day (combined)"; 2K Upscale "Up to 200 / day"; 4K Upscale "Not available". Column "Google AI Plus & Pro": 100 and 1,000 (combined) per day. "Generating and upscaling images in Google Flow does not currently use your monthly Google Flow credits or AI credits." Reset: "24 hours after your first generation with that model or shared model pool". No change.

**4. Luma [L2][L1], confirmed.** L2: "Free and Lite Plans: Content generated under these plans is for personal use only. You do not have commercial usage rights. Generated content includes a watermark that cannot be removed, even if you later upgrade your subscription." Byline "Updated: 05/28/2025" (the site shell was re-published 2026-11-18, but the article still names retired plans, Free, Lite, Plus, Unlimited and Enterprise, so it may lag the current Plus/Pro/Ultra plans; already flagged in 1.1). L1: Plus $30, Pro $90, Ultra $300 per month, no free plan and no "Free" string on the page; its metadata says "All plans include free trial credits and commercial use" (trial credits are not quantified and are not a free plan). No change.

**5. Kling [K1], confirmed.** "Last Updated Date: 2026/04/21". 4.6: "Specifically, without our written permission, you may not use, reproduce, distribute, and create derivative works of, and make modifications to, the Output for any commercial purposes." 4.5 (label the Output "Kling AI"), 4.4 ("You own all intellectual property rights ... We do not claim ownership of the Content.") and 4.7.1 (non-exclusive, royalty-free licence to Input and Output) read as quoted in 1.2 and section 10. Scope of K2 is now settled: its title is "Terms of API Paid Service" (release and effective 2026-04-21) and 6.4 reads "You use of the AI-generated content for commercial purposes is not restricted", so it covers API paid customers, not the consumer app (it was (U) in 1.2). Still unverified: the free-export watermark (T) and the consumer membership terms (JS-only page).

**6. Vidu [V1], corrected.** The quotes are exact: 3.4 "for personal, non-commercial purposes, for paid users, this license extends to commercial use"; 3.3 "including artificial intelligence training"; 5.3.5 "watermarks associated with the Services"; "Last Updated: July 3, 2026". But 3.4 is the licence "to access and use Vidu and Vidu Content", and 3.1 defines "Vidu Content" as content made available through the Services "excluding User Content"; 3.2 says "Vidu does not claim ownership of any content created, submitted, posted, or otherwise made available by you through the Services". The word "Output" never appears in the licence, so "explicitly non-commercial free output" overstated it. Fixed in section 0 (item 1), section 1.2 (Vidu row) and section 10 (item 1). Decision unchanged: treat Vidu free clips as non-commercial until Vidu says otherwise in writing.

**7. Runway Free [R1][R2], confirmed (watermark wording stays S).** R1 raw page: "125 one-time credits to explore Runway's AI tools."; FAQ "the Free plan includes a one-time deposit of 125 credits that doesn't expire"; "5GB asset storage"; Standard billed monthly 15.00 USD, billed yearly 144 USD ("equivalent to $12/month. Save $36/year."). "No watermarks" is a listed feature of the paid plans, which implies Free has one. The Free-plan help article (R2) still answers 403 to a direct fetch; its sentence "All videos generated on a Free plan feature a Runway watermark. You can generate without a watermark by signing up for the Standard plan or above." and the usage-rights line "yours to use without any non-commercial restrictions from us" were seen only in search-result text (S). Other search results conflict on whether Free output may be used commercially, so the Free-plan commercial status stays (U) as written.

**8. Meshy free [ME1], corrected.** Confirmed (pricing page via WebFetch, help centre as raw HTML): "100 credits per month", reset "on the 1st of each month at 00:00 UTC"; "up to 10 assets"; "10 downloads per month for untextured models generated with Meshy 6 Lite"; "1 concurrent task"; low queue priority; no API; "CC BY 4.0 license (commercial use with attribution)"; Starter Rs 850 per month (INR). Not confirmed: the sentence "Free-plan assets are not private" is on no Meshy page I could read. What Meshy says: "All models generated on the Free plan are licensed under CC BY 4.0. You may use them commercially, but you must credit Meshy when doing so. For private asset ownership with no attribution requirement, you'll need a paid plan."; paid plans "retain full private ownership of the assets you generate, provided you don't publish them publicly to the Meshy Community". So "no private ownership" is supported and "public" is not (U). Added, and decision-relevant: the same help article lists what "can't be downloaded on the Free plan": Meshy 6, Meshy 7 and T2.5 models, "Textured models, including a Meshy 6 Lite model after texturing", textures applied to an uploaded model, and 3D Agent models. Free therefore exports untextured meshes only. Fixed in section 0 (item 5), section 3, section 8 and section 10 (item 5); new source row ME2.

**9. Depth Anything licences [DA1][DA2][PF5], confirmed.** README, last section: "Depth-Anything-V2-Small model is under the Apache-2.0 license. Depth-Anything-V2-Base/Large/Giant models are under the CC-BY-NC-4.0 license." (Small = 24.8M params.) Model cards: Depth-Anything-V2-Small-hf `apache-2.0`; Depth-Anything-V2-Large-hf `cc-by-nc-4.0`; da3-small `apache-2.0` (its meta description says 34.3M parameters and its table says 0.08B, both printed, as the note says); Swin2SR `apache-2.0` [SW1]. Local file: `.claude/skills/still-to-film/scripts/prep_plate.py` line 61 loads `depth-anything/Depth-Anything-V2-Large-hf` and line 37 loads the Swin2SR model, so the non-commercial default flagged in section 4 is real: switch to V2-Small before any run.

**10. React Bits licence [RB], confirmed; adoption check added.** README: "MIT + Commons Clause, free for personal and commercial use." LICENSE.md: "MIT + Commons Clause License Condition v1.0"; "You may use this Software, including for any commercial purpose, so long as you do not sell, sublicense, or redistribute the components themselves-whether alone, in a bundle, or as a ported version." Exports from its tools may be used "in any personal or commercial application, website, or product" but not resold on their own; the README says some Texture Lab and Shape Magic effects are adapted from Paper Shaders (Apache 2.0) and Shaders.com (MIT) and carry their own third-party notices. **Not in the note, (U):** the installation page states no minimum React or Tailwind version, while React Bits' own package.json declares react and react-dom ^19.0.0 and tailwindcss ^4.0.3, and this app's package.json has react and react-dom ^18 and tailwindcss ~3.4.17 (next ^15.5.29, @mui/material ^9.6.0). The licence is fine; compatibility is unproven until one component is installed and rendered on a branch. The `-CSS` flavour (no Tailwind) is likely the safer start (untested), and each component's own dependency list (gsap, three, ogl, motion) must be read before install.

**Edits made above** (each marked "fixed", "tagged" or "clarified 2026-12-05"): section 0 item 1 (Vidu scope) and item 5 (Meshy); section 1.2 Flow cell ((U) tag) and Vidu row; section 3 Meshy row and Quaternius row (clarification); section 8 Meshy row; section 10 items 1 and 5; section 12 new row ME2. Nothing else in this note, and no other file, was changed.

**Also re-checked (outside the ten), all confirmed unless noted:**

- **Pika [P1]:** Monthly credits "0 · credit packs only"; "Try all models with credit packs"; "Not included: Commercial license"; FAQ "No. Free plan exports have no watermark."; Starter "$10/month" ($8 annual), 600 credits, "Starter, Creator, Fancy include a commercial license."
- **Ideogram [I1]:** "New accounts without a creator badge start with zero free credits"; "accounts created before November 26, 2026 at 03:30 UTC keep 30 credits a week if they were already eligible"; "Generations using pay-as-you-go credits, weekly free credits or legacy Basic are public"; Plus $20/month ($15 yearly); "Prices were last verified on October 15, 2026."
- **Higgsfield [HG1]:** "the free plan doesn't include a monthly credit allowance"; "its generations can carry a visible Higgsfield watermark"; "a limited set of models" and "one generation at a time"; dateModified 2026-11-11.
- **Hunyuan3D-2 [HU2] and HunyuanVideo-1.5 [HV2] licences:** Territory is "the worldwide territory, excluding the territory of the European Union, United Kingdom and South Korea" (India is inside); a licence request is needed above 1 million MAU (3D-2) and above 100 million MAU (Video-1.5); "Tencent claims no rights in Outputs You generate."
- **CC0 and QAL [KN1][KN2][PH1][AC1][QU1]:** Kenney "all game assets on the asset pages are public domain licensed (CC0)", "Attribution is not required", Food Kit "200 assets"; Poly Haven "Our assets are all licensed as CC0"; ambientCG "All ambientCG assets are provided under the Creative Commons CC0 1.0 Universal License"; Quaternius QAL v1.0 (last updated 8/28/2026) "No attribution is required". Clarified (not wrong): QAL 3a bars redistribution as a standalone asset "regardless of how much the Assets have been modified" and exempts only "a completed Product that merely incorporates the Assets", so shipping modified meshes is not by itself the safeguard (section 3 now says so).
- **Artificial Analysis [AA1][AA2]:** every Elo and rank quoted in 1.3 and section 0 item 3 matches the live tables (I2V: Seedance 2.5 1161 #2, Kling 4.0 1137 #6, MiniMax H3 (768p) 1135 #7, Wan 3.0 1112 #16, Omni Flash 1.2 1086 #19, Veo 3.1 Lite 932 #34; T2V: Wan 3.0 1174 #1, MiniMax H3 1164 #3, Seedance 2.5 1153 #5, Omni Flash 1.2 1152 #6); Luma, Runway and HunyuanVideo are on neither board. The note does not say which I2V board it used: the figures are the default "AA-Video-I2V v2.1" board, and the page's "Silent" board ranks differently (Seedance 2.5 #5 at 1127, Kling 4.0 #3 at 1132).
- **Cloudflare [CF1][CF2]:** "10,000 Neurons per day at no charge"; flux-1-schnell "4.80 neurons per 512x512 tile" and "9.60 neurons per step"; steps maximum 8, default 4; prompt maxLength 2048; base64 JPEG. The "about 170 images/day" stays (derived): 4 x 4.80 + 4 x 9.60 = 57.6 neurons, 10,000 / 57.6 = 173, and Cloudflare prints no worked example of how tile and step charges combine.
- **Hugging Face ZeroGPU [HF1]:** unauthenticated 2 minutes (queue Low), free account 5 minutes (Medium), PRO 40 minutes (Highest); default size "Half NVIDIA RTX Pro 6000 Blackwell", 48GB.
- **Bing Image Creator [B1]:** 15 free fast creations per day, up to 200 prompts per 24 hours, model MAI-Image-2.6-Flash.
- **Dreamina [D1]:** "Dreamina gives US Free users 120 credits a day. The allowance varies by region." India is still not stated.
- **Flow [F3][F4]:** India under "Supported countries & territories"; Omni 1.2 without a subscription "3 to 10s video length"; Frames web only.
- **Luma help page [L3]:** "Updated: January 25th, 2026"; "Free Plans Limited to creating images with Photon and Ray3.14 video draft resolution", images "at 720p with watermarks", "usage is limited to personal projects only"; Lite "restricted to non-commercial use"; Plus "no watermarks, and full commercial rights". The help page and the pricing page disagree on whether a free plan exists, as the note says in 1.1.

**Still unverified (U), unchanged:** Runway Free commercial status and the help-article wording (R2, 403); Kling free-export watermark (T) and consumer membership terms; Vidu free-output commercial status; whether Meshy lists Free outputs publicly; whether the Flow "Visible watermarking" toggle is locked for India accounts; Flow's commercial-use grant (F2 defers to the Terms of Service); React Bits on React 18 and Tailwind 3.4. I did not retry the blocked, S and T sources in section 12 (Hailuo, PixVerse, Vidu pricing, Leonardo, Tripo, Canva and the rest); they stay as labelled there.
