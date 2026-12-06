/*
 * The brand's two drawings, as SVG strings, so the site, the favicon and the
 * OG cards all share one geometry.
 *
 *  - mark: an isometric block whose top face is lit. The block is the game,
 *    the lit top is the "cherry on top" that Roblox Suite adds.
 *  - litBlock: the same block, opened, with light pouring out. The hero art.
 *
 * Colors come in as strings, so the site can pass CSS variables and the OG
 * renderer can pass hex values.
 */

export interface MarkColors {
  body: string;
  top: string;
  gap: string;
}

export function markSvg(colors: MarkColors, size?: number) {
  const dims = size ? ` width="${size}" height="${size}"` : "";
  // Top face, then the two sides, separated by a hairline in the field color.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"${dims} aria-hidden="true" focusable="false">
  <g stroke-linejoin="round" style="stroke:${colors.gap}" stroke-width="1.4">
    <path d="M16 2.6 27.6 9.3 16 16 4.4 9.3Z" style="fill:${colors.top}"/>
    <path d="M4.4 9.3 16 16v13.4L4.4 22.7Z" style="fill:${colors.body}"/>
    <path d="M27.6 9.3 16 16v13.4l11.6-6.7Z" style="fill:${colors.body}"/>
  </g>
</svg>`;
}

export interface BlockColors {
  /** Left outer face. */
  left: string;
  /** Right outer face. */
  right: string;
  /** The cherry: inside walls, beam, glow. */
  cherry: string;
  /** The white-hot core of the light. */
  hot: string;
  /** A darker cherry for the shadowed rim of the opening. */
  deep: string;
  /** Soft ground shadow. */
  shadow: string;
}

const iso = (cx: number, cy: number, s: number) => {
  const h = s * Math.tan(Math.PI / 6);
  return {
    T: [cx, cy - h],
    R: [cx + s, cy],
    B: [cx, cy + h],
    L: [cx - s, cy],
  } as Record<"T" | "R" | "B" | "L", [number, number]>;
};

const pt = ([x, y]: [number, number], dy = 0) => `${x.toFixed(1)},${(y + dy).toFixed(1)}`;

/** A small floating block that rises out of the light. */
function mote(cx: number, cy: number, s: number, c: BlockColors, className: string) {
  const { T, R, B, L } = iso(cx, cy, s);
  const H = s * 1.15;
  return `<g class="${className}">
    <polygon points="${pt(T)} ${pt(R)} ${pt(B)} ${pt(L)}" style="fill:${c.hot}"/>
    <polygon points="${pt(L)} ${pt(B)} ${pt(B, H)} ${pt(L, H)}" style="fill:${c.cherry}"/>
    <polygon points="${pt(B)} ${pt(R)} ${pt(R, H)} ${pt(B, H)}" style="fill:${c.cherry}" opacity="0.72"/>
  </g>`;
}

export function litBlockSvg(
  c: BlockColors,
  opts: { id?: string; motes?: boolean; title?: string; beam?: number } = {},
) {
  const id = opts.id ?? "lb";
  const outer = iso(320, 410, 190);
  const inner = iso(320, 410, 166);
  const { R, B, L } = outer;
  const H = 200;
  const poly = (q: typeof outer) => `${pt(q.T)} ${pt(q.R)} ${pt(q.B)} ${pt(q.L)}`;
  const path = (q: typeof outer) => `M${pt(q.T)} L${pt(q.R)} L${pt(q.B)} L${pt(q.L)}Z`;
  const label = opts.title ? `<title>${opts.title}</title>` : "";
  const role = opts.title ? `role="img"` : `aria-hidden="true"`;
  const beam = opts.beam ?? 1;

  const motes = opts.motes === false
    ? ""
    : [
        mote(300, 214, 22, c, "mote m1"),
        mote(392, 132, 14, c, "mote m2"),
        mote(238, 92, 10, c, "mote m3"),
        mote(350, 40, 7, c, "mote m4"),
      ].join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 760" ${role} focusable="false">${label}
  <defs>
    <radialGradient id="${id}-aura" cx="50%" cy="50%" r="50%">
      <stop offset="0" style="stop-color:${c.cherry}" stop-opacity="0.5"/>
      <stop offset="1" style="stop-color:${c.cherry}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}-beam" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" style="stop-color:${c.hot}" stop-opacity="${(0.9 * beam).toFixed(2)}"/>
      <stop offset="0.3" style="stop-color:${c.cherry}" stop-opacity="${(0.5 * beam).toFixed(2)}"/>
      <stop offset="1" style="stop-color:${c.cherry}" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="${id}-core" cx="50%" cy="62%" r="58%">
      <stop offset="0" style="stop-color:${c.hot}"/>
      <stop offset="0.5" style="stop-color:${c.hot}" stop-opacity="0.85"/>
      <stop offset="1" style="stop-color:${c.cherry}"/>
    </radialGradient>
    <linearGradient id="${id}-wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:${c.deep}"/>
      <stop offset="0.25" style="stop-color:${c.cherry}"/>
      <stop offset="1" style="stop-color:${c.cherry}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="${id}-spill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:${c.cherry}" stop-opacity="0.55"/>
      <stop offset="0.16" style="stop-color:${c.cherry}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="${id}-mouth"><polygon points="${poly(inner)}"/></clipPath>
    <clipPath id="${id}-sky"><polygon points="${pt(L)} ${pt(B)} ${pt(R)} 640,${R[1].toFixed(1)} 640,-80 0,-80 0,${L[1].toFixed(1)}"/></clipPath>
    <filter id="${id}-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
    <filter id="${id}-haze" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="46"/></filter>
    <filter id="${id}-floor" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>
  </defs>

  <g class="glow">
    <ellipse cx="320" cy="300" rx="300" ry="320" style="fill:url(#${id}-aura)" filter="url(#${id}-haze)"/>
  </g>

  <ellipse cx="320" cy="${(B[1] + H + 8).toFixed(1)}" rx="236" ry="30" style="fill:${c.shadow}" filter="url(#${id}-floor)"/>

  <polygon points="${pt(L)} ${pt(B)} ${pt(B, H)} ${pt(L, H)}" style="fill:${c.left}"/>
  <polygon points="${pt(B)} ${pt(R)} ${pt(R, H)} ${pt(B, H)}" style="fill:${c.right}"/>
  <g class="glow">
    <polygon points="${pt(L)} ${pt(B)} ${pt(B, H)} ${pt(L, H)}" style="fill:url(#${id}-spill)"/>
    <polygon points="${pt(B)} ${pt(R)} ${pt(R, H)} ${pt(B, H)}" style="fill:url(#${id}-spill)" opacity="0.7"/>
  </g>

  <path d="${path(outer)} ${path(inner)}" fill-rule="evenodd" style="fill:${c.left}"/>
  <g clip-path="url(#${id}-mouth)">
    <polygon points="${poly(inner)}" style="fill:${c.right}"/>
    <g class="glow">
      <polygon points="${poly(inner)}" style="fill:url(#${id}-core)"/>
      <polygon points="${pt(inner.L)} ${pt(inner.T)} ${pt(inner.T, 150)} ${pt(inner.L, 150)}" style="fill:url(#${id}-wall)" opacity="0.95"/>
      <polygon points="${pt(inner.T)} ${pt(inner.R)} ${pt(inner.R, 150)} ${pt(inner.T, 150)}" style="fill:url(#${id}-wall)" opacity="0.7"/>
    </g>
  </g>

  <g class="glow">
    <path d="${path(outer)} ${path(inner)}" fill-rule="evenodd" style="fill:${c.hot}" opacity="0.92"/>
    <g clip-path="url(#${id}-sky)">
      <polygon class="beam" points="${pt(inner.L)} ${pt(inner.B)} ${pt(inner.R)} 600,-60 40,-60" style="fill:url(#${id}-beam)" filter="url(#${id}-soft)"/>
    </g>
    ${motes}
  </g>
</svg>`;
}
