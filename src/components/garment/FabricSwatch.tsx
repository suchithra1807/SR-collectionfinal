import { useId } from 'react';
import { patternTile } from '@/lib/fabric';
import type { MaterialSchema } from '@/config/materialConfig';

/** Square swatch of a material: its photo if registered, otherwise the generated pattern. */
export default function FabricSwatch({
  material,
  className,
}: {
  material: Pick<MaterialSchema, 'name' | 'imagePath' | 'kind' | 'color' | 'accent'>;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  if (material.imagePath) {
    return <img src={material.imagePath} alt={material.name} className={className} />;
  }
  const tile = patternTile(material.kind, material.color, material.accent);
  const scale = Math.max(1, 56 / tile.size);
  return (
    <svg className={className} role="img" aria-label={material.name} preserveAspectRatio="xMidYMid slice" viewBox="0 0 160 120">
      <defs>
        <pattern
          id={`sw-${uid}`}
          patternUnits="userSpaceOnUse"
          width={tile.size * scale}
          height={tile.size * scale}
        >
          <g transform={`scale(${scale})`} dangerouslySetInnerHTML={{ __html: tile.svg }} />
        </pattern>
        <linearGradient id={`swg-${uid}`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".18" />
          <stop offset="1" stopColor="#000" stopOpacity=".16" />
        </linearGradient>
      </defs>
      <rect width="160" height="120" fill={`url(#sw-${uid})`} />
      <rect width="160" height="120" fill={`url(#swg-${uid})`} />
    </svg>
  );
}
