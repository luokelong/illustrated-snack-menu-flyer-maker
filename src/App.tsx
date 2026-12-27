import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  Lock,
  Plus,
  Trash2,
} from 'lucide-react';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { SnackMenuCanvas, THEME_OPTIONS } from './components/SnackMenuCanvas';
import type {
  HostContext,
  HostTier,
  IllustrationSet,
  LayoutMode,
  PaperSize,
  SnackMenuItem,
  ThemeId,
  ToastNotice,
} from './types/print';
import {
  DEFAULT_HOST_CONTEXT,
  EXPORT_FALLBACK_TIMEOUT_MS,
  PAPER_CONFIGS,
  createExportRequestId,
  exportSvgStream,
  formatBytes,
  hasReceivedHostInit,
  isStandaloneWindow,
  subscribeExportComplete,
  subscribeHostInit,
} from './utils/printBridge';
import { buildStorageKey, usePersistedFormState } from './utils/formStorage';

interface SnackMenuFormState extends Record<string, unknown> {
  title: string;
  bannerText: string;
  items: SnackMenuItem[];
  layoutMode: LayoutMode;
  illustrationSet: IllustrationSet;
  paperSize: PaperSize;
  themeId: ThemeId;
}

const TOOL_SLUG = 'illustrated-snack-menu-flyer-maker';
const FORM_STORAGE_KEY = buildStorageKey(TOOL_SLUG, 1);
const SHEET_PAGE_COUNT = 1;
const MIN_ITEMS = 3;
const MAX_ITEMS = 10;

const DEFAULT_MENU_ITEMS: SnackMenuItem[] = [
  { id: 'item-1', name: 'Mini Pizza', price: '$6', note: '' },
  { id: 'item-2', name: 'Donut', price: '$4', note: '' },
  { id: 'item-3', name: 'Cookies', price: '$4', note: '' },
  { id: 'item-4', name: 'Pretzel', price: '$5', note: '' },
  { id: 'item-5', name: 'Brownies', price: '$5', note: '' },
  { id: 'item-6', name: 'Nachos', price: '$5', note: '' },
];

const DEFAULT_FORM_STATE: SnackMenuFormState = {
  title: 'Snack Menu',
  bannerText: 'GRAB YOUR FAVORITE SNACK NOW!',
  items: DEFAULT_MENU_ITEMS,
  layoutMode: 'single',
  illustrationSet: 'fruit-sparkles',
  paperSize: 'letter',
  themeId: 'ink-saver',
};

const VALID_THEME_IDS = new Set<ThemeId>(THEME_OPTIONS.map((option) => option.id));
const VALID_LAYOUT_MODES = new Set<LayoutMode>(['single', 'half-sheet']);
const VALID_ILLUSTRATION_SETS = new Set<IllustrationSet>([
  'fruit-sparkles',
  'party-snacks',
  'minimal',
]);

const LAYOUT_OPTIONS: { id: LayoutMode; label: string }[] = [
  { id: 'single', label: '1-Up Poster' },
  { id: 'half-sheet', label: '2-Up Handouts' },
];

const ILLUSTRATION_OPTIONS: { id: IllustrationSet; label: string }[] = [
  { id: 'fruit-sparkles', label: 'Fruit & Sparkles' },
  { id: 'party-snacks', label: 'Party Snacks' },
  { id: 'minimal', label: 'Minimal' },
];

function sanitizeItems(rawItems: unknown, fallback: SnackMenuItem[]): SnackMenuItem[] {
  if (!Array.isArray(rawItems)) {
    return fallback.map((item) => ({ ...item }));
  }

  const seenIds = new Set<string>();
  const sanitized: SnackMenuItem[] = [];

  for (let i = 0; i < rawItems.length && sanitized.length < MAX_ITEMS; i += 1) {
    const entry = rawItems[i];
    if (!entry || typeof entry !== 'object') {
      continue;
    }
    const obj = entry as Record<string, unknown>;
    const rawId =
      typeof obj.id === 'string' && obj.id.trim().length > 0
        ? obj.id.trim().slice(0, 32)
        : `item-${i + 1}`;
    const id = seenIds.has(rawId) ? `${rawId}-${i + 1}` : rawId;
    seenIds.add(id);

    sanitized.push({
      id,
      name: typeof obj.name === 'string' ? obj.name.slice(0, 34) : '',
      price: typeof obj.price === 'string' ? obj.price.slice(0, 12) : '',
      note: typeof obj.note === 'string' ? obj.note.slice(0, 48) : '',
    });
  }

  if (sanitized.length < MIN_ITEMS) {
    return fallback.map((item) => ({ ...item }));
  }

  return sanitized;
}

function sanitizeFormState(
  raw: Record<string, unknown>,
  defaults: SnackMenuFormState
): SnackMenuFormState {
  const title =
    typeof raw.title === 'string' ? raw.title.slice(0, 36) : defaults.title;
  const bannerText =
    typeof raw.bannerText === 'string'
      ? raw.bannerText.slice(0, 52)
      : defaults.bannerText;
  const items = sanitizeItems(raw.items, defaults.items);
  const layoutMode: LayoutMode =
    typeof raw.layoutMode === 'string' &&
    VALID_LAYOUT_MODES.has(raw.layoutMode as LayoutMode)
      ? (raw.layoutMode as LayoutMode)
      : defaults.layoutMode;
  const illustrationSet: IllustrationSet =
    typeof raw.illustrationSet === 'string' &&
    VALID_ILLUSTRATION_SETS.has(raw.illustrationSet as IllustrationSet)
      ? (raw.illustrationSet as IllustrationSet)
      : defaults.illustrationSet;
  const paperSize: PaperSize =
    raw.paperSize === 'letter' || raw.paperSize === 'a4'
      ? raw.paperSize
      : defaults.paperSize;
  const themeId: ThemeId =
    typeof raw.themeId === 'string' && VALID_THEME_IDS.has(raw.themeId as ThemeId)
      ? (raw.themeId as ThemeId)
      : defaults.themeId;

  return {
    title,
    bannerText,
    items,
    layoutMode,
    illustrationSet,
    paperSize,
    themeId,
  };
}

function toSafeFilename(rawTitle: string): string {
  const slug = rawTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${slug || TOOL_SLUG}.pdf`;
}

export default function App() {
  const [formState, setFormState] = usePersistedFormState(
    FORM_STORAGE_KEY,
    DEFAULT_FORM_STATE,
    sanitizeFormState
  );
  const { title, bannerText, items, layoutMode, illustrationSet, paperSize, themeId } =
    formState;
  const pageCount = SHEET_PAGE_COUNT;

  const updateFormField = useCallback(
    <K extends keyof SnackMenuFormState>(field: K, value: SnackMenuFormState[K]) => {
      setFormState((prev) =>
        prev[field] === value ? prev : { ...prev, [field]: value }
      );
    },
    [setFormState]
  );

  const handleItemChange = useCallback(
    (itemId: string, field: 'name' | 'price' | 'note', value: string) => {
      setFormState((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === itemId ? { ...item, [field]: value } : item
        ),
      }));
    },
    [setFormState]
  );

  const handleMoveItem = useCallback(
    (index: number, direction: -1 | 1) => {
      setFormState((prev) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= prev.items.length) {
          return prev;
        }
        const nextItems = [...prev.items];
        const [moved] = nextItems.splice(index, 1);
        nextItems.splice(targetIndex, 0, moved);
        return { ...prev, items: nextItems };
      });
    },
    [setFormState]
  );

  const handleRemoveItem = useCallback(
    (itemId: string) => {
      setFormState((prev) => {
        if (prev.items.length <= MIN_ITEMS) {
          return prev;
        }
        return {
          ...prev,
          items: prev.items.filter((item) => item.id !== itemId),
        };
      });
    },
    [setFormState]
  );

  const handleAddItem = useCallback(() => {
    setFormState((prev) => {
      if (prev.items.length >= MAX_ITEMS) {
        return prev;
      }
      const nextId = `item-${Date.now()}-${prev.items.length + 1}`;
      return {
        ...prev,
        items: [
          ...prev.items,
          { id: nextId, name: 'Popcorn', price: '$3', note: '' },
        ],
      };
    });
  }, [setFormState]);

  const [hostContext, setHostContext] = useState<HostContext>(DEFAULT_HOST_CONTEXT);
  const showDevTierToggle = useMemo(
    () => import.meta.env.DEV && isStandaloneWindow(),
    []
  );
  const [devTierOverride, setDevTierOverride] = useState<HostTier | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const isExportingRef = useRef(false);
  const activeExportRef = useRef<{
    requestId: string;
    filename: string;
    pageCount: number;
    paperLabel: string;
  } | null>(null);
  const exportTimerRef = useRef<number | null>(null);
  const exportRafRef = useRef<number | null>(null);
  const afterPrintCleanupRef = useRef<(() => void) | null>(null);

  const clearExportPending = useCallback(() => {
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    if (exportRafRef.current !== null) {
      window.cancelAnimationFrame(exportRafRef.current);
      exportRafRef.current = null;
    }
    if (afterPrintCleanupRef.current) {
      afterPrintCleanupRef.current();
      afterPrintCleanupRef.current = null;
    }
  }, []);

  useEffect(() => {
    return subscribeHostInit((incoming) => {
      setHostContext(incoming);
    });
  }, []);

  useEffect(() => {
    svgRefs.current.length = pageCount;
  }, [pageCount]);

  useEffect(() => {
    return () => {
      clearExportPending();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearExportPending]);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), ...notice });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const finishExport = useCallback(
    (notice?: Omit<ToastNotice, 'id'>) => {
      clearExportPending();
      activeExportRef.current = null;
      isExportingRef.current = false;
      setIsExporting(false);
      if (notice) {
        showToast(notice);
      }
    },
    [clearExportPending, showToast]
  );

  useEffect(() => {
    return subscribeExportComplete((event) => {
      if (!isExportingRef.current) {
        return;
      }
      const active = activeExportRef.current;
      if (event.requestId && active?.requestId && event.requestId !== active.requestId) {
        return;
      }

      if (event.status === 'error') {
        finishExport({
          tone: 'error',
          title: 'PDF export failed',
          detail:
            event.message ?? 'Unable to generate your vector PDF. Please try again.',
        });
        return;
      }

      if (event.status === 'cancelled') {
        finishExport(
          event.message
            ? {
                tone: 'info',
                title: 'Export cancelled',
                detail: event.message,
              }
            : undefined
        );
        return;
      }

      const pageWord = active?.pageCount === 1 ? 'page' : 'pages';
      finishExport({
        tone: 'success',
        title: 'Vector PDF downloaded',
        detail:
          event.message ??
          (active
            ? `${active.filename} · ${active.pageCount} ${pageWord} · ${active.paperLabel}`
            : 'Your vector PDF is ready.'),
      });
    });
  }, [finishExport]);

  const handleRegisterSvg = useCallback((pageIndex: number, el: SVGSVGElement | null) => {
    svgRefs.current[pageIndex] = el;
  }, []);

  const handleReset = useCallback(() => {
    setFormState({
      ...DEFAULT_FORM_STATE,
      items: DEFAULT_MENU_ITEMS.map((item) => ({ ...item })),
    });
    showToast({
      tone: 'info',
      title: 'Workspace reset',
      detail: 'Restored classic 6-item snack menu, US Letter poster layout, and Ink Saver theme.',
    });
  }, [setFormState, showToast]);

  const paper = PAPER_CONFIGS[paperSize];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const effectiveTier: HostTier =
    showDevTierToggle && devTierOverride !== null ? devTierOverride : hostContext.tier;
  const showProLock = activeTheme.isPro && effectiveTier === 'free';

  const handleExport = () => {
    if (isExportingRef.current) {
      return;
    }

    const requestId = createExportRequestId();
    const filename = toSafeFilename(title);
    const activePaper = paper;
    const isProTheme = activeTheme.isPro;

    isExportingRef.current = true;
    setIsExporting(true);
    activeExportRef.current = {
      requestId,
      filename,
      pageCount,
      paperLabel: activePaper.shortLabel,
    };

    exportRafRef.current = window.requestAnimationFrame(() => {
      exportRafRef.current = window.requestAnimationFrame(() => {
        exportRafRef.current = null;
        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        let result;
        try {
          const activeRefs = svgRefs.current.slice(0, pageCount);
          result = exportSvgStream(activeRefs, {
            pageSize: activePaper.id,
            widthPt: activePaper.widthPt,
            heightPt: activePaper.heightPt,
            filename,
            isProTheme,
            requestId,
          });
        } catch {
          finishExport({
            tone: 'error',
            title: 'PDF export failed',
            detail: 'Unable to serialize vector sheets for export. Please try again.',
          });
          return;
        }

        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        if (result.pageCount === 0) {
          finishExport({
            tone: 'error',
            title: 'No printable vector sheets found',
            detail: 'Unable to serialize SVG stream from the preview stage.',
          });
          return;
        }

        const sizeLabel = formatBytes(result.totalBytes);
        const proFlag = isProTheme ? 'Pro theme' : 'Free theme';
        const pageWord = result.pageCount === 1 ? 'page' : 'pages';

        const shouldUseDevPdfDownload =
          import.meta.env.DEV &&
          (result.mode === 'standalone' ||
            (result.mode === 'iframe' && !hasReceivedHostInit()));

        if (import.meta.env.DEV && shouldUseDevPdfDownload) {
          void (async () => {
            try {
              const { exportDevVectorPdf } = await import('./utils/devPdfExport');
              const pdfResult = await exportDevVectorPdf(result.payload);
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'success',
                title: 'Vector PDF downloaded',
                detail: `${pdfResult.filename} · ${pdfResult.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${formatBytes(pdfResult.pdfBytes)}`,
              });
            } catch {
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'error',
                title: 'PDF export failed',
                detail: 'Unable to compile your vector PDF in dev mode. Please try again.',
              });
            }
          })();
          return;
        }

        if (result.mode === 'standalone') {
          const completeStandalone = () => {
            finishExport({
              tone: 'success',
              title: 'Vector SVG stream generated',
              detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${proFlag} · ${sizeLabel}`,
            });
          };

          const handleAfterPrint = () => {
            completeStandalone();
          };
          window.addEventListener('afterprint', handleAfterPrint, { once: true });
          afterPrintCleanupRef.current = () => {
            window.removeEventListener('afterprint', handleAfterPrint);
          };

          if (typeof window.print === 'function') {
            window.print();
          }

          exportTimerRef.current = window.setTimeout(() => {
            completeStandalone();
          }, 500);
          return;
        }

        const bridgeTitle =
          result.mode === 'iframe'
            ? 'Sent to PrintReady host'
            : result.mode === 'android'
              ? 'Sent to Android print bridge'
              : 'Sent to iOS print bridge';

        exportTimerRef.current = window.setTimeout(() => {
          finishExport({
            tone: 'info',
            title: bridgeTitle,
            detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${sizeLabel}`,
          });
        }, EXPORT_FALLBACK_TIMEOUT_MS);
      });
    });
  };

  const headerActions = (
    <>
      <span className="text-xs font-medium text-slate-500 sm:hidden">Paper Size</span>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {showDevTierToggle ? (
          <div
            role="group"
            aria-label="Simulate host tier"
            className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
          >
            {(['free', 'pro'] as const).map((tierValue) => {
              const active = effectiveTier === tierValue;
              return (
                <button
                  key={tierValue}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDevTierOverride(tierValue)}
                  className={`min-h-[28px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tierValue}
                </button>
              );
            })}
          </div>
        ) : null}

        <div
          role="group"
          aria-label="Paper size"
          className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
        >
          {(['letter', 'a4'] as PaperSize[]).map((sizeKey) => {
            const cfg = PAPER_CONFIGS[sizeKey];
            const isSelected = paperSize === sizeKey;
            return (
              <button
                key={sizeKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFormField('paperSize', sizeKey)}
                className={`min-h-[28px] sm:min-h-[30px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  const primaryAction = (
    <button
      type="button"
      onClick={handleExport}
      disabled={isExporting}
      aria-busy={isExporting}
      className="w-full lg:w-auto lg:min-w-[204px] min-h-[42px] lg:min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:bg-slate-950 disabled:bg-slate-900/75 disabled:text-white/90 disabled:hover:bg-slate-900/75 disabled:cursor-not-allowed shadow-xs transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
    >
      {isExporting ? (
        <Loader2 className="w-4 h-4 text-slate-200 shrink-0 animate-spin" aria-hidden="true" />
      ) : showProLock ? (
        <Lock className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4 text-slate-200 shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">
        {isExporting ? 'Generating PDF...' : 'Download Vector PDF'}
      </span>
    </button>
  );

  const controls = (
    <>
      {/* 1. Flyer Header & Banner */}
      <section aria-labelledby="section-header" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-header" className="text-xs font-semibold text-slate-900">
            1. Flyer Header &amp; Banner
          </h2>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
          >
            Reset
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="menu-title" className="text-xs font-medium text-slate-700">
              Menu Title
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {title.length}/36
            </span>
          </div>
          <input
            id="menu-title"
            type="text"
            value={title}
            maxLength={36}
            onChange={(e) => updateFormField('title', e.target.value)}
            placeholder="Snack Menu"
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="banner-text" className="text-xs font-medium text-slate-700">
              Bottom Callout Banner
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {bannerText.length}/52
            </span>
          </div>
          <input
            id="banner-text"
            type="text"
            value={bannerText}
            maxLength={52}
            onChange={(e) => updateFormField('bannerText', e.target.value)}
            placeholder="GRAB YOUR FAVORITE SNACK NOW!"
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
          <p className="text-[11px] text-slate-500">
            Leave blank to hide the rounded bottom banner.
          </p>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 2. Menu Items */}
      <section aria-labelledby="section-items" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-items" className="text-xs font-semibold text-slate-900">
            2. Menu Items
          </h2>
          <span className="text-[11px] text-slate-500 font-mono font-tabular whitespace-nowrap">
            {items.length}/{MAX_ITEMS} items
          </span>
        </div>

        <div className="space-y-2">
          {items.map((item, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === items.length - 1;
            const canRemove = items.length > MIN_ITEMS;
            const rowLabel = String(idx + 1).padStart(2, '0');

            return (
              <div
                key={item.id}
                className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2"
              >
                <div className="flex items-center gap-1.5">
                  <span className="w-5 text-[11px] font-mono font-tabular text-slate-400 shrink-0 text-center">
                    {rowLabel}
                  </span>
                  <input
                    type="text"
                    value={item.name}
                    maxLength={34}
                    aria-label={`Item ${idx + 1} name`}
                    onChange={(e) => handleItemChange(item.id, 'name', e.target.value)}
                    placeholder="Snack name"
                    className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1.5 text-base lg:text-sm text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 hover:border-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
                  />
                  <input
                    type="text"
                    value={item.price}
                    maxLength={12}
                    aria-label={`Item ${idx + 1} price`}
                    onChange={(e) => handleItemChange(item.id, 'price', e.target.value)}
                    placeholder="$5"
                    className="w-[74px] sm:w-[80px] shrink-0 min-h-[38px] px-2 py-1.5 text-base lg:text-sm text-right font-medium font-tabular text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 hover:border-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
                  />
                </div>

                <div className="flex items-center gap-1.5 pl-6">
                  <input
                    type="text"
                    value={item.note}
                    maxLength={48}
                    aria-label={`Item ${idx + 1} short note`}
                    onChange={(e) => handleItemChange(item.id, 'note', e.target.value)}
                    placeholder="Optional note (e.g., Fresh baked, nut-free)"
                    className="flex-1 min-w-0 min-h-[34px] px-2.5 py-1 text-base lg:text-xs text-slate-700 bg-white border border-slate-200 rounded-lg placeholder:text-slate-400 hover:border-slate-300 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
                  />
                  <div className="inline-flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={isFirst}
                      onClick={() => handleMoveItem(idx, -1)}
                      aria-label={`Move item ${idx + 1} up`}
                      className="w-7 h-7 rounded-md inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
                    >
                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={isLast}
                      onClick={() => handleMoveItem(idx, 1)}
                      aria-label={`Move item ${idx + 1} down`}
                      className="w-7 h-7 rounded-md inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
                    >
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={!canRemove}
                      onClick={() => handleRemoveItem(item.id)}
                      aria-label={`Remove item ${idx + 1}`}
                      className="w-7 h-7 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          disabled={items.length >= MAX_ITEMS}
          onClick={handleAddItem}
          className="w-full min-h-[38px] px-3 py-2 rounded-xl border border-dashed border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:border-slate-900 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-45 disabled:hover:border-slate-300 disabled:hover:text-slate-700 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {items.length >= MAX_ITEMS
              ? `Maximum ${MAX_ITEMS} items reached`
              : 'Add Snack Item'}
          </span>
        </button>
      </section>

      <div className="border-t border-slate-100" />

      {/* 3. Layout & Artwork */}
      <section aria-labelledby="section-layout" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-layout" className="text-xs font-semibold text-slate-900">
            3. Layout &amp; Artwork
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            100% vector
          </span>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">Sheet Layout</span>
          <div
            role="group"
            aria-label="Sheet layout"
            className="grid grid-cols-2 gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
          >
            {LAYOUT_OPTIONS.map((option) => {
              const isSelected = layoutMode === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => updateFormField('layoutMode', option.id)}
                  className={`min-h-[34px] px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">
            Illustration Set
          </span>
          <div
            role="group"
            aria-label="Illustration set"
            className="grid grid-cols-3 gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
          >
            {ILLUSTRATION_OPTIONS.map((option) => {
              const isSelected = illustrationSet === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => updateFormField('illustrationSet', option.id)}
                  className={`min-h-[34px] px-2 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap truncate transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 4. Print Themes */}
      <section aria-labelledby="section-theme" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-theme" className="text-xs font-semibold text-slate-900">
            4. Print Themes
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Live preview
          </span>
        </div>

        <div role="radiogroup" aria-label="Print theme" className="space-y-2.5">
          {THEME_OPTIONS.map((option) => {
            const isSelected = themeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateFormField('themeId', option.id)}
                className={`w-full p-3 rounded-xl border-2 text-left transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                {/* Left Swatch Preview Tile */}
                <div
                  className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-1">
                    {option.swatchClasses.map((bgClass, idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-5 rounded-xs border border-slate-900/10 block ${bgClass}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      {option.name}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        option.isPro ? 'text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      {option.isPro ? 'Pro' : 'Free'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );

  const proNotice = showProLock ? (
    <div className="bg-amber-50/90 border-b border-amber-200/90 px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-950">
      <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
      <p className="leading-snug min-w-0">
        <span className="font-semibold">Pro Theme</span>
        <span aria-hidden="true" className="mx-1.5 text-amber-400">
          ·
        </span>
        <span>Free to preview, Pro required to download.</span>
      </p>
    </div>
  ) : undefined;

  const printGuide = (
    <section
      aria-labelledby="print-guide-heading"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-xs text-slate-600"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <h2 id="print-guide-heading" className="text-sm font-semibold text-slate-900">
          Print &amp; Paper Guide
        </h2>
        <span className="text-[11px] text-slate-500 font-tabular">
          Recommended · 28–65 lb (105–176 gsm) matte paper or cardstock
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 leading-relaxed">
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            1. Print at 100% / Actual Size
          </strong>
          Disable &ldquo;Fit to Page&rdquo; or &ldquo;Shrink to Fit&rdquo; so the checkerboard
          bands, 36 pt safe margins, and 2-up cut guide align cleanly.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            2. Matte Cardstock for Counters
          </strong>
          Print 1-Up posters on 65 lb cardstock for tabletop frames or concession easels, or use
          standard 28 lb matte paper for handout menus.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            3. Clean 2-Up Trimming
          </strong>
          In 2-Up Handouts mode, make one straight cut along the centered dashed scissor guide to
          produce two identical half-page snack flyers.
        </div>
      </div>
    </section>
  );

  return (
    <WorkspaceLayout
      toolTitle="Illustrated Snack Menu Flyer Maker"
      toolSubtitle="Customize menu items, prices, illustrations, layout & themes"
      paper={paper}
      pageCount={pageCount}
      controls={controls}
      headerActions={headerActions}
      primaryAction={primaryAction}
      proNotice={proNotice}
      printGuide={printGuide}
      toast={toast}
      onDismissToast={dismissToast}
      renderPreview={(sheetWidthClass) => (
        <SnackMenuCanvas
          title={title}
          bannerText={bannerText}
          items={items}
          layoutMode={layoutMode}
          illustrationSet={illustrationSet}
          paper={paper}
          themeId={themeId}
          hostTier={effectiveTier}
          sheetWidthClass={sheetWidthClass}
          onRegisterSvg={handleRegisterSvg}
        />
      )}
    />
  );
}
