import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  MINECRAFT_COLORS,
  MINECRAFT_FORMAT_CODES,
  formatGradientAmpHex,
  formatGradientMiniMessage,
  formatGradientSectionHex,
  formatGradientSpigotHex,
  interpolateGradient,
  normalizeHexColor,
  type GradientOutputFormat,
  type GradientStyles,
} from '../utils/minecraftColors';
import { trackGoal } from '../utils/analytics';

type StyleKey = 'bold' | 'italic' | 'underline' | 'strikethrough';

export interface MinecraftColorToolTranslations {
  title: string;
  description: string;
  gradient: {
    eyebrow: string;
    preview: string;
    textLabel: string;
    textPlaceholder: string;
    stopsLabel: string;
    stop1: string;
    stop2: string;
    stop3: string;
    addStop: string;
    removeStop: string;
    presetsLabel: string;
    presets: Record<'emerald' | 'sunset' | 'cyber' | 'gold' | 'crimson', string>;
    formattingLabel: string;
    bold: string;
    italic: string;
    underline: string;
    strikethrough: string;
    outputTitle: string;
    tabs: Record<GradientOutputFormat, string>;
    copy: string;
    copied: string;
    copyFailed: string;
    hints: Record<GradientOutputFormat, string>;
  };
  table: {
    eyebrow: string;
    title: string;
    description: string;
    colorsTitle: string;
    formatsTitle: string;
    columns: {
      color: string;
      format: string;
      preview: string;
      amp: string;
      section: string;
      motd: string;
      hex: string;
      minimessage: string;
    };
    clickToCopy: string;
    copied: string;
  };
}

export interface MinecraftColorToolProps {
  lang: 'en' | 'ru';
  translations: MinecraftColorToolTranslations;
}

type PresetId = keyof MinecraftColorToolTranslations['gradient']['presets'];
type CopyStatus = 'copied' | 'copyFailed' | null;

interface GradientPreset {
  id: PresetId;
  stops: readonly string[];
}

const GRADIENT_PRESETS: readonly GradientPreset[] = [
  { id: 'emerald', stops: ['#10B981', '#A7F3D0'] },
  { id: 'sunset', stops: ['#F97316', '#F43F5E'] },
  { id: 'cyber', stops: ['#06B6D4', '#8B5CF6', '#EC4899'] },
  { id: 'gold', stops: ['#F59E0B', '#FDE68A'] },
  { id: 'crimson', stops: ['#B91C1C', '#FB7185'] },
];

const DEFAULT_STOPS: readonly string[] = ['#10B981', '#A7F3D0'];
const THIRD_STOP_DEFAULT = '#38BDF8';

const OUTPUT_TABS: readonly { id: GradientOutputFormat; labelKey: GradientOutputFormat }[] = [
  { id: 'minimessage', labelKey: 'minimessage' },
  { id: 'ampHex', labelKey: 'ampHex' },
  { id: 'spigot', labelKey: 'spigot' },
  { id: 'section', labelKey: 'section' },
];

const STYLE_TOGGLES: readonly { key: StyleKey; glyph: string; glyphClassName: string }[] = [
  { key: 'bold', glyph: 'B', glyphClassName: 'font-bold' },
  { key: 'italic', glyph: 'I', glyphClassName: 'italic font-semibold' },
  { key: 'underline', glyph: 'U', glyphClassName: 'underline font-semibold underline-offset-2' },
  { key: 'strikethrough', glyph: 'S', glyphClassName: 'line-through font-semibold' },
];

const STATUS_DURATION_MS = 2000;
const CELL_FEEDBACK_MS = 1400;

const fieldControlClassName =
  'mt-2 w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 font-mono text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-emerald-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none';

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the legacy copy path below.
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const succeeded = document.execCommand('copy');
    document.body.removeChild(textarea);
    return succeeded;
  } catch {
    return false;
  }
}

function isDarkColor(hex: string): boolean {
  const normalized = normalizeHexColor(hex);
  if (!normalized) return false;
  const value = Number.parseInt(normalized.slice(1), 16);
  const r = (value >> 16) & 0xff;
  const g = (value >> 8) & 0xff;
  const b = value & 0xff;
  return 0.299 * r + 0.587 * g + 0.114 * b < 96;
}

function cellKey(rowKey: string, column: string, value: string): string {
  return `${rowKey}:${column}:${value}`;
}

function CopyIcon() {
  return (
    <svg
      className="h-3.5 w-3.5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      className="h-3.5 w-3.5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 12 5 5L20 7" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      className="h-3 w-3"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

function MinusIcon() {
  return (
    <svg
      className="h-3 w-3"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
    </svg>
  );
}

interface CodePillProps {
  value: string;
  active: boolean;
  title: string;
  onCopy: (value: string) => void;
}

function CodePill({ value, active, title, onCopy }: CodePillProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={() => onCopy(value)}
      className={[
        'inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[11px] font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none',
        active
          ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300'
          : 'border-white/[0.10] bg-recessed text-gray-200 hover:border-white/[0.18] hover:text-gray-100',
      ].join(' ')}
    >
      {active && <CheckIcon />}
      <span>{value}</span>
    </button>
  );
}

function FormatPreview({ code }: { code: string }) {
  if (code === 'k') {
    return (
      <span className="font-mono text-sm text-gray-400 blur-[0.6px]" aria-hidden="true">
        Aa
      </span>
    );
  }
  if (code === 'r') {
    return (
      <span className="font-mono text-sm text-gray-500" aria-hidden="true">
        Aa
      </span>
    );
  }

  const style: CSSProperties = {};
  if (code === 'l') style.fontWeight = 700;
  else if (code === 'o') style.fontStyle = 'italic';
  else if (code === 'n') style.textDecoration = 'underline';
  else if (code === 'm') style.textDecoration = 'line-through';

  return (
    <span className="font-mono text-sm text-gray-200" style={style} aria-hidden="true">
      Aa
    </span>
  );
}

export default function MinecraftColorTool({ lang, translations }: MinecraftColorToolProps) {
  const t = translations;

  const [text, setText] = useState('SrvCraft Network');
  const [stops, setStops] = useState<string[]>(() => [...DEFAULT_STOPS]);
  const [styles, setStyles] = useState<Required<GradientStyles>>({
    bold: false,
    italic: false,
    underline: false,
    strikethrough: false,
  });
  const [format, setFormat] = useState<GradientOutputFormat>('minimessage');
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const [copiedCell, setCopiedCell] = useState<string | null>(null);

  const outputTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cellTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearOutputTimer = useCallback(() => {
    if (outputTimer.current !== null) {
      clearTimeout(outputTimer.current);
      outputTimer.current = null;
    }
  }, []);

  const clearCellTimer = useCallback(() => {
    if (cellTimer.current !== null) {
      clearTimeout(cellTimer.current);
      cellTimer.current = null;
    }
  }, []);

  useEffect(
    () => () => {
      clearOutputTimer();
      clearCellTimer();
    },
    [clearOutputTimer, clearCellTimer],
  );

  useEffect(() => {
    clearOutputTimer();
    setCopyStatus(null);
  }, [format, clearOutputTimer]);

  const previewChars = useMemo(() => interpolateGradient(text, stops), [text, stops]);

  const output = useMemo(() => {
    switch (format) {
      case 'minimessage':
        return formatGradientMiniMessage(text, stops, styles);
      case 'ampHex':
        return formatGradientAmpHex(text, stops, styles);
      case 'spigot':
        return formatGradientSpigotHex(text, stops, styles);
      case 'section':
        return formatGradientSectionHex(text, stops, styles);
    }
  }, [format, text, stops, styles]);

  const decoration = [
    styles.underline ? 'underline' : null,
    styles.strikethrough ? 'line-through' : null,
  ]
    .filter(Boolean)
    .join(' ');

  const previewStyle: CSSProperties = {
    textShadow: '2px 2px 0 rgba(0, 0, 0, 0.75)',
    fontWeight: styles.bold ? 700 : 400,
    fontStyle: styles.italic ? 'italic' : 'normal',
    textDecoration: decoration.length > 0 ? decoration : 'none',
  };

  const stopLabels = [t.gradient.stop1, t.gradient.stop2, t.gradient.stop3];

  const updateStop = (index: number, value: string) => {
    setStops((current) => current.map((entry, i) => (i === index ? value : entry)));
  };

  const commitStop = (index: number) => {
    setStops((current) =>
      current.map((entry, i) => (i === index ? (normalizeHexColor(entry) ?? entry) : entry)),
    );
  };

  const toggleThirdStop = () => {
    setStops((current) =>
      current.length >= 3 ? current.slice(0, 2) : [...current, THIRD_STOP_DEFAULT],
    );
  };

  const toggleStyle = (key: StyleKey) => {
    setStyles((current) => ({ ...current, [key]: !current[key] }));
  };

  const isPresetActive = (preset: GradientPreset): boolean =>
    stops.length === preset.stops.length &&
    stops.every(
      (stop, index) => normalizeHexColor(stop) === normalizeHexColor(preset.stops[index] ?? ''),
    );

  const handleCopyOutput = async () => {
    const succeeded = await copyTextToClipboard(output);
    clearOutputTimer();
    setCopyStatus(succeeded ? 'copied' : 'copyFailed');
    if (succeeded) {
      trackGoal('gradient_copy', { format });
      trackGoal('tool_copy', { tool: 'minecraft-color-codes', format });
    }
    outputTimer.current = setTimeout(() => {
      setCopyStatus(null);
      outputTimer.current = null;
    }, STATUS_DURATION_MS);
  };

  const handleCopyCell = async (key: string, value: string) => {
    const succeeded = await copyTextToClipboard(value);
    if (!succeeded) return;
    trackGoal('color_code_copy');
    trackGoal('tool_copy', { tool: 'minecraft-color-codes', target: 'table' });
    clearCellTimer();
    setCopiedCell(key);
    cellTimer.current = setTimeout(() => {
      setCopiedCell(null);
      cellTimer.current = null;
    }, CELL_FEEDBACK_MS);
  };

  const renderCodeCell = (rowKey: string, column: string, value: string) => {
    const key = cellKey(rowKey, column, value);
    return (
      <td className="whitespace-nowrap px-3 py-2">
        <CodePill
          value={value}
          active={copiedCell === key}
          title={t.table.clickToCopy}
          onCopy={(copiedValue) => {
            void handleCopyCell(key, copiedValue);
          }}
        />
      </td>
    );
  };

  const tabClassName = (active: boolean): string =>
    [
      'whitespace-nowrap rounded-md px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none',
      active
        ? 'bg-[#272b34] text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
        : 'text-gray-400 hover:text-gray-100',
    ].join(' ');

  const copyButtonLabel =
    copyStatus === 'copied'
      ? t.gradient.copied
      : copyStatus === 'copyFailed'
        ? t.gradient.copyFailed
        : t.gradient.copy;

  const copyStatusText =
    copyStatus === 'copied'
      ? t.gradient.copied
      : copyStatus === 'copyFailed'
        ? t.gradient.copyFailed
        : '';

  return (
    <div lang={lang} className="mx-auto max-w-4xl">
      <div className="space-y-5">
        {/* Section 1: HEX gradient generator */}
        <section
          aria-labelledby="gradient-controls-title"
          className="rounded-xl border border-white/[0.10] bg-panel p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h2
              id="gradient-controls-title"
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-mc" aria-hidden="true" />
              {t.gradient.eyebrow}
            </h2>
            <span className="rounded-md border border-white/[0.10] bg-recessed px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-gray-500">
              RGB
            </span>
          </div>

          {/* Recessed live preview banner */}
          <div className="mt-4 rounded-lg border border-white/[0.10] bg-recessed p-4 sm:p-5">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-gray-500">
              {t.gradient.preview}
            </span>
            <div className="mt-3 flex min-h-[2.5rem] items-center overflow-x-auto">
              <p
                className="whitespace-pre-wrap break-words font-mono text-xl font-medium leading-relaxed tracking-wide text-gray-100 sm:text-2xl"
                style={previewStyle}
              >
                {previewChars.map((entry, index) => (
                  <span key={`${index}-${entry.hex}`} style={{ color: entry.hex }}>
                    {entry.char}
                  </span>
                ))}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="gradient-text"
              className="text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500"
            >
              {t.gradient.textLabel}
            </label>
            <input
              id="gradient-text"
              type="text"
              value={text}
              placeholder={t.gradient.textPlaceholder}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => setText(event.target.value)}
              className={fieldControlClassName}
            />
          </div>

          {/* Color stops */}
          <div className="mt-4 rounded-lg border border-white/[0.10] bg-[#16181d] p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500">
                {t.gradient.stopsLabel}
              </span>
              <button
                type="button"
                onClick={toggleThirdStop}
                aria-pressed={stops.length >= 3}
                className={[
                  'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none',
                  stops.length >= 3
                    ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300'
                    : 'border-white/[0.10] bg-[#272b34] text-gray-300 hover:border-white/[0.18] hover:text-gray-100',
                ].join(' ')}
              >
                {stops.length >= 3 ? <MinusIcon /> : <PlusIcon />}
                {stops.length >= 3 ? t.gradient.removeStop : t.gradient.addStop}
              </button>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {stops.map((stop, index) => {
                const label = stopLabels[index] ?? t.gradient.stop1;
                const normalized = normalizeHexColor(stop);
                return (
                  <div key={index} className="flex items-center gap-2">
                    <input
                      type="color"
                      value={normalized ? normalized.toLowerCase() : '#000000'}
                      onChange={(event) => updateStop(index, event.target.value.toUpperCase())}
                      aria-label={label}
                      className="h-9 w-10 shrink-0 cursor-pointer rounded-md border border-white/[0.10] bg-[#272b34] p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
                    />
                    <div className="min-w-0 flex-1">
                      <label
                        htmlFor={`gradient-stop-${index}`}
                        className="block text-[10px] font-medium uppercase tracking-[0.12em] text-gray-500"
                      >
                        {label}
                      </label>
                      <input
                        id={`gradient-stop-${index}`}
                        type="text"
                        value={stop}
                        maxLength={7}
                        placeholder="#10B981"
                        autoComplete="off"
                        spellCheck={false}
                        aria-invalid={normalized === null}
                        onChange={(event) => updateStop(index, event.target.value)}
                        onBlur={() => commitStop(index)}
                        className={[
                          'mt-1 w-full rounded-md border bg-[#1e2128] px-2 py-1 font-mono text-xs uppercase text-gray-100 transition-colors placeholder:text-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none',
                          normalized === null
                            ? 'border-rose-400/50'
                            : 'border-white/[0.10] focus:border-emerald-400/50',
                        ].join(' ')}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Presets */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500">
                {t.gradient.presetsLabel}
              </span>
              {GRADIENT_PRESETS.map((preset) => {
                const active = isPresetActive(preset);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStops([...preset.stops])}
                    className={[
                      'inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none',
                      active
                        ? 'border-emerald-400/50 bg-[#272b34] text-emerald-300'
                        : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:text-gray-100',
                    ].join(' ')}
                  >
                    <span className="flex items-center -space-x-1" aria-hidden="true">
                      {preset.stops.map((stop) => (
                        <span
                          key={stop}
                          className="h-3 w-3 rounded-full border border-black/40"
                          style={{ backgroundColor: stop }}
                        />
                      ))}
                    </span>
                    {t.gradient.presets[preset.id]}
                  </button>
                );
              })}
            </div>

            {/* Formatting toggles */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500">
                {t.gradient.formattingLabel}
              </span>
              {STYLE_TOGGLES.map((toggle) => {
                const active = styles[toggle.key];
                const label = t.gradient[toggle.key];
                return (
                  <button
                    key={toggle.key}
                    type="button"
                    aria-pressed={active}
                    aria-label={label}
                    title={label}
                    onClick={() => toggleStyle(toggle.key)}
                    className={[
                      'inline-flex h-8 min-w-8 items-center justify-center rounded-md border px-2 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none',
                      toggle.glyphClassName,
                      active
                        ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300'
                        : 'border-white/[0.10] bg-[#272b34] text-gray-300 hover:border-white/[0.18] hover:text-gray-100',
                    ].join(' ')}
                  >
                    {toggle.glyph}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Recessed gradient output block */}
        <section
          aria-labelledby="gradient-output-title"
          className="overflow-hidden rounded-xl border border-white/[0.10] bg-recessed shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
        >
          <h2 id="gradient-output-title" className="sr-only">
            {t.gradient.outputTitle}
          </h2>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#191c23] px-3 py-2.5 sm:px-4">
            <div
              role="tablist"
              aria-label={t.gradient.outputTitle}
              className="flex flex-wrap gap-1 rounded-lg border border-white/[0.10] bg-recessed p-0.5"
            >
              {OUTPUT_TABS.map((tab) => {
                const active = format === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`gradient-tab-${tab.id}`}
                    aria-selected={active}
                    aria-controls="gradient-output-panel"
                    onClick={() => setFormat(tab.id)}
                    className={tabClassName(active)}
                  >
                    {t.gradient.tabs[tab.labelKey]}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                void handleCopyOutput();
              }}
              className={[
                'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none',
                copyStatus === 'copied'
                  ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300'
                  : 'border-white/[0.10] bg-[#272b34] text-gray-200 hover:border-white/[0.18] hover:text-gray-100',
              ].join(' ')}
            >
              {copyStatus === 'copied' ? <CheckIcon /> : <CopyIcon />}
              {copyButtonLabel}
            </button>
          </div>

          <pre
            id="gradient-output-panel"
            role="tabpanel"
            aria-labelledby={`gradient-tab-${format}`}
            className="min-h-[5rem] select-all overflow-x-auto whitespace-pre-wrap break-all p-4 font-mono text-xs leading-relaxed text-gray-200 sm:text-sm"
          >
            <code>{output}</code>
          </pre>

          <div className="flex flex-col gap-1 border-t border-white/[0.08] bg-[#1a1d24] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <p className="text-[11px] leading-relaxed text-gray-500">{t.gradient.hints[format]}</p>
            <code className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-gray-600">
              {t.gradient.outputTitle}
            </code>
          </div>

          <p role="status" aria-live="polite" className="sr-only">
            {copyStatusText}
          </p>
        </section>

        {/* Section 2: Interactive color & formatting codes table */}
        <section
          aria-labelledby="color-table-title"
          className="rounded-xl border border-white/[0.10] bg-panel p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-5"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
            <div>
              <h2
                id="color-table-title"
                className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight text-gray-100 sm:text-xl"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-mc" aria-hidden="true" />
                {t.table.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-gray-400">{t.table.description}</p>
            </div>
            <span className="inline-flex w-fit shrink-0 items-center rounded-md border border-white/[0.10] bg-white/[0.03] px-2 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500">
              {t.table.eyebrow}
            </span>
          </div>

          <div className="mt-5 space-y-5">
            <div>
              <h3 className="text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500">
                {t.table.colorsTitle}
              </h3>
              <div className="mt-2.5 overflow-x-auto rounded-lg border border-white/[0.10] bg-panel">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-white/[0.02] text-[10px] uppercase tracking-[0.12em] text-gray-500">
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        {t.table.columns.color}
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        {t.table.columns.preview}
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        {t.table.columns.amp}
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        {t.table.columns.section}
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        {t.table.columns.motd}
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        {t.table.columns.hex}
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        {t.table.columns.minimessage}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {MINECRAFT_COLORS.map((color) => {
                      const name = lang === 'ru' ? color.nameRu : color.nameEn;
                      return (
                        <tr
                          key={color.code}
                          className="border-t border-white/[0.08] transition-colors hover:bg-white/[0.02] motion-reduce:transition-none"
                        >
                          <th
                            scope="row"
                            className="whitespace-nowrap px-3 py-2 font-medium text-gray-100"
                          >
                            <span className="flex items-center gap-2.5">
                              <span
                                className="h-4 w-4 shrink-0 rounded-sm border border-white/[0.18]"
                                style={{ backgroundColor: color.hex }}
                                aria-hidden="true"
                              />
                              {name}
                            </span>
                          </th>
                          <td className="px-3 py-2">
                            <span
                              className="font-mono text-sm font-semibold"
                              style={{
                                color: color.hex,
                                textShadow: isDarkColor(color.hex)
                                  ? '0 0 1px rgba(255,255,255,0.5)'
                                  : undefined,
                              }}
                              aria-hidden="true"
                            >
                              Aa
                            </span>
                          </td>
                          {renderCodeCell(color.code, 'amp', color.ampCode)}
                          {renderCodeCell(color.code, 'section', color.sectionCode)}
                          {renderCodeCell(color.code, 'motd', color.motdCode)}
                          {renderCodeCell(color.code, 'hex', color.hex)}
                          {renderCodeCell(color.code, 'mm', color.miniMessageTag)}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h3 className="text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500">
                {t.table.formatsTitle}
              </h3>
              <div className="mt-2.5 overflow-x-auto rounded-lg border border-white/[0.10] bg-panel">
                <table className="w-full min-w-[580px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-white/[0.02] text-[10px] uppercase tracking-[0.12em] text-gray-500">
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        {t.table.columns.format}
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        {t.table.columns.preview}
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        {t.table.columns.amp}
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        {t.table.columns.section}
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        {t.table.columns.motd}
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        {t.table.columns.minimessage}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {MINECRAFT_FORMAT_CODES.map((entry) => {
                      const name = lang === 'ru' ? entry.nameRu : entry.nameEn;
                      const rowKey = `format-${entry.code}`;
                      return (
                        <tr
                          key={entry.code}
                          className="border-t border-white/[0.08] transition-colors hover:bg-white/[0.02] motion-reduce:transition-none"
                        >
                          <th
                            scope="row"
                            className="whitespace-nowrap px-3 py-2 font-medium text-gray-100"
                          >
                            <span className="flex items-center gap-2.5">
                              <span
                                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-white/[0.10] bg-[#272b34] font-mono text-[10px] font-semibold text-gray-300"
                                aria-hidden="true"
                              >
                                {entry.code}
                              </span>
                              {name}
                            </span>
                          </th>
                          <td className="px-3 py-2">
                            <FormatPreview code={entry.code} />
                          </td>
                          {renderCodeCell(rowKey, 'amp', entry.ampCode)}
                          {renderCodeCell(rowKey, 'section', entry.sectionCode)}
                          {renderCodeCell(rowKey, 'motd', entry.motdCode)}
                          {renderCodeCell(rowKey, 'mm', entry.miniMessageTag)}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <p role="status" aria-live="polite" className="sr-only">
            {copiedCell ? t.table.copied : ''}
          </p>
        </section>
      </div>
    </div>
  );
}
