// Generate PNG icons (16/32/48/128) from public/icons/icon.png using sharp.
// Run with: node scripts/generate-icons.mjs
import { readFile, writeFile, access } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import sharp from 'sharp'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')

// Prefer the higher-fidelity PNG master if present, fall back to SVG.
async function resolveSource() {
  const png = join(root, 'public/icons/icon.png')
  const svg = join(root, 'public/icons/icon.svg')
  try {
    await access(png)
    return { path: png, kind: 'png' }
  } catch {
    return { path: svg, kind: 'svg' }
  }
}

const source = await resolveSource()
const buf = await readFile(source.path)
console.log(`source: ${source.path}`)

const sizes = [16, 32, 48, 128]
for (const size of sizes) {
  // High-quality Lanczos3 resize. Strip any embedded color profile so the
  // output is consistent across platforms.
  const png = await sharp(buf, { unlimited: true })
    .resize(size, size, { kernel: sharp.kernel.lanczos3, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toBuffer()
  await writeFile(join(root, `public/icons/icon-${size}.png`), png)
  console.log(`wrote public/icons/icon-${size}.png`)
}
