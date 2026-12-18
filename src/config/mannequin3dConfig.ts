/**
 * SR Collection — 3D preview configuration.
 *
 * When your custom 3D mannequin GLB is ready:
 *   1. Place the file at public/assets/mannequin/model.glb (or update `modelUrl`).
 *   2. Name garment parts in the GLB so design `garmentComponent3d` ids match node names.
 *   3. The viewer below already supports rotation, views, zoom and texture mapping.
 */

export interface Mannequin3dConfig {
  /** Path to the custom GLB/GLTF mannequin. null = show labelled placeholder model. */
  modelUrl: string | null;
  /** Camera limits. */
  minZoom: number;
  maxZoom: number;
  /** Preset camera views in degrees around the model. */
  views: { key: string; label: string; azimuth: number }[];
  /** Neutral studio backdrop colour for the 3D stage. */
  backdrop: string;
}

export const mannequin3dConfig: Mannequin3dConfig = {
  modelUrl: null,
  minZoom: 1.6,
  maxZoom: 6,
  views: [
    { key: 'front', label: 'Front', azimuth: 0 },
    { key: 'side', label: 'Side', azimuth: Math.PI / 2 },
    { key: 'back', label: 'Back', azimuth: Math.PI },
  ],
  backdrop: '#efe9dc',
};
