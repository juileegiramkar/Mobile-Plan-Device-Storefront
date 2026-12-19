/**
 * Renders product images for every phone silhouette and palette color, plus
 * the home page hero, into public/generated/. The dataset's own product photos
 * are not redistributable, so the storefront uses these renders instead.
 *
 * Runs before `next dev` and `next build`; existing files are kept unless
 * --force is passed.
 */
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { PALETTE, type PaletteColor } from "../src/lib/catalog/colors";

const OUT_DIR = path.join(process.cwd(), "public", "generated");
const FORMS = ["bar", "notch", "fold", "flip"] as const;
type Form = (typeof FORMS)[number];

function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const channel = (shift: number) => {
    const c = (n >> shift) & 0xff;
    const v = amount >= 0 ? c + (255 - c) * amount : c * (1 + amount);
    return Math.round(Math.min(255, Math.max(0, v)))
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(16)}${channel(8)}${channel(0)}`;
}

function isLight(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
  return 0.299 * r + 0.587 * g + 0.114 * b > 160;
}

function lens(cx: number, cy: number, r: number) {
  return `
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#0b0c10" stroke="#3a3d45" stroke-width="${r * 0.18}"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.55}" fill="#1b2340"/>
    <circle cx="${cx - r * 0.25}" cy="${cy - r * 0.25}" r="${r * 0.16}" fill="#9fb6ff" opacity="0.55"/>`;
}

/** Back of the phone: body color and camera module. */
function back(form: Form, color: string, x: number, y: number, w: number, h: number) {
  const r = form === "fold" ? 36 : 64;
  const id = `b${form}${color.slice(1)}${x}`;
  let camera = "";
  if (form === "bar") {
    camera = `
      <rect x="${x + 36}" y="${y + 36}" width="150" height="210" rx="42" fill="${shade(color, -0.18)}" opacity="0.9"/>
      ${lens(x + 111, y + 96, 34)}${lens(x + 111, y + 186, 34)}`;
  } else if (form === "notch") {
    camera = `
      <rect x="${x + 32}" y="${y + 32}" width="190" height="190" rx="46" fill="${shade(color, -0.12)}" opacity="0.92"/>
      ${lens(x + 82, y + 82, 34)}${lens(x + 82, y + 172, 34)}${lens(x + 170, y + 127, 34)}`;
  } else if (form === "fold") {
    camera = `
      <rect x="${x + 28}" y="${y + 30}" width="84" height="250" rx="40" fill="${shade(color, -0.2)}"/>
      ${lens(x + 70, y + 80, 26)}${lens(x + 70, y + 155, 26)}${lens(x + 70, y + 230, 26)}`;
  } else {
    camera = `
      <rect x="${x + 30}" y="${y + 34}" width="${w - 60}" height="${h * 0.32}" rx="36" fill="#101116"/>
      ${lens(x + 90, y + 34 + h * 0.16, 30)}${lens(x + 170, y + 34 + h * 0.16, 30)}
      <rect x="${x}" y="${y + h * 0.5 - 6}" width="${w}" height="12" fill="${shade(color, -0.3)}" opacity="0.6"/>`;
  }
  return `
    <defs>
      <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${shade(color, 0.28)}"/>
        <stop offset="0.55" stop-color="${color}"/>
        <stop offset="1" stop-color="${shade(color, -0.25)}"/>
      </linearGradient>
    </defs>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#${id})"
      stroke="${shade(color, isLight(color) ? -0.25 : 0.25)}" stroke-width="4"/>
    ${camera}`;
}

/** Front of the phone: bezel, wallpaper and the cutout for each form. */
function front(form: Form, color: string, x: number, y: number, w: number, h: number) {
  const r = form === "fold" ? 34 : 60;
  const id = `f${form}${color.slice(1)}${x}`;
  const inset = 14;
  const sx = x + inset;
  const sy = y + inset;
  const sw = w - inset * 2;
  const sh = h - inset * 2;
  let cutout = "";
  if (form === "bar") cutout = `<circle cx="${x + w / 2}" cy="${sy + 30}" r="11" fill="#050507"/>`;
  if (form === "notch")
    cutout = `<rect x="${x + w / 2 - 80}" y="${sy - 2}" width="160" height="40" rx="20" fill="#050507"/>`;
  if (form === "fold")
    cutout = `<rect x="${x + w / 2 - 3}" y="${sy}" width="6" height="${sh}" fill="#ffffff" opacity="0.18"/>
      <circle cx="${sx + sw * 0.75}" cy="${sy + 28}" r="10" fill="#050507"/>`;
  if (form === "flip")
    cutout = `<rect x="${sx}" y="${y + h / 2 - 5}" width="${sw}" height="10" fill="#ffffff" opacity="0.16"/>
      <circle cx="${x + w / 2}" cy="${sy + 28}" r="10" fill="#050507"/>`;
  return `
    <defs>
      <linearGradient id="${id}" x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" stop-color="${shade(color, 0.45)}"/>
        <stop offset="0.5" stop-color="${shade(color, -0.1)}"/>
        <stop offset="1" stop-color="#14131f"/>
      </linearGradient>
      <radialGradient id="${id}g" cx="0.3" cy="0.35" r="0.6">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.45"/>
        <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#0d0e12"
      stroke="${shade(color, isLight(color) ? -0.2 : 0.2)}" stroke-width="5"/>
    <rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="${r - inset}" fill="url(#${id})"/>
    <rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="${r - inset}" fill="url(#${id}g)"/>
    ${cutout}`;
}

function deviceSvg(form: Form, color: string): string {
  const W = 800;
  const H = 1000;
  const wide = form === "fold";
  const bw = wide ? 400 : 330;
  const bh = form === "flip" ? 760 : 700;
  const fw = wide ? 470 : 330;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <ellipse cx="${W / 2}" cy="${H - 70}" rx="300" ry="26" fill="#000" opacity="0.12"/>
    ${back(form, color, wide ? 60 : 130, 90, bw, bh)}
    ${front(form, color, wide ? 270 : 330, 180, fw, bh)}
  </svg>`;
}

function heroSvg(): string {
  const W = 1600;
  const H = 900;
  const phones: [Form, string, number, number, number][] = [
    ["bar", PALETTE.blue, 700, 160, 0.82],
    ["notch", PALETTE.gold, 960, 110, 0.92],
    ["bar", PALETTE.mint, 1220, 190, 0.78],
  ];
  const art = phones
    .map(
      ([form, color, x, y, scale]) =>
        `<g transform="translate(${x} ${y}) scale(${scale})">${front(form, color, 0, 0, 330, 700)}</g>`,
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#2a1fb8"/>
        <stop offset="0.6" stop-color="#4b33e0"/>
        <stop offset="1" stop-color="#ff7a59"/>
      </linearGradient>
      <radialGradient id="glow" cx="0.75" cy="0.4" r="0.55">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.35"/>
        <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#bg)"/>
    <rect width="${W}" height="${H}" fill="url(#glow)"/>
    <circle cx="1450" cy="120" r="220" fill="#ffffff" opacity="0.06"/>
    <circle cx="640" cy="860" r="300" fill="#ffffff" opacity="0.05"/>
    ${art}
  </svg>`;
}

async function render(svg: string, file: string, force: boolean) {
  const target = path.join(OUT_DIR, file);
  if (!force && existsSync(target)) return false;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(target);
  return true;
}

async function main() {
  const force = process.argv.includes("--force");
  mkdirSync(OUT_DIR, { recursive: true });
  let written = 0;
  for (const form of FORMS) {
    for (const [name, hex] of Object.entries(PALETTE) as [PaletteColor, string][]) {
      if (await render(deviceSvg(form, hex), `${form}-${name}.png`, force)) written++;
    }
  }
  if (await render(heroSvg(), "hero.png", force)) written++;
  console.log(`Product images: ${written} written to public/generated`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
