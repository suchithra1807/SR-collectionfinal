/**
 * SR Collection — Mannequin configuration.
 *
 * The customization studio uses the customer-approved mannequin photographs (front, side, back)
 * as-is. The photos themselves are never regenerated or stretched. Only the garment area changes,
 * and only inside a garment mask:
 *
 *   - `garmentShading` is a PNG the same size as the photo. Its alpha channel marks the garment
 *     (kurta + trousers) and its colour carries the soft fabric folds. The studio multiplies the
 *     chosen fabric with this shading, so the material appears on the garment only.
 *   - Neck, sleeve, back and bottom designs are transparent PNG overlays of the same size as the
 *     photo, registered per design in designConfig.ts (`overlay2d`).
 */

export type MannequinView = 'front' | 'side' | 'back';

export interface MannequinMask {
  /** Stable id of the garment part this mask paints. */
  id: string;
  /** Path to a black-and-white mask image (white = fabric area). */
  src: string;
  /** Which mannequin view this mask applies to. */
  view: MannequinView;
}

export interface MannequinOverlay {
  /** Stable id, e.g. "neck-round". */
  id: string;
  /** Path to a transparent PNG overlay drawn on top of the photo. */
  src: string;
  /** Which mannequin view this overlay applies to. */
  view: MannequinView;
}

export interface MannequinViewConfig {
  /** Exact uploaded photograph for this view, or null if not yet supplied. */
  src: string | null;
  /** Garment shading + alpha mask matching the photograph's pixel size, or null. */
  garmentShading: string | null;
  alt: string;
  label: string;
}

export interface MannequinConfig {
  views: Record<MannequinView, MannequinViewConfig>;
  masks: MannequinMask[];
  overlays: MannequinOverlay[];
  /** Order in which the view buttons are shown. */
  order: MannequinView[];
  /** Aspect ratio guidance for the preview stage (w/h). */
  aspect: number;
}

export const mannequinConfig: MannequinConfig = {
  views: {
    front: {
      src: '/assets/mannequin/front.jpg',
      garmentShading: '/assets/mannequin/front-garment-shading.png',
      alt: 'SR Collection mannequin — front view',
      label: 'Front',
    },
    side: {
      src: '/assets/mannequin/side.jpg',
      garmentShading: '/assets/mannequin/side-garment-shading.png',
      alt: 'SR Collection mannequin — side view',
      label: 'Side',
    },
    back: {
      src: '/assets/mannequin/back.jpg',
      garmentShading: '/assets/mannequin/back-garment-shading.png',
      alt: 'SR Collection mannequin — back view',
      label: 'Back',
    },
  },
  order: ['front', 'side', 'back'],
  masks: [],
  overlays: [],
  aspect: 1199 / 1312,
};
