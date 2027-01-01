import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import {
  KENSHI_CONFIG_LIMITS,
  KENSHI_OUTPOST_UPKEEP_DEFAULT_CLANS,
  KENSHI_PLAYER_MODE_OPTIONS,
  KENSHI_TRANSPORT_OPTIONS,
  getDefaultKenshiServerConfig,
  serializeKenshiServerConfig,
  type KenshiPlayerMode,
  type KenshiServerConfig,
  type KenshiTransport,
} from '../utils/kenshiConfigGenerator';

export interface KenshiConfigGeneratorProps {
  lang: 'en' | 'ru';
  translations: Translations['kenshiConfigGenerator'];
}

type CopyStatus = 'copied' | 'error' | null;

const STATUS_DURATION_MS = 2000;
const FILENAME = 'meitou.server.json';

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60';

const actionButtonClassName =
  'inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 motion-reduce:transition-none';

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

function ToggleSwitch({
  id,
  checked,
  describedBy,
  disabled = false,
  onToggle,
}: {
  id: string;
  checked: boolean;
  describedBy?: string;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={onToggle}
      className={[
        'relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#16181d] motion-reduce:transition-none',
        disabled ? 'cursor-not-allowed opacity-40' : '',
        checked ? 'bg-amber-400' : 'bg-[#272b34]',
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
  disabled = false,
  onToggle,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className={`rounded-lg border border-white/[0.10] bg-[#16181d] p-4 ${
        disabled ? 'opacity-70' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <label
            htmlFor={id}
            className={`text-sm font-semibold text-gray-100 ${
              disabled ? 'cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            {label}
          </label>
          <p id={`${id}-hint`} className="mt-1.5 text-xs leading-relaxed text-gray-400">
            {hint}
          </p>
        </div>
        <ToggleSwitch
          id={id}
          checked={checked}
          disabled={disabled}
          describedBy={`${id}-hint`}
          onToggle={onToggle}
        />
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
    if (!Number.isFinite(parsed)) return;
    onChange(Math.min(max, Math.max(min, Math.round(parsed))));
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

function TextFieldCard({
  id,
  label,
  mono = false,
  placeholder,
  description,
  link,
  value,
  onChange,
}: {
  id: string;
  label: string;
  mono?: boolean;
  placeholder?: string;
  description: string;
  link?: { href: string; label: string };
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
      <label htmlFor={id} className="block text-sm font-semibold text-gray-100">
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        aria-describedby={`${id}-description`}
        onChange={(event) => onChange(event.target.value)}
        className={`${fieldControlClassName} ${mono ? 'font-mono' : ''}`}
      />
      <p id={`${id}-description`} className="text-xs leading-relaxed text-gray-400">
        {description}
        {link && (
          <>
            {' '}
            <a
              href={link.href}
              className="font-medium text-amber-300 underline decoration-amber-300/30 underline-offset-4 transition-colors hover:text-amber-200 hover:decoration-amber-200/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 motion-reduce:transition-none"
            >
              {link.label}
            </a>
          </>
        )}
      </p>
    </div>
  );
}

function NumberCard({
  id,
  label,
  description,
  value,
  min,
  max,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
      <label htmlFor={id} className="block text-sm font-semibold text-gray-100">
        {label}
      </label>
      <NumberInput
        id={id}
        value={value}
        min={min}
        max={max}
        describedBy={`${id}-description`}
        onChange={onChange}
      />
      <p id={`${id}-description`} className="text-xs leading-relaxed text-gray-400">
        {description}
      </p>
    </div>
  );
}

function SelectCard<T extends string>({
  id,
  label,
  description,
  value,
  options,
  optionLabels,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  value: T;
  options: readonly T[];
  optionLabels: Record<string, string>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
      <label htmlFor={id} className="block text-sm font-semibold text-gray-100">
        {label}
      </label>
      <select
        id={id}
        value={value}
        aria-describedby={`${id}-description`}
        onChange={(event) => onChange(event.target.value as T)}
        className={fieldControlClassName}
      >
        {options.map((option) => (
          <option key={option} value={option} className="bg-[#1e2128] text-gray-100">
            {optionLabels[option] ?? option}
          </option>
        ))}
      </select>
      <p id={`${id}-description`} className="text-xs leading-relaxed text-gray-400">
        {description}
      </p>
    </div>
  );
}

export default function KenshiConfigGenerator({
  lang,
  translations,
}: KenshiConfigGeneratorProps) {
  const t = translations;
  const [config, setConfig] = useState<KenshiServerConfig>(() => getDefaultKenshiServerConfig());
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const update = <K extends keyof KenshiServerConfig>(
    key: K,
    value: KenshiServerConfig[K],
  ) => {
    setConfig((previous) => ({ ...previous, [key]: value }));
  };

  const updateTransport = (value: KenshiTransport) => {
    setConfig((previous) => ({
      ...previous,
      transport: value,
      public: value === 'tcp' ? false : previous.public,
    }));
  };

  const updatePlayerMode = (value: KenshiPlayerMode) => {
    setConfig((previous) => {
      if (previous.playerMode === value) return { ...previous, playerMode: value };
      const next = { ...previous, playerMode: value };
      if (previous.bossAttackSlots === (previous.playerMode === 'clans' ? 1 : 0)) {
        next.bossAttackSlots = value === 'clans' ? 1 : 0;
      }
      const outpostDefault =
        previous.playerMode === 'clans' ? KENSHI_OUTPOST_UPKEEP_DEFAULT_CLANS : '0';
      if (previous.outpostUpkeep.trim() === outpostDefault) {
        next.outpostUpkeep = value === 'clans' ? KENSHI_OUTPOST_UPKEEP_DEFAULT_CLANS : '0';
      }
      const townDefault = previous.playerMode === 'clans' ? 2 : 0;
      if (previous.townPropertyUpkeep === townDefault) {
        next.townPropertyUpkeep = value === 'clans' ? 2 : 0;
      }
      return next;
    });
  };

  const output = useMemo(() => serializeKenshiServerConfig(config), [config]);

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
      trackGoal('tool_copy', { tool: 'kenshi-config-generator', file: FILENAME });
    }
  };

  const handleDownload = () => {
    const blob = new Blob([output], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = FILENAME;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    trackGoal('tool_download', { tool: 'kenshi-config-generator', file: FILENAME });
  };

  const handleReset = () => {
    setConfig(getDefaultKenshiServerConfig());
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

  const f = t.fields;

  return (
    <div lang={lang} className="w-full">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-start">
        <div className="space-y-4">
          <section aria-labelledby="kenshi-server-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
              <h2 id="kenshi-server-heading" className={sectionHeadingClassName}>
                {t.sections.server}
              </h2>
            </div>

            <div className="mt-5 space-y-3">
              <TextFieldCard
                id="kenshi-serverName"
                label={f.serverName.label}
                placeholder={f.serverName.placeholder}
                description={f.serverName.description}
                value={config.serverName}
                onChange={(value) => update('serverName', value)}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <NumberCard
                  id="kenshi-listen"
                  label={f.listen.label}
                  description={f.listen.description}
                  value={config.listen}
                  min={KENSHI_CONFIG_LIMITS.port.min}
                  max={KENSHI_CONFIG_LIMITS.port.max}
                  onChange={(value) => update('listen', value)}
                />
                <SelectCard<KenshiTransport>
                  id="kenshi-transport"
                  label={f.transport.label}
                  description={f.transport.description}
                  value={config.transport}
                  options={KENSHI_TRANSPORT_OPTIONS}
                  optionLabels={f.transport.options}
                  onChange={updateTransport}
                />
              </div>

              <TextFieldCard
                id="kenshi-listenBind"
                label={f.listenBind.label}
                placeholder={f.listenBind.placeholder}
                description={f.listenBind.description}
                value={config.listenBind}
                mono
                onChange={(value) => update('listenBind', value)}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <SelectCard<KenshiPlayerMode>
                  id="kenshi-playerMode"
                  label={f.playerMode.label}
                  description={f.playerMode.description}
                  value={config.playerMode}
                  options={KENSHI_PLAYER_MODE_OPTIONS}
                  optionLabels={f.playerMode.options}
                  onChange={updatePlayerMode}
                />
                <NumberCard
                  id="kenshi-maxPlayers"
                  label={f.maxPlayers.label}
                  description={f.maxPlayers.description}
                  value={config.maxPlayers}
                  min={KENSHI_CONFIG_LIMITS.maxPlayers.min}
                  max={KENSHI_CONFIG_LIMITS.maxPlayers.max}
                  onChange={(value) => update('maxPlayers', value)}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <NumberCard
                  id="kenshi-joinRate"
                  label={f.joinRate.label}
                  description={f.joinRate.description}
                  value={config.joinRate}
                  min={KENSHI_CONFIG_LIMITS.joinRate.min}
                  max={KENSHI_CONFIG_LIMITS.joinRate.max}
                  onChange={(value) => update('joinRate', value)}
                />
                <NumberCard
                  id="kenshi-maxQueue"
                  label={f.maxQueue.label}
                  description={f.maxQueue.description}
                  value={config.maxQueue}
                  min={KENSHI_CONFIG_LIMITS.maxQueue.min}
                  max={KENSHI_CONFIG_LIMITS.maxQueue.max}
                  onChange={(value) => update('maxQueue', value)}
                />
              </div>

              <ToggleCard
                id="kenshi-public"
                label={f.public.label}
                hint={config.transport === 'tcp' ? f.public.tcpHint : f.public.hint}
                checked={config.public && config.transport === 'udp'}
                disabled={config.transport === 'tcp'}
                onToggle={() => {
                  if (config.transport !== 'tcp') update('public', !config.public);
                }}
              />

              {config.public && config.transport === 'udp' && (
                <>
                  <TextFieldCard
                    id="kenshi-publicHost"
                    label={f.publicHost.label}
                    placeholder={f.publicHost.placeholder}
                    description={f.publicHost.description}
                    value={config.publicHost}
                    mono
                    onChange={(value) => update('publicHost', value)}
                  />
                  <NumberCard
                    id="kenshi-publicPort"
                    label={f.publicPort.label}
                    description={f.publicPort.description}
                    value={config.publicPort}
                    min={KENSHI_CONFIG_LIMITS.port.min}
                    max={KENSHI_CONFIG_LIMITS.port.max}
                    onChange={(value) => update('publicPort', value)}
                  />
                </>
              )}

              <ToggleCard
                id="kenshi-pauseWhenEmpty"
                label={f.pauseWhenEmpty.label}
                hint={f.pauseWhenEmpty.hint}
                checked={config.pauseWhenEmpty}
                onToggle={() => update('pauseWhenEmpty', !config.pauseWhenEmpty)}
              />

              <NumberCard
                id="kenshi-releaseNormalSeconds"
                label={f.releaseNormalSeconds.label}
                description={f.releaseNormalSeconds.description}
                value={config.releaseNormalSeconds}
                min={KENSHI_CONFIG_LIMITS.releaseNormalSeconds.min}
                max={KENSHI_CONFIG_LIMITS.releaseNormalSeconds.max}
                onChange={(value) => update('releaseNormalSeconds', value)}
              />

              {config.playerMode === 'clans' && (
                <ToggleCard
                  id="kenshi-hideSpeedVoters"
                  label={f.hideSpeedVoters.label}
                  hint={f.hideSpeedVoters.hint}
                  checked={config.hideSpeedVoters}
                  onToggle={() => update('hideSpeedVoters', !config.hideSpeedVoters)}
                />
              )}
            </div>
          </section>

          <section aria-labelledby="kenshi-gameplay-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
              <h2 id="kenshi-gameplay-heading" className={sectionHeadingClassName}>
                {t.sections.gameplay}
              </h2>
            </div>

            <div className="mt-5 space-y-3">
              <TextFieldCard
                id="kenshi-motd"
                label={f.motd.label}
                placeholder={f.motd.placeholder}
                description={f.motd.description}
                value={config.motd}
                onChange={(value) => update('motd', value)}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <TextFieldCard
                  id="kenshi-discordUrl"
                  label={f.discordUrl.label}
                  placeholder={f.discordUrl.placeholder}
                  description={f.discordUrl.description}
                  value={config.discordUrl}
                  mono
                  onChange={(value) => update('discordUrl', value)}
                />
                <TextFieldCard
                  id="kenshi-kofiUrl"
                  label={f.kofiUrl.label}
                  placeholder={f.kofiUrl.placeholder}
                  description={f.kofiUrl.description}
                  value={config.kofiUrl}
                  mono
                  onChange={(value) => update('kofiUrl', value)}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <TextFieldCard
                  id="kenshi-spawnTowns"
                  label={f.spawnTowns.label}
                  mono
                  placeholder={f.spawnTowns.placeholder}
                  description={f.spawnTowns.description}
                  value={config.spawnTowns}
                  onChange={(value) => update('spawnTowns', value)}
                />
                <TextFieldCard
                  id="kenshi-startStats"
                  label={f.startStats.label}
                  mono
                  placeholder={f.startStats.placeholder}
                  description={f.startStats.description}
                  value={config.startStats}
                  onChange={(value) => update('startStats', value)}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <ToggleCard
                  id="kenshi-noOfflineBreakIns"
                  label={f.noOfflineBreakIns.label}
                  hint={f.noOfflineBreakIns.hint}
                  checked={config.noOfflineBreakIns}
                  onToggle={() => update('noOfflineBreakIns', !config.noOfflineBreakIns)}
                />
                <ToggleCard
                  id="kenshi-freezeOffline"
                  label={f.freezeOffline.label}
                  hint={f.freezeOffline.hint}
                  checked={config.freezeOffline}
                  onToggle={() => update('freezeOffline', !config.freezeOffline)}
                />
                <ToggleCard
                  id="kenshi-noOfflineRaids"
                  label={f.noOfflineRaids.label}
                  hint={f.noOfflineRaids.hint}
                  checked={config.noOfflineRaids}
                  onToggle={() => update('noOfflineRaids', !config.noOfflineRaids)}
                />
                <ToggleCard
                  id="kenshi-noOfflineWar"
                  label={f.noOfflineWar.label}
                  hint={f.noOfflineWar.hint}
                  checked={config.noOfflineWar}
                  onToggle={() => update('noOfflineWar', !config.noOfflineWar)}
                />
                <ToggleCard
                  id="kenshi-localPatrols"
                  label={f.localPatrols.label}
                  hint={f.localPatrols.hint}
                  checked={config.localPatrols}
                  onToggle={() => update('localPatrols', !config.localPatrols)}
                />
              </div>

              {config.playerMode === 'clans' ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <NumberCard
                    id="kenshi-charactersPerPlayer"
                    label={f.charactersPerPlayer.label}
                    description={f.charactersPerPlayer.description}
                    value={config.charactersPerPlayer}
                    min={KENSHI_CONFIG_LIMITS.charactersPerPlayer.min}
                    max={KENSHI_CONFIG_LIMITS.charactersPerPlayer.max}
                    onChange={(value) => update('charactersPerPlayer', value)}
                  />
                  <NumberCard
                    id="kenshi-maxHousesPerTown"
                    label={f.maxHousesPerTown.label}
                    description={f.maxHousesPerTown.description}
                    value={config.maxHousesPerTown}
                    min={KENSHI_CONFIG_LIMITS.maxHousesPerTown.min}
                    max={KENSHI_CONFIG_LIMITS.maxHousesPerTown.max}
                    onChange={(value) => update('maxHousesPerTown', value)}
                  />
                </div>
              ) : (
                <NumberCard
                  id="kenshi-coopFactionSize"
                  label={f.coopFactionSize.label}
                  description={f.coopFactionSize.description}
                  value={config.coopFactionSize}
                  min={KENSHI_CONFIG_LIMITS.coopFactionSize.min}
                  max={KENSHI_CONFIG_LIMITS.coopFactionSize.max}
                  onChange={(value) => update('coopFactionSize', value)}
                />
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <NumberCard
                  id="kenshi-coopSquadSize"
                  label={f.coopSquadSize.label}
                  description={f.coopSquadSize.description}
                  value={config.coopSquadSize}
                  min={KENSHI_CONFIG_LIMITS.coopSquadSize.min}
                  max={KENSHI_CONFIG_LIMITS.coopSquadSize.max}
                  onChange={(value) => update('coopSquadSize', value)}
                />
                <NumberCard
                  id="kenshi-coopMaxSquads"
                  label={f.coopMaxSquads.label}
                  description={f.coopMaxSquads.description}
                  value={config.coopMaxSquads}
                  min={KENSHI_CONFIG_LIMITS.coopMaxSquads.min}
                  max={KENSHI_CONFIG_LIMITS.coopMaxSquads.max}
                  onChange={(value) => update('coopMaxSquads', value)}
                />
              </div>

              <NumberCard
                id="kenshi-bossAttackSlots"
                label={f.bossAttackSlots.label}
                description={f.bossAttackSlots.description}
                value={config.bossAttackSlots}
                min={KENSHI_CONFIG_LIMITS.bossAttackSlots.min}
                max={KENSHI_CONFIG_LIMITS.bossAttackSlots.max}
                onChange={(value) => update('bossAttackSlots', value)}
              />
            </div>
          </section>

          <section aria-labelledby="kenshi-upkeep-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
              <h2 id="kenshi-upkeep-heading" className={sectionHeadingClassName}>
                {t.sections.upkeep}
              </h2>
            </div>

            <div className="mt-5 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <TextFieldCard
                  id="kenshi-outpostUpkeep"
                  label={f.outpostUpkeep.label}
                  placeholder={f.outpostUpkeep.placeholder}
                  description={f.outpostUpkeep.description}
                  value={config.outpostUpkeep}
                  mono
                  onChange={(value) => update('outpostUpkeep', value)}
                />
                <NumberCard
                  id="kenshi-townPropertyUpkeep"
                  label={f.townPropertyUpkeep.label}
                  description={f.townPropertyUpkeep.description}
                  value={config.townPropertyUpkeep}
                  min={KENSHI_CONFIG_LIMITS.townPropertyUpkeep.min}
                  max={KENSHI_CONFIG_LIMITS.townPropertyUpkeep.max}
                  onChange={(value) => update('townPropertyUpkeep', value)}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <ToggleCard
                  id="kenshi-offlineUpkeep"
                  label={f.offlineUpkeep.label}
                  hint={f.offlineUpkeep.hint}
                  checked={config.offlineUpkeep}
                  onToggle={() => update('offlineUpkeep', !config.offlineUpkeep)}
                />
                <ToggleCard
                  id="kenshi-noOfflineRent"
                  label={f.noOfflineRent.label}
                  hint={f.noOfflineRent.hint}
                  checked={config.noOfflineRent}
                  onToggle={() => update('noOfflineRent', !config.noOfflineRent)}
                />
                <ToggleCard
                  id="kenshi-realDayBilling"
                  label={f.realDayBilling.label}
                  hint={f.realDayBilling.hint}
                  checked={config.realDayBilling}
                  onToggle={() => update('realDayBilling', !config.realDayBilling)}
                />
                <NumberCard
                  id="kenshi-rentGraceHours"
                  label={f.rentGraceHours.label}
                  description={f.rentGraceHours.description}
                  value={config.rentGraceHours}
                  min={KENSHI_CONFIG_LIMITS.rentGraceHours.min}
                  max={KENSHI_CONFIG_LIMITS.rentGraceHours.max}
                  onChange={(value) => update('rentGraceHours', value)}
                />
              </div>
            </div>
          </section>

          <section aria-labelledby="kenshi-admin-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
              <h2 id="kenshi-admin-heading" className={sectionHeadingClassName}>
                {t.sections.admin}
              </h2>
            </div>

            <div className="mt-5 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <TextFieldCard
                  id="kenshi-adminPassword"
                  label={f.adminPassword.label}
                  placeholder={f.adminPassword.placeholder}
                  description={f.adminPassword.description}
                  value={config.adminPassword}
                  onChange={(value) => update('adminPassword', value)}
                />
                <NumberCard
                  id="kenshi-adminPort"
                  label={f.adminPort.label}
                  description={f.adminPort.description}
                  value={config.adminPort}
                  min={KENSHI_CONFIG_LIMITS.port.min}
                  max={KENSHI_CONFIG_LIMITS.port.max}
                  onChange={(value) => update('adminPort', value)}
                />
              </div>

              <TextFieldCard
                id="kenshi-adminBind"
                label={f.adminBind.label}
                placeholder={f.adminBind.placeholder}
                description={f.adminBind.description}
                value={config.adminBind}
                mono
                onChange={(value) => update('adminBind', value)}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <TextFieldCard
                  id="kenshi-rconPassword"
                  label={f.rconPassword.label}
                  placeholder={f.rconPassword.placeholder}
                  description={f.rconPassword.description}
                  value={config.rconPassword}
                  onChange={(value) => update('rconPassword', value)}
                />
                <NumberCard
                  id="kenshi-rconPort"
                  label={f.rconPort.label}
                  description={f.rconPort.description}
                  value={config.rconPort}
                  min={KENSHI_CONFIG_LIMITS.port.min}
                  max={KENSHI_CONFIG_LIMITS.port.max}
                  onChange={(value) => update('rconPort', value)}
                />
              </div>

              <TextFieldCard
                id="kenshi-rconBind"
                label={f.rconBind.label}
                placeholder={f.rconBind.placeholder}
                description={f.rconBind.description}
                value={config.rconBind}
                mono
                onChange={(value) => update('rconBind', value)}
              />

              <TextFieldCard
                id="kenshi-hostToken"
                label={f.hostToken.label}
                placeholder={f.hostToken.placeholder}
                description={f.hostToken.description}
                value={config.hostToken}
                onChange={(value) => update('hostToken', value)}
              />

              <TextFieldCard
                id="kenshi-serverPassword"
                label={f.serverPassword.label}
                placeholder={f.serverPassword.placeholder}
                description={f.serverPassword.description}
                value={config.serverPassword}
                onChange={(value) => update('serverPassword', value)}
              />

              <TextFieldCard
                id="kenshi-pluginsDir"
                label={f.pluginsDir.label}
                placeholder={f.pluginsDir.placeholder}
                description={f.pluginsDir.description}
                link={{
                  href: `/${lang}/kenshi/guides/kenshi-ram-cpu-mod-sync-backup/#mod-sync`,
                  label: f.pluginsDir.linkLabel,
                }}
                value={config.pluginsDir}
                mono
                onChange={(value) => update('pluginsDir', value)}
              />
            </div>
          </section>

          <section aria-labelledby="kenshi-alerts-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
              <h2 id="kenshi-alerts-heading" className={sectionHeadingClassName}>
                {t.sections.alerts}
              </h2>
            </div>

            <div className="mt-5 space-y-3">
              <TextFieldCard
                id="kenshi-ticketWebhook"
                label={f.ticketWebhook.label}
                placeholder={f.ticketWebhook.placeholder}
                description={f.ticketWebhook.description}
                value={config.ticketWebhook}
                onChange={(value) => update('ticketWebhook', value)}
              />
              <TextFieldCard
                id="kenshi-moderationWebhook"
                label={f.moderationWebhook.label}
                placeholder={f.moderationWebhook.placeholder}
                description={f.moderationWebhook.description}
                value={config.moderationWebhook}
                onChange={(value) => update('moderationWebhook', value)}
              />
              <ToggleCard
                id="kenshi-combatData"
                label={f.combatData.label}
                hint={f.combatData.hint}
                checked={config.combatData}
                onToggle={() => update('combatData', !config.combatData)}
              />
            </div>
          </section>

          <aside
            aria-label={t.placementNotice.ariaLabel}
            className="rounded-xl border border-amber-300/25 bg-[#1e2128] p-4 text-xs leading-relaxed text-gray-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-5"
          >
            <p>
              {t.placementNotice.beforePath}{' '}
              <code className="rounded border border-white/[0.10] bg-[#111317] px-1.5 py-0.5 font-mono text-[11px] text-gray-300">
                {t.placementNotice.path}
              </code>{' '}
              {t.placementNotice.docker}{' '}
              {t.placementNotice.beforeLink}{' '}
              <a
                href={`/${lang}/kenshi/start-script-generator/`}
                className="font-medium text-amber-300 underline decoration-amber-300/30 underline-offset-4 transition-colors hover:text-amber-200 hover:decoration-amber-200/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 motion-reduce:transition-none"
              >
                {t.placementNotice.linkLabel}
              </a>{' '}
              {t.placementNotice.afterLink}
            </p>
          </aside>
        </div>

        <aside
          aria-labelledby="kenshi-config-output-heading"
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="kenshi-config-output-heading"
            className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
            {t.output.title}
          </h2>

          <div className="overflow-hidden rounded-xl border border-white/[0.10] bg-[#111317] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#1a1d24] px-3 py-2">
              <code className="rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 font-mono text-[11px] font-medium text-gray-300">
                {FILENAME}
              </code>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label={copyLabel}
                  className={`${actionButtonClassName} ${
                    copyStatus === 'copied'
                      ? 'border-amber-300/50 bg-amber-300/10 text-amber-300'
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
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label={t.output.reset}
                  title={t.output.reset}
                  className={actionButtonClassName}
                >
                  <ResetIcon />
                  <span>{t.output.reset}</span>
                </button>
              </div>
            </div>

            <pre className="max-h-[30rem] overflow-auto p-4 font-mono text-xs leading-relaxed text-gray-200 sm:text-[13px]">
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
