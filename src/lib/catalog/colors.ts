/**
 * Marketing color names ("Phantom Navy", "Aurora Glow") are mapped onto a small
 * palette so every phone can use one of a few generated product images.
 */
export const PALETTE = {
  black: "#1f2024",
  white: "#f1f1ee",
  silver: "#c9ccd1",
  gray: "#6b7079",
  gold: "#d9b77e",
  rose: "#e6b2ab",
  bronze: "#a7744a",
  blue: "#3d6fb6",
  navy: "#1f3354",
  cyan: "#5cc3cf",
  green: "#4c8c6a",
  mint: "#a8dcc6",
  red: "#c8333a",
  coral: "#ef7f6d",
  purple: "#7d5ba6",
  pink: "#f0a6c0",
  orange: "#e98a3c",
  yellow: "#f0cf5a",
  brown: "#6e4d3a",
  beige: "#e5d9c3",
} as const;

export type PaletteColor = keyof typeof PALETTE;

// Order matters: more specific names are checked first.
const RULES: [RegExp, PaletteColor][] = [
  [/rose/, "rose"],
  [/navy|midnight blue|deep blue|ocean blue/, "navy"],
  [/mint|pastel green|sage/, "mint"],
  [/aqua|cyan|teal|turquoise|\bice\b/, "cyan"],
  [/coral|peach/, "coral"],
  [/bronze|copper/, "bronze"],
  [/gold|champagne/, "gold"],
  [/silver|platinum|chrome|titanium|mirror/, "silver"],
  [/gr[ae]y|graphite|gunmetal|space|slate|charcoal|\bash\b/, "gray"],
  [/white|pearl|snow|frost|cloud|ivory/, "white"],
  [/black|onyx|obsidian|carbon|\bink\b|\bjet\b|night|dark|cosmic/, "black"],
  [/blue|sapphire|\bsky\b|azure|cobalt|indigo/, "blue"],
  [/green|emerald|jade|forest|olive/, "green"],
  [/red|crimson|ruby|burgundy|bordeaux|cherry|wine/, "red"],
  [/purple|violet|lavender|lilac|orchid|plum|amethyst/, "purple"],
  [/pink|blush|magenta/, "pink"],
  [/orange|amber|sunset|tangerine/, "orange"],
  [/yellow|lemon|\blime\b/, "yellow"],
  [/brown|chocolate|mocha|coffee|\btan\b/, "brown"],
  [/beige|cream|sand|khaki/, "beige"],
];

export function paletteFor(colorName: string): PaletteColor {
  const name = colorName.toLowerCase();
  for (const [pattern, color] of RULES) if (pattern.test(name)) return color;
  return "gray";
}
