// Re-encode original generated artwork; no third-party image service is used.
import { chromium } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage();
  for (const name of ['studio', 'masters']) {
    const bytes = await readFile(new URL(`../docs/artwork/${name}.png`, import.meta.url));
    const data = await page.evaluate(async source => {
      const img = new Image(); img.src = source; await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      canvas.getContext('2d').drawImage(img, 0, 0);
      return canvas.toDataURL('image/webp', 0.88);
    }, `data:image/png;base64,${bytes.toString('base64')}`);
    if (!data.startsWith('data:image/webp;')) throw new Error('WebP encoding unavailable');
    const encoded = Buffer.from(data.split(',')[1], 'base64');
    await writeFile(new URL(`../public/images/${name}.webp`, import.meta.url), encoded);
    console.log(`${name}: ${bytes.length} → ${encoded.length} bytes`);
  }
} finally { await browser.close(); }
