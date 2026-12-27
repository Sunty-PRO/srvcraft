import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ConfigField, ConfigSchema, ConfigValue } from '../types/configSchema';
import { trackGoal } from '../utils/analytics';
import {
  decodeValuesFromQuery,
  encodeValuesToQuery,
  getDefaultValues,
  serializeConfig,
} from '../utils/configGenerator';
import { useCanonicalToolUrl } from './useCanonicalToolUrl';

export interface UniversalConfigGeneratorTranslations {
  title: string;
  description: string;
  notice?: string;
  ui: {
    search: string;
    searchPlaceholder: string;
    allCategories: string;
    copy: string;
    copied: string;
    download: string;
    shareLink: string;
    linkCopied: string;
    reset: string;
    livePreview: string;
    noResults: string;
    copyFailed: string;
    linkCopyFailed: string;
  };
}

export type ConfigGeneratorAccent = 'emerald' | 'sky' | 'orange';

export interface UniversalConfigGeneratorProps {
  schema: ConfigSchema;
  lang: 'en' | 'ru';
  translations: UniversalConfigGeneratorTranslations;
  accent?: ConfigGeneratorAccent;
  toolId?: string;
}

type CopyStatus = 'copied' | 'linkCopied' | 'copyError' | 'linkError' | null;

const STATUS_DURATION_MS = 2000;

interface AccentStyles {
  tabActive: string;
  toggleOn: string;
  ring: string;
  text: string;
  dot: string;
  iconActive: string;
}

const ACCENT_STYLES: Record<ConfigGeneratorAccent, AccentStyles> = {
  emerald: {
    tabActive: 'border-emerald-400/60 bg-emerald-400/15 text-emerald-300',
    toggleOn: 'bg-emerald-500',
    ring: 'focus-visible:ring-emerald-400/60',
    text: 'text-emerald-300',
    dot: 'bg-emerald-400',
    iconActive: 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300',
  },
  sky: {
    tabActive: 'border-sky-400/60 bg-sky-400/15 text-sky-300',
    toggleOn: 'bg-sky-500',
    ring: 'focus-visible:ring-sky-400/60',
    text: 'text-sky-300',
    dot: 'bg-sky-400',
    iconActive: 'border-sky-400/50 bg-sky-400/10 text-sky-300',
  },
  orange: {
    tabActive: 'border-orange-400/60 bg-orange-400/15 text-orange-300',
    toggleOn: 'bg-orange-500',
    ring: 'focus-visible:ring-orange-400/60',
    text: 'text-orange-300',
    dot: 'bg-orange-400',
    iconActive: 'border-orange-400/50 bg-orange-400/10 text-orange-300',
  },
};

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/[0.15]';

const iconButtonClassName =
  'inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.10] bg-[#272b34] text-gray-300 transition-colors hover:border-white/[0.18] hover:text-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/[0.25] motion-reduce:transition-none';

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

function DownloadIcon() {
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
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  );
}

function ShareIcon() {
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
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

function ResetIcon() {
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
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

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

interface NumberControlProps {
  field: ConfigField;
  value: number;
  id: string;
  describedBy: string;
  onChange: (value: number) => void;
}

function NumberControl({ field, value, id, describedBy, onChange }: NumberControlProps) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft((previous) => {
      if (previous.trim() === '') return String(value);
      const parsed = Number(previous);
      if (Number.isFinite(parsed) && parsed === value) return previous;
      return String(value);
    });
  }, [value]);

  const isWithinBounds = (candidate: number): boolean =>
    (field.min === undefined || candidate >= field.min) &&
    (field.max === undefined || candidate <= field.max);

  const handleChange = (raw: string) => {
    setDraft(raw);
    if (raw.trim() === '') return;
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && isWithinBounds(parsed)) {
      onChange(parsed);
    }
  };

  const handleBlur = () => {
    if (draft.trim() === '' || !Number.isFinite(Number(draft))) {
      setDraft(String(value));
      return;
    }

    let next = Number(draft);
    if (field.min !== undefined) next = Math.max(field.min, next);
    if (field.max !== undefined) next = Math.min(field.max, next);

    onChange(next);
    setDraft(String(next));
  };

  return (
    <input
      id={id}
      type="number"
      inputMode="numeric"
      step="any"
      min={field.min}
      max={field.max}
      value={draft}
      aria-describedby={describedBy}
      onChange={(event) => handleChange(event.target.value)}
      onBlur={handleBlur}
      className={`${fieldControlClassName} font-mono tabular-nums sm:w-36`}
    />
  );
}

export default function UniversalConfigGenerator({
  schema,
  lang,
  translations,
  accent = 'emerald',
  toolId,
}: UniversalConfigGeneratorProps) {
  const t = translations;
  const ui = t.ui;
  const accentStyles = ACCENT_STYLES[accent];
  const baseId = `config-generator-${schema.id}`;
  const toolUrl = useCanonicalToolUrl();

  const [values, setValues] = useState<Record<string, ConfigValue>>(() =>
    getDefaultValues(schema),
  );
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<CopyStatus>(null);
  const [resetVersion, setResetVersion] = useState(0);
  const statusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setValues(decodeValuesFromQuery(schema, window.location.search));
  }, [schema]);

  useEffect(() => {
    return () => {
      if (statusTimer.current !== null) clearTimeout(statusTimer.current);
    };
  }, []);

  const clearStatus = useCallback(() => {
    if (statusTimer.current !== null) {
      clearTimeout(statusTimer.current);
      statusTimer.current = null;
    }
    setStatus(null);
  }, []);

  const flashStatus = useCallback((next: Exclude<CopyStatus, null>) => {
    setStatus(next);
    if (statusTimer.current !== null) clearTimeout(statusTimer.current);
    statusTimer.current = setTimeout(() => {
      setStatus(null);
      statusTimer.current = null;
    }, STATUS_DURATION_MS);
  }, []);

  const configText = useMemo(
    () => serializeConfig(schema, values, toolUrl),
    [schema, values, toolUrl],
  );

  const previewLines = useMemo(() => configText.replace(/\n$/, '').split('\n'), [configText]);

  const normalizedQuery = search.trim().toLowerCase();
  const visibleFields = schema.fields.filter((field) => {
    if (activeCategory !== 'all' && field.category !== activeCategory) return false;
    if (!normalizedQuery) return true;
    return (
      field.key.toLowerCase().includes(normalizedQuery) ||
      field.label[lang].toLowerCase().includes(normalizedQuery)
    );
  });

  const groups = schema.categories
    .filter((category) => activeCategory === 'all' || category.id === activeCategory)
    .map((category) => ({
      category,
      fields: visibleFields.filter((field) => field.category === category.id),
    }))
    .filter((group) => group.fields.length > 0);

  const setValue = (key: string, value: ConfigValue) => {
    setValues((previous) => ({ ...previous, [key]: value }));
  };

  const handleCopy = async () => {
    const succeeded = await copyTextToClipboard(configText);
    flashStatus(succeeded ? 'copied' : 'copyError');
    if (succeeded) {
      trackGoal('config_copy');
      trackGoal('tool_copy', { tool: toolId ?? schema.filename });
    }
  };

  const handleDownload = () => {
    const blob = new Blob([configText], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = schema.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    trackGoal('config_download');
    trackGoal('tool_download', { tool: toolId ?? schema.filename });
  };

  const handleShare = async () => {
    const query = encodeValuesToQuery(schema, values);
    const shareUrl = `${window.location.origin}${window.location.pathname}${query ? `?${query}` : ''}`;
    const succeeded = await copyTextToClipboard(shareUrl);
    flashStatus(succeeded ? 'linkCopied' : 'linkError');
    if (succeeded) trackGoal('config_share');
  };

  const handleReset = () => {
    clearStatus();
    setValues(getDefaultValues(schema));
    setActiveCategory('all');
    setSearch('');
    setResetVersion((version) => version + 1);

    if (typeof window !== 'undefined' && window.location.search) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  const copyLabel =
    status === 'copied' ? ui.copied : status === 'copyError' ? ui.copyFailed : ui.copy;
  const shareLabel =
    status === 'linkCopied'
      ? ui.linkCopied
      : status === 'linkError'
        ? ui.linkCopyFailed
        : ui.shareLink;
  const statusText =
    status === 'copied'
      ? ui.copied
      : status === 'linkCopied'
        ? ui.linkCopied
        : status === 'copyError'
          ? ui.copyFailed
          : status === 'linkError'
            ? ui.linkCopyFailed
            : '';

  const tabClassName = (active: boolean): string =>
    [
      'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 motion-reduce:transition-none sm:text-sm',
      accentStyles.ring,
      active
        ? accentStyles.tabActive
        : 'border-white/[0.10] bg-[#272b34] text-gray-300 hover:border-white/[0.18] hover:text-gray-100',
    ].join(' ');

  const renderControl = (field: ConfigField) => {
    const inputId = `${baseId}-field-${field.key}`;
    const descriptionId = `${inputId}-description`;
    const rawValue = values[field.key] ?? field.default;

    if (field.type === 'boolean') {
      const checked = rawValue === true || rawValue === 'true';
      return (
        <button
          id={inputId}
          type="button"
          role="switch"
          aria-checked={checked}
          aria-describedby={descriptionId}
          onClick={() => setValue(field.key, !checked)}
          className={[
            'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#16181d] motion-reduce:transition-none',
            accentStyles.ring,
            checked ? accentStyles.toggleOn : 'bg-[#272b34]',
          ].join(' ')}
        >
          <span
            aria-hidden="true"
            className={[
              'block h-5 w-5 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none',
              checked ? 'translate-x-5' : 'translate-x-0',
            ].join(' ')}
          />
        </button>
      );
    }

    if (field.type === 'number') {
      const numericValue =
        typeof rawValue === 'number' && Number.isFinite(rawValue)
          ? rawValue
          : typeof field.default === 'number'
            ? field.default
            : 0;

      return (
        <NumberControl
          field={field}
          value={numericValue}
          id={inputId}
          describedBy={descriptionId}
          onChange={(next) => setValue(field.key, next)}
        />
      );
    }

    if (field.type === 'select') {
      const selectValue = typeof rawValue === 'string' ? rawValue : String(field.default);
      return (
        <select
          id={inputId}
          value={selectValue}
          aria-describedby={descriptionId}
          onChange={(event) => {
            const next = event.target.value;
            const isKnown = field.options?.some((option) => option.value === next) ?? false;
            if (isKnown) setValue(field.key, next);
          }}
          className={`${fieldControlClassName} sm:w-44`}
        >
          {(field.options ?? []).map((option) => (
            <option key={option.value} value={option.value} className="bg-[#1e2128] text-gray-100">
              {option.label[lang]}
            </option>
          ))}
        </select>
      );
    }

    return (
      <input
        id={inputId}
        type="text"
        value={typeof rawValue === 'string' ? rawValue : String(rawValue)}
        spellCheck={false}
        autoComplete="off"
        aria-describedby={descriptionId}
        onChange={(event) => setValue(field.key, event.target.value)}
        className={`${fieldControlClassName} font-mono sm:w-48`}
      />
    );
  };

  return (
    <div className="w-full">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,23rem)] lg:items-start">
        <section
          aria-label={t.title}
          className="rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
        >
          {t.notice && (
            <p className="mb-4 rounded-lg border border-white/[0.10] bg-white/[0.03] px-3 py-2.5 text-xs leading-relaxed text-gray-300">
              {t.notice}
            </p>
          )}
          <div>
            <label htmlFor={`${baseId}-search`} className="sr-only">
              {ui.search}
            </label>
            <input
              id={`${baseId}-search`}
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={ui.searchPlaceholder}
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3.5 py-2.5 text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/[0.15]"
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
              className={tabClassName(activeCategory === 'all')}
            >
              {ui.allCategories}
            </button>
            {schema.categories.map((category) => (
              <button
                key={category.id}
                type="button"
                aria-pressed={activeCategory === category.id}
                onClick={() => setActiveCategory(category.id)}
                className={tabClassName(activeCategory === category.id)}
              >
                {category.label[lang]}
              </button>
            ))}
          </div>

          <div className="mt-6 space-y-6">
            {groups.length === 0 ? (
              <p className="rounded-lg border border-dashed border-white/[0.10] bg-[#111317] p-6 text-center text-sm text-gray-400">
                {ui.noResults}
              </p>
            ) : (
              groups.map(({ category, fields }) => (
                <section key={category.id} aria-labelledby={`${baseId}-category-${category.id}`}>
                  <h2
                    id={`${baseId}-category-${category.id}`}
                    className={`text-xs font-semibold uppercase tracking-wide ${accentStyles.text}`}
                  >
                    {category.label[lang]}
                  </h2>
                  <div className="mt-3 space-y-3">
                    {fields.map((field) => {
                      const inputId = `${baseId}-field-${field.key}`;
                      const descriptionId = `${inputId}-description`;
                      return (
                        <div
                          key={`${field.key}-${resetVersion}`}
                          className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4"
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                            <div className="min-w-0">
                              <label
                                htmlFor={inputId}
                                className="block cursor-pointer text-sm font-semibold text-gray-100"
                              >
                                {field.label[lang]}
                              </label>
                              <code
                                className={`mt-0.5 block break-all font-mono text-xs ${accentStyles.text} opacity-80`}
                              >
                                {field.key}
                              </code>
                            </div>
                            <div className="shrink-0">{renderControl(field)}</div>
                          </div>
                          <p
                            id={descriptionId}
                            className="mt-2 text-xs leading-relaxed text-gray-400"
                          >
                            {field.description[lang]}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))
            )}
          </div>
        </section>

        <aside
          aria-labelledby={`${baseId}-preview-title`}
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id={`${baseId}-preview-title`}
            className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${accentStyles.dot}`}
              aria-hidden="true"
            />
            {ui.livePreview}
          </h2>

          <div className="overflow-hidden rounded-xl border border-white/[0.10] bg-[#111317] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#1a1d24] px-4 py-2.5">
              <code className="min-w-0 truncate font-mono text-xs text-gray-400">
                {schema.filename}
              </code>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label={copyLabel}
                  title={copyLabel}
                  className={`${iconButtonClassName} ${status === 'copied' ? accentStyles.iconActive : ''}`}
                >
                  {status === 'copied' ? <CheckIcon /> : <CopyIcon />}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  aria-label={ui.download}
                  title={ui.download}
                  className={iconButtonClassName}
                >
                  <DownloadIcon />
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label={shareLabel}
                  title={shareLabel}
                  className={`${iconButtonClassName} ${status === 'linkCopied' ? accentStyles.iconActive : ''}`}
                >
                  {status === 'linkCopied' ? <CheckIcon /> : <ShareIcon />}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label={ui.reset}
                  title={ui.reset}
                  className={iconButtonClassName}
                >
                  <ResetIcon />
                </button>
              </div>
            </div>

            <pre className="max-h-[26rem] overflow-auto p-4 font-mono text-xs leading-relaxed text-gray-200 sm:max-h-[32rem] sm:text-sm">
              <code>
                {previewLines.map((line, index) => {
                  const lineEnding = index < previewLines.length - 1 ? '\n' : '';
                  const lineKey = `${index}-${line}`;

                  if (line.startsWith('#')) {
                    return (
                      <span key={lineKey} className="text-gray-500">
                        {line}
                        {lineEnding}
                      </span>
                    );
                  }

                  const separatorIndex = line.indexOf('=');
                  if (separatorIndex === -1) {
                    return (
                      <span key={lineKey}>
                        {line}
                        {lineEnding}
                      </span>
                    );
                  }

                  return (
                    <span key={lineKey}>
                      <span className={accentStyles.text}>
                        {line.slice(0, separatorIndex)}
                      </span>
                      <span className="text-gray-500">=</span>
                      <span className="text-gray-100">
                        {line.slice(separatorIndex + 1)}
                      </span>
                      {lineEnding}
                    </span>
                  );
                })}
              </code>
            </pre>

            <p
              role="status"
              aria-live="polite"
              className={
                statusText
                  ? 'border-t border-white/[0.08] bg-[#1a1d24] px-4 py-2 font-mono text-[11px] tabular-nums text-gray-400'
                  : 'sr-only'
              }
            >
              {statusText}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
