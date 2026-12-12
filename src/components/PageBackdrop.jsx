/**
 * The illustrated farm backdrop, shared by every screen except Reports.
 *
 * Fixed rather than scrolled: it is a page background, so the meadow should
 * stay framed while the screen scrolls over it instead of scrolling away and
 * leaving a blank page for the rest.
 *
 * Three layers, cheapest first:
 *   1. a flat wash in the page colour, so there is never a white flash
 *   2. the illustration, WebP with a JPEG fallback at two widths
 *   3. a soft wash over the whole image. The artwork is bright and busy in the
 *      lower half (cow, barn, grass, milk cans), and cards scroll across that
 *      area, so it is knocked back rather than distorted by a hard scrim.
 *
 * Reports is excluded by the shell, not here: it is dense tables and figures
 * and reads better on the plain page colour.
 *
 * Decorative, so hidden from assistive tech. The wash is a plain div rather
 * than an inline <svg>, whose gradient ids would collide with the chart's.
 */
export default function PageBackdrop() {
  return (
    <div className="page-backdrop" aria-hidden="true">
      <picture>
        <source
          type="image/webp"
          srcSet="/homepage-bg-sm.webp 540w, /homepage-bg.webp 1080w"
          sizes="100vw"
        />
        <img
          className="page-backdrop-img"
          src="/homepage-bg.jpg"
          srcSet="/homepage-bg-sm.jpg 540w, /homepage-bg.jpg 1080w"
          sizes="100vw"
          alt=""
          decoding="async"
        />
      </picture>
      <div className="page-backdrop-wash" />
    </div>
  )
}
