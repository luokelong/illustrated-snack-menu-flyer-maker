import React from 'react';
import type {
  HostTier,
  IllustrationSet,
  LayoutMode,
  PaperConfig,
  SnackMenuItem,
  ThemeId,
  ThemeOption,
} from '../types/print';
import {
  CheckerboardBand,
  CherriesArtwork,
  CitrusSliceArtwork,
  CutGuideLine,
  DonutArtwork,
  PizzaSliceArtwork,
  PretzelArtwork,
  SparkleCluster,
  StrawberryArtwork,
} from './SnackArtwork';

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'ink-saver',
    name: 'Ink Saver',
    description: 'Crisp black & white checkerboard and line art',
    isPro: false,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#111111]', 'bg-[#555555]'],
  },
  {
    id: 'cobalt-diner',
    name: 'Cobalt Diner',
    description: 'Classic royal cobalt blue ink on bright white',
    isPro: true,
    swatchClasses: ['bg-[#FAFCFF]', 'bg-[#2B54A3]', 'bg-[#1F3D7A]'],
  },
  {
    id: 'strawberry-cafe',
    name: 'Strawberry Café',
    description: 'Raspberry rose ink on soft blush paper',
    isPro: true,
    swatchClasses: ['bg-[#FFF9FA]', 'bg-[#C83E6B]', 'bg-[#8E2448]'],
  },
  {
    id: 'matcha-cream',
    name: 'Matcha Cream',
    description: 'Rich matcha sage ink on warm oat cream',
    isPro: true,
    swatchClasses: ['bg-[#FAF8F2]', 'bg-[#3F6A45]', 'bg-[#2D4D33]'],
  },
];

interface FlyerVectorPalette {
  pageFill: string;
  ink: string;
  accent: string;
  mutedInk: string;
  rule: string;
  titleFont: string;
  bodyFont: string;
}

const THEME_PALETTES: Record<ThemeId, FlyerVectorPalette> = {
  'ink-saver': {
    pageFill: '#FFFFFF',
    ink: '#111111',
    accent: '#262626',
    mutedInk: '#555555',
    rule: '#222222',
    titleFont: '"Times", Georgia, serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
  },
  'cobalt-diner': {
    pageFill: '#FAFCFF',
    ink: '#2B54A3',
    accent: '#1F3D7A',
    mutedInk: '#526FA8',
    rule: '#2B54A3',
    titleFont: '"Times", Georgia, serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
  },
  'strawberry-cafe': {
    pageFill: '#FFF9FA',
    ink: '#C83E6B',
    accent: '#8E2448',
    mutedInk: '#A35A73',
    rule: '#C83E6B',
    titleFont: '"Times", Georgia, serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
  },
  'matcha-cream': {
    pageFill: '#FAF8F2',
    ink: '#3F6A45',
    accent: '#2D4D33',
    mutedInk: '#648168',
    rule: '#3F6A45',
    titleFont: '"Times", Georgia, serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
  },
};

function clampText(text: string, maxChars: number): string {
  const cleaned = text.trim();
  if (cleaned.length <= maxChars) {
    return cleaned;
  }
  return `${cleaned.slice(0, maxChars - 1).trimEnd()}…`;
}

function resolvePosterTitleSize(text: string): number {
  const len = text.length;
  if (len <= 12) return 54;
  if (len <= 17) return 46;
  if (len <= 23) return 38;
  if (len <= 29) return 32;
  return 27;
}

function resolveHalfSheetTitleSize(text: string): number {
  const len = text.length;
  if (len <= 12) return 32;
  if (len <= 18) return 27;
  if (len <= 25) return 23;
  return 19.5;
}

interface CornerArtworkProps {
  illustrationSet: IllustrationSet;
  cardWidth: number;
  cardHeight: number;
  bandHeight: number;
  scale: number;
  topRightScale: number;
  palette: FlyerVectorPalette;
}

function CornerIllustrations({
  illustrationSet,
  cardWidth,
  cardHeight,
  bandHeight,
  scale,
  topRightScale,
  palette,
}: CornerArtworkProps) {
  if (illustrationSet === 'minimal') {
    return null;
  }

  const shared = {
    inkColor: palette.ink,
    accentColor: palette.accent,
    pageFill: palette.pageFill,
  };

  if (illustrationSet === 'party-snacks') {
    return (
      <g>
        <PizzaSliceArtwork x={4} y={2} scale={scale} {...shared} />
        <DonutArtwork
          x={cardWidth - 78 * topRightScale}
          y={bandHeight + 8 * topRightScale}
          scale={topRightScale}
          {...shared}
        />
        <PretzelArtwork
          x={cardWidth - 98 * scale}
          y={cardHeight - 90 * scale}
          scale={scale}
          {...shared}
        />
      </g>
    );
  }

  return (
    <g>
      <StrawberryArtwork x={4} y={2} scale={scale} {...shared} />
      <CherriesArtwork
        x={cardWidth - 84 * topRightScale}
        y={bandHeight + 10 * topRightScale}
        scale={topRightScale}
        {...shared}
      />
      <CitrusSliceArtwork
        x={cardWidth - 100 * scale}
        y={cardHeight - 96 * scale}
        scale={scale}
        {...shared}
      />
    </g>
  );
}

interface SinglePosterContentProps {
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  bannerText: string;
  items: SnackMenuItem[];
  illustrationSet: IllustrationSet;
  palette: FlyerVectorPalette;
}

function SinglePosterContent({
  x,
  y,
  width,
  height,
  title,
  bannerText,
  items,
  illustrationSet,
  palette,
}: SinglePosterContentProps) {
  const centerX = width / 2;
  const cols = 20;
  const cellHeight = (width / cols) * 0.86;
  const bandHeight = cellHeight * 3;

  const displayTitle = clampText(title || 'Snack Menu', 36);
  const titleFontSize = resolvePosterTitleSize(displayTitle);
  const titleY = bandHeight + 76;

  const cleanedBanner = clampText(bannerText, 52).toUpperCase();
  const hasBanner = cleanedBanner.length > 0;
  const pillH = 38;
  const pillY = height - bandHeight - 24 - pillH;
  const pillFontSize =
    cleanedBanner.length <= 32 ? 12.5 : cleanedBanner.length <= 42 ? 11 : 9.8;
  const pillW = Math.min(
    width - 68,
    Math.max(250, cleanedBanner.length * pillFontSize * 0.72 + 48)
  );
  const pillX = centerX - pillW / 2;

  const listX = 74;
  const listW = width - listX * 2;
  const listTopY = titleY + 34;
  const listBottomY = hasBanner ? pillY - 22 : height - bandHeight - 26;
  const availableH = Math.max(120, listBottomY - listTopY);

  const hasAnyNote = items.some((item) => item.note.trim().length > 0);
  const maxRowPitch = hasAnyNote ? 68 : 60;
  const rowPitch = Math.min(maxRowPitch, availableH / Math.max(1, items.length));
  const stackHeight = rowPitch * items.length;
  const stackTopY = listTopY + (availableH - stackHeight) / 2;

  const itemFontSize =
    rowPitch >= 54 ? 20 : rowPitch >= 44 ? 17.5 : rowPitch >= 36 ? 15.5 : 13.5;
  const priceFontSize = itemFontSize + 0.5;
  const noteFontSize =
    rowPitch >= 54 ? 10 : rowPitch >= 44 ? 9.2 : rowPitch >= 36 ? 8.5 : 7.8;

  const showSparkles = illustrationSet !== 'minimal';

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Top Checkerboard Band */}
      <CheckerboardBand
        x={0}
        y={0}
        width={width}
        rows={3}
        cols={cols}
        cellHeight={cellHeight}
        inkColor={palette.ink}
        pageFill={palette.pageFill}
        ruleEdge="bottom"
      />

      {/* Bottom Checkerboard Band */}
      <CheckerboardBand
        x={0}
        y={height - bandHeight}
        width={width}
        rows={3}
        cols={cols}
        cellHeight={cellHeight}
        inkColor={palette.ink}
        pageFill={palette.pageFill}
        ruleEdge="top"
      />

      {/* Corner Vector Illustrations */}
      <CornerIllustrations
        illustrationSet={illustrationSet}
        cardWidth={width}
        cardHeight={height}
        bandHeight={bandHeight}
        scale={0.94}
        topRightScale={0.95}
        palette={palette}
      />

      {/* Centerpiece Display Heading */}
      <text
        x={centerX}
        y={titleY}
        fill={palette.ink}
        fontFamily={palette.titleFont}
        fontSize={titleFontSize}
        fontWeight={700}
        fontStyle="italic"
        textAnchor="middle"
        dominantBaseline="alphabetic"
      >
        {displayTitle}
      </text>

      {/* Flanking Sparkle Clusters */}
      {showSparkles ? (
        <>
          <SparkleCluster
            x={width - 52}
            y={stackTopY + Math.min(48, stackHeight * 0.14)}
            side="right"
            scale={0.96}
            accentColor={palette.accent}
          />
          <SparkleCluster
            x={6}
            y={stackTopY + Math.max(stackHeight * 0.56, stackHeight - 135)}
            side="left"
            scale={0.96}
            accentColor={palette.accent}
          />
        </>
      ) : null}

      {/* Dynamic Menu Item Rows */}
      {items.map((item, idx) => {
        const lineY = stackTopY + (idx + 1) * rowPitch - 5;
        const noteText = clampText(item.note, 48);
        const hasNote = noteText.length > 0;
        const nameText = clampText(item.name || `Snack Item ${idx + 1}`, 30);
        const priceText = clampText(item.price, 12);

        const noteY = lineY - 7;
        const nameY = hasNote ? noteY - noteFontSize - 4 : lineY - 10;
        const priceY = hasNote ? nameY + 2 : lineY - 10;

        return (
          <g key={item.id}>
            <text
              x={listX}
              y={nameY}
              fill={palette.ink}
              fontFamily={palette.bodyFont}
              fontSize={itemFontSize}
              fontWeight={400}
              textAnchor="start"
              dominantBaseline="alphabetic"
            >
              {nameText}
            </text>
            {hasNote ? (
              <text
                x={listX}
                y={noteY}
                fill={palette.mutedInk}
                fontFamily={palette.bodyFont}
                fontSize={noteFontSize}
                fontWeight={400}
                textAnchor="start"
                dominantBaseline="alphabetic"
              >
                {noteText}
              </text>
            ) : null}
            {priceText ? (
              <text
                x={listX + listW}
                y={priceY}
                fill={palette.ink}
                fontFamily={palette.bodyFont}
                fontSize={priceFontSize}
                fontWeight={700}
                textAnchor="end"
                dominantBaseline="alphabetic"
              >
                {priceText}
              </text>
            ) : null}
            <line
              x1={listX}
              y1={lineY}
              x2={listX + listW}
              y2={lineY}
              stroke={palette.rule}
              strokeWidth={1.15}
            />
          </g>
        );
      })}

      {/* Bottom Rounded Callout Banner */}
      {hasBanner ? (
        <g>
          <rect
            x={pillX}
            y={pillY}
            width={pillW}
            height={pillH}
            rx={pillH / 2}
            ry={pillH / 2}
            fill="none"
            stroke={palette.ink}
            strokeWidth={1.25}
          />
          <text
            x={centerX}
            y={pillY + pillH / 2 + pillFontSize * 0.35}
            fill={palette.ink}
            fontFamily={palette.bodyFont}
            fontSize={pillFontSize}
            fontWeight={600}
            letterSpacing={0.6}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            {cleanedBanner}
          </text>
        </g>
      ) : null}
    </g>
  );
}

interface HalfSheetCardProps {
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  bannerText: string;
  items: SnackMenuItem[];
  illustrationSet: IllustrationSet;
  palette: FlyerVectorPalette;
}

function HalfSheetCard({
  x,
  y,
  width,
  height,
  title,
  bannerText,
  items,
  illustrationSet,
  palette,
}: HalfSheetCardProps) {
  const centerX = width / 2;
  const cols = 24;
  const cellHeight = (width / cols) * 0.72;
  const bandHeight = cellHeight * 2;

  const displayTitle = clampText(title || 'Snack Menu', 36);
  const titleFontSize = resolveHalfSheetTitleSize(displayTitle);
  const titleY = bandHeight + 36;

  const cleanedBanner = clampText(bannerText, 52).toUpperCase();
  const hasBanner = cleanedBanner.length > 0;
  const pillH = 24;
  const pillY = height - bandHeight - 10 - pillH;
  const pillFontSize =
    cleanedBanner.length <= 34 ? 9.5 : cleanedBanner.length <= 44 ? 8.5 : 7.8;
  const pillW = Math.min(
    width - 112,
    Math.max(196, cleanedBanner.length * pillFontSize * 0.7 + 34)
  );
  const pillX = centerX - pillW / 2;

  const splitIndex = Math.ceil(items.length / 2);
  const leftCol = items.slice(0, splitIndex);
  const rightCol = items.slice(splitIndex);
  const maxRows = Math.max(1, leftCol.length, rightCol.length);

  const sidePad = 42;
  const colGap = 28;
  const colW = (width - sidePad * 2 - colGap) / 2;
  const gridTopY = titleY + 14;
  const gridBottomY = hasBanner ? pillY - 12 : height - bandHeight - 14;
  const availableH = Math.max(80, gridBottomY - gridTopY);

  const hasAnyNote = items.some((item) => item.note.trim().length > 0);
  const maxRowPitch = hasAnyNote ? 42 : 36;
  const rowPitch = Math.min(maxRowPitch, availableH / maxRows);
  const stackHeight = rowPitch * maxRows;
  const stackTopY = gridTopY + (availableH - stackHeight) / 2;

  const itemFontSize = rowPitch >= 34 ? 12.5 : rowPitch >= 28 ? 11.2 : 10;
  const priceFontSize = itemFontSize + 0.5;
  const noteFontSize = rowPitch >= 34 ? 7.8 : 7.0;

  const showSparkles = illustrationSet !== 'minimal';

  const renderColumn = (colItems: SnackMenuItem[], colX: number, offsetIdx: number) =>
    colItems.map((item, idx) => {
      const lineY = stackTopY + (idx + 1) * rowPitch - 3;
      const noteText = clampText(item.note, 32);
      const hasNote = noteText.length > 0;
      const nameText = clampText(item.name || `Snack Item ${offsetIdx + idx + 1}`, 21);
      const priceText = clampText(item.price, 10);

      const noteY = lineY - 4.5;
      const nameY = hasNote ? noteY - noteFontSize - 2.5 : lineY - 6.5;
      const priceY = hasNote ? nameY + 1 : lineY - 6.5;

      return (
        <g key={item.id}>
          <text
            x={colX}
            y={nameY}
            fill={palette.ink}
            fontFamily={palette.bodyFont}
            fontSize={itemFontSize}
            fontWeight={400}
            textAnchor="start"
            dominantBaseline="alphabetic"
          >
            {nameText}
          </text>
          {hasNote ? (
            <text
              x={colX}
              y={noteY}
              fill={palette.mutedInk}
              fontFamily={palette.bodyFont}
              fontSize={noteFontSize}
              fontWeight={400}
              textAnchor="start"
              dominantBaseline="alphabetic"
            >
              {noteText}
            </text>
          ) : null}
          {priceText ? (
            <text
              x={colX + colW}
              y={priceY}
              fill={palette.ink}
              fontFamily={palette.bodyFont}
              fontSize={priceFontSize}
              fontWeight={700}
              textAnchor="end"
              dominantBaseline="alphabetic"
            >
              {priceText}
            </text>
          ) : null}
          <line
            x1={colX}
            y1={lineY}
            x2={colX + colW}
            y2={lineY}
            stroke={palette.rule}
            strokeWidth={0.95}
          />
        </g>
      );
    });

  return (
    <g transform={`translate(${x}, ${y})`}>
      <CheckerboardBand
        x={0}
        y={0}
        width={width}
        rows={2}
        cols={cols}
        cellHeight={cellHeight}
        inkColor={palette.ink}
        pageFill={palette.pageFill}
        ruleEdge="bottom"
      />
      <CheckerboardBand
        x={0}
        y={height - bandHeight}
        width={width}
        rows={2}
        cols={cols}
        cellHeight={cellHeight}
        inkColor={palette.ink}
        pageFill={palette.pageFill}
        ruleEdge="top"
      />

      <CornerIllustrations
        illustrationSet={illustrationSet}
        cardWidth={width}
        cardHeight={height}
        bandHeight={bandHeight}
        scale={0.5}
        topRightScale={0.54}
        palette={palette}
      />

      <text
        x={centerX}
        y={titleY}
        fill={palette.ink}
        fontFamily={palette.titleFont}
        fontSize={titleFontSize}
        fontWeight={700}
        fontStyle="italic"
        textAnchor="middle"
        dominantBaseline="alphabetic"
      >
        {displayTitle}
      </text>

      {showSparkles ? (
        <>
          <SparkleCluster
            x={width - 33}
            y={stackTopY + stackHeight * 0.1}
            side="right"
            scale={0.58}
            accentColor={palette.accent}
          />
          <SparkleCluster
            x={4}
            y={stackTopY + Math.max(8, stackHeight * 0.45)}
            side="left"
            scale={0.58}
            accentColor={palette.accent}
          />
        </>
      ) : null}

      {renderColumn(leftCol, sidePad, 0)}
      {renderColumn(rightCol, sidePad + colW + colGap, leftCol.length)}

      {hasBanner ? (
        <g>
          <rect
            x={pillX}
            y={pillY}
            width={pillW}
            height={pillH}
            rx={pillH / 2}
            ry={pillH / 2}
            fill="none"
            stroke={palette.ink}
            strokeWidth={1.05}
          />
          <text
            x={centerX}
            y={pillY + pillH / 2 + pillFontSize * 0.35}
            fill={palette.ink}
            fontFamily={palette.bodyFont}
            fontSize={pillFontSize}
            fontWeight={600}
            letterSpacing={0.5}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            {cleanedBanner}
          </text>
        </g>
      ) : null}
    </g>
  );
}

export interface SnackMenuCanvasProps {
  title: string;
  bannerText: string;
  items: SnackMenuItem[];
  layoutMode: LayoutMode;
  illustrationSet: IllustrationSet;
  paper: PaperConfig;
  themeId: ThemeId;
  hostTier?: HostTier;
  sheetWidthClass?: string;
  onRegisterSvg: (pageIndex: number, el: SVGSVGElement | null) => void;
}

export function SnackMenuCanvas({
  title,
  bannerText,
  items,
  layoutMode,
  illustrationSet,
  paper,
  themeId,
  hostTier = 'free',
  sheetWidthClass = 'sheet-fit-letter',
  onRegisterSvg,
}: SnackMenuCanvasProps) {
  const palette = THEME_PALETTES[themeId];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const showFreeWatermark = hostTier !== 'pro' && !activeTheme.isPro;

  const { widthPt, heightPt, marginPt } = paper;
  const innerX = marginPt;
  const innerY = marginPt;
  const innerW = widthPt - marginPt * 2;
  const innerH = heightPt - marginPt * 2;
  const centerX = widthPt / 2;

  const midY = heightPt / 2;
  const halfGap = 13;
  const halfCardH = midY - marginPt - halfGap;

  const aspectClass =
    paper.id === 'a4' ? 'aspect-[595.28/841.89]' : 'aspect-[612/792]';
  const ariaTitle = clampText(title || 'Snack Menu', 40);

  return (
    <div
      className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
    >
      <svg
        ref={(el) => onRegisterSvg(0, el)}
        xmlns="http://www.w3.org/2000/svg"
        width={widthPt}
        height={heightPt}
        viewBox={`0 0 ${widthPt} ${heightPt}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto block"
        role="img"
        aria-label={`${ariaTitle} - ${layoutMode === 'half-sheet' ? '2-Up Half-Page Handouts' : '1-Up Full-Page Poster'}`}
      >
        {/* Full-bleed flat sheet background */}
        <rect x={0} y={0} width={widthPt} height={heightPt} fill={palette.pageFill} />

        {layoutMode === 'single' ? (
          <SinglePosterContent
            x={innerX}
            y={innerY}
            width={innerW}
            height={innerH}
            title={title}
            bannerText={bannerText}
            items={items}
            illustrationSet={illustrationSet}
            palette={palette}
          />
        ) : (
          <>
            <HalfSheetCard
              x={innerX}
              y={innerY}
              width={innerW}
              height={halfCardH}
              title={title}
              bannerText={bannerText}
              items={items}
              illustrationSet={illustrationSet}
              palette={palette}
            />
            <CutGuideLine
              x1={innerX - 8}
              x2={innerX + innerW + 8}
              y={midY}
              strokeColor={palette.mutedInk}
            />
            <HalfSheetCard
              x={innerX}
              y={midY + halfGap}
              width={innerW}
              height={halfCardH}
              title={title}
              bannerText={bannerText}
              items={items}
              illustrationSet={illustrationSet}
              palette={palette}
            />
          </>
        )}

        {/* Conditional Free-Tier Watermark (rendered ONLY on Free theme when user is not Pro) */}
        {showFreeWatermark ? (
          <text
            x={centerX}
            y={heightPt - 15}
            fill="#888888"
            fontFamily={palette.bodyFont}
            fontSize={7.5}
            fontWeight={400}
            letterSpacing={0.4}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            PrintReadyTool.com
          </text>
        ) : null}
      </svg>
    </div>
  );
}
