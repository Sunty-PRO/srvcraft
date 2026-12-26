import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import { useCanonicalToolUrl } from './useCanonicalToolUrl';
import {
  VALHEIM_DOCKER_LIMITS,
  VALHEIM_DOCKER_PRESETS,
  findActiveValheimDockerPreset,
  generateValheimDockerCompose,
  generateValheimListFile,
  getValheimDockerDefaults,
  validateValheimDockerConfig,
  type ValheimDockerConfig,
  type ValheimDockerPreset,
} from '../utils/valheimDockerGenerator';

export interface ValheimDockerGeneratorProps {
  lang: 'en' | 'ru';
  translations: Translations['valheimDockerGenerator'];
}

type OutputTab = 'compose' | 'adminlist' | 'permittedlist';
type CopyStatus = 'copied' | 'error' | null;

const OUTPUT_TABS: readonly OutputTab[] = ['compose', 'adminlist', 'permittedlist'];

const OUTPUT_FILENAMES: Record<OutputTab, string> = {
  compose: 'docker-compose.yml',
  adminlist: 'adminlist.txt',
  permittedlist: 'permittedlist.txt',
};

const STATUS_DURATION_MS = 2000;

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/[0.15]';

const actionButtonClassName =
  'inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 motion-reduce:transition-none';

const sectionCardClassName =
  'rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6';

const sectionHeadingClassName = 'text-xs font-semibold uppercase tracking-wide text-amber-300';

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

function ToggleCard({
  id,
  label,
  hint,
  checked,
  onToggle,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <label htmlFor={id} className="cursor-pointer font-mono text-sm font-semibold text-gray-100">
            {label}
          </label>
          <p id={`${id}-hint`} className="mt-1.5 text-xs leading-relaxed text-gray-400">
            {hint}
          </p>
        </div>
        <ToggleSwitch id={id} checked={checked} describedBy={`${id}-hint`} onToggle={onToggle} />
      </div>
    </div>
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

export default function ValheimDockerGenerator({
  lang,
  translations,
}: ValheimDockerGeneratorProps) {
  const t = translations;
  const toolUrl = useCanonicalToolUrl();
  const [config, setConfig] = useState<ValheimDockerConfig>(() => getValheimDockerDefaults(lang));
  const [tab, setTab] = useState<OutputTab>('compose');
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const updateConfig = <K extends keyof ValheimDockerConfig>(
    key: K,
    value: ValheimDockerConfig[K],
  ) => {
    setConfig((previous) => ({ ...previous, [key]: value }));
  };

  const applyPreset = (preset: ValheimDockerPreset) => {
    setConfig((previous) => ({ ...previous, ...preset.values }));
  };

  const activePresetId = findActiveValheimDockerPreset(config);
  const warnings = useMemo(() => validateValheimDockerConfig(config), [config]);

  const outputs = useMemo(
    () => ({
      compose: generateValheimDockerCompose(config, toolUrl),
      adminlist: generateValheimListFile(config.adminIds, t.output.emptyList, toolUrl),
      permittedlist: generateValheimListFile(config.permittedIds, t.output.emptyList, toolUrl),
    }),
    [config, t.output.emptyList, toolUrl],
  );

  const output = outputs[tab];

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
    if (succeeded) trackGoal('tool_copy', { tool: 'valheim-docker-compose' });
  };

  const handleDownload = () => {
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = OUTPUT_FILENAMES[tab];
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    trackGoal('tool_download', { tool: 'valheim-docker-compose' });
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

  return (
    <div lang={lang} className="w-full">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          {t.quickPresets.label}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {VALHEIM_DOCKER_PRESETS.map((preset) => {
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

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:items-start">
        <div className="space-y-4">
          <section
            aria-labelledby="valheim-docker-server-heading"
            className={sectionCardClassName}
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
              <h2 id="valheim-docker-server-heading" className={sectionHeadingClassName}>
                {t.sections.server}
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="valheim-docker-server-name"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.serverName.label}
                  </label>
                  <input
                    id="valheim-docker-server-name"
                    type="text"
                    value={config.serverName}
                    placeholder={t.fields.serverName.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => updateConfig('serverName', event.target.value)}
                    className={`mt-2 ${fieldControlClassName}`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="valheim-docker-world-name"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.worldName.label}
                  </label>
                  <input
                    id="valheim-docker-world-name"
                    type="text"
                    value={config.worldName}
                    placeholder={t.fields.worldName.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => updateConfig('worldName', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="valheim-docker-server-pass"
                  className="block font-mono text-sm font-medium text-gray-300"
                >
                  {t.fields.serverPass.label}
                </label>
                <input
                  id="valheim-docker-server-pass"
                  type="text"
                  value={config.serverPass}
                  placeholder={t.fields.serverPass.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="valheim-docker-server-pass-hint"
                  onChange={(event) => updateConfig('serverPass', event.target.value)}
                  className={`mt-2 ${fieldControlClassName} font-mono`}
                />
                <p
                  id="valheim-docker-server-pass-hint"
                  className="mt-1.5 text-xs leading-relaxed text-gray-400"
                >
                  {t.fields.serverPass.hint}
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
                <label
                  htmlFor="valheim-docker-server-public"
                  className="block font-mono text-sm font-medium text-gray-300"
                >
                  {t.fields.serverPublic.label}
                </label>
                <select
                  id="valheim-docker-server-public"
                  value={config.serverPublic ? 'true' : 'false'}
                  aria-describedby="valheim-docker-server-public-hint"
                  onChange={(event) => updateConfig('serverPublic', event.target.value === 'true')}
                  className={`mt-2 ${fieldControlClassName} font-mono`}
                >
                  <option value="true" className="bg-[#1e2128] text-gray-100">
                    {t.fields.serverPublic.optionTrue}
                  </option>
                  <option value="false" className="bg-[#1e2128] text-gray-100">
                    {t.fields.serverPublic.optionFalse}
                  </option>
                </select>
                <p
                  id="valheim-docker-server-public-hint"
                  className="mt-1.5 text-xs leading-relaxed text-gray-400"
                >
                  {t.fields.serverPublic.hint}
                </p>
              </div>

              <div>
                <label
                  htmlFor="valheim-docker-server-args"
                  className="block font-mono text-sm font-medium text-gray-300"
                >
                  {t.fields.serverArgs.label}
                </label>
                <input
                  id="valheim-docker-server-args"
                  type="text"
                  value={config.serverArgs}
                  placeholder={t.fields.serverArgs.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="valheim-docker-server-args-hint"
                  onChange={(event) => updateConfig('serverArgs', event.target.value)}
                  className={`mt-2 ${fieldControlClassName} font-mono`}
                />
                <p
                  id="valheim-docker-server-args-hint"
                  className="mt-1.5 text-xs leading-relaxed text-gray-400"
                >
                  {t.fields.serverArgs.hint}
                </p>
              </div>
            </div>
          </section>

          <section aria-labelledby="valheim-docker-mods-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
              <h2 id="valheim-docker-mods-heading" className={sectionHeadingClassName}>
                {t.sections.mods}
              </h2>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <ToggleCard
                id="valheim-docker-bepinex"
                label={t.fields.bepinex.label}
                hint={t.fields.bepinex.hint}
                checked={config.bepinex}
                onToggle={() =>
                  setConfig((previous) => {
                    const next = !previous.bepinex;
                    return { ...previous, bepinex: next, valheimPlus: next ? false : previous.valheimPlus };
                  })
                }
              />
              <ToggleCard
                id="valheim-docker-valheim-plus"
                label={t.fields.valheimPlus.label}
                hint={t.fields.valheimPlus.hint}
                checked={config.valheimPlus}
                onToggle={() =>
                  setConfig((previous) => {
                    const next = !previous.valheimPlus;
                    return { ...previous, valheimPlus: next, bepinex: next ? false : previous.bepinex };
                  })
                }
              />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-gray-500">{t.fields.modsNotice}</p>
          </section>

          <section
            aria-labelledby="valheim-docker-backups-heading"
            className={sectionCardClassName}
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
              <h2 id="valheim-docker-backups-heading" className={sectionHeadingClassName}>
                {t.sections.backups}
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <ToggleCard
                id="valheim-docker-backups"
                label={t.fields.backups.label}
                hint={t.fields.backups.hint}
                checked={config.backups}
                onToggle={() => updateConfig('backups', !config.backups)}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="valheim-docker-backups-cron"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.backupsCron.label}
                  </label>
                  <input
                    id="valheim-docker-backups-cron"
                    type="text"
                    value={config.backupsCron}
                    placeholder={t.fields.backupsCron.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="valheim-docker-backups-cron-hint"
                    onChange={(event) => updateConfig('backupsCron', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                  <p
                    id="valheim-docker-backups-cron-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.backupsCron.hint}
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="valheim-docker-backups-max-age"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.backupsMaxAge.label}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="valheim-docker-backups-max-age"
                      value={config.backupsMaxAge}
                      min={VALHEIM_DOCKER_LIMITS.backupsMaxAge.min}
                      max={VALHEIM_DOCKER_LIMITS.backupsMaxAge.max}
                      describedBy="valheim-docker-backups-max-age-hint"
                      onChange={(value) => updateConfig('backupsMaxAge', value)}
                    />
                  </div>
                  <p
                    id="valheim-docker-backups-max-age-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.backupsMaxAge.hint}
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="valheim-docker-update-cron"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.updateCron.label}
                  </label>
                  <input
                    id="valheim-docker-update-cron"
                    type="text"
                    value={config.updateCron}
                    placeholder={t.fields.updateCron.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="valheim-docker-update-cron-hint"
                    onChange={(event) => updateConfig('updateCron', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                  <p
                    id="valheim-docker-update-cron-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.updateCron.hint}
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="valheim-docker-restart-cron"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.restartCron.label}
                  </label>
                  <input
                    id="valheim-docker-restart-cron"
                    type="text"
                    value={config.restartCron}
                    placeholder={t.fields.restartCron.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="valheim-docker-restart-cron-hint"
                    onChange={(event) => updateConfig('restartCron', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                  <p
                    id="valheim-docker-restart-cron-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.restartCron.hint}
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="valheim-docker-tz"
                  className="block font-mono text-sm font-medium text-gray-300"
                >
                  {t.fields.tz.label}
                </label>
                <input
                  id="valheim-docker-tz"
                  type="text"
                  value={config.tz}
                  placeholder={t.fields.tz.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="valheim-docker-tz-hint"
                  onChange={(event) => updateConfig('tz', event.target.value)}
                  className={`mt-2 max-w-xs ${fieldControlClassName} font-mono`}
                />
                <p id="valheim-docker-tz-hint" className="mt-1.5 text-xs leading-relaxed text-gray-400">
                  {t.fields.tz.hint}
                </p>
              </div>
            </div>
          </section>

          <section aria-labelledby="valheim-docker-hooks-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
              <h2 id="valheim-docker-hooks-heading" className={sectionHeadingClassName}>
                {t.sections.hooks}
              </h2>
            </div>

            <div className="mt-5">
              <label
                htmlFor="valheim-docker-webhook"
                className="block font-mono text-sm font-medium text-gray-300"
              >
                {t.fields.webhookUrl.label}
              </label>
              <input
                id="valheim-docker-webhook"
                type="url"
                value={config.webhookUrl}
                placeholder={t.fields.webhookUrl.placeholder}
                autoComplete="off"
                spellCheck={false}
                aria-describedby="valheim-docker-webhook-hint"
                onChange={(event) => updateConfig('webhookUrl', event.target.value)}
                className={`mt-2 ${fieldControlClassName} font-mono`}
              />
              <p
                id="valheim-docker-webhook-hint"
                className="mt-1.5 text-xs leading-relaxed text-gray-400"
              >
                {t.fields.webhookUrl.hint}
              </p>
            </div>
          </section>

          <section aria-labelledby="valheim-docker-lists-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
              <h2 id="valheim-docker-lists-heading" className={sectionHeadingClassName}>
                {t.sections.lists}
              </h2>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="valheim-docker-admin-ids"
                  className="block text-sm font-medium text-gray-300"
                >
                  {t.fields.adminIds.label}
                </label>
                <textarea
                  id="valheim-docker-admin-ids"
                  value={config.adminIds}
                  placeholder={t.fields.adminIds.placeholder}
                  rows={6}
                  spellCheck={false}
                  aria-describedby="valheim-docker-admin-ids-hint"
                  onChange={(event) => updateConfig('adminIds', event.target.value)}
                  className={`mt-2 min-h-36 resize-y ${fieldControlClassName} font-mono text-xs leading-relaxed`}
                />
                <p
                  id="valheim-docker-admin-ids-hint"
                  className="mt-1.5 text-xs leading-relaxed text-gray-400"
                >
                  {t.fields.adminIds.hint}
                </p>
              </div>
              <div>
                <label
                  htmlFor="valheim-docker-permitted-ids"
                  className="block text-sm font-medium text-gray-300"
                >
                  {t.fields.permittedIds.label}
                </label>
                <textarea
                  id="valheim-docker-permitted-ids"
                  value={config.permittedIds}
                  placeholder={t.fields.permittedIds.placeholder}
                  rows={6}
                  spellCheck={false}
                  aria-describedby="valheim-docker-permitted-ids-hint"
                  onChange={(event) => updateConfig('permittedIds', event.target.value)}
                  className={`mt-2 min-h-36 resize-y ${fieldControlClassName} font-mono text-xs leading-relaxed`}
                />
                <p
                  id="valheim-docker-permitted-ids-hint"
                  className="mt-1.5 text-xs leading-relaxed text-gray-400"
                >
                  {t.fields.permittedIds.hint}
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside
          aria-labelledby="valheim-docker-output-heading"
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="valheim-docker-output-heading"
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
