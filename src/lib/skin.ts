// The kovrax skin as CSS 3D cuboids, computed at build time (no runtime JS needed to draw it).
// Ported from the accepted stream intro (obs/hyperframes/kovrax-depth/assets/depth.js): slim model UVs,
// per-face shade, blue ambient + sky rim on the base layer only (tinting overlay faces draws glassy boxes).

type Rect = [number, number, number, number];
type Faces = Record<FaceName, Rect>;
export type FaceName = 'front' | 'back' | 'right' | 'left' | 'top' | 'bottom';

const SHADE: Record<FaceName, number> = { front: 1.22, back: 0.9, right: 0.8, left: 1.05, top: 1.35, bottom: 0.5 };
// scene light on paper: a warm paper-tone ambient, and a faint spot-red rim from the key light. Light overlays only.
const AMBIENT = 'rgb(214 207 191 / 0.16)';
const RIM: Partial<Record<FaceName, string>> = {
  left: 'rgb(248 246 241 / 0.22)',
  top: 'rgb(248 246 241 / 0.3)',
  back: 'rgb(224 64 42 / 0.10)',
};

const UV: Record<string, { base: Faces; over: Faces }> = {
  head: {
    base: { right: [0, 8, 8, 8], front: [8, 8, 8, 8], left: [16, 8, 8, 8], back: [24, 8, 8, 8], top: [8, 0, 8, 8], bottom: [16, 0, 8, 8] },
    over: { right: [32, 8, 8, 8], front: [40, 8, 8, 8], left: [48, 8, 8, 8], back: [56, 8, 8, 8], top: [40, 0, 8, 8], bottom: [48, 0, 8, 8] },
  },
  body: {
    base: { right: [16, 20, 4, 12], front: [20, 20, 8, 12], left: [28, 20, 4, 12], back: [32, 20, 8, 12], top: [20, 16, 8, 4], bottom: [28, 16, 8, 4] },
    over: { right: [16, 36, 4, 12], front: [20, 36, 8, 12], left: [28, 36, 4, 12], back: [32, 36, 8, 12], top: [20, 32, 8, 4], bottom: [28, 32, 8, 4] },
  },
  armR: {
    base: { right: [40, 20, 4, 12], front: [44, 20, 3, 12], left: [47, 20, 4, 12], back: [51, 20, 3, 12], top: [44, 16, 3, 4], bottom: [47, 16, 3, 4] },
    over: { right: [40, 36, 4, 12], front: [44, 36, 3, 12], left: [47, 36, 4, 12], back: [51, 36, 3, 12], top: [44, 32, 3, 4], bottom: [47, 32, 3, 4] },
  },
  armL: {
    base: { right: [32, 52, 4, 12], front: [36, 52, 3, 12], left: [39, 52, 4, 12], back: [43, 52, 3, 12], top: [36, 48, 3, 4], bottom: [39, 48, 3, 4] },
    over: { right: [48, 52, 4, 12], front: [52, 52, 3, 12], left: [55, 52, 4, 12], back: [59, 52, 3, 12], top: [52, 48, 3, 4], bottom: [55, 48, 3, 4] },
  },
  legR: {
    base: { right: [0, 20, 4, 12], front: [4, 20, 4, 12], left: [8, 20, 4, 12], back: [12, 20, 4, 12], top: [4, 16, 4, 4], bottom: [8, 16, 4, 4] },
    over: { right: [0, 36, 4, 12], front: [4, 36, 4, 12], left: [8, 36, 4, 12], back: [12, 36, 4, 12], top: [4, 32, 4, 4], bottom: [8, 32, 4, 4] },
  },
  legL: {
    base: { right: [16, 52, 4, 12], front: [20, 52, 4, 12], left: [24, 52, 4, 12], back: [28, 52, 4, 12], top: [20, 48, 4, 4], bottom: [24, 48, 4, 4] },
    over: { right: [0, 52, 4, 12], front: [4, 52, 4, 12], left: [8, 52, 4, 12], back: [12, 52, 4, 12], top: [4, 48, 4, 4], bottom: [8, 48, 4, 4] },
  },
};

// name, w, h, d (skin px), centre x, top y, pivot
const PARTS: [string, number, number, number, number, number, string][] = [
  ['legR', 4, 12, 4, -2, 20, '50% 4%'],
  ['legL', 4, 12, 4, 2, 20, '50% 4%'],
  ['body', 8, 12, 4, 0, 8, '50% 50%'],
  ['armR', 3, 12, 4, -5.5, 8, '50% 8%'],
  ['armL', 3, 12, 4, 5.5, 8, '50% 8%'],
  ['head', 8, 8, 8, 0, 0, '50% 90%'],
];

export interface Face { name: FaceName; style: string }
export interface Box { style: string; faces: Face[] }
export interface Part { name: string; style: string; boxes: Box[] }

function cuboid(src: string, S: number, w: number, h: number, d: number, uv: Faces, inflate: number): Box {
  const W = (w + 2 * inflate) * S, H = (h + 2 * inflate) * S, D = (d + 2 * inflate) * S;
  const dims: Record<FaceName, [number, number, string]> = {
    front: [W, H, `translateZ(${D / 2}px)`],
    back: [W, H, `rotateY(180deg) translateZ(${D / 2}px)`],
    right: [D, H, `rotateY(-90deg) translateZ(${W / 2}px)`],
    left: [D, H, `rotateY(90deg) translateZ(${W / 2}px)`],
    top: [W, D, `rotateX(90deg) translateZ(${H / 2}px)`],
    bottom: [W, D, `rotateX(-90deg) translateZ(${H / 2}px)`],
  };
  const faces = (Object.keys(dims) as FaceName[]).map((k) => {
    const [fw, fh, tf] = dims[k];
    const [ux, uy, uw, uh] = uv[k];
    const sx = fw / uw, sy = fh / uh;
    // shade and light as flat colour layers over the texture: no filter, no shadow, cheap to rasterise
    const k_ = SHADE[k];
    const shade = k_ >= 1 ? `rgb(255 255 255 / ${((k_ - 1) * 0.45).toFixed(3)})` : `rgb(20 16 10 / ${((1 - k_) * 0.9).toFixed(3)})`;
    // overlay (hat/jacket) faces are mostly transparent: never tint them, or they turn into glassy boxes
    const layers = inflate ? [] : [shade, AMBIENT, ...(RIM[k] ? [RIM[k]!] : [])];
    const pre = (f: (c: string) => string) => layers.map((c) => f(c) + ',').join('');
    return {
      name: k,
      style:
        `left:${(W - fw) / 2}px;top:${(H - fh) / 2}px;width:${fw}px;height:${fh}px;transform:${tf};` +
        `background-image:${pre((c) => `linear-gradient(${c},${c})`)}url(${src});background-repeat:no-repeat;` +
        `background-position:${pre(() => '0 0')}${-ux * sx}px ${-uy * sy}px;` +
        `background-size:${pre(() => '100% 100%')}${64 * sx}px ${64 * sy}px;`,
    };
  });
  const off = -inflate * S;
  return { style: `left:${off}px;top:${off}px;width:${W}px;height:${H}px;`, faces };
}

/** The whole figure. S = screen px per skin pixel; the figure is 32 S tall, origin = centre of its feet. */
export function skinModel(src: string, S: number): Part[] {
  return PARTS.map(([name, w, h, d, cx, ty, org]) => ({
    name,
    style: `left:${(cx - w / 2) * S}px;top:${(ty - 32) * S}px;width:${w * S}px;height:${h * S}px;transform-origin:${org};`,
    boxes: [cuboid(src, S, w, h, d, UV[name]!.base, 0), cuboid(src, S, w, h, d, UV[name]!.over, 0.3)],
  }));
}
