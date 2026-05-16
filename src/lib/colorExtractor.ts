// ============================================================
// Logo Color Extractor
// Canvas-based dominant color extraction from a data URL.
// Returns the two most visually distinct, darkened colors
// suitable for professional print use.
// ============================================================

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
}

function darken(hex: string, factor = 0.72): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return rgbToHex(Math.round(r * factor), Math.round(g * factor), Math.round(b * factor));
}

function colorDist(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number) {
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

/** Returns [primaryColor, secondaryColor] as darkened hex strings. */
export function extractDominantColors(dataUrl: string): Promise<[string, string]> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 120;
      canvas.height = 120;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, 120, 120);
      const { data } = ctx.getImageData(0, 0, 120, 120);

      const freq = new Map<string, { r: number; g: number; b: number; n: number }>();

      for (let i = 0; i < data.length; i += 4) {
        const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
        if (a < 120) continue;                      // transparent
        if (r > 235 && g > 235 && b > 235) continue; // near-white
        if (r < 20  && g < 20  && b < 20)  continue; // near-black

        // Quantize into 24-step buckets
        const qr = Math.round(r / 24) * 24;
        const qg = Math.round(g / 24) * 24;
        const qb = Math.round(b / 24) * 24;
        const key = `${qr}|${qg}|${qb}`;
        const entry = freq.get(key);
        if (entry) entry.n++;
        else freq.set(key, { r: qr, g: qg, b: qb, n: 1 });
      }

      const sorted = [...freq.values()].sort((a, b) => b.n - a.n);

      const picked: Array<{ r: number; g: number; b: number }> = [];
      for (const c of sorted) {
        const distinct = picked.every((p) => colorDist(c.r, c.g, c.b, p.r, p.g, p.b) > 85);
        if (picked.length === 0 || distinct) picked.push(c);
        if (picked.length === 2) break;
      }

      // Fill defaults if logo is monochrome
      if (picked.length < 1) picked.push({ r: 26,  g: 58,  b: 110 });
      if (picked.length < 2) picked.push({ r: 199, g: 65,  b: 10  });

      const [c1, c2] = picked;
      resolve([
        darken(rgbToHex(c1.r, c1.g, c1.b)),
        darken(rgbToHex(c2.r, c2.g, c2.b)),
      ]);
    };
    img.onerror = () => resolve(['#1a3a6e', '#c7410a']);
    img.src = dataUrl;
  });
}
