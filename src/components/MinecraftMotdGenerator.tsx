import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  MOTD_COLORS,
  MOTD_FORMAT_CODES,
  centerMotdLine,
  formatForLegacy,
  formatForMiniMessage,
  formatForServerProperties,
  parseMotdToSegments,
  type MotdColorLabelKey,
  type MotdSegment,
} from '../utils/motdFormatter';
import { trackGoal } from '../utils/analytics';

export interface MotdPresetTranslations {
  name: string;
  line1: string;
  line2: string;
}

export interface MinecraftMotdGeneratorTranslations {
  title: string;
  description: string;
  preview: {
    label: string;
    serverName: string;
    players: string;
  };
  inputs: {
    line1: string;
    line2: string;
    line1Placeholder: string;
    line2Placeholder: string;
  };
  toolbar: {
    colors: string;
    format: string;
    bold: string;
    italic: string;
    underline: string;
    strikethrough: string;
    reset: string;
    center: string;
    centerHint: string;
    resetHint: string;
    clear: string;
  };
  presets: {
    label: string;
    survival: MotdPresetTranslations;
    anarchy: MotdPresetTranslations;
    maintenance: MotdPresetTranslations;
  };
  colors: Record<MotdColorLabelKey, string>;
  output: {
    title: string;
    tabs: {
      properties: string;
      legacy: string;
      minimessage: string;
    };
    copy: string;
    copied: string;
    copyFailed: string;
    hints: {
      properties: string;
      legacy: string;
      minimessage: string;
    };
  };
}

export interface MinecraftMotdGeneratorProps {
  lang: 'en' | 'ru';
  translations: MinecraftMotdGeneratorTranslations;
}

type OutputFormat = 'properties' | 'legacy' | 'minimessage';
type InputField = 'line1' | 'line2';
type ActionStatus = 'copied' | 'copyFailed' | null;

const STATUS_DURATION_MS = 2000;

const PRESET_KEYS = ['survival', 'anarchy', 'maintenance'] as const;

const FORMAT_TABS: readonly { id: OutputFormat; labelKey: 'properties' | 'legacy' | 'minimessage' }[] = [
  { id: 'properties', labelKey: 'properties' },
  { id: 'legacy', labelKey: 'legacy' },
  { id: 'minimessage', labelKey: 'minimessage' },
];

const formatControlClassName =
  'text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500';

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

function CenterIcon() {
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
      <path d="M4 6h16" />
      <path d="M7 12h10" />
      <path d="M4 18h16" />
    </svg>
  );
}

function TrashIcon() {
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
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

/** Crisp 16x16 pixel-art grass block used as the server icon placeholder. */
function ServerIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="h-14 w-14 shrink-0 rounded-md border border-white/[0.10] sm:h-16 sm:w-16"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="16" height="16" fill="#6b4a2f" />
      <rect x="2" y="7" width="2" height="2" fill="#7d5838" />
      <rect x="6" y="9" width="2" height="2" fill="#8a6240" />
      <rect x="11" y="8" width="2" height="2" fill="#7d5838" />
      <rect x="1" y="12" width="2" height="2" fill="#543821" />
      <rect x="5" y="13" width="3" height="2" fill="#543821" />
      <rect x="10" y="12" width="2" height="2" fill="#8a6240" />
      <rect x="13" y="14" width="2" height="2" fill="#543821" />
      <rect x="8" y="14" width="2" height="1" fill="#7d5838" />
      <rect x="0" y="0" width="16" height="5" fill="#10b981" />
      <rect x="0" y="5" width="2" height="2" fill="#10b981" />
      <rect x="3" y="5" width="3" height="1" fill="#10b981" />
      <rect x="8" y="5" width="2" height="2" fill="#10b981" />
      <rect x="12" y="5" width="4" height="1" fill="#10b981" />
      <rect x="1" y="1" width="3" height="1" fill="#34d399" />
      <rect x="7" y="2" width="2" height="1" fill="#34d399" />
      <rect x="12" y="1" width="2" height="1" fill="#34d399" />
      <rect x="4" y="3" width="3" height="1" fill="#059669" />
      <rect x="9" y="4" width="4" height="1" fill="#059669" />
      <rect x="14" y="3" width="2" height="2" fill="#059669" />
    </svg>
  );
}

function SignalBars() {
  return (
    <svg
      viewBox="0 0 24 16"
      shapeRendering="crispEdges"
      className="h-4 w-6 text-mc"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect x="0" y="12" width="3" height="4" />
      <rect x="5" y="9" width="3" height="7" />
      <rect x="10" y="6" width="3" height="10" />
      <rect x="15" y="3" width="3" height="13" />
      <rect x="20" y="0" width="3" height="16" />
    </svg>
  );
}

function MotdLine({ segments }: { segments: MotdSegment[] }) {
  return (
    <>
      {segments.map((segment, index) => {
        const decorations = [
          segment.underline ? 'underline' : null,
          segment.strikethrough ? 'line-through' : null,
        ].filter(Boolean);

        return (
          <span
            key={index}
            style={{
              color: segment.color,
              fontWeight: segment.bold ? 700 : 400,
              fontStyle: segment.italic ? 'italic' : 'normal',
              textDecoration: decorations.length > 0 ? decorations.join(' ') : 'none',
            }}
          >
            {segment.text}
          </span>
        );
      })}
    </>
  );
}

export default function MinecraftMotdGenerator({ lang, translations }: MinecraftMotdGeneratorProps) {
  const t = translations;

  const [line1, setLine1] = useState(() => t.presets.survival.line1);
  const [line2, setLine2] = useState(() => t.presets.survival.line2);
  const [activeField, setActiveField] = useState<InputField>('line1');
  const [format, setFormat] = useState<OutputFormat>('properties');
  const [status, setStatus] = useState<ActionStatus>(null);

  const line1Ref = useRef<HTMLInputElement>(null);
  const line2Ref = useRef<HTMLInputElement>(null);
  const statusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearStatusTimer = useCallback(() => {
    if (statusTimer.current !== null) {
      clearTimeout(statusTimer.current);
      statusTimer.current = null;
    }
  }, []);

  useEffect(() => () => clearStatusTimer(), [clearStatusTimer]);

  useEffect(() => {
    clearStatusTimer();
    setStatus(null);
  }, [format, line1, line2, clearStatusTimer]);

  const line1Segments = useMemo(() => parseMotdToSegments(line1), [line1]);
  const line2Segments = useMemo(() => parseMotdToSegments(line2), [line2]);

  const output = useMemo(() => {
    if (format === 'properties') return formatForServerProperties(line1, line2);
    if (format === 'legacy') return formatForLegacy(line1, line2);
    return formatForMiniMessage(line1, line2);
  }, [format, line1, line2]);

  const applyToActiveLine = (
    transform: (value: string, input: HTMLInputElement | null) => { value: string; cursor: number },
  ) => {
    const field = activeField;
    const input = field === 'line1' ? line1Ref.current : line2Ref.current;
    const currentValue = field === 'line1' ? line1 : line2;
    const { value, cursor } = transform(currentValue, input);

    if (field === 'line1') setLine1(value);
    else setLine2(value);

    requestAnimationFrame(() => {
      const target = field === 'line1' ? line1Ref.current : line2Ref.current;
      if (!target) return;
      target.focus();
      target.setSelectionRange(cursor, cursor);
    });
  };

  /** Inserts a code at the caret of the active input, or appends cleanly. */
  const insertCode = (code: string) => {
    applyToActiveLine((value, input) => {
      const isFocused = input !== null && document.activeElement === input;
      const hasSelection =
        isFocused &&
        typeof input.selectionStart === 'number' &&
        typeof input.selectionEnd === 'number';
      const start = hasSelection ? input.selectionStart ?? value.length : value.length;
      const end = hasSelection ? input.selectionEnd ?? value.length : value.length;

      return {
        value: `${value.slice(0, start)}${code}${value.slice(end)}`,
        cursor: start + code.length,
      };
    });
  };

  const handleCenter = () => {
    applyToActiveLine((value) => {
      const next = centerMotdLine(value);
      return { value: next, cursor: next.length };
    });
  };

  const handleClear = () => {
    setLine1('');
    setLine2('');
    requestAnimationFrame(() => {
      const target = line1Ref.current;
      if (!target) return;
      target.focus();
      target.setSelectionRange(0, 0);
    });
  };

  const applyPreset = (preset: MotdPresetTranslations) => {
    setLine1(preset.line1);
    setLine2(preset.line2);
  };

  const handleCopy = async () => {
    const succeeded = await copyTextToClipboard(output);
    clearStatusTimer();
    setStatus(succeeded ? 'copied' : 'copyFailed');
    if (succeeded) {
      trackGoal('motd_copy', { format });
      trackGoal('tool_copy', { tool: 'minecraft-motd-generator', format });
    }
    statusTimer.current = setTimeout(() => {
      setStatus(null);
      statusTimer.current = null;
    }, STATUS_DURATION_MS);
  };

  const preventBlur = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
  };

  const formatButtons: readonly {
    key: 'bold' | 'italic' | 'underline' | 'strikethrough' | 'reset';
    glyph: string;
    label: string;
    title: string;
    glyphClassName: string;
  }[] = [
    { key: 'bold', glyph: 'B', label: t.toolbar.bold, title: `&l ${t.toolbar.bold}`, glyphClassName: 'font-bold' },
    {
      key: 'italic',
      glyph: 'I',
      label: t.toolbar.italic,
      title: `&o ${t.toolbar.italic}`,
      glyphClassName: 'italic font-semibold',
    },
    {
      key: 'underline',
      glyph: 'U',
      label: t.toolbar.underline,
      title: `&n ${t.toolbar.underline}`,
      glyphClassName: 'underline font-semibold underline-offset-2',
    },
    {
      key: 'strikethrough',
      glyph: 'S',
      label: t.toolbar.strikethrough,
      title: `&m ${t.toolbar.strikethrough}`,
      glyphClassName: 'line-through font-semibold',
    },
    {
      key: 'reset',
      glyph: '&r',
      label: t.toolbar.resetHint,
      title: t.toolbar.resetHint,
      glyphClassName: 'font-medium',
    },
  ];

  const tabClassName = (active: boolean): string =>
    [
      'rounded-md px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none sm:text-xs',
      active
        ? 'bg-[#272b34] text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
        : 'text-gray-400 hover:text-gray-100',
    ].join(' ');

  const copyLabel =
    status === 'copied' ? t.output.copied : status === 'copyFailed' ? t.output.copyFailed : t.output.copy;

  const statusText =
    status === 'copied' ? t.output.copied : status === 'copyFailed' ? t.output.copyFailed : '';

  return (
    <div lang={lang} className="mx-auto max-w-4xl">
      <div className="space-y-5">
        {/* Live Minecraft server list preview */}
        <section
          aria-labelledby="motd-preview-label"
          className="rounded-xl border border-white/[0.10] bg-panel p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h2
              id="motd-preview-label"
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-mc" aria-hidden="true" />
              {t.preview.label}
            </h2>
            <span className="rounded-md border border-white/[0.10] bg-recessed px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-gray-500">
              MOTD
            </span>
          </div>

          <div className="mt-4 flex items-center gap-3 rounded-lg border border-white/[0.10] bg-recessed p-3 sm:gap-4 sm:p-4">
            <ServerIcon />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <p className="truncate text-sm font-semibold text-gray-100 sm:text-[15px]">
                  {t.preview.serverName}
                </p>
                <div className="flex shrink-0 items-center gap-2">
                  <SignalBars />
                  <span className="font-mono text-[11px] tabular-nums text-gray-300 sm:text-xs">
                    {t.preview.players}
                  </span>
                </div>
              </div>
              <div
                className="mt-1 overflow-hidden text-[13px] font-medium leading-[1.45] sm:text-sm"
                style={{ textShadow: '1.5px 1.5px 0 rgba(0, 0, 0, 0.75)' }}
              >
                <div className="min-h-[1.3em] whitespace-pre">
                  <MotdLine segments={line1Segments} />
                </div>
                <div className="min-h-[1.3em] whitespace-pre">
                  <MotdLine segments={line2Segments} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Presets, inputs, and formatting toolbar */}
        <section className="space-y-5 rounded-xl border border-white/[0.10] bg-panel p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`mr-1 ${formatControlClassName}`}>{t.presets.label}</span>
            {PRESET_KEYS.map((presetKey) => {
              const preset = t.presets[presetKey];
              const active = line1 === preset.line1 && line2 === preset.line2;
              return (
                <button
                  key={presetKey}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyPreset(preset)}
                  className={[
                    'rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none',
                    active
                      ? 'border-emerald-400/50 bg-[#272b34] text-emerald-300'
                      : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:text-gray-100',
                  ].join(' ')}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="motd-line-1"
                className="flex items-center gap-2 text-sm font-medium text-gray-300"
              >
                <span
                  className={[
                    'h-1.5 w-1.5 rounded-full transition-colors',
                    activeField === 'line1' ? 'bg-mc' : 'bg-white/20',
                  ].join(' ')}
                  aria-hidden="true"
                />
                {t.inputs.line1}
              </label>
              <input
                id="motd-line-1"
                ref={line1Ref}
                type="text"
                value={line1}
                placeholder={t.inputs.line1Placeholder}
                autoComplete="off"
                spellCheck={false}
                onFocus={() => setActiveField('line1')}
                onChange={(event) => setLine1(event.target.value)}
                className={fieldControlClassName}
              />
            </div>
            <div>
              <label
                htmlFor="motd-line-2"
                className="flex items-center gap-2 text-sm font-medium text-gray-300"
              >
                <span
                  className={[
                    'h-1.5 w-1.5 rounded-full transition-colors',
                    activeField === 'line2' ? 'bg-mc' : 'bg-white/20',
                  ].join(' ')}
                  aria-hidden="true"
                />
                {t.inputs.line2}
              </label>
              <input
                id="motd-line-2"
                ref={line2Ref}
                type="text"
                value={line2}
                placeholder={t.inputs.line2Placeholder}
                autoComplete="off"
                spellCheck={false}
                onFocus={() => setActiveField('line2')}
                onChange={(event) => setLine2(event.target.value)}
                className={fieldControlClassName}
              />
            </div>
          </div>

          <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-3 sm:p-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <div className="flex items-center gap-2.5">
                <span className={formatControlClassName}>{t.toolbar.colors}</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {MOTD_COLORS.map((color) => {
                    const colorName = t.colors[color.labelKey];
                    return (
                      <button
                        key={color.code}
                        type="button"
                        onMouseDown={preventBlur}
                        onClick={() => insertCode(`&${color.code}`)}
                        aria-label={`&${color.code} ${colorName}`}
                        title={`&${color.code} ${colorName}`}
                        className="h-6 w-6 rounded-md border border-white/[0.18] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-transform duration-150 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 motion-reduce:transform-none motion-reduce:transition-none"
                        style={{ backgroundColor: color.hex }}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span className={formatControlClassName}>{t.toolbar.format}</span>
                <div className="flex items-center gap-1.5">
                  {formatButtons.map((button) => (
                    <button
                      key={button.key}
                      type="button"
                      onMouseDown={preventBlur}
                      onClick={() => insertCode(`&${MOTD_FORMAT_CODES[button.key]}`)}
                      aria-label={button.label}
                      title={button.title}
                      className={`inline-flex h-8 min-w-8 items-center justify-center rounded-md border border-white/[0.10] bg-[#272b34] px-2 font-mono text-xs text-gray-200 transition-colors hover:border-white/[0.18] hover:text-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none ${button.glyphClassName}`}
                    >
                      {button.glyph}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ml-auto flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onMouseDown={preventBlur}
                  onClick={handleCenter}
                  title={t.toolbar.centerHint}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-3 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-mc/40 hover:text-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none"
                >
                  <CenterIcon />
                  {t.toolbar.center}
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={line1.length === 0 && line2.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-3 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-white/[0.10] disabled:hover:text-gray-200 motion-reduce:transition-none"
                >
                  <TrashIcon />
                  {t.toolbar.clear}
                </button>
              </div>
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-gray-500">
              {t.toolbar.centerHint}
            </p>
          </div>
        </section>

        {/* Recessed terminal output block */}
        <section
          aria-labelledby="motd-output-title"
          className="overflow-hidden rounded-xl border border-white/[0.10] bg-recessed shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
        >
          <h2 id="motd-output-title" className="sr-only">
            {t.output.title}
          </h2>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#191c23] px-3 py-2.5 sm:px-4">
            <div
              role="tablist"
              aria-label={t.output.title}
              className="flex flex-wrap gap-1 rounded-lg border border-white/[0.10] bg-recessed p-0.5"
            >
              {FORMAT_TABS.map((tab) => {
                const active = format === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`motd-tab-${tab.id}`}
                    aria-selected={active}
                    aria-controls="motd-output-panel"
                    onClick={() => setFormat(tab.id)}
                    className={tabClassName(active)}
                  >
                    {t.output.tabs[tab.labelKey]}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className={[
                'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none',
                status === 'copied'
                  ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300'
                  : 'border-white/[0.10] bg-[#272b34] text-gray-200 hover:border-white/[0.18] hover:text-gray-100',
              ].join(' ')}
            >
              {status === 'copied' ? <CheckIcon /> : <CopyIcon />}
              {copyLabel}
            </button>
          </div>

          <pre
            id="motd-output-panel"
            role="tabpanel"
            aria-labelledby={`motd-tab-${format}`}
            className="min-h-[5rem] select-all overflow-x-auto whitespace-pre-wrap break-all p-4 font-mono text-xs leading-relaxed text-gray-200 sm:text-sm"
          >
            <code>{output}</code>
          </pre>

          <div className="flex flex-col gap-1 border-t border-white/[0.08] bg-[#1a1d24] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <p className="text-[11px] leading-relaxed text-gray-500">{t.output.hints[format]}</p>
            <code className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-gray-600">
              {t.output.title}
            </code>
          </div>

          <p role="status" aria-live="polite" className="sr-only">
            {statusText}
          </p>
        </section>
      </div>
    </div>
  );
}
