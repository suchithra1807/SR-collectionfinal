/**
 * SR Collection — Design configuration.
 *
 * The studio ships with a built-in library of vector designs: each entry has a `shape` key that
 * the garment renderer draws (2D) and a thumbnail drawn from the same renderer.
 *
 * To use your own artwork instead of / in addition to these:
 *   1. Copy thumbnails/reference images into public/assets/designs/<category>/.
 *   2. Add or edit an entry below: set `thumbnail`, `referenceImage` and optionally `overlay2d`
 *      (a transparent PNG drawn over a real mannequin photo, see mannequinConfig) and
 *      `garmentComponent3d` (node name in a custom GLB).
 *   3. Use `compatibleWith` to restrict a design to certain collections.
 *
 * Galleries, the studio and saved designs all read from this file.
 */

export type DesignCategory = 'neck' | 'sleeves' | 'back' | 'bottom' | 'hand-length' | 'other';

export type CollectionKey = 'SR FIORA' | 'SR AVELLE' | 'SR ZIVELLE' | 'SR STYLE' | 'MOTHER & DAUGHTER';

export interface DesignSchema {
  /** Unique design id, e.g. "neck-boat". */
  id: string;
  name: string;
  category: DesignCategory;
  /** Key understood by the built-in vector garment renderer (null = image-only design). */
  shape: string | null;
  /** Small gallery thumbnail (image). Falls back to a rendered vector thumbnail. */
  thumbnail: string | null;
  /** Larger reference image shown in a detail view. */
  referenceImage: string | null;
  /** Transparent PNG overlaid on the 2D mannequin photo when selected. */
  overlay2d: string | null;
  /** Named garment part in the 3D model (future GLB node name). */
  garmentComponent3d: string | null;
  /** Which photo view the overlay belongs to. */
  view: 'front' | 'back' | 'both';
  /** Restrict to collections; empty = compatible with all. */
  compatibleWith: CollectionKey[];
  description: string;
}

function d(
  category: DesignCategory,
  shape: string,
  name: string,
  description: string,
  extra: Partial<DesignSchema> = {}
): DesignSchema {
  return {
    id: `${category === 'hand-length' ? 'hand' : category === 'sleeves' ? 'sleeve' : category}-${shape}`,
    name,
    category,
    shape,
    thumbnail: `/assets/design-sketches/${category === 'hand-length' ? 'hand' : category === 'sleeves' ? 'sleeve' : category}-${shape}.png`,
    referenceImage: null,
    // Transparent artwork drawn over the mannequin photo, same size as the photo.
    overlay2d: `/assets/overlays/${category === 'hand-length' ? 'hand' : category === 'sleeves' ? 'sleeve' : category}-${shape}.png`,
    garmentComponent3d: null,
    view: category === 'back' ? 'back' : 'front',
    compatibleWith: [],
    description,
    ...extra,
  };
}

export const designs: DesignSchema[] = [
  // Neck
  d('neck', 'round', 'Round neck', 'Classic, comfortable and endlessly versatile.'),
  d('neck', 'v', 'V neck', 'A deep, elongating V with a clean edge.'),
  d('neck', 'boat', 'Boat neck', 'A wide, graceful neckline that skims the collarbones.'),
  d('neck', 'square', 'Square neck', 'Structured square cut with a modern feel.'),
  d('neck', 'sweetheart', 'Sweetheart neck', 'Softly curved, romantic and feminine.'),
  d('neck', 'mandarin', 'Mandarin collar', 'A neat stand collar with a front placket.'),

  // Sleeve style
  d('sleeves', 'plain', 'Plain sleeve', 'A clean, gently tapered sleeve.'),
  d('sleeves', 'puff', 'Puff sleeve', 'Gathered volume at the shoulder, fitted at the cuff.'),
  d('sleeves', 'bell', 'Bell sleeve', 'Fitted at the shoulder, flaring wide towards the hem.'),
  d('sleeves', 'flutter', 'Flutter sleeve', 'Light, floaty and frilled at the edge.'),
  d('sleeves', 'bishop', 'Bishop sleeve', 'Full sleeve gathered into a snug cuff.'),

  // Hand length
  d('hand-length', 'sleeveless', 'Sleeveless', 'Bare arms — cool and effortless.'),
  d('hand-length', 'cap', 'Cap sleeve', 'A tiny cap that just covers the shoulder.'),
  d('hand-length', 'short', 'Short sleeve', 'Ends mid-upper-arm.'),
  d('hand-length', 'elbow', 'Elbow length', 'Sits right at the elbow.'),
  d('hand-length', 'three-quarter', 'Three-quarter', 'Falls between elbow and wrist.'),
  d('hand-length', 'full', 'Full sleeve', 'Runs the full length of the arm.'),

  // Back
  d('back', 'round', 'Round back', 'A modest round back neck.'),
  d('back', 'deep-u', 'Deep U back', 'A scooped, open back.'),
  d('back', 'v', 'Deep V back', 'A dramatic plunging V.'),
  d('back', 'keyhole', 'Keyhole back', 'Closed back with a small keyhole opening.'),
  d('back', 'dori', 'Tie-up (dori) back', 'Open back finished with tie-up cords.'),
  d('back', 'boat', 'Boat back', 'Wide, shallow back neckline.'),

  // Bottom
  d('bottom', 'straight', 'Straight hem', 'Straight, easy silhouette.'),
  d('bottom', 'aline', 'A-line', 'Gently flared from the hip.'),
  d('bottom', 'flared', 'Flared', 'A generous circular flare made for twirling.'),
  d('bottom', 'tiered', 'Tiered', 'Gathered tiers add movement and volume.'),
  d('bottom', 'highlow', 'High-low hem', 'Shorter in front, longer at the back.'),
  d('bottom', 'slit', 'Side slits', 'Straight hem with side slits.', {
    compatibleWith: ['SR ZIVELLE'],
  }),

  // Stitching details
  d('other', 'piping', 'Contrast piping', 'Fine contrast piping along neck and hem.'),
  d('other', 'lace', 'Lace edging', 'Delicate lace trim along the hem.'),
  d('other', 'buttons', 'Front buttons', 'A neat row of buttons down the centre front.'),
  d('other', 'pintucks', 'Pintucks', 'Fine vertical pintucks across the bodice.'),
  d('other', 'zari', 'Zari border', 'Gold zari border at the hem.'),
  d('other', 'embroidery', 'Neckline embroidery', 'Hand-embroidered floral motifs at the neckline.'),
  d('other', 'tassels', 'Tassels', 'Playful tassels at the neckline.'),
];

export const designCategories: { key: DesignCategory; label: string; blurb: string }[] = [
  { key: 'neck', label: 'Neck designs', blurb: 'Neckline shapes and embellishments' },
  { key: 'sleeves', label: 'Sleeve designs', blurb: 'Sleeve styles and finishes' },
  { key: 'hand-length', label: 'Hand lengths', blurb: 'Sleeve length options' },
  { key: 'back', label: 'Back designs', blurb: 'Back neck, closures and drapes' },
  { key: 'bottom', label: 'Bottom designs', blurb: 'Hem, border and bottom wear styling' },
  { key: 'other', label: 'Stitching details', blurb: 'Additional stitching and finishing' },
];

export function getDesign(id: string | null | undefined): DesignSchema | undefined {
  if (!id) return undefined;
  return designs.find((x) => x.id === id);
}

export function designsByCategory(category: DesignCategory): DesignSchema[] {
  return designs.filter((x) => x.category === category);
}

export function isDesignCompatible(design: DesignSchema, collection: CollectionKey): boolean {
  return design.compatibleWith.length === 0 || design.compatibleWith.includes(collection);
}
