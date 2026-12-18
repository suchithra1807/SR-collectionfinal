/**
 * Procedural fabric patterns.
 *
 * Every material in the studio is described by a pattern kind + two colours. The same tile
 * is used for the 2D garment (as an SVG <pattern>), for swatches, and — rasterised — as the
 * 3D texture. Real fabric photographs can still be supplied through materialConfig
 * (`imagePath`, `texture2d`, `texture3d`); these tiles are the built-in library.
 */

export type PatternKind =
  | 'solid'
  | 'floral'
  | 'stripes'
  | 'gingham'
  | 'dots'
  | 'bandhani'
  | 'brocade'
  | 'ikat'
  | 'paisley';

export interface FabricSpec {
  id: string;
  kind: PatternKind;
  base: string;
  accent: string;
}

export const DEFAULT_FABRIC: FabricSpec = {
  id: 'default',
  kind: 'solid',
  base: '#d8cfc0',
  accent: '#b9ad98',
};

export function shade(hex: string, amount: number): string {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, '$1$1') : h, 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const v = amount < 0 ? c * (1 + amount) : c + (255 - c) * amount;
    return Math.max(0, Math.min(255, Math.round(v)));
  });
  return '#' + ch.map((c) => c.toString(16).padStart(2, '0')).join('');
}

/** Returns the tile size and the inner SVG markup (background included). */
export function patternTile(
  kind: PatternKind,
  base: string,
  accent: string
): { size: number; svg: string } {
  const bg = (s: number) => `<rect width="${s}" height="${s}" fill="${base}"/>`;
  switch (kind) {
    case 'floral': {
      const flower = (cx: number, cy: number, r: number) =>
        [0, 72, 144, 216, 288]
          .map((a) => {
            const x = cx + Math.cos((a * Math.PI) / 180) * r * 1.25;
            const y = cy + Math.sin((a * Math.PI) / 180) * r * 1.25;
            return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${accent}" opacity=".9"/>`;
          })
          .join('') + `<circle cx="${cx}" cy="${cy}" r="${r * 0.6}" fill="#fff6e0"/>`;
      const leaf = (x: number, y: number, rot: number) =>
        `<ellipse cx="${x}" cy="${y}" rx="5" ry="2" transform="rotate(${rot} ${x} ${y})" fill="${shade(accent, -0.25)}" opacity=".7"/>`;
      return {
        size: 44,
        svg:
          bg(44) +
          flower(11, 11, 3.2) +
          flower(33, 33, 2.6) +
          leaf(24, 20, 35) +
          leaf(4, 30, -40) +
          leaf(40, 6, -30),
      };
    }
    case 'stripes':
      return {
        size: 14,
        svg:
          bg(14) +
          `<rect x="0" width="3.2" height="14" fill="${accent}"/>` +
          `<rect x="7" width="1" height="14" fill="${accent}" opacity=".5"/>`,
      };
    case 'gingham':
      return {
        size: 16,
        svg:
          bg(16) +
          `<rect width="8" height="16" fill="${accent}" opacity=".38"/>` +
          `<rect width="16" height="8" fill="${accent}" opacity=".38"/>`,
      };
    case 'dots':
      return {
        size: 18,
        svg:
          bg(18) +
          `<circle cx="4.5" cy="4.5" r="2.6" fill="${accent}"/>` +
          `<circle cx="13.5" cy="13.5" r="2.6" fill="${accent}"/>`,
      };
    case 'bandhani': {
      const cluster = (cx: number, cy: number) =>
        [
          [0, 0],
          [-3.2, 0],
          [3.2, 0],
          [0, -3.2],
          [0, 3.2],
        ]
          .map(([dx, dy]) => `<circle cx="${cx + dx}" cy="${cy + dy}" r="1.15" fill="${accent}"/>`)
          .join('');
      return {
        size: 30,
        svg: bg(30) + cluster(15, 15) + cluster(0, 0) + cluster(30, 0) + cluster(0, 30) + cluster(30, 30),
      };
    }
    case 'brocade':
      return {
        size: 26,
        svg:
          bg(26) +
          `<path d="M13 2 L24 13 L13 24 L2 13 Z" fill="none" stroke="${accent}" stroke-width="1.3"/>` +
          `<path d="M13 8 L18 13 L13 18 L8 13 Z" fill="${accent}" opacity=".85"/>` +
          `<circle cx="0" cy="0" r="2" fill="${accent}"/><circle cx="26" cy="0" r="2" fill="${accent}"/>` +
          `<circle cx="0" cy="26" r="2" fill="${accent}"/><circle cx="26" cy="26" r="2" fill="${accent}"/>`,
      };
    case 'ikat':
      return {
        size: 32,
        svg:
          bg(32) +
          `<path d="M0 8 L8 0 L16 8 L24 0 L32 8" fill="none" stroke="${accent}" stroke-width="3" stroke-linejoin="miter" opacity=".95"/>` +
          `<path d="M0 24 L8 16 L16 24 L24 16 L32 24" fill="none" stroke="${accent}" stroke-width="3" opacity=".55"/>` +
          `<path d="M0 8 L8 0 L16 8 L24 0 L32 8" fill="none" stroke="${base}" stroke-width=".8" opacity=".6" transform="translate(0 3)"/>`,
      };
    case 'paisley':
      return {
        size: 40,
        svg:
          bg(40) +
          `<path d="M12 6 C23 6 25 20 16 27 C9 32 3 24 8 17 C11 13 16 14 14 19" fill="${accent}" opacity=".88"/>` +
          `<circle cx="14" cy="16" r="1.8" fill="${base}"/>` +
          `<path d="M30 28 C36 28 37 36 32 39 C28 41 25 37 28 33" fill="${accent}" opacity=".6" transform="translate(0 -2)"/>`,
      };
    case 'solid':
    default:
      return {
        size: 8,
        svg:
          bg(8) +
          `<path d="M0 2H8M0 6H8" stroke="${shade(base, -0.4)}" stroke-width=".5" opacity=".12"/>` +
          `<path d="M2 0V8M6 0V8" stroke="${shade(base, 0.5)}" stroke-width=".5" opacity=".12"/>`,
      };
  }
}

/** A square SVG data-URL of the tile, used for swatches and 3D texture loading. */
export function patternDataUrl(spec: Pick<FabricSpec, 'kind' | 'base' | 'accent'>, px = 256): string {
  const { size, svg } = patternTile(spec.kind, spec.base, spec.accent);
  const doc = `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${size} ${size}">${svg}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(doc)}`;
}
