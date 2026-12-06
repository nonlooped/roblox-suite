/**
 * Social cards (1200x630 PNG), rendered at build time with satori + resvg.
 * Used by src/pages/og.png.ts and src/pages/og/[slug].png.ts.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";

const require = createRequire(import.meta.url);
const font = (pkg: string, file: string) => readFileSync(require.resolve(`${pkg}/files/${file}`));

const fonts = [
  { name: "Bricolage", data: font("@fontsource/bricolage-grotesque", "bricolage-grotesque-latin-400-normal.woff"), weight: 400 as const, style: "normal" as const },
  { name: "Bricolage", data: font("@fontsource/bricolage-grotesque", "bricolage-grotesque-latin-700-normal.woff"), weight: 700 as const, style: "normal" as const },
  { name: "Bricolage", data: font("@fontsource/bricolage-grotesque", "bricolage-grotesque-latin-800-normal.woff"), weight: 800 as const, style: "normal" as const },
  { name: "Mono", data: font("@fontsource/jetbrains-mono", "jetbrains-mono-latin-500-normal.woff"), weight: 500 as const, style: "normal" as const },
  { name: "Mono", data: font("@fontsource/jetbrains-mono", "jetbrains-mono-latin-700-normal.woff"), weight: 700 as const, style: "normal" as const },
];

type Style = Record<string, string | number>;
interface Node {
  type: string;
  props: { style?: Style; children?: Child | Child[] };
}
type Child = Node | string;

const h = (style: Style, ...children: Child[]): Node => ({
  type: "div",
  props: { style: { display: "flex", ...style }, children },
});

const palette = {
  dark: { bg: "#0f131a", raised: "#171c25", ink: "#e9ecf2", ink2: "#b0b8c7", rule: "#2b3341", marker: "#ffd23f", minus: "#ff9086", plus: "#63dba4" },
  light: { bg: "#f2f4f7", raised: "#ffffff", ink: "#0e1420", ink2: "#444d60", rule: "#c9cfda", marker: "#ffce1f", minus: "#a8231b", plus: "#0d6b45" },
};
type Palette = (typeof palette)["dark"];

function mark(p: Palette, size: number): Node {
  const unit = size / 32;
  return h(
    { width: size, height: size, borderRadius: 7 * unit, background: p.ink, position: "relative" },
    h({ position: "absolute", left: 6 * unit, top: 6 * unit, width: 12 * unit, height: 12 * unit, borderRadius: 999, background: p.marker }),
    h({ position: "absolute", left: 17 * unit, top: 22 * unit, width: 9 * unit, height: 3.5 * unit, borderRadius: unit, background: p.bg }),
  );
}

function brand(p: Palette, right?: string): Node {
  return h(
    { alignItems: "center", justifyContent: "space-between", width: "100%" },
    h({ alignItems: "center", gap: 16 }, mark(p, 52), h({ fontSize: 34, fontWeight: 800, color: p.ink }, "Roblox Suite")),
    right ? h({ fontSize: 26, color: p.ink2 }, right) : h({}),
  );
}

async function render(node: Node): Promise<Uint8Array> {
  const svg = await satori(node as unknown as Parameters<typeof satori>[0], { width: 1200, height: 630, fonts });
  return new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render().asPng();
}

export function siteCard(opts: { headline: string; before: string; after: string; command: string; facts: string[] }) {
  const p = palette.dark;
  return render(
    h(
      { width: "100%", height: "100%", boxSizing: "border-box", flexDirection: "column", justifyContent: "space-between", padding: 64, background: p.bg, fontFamily: "Bricolage", color: p.ink },
      brand(p),
      h(
        { flexDirection: "column", gap: 28 },
        h({ fontSize: 76, fontWeight: 800, lineHeight: 0.98, letterSpacing: -2, maxWidth: 1000 }, opts.headline),
        h(
          { flexDirection: "column", gap: 6, fontFamily: "Mono", fontSize: 34 },
          h(
            { color: p.minus, alignItems: "center", gap: 18 },
            "−",
            h({ position: "relative", opacity: 0.8 }, opts.before, h({ position: "absolute", left: 0, right: 0, top: 21, height: 3, background: p.minus })),
          ),
          h({ color: p.plus, alignItems: "center", gap: 18 }, "+", h({ background: "#3b3215", padding: "0 8px", borderRadius: 6 }, opts.after)),
        ),
      ),
      h(
        { alignItems: "center", justifyContent: "space-between", width: "100%" },
        h({ background: p.marker, color: "#0e1420", fontFamily: "Mono", fontWeight: 700, fontSize: 26, padding: "12px 20px", borderRadius: 10 }, opts.command),
        h({ gap: 24, fontSize: 26, color: p.ink2 }, ...opts.facts.map((fact) => h({}, fact))),
      ),
    ),
  );
}

export function skillCard(opts: { slug: string; oneLiner: string; group: string; facts: string[]; critical: boolean }) {
  const p = palette.light;
  const slugSize = opts.slug.length > 20 ? 50 : 60;
  return render(
    h(
      { width: "100%", height: "100%", boxSizing: "border-box", flexDirection: "column", justifyContent: "space-between", padding: 64, background: p.bg, fontFamily: "Bricolage", color: p.ink },
      brand(p, opts.group),
      h(
        { flexDirection: "column", gap: 20 },
        h({ fontFamily: "Mono", fontWeight: 700, fontSize: slugSize, letterSpacing: -2 }, opts.slug),
        h({ fontSize: 58, fontWeight: 800, lineHeight: 1.02, letterSpacing: -1.5, maxWidth: 1040 }, opts.oneLiner),
      ),
      h(
        { gap: 14, flexWrap: "wrap" },
        ...opts.facts.map((fact, index) =>
          h(
            {
              fontSize: 25,
              fontWeight: 700,
              padding: "10px 18px",
              borderRadius: 999,
              background: index === 0 ? p.marker : p.raised,
              color: index === 0 ? "#0e1420" : opts.critical && index === opts.facts.length - 1 ? p.minus : p.ink,
              border: `2px solid ${index === 0 ? p.marker : p.rule}`,
            },
            fact,
          ),
        ),
      ),
    ),
  );
}
