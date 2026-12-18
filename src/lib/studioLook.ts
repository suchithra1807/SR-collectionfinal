import type { CollectionKey, Customization } from '@/lib/types';
import { getMaterial, type MaterialSchema } from '@/config/materialConfig';
import { getDesign } from '@/config/designConfig';
import { DEFAULT_FABRIC, type FabricSpec } from '@/lib/fabric';
import { DEFAULT_LOOK, type GarmentType, type Look } from '@/components/garment/GarmentSvg';

/** The subset of a customization that drives the preview. */
export interface SelectionLike {
  materialId: string | null;
  neckDesignId: string | null;
  sleeveDesignId: string | null;
  backDesignId: string | null;
  bottomDesignId: string | null;
  handLengthId: string | null;
  otherDetailIds: string[];
  size: string | null;
}

export function garmentTypeFor(collection: CollectionKey | null | undefined): GarmentType {
  switch (collection) {
    case 'SR AVELLE':
      return 'coord';
    case 'SR ZIVELLE':
      return 'kurti';
    default:
      return 'frock';
  }
}

export function fabricFromMaterial(m: MaterialSchema | undefined): FabricSpec {
  if (!m) return DEFAULT_FABRIC;
  return { id: m.id, kind: m.kind, base: m.color, accent: m.accent };
}

export function resolveLook(sel: SelectionLike): Look {
  const shape = (id: string | null, fallback: string) => getDesign(id)?.shape ?? fallback;
  return {
    neck: shape(sel.neckDesignId, DEFAULT_LOOK.neck),
    sleeve: shape(sel.sleeveDesignId, DEFAULT_LOOK.sleeve),
    hand: shape(sel.handLengthId, DEFAULT_LOOK.hand),
    back: shape(sel.backDesignId, DEFAULT_LOOK.back),
    bottom: shape(sel.bottomDesignId, DEFAULT_LOOK.bottom),
    details: sel.otherDetailIds
      .map((id) => getDesign(id)?.shape)
      .filter((s): s is string => Boolean(s)),
  };
}

export function selectionFromRow(row: Customization): SelectionLike {
  return {
    materialId: row.material_id,
    neckDesignId: row.neck_design_id,
    sleeveDesignId: row.sleeve_design_id,
    backDesignId: row.back_design_id,
    bottomDesignId: row.bottom_design_id,
    handLengthId: row.hand_length_id,
    otherDetailIds: row.other_detail_ids ?? [],
    size: row.size,
  };
}

/** Human-readable lines for a saved/ordered customization. */
export function describeSelection(sel: SelectionLike): { label: string; value: string }[] {
  const out: { label: string; value: string }[] = [];
  const m = getMaterial(sel.materialId);
  if (m) out.push({ label: 'Material', value: m.name });
  const add = (label: string, id: string | null) => {
    const d = getDesign(id);
    if (d) out.push({ label, value: d.name });
  };
  add('Neck', sel.neckDesignId);
  add('Sleeves', sel.sleeveDesignId);
  add('Hand length', sel.handLengthId);
  add('Back', sel.backDesignId);
  add('Bottom', sel.bottomDesignId);
  const details = sel.otherDetailIds.map((id) => getDesign(id)?.name).filter(Boolean);
  if (details.length) out.push({ label: 'Details', value: details.join(', ') });
  if (sel.size) out.push({ label: 'Size', value: sel.size });
  return out;
}

export function summaryText(sel: SelectionLike): string {
  return describeSelection(sel)
    .map((l) => `${l.label}: ${l.value}`)
    .join(' · ');
}
