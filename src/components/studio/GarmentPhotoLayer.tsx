import { useEffect, useRef } from 'react';

interface GarmentPhotoLayerProps {
  /** Garment shading PNG (alpha = garment area, colour = soft fabric folds). */
  shadingSrc: string;
  /** Fabric pattern or texture image to lay on the garment. */
  fabricSrc: string;
  /** Used when the fabric image cannot be loaded. */
  fallbackColor: string;
  label: string;
}

/** Scale of the generated fabric pattern relative to its tile, so it reads at garment size. */
const PATTERN_SCALE = 2;

/** Width of one printed repeat, in photo pixels. */
const PHOTO_REPEAT = 320;

/**
 * Turns a fabric photo into a seamless repeating tile. The centre of the photo is used (where the
 * print is clear and the backdrop is not visible). Four mirrored copies are joined into one tile,
 * so neighbouring repeats meet without a visible seam.
 */
function seamlessTile(img: HTMLImageElement): HTMLCanvasElement | null {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (!w || !h) return null;
  const tw = PHOTO_REPEAT;
  const th = Math.round((PHOTO_REPEAT * h) / w);

  const base = document.createElement('canvas');
  base.width = tw;
  base.height = th;
  const bctx = base.getContext('2d');
  if (!bctx) return null;
  bctx.drawImage(img, w * 0.33, h * 0.33, w * 0.34, h * 0.34, 0, 0, tw, th);

  const tile = document.createElement('canvas');
  tile.width = tw * 2;
  tile.height = th * 2;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;
  const copies: [number, number, number, number][] = [
    [0, 0, 1, 1],
    [tw, 0, -1, 1],
    [0, th, 1, -1],
    [tw, th, -1, -1],
  ];
  copies.forEach(([x, y, sx, sy]) => {
    tctx.save();
    tctx.translate(x + (sx < 0 ? tw : 0), y + (sy < 0 ? th : 0));
    tctx.scale(sx, sy);
    tctx.drawImage(base, 0, 0, tw, th);
    tctx.restore();
  });
  return tile;
}

/**
 * Paints the chosen fabric onto the garment only.
 *
 * The canvas is the same pixel size as the mannequin photograph and sits on top of it with the
 * same object-fit, so the two line up exactly. Steps:
 *   1. fill the canvas with the fabric pattern,
 *   2. multiply by the garment shading (keeps folds, drops the photo's baked-in print),
 *   3. keep only the garment area using the shading PNG's alpha.
 * The mannequin, hands, face, legs and background are never drawn to, so they stay untouched.
 */
export default function GarmentPhotoLayer({
  shadingSrc,
  fabricSrc,
  fallbackColor,
  label,
}: GarmentPhotoLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    const shade = new Image();
    const fabric = new Image();
    let ready = 0;
    let photoTile: HTMLCanvasElement | null = null;
    const isPhoto = !fabricSrc.startsWith('data:');

    const paint = () => {
      if (cancelled || ready < 2) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const w = shade.naturalWidth;
      const h = shade.naturalHeight;
      if (!w || !h) return;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, w, h);

      if (isPhoto) {
        // Photo fabric: the clear print, no shading. The shading PNG only sets the garment's shape.
        const tile = photoTile ? ctx.createPattern(photoTile, 'repeat') : null;
        ctx.fillStyle = tile ?? fallbackColor;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(shade, 0, 0, w, h);
      } else {
        // Generated pattern: pattern, then soft folds from the shading.
        const pattern = fabric.naturalWidth ? ctx.createPattern(fabric, 'repeat') : null;
        if (pattern) {
          pattern.setTransform(new DOMMatrix().scale(PATTERN_SCALE));
          ctx.fillStyle = pattern;
        } else {
          ctx.fillStyle = fallbackColor;
        }
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'multiply';
        ctx.drawImage(shade, 0, 0, w, h);
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(shade, 0, 0, w, h);
      }

      ctx.globalCompositeOperation = 'source-over';
    };

    const onReady = () => {
      ready += 1;
      paint();
    };
    shade.onload = onReady;
    shade.onerror = () => {
      ready = 2;
    };
    fabric.onload = () => {
      if (isPhoto) photoTile = seamlessTile(fabric);
      onReady();
    };
    fabric.onerror = onReady;

    shade.src = shadingSrc;
    fabric.src = fabricSrc;

    return () => {
      cancelled = true;
    };
  }, [shadingSrc, fabricSrc, fallbackColor]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={label}
      className="pointer-events-none absolute inset-0 h-full w-full object-contain"
    />
  );
}
