import qrcode from 'qrcode-generator';

export interface QrOptions {
  color?: string;
  monogram?: string;
  margin?: number;
}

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
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="Código QR">` +
    `<rect width="${size}" height="${size}" fill="#FFFFFF"/>` +
    `<path transform="translate(${margin} ${margin})" shape-rendering="crispEdges" fill="${color}" d="${pathData(m)}"/>` +
    badge +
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

  const canvas = document.createElement('canvas');
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas_unavailable');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, px, px);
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
