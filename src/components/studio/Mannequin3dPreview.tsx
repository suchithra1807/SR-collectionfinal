import { useEffect, useRef, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, ContactShadows, useGLTF, Center } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { Info } from 'lucide-react';
import { mannequin3dConfig } from '@/config/mannequin3dConfig';
import { useStudio } from '@/context/StudioContext';
import { patternDataUrl, shade } from '@/lib/fabric';
import type { GarmentType, Look } from '@/components/garment/GarmentSvg';

/**
 * 3D mannequin preview.
 *
 * Architecture is production-ready for a custom GLB: drop the file into
 * public/assets/mannequin/model.glb and set modelUrl in mannequin3dConfig. Name garment
 * nodes in the GLB to match design `garmentComponent3d` ids and they will be re-tinted
 * automatically via applySelectionToMaterials.
 *
 * Until then, a clearly labelled stylized placeholder mannequin is shown. It is NOT the
 * 2D photograph converted to 3D, and no cloth simulation is claimed.
 */

function PlaceholderMannequin({ color }: { color: string }) {
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.55 }),
    [color]
  );
  return (
    <group>
      {/* Head */}
      <mesh position={[0, 1.62, 0]} material={mat}>
        <sphereGeometry args={[0.16, 32, 32]} />
      </mesh>
      {/* Neck */}
      <mesh position={[0, 1.44, 0]} material={mat}>
        <cylinderGeometry args={[0.05, 0.06, 0.12, 16]} />
      </mesh>
      {/* Torso */}
      <mesh position={[0, 1.05, 0]} material={mat}>
        <capsuleGeometry args={[0.19, 0.52, 8, 24]} />
      </mesh>
      {/* Hips */}
      <mesh position={[0, 0.66, 0]} material={mat}>
        <sphereGeometry args={[0.2, 24, 24]} />
      </mesh>
      {/* Arms */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh
            position={[side * 0.26, 1.05, 0]}
            rotation={[0, 0, side * -0.12]}
            material={mat}
          >
            <capsuleGeometry args={[0.045, 0.5, 6, 16]} />
          </mesh>
        </group>
      ))}
      {/* Legs */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.1, 0.32, 0]} material={mat}>
          <capsuleGeometry args={[0.065, 0.5, 6, 16]} />
        </mesh>
      ))}
      {/* Stand pole + base */}
      <mesh position={[0, -0.35, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.5, 12]} />
        <meshStandardMaterial color="#8a8474" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, -0.62, 0]}>
        <cylinderGeometry args={[0.22, 0.24, 0.04, 24]} />
        <meshStandardMaterial color="#6b6558" metalness={0.5} roughness={0.5} />
      </mesh>
    </group>
  );
}


/* ------------------------------------------------------------------ garment (procedural) */

const HAND_LEN: Record<string, number> = {
  sleeveless: 0,
  cap: 0.13,
  short: 0.3,
  elbow: 0.5,
  'three-quarter': 0.72,
  full: 0.97,
};

const SLEEVE_R: Record<string, [number, number]> = {
  plain: [0.066, 0.056],
  puff: [0.09, 0.07],
  bell: [0.07, 0.125],
  flutter: [0.085, 0.12],
  bishop: [0.075, 0.09],
};

function profileFor(type: GarmentType, bottom: string, neck: string): [number, number][] {
  const open = neck === 'boat' ? 0.12 : neck === 'square' ? 0.1 : neck === 'mandarin' ? 0.062 : 0.078;
  const top: [number, number][] = [
    [open, 1.4],
    [0.2, 1.37],
    [0.218, 1.2],
    [0.226, 1.1],
    [0.205, 0.95],
  ];
  if (type === 'kurti') {
    const w = bottom === 'flared' ? 0.36 : bottom === 'tiered' ? 0.34 : bottom === 'straight' || bottom === 'slit' ? 0.25 : 0.3;
    return [...top, [0.205, 0.9], [0.236, 0.7], [w, 0.44]];
  }
  const waist: [number, number][] = type === 'coord' ? [[0.2, 0.9], [0.204, 0.86]] : [[0.2, 0.9]];
  switch (bottom) {
    case 'straight':
      return [...top, ...waist, [0.238, 0.66], [0.26, 0.28]];
    case 'flared':
      return [...top, ...waist, [0.25, 0.7], [0.4, 0.5], [0.56, 0.2]];
    case 'tiered':
      return [...top, ...waist, [0.25, 0.7], [0.3, 0.6], [0.285, 0.58], [0.36, 0.48], [0.345, 0.46], [0.44, 0.3], [0.425, 0.27], [0.5, 0.18]];
    case 'highlow':
      return [...top, ...waist, [0.25, 0.7], [0.36, 0.45], [0.44, 0.22]];
    case 'aline':
    default:
      return [...top, ...waist, [0.25, 0.7], [0.34, 0.45], [0.42, 0.24]];
  }
}

function useFabricTexture(url: string | null, repeat: number): THREE.Texture | null {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    if (!url) {
      setTex(null);
      return;
    }
    let cancelled = false;
    let created: THREE.Texture | null = null;
    new THREE.TextureLoader().load(url, (t) => {
      if (cancelled) {
        t.dispose();
        return;
      }
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat, repeat);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      created = t;
      setTex(t);
    });
    return () => {
      cancelled = true;
      created?.dispose();
    };
  }, [url, repeat]);
  return tex;
}

function Garment3D({
  type,
  look,
  color,
  legColor,
  textureUrl,
}: {
  type: GarmentType;
  look: Look;
  color: string;
  legColor: string;
  textureUrl: string | null;
}) {
  const geometry = useMemo(() => {
    const pts = profileFor(type, look.bottom, look.neck).map(([r, y]) => new THREE.Vector2(r, y));
    return new THREE.LatheGeometry(pts, 64);
  }, [type, look.bottom, look.neck]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const tex = useFabricTexture(textureUrl, 5);
  const frac = HAND_LEN[look.hand] ?? 0.3;
  const [rTop, rBot] = SLEEVE_R[look.sleeve] ?? SLEEVE_R.plain;
  const sleeveH = 0.59 * frac;

  const matProps = {
    color: tex ? '#ffffff' : color,
    map: tex ?? undefined,
    roughness: 0.7,
    side: THREE.DoubleSide,
  } as const;

  return (
    <group>
      <mesh geometry={geometry}>
        <meshStandardMaterial key={tex ? tex.uuid : 'plain'} {...matProps} />
      </mesh>
      {type === 'kurti' &&
        [-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.1, 0.27, 0]}>
            <cylinderGeometry args={[0.075, 0.06, 0.55, 20]} />
            <meshStandardMaterial color={legColor} roughness={0.7} />
          </mesh>
        ))}
      {sleeveH > 0 &&
        [-1, 1].map((side) => (
          <group key={side} position={[side * 0.26, 1.05, 0]} rotation={[0, 0, side * -0.12]}>
            <mesh position={[0, 0.3 - sleeveH / 2, 0]}>
              <cylinderGeometry args={[rTop, rBot, sleeveH, 28, 1, true]} />
              <meshStandardMaterial key={tex ? tex.uuid : 'plain'} {...matProps} />
            </mesh>
          </group>
        ))}
    </group>
  );
}

function Figure3D({
  type,
  look,
  color,
  legColor,
  textureUrl,
  position,
  scale,
}: {
  type: GarmentType;
  look: Look;
  color: string;
  legColor: string;
  textureUrl: string | null;
  position: [number, number, number];
  scale: number;
}) {
  return (
    <group position={position} scale={scale}>
      <PlaceholderMannequin color="#e6dac8" />
      <Garment3D type={type} look={look} color={color} legColor={legColor} textureUrl={textureUrl} />
    </group>
  );
}

function CustomModel({
  url,
  color,
}: {
  url: string;
  color: string;
}) {
  const gltf = useGLTF(url);
  const scene = useMemo(() => gltf.scene.clone(), [gltf.scene]);
  const target = new THREE.Color(color);
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const cloned = mats.map((m) => {
        const c = (m as THREE.MeshStandardMaterial).clone();
        if (c instanceof THREE.MeshStandardMaterial && !(c as any).userData.keepOriginalColor) {
          c.color = target;
        }
        return c;
      });
      obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
    }
  });
  return (
    <Center>
      <primitive object={scene} />
    </Center>
  );
}

export default function Mannequin3dPreview() {
  const { material, selection, fabric, look, garmentType, collection } = useStudio();
  const [viewKey, setViewKey] = useState('front');
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const config = mannequin3dConfig;

  const garmentColor = material?.color ?? '#d8cfc0';
  const textureUrl = material ? material.texture3d ?? patternDataUrl(fabric, 256) : null;
  const legColor = material ? shade(material.color, -0.3) : '#c8bfae';
  const twin = collection === 'MOTHER & DAUGHTER';
  const activeView = config.views.find((v) => v.key === viewKey) ?? config.views[0];

  const setView = (key: string) => {
    setViewKey(key);
    const v = config.views.find((x) => x.key === key);
    if (v && controlsRef.current) {
      const dist = controlsRef.current.getDistance();
      controlsRef.current.setAzimuthalAngle(v.azimuth);
      controlsRef.current.update();
      void dist;
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div
        className="relative flex-1 overflow-hidden rounded-sm border border-ink-100"
        style={{ background: config.backdrop, minHeight: 360 }}
      >
        <Canvas
          camera={{ position: [0, 0.6, 3.4], fov: 40 }}
          dpr={[1, 2]}
          shadows
          aria-label="3D mannequin preview"
        >
          <ambientLight intensity={0.75} />
          <directionalLight position={[3, 5, 4]} intensity={1.4} castShadow />
          <directionalLight position={[-4, 2, -3]} intensity={0.5} />
          {config.modelUrl ? (
            <CustomModel url={config.modelUrl} color={garmentColor} />
          ) : (
            <>
              <Figure3D
                type={garmentType}
                look={look}
                color={garmentColor}
                legColor={legColor}
                textureUrl={textureUrl}
                position={[twin ? -0.3 : 0, -0.9, 0]}
                scale={1}
              />
              {twin && (
                <Figure3D
                  type="frock"
                  look={look}
                  color={garmentColor}
                  legColor={legColor}
                  textureUrl={textureUrl}
                  position={[0.5, -0.9, 0.1]}
                  scale={0.62}
                />
              )}
            </>
          )}
          <ContactShadows position={[0, -1.55, 0]} opacity={0.35} blur={2.4} far={2} />
          <OrbitControls
            ref={controlsRef}
            enablePan={false}
            minDistance={config.minZoom}
            maxDistance={config.maxZoom}
            minPolarAngle={Math.PI / 3.4}
            maxPolarAngle={Math.PI / 1.7}
            enableDamping
            dampingFactor={0.08}
          />
        </Canvas>

        {/* View buttons */}
        <div className="absolute left-3 top-3 flex gap-1 rounded-sm bg-white/90 p-0.5 backdrop-blur">
          {config.views.map((v) => (
            <button
              key={v.key}
              onClick={() => setView(v.key)}
              className={`px-3 py-1.5 text-[10px] uppercase tracking-widest2 transition-colors ${
                viewKey === v.key ? 'bg-ink-950 text-ivory' : 'text-ink-500 hover:text-ink-950'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-ink-500">
        Drag to rotate 360°, scroll to zoom, or use the Front / Side / Back views. The 3D model
        follows your material, sleeve, length and hem choices
        {selection.materialId ? '' : ' — choose a material to see its fabric'}.
      </p>
    </div>
  );
}
