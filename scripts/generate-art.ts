/**
 * Generates self-hosted SVG artwork so the store runs with zero external image
 * hosts (keeps the CSP tight). Replace with real product photography any time —
 * just update Product.images in the admin.
 *
 *   npm run art
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { products, type SeedProduct } from "../prisma/data/products";

const root = join(import.meta.dirname, "..", "public");
mkdirSync(join(root, "products"), { recursive: true });
mkdirSync(join(root, "textures"), { recursive: true });

// ── deterministic PRNG so art is stable between runs ──
function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

// ── topographic contour texture ──
function contourPath(cx: number, cy: number, r: number, rand: () => number, wobble: number) {
  const pts = 18;
  const offs = Array.from({ length: pts }, () => 1 + (rand() - 0.5) * wobble);
  const p = offs.map((o, i) => {
    const a = (i / pts) * Math.PI * 2;
    return [cx + Math.cos(a) * r * o, cy + Math.sin(a) * r * o * 0.8];
  });
  // Catmull-Rom → cubic Bézier for smooth closed curves
  let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < pts; i++) {
    const p0 = p[(i - 1 + pts) % pts], p1 = p[i], p2 = p[(i + 1) % pts], p3 = p[(i + 2) % pts];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d + "Z";
}

function topo(stroke: string, opacity: number) {
  const rand = rng("topo");
  const centers = [[120, 140], [470, 200], [300, 480], [600, 600], [0, 600], [600, 0], [0, 0]];
  let paths = "";
  for (const [cx, cy] of centers) {
    const rings = 5 + Math.floor(rand() * 4);
    for (let i = 1; i <= rings; i++) paths += `<path d="${contourPath(cx, cy, i * 26, rand, 0.35)}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640"><g fill="none" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="1.2">${paths}</g></svg>`;
}

writeFileSync(join(root, "textures", "topo.svg"), topo("#1b3557", 0.07));
writeFileSync(join(root, "textures", "topo-dark.svg"), topo("#9fb3c8", 0.09));

// ── product art ──
const W = 600, H = 600;
const frame = (bg: string, inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
  `<defs><radialGradient id="bg" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="${bg}"/></radialGradient>` +
  `<linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>` +
  `<rect width="${W}" height="${H}" fill="url(#bg)"/>${inner}</svg>`;

function spool(p: SeedProduct, alt: boolean) {
  const c = p.artColor;
  const label = p.name.toUpperCase();
  if (alt) {
    // close-up of line wraps
    let wraps = "";
    for (let i = 0; i < 28; i++) wraps += `<path d="M0 ${40 + i * 20} Q300 ${20 + i * 20} 600 ${40 + i * 20}" stroke="${c}" stroke-width="12" fill="none" opacity="${0.75 + (i % 3) * 0.08}"/>`;
    return frame("#dfe7ef", `${wraps}<rect x="70" y="420" width="460" height="90" rx="14" fill="#0b1a2e"/><text x="300" y="476" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="30" fill="#d4f53c"${label.length > 22 ? ' textLength="420" lengthAdjust="spacingAndGlyphs"' : ""}>${label}</text>`);
  }
  return frame(
    "#dfe7ef",
    `<ellipse cx="300" cy="520" rx="200" ry="22" fill="#0b1a2e" opacity=".15"/>` +
      `<circle cx="300" cy="300" r="210" fill="#0b1a2e"/>` +
      `<circle cx="300" cy="300" r="185" fill="${c}"/>` +
      Array.from({ length: 9 }, (_, i) => `<circle cx="300" cy="300" r="${180 - i * 9}" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="2"/>`).join("") +
      `<circle cx="300" cy="300" r="95" fill="#12263f"/><circle cx="300" cy="300" r="85" fill="#ff6b0f"/>` +
      `<circle cx="300" cy="300" r="22" fill="#0b1a2e"/>` +
      `<text x="300" y="275" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="800" font-size="20" fill="#fff">CASTLINE</text>` +
      `<text x="300" y="340" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="14" fill="#fff">${p.type}</text>` +
      `<circle cx="300" cy="300" r="185" fill="url(#sheen)"/>`,
  );
}

function softPlastic(p: SeedProduct, alt: boolean) {
  const c = p.artColor;
  const body = alt
    ? `<g transform="rotate(-25 300 300)"><path d="M120 300 C 200 230, 330 240, 420 290 C 470 320, 480 350, 520 330 C 500 380, 460 380, 420 350 C 330 400, 200 380, 120 300Z" fill="${c}" stroke="#0b1a2e" stroke-opacity=".3" stroke-width="3"/></g>`
    : `<path d="M90 320 C 180 250, 330 250, 430 300 L 470 280 C 520 250, 540 330, 500 360 C 470 380, 455 350, 430 330 C 330 380, 180 390, 90 320Z" fill="${c}" stroke="#0b1a2e" stroke-opacity=".35" stroke-width="3"/>` +
      Array.from({ length: 10 }, (_, i) => `<path d="M${150 + i * 26} 290 q 6 30 0 60" stroke="#0b1a2e" stroke-opacity=".12" stroke-width="3" fill="none"/>`).join("") +
      `<circle cx="140" cy="305" r="7" fill="#0b1a2e"/>`;
  return frame("#e3ebf2", `<ellipse cx="300" cy="460" rx="220" ry="18" fill="#0b1a2e" opacity=".12"/>${body}<path d="M90 320 C 180 250, 330 250, 430 300" stroke="#fff" stroke-opacity=".4" stroke-width="6" fill="none"/>`);
}

function hardBait(p: SeedProduct, alt: boolean, kind: "crank" | "top") {
  const c = p.artColor;
  const hook = (x: number, y: number) =>
    `<g stroke="#4b5563" stroke-width="4" fill="none"><line x1="${x}" y1="${y}" x2="${x}" y2="${y + 40}"/><path d="M${x - 16} ${y + 40} q0 24 16 24 q16 0 16 -24"/><path d="M${x} ${y + 40} q0 28 -14 30"/></g>`;
  const lip = kind === "crank" ? `<path d="M110 300 L40 ${alt ? 380 : 340} L70 ${alt ? 395 : 360} L130 320Z" fill="#cfe8f3" fill-opacity=".8" stroke="#0b1a2e" stroke-opacity=".3" stroke-width="2"/>` : `<ellipse cx="112" cy="300" rx="16" ry="34" fill="#0b1a2e" opacity=".8"/>`;
  const rot = alt ? `transform="rotate(-12 300 300)"` : "";
  return frame(
    "#dde6ee",
    `<ellipse cx="300" cy="480" rx="220" ry="18" fill="#0b1a2e" opacity=".12"/><g ${rot}>${lip}` +
      `<path d="M110 300 C 150 200, 430 190, 500 290 C 430 400, 150 400, 110 300Z" fill="${c}" stroke="#0b1a2e" stroke-width="4"/>` +
      `<path d="M150 260 C 230 200, 400 205, 470 270" stroke="#0b1a2e" stroke-opacity=".35" stroke-width="22" fill="none"/>` +
      `<circle cx="165" cy="285" r="18" fill="#fff"/><circle cx="165" cy="285" r="10" fill="#0b1a2e"/>` +
      `<path d="M120 300 C 160 230, 420 225, 490 285" stroke="#fff" stroke-opacity=".5" stroke-width="8" fill="none"/>` +
      hook(260, 365) + hook(420, 340) + `</g>`,
  );
}

function rig(p: SeedProduct, alt: boolean) {
  const c = p.artColor;
  return frame(
    "#e1e9f0",
    `<path d="M80 120 C 200 160, 260 300, 330 330 S 470 380, 500 470" stroke="#cfe8f3" stroke-width="5" fill="none"/>` +
      `<path d="M80 120 C 200 160, 260 300, 330 330 S 470 380, 500 470" stroke="#0b1a2e" stroke-opacity=".25" stroke-width="2" fill="none"/>` +
      `<ellipse cx="${alt ? 200 : 170}" cy="${alt ? 200 : 160}" rx="26" ry="38" fill="#4b5563" transform="rotate(-30 ${alt ? 200 : 170} ${alt ? 200 : 160})"/>` +
      `<circle cx="290" cy="300" r="16" fill="${c}"/><circle cx="318" cy="318" r="12" fill="#ff6b0f"/>` +
      `<path d="M330 300 q60 -30 90 20 q-40 30 -90 -20Z" fill="${c}" stroke="#0b1a2e" stroke-opacity=".4" stroke-width="2"/>` +
      `<g stroke="#374151" stroke-width="6" fill="none" stroke-linecap="round"><path d="M500 470 L500 520 q0 40 -36 40 q-30 0 -30 -30"/><path d="M434 530 l-10 -16"/></g>`,
  );
}

function art(p: SeedProduct, alt: boolean) {
  switch (p.type) {
    case "BRAIDED":
    case "FLUOROCARBON":
    case "MONOFILAMENT":
      return spool(p, alt);
    case "SOFT_PLASTIC":
      return softPlastic(p, alt);
    case "CRANKBAIT":
      return hardBait(p, alt, "crank");
    case "TOPWATER":
      return hardBait(p, alt, "top");
    case "LIVE_BAIT_RIG":
      return rig(p, alt);
  }
}

for (const p of products) {
  writeFileSync(join(root, "products", `${p.slug}-1.svg`), art(p, false));
  writeFileSync(join(root, "products", `${p.slug}-2.svg`), art(p, true));
}
// Fallback image for products saved without one.
writeFileSync(
  join(root, "products", "placeholder.svg"),
  frame("#dfe7ef", `<circle cx="300" cy="300" r="120" fill="none" stroke="#9fb3c8" stroke-width="10"/><path d="M250 250c40 10 60 50 60 90 0 25-15 40-35 40s-30-15-28-30" fill="none" stroke="#ff6b0f" stroke-width="14" stroke-linecap="round"/>`),
);
console.log(`✓ Wrote ${products.length * 2 + 1} product images + 2 textures to /public`);
