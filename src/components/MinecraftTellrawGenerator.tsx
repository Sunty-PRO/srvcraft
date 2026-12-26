import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  MINECRAFT_COLORS,
  normalizeHexColor,
  type MinecraftColorEntry,
} from '../utils/minecraftColors';
import {
  TELLRAW_PRESETS,
  TITLE_PRESETS,
  buildTellrawCommand,
  buildTitleCommands,
  type ClickAction,
  type SyntaxVersion,
  type TellrawPreset,
  type TextSegment,
  type TitleCommandsOptions,
  type TitlePreset,
} from '../utils/tellrawBuilder';
import { trackGoal } from '../utils/analytics';

type ClickActionKey = Exclude<ClickAction, 'none'>;
type StyleKey = 'bold' | 'italic' | 'underlined' | 'strikethrough' | 'obfuscated';
type Mode = 'tellraw' | 'title';
type TargetChoice = '@a' | '@p' | '@s' | '@r' | 'custom';
type CopyStatus = 'copied' | 'copyFailed' | null;

export interface MinecraftTellrawGeneratorTranslations {
  meta: {
    title: string;
    description: string;
  };
  title: string;
  description: string;
  modes: {
    label: string;
    tellraw: string;
    title: string;
  };
  settings: {
    sectionLabel: string;
    targetLabel: string;
    targetHints: {
      all: string;
      nearest: string;
      self: string;
      random: string;
    };
    custom: string;
    customPlaceholder: string;
    syntaxLabel: string;
    syntaxLegacy: string;
    syntaxV1_21_5: string;
    syntaxHints: Record<SyntaxVersion, string>;
    leadingSlash: string;
    leadingSlashHint: string;
    presetsLabel: string;
  };
  presets: {
    serverRestart: string;
    discordLink: string;
    welcomeBanner: string;
  };
  preview: {
    label: string;
    badgeTellraw: string;
    badgeTitle: string;
    emptyChat: string;
    tellrawHint: string;
    titlePlaceholder: string;
    subtitlePlaceholder: string;
    actionbarPlaceholder: string;
  };
  editor: {
    sectionLabel: string;
    segment: string;
    add: string;
    remove: string;
    moveUp: string;
    moveDown: string;
    textLabel: string;
    textPlaceholder: string;
    colorLabel: string;
    hexLabel: string;
    hexPlaceholder: string;
    customColor: string;
    styleLabel: string;
    bold: string;
    italic: string;
    underlined: string;
    strikethrough: string;
    obfuscated: string;
    clickLabel: string;
    clickNone: string;
    clickActions: Record<ClickActionKey, string>;
    clickValueLabel: string;
    clickPlaceholders: Record<ClickActionKey, string>;
    hoverLabel: string;
    hoverPlaceholder: string;
  };
  titleEditor: {
    sectionLabel: string;
    titleLabel: string;
    titlePlaceholder: string;
    subtitleLabel: string;
    subtitlePlaceholder: string;
    actionbarLabel: string;
    actionbarPlaceholder: string;
    includeTimes: string;
    includeTimesHint: string;
    fadeIn: string;
    stay: string;
    fadeOut: string;
    ticksHint: string;
    secondsSuffix: string;
  };
  output: {
    title: string;
    copy: string;
    copied: string;
    copyFailed: string;
    empty: string;
    badges: Record<SyntaxVersion, string>;
  };
  faq: {
    q: string;
    a: string;
  }[];
}

export interface MinecraftTellrawGeneratorProps {
  lang: 'en' | 'ru';
  translations: MinecraftTellrawGeneratorTranslations;
}

interface TitleFields {
  title: TextSegment;
  subtitle: TextSegment;
  actionbar: TextSegment;
}

const STATUS_DURATION_MS = 2000;

const TARGET_CHOICES: readonly {
  choice: Exclude<TargetChoice, 'custom'>;
  hintKey: 'all' | 'nearest' | 'self' | 'random';
}[] = [
  { choice: '@a', hintKey: 'all' },
  { choice: '@p', hintKey: 'nearest' },
  { choice: '@s', hintKey: 'self' },
  { choice: '@r', hintKey: 'random' },
];

const STYLE_TOGGLES: readonly {
  key: StyleKey;
  glyph: string;
  glyphClassName: string;
}[] = [
  { key: 'bold', glyph: 'B', glyphClassName: 'font-bold' },
  { key: 'italic', glyph: 'I', glyphClassName: 'italic font-semibold' },
  { key: 'underlined', glyph: 'U', glyphClassName: 'underline font-semibold underline-offset-2' },
  { key: 'strikethrough', glyph: 'S', glyphClassName: 'line-through font-semibold' },
  { key: 'obfuscated', glyph: 'O', glyphClassName: 'font-semibold blur-[0.4px]' },
];

const CLICK_ACTION_KEYS: readonly ClickActionKey[] = [
  'open_url',
  'run_command',
  'suggest_command',
  'copy_to_clipboard',
];

const COLOR_HEX_BY_NAME = new Map(
  MINECRAFT_COLORS.map((color) => [color.miniMessageName, color.hex] as const),
);

const formatControlClassName = 'text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500';
const fieldControlClassName =
  'mt-2 w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 font-mono text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-emerald-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none';
const selectControlClassName =
  'mt-2 w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 font-mono text-xs text-gray-100 transition-colors focus:border-emerald-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none sm:text-sm';
const iconButtonClassName =
  'inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.10] bg-[#272b34] text-gray-300 transition-colors hover:border-white/[0.18] hover:text-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-white/[0.10] disabled:hover:text-gray-300 motion-reduce:transition-none';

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

function resolveColorHex(color: string): string {
  const trimmed = color.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  const named = COLOR_HEX_BY_NAME.get(trimmed.toLowerCase());
  if (named) return named;
  return '#FFFFFF';
}

function isSwatchActive(color: string, entry: MinecraftColorEntry): boolean {
  const trimmed = color.trim();
  if (trimmed.startsWith('#')) {
    return normalizeHexColor(trimmed) === entry.hex.toUpperCase();
  }
  return trimmed.toLowerCase() === entry.miniMessageName;
}

function segmentTextStyle(segment: TextSegment, shadowPx = 2): CSSProperties {
  const decorations = [
    segment.underlined ? 'underline' : null,
    segment.strikethrough ? 'line-through' : null,
  ]
    .filter(Boolean)
    .join(' ');

  return {
    color: resolveColorHex(segment.color),
    fontWeight: segment.bold ? 700 : 400,
    fontStyle: segment.italic ? 'italic' : 'normal',
    textDecoration: decorations.length > 0 ? decorations : 'none',
    textShadow: `${shadowPx}px ${shadowPx}px 0 rgba(0, 0, 0, 0.8)`,
    filter: segment.obfuscated ? 'blur(0.6px)' : undefined,
  };
}

function hasClickEvent(segment: TextSegment): boolean {
  return Boolean(
    segment.clickAction &&
      segment.clickAction !== 'none' &&
      (segment.clickValue?.trim().length ?? 0) > 0,
  );
}

function hasHoverText(segment: TextSegment): boolean {
  return (segment.hoverText?.trim().length ?? 0) > 0;
}

function isSegmentVisible(segment: TextSegment): boolean {
  return segment.text.length > 0 || hasClickEvent(segment) || hasHoverText(segment);
}

function cloneSegment(segment: TextSegment): TextSegment {
  return { ...segment };
}

function cloneSegments(segments: TextSegment[]): TextSegment[] {
  return segments.map(cloneSegment);
}

function createBlankSegment(id: string): TextSegment {
  return { id, text: '', color: 'white' };
}

function makeFieldSegment(id: string, source?: TextSegment): TextSegment {
  return {
    id,
    text: source?.text ?? '',
    color: source?.color ?? 'white',
    bold: Boolean(source?.bold),
    italic: Boolean(source?.italic),
    underlined: Boolean(source?.underlined),
    strikethrough: Boolean(source?.strikethrough),
    obfuscated: Boolean(source?.obfuscated),
  };
}

function initialTellrawSegments(): TextSegment[] {
  const preset = TELLRAW_PRESETS[0];
  if (!preset) return [createBlankSegment('segment-1')];
  return cloneSegments(preset.segments);
}

function initialTitleFields(): TitleFields {
  const preset = TITLE_PRESETS[0];
  return {
    title: makeFieldSegment('title-field', preset?.title[0]),
    subtitle: makeFieldSegment('subtitle-field', preset?.subtitle[0]),
    actionbar: makeFieldSegment('actionbar-field', preset?.actionbar[0]),
  };
}

function segmentCoreEqual(a: TextSegment, b: TextSegment): boolean {
  return (
    a.text === b.text &&
    a.color.trim().toLowerCase() === b.color.trim().toLowerCase() &&
    Boolean(a.bold) === Boolean(b.bold) &&
    Boolean(a.italic) === Boolean(b.italic) &&
    Boolean(a.underlined) === Boolean(b.underlined) &&
    Boolean(a.strikethrough) === Boolean(b.strikethrough) &&
    Boolean(a.obfuscated) === Boolean(b.obfuscated) &&
    (a.clickAction ?? 'none') === (b.clickAction ?? 'none') &&
    (a.clickValue ?? '') === (b.clickValue ?? '') &&
    (a.hoverText ?? '') === (b.hoverText ?? '')
  );
}

function segmentsMatchPreset(current: TextSegment[], preset: TextSegment[]): boolean {
  if (current.length !== preset.length) return false;
  return current.every((segment, index) => {
    const expected = preset[index];
    return expected !== undefined && segmentCoreEqual(segment, expected);
  });
}

function fieldMatchesSegments(field: TextSegment, preset: TextSegment[]): boolean {
  if (preset.length === 0) {
    return (
      field.text.length === 0 &&
      !field.bold &&
      !field.italic &&
      !field.underlined &&
      !field.strikethrough &&
      !field.obfuscated
    );
  }
  if (preset.length > 1) return false;
  const expected = preset[0];
  return expected !== undefined && segmentCoreEqual(field, expected);
}

function titlePresetActive(
  preset: TitlePreset,
  fields: TitleFields,
  includeTimes: boolean,
  fadeIn: number,
  stay: number,
  fadeOut: number,
): boolean {
  return (
    fieldMatchesSegments(fields.title, preset.title) &&
    fieldMatchesSegments(fields.subtitle, preset.subtitle) &&
    fieldMatchesSegments(fields.actionbar, preset.actionbar) &&
    includeTimes === preset.includeTimes &&
    fadeIn === preset.fadeIn &&
    stay === preset.stay &&
    fadeOut === preset.fadeOut
  );
}

function formatSeconds(ticks: number): string {
  if (!Number.isFinite(ticks)) return '0';
  const rounded = Math.round((ticks / 20) * 100) / 100;
  return String(rounded);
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

function ArrowUpIcon() {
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
      <path d="m6 15 6-6 6 6" />
    </svg>
  );
}

function ArrowDownIcon() {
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
      <path d="m6 9 6 6 6-6" />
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

function LinkIcon() {
  return (
    <svg
      className="ml-0.5 inline-block h-3 w-3 opacity-70"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 13a5 5 0 0 0 7.07 0l2-2a5 5 0 0 0-7.07-7.07l-1 1" />
      <path d="M14 11a5 5 0 0 0-7.07 0l-2 2a5 5 0 0 0 7.07 7.07l1-1" />
    </svg>
  );
}

function PreviewSegment({ segment }: { segment: TextSegment }) {
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const clickable = hasClickEvent(segment);
  const hoverable = hasHoverText(segment);
  const tooltipId = `${segment.id}-tooltip`;

  return (
    <span
      className={[
        'relative inline-block max-w-full rounded-sm align-baseline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60',
        clickable ? 'cursor-pointer' : '',
      ].join(' ')}
      tabIndex={hoverable ? 0 : undefined}
      aria-describedby={hoverable && tooltipOpen ? tooltipId : undefined}
      onMouseEnter={hoverable ? () => setTooltipOpen(true) : undefined}
      onMouseLeave={hoverable ? () => setTooltipOpen(false) : undefined}
      onFocus={hoverable ? () => setTooltipOpen(true) : undefined}
      onBlur={hoverable ? () => setTooltipOpen(false) : undefined}
    >
      <span className="pointer-events-none" style={segmentTextStyle(segment)}>
        {segment.text}
        {clickable && <LinkIcon />}
      </span>
      {hoverable && tooltipOpen && (
        <span
          id={tooltipId}
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-max max-w-[15rem] -translate-x-1/2 whitespace-normal break-words border-2 border-[#5b2bb8] bg-[#100010] px-2 py-1 text-center font-sans text-xs leading-snug text-white shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
          style={{
            textDecoration: 'none',
            fontWeight: 400,
            fontStyle: 'normal',
            textShadow: '1px 1px 0 rgba(0, 0, 0, 0.75)',
            filter: 'none',
          }}
        >
          {segment.hoverText}
        </span>
      )}
    </span>
  );
}

interface ColorAndStyleControlsProps {
  segment: TextSegment;
  t: MinecraftTellrawGeneratorTranslations;
  lang: 'en' | 'ru';
  onChange: (patch: Partial<TextSegment>) => void;
}

function ColorAndStyleControls({ segment, t, lang, onChange }: ColorAndStyleControlsProps) {
  const hexInputValue = segment.color.startsWith('#')
    ? segment.color.toUpperCase()
    : resolveColorHex(segment.color);
  const pickerValue = (
    normalizeHexColor(segment.color) ?? resolveColorHex(segment.color)
  ).toLowerCase();

  const handleHexChange = (raw: string) => {
    const upper = raw.toUpperCase();
    if (upper.length === 0) {
      onChange({ color: '#' });
      return;
    }
    onChange({ color: upper.startsWith('#') ? upper : `#${upper}` });
  };

  const handleHexBlur = () => {
    if (!segment.color.startsWith('#')) return;
    const normalized = normalizeHexColor(segment.color);
    onChange({ color: normalized ?? 'white' });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <span className={formatControlClassName}>{t.editor.colorLabel}</span>
        <div className="grid w-fit grid-cols-8 gap-1.5" role="group" aria-label={t.editor.colorLabel}>
          {MINECRAFT_COLORS.map((color) => {
            const colorName = lang === 'ru' ? color.nameRu : color.nameEn;
            const active = isSwatchActive(segment.color, color);
            return (
              <button
                key={color.miniMessageName}
                type="button"
                aria-label={`${colorName} (${color.hex})`}
                aria-pressed={active}
                title={`${colorName} · ${color.miniMessageName}`}
                onClick={() => onChange({ color: color.miniMessageName })}
                className={[
                  'h-6 w-6 rounded-md border transition duration-150 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 motion-reduce:transform-none motion-reduce:transition-none',
                  active
                    ? 'border-emerald-300 ring-2 ring-emerald-400/60 ring-offset-1 ring-offset-[#16181d]'
                    : 'border-white/[0.18] hover:border-white/[0.35]',
                ].join(' ')}
                style={{ backgroundColor: color.hex }}
              />
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={pickerValue}
            onChange={(event) => onChange({ color: event.target.value.toUpperCase() })}
            aria-label={t.editor.customColor}
            title={t.editor.customColor}
            className="h-8 w-9 shrink-0 cursor-pointer rounded-md border border-white/[0.10] bg-[#272b34] p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
          />
          <input
            type="text"
            value={hexInputValue}
            maxLength={7}
            placeholder={t.editor.hexPlaceholder}
            autoComplete="off"
            spellCheck={false}
            aria-label={t.editor.hexLabel}
            onChange={(event) => handleHexChange(event.target.value)}
            onBlur={handleHexBlur}
            className="w-24 rounded-md border border-white/[0.10] bg-[#1e2128] px-2 py-1.5 font-mono text-xs uppercase text-gray-100 transition-colors placeholder:text-gray-600 focus:border-emerald-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className={formatControlClassName}>{t.editor.styleLabel}</span>
        <div className="flex items-center gap-1.5" role="group" aria-label={t.editor.styleLabel}>
          {STYLE_TOGGLES.map((toggle) => {
            const active = Boolean(segment[toggle.key]);
            const label = t.editor[toggle.key];
            return (
              <button
                key={toggle.key}
                type="button"
                aria-pressed={active}
                aria-label={label}
                title={label}
                onClick={() => onChange({ [toggle.key]: !active })}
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
    </div>
  );
}

interface TellrawSegmentEditorProps {
  segment: TextSegment;
  index: number;
  total: number;
  t: MinecraftTellrawGeneratorTranslations;
  lang: 'en' | 'ru';
  onPatch: (patch: Partial<TextSegment>) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}

function TellrawSegmentEditor({
  segment,
  index,
  total,
  t,
  lang,
  onPatch,
  onMove,
  onRemove,
}: TellrawSegmentEditorProps) {
  const clickAction: ClickAction = segment.clickAction ?? 'none';
  const textId = `${segment.id}-text`;
  const actionSelectId = `${segment.id}-click-action`;
  const clickValueId = `${segment.id}-click-value`;
  const hoverId = `${segment.id}-hover`;

  return (
    <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-gray-400">
          {t.editor.segment} {index + 1}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label={t.editor.moveUp}
            title={t.editor.moveUp}
            className={iconButtonClassName}
          >
            <ArrowUpIcon />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            aria-label={t.editor.moveDown}
            title={t.editor.moveDown}
            className={iconButtonClassName}
          >
            <ArrowDownIcon />
          </button>
          <button
            type="button"
            onClick={onRemove}
            disabled={total <= 1}
            aria-label={t.editor.remove}
            title={t.editor.remove}
            className={`${iconButtonClassName} hover:border-rose-400/40 hover:text-rose-300`}
          >
            <TrashIcon />
          </button>
        </div>
      </div>

      <div className="mt-3">
        <label
          htmlFor={textId}
          className="text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500"
        >
          {t.editor.textLabel}
        </label>
        <input
          id={textId}
          type="text"
          value={segment.text}
          placeholder={t.editor.textPlaceholder}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => onPatch({ text: event.target.value })}
          className={fieldControlClassName}
        />
      </div>

      <div className="mt-3">
        <ColorAndStyleControls segment={segment} t={t} lang={lang} onChange={onPatch} />
      </div>

      <div className="mt-3 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor={actionSelectId}
              className="text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500"
            >
              {t.editor.clickLabel}
            </label>
            <select
              id={actionSelectId}
              value={clickAction}
              onChange={(event) => {
                const next = event.target.value as ClickAction;
                onPatch({
                  clickAction: next,
                  clickValue: next === 'none' ? '' : (segment.clickValue ?? ''),
                });
              }}
              className={selectControlClassName}
            >
              <option value="none">{t.editor.clickNone}</option>
              {CLICK_ACTION_KEYS.map((key) => (
                <option key={key} value={key}>
                  {t.editor.clickActions[key]}
                </option>
              ))}
            </select>
          </div>
          {clickAction !== 'none' && (
            <div>
              <label
                htmlFor={clickValueId}
                className="text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500"
              >
                {t.editor.clickValueLabel}
              </label>
              <input
                id={clickValueId}
                type="text"
                value={segment.clickValue ?? ''}
                placeholder={t.editor.clickPlaceholders[clickAction]}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => onPatch({ clickValue: event.target.value })}
                className={fieldControlClassName}
              />
            </div>
          )}
        </div>
        <div>
          <label
            htmlFor={hoverId}
            className="text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500"
          >
            {t.editor.hoverLabel}
          </label>
          <input
            id={hoverId}
            type="text"
            value={segment.hoverText ?? ''}
            placeholder={t.editor.hoverPlaceholder}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => onPatch({ hoverText: event.target.value })}
            className={fieldControlClassName}
          />
        </div>
      </div>
    </div>
  );
}

interface TitleFieldEditorProps {
  id: string;
  label: string;
  placeholder: string;
  segment: TextSegment;
  t: MinecraftTellrawGeneratorTranslations;
  lang: 'en' | 'ru';
  onChange: (patch: Partial<TextSegment>) => void;
}

function TitleFieldEditor({
  id,
  label,
  placeholder,
  segment,
  t,
  lang,
  onChange,
}: TitleFieldEditorProps) {
  return (
    <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-3 sm:p-4">
      <label
        htmlFor={id}
        className="text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500"
      >
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={segment.text}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => onChange({ text: event.target.value })}
        className={fieldControlClassName}
      />
      <div className="mt-3">
        <ColorAndStyleControls segment={segment} t={t} lang={lang} onChange={onChange} />
      </div>
    </div>
  );
}

export default function MinecraftTellrawGenerator({
  lang,
  translations,
}: MinecraftTellrawGeneratorProps) {
  const t = translations;

  const [mode, setMode] = useState<Mode>('tellraw');
  const [targetChoice, setTargetChoice] = useState<TargetChoice>('@a');
  const [customTarget, setCustomTarget] = useState('');
  const [syntax, setSyntax] = useState<SyntaxVersion>('legacy');
  const [withSlash, setWithSlash] = useState(true);
  const [segments, setSegments] = useState<TextSegment[]>(initialTellrawSegments);
  const [titleFields, setTitleFields] = useState<TitleFields>(initialTitleFields);
  const [includeTimes, setIncludeTimes] = useState(() => TITLE_PRESETS[0]?.includeTimes ?? true);
  const [fadeIn, setFadeIn] = useState(() => TITLE_PRESETS[0]?.fadeIn ?? 10);
  const [stay, setStay] = useState(() => TITLE_PRESETS[0]?.stay ?? 70);
  const [fadeOut, setFadeOut] = useState(() => TITLE_PRESETS[0]?.fadeOut ?? 20);
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);

  const segmentIdCounter = useRef(0);
  const statusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearStatusTimer = useCallback(() => {
    if (statusTimer.current !== null) {
      clearTimeout(statusTimer.current);
      statusTimer.current = null;
    }
  }, []);

  useEffect(() => () => clearStatusTimer(), [clearStatusTimer]);

  const effectiveTarget =
    targetChoice === 'custom' ? customTarget.trim() || '@a' : targetChoice;

  const output = useMemo(() => {
    if (mode === 'tellraw') {
      return buildTellrawCommand(effectiveTarget, segments, syntax, withSlash);
    }

    const titleArgs: TitleCommandsOptions = {
      title: titleFields.title.text.length > 0 ? [titleFields.title] : [],
      subtitle: titleFields.subtitle.text.length > 0 ? [titleFields.subtitle] : [],
      actionbar: titleFields.actionbar.text.length > 0 ? [titleFields.actionbar] : [],
      includeTimes,
      fadeIn,
      stay,
      fadeOut,
    };
    return buildTitleCommands(effectiveTarget, titleArgs, syntax, withSlash);
  }, [
    mode,
    effectiveTarget,
    segments,
    titleFields,
    includeTimes,
    fadeIn,
    stay,
    fadeOut,
    syntax,
    withSlash,
  ]);

  useEffect(() => {
    clearStatusTimer();
    setCopyStatus(null);
  }, [output, clearStatusTimer]);

  const updateSegment = (id: string, patch: Partial<TextSegment>) => {
    setSegments((current) =>
      current.map((segment) => (segment.id === id ? { ...segment, ...patch } : segment)),
    );
  };

  const updateTitleField = (field: keyof TitleFields, patch: Partial<TextSegment>) => {
    setTitleFields((current) => ({
      ...current,
      [field]: { ...current[field], ...patch },
    }));
  };

  const addSegment = () => {
    const id = `segment-${Date.now().toString(36)}-${segmentIdCounter.current++}`;
    setSegments((current) => [...current, createBlankSegment(id)]);
  };

  const removeSegment = (id: string) => {
    setSegments((current) =>
      current.length <= 1 ? current : current.filter((segment) => segment.id !== id),
    );
  };

  const moveSegment = (index: number, direction: -1 | 1) => {
    setSegments((current) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= current.length) return current;
      const copy = [...current];
      const [item] = copy.splice(index, 1);
      if (!item) return current;
      copy.splice(nextIndex, 0, item);
      return copy;
    });
  };

  const applyTellrawPreset = (preset: TellrawPreset) => {
    setMode('tellraw');
    setSegments(cloneSegments(preset.segments));
  };

  const applyTitlePreset = (preset: TitlePreset) => {
    setMode('title');
    setTitleFields({
      title: makeFieldSegment('title-field', preset.title[0]),
      subtitle: makeFieldSegment('subtitle-field', preset.subtitle[0]),
      actionbar: makeFieldSegment('actionbar-field', preset.actionbar[0]),
    });
    setIncludeTimes(preset.includeTimes);
    setFadeIn(preset.fadeIn);
    setStay(preset.stay);
    setFadeOut(preset.fadeOut);
  };

  const handleCopy = async () => {
    if (!output) return;
    const succeeded = await copyTextToClipboard(output);
    clearStatusTimer();
    setCopyStatus(succeeded ? 'copied' : 'copyFailed');
    if (succeeded) {
      trackGoal('tellraw_copy', { mode, syntax });
      trackGoal('tool_copy', { tool: 'minecraft-tellraw-generator', mode, syntax });
    }
    statusTimer.current = setTimeout(() => {
      setCopyStatus(null);
      statusTimer.current = null;
    }, STATUS_DURATION_MS);
  };

  const visibleSegments = useMemo(() => segments.filter(isSegmentVisible), [segments]);

  const presetButtonClass = (active: boolean): string =>
    [
      'rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none',
      active
        ? 'border-emerald-400/50 bg-[#272b34] text-emerald-300'
        : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:text-gray-100',
    ].join(' ');

  const syntaxButtonClass = (active: boolean): string =>
    [
      'whitespace-nowrap rounded-md px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none sm:text-xs',
      active
        ? 'bg-[#272b34] text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
        : 'text-gray-400 hover:text-gray-100',
    ].join(' ');

  const targetPillClass = (active: boolean): string =>
    [
      'rounded-full border px-3 py-1 font-mono text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none',
      active
        ? 'border-emerald-400/50 bg-[#272b34] text-emerald-300'
        : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:text-gray-100',
    ].join(' ');

  const timeInputs: readonly {
    id: string;
    label: string;
    value: number;
    setValue: (value: number) => void;
  }[] = [
    { id: 'title-fade-in', label: t.titleEditor.fadeIn, value: fadeIn, setValue: setFadeIn },
    { id: 'title-stay', label: t.titleEditor.stay, value: stay, setValue: setStay },
    { id: 'title-fade-out', label: t.titleEditor.fadeOut, value: fadeOut, setValue: setFadeOut },
  ];

  const copyLabel =
    copyStatus === 'copied'
      ? t.output.copied
      : copyStatus === 'copyFailed'
        ? t.output.copyFailed
        : t.output.copy;
  const statusText =
    copyStatus === 'copied'
      ? t.output.copied
      : copyStatus === 'copyFailed'
        ? t.output.copyFailed
        : '';

  return (
    <div lang={lang} className="mx-auto max-w-4xl">
      <div className="space-y-5">
        {/* Mode switch & top settings */}
        <section
          aria-labelledby="tellraw-settings-title"
          className="rounded-xl border border-white/[0.10] bg-panel p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-5"
        >
          <h2 id="tellraw-settings-title" className="sr-only">
            {t.settings.sectionLabel}
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label={t.modes.label}
              className="inline-flex w-fit flex-wrap gap-1 rounded-lg border border-white/[0.10] bg-recessed p-0.5"
            >
              {(['tellraw', 'title'] as const).map((tabMode) => {
                const active = mode === tabMode;
                return (
                  <button
                    key={tabMode}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMode(tabMode)}
                    className={[
                      'whitespace-nowrap rounded-md px-3 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none sm:text-xs',
                      active
                        ? 'bg-[#272b34] text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
                        : 'text-gray-400 hover:text-gray-100',
                    ].join(' ')}
                  >
                    {t.modes[tabMode]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 grid gap-4 border-t border-white/[0.08] pt-4 lg:grid-cols-2">
            <div>
              <span className={formatControlClassName}>{t.settings.targetLabel}</span>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {TARGET_CHOICES.map(({ choice, hintKey }) => (
                  <button
                    key={choice}
                    type="button"
                    aria-pressed={targetChoice === choice}
                    title={t.settings.targetHints[hintKey]}
                    onClick={() => setTargetChoice(choice)}
                    className={targetPillClass(targetChoice === choice)}
                  >
                    {choice}
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={targetChoice === 'custom'}
                  onClick={() => setTargetChoice('custom')}
                  className={targetPillClass(targetChoice === 'custom')}
                >
                  {t.settings.custom}
                </button>
                {targetChoice === 'custom' && (
                  <input
                    type="text"
                    value={customTarget}
                    placeholder={t.settings.customPlaceholder}
                    aria-label={t.settings.customPlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => setCustomTarget(event.target.value)}
                    className="w-full max-w-[10rem] rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-1.5 font-mono text-xs text-gray-100 transition-colors placeholder:text-gray-500 focus:border-emerald-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none"
                  />
                )}
              </div>
            </div>

            <div>
              <span className={formatControlClassName}>{t.settings.syntaxLabel}</span>
              <div
                role="group"
                aria-label={t.settings.syntaxLabel}
                className="mt-2 inline-flex flex-wrap gap-1 rounded-lg border border-white/[0.10] bg-recessed p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={syntax === 'legacy'}
                  onClick={() => setSyntax('legacy')}
                  className={syntaxButtonClass(syntax === 'legacy')}
                >
                  {t.settings.syntaxLegacy}
                </button>
                <button
                  type="button"
                  aria-pressed={syntax === 'v1_21_5'}
                  onClick={() => setSyntax('v1_21_5')}
                  className={syntaxButtonClass(syntax === 'v1_21_5')}
                >
                  {t.settings.syntaxV1_21_5}
                </button>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-gray-500">
                {t.settings.syntaxHints[syntax]}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-4 border-t border-white/[0.08] pt-4 lg:flex-row lg:items-center lg:justify-between">
            <button
              type="button"
              role="switch"
              aria-checked={withSlash}
              onClick={() => setWithSlash((value) => !value)}
              className="flex w-fit items-start gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-panel"
            >
              <span
                className={[
                  'relative mt-0.5 inline-flex h-5 w-9 shrink-0 rounded-full border transition-colors motion-reduce:transition-none',
                  withSlash
                    ? 'border-emerald-400/50 bg-emerald-400/20'
                    : 'border-white/[0.12] bg-[#111317]',
                ].join(' ')}
                aria-hidden="true"
              >
                <span
                  className={[
                    'absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-[left] duration-150 motion-reduce:transition-none',
                    withSlash ? 'left-[18px] bg-emerald-300' : 'left-[2px] bg-gray-400',
                  ].join(' ')}
                />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-gray-100">
                  {t.settings.leadingSlash}
                </span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-gray-500">
                  {t.settings.leadingSlashHint}
                </span>
              </span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <span className={`mr-1 ${formatControlClassName}`}>{t.settings.presetsLabel}</span>
              {mode === 'tellraw'
                ? TELLRAW_PRESETS.map((preset) => {
                    const active = segmentsMatchPreset(segments, preset.segments);
                    const label =
                      preset.id === 'serverRestart'
                        ? t.presets.serverRestart
                        : t.presets.discordLink;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => applyTellrawPreset(preset)}
                        className={presetButtonClass(active)}
                      >
                        {label}
                      </button>
                    );
                  })
                : TITLE_PRESETS.map((preset) => {
                    const active = titlePresetActive(
                      preset,
                      titleFields,
                      includeTimes,
                      fadeIn,
                      stay,
                      fadeOut,
                    );
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => applyTitlePreset(preset)}
                        className={presetButtonClass(active)}
                      >
                        {t.presets.welcomeBanner}
                      </button>
                    );
                  })}
            </div>
          </div>
        </section>

        {/* Live preview card */}
        <section
          aria-labelledby="tellraw-preview-label"
          className="rounded-xl border border-white/[0.10] bg-[#111317] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h2
              id="tellraw-preview-label"
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-mc" aria-hidden="true" />
              {t.preview.label}
            </h2>
            <span className="rounded-md border border-white/[0.10] bg-graphite px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-gray-500">
              {mode === 'tellraw' ? t.preview.badgeTellraw : t.preview.badgeTitle}
            </span>
          </div>

          {mode === 'tellraw' ? (
            <>
              <div className="mt-4 min-h-[5.5rem] rounded-lg border border-white/[0.08] bg-graphite p-4 sm:p-5">
                {visibleSegments.length > 0 ? (
                  <p className="whitespace-pre-wrap break-words text-[15px] leading-[1.7] text-gray-100 sm:text-base">
                    {visibleSegments.map((segment) => (
                      <PreviewSegment key={segment.id} segment={segment} />
                    ))}
                  </p>
                ) : (
                  <p className="font-mono text-xs leading-relaxed text-gray-500">
                    {t.preview.emptyChat}
                  </p>
                )}
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-gray-500">
                {t.preview.tellrawHint}
              </p>
            </>
          ) : (
            <div className="relative mt-4 flex min-h-[15rem] flex-col items-center justify-center overflow-hidden rounded-lg border border-white/[0.08] bg-graphite px-4 pb-16 pt-10">
              <div className="text-center">
                {titleFields.title.text.length > 0 ? (
                  <p
                    className="whitespace-pre-wrap break-words text-2xl font-bold leading-tight sm:text-3xl"
                    style={segmentTextStyle(titleFields.title, 3)}
                  >
                    {titleFields.title.text}
                  </p>
                ) : (
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-gray-600">
                    {t.preview.titlePlaceholder}
                  </p>
                )}
                {titleFields.subtitle.text.length > 0 ? (
                  <p
                    className="mt-2 whitespace-pre-wrap break-words text-base leading-snug sm:text-lg"
                    style={segmentTextStyle(titleFields.subtitle, 2)}
                  >
                    {titleFields.subtitle.text}
                  </p>
                ) : (
                  <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-gray-600">
                    {t.preview.subtitlePlaceholder}
                  </p>
                )}
              </div>
              <div className="absolute inset-x-4 bottom-4 flex justify-center">
                {titleFields.actionbar.text.length > 0 ? (
                  <p
                    className="whitespace-pre-wrap break-words text-center text-xs leading-snug sm:text-sm"
                    style={segmentTextStyle(titleFields.actionbar, 1.5)}
                  >
                    {titleFields.actionbar.text}
                  </p>
                ) : (
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gray-600">
                    {t.preview.actionbarPlaceholder}
                  </p>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Segment editor / Title editor */}
        <section
          aria-labelledby="tellraw-editor-title"
          className="rounded-xl border border-white/[0.10] bg-panel p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="tellraw-editor-title"
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-mc" aria-hidden="true" />
              {mode === 'tellraw' ? t.editor.sectionLabel : t.titleEditor.sectionLabel}
            </h2>
            {mode === 'tellraw' && (
              <button
                type="button"
                onClick={addSegment}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-mc/40 hover:text-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none"
              >
                <PlusIcon />
                {t.editor.add}
              </button>
            )}
          </div>

          {mode === 'tellraw' ? (
            <div className="mt-4 space-y-3">
              {segments.map((segment, index) => (
                <TellrawSegmentEditor
                  key={segment.id}
                  segment={segment}
                  index={index}
                  total={segments.length}
                  t={t}
                  lang={lang}
                  onPatch={(patch) => updateSegment(segment.id, patch)}
                  onMove={(direction) => moveSegment(index, direction)}
                  onRemove={() => removeSegment(segment.id)}
                />
              ))}
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <TitleFieldEditor
                id="title-field"
                label={t.titleEditor.titleLabel}
                placeholder={t.titleEditor.titlePlaceholder}
                segment={titleFields.title}
                t={t}
                lang={lang}
                onChange={(patch) => updateTitleField('title', patch)}
              />
              <TitleFieldEditor
                id="subtitle-field"
                label={t.titleEditor.subtitleLabel}
                placeholder={t.titleEditor.subtitlePlaceholder}
                segment={titleFields.subtitle}
                t={t}
                lang={lang}
                onChange={(patch) => updateTitleField('subtitle', patch)}
              />
              <TitleFieldEditor
                id="actionbar-field"
                label={t.titleEditor.actionbarLabel}
                placeholder={t.titleEditor.actionbarPlaceholder}
                segment={titleFields.actionbar}
                t={t}
                lang={lang}
                onChange={(patch) => updateTitleField('actionbar', patch)}
              />

              <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-3 sm:p-4">
                <button
                  type="button"
                  role="switch"
                  aria-checked={includeTimes}
                  onClick={() => setIncludeTimes((value) => !value)}
                  className="flex w-full items-start gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#16181d]"
                >
                  <span
                    className={[
                      'relative mt-0.5 inline-flex h-5 w-9 shrink-0 rounded-full border transition-colors motion-reduce:transition-none',
                      includeTimes
                        ? 'border-emerald-400/50 bg-emerald-400/20'
                        : 'border-white/[0.12] bg-[#111317]',
                    ].join(' ')}
                    aria-hidden="true"
                  >
                    <span
                      className={[
                        'absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-[left] duration-150 motion-reduce:transition-none',
                        includeTimes ? 'left-[18px] bg-emerald-300' : 'left-[2px] bg-gray-400',
                      ].join(' ')}
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-gray-100">
                      {t.titleEditor.includeTimes}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-gray-500">
                      {t.titleEditor.includeTimesHint}
                    </span>
                  </span>
                </button>

                {includeTimes && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {timeInputs.map((timeInput) => (
                      <div key={timeInput.id}>
                        <label
                          htmlFor={timeInput.id}
                          className="text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500"
                        >
                          {timeInput.label}
                        </label>
                        <input
                          id={timeInput.id}
                          type="number"
                          min={0}
                          step={1}
                          inputMode="numeric"
                          value={timeInput.value}
                          onFocus={(event) => event.currentTarget.select()}
                          onChange={(event) => {
                            const parsed = Number.parseInt(event.target.value, 10);
                            timeInput.setValue(Number.isFinite(parsed) ? Math.max(0, parsed) : 0);
                          }}
                          className="mt-2 w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 font-mono text-sm tabular-nums text-gray-100 transition-colors focus:border-emerald-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none"
                        />
                        <p className="mt-1 font-mono text-[10px] tabular-nums text-gray-500">
                          = {formatSeconds(timeInput.value)}
                          {t.titleEditor.secondsSuffix}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                <p className="mt-3 text-[11px] leading-relaxed text-gray-500">
                  {t.titleEditor.ticksHint}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Recessed terminal output */}
        <section
          aria-labelledby="tellraw-output-title"
          className="overflow-hidden rounded-xl border border-white/[0.10] bg-recessed shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
        >
          <h2 id="tellraw-output-title" className="sr-only">
            {t.output.title}
          </h2>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#191c23] px-3 py-2.5 sm:px-4">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-gray-500">
                {t.output.title}
              </span>
              <code className="rounded-md border border-white/[0.10] bg-recessed px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-gray-400">
                {t.output.badges[syntax]}
              </code>
            </div>

            <button
              type="button"
              onClick={() => {
                void handleCopy();
              }}
              disabled={!output}
              className={[
                'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none',
                copyStatus === 'copied'
                  ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300'
                  : 'border-white/[0.10] bg-[#272b34] text-gray-200 hover:border-white/[0.18] hover:text-gray-100',
              ].join(' ')}
            >
              {copyStatus === 'copied' ? <CheckIcon /> : <CopyIcon />}
              {copyLabel}
            </button>
          </div>

          <pre className="min-h-[5rem] select-all overflow-x-auto whitespace-pre-wrap break-all p-4 font-mono text-xs leading-relaxed text-gray-200 sm:text-sm">
            {output ? (
              <code>{output}</code>
            ) : (
              <span className="font-sans text-xs text-gray-500">{t.output.empty}</span>
            )}
          </pre>

          <div className="flex flex-col gap-1 border-t border-white/[0.08] bg-[#1a1d24] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <p className="text-[11px] leading-relaxed text-gray-500">
              {t.settings.syntaxHints[syntax]}
            </p>
            <code className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-gray-600">
              {mode === 'tellraw' ? '/tellraw' : '/title'}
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
