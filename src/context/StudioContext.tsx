import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { CollectionKey } from '@/lib/types';
import { getMaterial, type MaterialSchema } from '@/config/materialConfig';
import {
  getDesign,
  isDesignCompatible,
  type DesignSchema,
} from '@/config/designConfig';
import type { GarmentType, Look } from '@/components/garment/GarmentSvg';
import type { FabricSpec } from '@/lib/fabric';
import {
  fabricFromMaterial,
  garmentTypeFor,
  resolveLook,
  type SelectionLike,
} from '@/lib/studioLook';

export type CustomizationSelection = SelectionLike;

export const emptySelection: CustomizationSelection = {
  materialId: null,
  neckDesignId: null,
  sleeveDesignId: null,
  backDesignId: null,
  bottomDesignId: null,
  handLengthId: null,
  otherDetailIds: [],
  size: null,
};

export interface SelectionSummaryLine {
  label: string;
  value: string;
  status: 'placeholder' | 'selected';
}

interface StudioState {
  selection: CustomizationSelection;
  collection: CollectionKey;
  setCollection: (c: CollectionKey) => void;
  productId: string | null;
  setProductId: (id: string | null) => void;
  setMaterial: (id: string | null) => void;
  setDesign: (category: DesignSchema['category'], id: string | null) => void;
  toggleOtherDetail: (id: string) => void;
  setSize: (size: string | null) => void;
  loadSelection: (sel: CustomizationSelection) => void;
  reset: () => void;
  /** The resolved material, if one is chosen. */
  material: MaterialSchema | undefined;
  fabric: FabricSpec;
  look: Look;
  garmentType: GarmentType;
  /** Resolved designs grouped by overlay view (for custom mannequin photos). */
  frontOverlays: DesignSchema[];
  backOverlays: DesignSchema[];
  summary: SelectionSummaryLine[];
}

const StudioContext = createContext<StudioState | null>(null);

export function StudioProvider({
  children,
  initialCollection = 'SR FIORA',
}: {
  children: ReactNode;
  initialCollection?: CollectionKey;
}) {
  const [selection, setSelection] = useState<CustomizationSelection>(emptySelection);
  const [collection, setCollectionState] = useState<CollectionKey>(initialCollection);
  const [productId, setProductId] = useState<string | null>(null);

  const setCollection = useCallback((c: CollectionKey) => {
    setCollectionState(c);
    setProductId(null);
    // drop designs that are not available for the new collection
    setSelection((s) => {
      const keep = (id: string | null) => {
        const d = getDesign(id);
        return d && !isDesignCompatible(d, c) ? null : id;
      };
      return {
        ...s,
        neckDesignId: keep(s.neckDesignId),
        sleeveDesignId: keep(s.sleeveDesignId),
        backDesignId: keep(s.backDesignId),
        bottomDesignId: keep(s.bottomDesignId),
        handLengthId: keep(s.handLengthId),
        otherDetailIds: s.otherDetailIds.filter((id) => {
          const d = getDesign(id);
          return d ? isDesignCompatible(d, c) : false;
        }),
      };
    });
  }, []);

  const setMaterial = useCallback((id: string | null) => {
    setSelection((s) => ({ ...s, materialId: s.materialId === id ? null : id }));
  }, []);

  const setDesign = useCallback((category: DesignSchema['category'], id: string | null) => {
    setSelection((s) => {
      switch (category) {
        case 'neck':
          return { ...s, neckDesignId: id };
        case 'sleeves':
          return { ...s, sleeveDesignId: id };
        case 'back':
          return { ...s, backDesignId: id };
        case 'bottom':
          return { ...s, bottomDesignId: id };
        case 'hand-length':
          return { ...s, handLengthId: id };
        default:
          return { ...s, otherDetailIds: id ? [id] : [] };
      }
    });
  }, []);

  const toggleOtherDetail = useCallback((id: string) => {
    setSelection((s) => ({
      ...s,
      otherDetailIds: s.otherDetailIds.includes(id)
        ? s.otherDetailIds.filter((x) => x !== id)
        : [...s.otherDetailIds, id],
    }));
  }, []);

  const setSize = useCallback((size: string | null) => {
    setSelection((s) => ({ ...s, size }));
  }, []);

  const loadSelection = useCallback((sel: CustomizationSelection) => setSelection(sel), []);
  const reset = useCallback(() => setSelection(emptySelection), []);

  const material = useMemo(() => getMaterial(selection.materialId), [selection.materialId]);
  const fabric = useMemo(() => fabricFromMaterial(material), [material]);
  const look = useMemo(() => resolveLook(selection), [selection]);
  const garmentType = garmentTypeFor(collection);

  const chosenDesigns = useMemo(
    () =>
      [
        getDesign(selection.neckDesignId),
        getDesign(selection.sleeveDesignId),
        getDesign(selection.backDesignId),
        getDesign(selection.bottomDesignId),
        getDesign(selection.handLengthId),
        ...selection.otherDetailIds.map((id) => getDesign(id)),
      ].filter((d): d is DesignSchema => Boolean(d)),
    [selection]
  );

  const frontOverlays = useMemo(
    () => chosenDesigns.filter((d) => d.view === 'front' || d.view === 'both'),
    [chosenDesigns]
  );
  const backOverlays = useMemo(
    () => chosenDesigns.filter((d) => d.view === 'back' || d.view === 'both'),
    [chosenDesigns]
  );

  const summary = useMemo<SelectionSummaryLine[]>(() => {
    const lines: SelectionSummaryLine[] = [];
    lines.push({
      label: 'Material',
      value: material ? material.name : 'Not chosen',
      status: material ? 'selected' : 'placeholder',
    });
    const pairs: [string, string | null][] = [
      ['Neck', selection.neckDesignId],
      ['Sleeves', selection.sleeveDesignId],
      ['Hand length', selection.handLengthId],
      ['Back', selection.backDesignId],
      ['Bottom', selection.bottomDesignId],
    ];
    for (const [label, id] of pairs) {
      const d = getDesign(id);
      lines.push({
        label,
        value: d ? d.name : 'Standard',
        status: d ? 'selected' : 'placeholder',
      });
    }
    if (selection.otherDetailIds.length) {
      const names = selection.otherDetailIds
        .map((id) => getDesign(id)?.name)
        .filter(Boolean)
        .join(', ');
      lines.push({ label: 'Details', value: names || '—', status: 'selected' });
    }
    lines.push({
      label: 'Size',
      value: selection.size ?? 'Not chosen',
      status: selection.size ? 'selected' : 'placeholder',
    });
    return lines;
  }, [selection, material]);

  const value: StudioState = {
    selection,
    collection,
    setCollection,
    productId,
    setProductId,
    setMaterial,
    setDesign,
    toggleOtherDetail,
    setSize,
    loadSelection,
    reset,
    material,
    fabric,
    look,
    garmentType,
    frontOverlays,
    backOverlays,
    summary,
  };

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio(): StudioState {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used within StudioProvider');
  return ctx;
}

export function selectionToRow(
  selection: CustomizationSelection,
  title: string,
  productId: string | null,
  collection: CollectionKey | null = null
) {
  return {
    title,
    product_id: productId,
    collection,
    material_id: selection.materialId,
    neck_design_id: selection.neckDesignId,
    sleeve_design_id: selection.sleeveDesignId,
    back_design_id: selection.backDesignId,
    bottom_design_id: selection.bottomDesignId,
    hand_length_id: selection.handLengthId,
    other_detail_ids: selection.otherDetailIds,
    size: selection.size,
  };
}

export type { CollectionKey };
