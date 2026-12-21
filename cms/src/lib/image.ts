/* Uploaded photos are resized in the browser (longest side 2400 px, JPEG 86%) so the repository and the site stay light.
   PNG/SVG/GIF/WebP that are already small go in unchanged. */
import { bytesToB64 } from './repo'
export async function prepareImage(file: File): Promise<{ base64: string; ext: string; url: string; w: number; h: number }> {
  const raw = new Uint8Array(await file.arrayBuffer())
  const keep = /svg|gif/.test(file.type) || (file.size < 400_000 && /png|webp|jpeg/.test(file.type))
  const bmp = await createImageBitmap(file).catch(() => null)
  if (keep || !bmp) {
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace('jpeg', 'jpg')
    return { base64: bytesToB64(raw), ext, url: URL.createObjectURL(file), w: bmp?.width || 0, h: bmp?.height || 0 }
  }
  const s = Math.min(1, 2400 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s)
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height)
  const blob: Blob = await new Promise(r => c.toBlob(b => r(b!), 'image/jpeg', 0.86))
  const bytes = new Uint8Array(await blob.arrayBuffer())
  return { base64: bytesToB64(bytes), ext: 'jpg', url: URL.createObjectURL(blob), w: c.width, h: c.height }
}
export async function sampleColor(url: string) {
  // average edge colour, for the tile background behind contained thumbnails
  const im = new Image(); im.crossOrigin = 'anonymous'; im.src = url
  await im.decode().catch(() => null)
  try { const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d')!; g.drawImage(im, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 1).data; let r = 0, gg = 0, b = 0; for (let i = 0; i < 32; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2] } const h = (v: number) => Math.round(v / 8).toString(16).padStart(2, '0'); return `#${h(r)}${h(gg)}${h(b)}` } catch { return '#cfcfcf' }
}
