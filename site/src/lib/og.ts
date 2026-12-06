/*
 * Social cards, rendered at build time. Same art direction as the site:
 * ultramarine field, bone type, one ember word, and the lit block.
 */
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { CAP, capSvg, litBlockSvg } from "./art";
import { site } from "../data/copy";

const C = {
  field: "#11167a",
  ink: "#eee7d9",
  ink2: "rgba(238, 231, 217, 0.72)",
  cherry: "#ff6a2b",
  hot: "#ffe8d4",
  left: "#0b0f5e",
  right: "#070a45",
  deep: "#a8320a",
  shadow: "rgba(0, 0, 25, 0.6)",
};

function moduleDir(pkg: string) {
  let dir = process.cwd();
  for (let depth = 0; depth < 4; depth++) {
    const candidate = path.join(dir, "node_modules", pkg);
    if (existsSync(candidate)) return candidate;
    dir = path.dirname(dir);
  }
  throw new Error(`OG renderer cannot find ${pkg}`);
}

const font = (pkg: string, file: string) => readFileSync(path.join(moduleDir(pkg), "files", file));

let fonts: Parameters<typeof satori>[1]["fonts"] | undefined;
const loadFonts = () =>
  (fonts ??= [
    { name: "Unbounded", data: font("@fontsource/unbounded", "unbounded-latin-800-normal.woff"), weight: 800, style: "normal" },
    { name: "Unbounded", data: font("@fontsource/unbounded", "unbounded-latin-700-normal.woff"), weight: 700, style: "normal" },
    { name: "Figtree", data: font("@fontsource/figtree", "figtree-latin-500-normal.woff"), weight: 500, style: "normal" },
    { name: "Martian Mono", data: font("@fontsource/martian-mono", "martian-mono-latin-500-normal.woff"), weight: 500, style: "normal" },
  ]);

type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, children?: unknown, extra: Record<string, unknown> = {}): Node => ({
  type,
  props: { style, children, ...extra },
});

const dataUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

const art = dataUri(
  litBlockSvg(
    { left: C.left, right: C.right, cherry: C.cherry, hot: C.hot, deep: C.deep, shadow: C.shadow },
    { id: "og" },
  ),
);
/** Center of the I stem in Unbounded 800, in em from the left of its box. */
const CAP_STEM_CENTER = (0.065 + 0.298) / 2;

const cap = dataUri(capSvg(C.cherry));

/** The ROBLOX SUITE wordmark, built like the HTML one: type, plus the lit top on the I. */
function wordmark(size: number) {
  const name = site.name.toUpperCase();
  const at = name.lastIndexOf("I");
  const track = 0.035;
  const width = CAP.width * size;
  const height = CAP.height * size;
  return h(
    "div",
    { display: "flex", fontFamily: "Unbounded", fontWeight: 800, fontSize: size, lineHeight: 1, letterSpacing: `${track}em`, color: C.ink },
    [
      h("span", {}, name.slice(0, at)),
      h("div", { display: "flex", position: "relative" }, [
        "I",
        h("img", {
          position: "absolute",
          left: (CAP_STEM_CENTER - CAP.width / 2) * size,
          top: (0.13 - CAP.gap) * size - height,
          width,
          height,
        }, undefined, { src: cap, width, height }),
      ]),
      h("span", {}, name.slice(at + 1)),
    ],
  );
}

interface Card {
  kicker: string;
  /** Words of the headline; the ones flagged glow are ember. */
  lines: { text: string; glow?: boolean }[][];
  size: number;
  body?: string;
  footer: string;
}

async function render(card: Card) {
  const headline = h(
    "div",
    { display: "flex", flexDirection: "column", fontFamily: "Unbounded", fontWeight: 800, fontSize: card.size, lineHeight: 0.95, letterSpacing: "-0.04em" },
    card.lines.map((line) =>
      h(
        "div",
        { display: "flex", flexWrap: "wrap", columnGap: card.size * 0.26 },
        line.map((word) => h("span", { color: word.glow ? C.cherry : C.ink }, word.text)),
      ),
    ),
  );

  const tree = h(
    "div",
    { width: 1200, height: 630, display: "flex", position: "relative", background: C.field, color: C.ink, fontFamily: "Figtree" },
    [
      h("img", { position: "absolute", right: 0, top: -40, width: 560, height: 665 }, undefined, { src: art, width: 560, height: 665 }),
      h(
        "div",
        { position: "absolute", left: 72, top: 60, bottom: 60, width: 720, display: "flex", flexDirection: "column", justifyContent: "space-between" },
        [
          h("div", { display: "flex", paddingTop: 8 }, [wordmark(26)]),
          h("div", { display: "flex", flexDirection: "column", gap: 22 }, [
            h("div", { fontFamily: "Martian Mono", fontSize: 16, letterSpacing: "0.08em", color: C.cherry, textTransform: "uppercase" }, card.kicker),
            headline,
            ...(card.body ? [h("div", { fontSize: 28, lineHeight: 1.3, color: C.ink2, maxWidth: 600 }, card.body)] : []),
          ]),
          h("div", { fontFamily: "Martian Mono", fontSize: 15, color: C.ink2, letterSpacing: "0.02em" }, card.footer),
        ],
      ),
    ],
  );

  const svg = await satori(tree as never, { width: 1200, height: 630, fonts: loadFonts() });
  return new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render().asPng();
}

export const pngResponse = (png: Uint8Array) =>
  new Response(png as unknown as BodyInit, {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" },
  });

export function homeCard(opts: { count: number; installs: string }) {
  return render({
    kicker: `${opts.count} skills · ${opts.installs} installs`,
    lines: [[{ text: "Teach" }], [{ text: "your" }, { text: "AI" }], [{ text: "Roblox.", glow: true }]],
    size: 104,
    footer: "Claude Code · Cursor · Codex · roblox.nonlooped.xyz",
  });
}

export function skillCard(opts: { name: string; does: string; number: number; count: number; slug: string }) {
  const words = opts.name.split(" ");
  const size = opts.name.length <= 9 ? 104 : opts.name.length <= 13 ? 88 : 72;
  return render({
    kicker: `Skill ${String(opts.number).padStart(2, "0")} of ${opts.count}`,
    lines: [words.map((text, index) => ({ text, glow: index === words.length - 1 }))],
    size,
    body: opts.does,
    footer: `npx skills add nonlooped/roblox-suite --skill ${opts.slug}`,
  });
}
