/**
 * SR Collection — Material configuration.
 *
 * The studio ships with a built-in library of procedurally drawn fabrics (pattern + colours),
 * so every material renders on the 2D garment, in swatches and in the 3D preview out of the box.
 *
 * To use real fabric photographs instead of / in addition to these:
 *   1. Copy the images into public/assets/materials/.
 *   2. Add an entry below (or set `imagePath`, `texture2d`, `texture3d` on an existing one).
 *      When `imagePath` is set the gallery shows the photo; when `texture2d` / `texture3d`
 *      are set they are used as the garment textures instead of the generated pattern.
 */

import type { PatternKind } from '@/lib/fabric';

export type MaterialAvailability = 'in-stock' | 'made-to-order' | 'low-stock' | 'unavailable';

export interface MaterialSchema {
  /** Unique material id, e.g. "mat-rose-floral". */
  id: string;
  name: string;
  /** Photo path, e.g. "/assets/materials/rose-cotton-silk.jpg". Optional. */
  imagePath: string | null;
  /** Base colour of the generated fabric. */
  color: string;
  /** Print / weave colour of the generated fabric. */
  accent: string;
  /** Generated pattern used when no texture image is registered. */
  kind: PatternKind;
  /** Pattern name shown to customers. */
  pattern: string;
  description: string;
  /** 2D studio texture (image path) — optional. */
  texture2d: string | null;
  /** 3D texture map (image path) for the Three.js preview — optional. */
  texture3d: string | null;
  availability: MaterialAvailability;
}

export const materials: MaterialSchema[] = [
  {
    id: 'mat-rose-floral',
    name: 'Rose Cotton Silk',
    imagePath: null,
    color: '#efc3c6',
    accent: '#b0485a',
    kind: 'floral',
    pattern: 'Floral print',
    description: 'Soft, breathable cotton silk with a hand-blocked rose print.',
    texture2d: null,
    texture3d: null,
    availability: 'in-stock',
  },
  {
    id: 'mat-ivory-chanderi',
    name: 'Ivory Chanderi',
    imagePath: null,
    color: '#f1e8d6',
    accent: '#c9a45c',
    kind: 'solid',
    pattern: 'Solid',
    description: 'Featherlight chanderi with a natural sheen — a classic for festive wear.',
    texture2d: null,
    texture3d: null,
    availability: 'in-stock',
  },
  {
    id: 'mat-midnight-georgette',
    name: 'Midnight Georgette',
    imagePath: null,
    color: '#26304f',
    accent: '#5a6aa0',
    kind: 'solid',
    pattern: 'Solid',
    description: 'Fluid georgette in deep midnight blue with an elegant fall.',
    texture2d: null,
    texture3d: null,
    availability: 'in-stock',
  },
  {
    id: 'mat-emerald-brocade',
    name: 'Emerald Banarasi Brocade',
    imagePath: null,
    color: '#1f5e49',
    accent: '#d9b25c',
    kind: 'brocade',
    pattern: 'Zari brocade',
    description: 'Rich brocade woven with gold zari motifs, made to order.',
    texture2d: null,
    texture3d: null,
    availability: 'made-to-order',
  },
  {
    id: 'mat-mustard-bandhani',
    name: 'Mustard Bandhani',
    imagePath: null,
    color: '#d9a63a',
    accent: '#7a3b1b',
    kind: 'bandhani',
    pattern: 'Bandhani tie-dye',
    description: 'Traditional hand tie-dyed dots in warm mustard and rust.',
    texture2d: null,
    texture3d: null,
    availability: 'low-stock',
  },
  {
    id: 'mat-blush-stripe',
    name: 'Blush Linen Stripe',
    imagePath: null,
    color: '#f5e3dc',
    accent: '#d58f8f',
    kind: 'stripes',
    pattern: 'Vertical stripe',
    description: 'Breathable linen blend with a fine blush stripe.',
    texture2d: null,
    texture3d: null,
    availability: 'in-stock',
  },
  {
    id: 'mat-sage-gingham',
    name: 'Sage Gingham Cotton',
    imagePath: null,
    color: '#f4f2e8',
    accent: '#6f8570',
    kind: 'gingham',
    pattern: 'Gingham check',
    description: 'Crisp everyday cotton in a fresh sage gingham.',
    texture2d: null,
    texture3d: null,
    availability: 'in-stock',
  },
  {
    id: 'mat-wine-velvet',
    name: 'Wine Velvet',
    imagePath: null,
    color: '#6d1f2e',
    accent: '#9c3b42',
    kind: 'solid',
    pattern: 'Solid',
    description: 'Plush velvet in a deep wine shade for winter occasions.',
    texture2d: null,
    texture3d: null,
    availability: 'made-to-order',
  },
  {
    id: 'mat-indigo-ikat',
    name: 'Indigo Ikat',
    imagePath: null,
    color: '#223a6b',
    accent: '#e9e1d2',
    kind: 'ikat',
    pattern: 'Ikat zigzag',
    description: 'Hand-woven ikat in indigo and cream.',
    texture2d: null,
    texture3d: null,
    availability: 'in-stock',
  },
  {
    id: 'mat-coral-polka',
    name: 'Coral Polka Cotton',
    imagePath: null,
    color: '#f08f7a',
    accent: '#fff2e6',
    kind: 'dots',
    pattern: 'Polka dot',
    description: 'Playful polka dots on soft coral cotton.',
    texture2d: null,
    texture3d: null,
    availability: 'in-stock',
  },
  {
    id: 'mat-teal-paisley',
    name: 'Teal Paisley Rayon',
    imagePath: null,
    color: '#1d6f73',
    accent: '#f0d9a0',
    kind: 'paisley',
    pattern: 'Paisley print',
    description: 'Smooth rayon with a warm paisley print on deep teal.',
    texture2d: null,
    texture3d: null,
    availability: 'low-stock',
  },
  {
    id: 'mat-charcoal-crepe',
    name: 'Charcoal Crepe',
    imagePath: null,
    color: '#3c3c40',
    accent: '#6a6a70',
    kind: 'solid',
    pattern: 'Solid',
    description: 'Structured crepe with a matte finish that holds its shape.',
    texture2d: null,
    texture3d: null,
    availability: 'in-stock',
  },
];

/** Fabrics from the photo catalogue (database), registered at runtime so the mannequin can use them. */
const catalogueMaterials = new Map<string, MaterialSchema>();

export function registerCatalogueMaterial(m: { id: string; name: string; image_url: string | null }): void {
  catalogueMaterials.set(m.id, {
    id: m.id,
    name: m.name,
    imagePath: m.image_url,
    color: '#f3eee3',
    accent: '#8a6d3b',
    kind: 'solid',
    pattern: m.name,
    description: '',
    texture2d: m.image_url,
    texture3d: null,
    availability: 'in-stock',
  });
}

export function getMaterial(id: string | null | undefined): MaterialSchema | undefined {
  if (!id) return undefined;
  return materials.find((m) => m.id === id) ?? catalogueMaterials.get(id);
}
