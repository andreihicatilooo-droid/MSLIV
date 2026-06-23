/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * buildLogoPointCloud
 * -------------------
 * Turns the «Миссливуд» logo into a GPU-ready *point cloud*.
 *
 * The logo (Tree of Life with an ouroboros / infinity serpent coiled around the
 * trunk, the «Миссливуд» wordmark and its tagline) is reconstructed on an
 * offscreen 2D canvas, then every "ink" pixel above an alpha threshold becomes a
 * particle. The result is a flat, typed-array structure — `PointCloud` — that is
 * uploaded once to the GPU as interleaved buffer attributes and then animated
 * entirely inside the vertex/fragment shader (see `LogoParticles.tsx`).
 *
 * ── The structure that goes into the shader ───────────────────────────────────
 *   PointCloud {
 *     count   : number            // amount of particles
 *     position: Float32Array(N*3) // attribute `position` — normalized HOME xyz
 *                                 //   x ∈ [-aspect/2 .. aspect/2]  (square px)
 *                                 //   y ∈ [-0.5 .. 0.5]  (Y is up, already flipped)
 *                                 //   z ∈ small per-point depth for parallax
 *     aRandom : Float32Array(N*3) // attribute `aRandom` — per-point seed [0..1]
 *                                 //   drives scatter direction, drift & twinkle
 *     aColor  : Float32Array(N*3) // attribute `aColor`  — gold→cream ink tint
 *     aSize   : Float32Array(N)   // attribute `aSize`   — point size multiplier
 *     aspect  : number            // composition width / height (for fitting)
 *   }
 *
 * Nothing here knows about three.js — it only produces plain typed arrays, so the
 * same structure could feed a raw-WebGL or WebGPU renderer just as well.
 */

export interface PointCloud {
  count: number;
  position: Float32Array;
  aRandom: Float32Array;
  aColor: Float32Array;
  aSize: Float32Array;
  /** composition width / height — used by the shader to fit the logo on screen */
  aspect: number;
}

export interface BuildOptions {
  /** logical canvas width used while drawing the logo (px) */
  width?: number;
  /** logical canvas height used while drawing the logo (px) */
  height?: number;
  /** sampling step in px — smaller = denser cloud */
  step?: number;
  /** hard cap on particle count (cloud is thinned to respect it) */
  maxPoints?: number;
  /** alpha (0..255) above which a pixel is considered "ink" */
  alphaThreshold?: number;
}

/* deterministic RNG so the tree silhouette is identical on every load */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Recursive bare tree / root system (the canopy + roots of the Tree of Life). */
function drawBranch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  depth: number,
  rng: () => number,
) {
  if (depth <= 0 || length < 4) return;

  const x2 = x + Math.cos(angle) * length;
  const y2 = y + Math.sin(angle) * length;

  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  // slight bow in the branch for an organic, hand-etched feel
  const midX = (x + x2) / 2 + Math.cos(angle + Math.PI / 2) * (rng() - 0.5) * length * 0.25;
  const midY = (y + y2) / 2 + Math.sin(angle + Math.PI / 2) * (rng() - 0.5) * length * 0.25;
  ctx.quadraticCurveTo(midX, midY, x2, y2);
  ctx.stroke();

  const branches = depth > 3 ? 2 + Math.floor(rng() * 2) : 2;
  for (let i = 0; i < branches; i++) {
    const spread = 0.45 + rng() * 0.55;
    const dir = i % 2 === 0 ? 1 : -1;
    const na = angle + dir * spread * (0.6 + rng() * 0.6);
    const nl = length * (0.62 + rng() * 0.22);
    drawBranch(ctx, x2, y2, na, nl, Math.max(1, width * 0.68), depth - 1, rng);
  }
}

/**
 * Ouroboros / infinity serpent (lemniscate of Bernoulli) coiled around the
 * trunk. Returns the centreline points so a head can be placed at one tip.
 */
function drawSerpent(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
) {
  const pts: Array<[number, number]> = [];
  const steps = 240;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const denom = 1 + Math.sin(t) * Math.sin(t);
    const lx = (scale * Math.cos(t)) / denom;
    const ly = (scale * Math.sin(t) * Math.cos(t)) / denom;
    pts.push([cx + lx, cy + ly * 1.35]); // squashed a touch to hug the trunk
  }

  // thick tapering body
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < pts.length - 1; i++) {
    const f = i / pts.length;
    const taper = 0.5 + 0.5 * Math.sin(f * Math.PI * 2); // fat in the middle, thin at the head/tail
    ctx.lineWidth = 6 + taper * 26;
    ctx.beginPath();
    ctx.moveTo(pts[i][0], pts[i][1]);
    ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
    ctx.stroke();
  }

  // suggestion of scales: short ticks along the body
  ctx.lineWidth = 2;
  for (let i = 6; i < pts.length - 6; i += 5) {
    const [px, py] = pts[i];
    const [nx, ny] = pts[i + 4];
    const a = Math.atan2(ny - py, nx - px) + Math.PI / 2;
    const r = 8;
    ctx.beginPath();
    ctx.moveTo(px - Math.cos(a) * r, py - Math.sin(a) * r);
    ctx.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r);
    ctx.stroke();
  }

  // dragon head at the left tip of the lemniscate
  const [hx, hy] = pts[Math.floor(steps * 0.5)];
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx - scale * 0.18, hy - scale * 0.06);
  ctx.lineTo(hx - scale * 0.26, hy + scale * 0.02);
  ctx.lineTo(hx - scale * 0.16, hy + scale * 0.07);
  ctx.closePath();
  ctx.fill();
  // horns
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(hx - scale * 0.2, hy - scale * 0.04);
  ctx.lineTo(hx - scale * 0.3, hy - scale * 0.12);
  ctx.stroke();
}

/** Render the whole logo onto a freshly created offscreen canvas. */
async function renderLogo(width: number, height: number): Promise<ImageData> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const cx = width * 0.5;
  const rng = mulberry32(20140714); // brand "Established MMXIV"

  // proportions of the emblem block (top ~2/3 of the canvas)
  const trunkBaseY = height * 0.42;
  const trunkTopY = height * 0.12;
  const rootsBottomY = height * 0.66;

  // trunk
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(cx, rootsBottomY);
  ctx.quadraticCurveTo(cx - 8, (rootsBottomY + trunkTopY) / 2, cx, trunkTopY);
  ctx.stroke();

  // canopy (branches reaching up)
  drawBranch(ctx, cx, trunkTopY, -Math.PI / 2, height * 0.16, 16, 8, rng);
  drawBranch(ctx, cx, height * 0.2, -Math.PI / 2 - 0.5, height * 0.12, 12, 7, rng);
  drawBranch(ctx, cx, height * 0.2, -Math.PI / 2 + 0.5, height * 0.12, 12, 7, rng);

  // roots (branches reaching down + spreading)
  drawBranch(ctx, cx, rootsBottomY, Math.PI / 2 + 0.35, height * 0.07, 16, 5, rng);
  drawBranch(ctx, cx, rootsBottomY, Math.PI / 2 - 0.35, height * 0.07, 16, 5, rng);
  drawBranch(ctx, cx, rootsBottomY, Math.PI / 2, height * 0.05, 14, 5, rng);

  // ouroboros serpent wrapping the lower trunk
  drawSerpent(ctx, cx, trunkBaseY + height * 0.04, width * 0.3);

  // wordmark «Миссливуд»
  try {
    if ((document as any).fonts?.load) {
      await (document as any).fonts.load('700 200px "Pinyon Script"');
      await (document as any).fonts.ready;
    }
  } catch {
    /* font optional — fall back to whatever the browser has */
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '700 210px "Pinyon Script", "Georgia", serif';
  ctx.fillText('Миссливуд', cx, height * 0.84);

  // tagline
  ctx.font = '600 34px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText('ваша красота для нас превыше всего', cx, height * 0.92);

  return ctx.getImageData(0, 0, width, height);
}

/**
 * Public entry point: builds the `PointCloud` structure consumed by the shader.
 */
export async function buildLogoPointCloud(opts: BuildOptions = {}): Promise<PointCloud> {
  const width = opts.width ?? 1100;
  const height = opts.height ?? 1500;
  const step = opts.step ?? 3;
  const maxPoints = opts.maxPoints ?? 16000;
  const alphaThreshold = opts.alphaThreshold ?? 50;

  const img = await renderLogo(width, height);
  const data = img.data;
  const aspect = width / height;

  // first pass: collect candidate ink pixels
  const xs: number[] = [];
  const ys: number[] = [];
  for (let py = 0; py < height; py += step) {
    for (let px = 0; px < width; px += step) {
      const a = data[(py * width + px) * 4 + 3];
      if (a > alphaThreshold) {
        // jitter so the cloud never looks like a rigid grid
        xs.push(px + (Math.random() - 0.5) * step);
        ys.push(py + (Math.random() - 0.5) * step);
      }
    }
  }

  // thin down to the cap while keeping an even spread
  let indices = xs.map((_, i) => i);
  if (indices.length > maxPoints) {
    const keep = maxPoints / indices.length;
    indices = indices.filter(() => Math.random() < keep);
  }

  const count = indices.length;
  const position = new Float32Array(count * 3);
  const aRandom = new Float32Array(count * 3);
  const aColor = new Float32Array(count * 3);
  const aSize = new Float32Array(count);

  // brand ink palette (gold → warm cream, with occasional bright spark)
  const gold: [number, number, number] = [0.78, 0.6, 0.32];
  const cream: [number, number, number] = [0.86, 0.78, 0.6];
  const spark: [number, number, number] = [1.0, 0.94, 0.78];

  for (let i = 0; i < count; i++) {
    const k = indices[i];
    // normalize to a centred, Y-up, square-pixel space
    const nx = (xs[k] / width - 0.5) * aspect;
    const ny = 0.5 - ys[k] / height;

    position[i * 3 + 0] = nx;
    position[i * 3 + 1] = ny;
    position[i * 3 + 2] = (Math.random() - 0.5) * 0.04; // tiny depth for parallax

    aRandom[i * 3 + 0] = Math.random();
    aRandom[i * 3 + 1] = Math.random();
    aRandom[i * 3 + 2] = Math.random();

    const r = Math.random();
    const base = r < 0.08 ? spark : r < 0.45 ? cream : gold;
    const v = 0.85 + Math.random() * 0.3;
    aColor[i * 3 + 0] = base[0] * v;
    aColor[i * 3 + 1] = base[1] * v;
    aColor[i * 3 + 2] = base[2] * v;

    aSize[i] = 0.6 + Math.random() * Math.random() * 1.6;
  }

  return { count, position, aRandom, aColor, aSize, aspect };
}
