import { readFile } from 'node:fs/promises'

import sharp from 'sharp'

// Renders the vector brand marks into the bitmap assets expected by
// @capacitor/assets. Re-run after editing anything in assets/brand:
//   node scripts/render-brand-assets.mjs
const JOBS = [
  { source: 'assets/brand/icon.svg', target: 'assets/icon-only.png', size: 1024 },
  { source: 'assets/brand/splash.svg', target: 'assets/splash.png', size: 2732 },
]

for (const job of JOBS) {
  const svg = await readFile(job.source)
  await sharp(svg, { density: 300 })
    .resize(job.size, job.size)
    .png()
    .toFile(job.target)
  console.log(`rendered ${job.target} (${job.size}x${job.size})`)
}
