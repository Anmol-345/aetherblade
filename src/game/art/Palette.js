// ============================================================
// AETHER BLADE — src/art/Palette.js
// Pixel-art canvas helpers: 1px outlines, 3-tone shading, primitives
// ============================================================

export function createPixelCanvas(scene, key, w, h) {
  if (scene.textures.exists(key)) return null;
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  return { tex, ctx };
}

export function registerSheetFrames(tex, frameW, frameH, count) {
  for (let i = 0; i < count; i++) {
    tex.add(i, 0, i * frameW, 0, frameW, frameH);
  }
  tex.refresh();
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

export function makeScratch(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas: c, ctx };
}

/**
 * Draws a 1px dark outline around all opaque pixels in srcCanvas onto dstCtx at (ox, oy).
 */
export function stampWithOutline(srcCanvas, dstCtx, ox, oy, outlineColor = '#090a14') {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  const sctx = srcCanvas.getContext('2d');
  const img = sctx.getImageData(0, 0, w, h);
  const d = img.data;

  dstCtx.fillStyle = outlineColor;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = d[(y * w + x) * 4 + 3];
      if (a > 20) continue;
      // Check 4-connected neighbors
      const hasNeighbor =
        (x > 0 && d[(y * w + (x - 1)) * 4 + 3] > 80) ||
        (x < w - 1 && d[(y * w + (x + 1)) * 4 + 3] > 80) ||
        (y > 0 && d[((y - 1) * w + x) * 4 + 3] > 80) ||
        (y < h - 1 && d[((y + 1) * w + x) * 4 + 3] > 80);
      if (hasNeighbor) {
        dstCtx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }
  dstCtx.drawImage(srcCanvas, ox, oy);
}

export function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function pxLine(ctx, x0, y0, x1, y1, thickness, color) {
  x0 = Math.round(x0); y0 = Math.round(y0);
  x1 = Math.round(x1); y1 = Math.round(y1);
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  ctx.fillStyle = color;
  const half = Math.floor(thickness / 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = Math.round(x0 + (x1 - x0) * t) - half;
    const y = Math.round(y0 + (y1 - y0) * t) - half;
    ctx.fillRect(x, y, thickness, thickness);
  }
}

export function pxEllipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
  const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      if (nx * nx + ny * ny <= 1) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

// Deterministic hash for pixel textures
export function hash2d(x, y, seed = 1337) {
  let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967296;
}
