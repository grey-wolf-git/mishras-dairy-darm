// Animal photos.
//
// A photo is stored on the animal record itself as a small JPEG data URL
// rather than in Firebase Storage: the app works fully offline in demo mode
// (localStorage only), and a 256px thumbnail is ~15-25 KB - comfortably inside
// both a Firestore document (1 MB) and localStorage's quota. The picture is
// downscaled on the phone before it is kept, so a 4 MB camera shot never
// reaches storage.

// The crop dialog exports a square 384px JPEG; MAX_PX keeps that square
// intact (a 512px source downscales to 256, anything smaller stays as is).
const MAX_PX = 384
const QUALITY = 0.78

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not read the image'))
    img.src = src
  })
}

/**
 * A cropped square data URL is already the final shape; this only enforces
 * the size ceiling (e.g. if a camera produced an oversized canvas).
 */
export async function photoFromCropped(dataUrl) {
  const img = await loadImage(dataUrl)
  const scale = Math.min(1, MAX_PX / Math.max(img.width, img.height))
  if (scale === 1) return dataUrl
  const w = Math.max(1, Math.round(img.width * scale))
  const h = Math.max(1, Math.round(img.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d').drawImage(img, 0, 0, w, h)
  return canvas.toDataURL('image/jpeg', QUALITY)
}
