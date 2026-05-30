// Resize raw design screenshots into the exact dimensions the Chrome Web Store
// developer dashboard expects. Run with: `node scripts/cws-assets.mjs`.
// Inputs live in ./cws-assets/raw-*.png, outputs are written next to them.
import { readFile, writeFile, copyFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import sharp from 'sharp'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const dir = join(root, 'cws-assets')

const BG = { r: 14, g: 14, b: 17, alpha: 1 } // matches the sidebar's --bg

/**
 * Resize-and-letterbox `inputPath` so it lands inside a `targetW × targetH`
 * canvas with the configured background. Preserves aspect ratio.
 */
async function letterbox(inputPath, outputPath, targetW, targetH) {
  await sharp(inputPath)
    .resize(targetW, targetH, {
      fit: 'contain',
      background: BG,
      kernel: sharp.kernel.lanczos3,
    })
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toFile(outputPath)
  console.log(`wrote ${outputPath}`)
}

// CWS screenshots are 1280×800.
const SCREENSHOTS = [
  { in: 'raw-sb-results-1200x820.png', out: 'screenshot-1-sidebar-1280x800.png' },
  { in: 'raw-report-1440x1000.png',   out: 'screenshot-2-report-1280x800.png' },
  { in: 'raw-compare-1440x1080.png',  out: 'screenshot-3-compare-1280x800.png' },
  { in: 'raw-welcome-1280x820.png',   out: 'screenshot-4-welcome-1280x800.png' },
  { in: 'raw-settings-1280x880.png',  out: 'screenshot-5-settings-1280x800.png' },
]

for (const s of SCREENSHOTS) {
  await letterbox(join(dir, s.in), join(dir, s.out), 1280, 800)
}

// Promo tiles: the raws are already at native CWS sizes. Just strip alpha
// (CWS requires no-alpha 24-bit PNG) and re-encode.
async function stripAlpha(inputPath, outputPath) {
  const buf = await readFile(inputPath)
  const flat = await sharp(buf).flatten({ background: BG }).removeAlpha().png({ compressionLevel: 9 }).toBuffer()
  await writeFile(outputPath, flat)
  console.log(`wrote ${outputPath}`)
}

await stripAlpha(join(dir, 'raw-promo-marquee-1400x560.png'), join(dir, 'marquee-1400x560.png'))
await stripAlpha(join(dir, 'raw-promo-small-440x280.png'),   join(dir, 'small-tile-440x280.png'))

// The store icon: copy the existing 128×128 icon from /public/icons.
await copyFile(join(root, 'public/icons/icon-128.png'), join(dir, 'store-icon-128x128.png'))
console.log(`wrote ${join(dir, 'store-icon-128x128.png')}`)
