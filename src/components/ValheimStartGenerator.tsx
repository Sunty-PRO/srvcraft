import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import { useCanonicalToolUrl } from './useCanonicalToolUrl';
import {
  VALHEIM_CONFIG_DEFAULTS,
  VALHEIM_QUICK_PRESETS,
  generateDockerCompose,
  generateLinuxScript,
  generateWindowsScript,
  validateValheimConfig,
  type ValheimCombat,
  type ValheimConfig,
  type ValheimDeathPenalty,
  type ValheimPortals,
  type ValheimPreset,
  type ValheimQuickPreset,
  type ValheimRaids,
  type ValheimResources,
} from '../utils/valheimGenerator';

export interface ValheimStartGeneratorProps {
  lang: 'en' | 'ru';
  translations: Translations['valheimGenerator'];
}

type OutputFormat = 'linux' | 'windows' | 'docker';
type CopyStatus = 'copied' | 'error' | null;

const OUTPUT_FORMATS: readonly OutputFormat[] = ['linux', 'windows', 'docker'];

const OUTPUT_FILENAMES: Record<OutputFormat, string> = {
  linux: 'start_server.sh',
  windows: 'start_server.bat',
  docker: 'docker-compose.yml',
};

const PRESET_OPTIONS: readonly ValheimPreset[] = [
  'normal',
  'casual',
  'easy',
  'hard',
  'hardcore',
  'immersive',
  'hammer',
];

const COMBAT_OPTIONS: readonly ValheimCombat[] = [
  'default',
  'veryeasy',
  'easy',
  'normal',
  'hard',
  'veryhard',
];

const DEATH_PENALTY_OPTIONS: readonly ValheimDeathPenalty[] = [
  'default',
  'casual',
  'veryeasy',
  'easy',
  'normal',
  'hard',
  'hardcore',
];

const RESOURCE_OPTIONS: readonly ValheimResources[] = [
  'default',
  'muchless',
  'less',
  'normal',
  'more',
  'muchmore',
  'most',
];

const RAID_OPTIONS: readonly ValheimRaids[] = [
  'default',
  'none',
  'muchless',
  'less',
  'normal',
  'more',
  'muchmore',
];

const PORTAL_OPTIONS: readonly ValheimPortals[] = [
  'default',
  'casual',
  'normal',
  'hard',
  'veryhard',
];

const WORLD_KEY_OPTIONS = [
  { key: 'noBuildCost', flag: 'nobuildcost' },
  { key: 'playerEvents', flag: 'playerevents' },
  { key: 'passiveMobs', flag: 'passivemobs' },
  { key: 'noMap', flag: 'nomap' },
] as const;

const STATUS_DURATION_MS = 2000;

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/[0.15]';

const actionButtonClassName =
  'inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 motion-reduce:transition-none';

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

function NumberInput({
  id,
  value,
  min,
  max,
  describedBy,
  onChange,
}: {
  id: string;
  value: number;
  min: number;
  max: number;
  describedBy?: string;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft((previous) => {
      if (previous.trim() === '') return String(value);
      const parsed = Number(previous);
      if (Number.isFinite(parsed) && parsed === value) return previous;
      return String(value);
    });
  }, [value]);

  const handleChange = (raw: string) => {
    setDraft(raw);
    if (raw.trim() === '') return;
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      onChange(Math.round(parsed));
    }
  };

  const handleBlur = () => {
    if (draft.trim() === '' || !Number.isFinite(Number(draft))) {
      setDraft(String(value));
      return;
    }
    const next = Math.min(max, Math.max(min, Math.round(Number(draft))));
    onChange(next);
    setDraft(String(next));
  };

  return (
    <input
      id={id}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      step={1}
      value={draft}
      aria-describedby={describedBy}
      onChange={(event) => handleChange(event.target.value)}
      onBlur={handleBlur}
      className={`${fieldControlClassName} font-mono tabular-nums`}
    />
  );
}

function SelectField<T extends string>({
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

export default function ValheimStartGenerator({
  lang,
  translations,
}: ValheimStartGeneratorProps) {
  const t = translations;
  const toolUrl = useCanonicalToolUrl();

  const [config, setConfig] = useState<ValheimConfig>(() => ({ ...VALHEIM_CONFIG_DEFAULTS }));
  const [format, setFormat] = useState<OutputFormat>('linux');
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const [backupsOpen, setBackupsOpen] = useState(true);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const updateConfig = <K extends keyof ValheimConfig>(key: K, value: ValheimConfig[K]) => {
    setConfig((previous) => ({ ...previous, [key]: value }));
  };

  const applyPreset = (preset: ValheimQuickPreset) => {
    setConfig((previous) => ({ ...previous, ...preset.values }));
  };

  const activePresetId =
    VALHEIM_QUICK_PRESETS.find(
      (preset) =>
        preset.values.preset === config.preset &&
        preset.values.combat === config.combat &&
        preset.values.deathPenalty === config.deathPenalty &&
        preset.values.resources === config.resources &&
        preset.values.raids === config.raids &&
        preset.values.portals === config.portals &&
        preset.values.noBuildCost === config.noBuildCost &&
        preset.values.playerEvents === config.playerEvents &&
        preset.values.passiveMobs === config.passiveMobs &&
        preset.values.noMap === config.noMap,
    )?.id ?? null;

  const warnings = useMemo(() => validateValheimConfig(config), [config]);

  const output = useMemo(() => {
    if (format === 'windows') return generateWindowsScript(config, toolUrl);
    if (format === 'docker') return generateDockerCompose(config, toolUrl);
    return generateLinuxScript(config, toolUrl);
  }, [config, format, toolUrl]);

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
    if (succeeded) {
      trackGoal('valheim_copy', { format });
      trackGoal('tool_copy', { tool: 'valheim-start-generator', format });
    }
  };

  const handleDownload = () => {
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = OUTPUT_FILENAMES[format];
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    trackGoal('valheim_download', { format });
    trackGoal('tool_download', { tool: 'valheim-start-generator', format });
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

  const portHint = t.core.portHint
    .replace('{start}', String(config.port))
    .replace('{end}', String(config.port + 1));

  const tabClassName = (active: boolean): string =>
    [
      'rounded-md border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 motion-reduce:transition-none',
      active
        ? 'border-amber-400/50 bg-amber-400/10 text-amber-300'
        : 'border-transparent text-gray-400 hover:border-white/[0.10] hover:bg-[#272b34]/60 hover:text-gray-100',
    ].join(' ');

  return (
    <div lang={lang} className="w-full">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          {t.quickPresets.label}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {VALHEIM_QUICK_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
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
                {t.quickPresets[preset.id]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:items-start">
        <div className="space-y-4">
          <section
            aria-labelledby="valheim-core-heading"
            className="rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
              <h2
                id="valheim-core-heading"
                className="text-xs font-semibold uppercase tracking-wide text-amber-300"
              >
                {t.sections.core}
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="valheim-server-name"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.core.serverName}
                  </label>
                  <input
                    id="valheim-server-name"
                    type="text"
                    value={config.serverName}
                    placeholder={t.core.serverNamePlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => updateConfig('serverName', event.target.value)}
                    className={`mt-2 ${fieldControlClassName}`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="valheim-world-name"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.core.worldName}
                  </label>
                  <input
                    id="valheim-world-name"
                    type="text"
                    value={config.worldName}
                    placeholder={t.core.worldNamePlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => updateConfig('worldName', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="valheim-password"
                  className="block text-sm font-medium text-gray-300"
                >
                  {t.core.password}
                </label>
                <input
                  id="valheim-password"
                  type="text"
                  value={config.password}
                  placeholder={t.core.passwordPlaceholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="valheim-password-hint"
                  onChange={(event) => updateConfig('password', event.target.value)}
                  className={`mt-2 ${fieldControlClassName} font-mono`}
                />
                <p id="valheim-password-hint" className="mt-1.5 text-xs leading-relaxed text-gray-400">
                  {t.core.passwordHint}
                </p>

                {warnings.passwordTooShort && (
                  <p
                    role="alert"
                    className="mt-2 flex items-start gap-2 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs leading-relaxed text-amber-200"
                  >
                    <WarningIcon />
                    <span>{t.validation.passwordTooShort}</span>
                  </p>
                )}
                {warnings.passwordInServerName && (
                  <p
                    role="alert"
                    className="mt-2 flex items-start gap-2 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs leading-relaxed text-amber-200"
                  >
                    <WarningIcon />
                    <span>{t.validation.passwordInServerName}</span>
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="valheim-port" className="block text-sm font-medium text-gray-300">
                  {t.core.port}
                </label>
                <div className="mt-2 max-w-48">
                  <NumberInput
                    id="valheim-port"
                    value={config.port}
                    min={1}
                    max={65535}
                    describedBy="valheim-port-hint"
                    onChange={(port) => updateConfig('port', port)}
                  />
                </div>
                <p
                  id="valheim-port-hint"
                  className="mt-1.5 font-mono text-xs tabular-nums text-gray-400"
                >
                  {portHint}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <label
                        htmlFor="valheim-public"
                        className="cursor-pointer text-sm font-semibold text-gray-100"
                      >
                        {t.core.publicServer}
                      </label>
                      <p
                        id="valheim-public-hint"
                        className="mt-1.5 text-xs leading-relaxed text-gray-400"
                      >
                        {t.core.publicServerHint}
                      </p>
                    </div>
                    <ToggleSwitch
                      id="valheim-public"
                      checked={config.isPublic}
                      describedBy="valheim-public-hint"
                      onToggle={() => updateConfig('isPublic', !config.isPublic)}
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <label
                        htmlFor="valheim-crossplay"
                        className="cursor-pointer text-sm font-semibold text-gray-100"
                      >
                        {t.core.crossplay}
                      </label>
                      <p
                        id="valheim-crossplay-hint"
                        className="mt-1.5 text-xs leading-relaxed text-gray-400"
                      >
                        {t.core.crossplayHint}
                      </p>
                    </div>
                    <ToggleSwitch
                      id="valheim-crossplay"
                      checked={config.crossplay}
                      describedBy="valheim-crossplay-hint"
                      onToggle={() => updateConfig('crossplay', !config.crossplay)}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section
            aria-labelledby="valheim-modifiers-heading"
            className="rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
              <h2
                id="valheim-modifiers-heading"
                className="text-xs font-semibold uppercase tracking-wide text-amber-300"
              >
                {t.sections.modifiers}
              </h2>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <SelectField
                id="valheim-preset"
                label={t.modifiers.preset}
                value={config.preset}
                options={PRESET_OPTIONS}
                labels={t.modifiers.presets}
                onChange={(value) => updateConfig('preset', value)}
              />
              <SelectField
                id="valheim-combat"
                label={t.modifiers.combat}
                value={config.combat}
                options={COMBAT_OPTIONS}
                labels={t.modifiers.combatOptions}
                onChange={(value) => updateConfig('combat', value)}
              />
              <SelectField
                id="valheim-death-penalty"
                label={t.modifiers.deathPenalty}
                value={config.deathPenalty}
                options={DEATH_PENALTY_OPTIONS}
                labels={t.modifiers.deathPenaltyOptions}
                onChange={(value) => updateConfig('deathPenalty', value)}
              />
              <SelectField
                id="valheim-resources"
                label={t.modifiers.resources}
                value={config.resources}
                options={RESOURCE_OPTIONS}
                labels={t.modifiers.resourceOptions}
                onChange={(value) => updateConfig('resources', value)}
              />
              <SelectField
                id="valheim-raids"
                label={t.modifiers.raids}
                value={config.raids}
                options={RAID_OPTIONS}
                labels={t.modifiers.raidOptions}
                onChange={(value) => updateConfig('raids', value)}
              />
              <SelectField
                id="valheim-portals"
                label={t.modifiers.portals}
                value={config.portals}
                options={PORTAL_OPTIONS}
                labels={t.modifiers.portalOptions}
                onChange={(value) => updateConfig('portals', value)}
              />
            </div>

            <fieldset className="mt-6 border-t border-white/[0.10] pt-5">
              <legend className="text-sm font-medium text-gray-300">{t.modifiers.keys}</legend>
              <p className="mt-1 text-xs leading-relaxed text-gray-400">
                {t.modifiers.keysHint}
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {WORLD_KEY_OPTIONS.map((option) => {
                  const checked = config[option.key];
                  const keyId = `valheim-key-${option.key}`;
                  const label = t.modifiers.keysOptions[option.key].label;
                  const hint = t.modifiers.keysOptions[option.key].hint;
                  return (
                    <div
                      key={option.key}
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
                            -setkey {option.flag}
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
                          onToggle={() => updateConfig(option.key, !checked)}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </fieldset>
          </section>

          <section
            aria-labelledby="valheim-backups-heading"
            className="rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
                <h2
                  id="valheim-backups-heading"
                  className="text-xs font-semibold uppercase tracking-wide text-amber-300"
                >
                  {t.sections.backups}
                </h2>
              </div>
              <button
                type="button"
                aria-expanded={backupsOpen}
                aria-controls="valheim-backups-panel"
                onClick={() => setBackupsOpen((open) => !open)}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#16181d] px-2.5 py-1.5 text-xs font-medium text-gray-300 transition-colors hover:border-white/[0.18] hover:text-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 motion-reduce:transition-none"
              >
                {backupsOpen ? t.backups.hide : t.backups.show}
                <svg
                  className={`h-3.5 w-3.5 transition-transform motion-reduce:transition-none ${backupsOpen ? 'rotate-180' : ''}`}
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
              </button>
            </div>

            {backupsOpen && (
              <div
                id="valheim-backups-panel"
                className="mt-5 space-y-4 border-t border-white/[0.10] pt-5"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="valheim-save-interval"
                      className="block text-sm font-medium text-gray-300"
                    >
                      {t.backups.saveInterval}
                    </label>
                    <div className="mt-2">
                      <NumberInput
                        id="valheim-save-interval"
                        value={config.saveInterval}
                        min={60}
                        max={86400}
                        describedBy="valheim-save-interval-hint"
                        onChange={(value) => updateConfig('saveInterval', value)}
                      />
                    </div>
                    <p
                      id="valheim-save-interval-hint"
                      className="mt-1.5 text-xs leading-relaxed text-gray-400"
                    >
                      {t.backups.saveIntervalHint}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="valheim-backups-count"
                      className="block text-sm font-medium text-gray-300"
                    >
                      {t.backups.backups}
                    </label>
                    <div className="mt-2">
                      <NumberInput
                        id="valheim-backups-count"
                        value={config.backups}
                        min={1}
                        max={50}
                        describedBy="valheim-backups-count-hint"
                        onChange={(value) => updateConfig('backups', value)}
                      />
                    </div>
                    <p
                      id="valheim-backups-count-hint"
                      className="mt-1.5 text-xs leading-relaxed text-gray-400"
                    >
                      {t.backups.backupsHint}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="valheim-backup-short"
                      className="block text-sm font-medium text-gray-300"
                    >
                      {t.backups.backupShort}
                    </label>
                    <div className="mt-2">
                      <NumberInput
                        id="valheim-backup-short"
                        value={config.backupShort}
                        min={60}
                        max={86400}
                        describedBy="valheim-backup-short-hint"
                        onChange={(value) => updateConfig('backupShort', value)}
                      />
                    </div>
                    <p
                      id="valheim-backup-short-hint"
                      className="mt-1.5 text-xs leading-relaxed text-gray-400"
                    >
                      {t.backups.backupShortHint}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="valheim-backup-long"
                      className="block text-sm font-medium text-gray-300"
                    >
                      {t.backups.backupLong}
                    </label>
                    <div className="mt-2">
                      <NumberInput
                        id="valheim-backup-long"
                        value={config.backupLong}
                        min={60}
                        max={604800}
                        describedBy="valheim-backup-long-hint"
                        onChange={(value) => updateConfig('backupLong', value)}
                      />
                    </div>
                    <p
                      id="valheim-backup-long-hint"
                      className="mt-1.5 text-xs leading-relaxed text-gray-400"
                    >
                      {t.backups.backupLongHint}
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="valheim-save-dir"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.backups.saveDir}
                  </label>
                  <input
                    id="valheim-save-dir"
                    type="text"
                    value={config.saveDir ?? ''}
                    placeholder={t.backups.saveDirPlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="valheim-save-dir-hint"
                    onChange={(event) => updateConfig('saveDir', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                  <p
                    id="valheim-save-dir-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.backups.saveDirHint}
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>

        <aside
          aria-labelledby="valheim-output-heading"
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="valheim-output-heading"
            className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
            {t.output.title}
          </h2>

          <div className="overflow-hidden rounded-xl border border-white/[0.10] bg-[#111317] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#1a1d24] px-3 py-2">
              <div role="tablist" aria-label={t.output.title} className="flex flex-wrap gap-1">
                {OUTPUT_FORMATS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="tab"
                    aria-selected={format === option}
                    onClick={() => setFormat(option)}
                    className={tabClassName(format === option)}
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
