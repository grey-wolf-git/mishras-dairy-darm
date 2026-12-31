import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, m } from 'framer-motion'
import { backdropVariants, sheetVariants } from '../lib/motion'

/**
 * Square photo cropper.
 *
 * A phone camera shot is 4:3 or 16:9 and an animal photo is shown as a
 * square band in the popup and cards. Instead of silently centre-cropping
 * (which cuts off heads), the picked image opens here with a square frame
 * the user can drag and pinch/zoom to choose exactly what square gets kept.
 *
 * The frame is drawn as a movable window over the picture; a dim mask covers
 * everything outside it. Coordinates are in CSS pixels of the stage, and the
 * result is exported at OUTPUT_PX so the stored thumbnail stays crisp on
 * retina screens while remaining a small JPEG data URL (~20-40 KB).
 */
const OUTPUT_PX = 384
const QUALITY = 0.82
const MIN_ZOOM = 1
const MAX_ZOOM = 4

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v))
}

export default function PhotoCrop({ src, onCancel, onDone }) {
  const stageRef = useRef(null)
  const [frame, setFrame] = useState(0) // square side in CSS px
  const [imgSize, setImgSize] = useState(null) // intrinsic w/h
  const [zoom, setZoom] = useState(1)
  // Centre of the picture in frame-normalised coordinates (-1..1 offset).
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const gesture = useRef(null)
  const [busy, setBusy] = useState(false)

  // Measure the stage so the square frame is as large as fits with margins.
  useEffect(() => {
    const fit = () => {
      const el = stageRef.current
      if (!el) return
      const { width, height } = el.getBoundingClientRect()
      setFrame(Math.max(120, Math.floor(Math.min(width - 24, height - 120))))
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  // Load intrinsic size.
  useEffect(() => {
    if (!src) return
    const img = new Image()
    img.onload = () => setImgSize({ w: img.naturalWidth, h: img.naturalHeight })
    img.src = src
  }, [src])

  // Base scale: the smaller dimension covers the frame at zoom 1.
  const baseScale = imgSize && frame ? frame / Math.min(imgSize.w, imgSize.h) : 1
  const scale = baseScale * zoom
  const drawW = imgSize ? imgSize.w * scale : 0
  const drawH = imgSize ? imgSize.h * scale : 0

  // Max offset so the picture always covers the whole frame.
  const maxX = Math.max(0, (drawW - frame) / 2)
  const maxY = Math.max(0, (drawH - frame) / 2)
  const offX = clamp(offset.x, -maxX, maxX)
  const offY = clamp(offset.y, -maxY, maxY)

  const applyZoom = (nextZoom, cx = 0, cy = 0) => {
    const z = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM)
    const oldScale = baseScale * zoom
    const newScale = baseScale * z
    // Keep the point under the pinch/mouse anchored.
    const ratio = newScale / (oldScale || 1)
    setOffset((o) => ({ x: (o.x - cx) * ratio + cx, y: (o.y - cy) * ratio + cy }))
    setZoom(z)
  }

  const onPointerDown = (e) => {
    if (busy) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    gesture.current = { x: e.clientX, y: e.clientY, ox: offX, oy: offY, moved: false }
  }
  const onPointerMove = (e) => {
    const g = gesture.current
    if (!g) return
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    if (Math.abs(dx) + Math.abs(dy) > 2) g.moved = true
    setOffset({ x: clamp(g.ox + dx, -maxX, maxX), y: clamp(g.oy + dy, -maxY, maxY) })
  }
  const onPointerUp = () => {
    gesture.current = null
  }

  const onWheel = (e) => {
    e.preventDefault()
    const rect = stageRef.current.getBoundingClientRect()
    const cx = e.clientX - (rect.left + rect.width / 2)
    const cy = e.clientY - (rect.top + rect.height / 2)
    applyZoom(zoom * (e.deltaY < 0 ? 1.12 : 0.89), cx, cy)
  }

  // Touch pinch zoom.
  const pinch = useRef(null)
  const onTouchStart = (e) => {
    if (e.touches.length === 2) {
      const [a, b] = e.touches
      pinch.current = {
        dist: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
        zoom,
      }
      gesture.current = null
    }
  }
  const onTouchMove = (e) => {
    if (e.touches.length === 2 && pinch.current) {
      e.preventDefault()
      const [a, b] = e.touches
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
      applyZoom(pinch.current.zoom * (dist / pinch.current.dist))
    }
  }
  const onTouchEnd = () => {
    pinch.current = null
  }

  const confirm = async () => {
    if (!imgSize || !frame) return
    setBusy(true)
    try {
      // Map the frame (centred on the stage) back into source pixels. The
      // frame's top-left in rendered-image coordinates is its centre minus
      // half the frame; using the centre here shifted the crop by half a
      // frame, which is why the saved photo looked off-centre.
      const sw = frame / scale
      let sx = (drawW / 2 - offX - frame / 2) / scale
      let sy = (drawH / 2 - offY - frame / 2) / scale
      sx = clamp(sx, 0, Math.max(0, imgSize.w - sw))
      sy = clamp(sy, 0, Math.max(0, imgSize.h - sw))
      const img = new Image()
      img.src = src
      await new Promise((res, rej) => {
        img.onload = res
        img.onerror = rej
      })
      const canvas = document.createElement('canvas')
      canvas.width = OUTPUT_PX
      canvas.height = OUTPUT_PX
      const ctx = canvas.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, sx, sy, sw, sw, 0, 0, OUTPUT_PX, OUTPUT_PX)
      const dataUrl = canvas.toDataURL('image/jpeg', QUALITY)
      onDone(dataUrl)
    } catch (err) {
      console.error('[photo] crop failed', err)
      onCancel()
    } finally {
      setBusy(false)
    }
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      <m.div
        className="crop-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label="Crop photo"
        variants={backdropVariants}
        initial="initial"
        animate="animate"
        exit="exit"
      >
        <m.div className="crop-sheet" variants={sheetVariants} initial="initial" animate="animate" exit="exit">
        <div className="crop-title">Crop photo</div>
        <div
          className="crop-stage"
          ref={stageRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          style={{ touchAction: 'none' }}
        >
          {imgSize && frame > 0 && (
            <>
              <img
                className="crop-img"
                src={src}
                alt=""
                draggable="false"
                style={{
                  width: drawW,
                  height: drawH,
                  left: '50%',
                  top: '50%',
                  transform: `translate(-50%, -50%) translate(${offX}px, ${offY}px)`,
                }}
              />
              <div
                className="crop-frame"
                style={{
                  width: frame,
                  height: frame,
                }}
              >
                <div className="crop-grid" aria-hidden="true" />
              </div>
            </>
          )}
        </div>
        <div className="crop-controls">
          <input
            type="range"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={0.01}
            value={zoom}
            aria-label="Zoom"
            onChange={(e) => applyZoom(Number(e.target.value))}
            className="crop-range"
          />
          <div className="crop-actions">
            <button type="button" className="btn" onClick={onCancel} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="btn primary" onClick={confirm} disabled={busy || !imgSize}>
              {busy ? '…' : 'Use photo'}
            </button>
          </div>
        </div>
        </m.div>
      </m.div>
    </AnimatePresence>,
    document.body,
  )
}
