import React from 'react';

interface CheckerboardBandProps {
  x: number;
  y: number;
  width: number;
  rows: number;
  cols: number;
  cellHeight: number;
  inkColor: string;
  pageFill: string;
  ruleEdge: 'top' | 'bottom';
}

export function CheckerboardBand({
  x,
  y,
  width,
  rows,
  cols,
  cellHeight,
  inkColor,
  pageFill,
  ruleEdge,
}: CheckerboardBandProps) {
  const cellWidth = width / cols;
  const totalHeight = rows * cellHeight;
  const cells: React.ReactElement[] = [];

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if ((r + c) % 2 === 0) {
        cells.push(
          <rect
            key={`${r}-${c}`}
            x={x + c * cellWidth}
            y={y + r * cellHeight}
            width={cellWidth + 0.12}
            height={cellHeight + 0.12}
            fill={inkColor}
          />
        );
      }
    }
  }

  const ruleY = ruleEdge === 'bottom' ? y + totalHeight : y;

  return (
    <g>
      <rect x={x} y={y} width={width} height={totalHeight} fill={pageFill} />
      {cells}
      <line
        x1={x}
        y1={ruleY}
        x2={x + width}
        y2={ruleY}
        stroke={inkColor}
        strokeWidth={1.15}
      />
    </g>
  );
}

interface ArtworkTransformProps {
  x: number;
  y: number;
  scale?: number;
  inkColor: string;
  accentColor: string;
  pageFill: string;
}

const STRAWBERRY_STIPPLE_DOTS: [number, number, number][] = [
  [54, 30, 0.95], [60, 32, 0.95], [66, 35, 1.0], [72, 37, 1.0], [77, 40, 0.95],
  [58, 37, 0.95], [64, 40, 1.0], [70, 42, 1.0], [75, 45, 0.95], [80, 48, 0.9],
  [53, 43, 0.85], [60, 45, 0.95], [66, 48, 1.0], [72, 50, 1.0], [77, 54, 0.95],
  [48, 49, 0.8], [55, 51, 0.95], [61, 53, 1.0], [67, 56, 1.0], [73, 59, 0.95],
  [44, 55, 0.8], [50, 57, 0.9], [56, 59, 0.95], [62, 62, 1.0], [68, 65, 0.95],
  [40, 61, 0.8], [46, 63, 0.9], [52, 65, 0.95], [58, 68, 1.0], [63, 71, 0.95],
  [34, 67, 0.8], [40, 69, 0.9], [46, 71, 0.95], [52, 74, 1.0], [57, 77, 0.95],
  [28, 73, 0.8], [34, 75, 0.9], [40, 77, 0.95], [46, 80, 0.95], [51, 82, 0.9],
  [22, 79, 0.8], [28, 81, 0.9], [34, 83, 0.95], [40, 85, 0.95], [45, 87, 0.85],
  [18, 84, 0.8], [24, 86, 0.9], [30, 88, 0.95], [35, 90, 0.9], [16, 89, 0.85],
  [22, 91, 0.9], [28, 92, 0.9],
];

const STRAWBERRY_SEEDS: [number, number, number, number][] = [
  [36, 26, 33, 33],
  [49, 28, 46, 35],
  [26, 38, 23, 46],
  [40, 41, 37, 49],
  [54, 44, 51, 52],
  [19, 53, 17, 61],
  [33, 55, 30, 63],
  [46, 59, 43, 66],
  [14, 68, 13, 75],
  [27, 70, 24, 77],
  [39, 73, 36, 80],
  [15, 81, 13, 87],
];

/** Top-left stippled line-art strawberry inspired by the reference flyer */
export function StrawberryArtwork({
  x,
  y,
  scale = 1,
  inkColor,
  pageFill,
}: ArtworkTransformProps) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Crisp white backing silhouette so it overlaps checkerboard cleanly */}
      <path
        d="M 48 16 C 32 15, 16 27, 10 46 C 4 64, 5 84, 15 93 C 25 101, 45 96, 62 84 C 78 72, 90 54, 87 38 C 85 26, 66 17, 48 16 Z"
        fill={pageFill}
        stroke={inkColor}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {/* Stippled dot shading along right/bottom crescent */}
      {STRAWBERRY_STIPPLE_DOTS.map(([cx, cy, r], idx) => (
        <circle key={idx} cx={cx} cy={cy} r={r} fill={inkColor} />
      ))}
      {/* Berry seed dashes */}
      {STRAWBERRY_SEEDS.map(([x1, y1, x2, y2], idx) => (
        <line
          key={idx}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={inkColor}
          strokeWidth={1.45}
          strokeLinecap="round"
        />
      ))}
      {/* Leafy calyx crown at top-right shoulder */}
      <path
        d="M 44 16 C 47 7, 56 4, 64 9 C 68 3, 77 3, 81 9 C 89 7, 96 14, 93 22 C 97 29, 93 38, 84 39 C 82 31, 76 26, 68 24 C 60 22, 52 20, 44 16 Z"
        fill={inkColor}
        stroke={inkColor}
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      {/* Tiny calyx texture dots */}
      <circle cx={62} cy={14} r={0.9} fill={pageFill} />
      <circle cx={72} cy={13} r={0.9} fill={pageFill} />
      <circle cx={81} cy={18} r={0.9} fill={pageFill} />
      <circle cx={87} cy={27} r={0.9} fill={pageFill} />
      <circle cx={74} cy={20} r={0.85} fill={pageFill} />
      {/* Delicate stem flick */}
      <path
        d="M 78 7 C 81 3, 85 1, 89 2"
        fill="none"
        stroke={inkColor}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </g>
  );
}

const CHERRY_LEFT_DOTS: [number, number][] = [
  [18, 41], [22, 41], [25, 39], [28, 36], [29, 32],
  [21, 38], [24, 36], [26, 33], [16, 43], [20, 44], [24, 42], [27, 40],
];

const CHERRY_RIGHT_DOTS: [number, number][] = [
  [44, 52], [48, 52], [52, 50], [54, 47], [55, 43],
  [47, 49], [50, 47], [52, 44], [43, 54], [47, 55], [51, 53], [54, 50],
];

/** Top-right floating pair of cherries with stippled shading */
export function CherriesArtwork({
  x,
  y,
  scale = 1,
  inkColor,
  pageFill,
}: ArtworkTransformProps) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Curved double stems */}
      <path
        d="M 21 25 C 24 14, 38 7, 54 6"
        fill="none"
        stroke={inkColor}
        strokeWidth={1.25}
        strokeLinecap="round"
      />
      <path
        d="M 48 35 C 45 23, 47 13, 54 6"
        fill="none"
        stroke={inkColor}
        strokeWidth={1.25}
        strokeLinecap="round"
      />
      {/* Leaf extending right from stem apex */}
      <path
        d="M 54 6 C 62 1, 72 2, 77 7 C 71 12, 61 12, 54 6 Z"
        fill={pageFill}
        stroke={inkColor}
        strokeWidth={1.15}
        strokeLinejoin="round"
      />
      <path
        d="M 55 6 C 62 5.5, 69 6, 75 7"
        fill="none"
        stroke={inkColor}
        strokeWidth={0.95}
      />
      <circle cx={62} cy={8.5} r={0.7} fill={inkColor} />
      <circle cx={66} cy={9} r={0.7} fill={inkColor} />
      <circle cx={70} cy={8.5} r={0.7} fill={inkColor} />
      {/* Left cherry */}
      <circle
        cx={19}
        cy={35}
        r={12.5}
        fill={pageFill}
        stroke={inkColor}
        strokeWidth={1.25}
      />
      <path
        d="M 16 25 C 18 26.5, 22 26.5, 24 25"
        fill="none"
        stroke={inkColor}
        strokeWidth={0.9}
        strokeLinecap="round"
      />
      {CHERRY_LEFT_DOTS.map(([cx, cy], idx) => (
        <circle key={`l-${idx}`} cx={cx} cy={cy} r={0.75} fill={inkColor} />
      ))}
      {/* Right cherry */}
      <circle
        cx={47}
        cy={46}
        r={11.5}
        fill={pageFill}
        stroke={inkColor}
        strokeWidth={1.25}
      />
      <path
        d="M 44 37 C 46 38.5, 50 38.5, 52 37"
        fill="none"
        stroke={inkColor}
        strokeWidth={0.9}
        strokeLinecap="round"
      />
      {CHERRY_RIGHT_DOTS.map(([cx, cy], idx) => (
        <circle key={`r-${idx}`} cx={cx} cy={cy} r={0.75} fill={inkColor} />
      ))}
    </g>
  );
}

const CITRUS_DOTS: [number, number][] = [
  // Top-left segment
  [47, 25], [51, 22], [55, 20], [50, 28], [55, 26], [59, 24], [54, 32], [58, 30], [61, 28], [58, 35],
  // Top-right segment
  [73, 20], [77, 22], [81, 25], [72, 26], [76, 28], [80, 31], [72, 32], [76, 34], [79, 36], [71, 38],
  // Left-mid segment
  [25, 47], [28, 42], [32, 38], [31, 49], [35, 45], [39, 42], [38, 52], [42, 49], [46, 47], [44, 54],
  // Lower-left segment
  [21, 67], [23, 62], [26, 58], [28, 69], [31, 64], [35, 61], [35, 71], [39, 67], [43, 64], [42, 72],
  // Bottom-mid segment
  [48, 84], [52, 80], [56, 77], [55, 86], [59, 82], [62, 78], [62, 87], [65, 83], [67, 79],
  // Right-lower segment
  [76, 58], [80, 54], [84, 51], [77, 64], [81, 61], [85, 58], [78, 70], [82, 67], [85, 64],
];

/** Bottom-right stippled citrus slice hugging the bottom-right corner */
export function CitrusSliceArtwork({
  x,
  y,
  scale = 1,
  inkColor,
  pageFill,
}: ArtworkTransformProps) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Crisp white backing disk (cropped visually into a generous corner wedge) */}
      <path
        d="M 14 82 C 6 60, 14 33, 35 19 C 56 5, 83 8, 96 24 L 96 92 L 24 92 C 19 89, 16 86, 14 82 Z"
        fill={pageFill}
        stroke={inkColor}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {/* Inner pith arc */}
      <path
        d="M 22 86 C 14 66, 20 40, 39 26 C 57 13, 81 15, 92 29"
        fill="none"
        stroke={inkColor}
        strokeWidth={1.15}
      />
      {/* Radiating citrus segments */}
      <path
        d="M 64 56 L 44 26 C 52 19, 62 17, 67 19 L 65 55 Z"
        fill="none"
        stroke={inkColor}
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      <path
        d="M 67 55 L 72 20 C 80 22, 87 28, 91 36 L 69 56 Z"
        fill="none"
        stroke={inkColor}
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      <path
        d="M 61 57 L 23 51 C 24 41, 30 33, 39 28 L 62 55 Z"
        fill="none"
        stroke={inkColor}
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      <path
        d="M 61 60 L 28 84 C 21 76, 19 65, 22 55 L 60 59 Z"
        fill="none"
        stroke={inkColor}
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      <path
        d="M 64 62 L 66 89 C 54 90, 42 88, 34 84 L 62 61 Z"
        fill="none"
        stroke={inkColor}
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      <path
        d="M 68 60 L 92 44 L 92 84 C 85 87, 77 89, 71 89 L 67 62 Z"
        fill="none"
        stroke={inkColor}
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      {/* Pulp stipple dots */}
      {CITRUS_DOTS.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r={0.85} fill={inkColor} />
      ))}
    </g>
  );
}

/** Top-left stippled pizza slice for Party Snacks set */
export function PizzaSliceArtwork({
  x,
  y,
  scale = 1,
  inkColor,
  pageFill,
}: ArtworkTransformProps) {
  const crustDots: [number, number][] = [
    [16, 16], [24, 15], [32, 16], [40, 18], [48, 21], [56, 24], [64, 28], [72, 33], [79, 39],
    [20, 21], [29, 21], [37, 23], [45, 25], [53, 28], [61, 32], [68, 37], [75, 42],
  ];
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Crisp white backing slice */}
      <path
        d="M 10 22 C 28 8, 66 16, 86 42 L 22 92 Z"
        fill={pageFill}
        stroke={inkColor}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {/* Rolled crust inner curve */}
      <path
        d="M 14 31 C 32 21, 61 28, 77 48"
        fill="none"
        stroke={inkColor}
        strokeWidth={1.3}
      />
      {/* Crust stipple shading */}
      {crustDots.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r={0.85} fill={inkColor} />
      ))}
      {/* Pepperoni slices */}
      <circle cx={36} cy={44} r={7.5} fill={pageFill} stroke={inkColor} strokeWidth={1.2} />
      <circle cx={38} cy={46} r={0.9} fill={inkColor} />
      <circle cx={35} cy={48} r={0.8} fill={inkColor} />
      <circle cx={40} cy={43} r={0.8} fill={inkColor} />

      <circle cx={56} cy={52} r={7} fill={pageFill} stroke={inkColor} strokeWidth={1.2} />
      <circle cx={58} cy={54} r={0.9} fill={inkColor} />
      <circle cx={55} cy={55} r={0.8} fill={inkColor} />
      <circle cx={59} cy={50} r={0.8} fill={inkColor} />

      <circle cx={32} cy={67} r={6.5} fill={pageFill} stroke={inkColor} strokeWidth={1.2} />
      <circle cx={34} cy={69} r={0.9} fill={inkColor} />
      <circle cx={31} cy={70} r={0.8} fill={inkColor} />

      {/* Subtle melted cheese & herb flecks */}
      <line x1={45} y1={58} x2={48} y2={62} stroke={inkColor} strokeWidth={1.2} strokeLinecap="round" />
      <line x1={24} y1={48} x2={22} y2={53} stroke={inkColor} strokeWidth={1.2} strokeLinecap="round" />
      <circle cx={26} cy={79} r={1.1} fill={inkColor} />
    </g>
  );
}

/** Top-right floating iced donut for Party Snacks set */
export function DonutArtwork({
  x,
  y,
  scale = 1,
  inkColor,
  pageFill,
}: ArtworkTransformProps) {
  const doughDots: [number, number][] = [
    [22, 47], [27, 50], [32, 52], [38, 52], [44, 51], [49, 48], [53, 44], [56, 39],
    [25, 45], [31, 48], [37, 49], [43, 48], [48, 45], [52, 41],
  ];
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Outer ring */}
      <circle cx={37} cy={32} r={24} fill={pageFill} stroke={inkColor} strokeWidth={1.35} />
      {/* Scalloped icing wave */}
      <path
        d="M 14 28 C 17 34, 22 33, 25 29 C 28 35, 34 35, 37 31 C 41 36, 47 36, 50 31 C 53 35, 58 34, 60 29"
        fill="none"
        stroke={inkColor}
        strokeWidth={1.15}
        strokeLinecap="round"
      />
      {/* Donut hole */}
      <circle cx={37} cy={32} r={8.5} fill={pageFill} stroke={inkColor} strokeWidth={1.3} />
      {/* Sprinkles on icing */}
      <line x1={23} y1={21} x2={27} y2={18} stroke={inkColor} strokeWidth={1.7} strokeLinecap="round" />
      <line x1={35} y1={14} x2={40} y2={15} stroke={inkColor} strokeWidth={1.7} strokeLinecap="round" />
      <line x1={47} y1={18} x2={51} y2={22} stroke={inkColor} strokeWidth={1.7} strokeLinecap="round" />
      <line x1={19} y1={26} x2={23} y2={27} stroke={inkColor} strokeWidth={1.6} strokeLinecap="round" />
      <line x1={44} y1={24} x2={47} y2={27} stroke={inkColor} strokeWidth={1.6} strokeLinecap="round" />
      <line x1={29} y1={19} x2={31} y2={22} stroke={inkColor} strokeWidth={1.6} strokeLinecap="round" />
      {/* Dough stipple shading */}
      {doughDots.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r={0.8} fill={inkColor} />
      ))}
    </g>
  );
}

/** Bottom-right twisted pretzel for Party Snacks set */
export function PretzelArtwork({
  x,
  y,
  scale = 1,
  inkColor,
  pageFill,
}: ArtworkTransformProps) {
  const shadeDots: [number, number][] = [
    [22, 62], [27, 68], [34, 73], [42, 76], [52, 77], [62, 76], [70, 72], [77, 66], [82, 58],
    [26, 63], [33, 68], [41, 71], [51, 73], [60, 72], [68, 68], [74, 62],
  ];
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Crisp white backing blob so pretzel stands cleanly over checkerboard */}
      <path
        d="M 52 14 C 76 14, 92 30, 90 52 C 88 74, 72 86, 52 86 C 32 86, 16 74, 14 52 C 12 30, 28 14, 52 14 Z"
        fill={pageFill}
        stroke={inkColor}
        strokeWidth={1.55}
      />
      {/* Left upper cutout hole */}
      <path
        d="M 27 42 C 25 30, 35 24, 46 31 C 43 39, 37 45, 29 48 C 27 46, 27 44, 27 42 Z"
        fill={pageFill}
        stroke={inkColor}
        strokeWidth={1.3}
      />
      {/* Right upper cutout hole */}
      <path
        d="M 77 42 C 79 30, 69 24, 58 31 C 61 39, 67 45, 75 48 C 77 46, 77 44, 77 42 Z"
        fill={pageFill}
        stroke={inkColor}
        strokeWidth={1.3}
      />
      {/* Bottom center cutout hole */}
      <path
        d="M 38 66 C 42 56, 62 56, 66 66 C 60 72, 44 72, 38 66 Z"
        fill={pageFill}
        stroke={inkColor}
        strokeWidth={1.3}
      />
      {/* Central crossed arms */}
      <path
        d="M 27 56 C 40 50, 56 38, 69 27"
        fill="none"
        stroke={inkColor}
        strokeWidth={1.35}
        strokeLinecap="round"
      />
      <path
        d="M 77 56 C 64 50, 48 38, 35 27"
        fill="none"
        stroke={inkColor}
        strokeWidth={1.35}
        strokeLinecap="round"
      />
      {/* Salt crystals */}
      <rect x={36} y={19} width={3.2} height={3.2} fill={inkColor} />
      <rect x={63} y={20} width={3.2} height={3.2} fill={inkColor} />
      <rect x={19} y={46} width={3} height={3} fill={inkColor} />
      <rect x={81} y={45} width={3} height={3} fill={inkColor} />
      <rect x={50} y={45} width={3.2} height={3.2} fill={inkColor} />
      <rect x={50} y={76} width={3} height={3} fill={inkColor} />
      {/* Stipple shading */}
      {shadeDots.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r={0.8} fill={inkColor} />
      ))}
    </g>
  );
}

function fourPointStarPath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  inner = 0.24
): string {
  const ix = rx * inner;
  const iy = ry * inner;
  return [
    `M ${cx} ${cy - ry}`,
    `Q ${cx + ix * 0.4} ${cy - iy * 0.4}, ${cx + rx} ${cy}`,
    `Q ${cx + ix * 0.4} ${cy + iy * 0.4}, ${cx} ${cy + ry}`,
    `Q ${cx - ix * 0.4} ${cy + iy * 0.4}, ${cx - rx} ${cy}`,
    `Q ${cx - ix * 0.4} ${cy - iy * 0.4}, ${cx} ${cy - ry}`,
    'Z',
  ].join(' ');
}

interface SparkleClusterProps {
  x: number;
  y: number;
  side: 'left' | 'right';
  scale?: number;
  accentColor: string;
}

/** Asymmetric 3-star sparkle cluster matching the reference flyer */
export function SparkleCluster({
  x,
  y,
  side,
  scale = 1,
  accentColor,
}: SparkleClusterProps) {
  if (side === 'right') {
    return (
      <g transform={`translate(${x}, ${y}) scale(${scale})`}>
        {/* Solid upper sparkle */}
        <path d={fourPointStarPath(12, 16, 10, 15, 0.26)} fill={accentColor} />
        {/* Large outlined sparkle */}
        <path
          d={fourPointStarPath(34, 42, 15, 22, 0.25)}
          fill="none"
          stroke={accentColor}
          strokeWidth={1.15}
          strokeLinejoin="round"
        />
        {/* Petite outlined lower sparkle */}
        <path
          d={fourPointStarPath(22, 62, 5.5, 8.5, 0.28)}
          fill="none"
          stroke={accentColor}
          strokeWidth={1.05}
          strokeLinejoin="round"
        />
      </g>
    );
  }

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Solid upper-right sparkle */}
      <path d={fourPointStarPath(30, 16, 10, 15, 0.26)} fill={accentColor} />
      {/* Large outlined sparkle */}
      <path
        d={fourPointStarPath(8, 42, 15, 22, 0.25)}
        fill="none"
        stroke={accentColor}
        strokeWidth={1.15}
        strokeLinejoin="round"
      />
      {/* Petite outlined lower sparkle */}
      <path
        d={fourPointStarPath(20, 62, 5.5, 8.5, 0.28)}
        fill="none"
        stroke={accentColor}
        strokeWidth={1.05}
        strokeLinejoin="round"
      />
    </g>
  );
}

interface CutGuideLineProps {
  x1: number;
  x2: number;
  y: number;
  strokeColor: string;
}

/** Pure-vector dashed cut line with minimal scissor icon for 2-up half-page handouts */
export function CutGuideLine({ x1, x2, y, strokeColor }: CutGuideLineProps) {
  return (
    <g>
      <line
        x1={x1 + 16}
        y1={y}
        x2={x2}
        y2={y}
        stroke={strokeColor}
        strokeWidth={0.85}
        strokeDasharray="5 4"
      />
      {/* Minimal vector scissors icon at left edge */}
      <g transform={`translate(${x1 - 2}, ${y})`}>
        <circle cx={3} cy={-3.5} r={2.4} fill="none" stroke={strokeColor} strokeWidth={0.95} />
        <circle cx={3} cy={3.5} r={2.4} fill="none" stroke={strokeColor} strokeWidth={0.95} />
        <line x1={5} y1={-2.2} x2={13.5} y2={2.6} stroke={strokeColor} strokeWidth={0.95} strokeLinecap="round" />
        <line x1={5} y1={2.2} x2={13.5} y2={-2.6} stroke={strokeColor} strokeWidth={0.95} strokeLinecap="round" />
      </g>
    </g>
  );
}
