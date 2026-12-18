import { useId } from 'react';
import { patternTile, shade, type FabricSpec, DEFAULT_FABRIC } from '@/lib/fabric';

export type GarmentType = 'frock' | 'coord' | 'kurti';

export interface Look {
  neck: string;
  sleeve: string;
  hand: string;
  back: string;
  bottom: string;
  details: string[];
}

export const DEFAULT_LOOK: Look = {
  neck: 'round',
  sleeve: 'plain',
  hand: 'short',
  back: 'round',
  bottom: 'aline',
  details: [],
};

type Pt = [number, number];

const SKIN = '#e6dac8';
const SKIN_LINE = '#cdbfa8';
const GOLD = '#d4a94a';

/* ------------------------------------------------------------------ necklines */

interface NeckDef {
  a: Pt;
  d: string;
  b: Pt;
  depth: number;
}

const NECK_FRONT: Record<string, NeckDef> = {
  round: { a: [126, 93], d: 'Q150 132 174 93', b: [174, 93], depth: 112 },
  v: { a: [126, 93], d: 'L150 142 L174 93', b: [174, 93], depth: 142 },
  boat: { a: [110, 97], d: 'Q150 114 190 97', b: [190, 97], depth: 106 },
  square: { a: [124, 93], d: 'L124 124 L176 124 L176 93', b: [176, 93], depth: 124 },
  sweetheart: {
    a: [124, 93],
    d: 'L126 116 Q138 106 150 124 Q162 106 174 116 L176 93',
    b: [176, 93],
    depth: 120,
  },
  mandarin: { a: [128, 91], d: 'Q150 102 172 91', b: [172, 91], depth: 100 },
};

const NECK_BACK: Record<string, NeckDef> = {
  round: { a: [128, 93], d: 'Q150 108 172 93', b: [172, 93], depth: 104 },
  'deep-u': { a: [126, 93], d: 'C128 142 172 142 174 93', b: [174, 93], depth: 128 },
  v: { a: [126, 93], d: 'L150 152 L174 93', b: [174, 93], depth: 148 },
  keyhole: { a: [128, 93], d: 'Q150 108 172 93', b: [172, 93], depth: 104 },
  dori: { a: [126, 93], d: 'C130 150 170 150 174 93', b: [174, 93], depth: 134 },
  boat: { a: [110, 97], d: 'Q150 108 190 97', b: [190, 97], depth: 102 },
};

/* ------------------------------------------------------------------ lower garment geometry */

interface Lower {
  /** half-width at hem, hem y at the right and left ends */
  W: number;
  Hr: number;
  Hl: number;
  tiers: boolean;
}

function lowerFor(type: GarmentType, bottom: string): Lower {
  const base = type === 'kurti' ? 338 : type === 'coord' ? 432 : 408;
  switch (bottom) {
    case 'straight':
      return { W: type === 'kurti' ? 50 : 56, Hr: base, Hl: base, tiers: false };
    case 'flared':
      return { W: type === 'kurti' ? 72 : 96, Hr: base + 14, Hl: base + 14, tiers: false };
    case 'tiered':
      return { W: type === 'kurti' ? 70 : 84, Hr: base + 18, Hl: base + 18, tiers: true };
    case 'highlow':
      return { W: type === 'kurti' ? 62 : 76, Hr: base + 32, Hl: base - 38, tiers: false };
    case 'slit':
      return { W: 56, Hr: base, Hl: base, tiers: false };
    case 'aline':
    default:
      return { W: type === 'kurti' ? 60 : 72, Hr: base, Hl: base, tiers: false };
  }
}

function hemCurve(low: Lower): string {
  const { W, Hr, Hl } = low;
  const sag = 9;
  return `M${150 + W} ${Hr} Q150 ${(Hr + Hl) / 2 + sag} ${150 - W} ${Hl}`;
}

/** Skirt/kurti silhouette from waist down, drawn right side then left, ending at the left waist. */
function lowerPath(type: GarmentType, low: Lower, top: number): string {
  const { W, Hr, Hl } = low;
  const hem = `Q150 ${(Hr + Hl) / 2 + 9} ${150 - W} ${Hl}`;
  if (type === 'kurti') {
    return (
      `C190 ${top + 30} 199 262 ${150 + W - 4} ${(262 + Hr) / 2} ` +
      `L${150 + W} ${Hr} ${hem} ` +
      `L${150 - W + 4} ${(262 + Hl) / 2} C101 262 110 ${top + 30} 116 ${top}`
    );
  }
  return (
    `C192 ${top + 34} ${150 + W - 14} ${Hr - 96} ${150 + W} ${Hr} ${hem} ` +
    `C${150 - W + 14} ${Hl - 96} 108 ${top + 34} 116 ${top}`
  );
}

/* ------------------------------------------------------------------ small helpers */

function limbPath(J: Pt, W: Pt, h0: number, h1: number): string {
  const dx = W[0] - J[0];
  const dy = W[1] - J[1];
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  const p = (pt: Pt, h: number, s: number): string =>
    `${(pt[0] + nx * h * s).toFixed(1)} ${(pt[1] + ny * h * s).toFixed(1)}`;
  return `M${p(J, h0, 1)} L${p(W, h1, 1)} L${p(W, h1, -1)} L${p(J, h0, -1)} Z`;
}

const HAND_FRAC: Record<string, number> = {
  sleeveless: 0,
  cap: 0.13,
  short: 0.3,
  elbow: 0.5,
  'three-quarter': 0.72,
  full: 0.97,
};

const SLEEVE_HW: Record<string, [number, number, number]> = {
  plain: [13, 12, 10.5],
  puff: [14, 21, 12],
  bell: [13, 16, 28],
  flutter: [14, 22, 31],
  bishop: [13, 14, 19],
};

function sleevePath(side: -1 | 1, hand: string, style: string): { d: string; cuff: string } | null {
  const f = HAND_FRAC[hand] ?? 0.3;
  if (f === 0) return null;
  const J: Pt = [150 + side * 48, 110];
  const Wr: Pt = [150 + side * 70, 300];
  const dx = Wr[0] - J[0];
  const dy = Wr[1] - J[1];
  const len = Math.hypot(dx, dy);
  let nx = -dy / len;
  let ny = dx / len;
  if (nx * side < 0) {
    nx = -nx;
    ny = -ny;
  }
  const P: Pt = [J[0] + dx * f, J[1] + dy * f];
  const M: Pt = [J[0] + dx * f * 0.5, J[1] + dy * f * 0.5];
  let [h0, h1, h2] = SLEEVE_HW[style] ?? SLEEVE_HW.plain;
  if (hand === 'cap') {
    h0 = 14;
    h1 = 15;
    h2 = style === 'flutter' ? 20 : 13;
  }
  const at = (pt: Pt, h: number, s: 1 | -1): string =>
    `${(pt[0] + nx * h * s).toFixed(1)} ${(pt[1] + ny * h * s).toFixed(1)}`;
  const ctl = (s: 1 | -1): string => {
    // control point so the quadratic passes through half-width h1 at the midpoint
    const c = 2 * h1 - (h0 + h2) / 2;
    return `${(M[0] + nx * c * s).toFixed(1)} ${(M[1] + ny * c * s).toFixed(1)}`;
  };
  const wave = style === 'flutter' || style === 'bell' ? 7 : 0;
  const cuffMid: Pt = [P[0] + (dx / len) * wave, P[1] + (dy / len) * wave];
  const d =
    `M${at(J, h0, 1)} Q${ctl(1)} ${at(P, h2, 1)} ` +
    `Q${cuffMid[0].toFixed(1)} ${cuffMid[1].toFixed(1)} ${at(P, h2, -1)} ` +
    `Q${ctl(-1)} ${at(J, h0, -1)} Z`;
  const cuff = `M${at(P, h2, 1)} Q${cuffMid[0].toFixed(1)} ${cuffMid[1].toFixed(1)} ${at(P, h2, -1)}`;
  return { d, cuff };
}

/* ------------------------------------------------------------------ the figure */

interface FigureProps {
  type: GarmentType;
  look: Look;
  view: 'front' | 'back';
  fabricFill: string;
  fabric: FabricSpec;
  uid: string;
  gid: string;
  /** Show only the garment's own silhouette, no mannequin (used for thumbnails if needed). */
  bare?: boolean;
}

function Figure({ type, look, view, fabricFill, fabric, uid, gid }: FigureProps) {
  const neckDef =
    view === 'front'
      ? NECK_FRONT[look.neck] ?? NECK_FRONT.round
      : NECK_BACK[look.back] ?? NECK_BACK.round;
  const low = lowerFor(type, look.bottom);
  const SL: Pt = [103, 104];
  const SR: Pt = [197, 104];
  const trim = fabric.kind === 'solid' ? shade(fabric.base, -0.35) : fabric.accent;
  const has = (k: string) => look.details.includes(k);

  // ---- garment outlines
  let outline: string;
  let skirt: string | null = null;
  let waistBand: string | null = null;
  let hemPath = hemCurve(low);
  const topEnd = type === 'coord' ? 215 : 205;

  const neckSeg = `M${neckDef.a[0]} ${neckDef.a[1]} ${neckDef.d}`;

  if (type === 'coord') {
    outline = `${neckSeg} L${SR[0]} ${SR[1]} L193 152 L187 215 L113 215 L107 152 L${SL[0]} ${SL[1]} Z`;
    skirt = `M116 208 L184 208 ${lowerPath('frock', low, 208).replace(/^C/, 'C')} Z`;
    waistBand = 'M114 206 H186 V219 H114 Z';
  } else if (type === 'kurti') {
    outline =
      `${neckSeg} L${SR[0]} ${SR[1]} L193 152 C190 175 186 190 184 205 ` +
      `${lowerPath('kurti', low, 205)} C114 190 110 175 107 152 L${SL[0]} ${SL[1]} Z`;
  } else {
    outline =
      `${neckSeg} L${SR[0]} ${SR[1]} L193 152 L184 205 ` +
      `${lowerPath('frock', low, 205)} L107 152 L${SL[0]} ${SL[1]} Z`;
  }

  // ---- tiers
  const tierLines: string[] = [];
  if (low.tiers) {
    const top = type === 'coord' ? 215 : 205;
    const span = low.Hr - top;
    [1 / 3, 2 / 3].forEach((t, i) => {
      const y = top + span * t;
      const hw = 56 + (low.W - 56) * t + i * 2;
      tierLines.push(`M${150 - hw} ${y} Q150 ${y + 12} ${150 + hw} ${y}`);
    });
  }

  // ---- clip / outline ids
  const clipId = `clip-${uid}-${view}`;
  const allShapes = [outline, skirt].filter(Boolean) as string[];

  // ---- arms & sleeves
  const leftArm = limbPath([102, 110], [80, 300], 10.5, 7.5);
  const rightArm = limbPath([198, 110], [220, 300], 10.5, 7.5);
  const sl = sleevePath(-1, look.hand, look.sleeve);
  const sr = sleevePath(1, look.hand, look.sleeve);

  // ---- legs (kurti shows churidar/leggings colour)
  const legL = 'M104 258 L148 258 L143 380 L140 498 L123 498 L118 380 Z';
  const legR = 'M196 258 L152 258 L157 380 L160 498 L177 498 L182 380 Z';
  const legColor = type === 'kurti' ? shade(fabric.base, fabric.kind === 'solid' ? -0.12 : -0.35) : SKIN;

  const depth = neckDef.depth;
  const buttonsTo = type === 'kurti' ? 318 : type === 'coord' ? 212 : 202;
  const buttons: number[] = [];
  for (let y = depth + 6; y < buttonsTo; y += 17) buttons.push(y);

  const flower = (cx: number, cy: number, r: number, key: string) => (
    <g key={key}>
      {[0, 72, 144, 216, 288].map((a) => (
        <circle
          key={a}
          cx={cx + Math.cos((a * Math.PI) / 180) * r * 1.3}
          cy={cy + Math.sin((a * Math.PI) / 180) * r * 1.3}
          r={r}
          fill={GOLD}
          opacity={0.95}
        />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.6} fill="#fff3d6" />
    </g>
  );

  return (
    <g>
      {/* --- mannequin */}
      <g fill={SKIN} stroke={SKIN_LINE} strokeWidth="1">
        <ellipse cx="150" cy="50" rx="21" ry="26" />
        <path d="M139 68 L139 96 L161 96 L161 68 Z" />
        <path d={leftArm} />
        <path d={rightArm} />
        <ellipse cx="79" cy="306" rx="8" ry="13" />
        <ellipse cx="221" cy="306" rx="8" ry="13" />
        <path d="M102 102 Q150 90 198 102 L194 152 Q191 182 186 205 Q201 236 198 262 L102 262 Q99 236 114 205 Q109 182 106 152 Z" />
        <path d={legL} fill={legColor} />
        <path d={legR} fill={legColor} />
        <ellipse cx="129" cy="504" rx="16" ry="6" />
        <ellipse cx="171" cy="504" rx="16" ry="6" />
      </g>

      {/* --- sleeves */}
      {[sl, sr].map(
        (s, i) =>
          s && (
            <g key={i}>
              <path d={s.d} fill={fabricFill} stroke={shade(fabric.base, -0.35)} strokeWidth="0.8" />
              <path d={s.d} fill={`url(#shade-${gid})`} opacity=".55" />
              {(look.sleeve === 'bishop' || (look.sleeve === 'puff' && look.hand !== 'cap')) && (
                <path d={s.cuff} fill="none" stroke={shade(fabric.base, -0.35)} strokeWidth="2.2" />
              )}
              {has('lace') && (
                <path
                  d={s.cuff}
                  fill="none"
                  stroke="#fffaf0"
                  strokeWidth="5"
                  strokeDasharray="2.5 2"
                  opacity=".95"
                />
              )}
              {has('piping') && <path d={s.cuff} fill="none" stroke={trim} strokeWidth="2" />}
            </g>
          )
      )}

      {/* --- skirt (co-ord) */}
      {skirt && (
        <g>
          <path d={skirt} fill={fabricFill} stroke={shade(fabric.base, -0.35)} strokeWidth="0.8" />
          <path d={skirt} fill={`url(#shade-${gid})`} />
          <path d={waistBand!} fill={shade(fabric.base, -0.25)} opacity=".9" />
        </g>
      )}

      {/* --- main garment */}
      <path d={outline} fill={fabricFill} stroke={shade(fabric.base, -0.35)} strokeWidth="0.9" />
      <path d={outline} fill={`url(#shade-${gid})`} />

      <clipPath id={clipId}>
        {allShapes.map((s, i) => (
          <path key={i} d={s} />
        ))}
      </clipPath>

      {/* --- details clipped to the garment */}
      <g clipPath={`url(#${clipId})`} fill="none">
        {tierLines.map((t, i) => (
          <path key={i} d={t} stroke={shade(fabric.base, -0.45)} strokeWidth="1.6" opacity=".8" />
        ))}
        {/* waist seam */}
        {type === 'frock' && (
          <path d="M115 205 Q150 211 185 205" stroke={shade(fabric.base, -0.4)} strokeWidth="1.2" opacity=".7" />
        )}
        {/* centre line */}
        {view === 'back' && (
          <path d={`M150 ${depth} L150 ${type === 'kurti' ? 318 : 205}`} stroke={shade(fabric.base, -0.4)} strokeWidth="1" opacity=".6" />
        )}
        {look.bottom === 'slit' && type === 'kurti' && (
          <>
            <path d={`M${150 - low.W + 4} ${low.Hl - 56} L${150 - low.W} ${low.Hl}`} stroke={shade(fabric.base, -0.5)} strokeWidth="1.8" />
            <path d={`M${150 + low.W - 4} ${low.Hr - 56} L${150 + low.W} ${low.Hr}`} stroke={shade(fabric.base, -0.5)} strokeWidth="1.8" />
          </>
        )}
        {has('lace') && <path d={hemPath} stroke="#fffaf0" strokeWidth="11" strokeDasharray="3 2.2" opacity=".95" transform="translate(0 -4)" />}
        {has('zari') && (
          <>
            <path d={hemPath} stroke={GOLD} strokeWidth="3" transform="translate(0 -4)" />
            <path d={hemPath} stroke={GOLD} strokeWidth="5" strokeDasharray="1.5 4" transform="translate(0 -12)" />
            <path d={hemPath} stroke={GOLD} strokeWidth="1.4" transform="translate(0 -18)" />
          </>
        )}
        {has('piping') && <path d={hemPath} stroke={trim} strokeWidth="2.4" transform="translate(0 -2)" />}
        {has('pintucks') &&
          [-18, -12, -6, 6, 12, 18].map((dx) => (
            <path
              key={dx}
              d={`M${150 + dx} ${Math.max(depth + 2, 120)} L${150 + dx * 1.05} ${type === 'coord' ? 212 : 202}`}
              stroke={shade(fabric.base, -0.45)}
              strokeWidth="0.9"
              opacity=".7"
            />
          ))}
      </g>

      {/* neckline trims & front details */}
      {has('piping') && (
        <path d={neckSeg} fill="none" stroke={trim} strokeWidth="2.4" strokeLinejoin="round" />
      )}
      {view === 'front' && look.neck === 'mandarin' && (
        <g>
          <path d="M128 91 Q150 102 172 91 L172 80 Q150 90 128 80 Z" fill={shade(fabric.base, -0.12)} stroke={shade(fabric.base, -0.4)} strokeWidth="0.9" />
          <path d="M150 99 L150 124" stroke={shade(fabric.base, -0.4)} strokeWidth="1" />
          <circle cx="150" cy="108" r="1.7" fill={GOLD} />
        </g>
      )}
      {view === 'front' && has('buttons') && (
        <g>
          <path d={`M150 ${depth} L150 ${buttonsTo}`} stroke={shade(fabric.base, -0.4)} strokeWidth="1" opacity=".7" />
          {buttons.map((y) => (
            <circle key={y} cx="150" cy={y + 5} r="2.3" fill={GOLD} stroke={shade(GOLD, -0.35)} strokeWidth=".5" />
          ))}
        </g>
      )}
      {has('embroidery') && (
        <g>
          {flower(150, depth + 16, 2.6, 'e1')}
          {flower(132, depth + 10, 2.1, 'e2')}
          {flower(168, depth + 10, 2.1, 'e3')}
          <path d={`M138 ${depth + 22} Q150 ${depth + 30} 162 ${depth + 22}`} stroke={GOLD} strokeWidth="1.2" fill="none" />
        </g>
      )}
      {(has('tassels') || (view === 'back' && look.back === 'dori')) && (
        <g stroke={trim === GOLD ? GOLD : trim} fill={trim}>
          {[-9, 9].map((dx) => (
            <g key={dx}>
              <path d={`M${150 + dx} ${depth - 2} Q${150 + dx * 1.8} ${depth + 20} ${150 + dx * 1.5} ${depth + 38}`} fill="none" strokeWidth="1.4" />
              <rect x={150 + dx * 1.5 - 2.5} y={depth + 38} width="5" height="11" rx="1.5" strokeWidth=".5" />
              <path
                d={`M${150 + dx * 1.5 - 2.5} ${depth + 49} v7 M${150 + dx * 1.5} ${depth + 49} v8 M${150 + dx * 1.5 + 2.5} ${depth + 49} v7`}
                fill="none"
                strokeWidth="1"
              />
            </g>
          ))}
        </g>
      )}
      {view === 'back' && look.back === 'keyhole' && (
        <g>
          <path d="M150 103 m-5 0 a5 6 0 1 0 10 0 a5 6 0 1 0 -10 0 Z" fill={SKIN} stroke={shade(fabric.base, -0.4)} strokeWidth="0.8" />
          <circle cx="150" cy="96" r="1.6" fill={GOLD} />
        </g>
      )}
    </g>
  );
}

/* ------------------------------------------------------------------ public component */

export interface GarmentSvgProps {
  type: GarmentType;
  look: Look;
  fabric?: FabricSpec;
  view?: 'front' | 'back';
  /** Draw a smaller matching figure beside the main one (Mother & Daughter). */
  twin?: boolean;
  /** Override the SVG viewBox (used for cropped gallery thumbnails). */
  viewBox?: string;
  className?: string;
  /** Optional texture URL for the garment (replaces the generated pattern). */
  textureUrl?: string | null;
  title?: string;
}

export default function GarmentSvg({
  type,
  look,
  fabric = DEFAULT_FABRIC,
  view = 'front',
  twin = false,
  viewBox,
  className,
  textureUrl,
  title,
}: GarmentSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const tile = patternTile(fabric.kind, fabric.base, fabric.accent);
  const fabricFill = `url(#pat-${uid})`;
  const vb = viewBox ?? (twin ? '20 15 320 510' : '35 15 230 510');

  return (
    <svg
      viewBox={vb}
      className={className}
      role="img"
      aria-label={title ?? 'Garment preview'}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id={`pat-${uid}`} patternUnits="userSpaceOnUse" width={tile.size} height={tile.size}>
          {textureUrl ? (
            <image href={textureUrl} width={tile.size * 4} height={tile.size * 4} preserveAspectRatio="xMidYMid slice" />
          ) : (
            <g dangerouslySetInnerHTML={{ __html: tile.svg }} />
          )}
        </pattern>
        <linearGradient id={`shade-${uid}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity=".16" />
          <stop offset=".35" stopColor="#fff" stopOpacity=".12" />
          <stop offset=".7" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".2" />
        </linearGradient>
      </defs>
      <Figure type={type} look={look} view={view} fabricFill={fabricFill} fabric={fabric} uid={uid} gid={uid} />
      {twin && (
        <g transform="translate(187 193) scale(0.62)">
          <Figure type="frock" look={look} view={view} fabricFill={fabricFill} fabric={fabric} uid={`${uid}t`} gid={uid} />
        </g>
      )}
    </svg>
  );
}
