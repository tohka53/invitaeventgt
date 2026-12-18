import qrcode from 'qrcode-generator';

export interface QrOptions {
  color?: string;
  monogram?: string;
  margin?: number;
  caption?: { title: string; date?: string };
}

const MUTED = '#5E6450';

const DEFAULT_COLOR = '#2F3820';

export function qrModules(text: string): boolean[][] {
  const q = qrcode(0, 'H');
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  const rows: boolean[][] = [];
  for (let r = 0; r < n; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < n; c++) row.push(q.isDark(r, c));
    rows.push(row);
  }
  return rows;
}

export function pathData(m: boolean[][]): string {
  const parts: string[] = [];
  m.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (row[x]) {
        const start = x;
        while (x < row.length && row[x]) x++;
        const w = x - start;
        parts.push(`M${start} ${y}h${w}v1h-${w}z`);
      } else {
        x++;
      }
    }
  });
  return parts.join('');
}

function escapeXml(s: string): string {
  return s.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[ch] as string));
}

export function qrSvg(text: string, opts: QrOptions = {}): string {
  const m = qrModules(text);
  const n = m.length;
  const margin = opts.margin ?? 2;
  const size = n + margin * 2;
  const color = opts.color ?? DEFAULT_COLOR;
  const c = size / 2;
  const r = n * 0.13;
  const badge = opts.monogram
    ? `<circle cx="${c}" cy="${c}" r="${r.toFixed(2)}" fill="#FFFFFF" stroke="${color}" stroke-width="${(n * 0.014).toFixed(3)}"/>` +
      `<text x="${c}" y="${(c + r * 0.08).toFixed(2)}" text-anchor="middle" dominant-baseline="central" font-family="'Great Vibes', cursive" font-size="${(r * 1.02).toFixed(2)}" fill="${color}">${escapeXml(opts.monogram)}</text>`
    : '';
  const capH = opts.caption ? size * (opts.caption.date ? 0.3 : 0.2) : 0;
  const caption = opts.caption
    ? `<text x="${c}" y="${(size + capH * (opts.caption.date ? 0.36 : 0.5)).toFixed(2)}" text-anchor="middle" dominant-baseline="central" font-family="'Great Vibes', cursive" font-size="${(size * 0.095).toFixed(2)}" fill="${color}">${escapeXml(opts.caption.title)}</text>` +
      (opts.caption.date
        ? `<text x="${c}" y="${(size + capH * 0.78).toFixed(2)}" text-anchor="middle" dominant-baseline="central" font-family="Montserrat, sans-serif" font-weight="500" font-size="${(size * 0.034).toFixed(2)}" letter-spacing="${(size * 0.012).toFixed(2)}" fill="${MUTED}">${escapeXml(opts.caption.date)}</text>`
        : '')
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${(size + capH).toFixed(2)}" role="img" aria-label="Código QR">` +
    `<rect width="${size}" height="${(size + capH).toFixed(2)}" fill="#FFFFFF"/>` +
    `<path transform="translate(${margin} ${margin})" shape-rendering="crispEdges" fill="${color}" d="${pathData(m)}"/>` +
    badge + caption +
    `</svg>`;
}

export async function qrPng(text: string, opts: QrOptions & { size?: number } = {}): Promise<Blob> {
  const m = qrModules(text);
  const n = m.length;
  const margin = opts.margin ?? 2;
  const total = n + margin * 2;
  const scale = Math.max(4, Math.floor((opts.size ?? 1600) / total));
  const px = scale * total;
  const color = opts.color ?? DEFAULT_COLOR;

  const capH = opts.caption ? Math.round(px * (opts.caption.date ? 0.3 : 0.2)) : 0;
  const canvas = document.createElement('canvas');
  canvas.width = px;
  canvas.height = px + capH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas_unavailable');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, px, px + capH);
  ctx.fillStyle = color;
  m.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) ctx.fillRect((x + margin) * scale, (y + margin) * scale, scale, scale);
  }));

  if (opts.monogram) {
    const center = px / 2;
    const r = n * 0.13 * scale;
    const fontPx = Math.round(r * 1.02);
    try {
      await (document as any).fonts?.load(`${fontPx}px "Great Vibes"`);
    } catch { }
    ctx.beginPath();
    ctx.arc(center, center, r, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = n * 0.014 * scale;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = `${fontPx}px "Great Vibes", cursive`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.monogram, center, center + r * 0.08);
  }

  if (opts.caption) {
    const titlePx = Math.round(px * 0.095);
    const datePx = Math.round(px * 0.034);
    try {
      await (document as any).fonts?.load(`${titlePx}px "Great Vibes"`);
      await (document as any).fonts?.load(`500 ${datePx}px "Montserrat"`);
    } catch { }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.font = `${titlePx}px "Great Vibes", cursive`;
    ctx.fillText(opts.caption.title, px / 2, px + capH * (opts.caption.date ? 0.36 : 0.5));
    if (opts.caption.date) {
      ctx.fillStyle = MUTED;
      ctx.font = `500 ${datePx}px "Montserrat", sans-serif`;
      if ('letterSpacing' in ctx) (ctx as any).letterSpacing = `${Math.round(px * 0.012)}px`;
      ctx.fillText(opts.caption.date, px / 2, px + capH * 0.78);
    }
  }

  return new Promise((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('png_failed'))), 'image/png'));
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
