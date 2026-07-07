import { drawScene } from '../canvas/renderer.js';
import { palette } from '../canvas/palette.js';

// Re-render the current viewport offscreen at 2× DPR and download it.
// Stars only, no entry text — the sky is shareable, the words stay private.
export function exportPNG(field, viewport, w, h, todayLocalDay) {
  const scale = (window.devicePixelRatio || 1) * 2;
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  drawScene(ctx, {
    field,
    viewport,
    w,
    h,
    time: performance.now() / 1000,
    todayLocalDay,
    pulse: null,
  });

  ctx.globalAlpha = 0.5;
  ctx.fillStyle = palette.star;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('nocturne', w - 12, h - 12);
  ctx.globalAlpha = 1;

  canvas.toBlob((blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nocturne-sky.png';
    a.click();
    URL.revokeObjectURL(url);
  }, 'image/png');
}
