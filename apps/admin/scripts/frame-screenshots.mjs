// Turns raw product screenshots into framed blog images (Larridin-style: real UI on a brand backdrop).
// Raw files live in apps/admin/blog-src/<slug>/<name>.png (gitignored, may contain real emails).
// Output goes to public/blog/<slug>/<name>.webp at 2x.
//
//   node scripts/frame-screenshots.mjs                 # every shot
//   node scripts/frame-screenshots.mjs claude-team     # shots whose slug or name contains "claude-team"
//
// Per shot options (all coordinates are in the raw screenshot's pixels):
//   crop:      [x, y, w, h]            keep only this area
//   blur:      [[x, y, w, h], ...]     blur emails, names, org ids
//   highlight: [{ box: [x, y, w, h], label?: "Export spend report", below?: true, labelAt?: [x, y] }]
//              thin yellow outline, 2px at the output width. An optional label sits above the box,
//              below it with `below`, or at `labelAt` (raw px). Prefer no label: say it in the text.
//   frame:     "window" | "bare" | "none"   macOS-style window chrome, a rounded card, or the crop as it is
//   backdrop:  "teal" | "yellow" | "paper" | "none"
//   width:     output CSS width in px (rendered at 2x). Default 1200.
//   title:     text in the window title bar
//   src:       raw file name when it differs from `name` (several crops of one screenshot)

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { chromium } from "playwright";

const root = new URL("..", import.meta.url).pathname;
const srcRoot = join(root, "blog-src");
const outRoot = join(root, "public", "blog");

const C = {
  paper: "#f3f2ea",
  ink: "#111210",
  teal: "#08758a",
  tealDark: "#075e6d",
  tealPale: "#dceef1",
  yellow: "#e5ec67",
  line: "#c9c8bd",
};

const BACKDROPS = {
  teal: `radial-gradient(120% 90% at 15% 10%, #0d8ea6 0%, ${C.teal} 45%, ${C.tealDark} 100%)`,
  yellow: `radial-gradient(120% 90% at 15% 10%, #f4f7a8 0%, ${C.yellow} 55%, #c9d04a 100%)`,
  paper: `linear-gradient(${C.line}33 1px, transparent 1px) 0 0 / 32px 32px, linear-gradient(90deg, ${C.line}33 1px, transparent 1px) 0 0 / 32px 32px, ${C.paper}`,
  none: "transparent",
};

// Each post's card on /resources: a 16:10 crop (raw px) of one of its screenshots, 720x450 on disk.
const CARD = { frame: "none", backdrop: "none", width: 360 };

const nw = (name, src, crop) => ({ name, src: `../_northwind/${src}`, frame: "none", backdrop: "none", width: 752, crop });
const card = (src, crop) => ({ name: "card", src: `../_northwind/${src}`, ...CARD, crop });

// Fill this in as screenshots arrive. Key = slug folder under blog-src/.
const SHOTS = {
  // Plain crops, no frame, no labels: each is drawn at the width it is shown at so the UI text stays readable.
  // At most one thin outline, on the thing to click. Claude shots are 2880-wide renders of a Team org
  // (Owner view), anonymised at capture time.
  "check-claude-team-usage": [
    { name: "menu-analytics", src: "claude-account-menu", frame: "none", backdrop: "none", width: 272, crop: [0, 780, 680, 1020],
      highlight: [{ box: [26, 1134, 508, 60] }] },
    { name: "analytics-overview", src: "claude-analytics-overview", frame: "none", backdrop: "none", width: 752, crop: [170, 420, 2400, 1680] },
    { name: "claude-code-export", src: "claude-code-analytics", frame: "none", backdrop: "none", width: 752, crop: [690, 1630, 1880, 830],
      highlight: [{ box: [2302, 1714, 176, 66] }] },
    // 2880x1960 render of the live dashboard (team and people anonymised at capture time).
    { name: "usejunction-limits", src: "uj-claude-limits", frame: "none", backdrop: "none", width: 752, crop: [547, 432, 2304, 1440] },
    { name: "card", src: "claude-analytics-overview", ...CARD, crop: [170, 420, 1680, 1050] },
  ],
  // The other Claude posts reuse the screenshots above and only need their own card.
  "claude-for-startups-team-seats": [{ name: "card", src: "../check-claude-team-usage/claude-analytics-overview", ...CARD, crop: [800, 1000, 1760, 1100] }],
  "claude-premium-vs-standard-seat": [{ name: "card", src: "../check-claude-team-usage/uj-claude-limits", ...CARD, crop: [547, 432, 1440, 900] }],
  // Claude admin of a real Team org (Owner view), 1440x900 @2x, names, emails, domain and seat counts relabelled to
  // Northwind Labs in the page before capture. Nothing was saved: the seat menu was closed with Escape, the seat form cancelled.
  "change-claude-team-seat": [
    { name: "members-seat-type", src: "claude-members", frame: "none", backdrop: "none", width: 752, crop: [660, 40, 2160, 1000],
      highlight: [{ box: [2424, 628, 216, 66] }] },
    { name: "seat-type-menu", src: "claude-seat-dropdown", frame: "none", backdrop: "none", width: 752, crop: [660, 600, 2160, 440] },
    { name: "add-seats", src: "claude-add-seats", frame: "none", backdrop: "none", width: 520, crop: [920, 540, 1040, 720],
      highlight: [{ box: [1532, 872, 64, 64] }] },
    { name: "card", src: "claude-members", ...CARD, crop: [680, 230, 1680, 1050] },
  ],
  "claude-for-startups-seat-setup": [
    { name: "billing-promo", src: "../change-claude-team-seat/claude-billing-promo", frame: "none", backdrop: "none", width: 752, crop: [760, 120, 1960, 480],
      highlight: [{ box: [783, 169, 1922, 140] }] },
    { name: "card", src: "../change-claude-team-seat/claude-billing-promo", ...CARD, crop: [760, 120, 1120, 700] },
    // Taller crop for the share image only. Stops above the Payment section.
    { name: "billing-social", src: "../change-claude-team-seat/claude-billing-promo", frame: "none", backdrop: "none", width: 752, crop: [760, 120, 1960, 820],
      highlight: [{ box: [783, 169, 1922, 140] }] },
  ],
  "claude-team-usage-limits": [{ name: "card", src: "../check-claude-team-usage/uj-claude-limits", ...CARD, crop: [547, 860, 1440, 900] }],
  "claude-enterprise-analytics-api": [{ name: "card", src: "../check-claude-team-usage/claude-code-analytics", ...CARD, crop: [690, 1560, 1880, 1175] }],
  // The usage guides (#186). The CLI shot is the npm README's terminal screenshot, which lives in the repo.
  "claude-usage-tracker": [
    { name: "cli", src: "../../../../npm/usejunction/docs/screenshot", frame: "none", backdrop: "none", width: 752, crop: [55, 55, 1745, 1100] },
    { name: "card", src: "../../../../npm/usejunction/docs/screenshot", ...CARD, crop: [55, 55, 1600, 1000] },
  ],
  "claude-usage-credits": [{ name: "card", src: "../check-claude-team-usage/uj-claude-limits", ...CARD, crop: [1130, 470, 1440, 900] }],
  "when-does-claude-usage-reset": [{ name: "card", src: "../check-claude-team-usage/uj-claude-limits", ...CARD, crop: [1100, 1090, 1376, 860] }],
  "claude-code-cost-usage-team": [{ name: "card", src: "../check-claude-team-usage/uj-claude-limits", ...CARD, crop: [547, 1000, 1440, 900] }],

  // Dashboard screens of the example team, from scripts/seed-demo-northwind.ts, captured at 1440x900 @2x into
  // blog-src/_northwind/. The sidebar is cut off (x < 565) so the page itself fills the column.
  "codexbar-for-teams": [
    nw("people", "people", [565, 150, 2256, 1500]),
    nw("limits", "claude", [565, 460, 2256, 1380]),
    nw("fleet", "fleet", [565, 660, 2256, 1420]),
    card("claude", [565, 460, 1280, 800]),
  ],
  "check-codex-usage-limits": [nw("codex", "chatgpt", [565, 470, 2256, 1720]), card("chatgpt", [565, 470, 1280, 800])],
  // codeburn-terminal is the terminal screenshot from CodeBurn's own README (MIT, github.com/getagentseal/codeburn,
  // assets/readme/terminal.png, read 2026-12-19): its demo numbers, cropped to the top of the window. 1179x853, so it is drawn at 1.5x.
  "codeburn-alternative-for-teams": [
    { name: "codeburn-terminal", frame: "none", backdrop: "none", width: 752, crop: [27, 22, 1126, 358] },
    nw("work", "work", [565, 375, 2256, 705]),
    card("work", [1922, 375, 880, 550]),
  ],
  "see-plan-usage-and-waste": [
    nw("overview", "overview", [565, 560, 2256, 760]),
    nw("people", "people", [565, 500, 2256, 1520]),
    nw("cost", "cost", [565, 470, 2256, 1720]),
    card("overview", [565, 560, 1280, 800]),
  ],
  "see-team-ai-coding-usage": [
    nw("usage", "usage", [565, 1200, 2256, 1170]),
    nw("adoption", "adoption", [565, 500, 2256, 1520]),
    nw("person", "person-priya", [565, 220, 2256, 1730]),
    card("usage", [565, 1200, 1280, 800]),
  ],
  "see-my-teams-ai-spend": [nw("cost", "cost", [565, 470, 2256, 1720]), card("cost", [565, 470, 1280, 800])],
  "ai-coding-observability-vs-jellyfish-dx-linearb": [
    nw("overview", "overview", [565, 560, 2256, 760]),
    nw("people", "people", [565, 500, 2256, 1520]),
    card("cost", [565, 1150, 1280, 800]),
  ],
  "personal-vs-company-api-keys": [nw("tool-accounts", "tool-accounts", [565, 290, 2256, 1300]), card("tool-accounts", [565, 380, 1280, 800])],
  "what-is-ai-coding-observability": [
    nw("cost", "cost", [565, 470, 2256, 1720]),
    nw("adoption", "adoption", [565, 500, 2256, 1520]),
    nw("overview", "overview", [565, 560, 2256, 760]),
    card("adoption", [565, 500, 1280, 800]),
  ],
  "open-source-wakatime-alternative-for-ai-coding": [
    nw("fleet", "fleet", [565, 660, 2256, 1420]),
    nw("usage", "usage", [565, 1200, 2256, 1170]),
    card("fleet", [565, 660, 1280, 800]),
  ],
  // Posts from the competitor search report (issue #210). Vendor screens are public pages captured logged out at
  // 1440 wide @2x on 2026-12-19: grok.com/pricing (Teams tab), claude.com/pricing (Team & Enterprise tab),
  // chatgpt.com/pricing (Business & Enterprise tab), github.com/features/copilot/plans (For businesses tab),
  // tokscale.ai (builder names blurred), codexbar.app, github.com/Finesssee/Win-CodexBar and
  // docs.litellm.ai/docs/tutorials/claude_code_max_subscription.
  "grok-build-usage-limits": [nw("limits", "cursor", [565, 870, 2256, 970]), card("cursor", [565, 870, 1280, 800])],
  "copilot-ai-credits": [
    { name: "business-plans", src: "copilot-business", frame: "none", backdrop: "none", width: 752, crop: [196, 942, 2488, 1440] },
    nw("cost", "cost", [565, 490, 2256, 720]),
    card("copilot", [565, 440, 1280, 800]),
  ],
  "what-is-tokenmaxxing": [
    { name: "tokscale", frame: "none", backdrop: "none", width: 568, crop: [304, 700, 1136, 604], blur: [[392, 856, 330, 70], [392, 944, 330, 70], [392, 1032, 330, 70], [392, 1120, 330, 70], [392, 1196, 330, 92]] },
    card("work", [1922, 375, 880, 550]),
  ],
  "grok-build-vs-claude-code-vs-codex-pricing": [
    { name: "grok-teams", frame: "none", backdrop: "none", width: 556, crop: [304, 924, 1112, 420] },
    { name: "claude-team", frame: "none", backdrop: "none", width: 465, crop: [484, 1545, 930, 530] },
    { name: "chatgpt-business", frame: "none", backdrop: "none", width: 552, crop: [309, 1034, 1105, 610] },
    { name: "card", src: "grok-teams", ...CARD, crop: [304, 924, 1112, 695] },
  ],
  "codexbar-for-windows": [
    { name: "codexbar-app", frame: "none", backdrop: "none", width: 752, crop: [0, 150, 2880, 1480] },
    { name: "win-codexbar", frame: "none", backdrop: "none", width: 600, crop: [224, 3900, 1810, 1340] },
    card("claude", [565, 1040, 1280, 800]),
  ],
  "litellm-alternative-claude-code-spend": [
    { name: "connect", src: "litellm-sub", frame: "none", backdrop: "none", width: 600, crop: [600, 2890, 1700, 330] },
    { name: "billing", src: "litellm-sub", frame: "none", backdrop: "none", width: 600, crop: [600, 4560, 1700, 478] },
    card("people", [565, 900, 1280, 800]),
  ],
  // "check-claude-team-usage": [
  //   { name: "claude-analytics-menu", title: "claude.ai", crop: [0, 0, 1440, 900], blur: [[1200, 20, 200, 30]],
  //     highlight: [{ box: [20, 820, 220, 40], label: "Analytics" }], backdrop: "teal" },
  // ],
};

function dataUrl(path) {
  const type = extname(path).toLowerCase() === ".jpg" || extname(path).toLowerCase() === ".jpeg" ? "jpeg" : "png";
  return `data:image/${type};base64,${readFileSync(path).toString("base64")}`;
}

function html(shot, src) {
  const backdrop = BACKDROPS[shot.backdrop ?? "teal"];
  const padded = (shot.backdrop ?? "teal") !== "none";
  const width = shot.width ?? 1200;
  const card = shot.frame === "none"
    ? "background: #fff;"
    : `background: #fff; border-radius: 12px; overflow: hidden; border: 1px solid ${C.ink}22;
      box-shadow: 0 30px 60px -20px rgba(17,18,16,.45), 0 12px 24px -12px rgba(17,18,16,.3);`;
  const chrome =
    (shot.frame ?? "window") === "window"
      ? `<div class="bar"><i></i><i></i><i></i><span>${shot.title ?? ""}</span></div>`
      : "";
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: transparent; font-family: "Avenir Next", Helvetica, sans-serif; }
    #stage { width: ${width}px; padding: ${padded ? "56px 64px" : "0"}; background: ${backdrop}; border-radius: ${padded ? 20 : 0}px; display: inline-block; }
    .card { ${card} }
    .bar { height: 34px; display: flex; align-items: center; gap: 7px; padding: 0 14px; background: #f6f6f3; border-bottom: 1px solid ${C.ink}14; }
    .bar i { width: 11px; height: 11px; border-radius: 50%; background: #d9d8d0; }
    .bar i:nth-child(1) { background: #ec6a5e; } .bar i:nth-child(2) { background: #f4bf4f; } .bar i:nth-child(3) { background: #61c554; }
    .bar span { flex: 1; text-align: center; margin-right: 54px; font: 500 12px Menlo, monospace; color: #77776f; }
    canvas { display: block; width: 100%; height: auto; }
  </style></head><body><div id="stage"><div class="card">${chrome}<canvas id="c"></canvas></div></div>
  <script>
    const shot = ${JSON.stringify(shot)};
    const img = new Image();
    img.onload = () => {
      const [cx, cy, cw, ch] = shot.crop ?? [0, 0, img.naturalWidth, img.naturalHeight];
      const c = document.getElementById("c");
      c.width = cw; c.height = ch;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, cx, cy, cw, ch, 0, 0, cw, ch);
      for (const [x, y, w, h] of shot.blur ?? []) {
        ctx.save();
        ctx.beginPath(); ctx.rect(x - cx, y - cy, w, h); ctx.clip();
        ctx.filter = "blur(" + Math.max(8, Math.round(h / 2.5)) + "px)";
        ctx.drawImage(img, cx, cy, cw, ch, 0, 0, cw, ch);
        ctx.restore();
      }
      const scale = cw / 1000;
      for (const { box: [x, y, w, h], label, below, labelAt } of shot.highlight ?? []) {
        // Flat and thin: 2px at the width the image is shown at, no glow.
        const px = cw / ${width};
        ctx.lineWidth = 2 * px;
        ctx.strokeStyle = "${C.yellow}";
        ctx.beginPath(); ctx.roundRect(x - cx, y - cy, w, h, 5 * px); ctx.stroke();
        if (label) {
          const size = Math.round(Math.max(14, 17 * scale));
          ctx.font = "700 " + size + "px 'Avenir Next', Helvetica, sans-serif";
          const tw = ctx.measureText(label).width + size * 1.2;
          const th = size * 1.9;
          let lx = x - cx - 4, ly = y - cy - 4 - th - 6;
          if (below || ly < 0) ly = y - cy + h + 10;
          if (labelAt) { lx = labelAt[0] - cx; ly = labelAt[1] - cy; }
          if (lx + tw > cw) lx = cw - tw - 6;
          ctx.fillStyle = "${C.yellow}"; ctx.beginPath(); ctx.roundRect(lx, ly, tw, th, 6 * scale); ctx.fill();
          ctx.strokeStyle = "${C.ink}"; ctx.lineWidth = 2 * scale; ctx.stroke();
          ctx.fillStyle = "${C.ink}"; ctx.textBaseline = "middle"; ctx.fillText(label, lx + size * 0.6, ly + th / 2);
        }
      }
      document.body.dataset.ready = "1";
    };
    img.onerror = () => { document.body.dataset.ready = "error"; };
    img.src = ${JSON.stringify(src)};
  </script></body></html>`;
}

const filter = process.argv[2];
const browser = await chromium.launch();
let count = 0;

for (const [slug, shots] of Object.entries(SHOTS)) {
  for (const shot of shots) {
    if (filter && !slug.includes(filter) && !shot.name.includes(filter)) continue;
    const raw = ["png", "jpg", "jpeg"].map((ext) => join(srcRoot, slug, `${shot.src ?? shot.name}.${ext}`)).find(existsSync);
    if (!raw) {
      console.warn(`missing ${slug}/${shot.name}.png in blog-src/`);
      continue;
    }
    // One page per shot: reusing a page across large data-URL images made the ready flag flaky.
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 });
    page.on("pageerror", (err) => console.error("page error:", err.message));
    await page.setContent(html(shot, dataUrl(raw)), { waitUntil: "load" });
    await page.waitForSelector("body[data-ready]", { state: "attached", timeout: 60000 });
    if ((await page.getAttribute("body", "data-ready")) !== "1") { console.error(`image failed to decode: ${raw}`); await page.close(); continue; }
    const dir = join(outRoot, slug);
    mkdirSync(dir, { recursive: true });
    const png = join(dir, `${shot.name}.png`);
    await page.locator("#stage").screenshot({ path: png, omitBackground: true });
    execFileSync("cwebp", ["-quiet", "-q", "88", png, "-o", join(dir, `${shot.name}.webp`)]);
    execFileSync("rm", [png]);
    const size = await page.locator("#stage").boundingBox();
    console.log(`framed ${slug}/${shot.name}.webp  (${Math.round(size.width)}x${Math.round(size.height)} css px)`);
    await page.close();
    count += 1;
  }
}

await browser.close();
if (!count) console.log("nothing framed — add raw files to blog-src/<slug>/ and entries to SHOTS");
