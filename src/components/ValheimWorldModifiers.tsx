import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import {
  VALHEIM_WORLD_COMBAT_OPTIONS,
  VALHEIM_WORLD_DEATH_PENALTY_OPTIONS,
  VALHEIM_WORLD_KEY_ORDER,
  VALHEIM_WORLD_PORTALS_OPTIONS,
  VALHEIM_WORLD_PRESETS,
  VALHEIM_WORLD_RAIDS_OPTIONS,
  VALHEIM_WORLD_RESOURCES_OPTIONS,
  createValheimWorldModifiersState,
  generateValheimCliFlags,
  generateValheimDockerServerArgs,
  hasValheimWorldOverrides,
  type ValheimWorldCombat,
  type ValheimWorldDeathPenalty,
  type ValheimWorldKey,
  type ValheimWorldModifiersState,
  type ValheimWorldPortals,
  type ValheimWorldPreset,
  type ValheimWorldRaids,
  type ValheimWorldResources,
} from '../utils/valheimWorldModifiers';

export interface ValheimWorldModifiersProps {
  lang: 'en' | 'ru';
  translations: Translations['valheimWorldModifiers'];
}

type OutputTab = 'cli' | 'docker' | 'summary';
type CopyStatus = 'copied' | 'error' | null;

const OUTPUT_TABS: readonly OutputTab[] = ['cli', 'docker', 'summary'];
const STATUS_DURATION_MS = 2000;
const DOWNLOAD_FILENAME = 'valheim-modifiers.txt';

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/[0.15]';

const actionButtonClassName =
  'inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 motion-reduce:transition-none';

const sectionCardClassName =
  'rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6';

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

function WarningIcon() {
  return (
    <svg
      className="mt-0.5 h-3.5 w-3.5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 4 3 20h18z" />
      <path d="M12 10v4" />
      <path d="M12 17h.01" />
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

function ToggleSwitch({
  id,
  checked,
  describedBy,
  onToggle,
}: {
  id: string;
  checked: boolean;
  describedBy?: string;
  onToggle: () => void;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-describedby={describedBy}
      onClick={onToggle}
      className={[
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#16181d] motion-reduce:transition-none',
        checked ? 'bg-amber-500' : 'bg-[#272b34]',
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

function ModifierSelect<T extends string>({
  id,
  label,
  value,
  options,
  labels,
  onChange,
}: {
  id: string;
  label: string;
  value: T;
  options: readonly T[];
  labels: Record<T, string>;
  onChange: (value: T) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-300">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className={`mt-2 ${fieldControlClassName}`}
      >
        {options.map((option) => (
          <option key={option} value={option} className="bg-[#1e2128] text-gray-100">
            {labels[option]}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function ValheimWorldModifiers({ lang, translations }: ValheimWorldModifiersProps) {
  const t = translations;

  const [state, setState] = useState<ValheimWorldModifiersState>(() =>
    createValheimWorldModifiersState(),
  );
  const [tab, setTab] = useState<OutputTab>('cli');
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const updateField = <
    K extends 'combat' | 'deathPenalty' | 'resources' | 'raids' | 'portals',
  >(
    key: K,
    value: ValheimWorldModifiersState[K],
  ) => {
    setState((previous) => ({ ...previous, [key]: value }));
  };

  const toggleKey = (key: ValheimWorldKey) => {
    setState((previous) => ({
      ...previous,
      keys: { ...previous.keys, [key]: !previous.keys[key] },
    }));
  };

  const toggleCrossplay = () => {
    setState((previous) => ({ ...previous, crossplay: !previous.crossplay }));
  };

  const applyPreset = (preset: ValheimWorldPreset) => {
    setState({ ...createValheimWorldModifiersState(), preset });
  };

  const cliFlags = useMemo(() => generateValheimCliFlags(state), [state]);
  const dockerArgs = useMemo(() => generateValheimDockerServerArgs(state), [state]);
  const customized = hasValheimWorldOverrides(state);

  const cliOutput = cliFlags || t.output.emptyCli;

  const summaryOutput = useMemo(() => {
    const activeKeys = VALHEIM_WORLD_KEY_ORDER.filter((key) => state.keys[key]).map(
      (key) => t.keys[key].label,
    );
    const lines = [
      `${t.output.summary.preset}: ${t.presets[state.preset]}`,
      `${t.output.summary.combat}: ${
        state.combat === 'default' ? t.options.default : t.options.combat[state.combat]
      }`,
      `${t.output.summary.deathPenalty}: ${
        state.deathPenalty === 'default'
          ? t.options.default
          : t.options.deathPenalty[state.deathPenalty]
      }`,
      `${t.output.summary.resources}: ${
        state.resources === 'default' ? t.options.default : t.options.resources[state.resources]
      }`,
      `${t.output.summary.raids}: ${
        state.raids === 'default' ? t.options.default : t.options.raids[state.raids]
      }`,
      `${t.output.summary.portals}: ${
        state.portals === 'default' ? t.options.default : t.options.portals[state.portals]
      }`,
      `${t.output.summary.keys}: ${
        activeKeys.length > 0 ? activeKeys.join(', ') : t.output.summary.none
      }`,
    ];
    if (customized) {
      lines.push('', t.customized);
    }
    return lines.join('\n');
  }, [state, t, customized]);

  const output = tab === 'cli' ? cliOutput : tab === 'docker' ? dockerArgs : summaryOutput;

  const flashCopyStatus = useCallback((next: Exclude<CopyStatus, null>) => {
    setCopyStatus(next);
    if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => {
      setCopyStatus(null);
      copyTimer.current = null;
    }, STATUS_DURATION_MS);
  }, []);

  const handleCopy = async () => {
    const succeeded = await copyTextToClipboard(output);
    flashCopyStatus(succeeded ? 'copied' : 'error');
    if (succeeded) trackGoal('tool_copy', { tool: 'valheim-world-modifiers' });
  };

  const handleDownload = () => {
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = DOWNLOAD_FILENAME;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    trackGoal('tool_download', { tool: 'valheim-world-modifiers' });
  };

  const copyLabel =
    copyStatus === 'copied'
      ? t.output.copied
      : copyStatus === 'error'
        ? t.output.copyFailed
        : t.output.copy;
  const statusText =
    copyStatus === 'copied'
      ? t.output.copied
      : copyStatus === 'error'
        ? t.output.copyFailed
        : '';

  const tabClassName = (active: boolean): string =>
    [
      'rounded-md border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 motion-reduce:transition-none',
      active
        ? 'border-amber-400/50 bg-amber-400/10 text-amber-300'
        : 'border-transparent text-gray-400 hover:border-white/[0.10] hover:bg-[#272b34]/60 hover:text-gray-100',
    ].join(' ');

  const combatLabels: Record<ValheimWorldCombat, string> = {
    default: t.options.default,
    ...t.options.combat,
  };
  const deathPenaltyLabels: Record<ValheimWorldDeathPenalty, string> = {
    default: t.options.default,
    ...t.options.deathPenalty,
  };
  const resourcesLabels: Record<ValheimWorldResources, string> = {
    default: t.options.default,
    ...t.options.resources,
  };
  const raidsLabels: Record<ValheimWorldRaids, string> = {
    default: t.options.default,
    ...t.options.raids,
  };
  const portalsLabels: Record<ValheimWorldPortals, string> = {
    default: t.options.default,
    ...t.options.portals,
  };

  return (
    <div lang={lang} className="w-full">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:items-start">
        <div className="space-y-4">
          <section
            aria-labelledby="valheim-world-presets-heading"
            className={sectionCardClassName}
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
              <h2
                id="valheim-world-presets-heading"
                className="text-xs font-semibold uppercase tracking-wide text-amber-300"
              >
                {t.sections.presets}
              </h2>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-400">
              {t.sections.presetsHint}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {VALHEIM_WORLD_PRESETS.map((preset) => {
                const active = state.preset === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={active}
                    onClick={() => applyPreset(preset)}
                    className={[
                      'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 motion-reduce:transition-none',
                      active
                        ? 'border-amber-400/50 bg-amber-400/10 text-amber-300'
                        : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:bg-[#272b34] hover:text-gray-100',
                    ].join(' ')}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-amber-400' : 'bg-gray-600'}`}
                      aria-hidden="true"
                    />
                    {t.presets[preset]}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <code className="rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 font-mono text-[11px] tabular-nums text-gray-300">
                {t.presetFlags[state.preset]}
              </code>
              {customized && (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[11px] font-medium text-amber-200">
                  {t.customized}
                </span>
              )}
            </div>
          </section>

          <section
            aria-labelledby="valheim-world-modifiers-heading"
            className={sectionCardClassName}
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
              <h2
                id="valheim-world-modifiers-heading"
                className="text-xs font-semibold uppercase tracking-wide text-amber-300"
              >
                {t.sections.modifiers}
              </h2>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-400">
              {t.sections.modifiersHint}
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <ModifierSelect
                id="valheim-world-combat"
                label={t.fields.combat}
                value={state.combat}
                options={VALHEIM_WORLD_COMBAT_OPTIONS}
                labels={combatLabels}
                onChange={(value) => updateField('combat', value)}
              />
              <ModifierSelect
                id="valheim-world-death-penalty"
                label={t.fields.deathPenalty}
                value={state.deathPenalty}
                options={VALHEIM_WORLD_DEATH_PENALTY_OPTIONS}
                labels={deathPenaltyLabels}
                onChange={(value) => updateField('deathPenalty', value)}
              />
              <ModifierSelect
                id="valheim-world-resources"
                label={t.fields.resources}
                value={state.resources}
                options={VALHEIM_WORLD_RESOURCES_OPTIONS}
                labels={resourcesLabels}
                onChange={(value) => updateField('resources', value)}
              />
              <ModifierSelect
                id="valheim-world-raids"
                label={t.fields.raids}
                value={state.raids}
                options={VALHEIM_WORLD_RAIDS_OPTIONS}
                labels={raidsLabels}
                onChange={(value) => updateField('raids', value)}
              />
              <ModifierSelect
                id="valheim-world-portals"
                label={t.fields.portals}
                value={state.portals}
                options={VALHEIM_WORLD_PORTALS_OPTIONS}
                labels={portalsLabels}
                onChange={(value) => updateField('portals', value)}
              />
            </div>

            <fieldset className="mt-6 border-t border-white/[0.10] pt-5">
              <legend className="text-sm font-medium text-gray-300">{t.sections.keys}</legend>
              <p className="mt-1 text-xs leading-relaxed text-gray-400">{t.sections.keysHint}</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {VALHEIM_WORLD_KEY_ORDER.map((key) => {
                  const checked = state.keys[key];
                  const keyId = `valheim-world-key-${key}`;
                  const label = t.keys[key].label;
                  const hint = t.keys[key].hint;
                  return (
                    <div
                      key={key}
                      className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <label
                            htmlFor={keyId}
                            className="cursor-pointer text-sm font-semibold text-gray-100"
                          >
                            {label}
                          </label>
                          <code className="mt-0.5 block font-mono text-[11px] text-amber-300/80">
                            -setkey {key}
                          </code>
                          <p
                            id={`${keyId}-hint`}
                            className="mt-1.5 text-xs leading-relaxed text-gray-400"
                          >
                            {hint}
                          </p>
                        </div>
                        <ToggleSwitch
                          id={keyId}
                          checked={checked}
                          describedBy={`${keyId}-hint`}
                          onToggle={() => toggleKey(key)}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </fieldset>

            <div className="mt-4 rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <label
                    htmlFor="valheim-world-crossplay"
                    className="cursor-pointer text-sm font-semibold text-gray-100"
                  >
                    {t.crossplay.label}
                  </label>
                  <p
                    id="valheim-world-crossplay-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.crossplay.hint}
                  </p>
                </div>
                <ToggleSwitch
                  id="valheim-world-crossplay"
                  checked={state.crossplay}
                  describedBy="valheim-world-crossplay-hint"
                  onToggle={toggleCrossplay}
                />
              </div>
            </div>
          </section>

          <p className="flex items-start gap-2 rounded-lg border border-amber-400/25 bg-amber-400/[0.06] px-3 py-2.5 text-xs leading-relaxed text-amber-200/90">
            <WarningIcon />
            <span>{t.note}</span>
          </p>
        </div>

        <aside
          aria-labelledby="valheim-world-output-heading"
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="valheim-world-output-heading"
            className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
            {t.output.title}
          </h2>

          <div className="overflow-hidden rounded-xl border border-white/[0.10] bg-[#111317] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#1a1d24] px-3 py-2">
              <div role="tablist" aria-label={t.output.title} className="flex flex-wrap gap-1">
                {OUTPUT_TABS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="tab"
                    aria-selected={tab === option}
                    onClick={() => setTab(option)}
                    className={tabClassName(tab === option)}
                  >
                    {t.output.tabs[option]}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label={copyLabel}
                  className={`${actionButtonClassName} ${
                    copyStatus === 'copied'
                      ? 'border-amber-400/50 bg-amber-400/10 text-amber-300'
                      : ''
                  }`}
                >
                  {copyStatus === 'copied' ? <CheckIcon /> : <CopyIcon />}
                  <span>{copyLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  aria-label={t.output.download}
                  className={actionButtonClassName}
                >
                  <DownloadIcon />
                  <span>{t.output.download}</span>
                </button>
              </div>
            </div>

            <pre className="max-h-[28rem] overflow-auto p-4 font-mono text-xs leading-relaxed text-gray-200 sm:text-[13px]">
              <code>{output}</code>
            </pre>

            {tab !== 'summary' && (
              <p className="border-t border-white/[0.08] bg-[#1a1d24] px-4 py-2.5 text-[11px] leading-relaxed text-gray-400">
                {t.output.hints[tab]}
              </p>
            )}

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
