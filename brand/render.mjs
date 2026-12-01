// Renders the brand images from lib/content.js with headless Chromium:
//   public/projects/<slug>.png  project thumbnails (1280x720, also the YouTube video thumbnails)
//   public/og.png                  link preview card (1200x630)
//   brand/out/linkedin-banner.png  (1584x396)
//   brand/out/youtube-banner.png   (2560x1440, content kept inside YouTube's safe area)
// Run: npm run brand   (needs `chromium` on PATH, or set CHROME=/path/to/chrome)

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { projects } from "../lib/content.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const tmp = join(root, "brand", ".tmp");
const out = join(root, "brand", "out");
mkdirSync(tmp, { recursive: true });
mkdirSync(out, { recursive: true });

const chrome = process.env.CHROME || "chromium";
const logo = readFileSync(join(root, "public", "logo.svg"), "utf8");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const css = `
@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Inter:wght@400;600&display=block');
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; }
body {
  background: #0b0d10;
  background-image:
    radial-gradient(ellipse at 80% 20%, rgb(245 165 36 / 0.10), transparent 55%),
    linear-gradient(to right, rgb(255 255 255 / 0.045) 1px, transparent 1px),
    linear-gradient(to bottom, rgb(255 255 255 / 0.045) 1px, transparent 1px);
  background-size: auto, 48px 48px, 48px 48px;
  color: #ece9e3; font-family: Inter, sans-serif; overflow: hidden; position: relative;
}
.display { font-family: 'Barlow Condensed', sans-serif; font-weight: 700; text-transform: uppercase; line-height: 0.9; letter-spacing: 0.005em; }
.accent { color: #f5a524; }
.kicker { font-family: 'Barlow Condensed', sans-serif; font-weight: 600; text-transform: uppercase; letter-spacing: 0.2em; color: #f5a524; }
.brand { display: flex; align-items: center; gap: 14px; }
.brand svg { width: 44px; height: 44px; }
.brand span { font-family: 'Barlow Condensed', sans-serif; font-weight: 700; font-size: 28px; text-transform: uppercase; }
.chain { display: flex; align-items: center; }
.chip { border: 2px solid #2d333b; background: #13161b; border-radius: 10px; font-weight: 600; white-space: nowrap; }
.chip.last { border-color: #f5a524; background: rgb(245 165 36 / 0.12); color: #f5a524; }
.link { flex: 1; height: 0; border-top: 3px dashed #f5a524; opacity: 0.9; }
`;

const brand = `<div class="brand">${logo}<span>Mike<span class="accent">The</span>Merchant</span></div>`;
const chain = (items, chipStyle) =>
  `<div class="chain">${items
    .map((c, i) => `${i ? '<div class="link"></div>' : ""}<div class="chip${i === items.length - 1 ? " last" : ""}" style="${chipStyle}">${esc(c)}</div>`)
    .join("")}</div>`;

const page = (w, h, body) =>
  `<!doctype html><html><head><meta charset="utf-8"><style>${css} body{width:${w}px;height:${h}px}</style></head><body>${body}</body></html>`;

function thumbnail(p) {
  const t = p.thumb;
  return page(
    1280,
    720,
    `<div style="position:absolute;left:0;top:0;bottom:0;width:10px;background:#f5a524"></div>
    <div style="position:absolute;inset:56px 72px 64px 80px;display:flex;flex-direction:column">
      <div style="display:flex;justify-content:space-between;align-items:center">
        ${brand}
        <div class="kicker" style="font-size:26px;border:2px solid #f5a524;border-radius:999px;padding:6px 22px">${esc(t.kicker)}</div>
      </div>
      <div style="flex:1;display:flex;align-items:center;justify-content:space-between;gap:40px">
        <h1 class="display" style="font-size:${t.stat ? 118 : 150}px">${esc(t.lines[0])}<br><span class="accent">${esc(t.lines[1])}</span></h1>
        ${t.stat ? `<div class="display accent" style="font-size:170px;white-space:nowrap">${esc(t.stat)}</div>` : ""}
      </div>
      ${chain(t.chain, "font-size:30px;padding:16px 26px")}
    </div>`
  );
}

const layers = ["ERP", "MES", "SCADA", "PLC"];

function linkedinBanner() {
  // LinkedIn puts the profile photo over the lower left, so the content sits right.
  return page(
    1584,
    396,
    `<div style="position:absolute;right:72px;top:52px;bottom:48px;width:900px;display:flex;flex-direction:column;justify-content:space-between">
      <div class="kicker" style="font-size:24px">Manufacturing Systems Architect</div>
      <h1 class="display" style="font-size:96px">Plant floor<br><span class="accent">to top floor.</span></h1>
      ${chain([...layers, "Unified Namespace"], "font-size:24px;padding:10px 20px")}
    </div>`
  );
}

function youtubeBanner() {
  // Only the centre 1546x423 shows on every device; everything important stays inside it.
  return page(
    2560,
    1440,
    `<div style="position:absolute;left:507px;top:508px;width:1546px;height:423px;display:flex;flex-direction:column;justify-content:space-between;padding:20px 40px">
      <div style="display:flex;justify-content:space-between;align-items:center">
        ${brand}
        <div class="kicker" style="font-size:28px">Manufacturing Systems Architect</div>
      </div>
      <h1 class="display" style="font-size:132px;text-align:center;white-space:nowrap">Plant floor <span class="accent">to top floor.</span></h1>
      ${chain([...layers, "Unified Namespace"], "font-size:28px;padding:12px 24px")}
    </div>`
  );
}

function render(name, html, w, h, file) {
  const src = join(tmp, `${name}.html`);
  writeFileSync(src, html);
  execFileSync(
    "timeout",
    ["60", chrome, "--headless=new", "--no-sandbox", "--hide-scrollbars", "--disable-gpu",
      `--window-size=${w},${h}`, "--virtual-time-budget=5000", `--screenshot=${file}`, `file://${src}`],
    { stdio: "ignore" }
  );
  console.log("wrote", file.replace(root + "/", ""));
}

for (const p of projects) {
  render(p.slug, thumbnail(p), 1280, 720, join(root, "public", "projects", `${p.slug}.png`));
}
// Link preview card (Open Graph), shown when the site is shared on LinkedIn and elsewhere.
const og = thumbnail({ thumb: { kicker: "Manufacturing Systems Architect", lines: ["Plant floor", "to top floor."], chain: [...layers, "UNS"] } })
  .replace("width:1280px;height:720px", "width:1200px;height:630px");
render("og", og, 1200, 630, join(root, "public", "og.png"));
render("linkedin-banner", linkedinBanner(), 1584, 396, join(out, "linkedin-banner.png"));
render("youtube-banner", youtubeBanner(), 2560, 1440, join(out, "youtube-banner.png"));
