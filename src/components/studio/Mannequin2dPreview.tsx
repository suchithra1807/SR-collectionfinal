import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { mannequinConfig, type MannequinView } from '@/config/mannequinConfig';
import { useStudio } from '@/context/StudioContext';
import { getDesign, type DesignSchema } from '@/config/designConfig';
import GarmentSvg from '@/components/garment/GarmentSvg';
import GarmentPhotoLayer from '@/components/studio/GarmentPhotoLayer';
import { patternDataUrl } from '@/lib/fabric';

/**
 * 2D mannequin preview.
 *
 * - Each view (front, side, back) shows its customer-approved photograph exactly as supplied.
 *   The selected material is painted onto the garment area only, using that view's garment mask.
 * - Designs are layered on top of the photo as transparent overlays where artwork is registered
 *   (`overlay2d`). Side view shows overlays that apply to both sides.
 * - Until a view has a photograph, the built-in vector mannequin is shown instead.
 */
export default function Mannequin2dPreview() {
  const {
    material,
    fabric,
    look,
    garmentType,
    collection,
    frontOverlays,
    backOverlays,
    selection,
  } = useStudio();
  const [view, setView] = useState<MannequinView>('front');
  const [photoError, setPhotoError] = useState(false);
  const [missingOverlays, setMissingOverlays] = useState<Set<string>>(new Set());
  const photo = mannequinConfig.views[view];

  const overlaySource =
    view === 'back'
      ? backOverlays
      : view === 'side'
        ? frontOverlays.filter((d) => d.view === 'both')
        : frontOverlays;
  const overlays = overlaySource.filter((d) => d.overlay2d);

  // Every chosen design, across neck, sleeve, hand length, back, hem and details.
  const chosenDesigns = [
    selection.neckDesignId,
    selection.sleeveDesignId,
    selection.handLengthId,
    selection.backDesignId,
    selection.bottomDesignId,
    ...selection.otherDetailIds,
  ]
    .map((id) => getDesign(id))
    .filter((d): d is DesignSchema => Boolean(d));
  // The customer's own mannequin photo is always shown. Design artwork is drawn over it.
  const usePhoto = Boolean(photo.src) && !photoError;
  // Designs whose artwork file is missing are listed, so it is clear what still needs artwork.
  const missingArtwork = chosenDesigns.filter((d) => d.overlay2d && missingOverlays.has(d.id));
  const useGarmentLayer = usePhoto && Boolean(material) && Boolean(photo.garmentShading);
  const fabricSrc = material?.texture2d ?? (material ? patternDataUrl(fabric) : null);
  const svgView = view === 'back' ? 'back' : 'front';

  const switchView = (v: MannequinView) => {
    setView(v);
    setPhotoError(false);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex gap-1 rounded-sm border border-ink-200 p-0.5">
          {mannequinConfig.order.map((v) => (
            <button
              key={v}
              onClick={() => switchView(v)}
              className={`px-3 py-1.5 text-[11px] uppercase tracking-widest2 transition-colors ${
                view === v ? 'bg-ink-950 text-ivory' : 'text-ink-500 hover:text-ink-950'
              }`}
            >
              {mannequinConfig.views[v].label}
            </button>
          ))}
        </div>
        <span
          className="flex items-center gap-1 text-[11px] uppercase tracking-widest2 text-ink-400"
          title="The mannequin stays fixed — only the garment changes"
        >
          <RotateCcw size={12} /> Fixed mannequin
        </span>
      </div>

      <div
        className="relative flex-1 overflow-hidden rounded-sm border border-ink-100 bg-warm"
        style={{ minHeight: 360 }}
      >
        {usePhoto ? (
          <>
            <img
              src={photo.src as string}
              alt={photo.alt}
              onError={() => setPhotoError(true)}
              className="absolute inset-0 h-full w-full object-contain"
              draggable={false}
            />
            {useGarmentLayer && material && fabricSrc && (
              <GarmentPhotoLayer
                key={`${view}-${material.id}`}
                shadingSrc={photo.garmentShading as string}
                fabricSrc={fabricSrc}
                fallbackColor={material.color}
                label={`${material.name} garment, ${photo.label.toLowerCase()} view`}
              />
            )}
            {overlays.map((d) => (
              <img
                key={d.id}
                src={d.overlay2d as string}
                alt={d.name}
                onError={() => setMissingOverlays((set) => new Set(set).add(d.id))}
                className="absolute inset-0 h-full w-full object-contain"
                draggable={false}
              />
            ))}
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center p-2">
            <GarmentSvg
              type={garmentType}
              look={look}
              fabric={fabric}
              view={svgView}
              twin={collection === 'MOTHER & DAUGHTER'}
              textureUrl={material?.texture2d}
              className="h-full w-full"
              title={`${garmentType} preview, ${view} view`}
            />
          </div>
        )}
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-ink-500">
        {material ? (
          <>
            Showing <span className="font-medium text-ink-800">{material.name}</span> on the garment.
          </>
        ) : usePhoto ? (
          'Showing the mannequin in its original garment. Choose a material to change it.'
        ) : (
          'Choose a material to see it on the garment.'
        )}{' '}
        {missingArtwork.length > 0
          ? `Artwork for ${missingArtwork.map((d) => d.name).join(', ')} is not added yet, so it cannot be shown on the photo.`
          : !photo.src
            ? `The ${photo.label.toLowerCase()} view uses the built-in illustration until its photograph is added.`
            : 'Your selections update the preview instantly.'}
      </p>
    </div>
  );
}
