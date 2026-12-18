import GarmentSvg, { DEFAULT_LOOK, type GarmentType, type Look } from '@/components/garment/GarmentSvg';
import type { DesignSchema } from '@/config/designConfig';
import type { FabricSpec } from '@/lib/fabric';

const THUMB_FABRIC: FabricSpec = { id: 'thumb', kind: 'solid', base: '#c98a93', accent: '#9c3b42' };

/** Vector thumbnail of a single design, drawn by the garment renderer and cropped to the relevant part. */
export default function DesignThumb({ design, className }: { design: DesignSchema; className?: string }) {
  const shape = design.shape;
  if (!shape) return null;

  let look: Look = { ...DEFAULT_LOOK };
  let type: GarmentType = 'frock';
  let view: 'front' | 'back' = 'front';
  let viewBox = '40 70 220 150';

  switch (design.category) {
    case 'neck':
      look = { ...look, neck: shape, hand: 'sleeveless' };
      viewBox = '98 66 104 104';
      break;
    case 'sleeves':
      look = { ...look, sleeve: shape, hand: 'three-quarter' };
      viewBox = '40 80 220 240';
      break;
    case 'hand-length':
      look = { ...look, hand: shape };
      viewBox = '40 80 220 240';
      break;
    case 'back':
      look = { ...look, back: shape, hand: 'sleeveless' };
      view = 'back';
      viewBox = '98 66 104 104';
      break;
    case 'bottom':
      if (design.compatibleWith.length === 1 && design.compatibleWith[0] === 'SR ZIVELLE') {
        type = 'kurti';
        viewBox = '50 230 200 150';
      } else {
        viewBox = '30 200 240 260';
      }
      look = { ...look, bottom: shape, hand: 'sleeveless' };
      break;
    case 'other':
      look = { ...look, details: [shape], hand: 'sleeveless' };
      if (shape === 'lace' || shape === 'zari' || shape === 'piping') {
        viewBox = '30 330 240 130';
      } else {
        viewBox = '98 70 104 150';
      }
      break;
  }

  return (
    <GarmentSvg
      type={type}
      look={look}
      fabric={THUMB_FABRIC}
      view={view}
      viewBox={viewBox}
      className={className}
      title={design.name}
    />
  );
}
