import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import {
  KENSHI_CONFIG_LIMITS,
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

function ChevronIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0 text-gray-400 transition-transform group-open:rotate-180 motion-reduce:transition-none"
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
        'relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#16181d] motion-reduce:transition-none',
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
        <div className="min-w-0 flex-1">
          <label htmlFor={id} className="cursor-pointer text-sm font-semibold text-gray-100">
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
  decimals = 0,
  describedBy,
  onChange,
}: {
  id: string;
  value: number;
  min: number;
  max: number;
  decimals?: number;
  describedBy?: string;
  onChange: (value: number) => void;
}) {
  const step = decimals > 0 ? 1 / 10 ** decimals : 1;
  const normalize = (raw: number): number => {
    const factor = 10 ** decimals;
    const clamped = Math.min(max, Math.max(min, raw));
    return Math.round(clamped * factor) / factor;
  };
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
    onChange(normalize(parsed));
  };

  const handleBlur = () => {
    if (draft.trim() === '' || !Number.isFinite(Number(draft))) {
      setDraft(String(value));
      return;
    }
    const next = normalize(Number(draft));
    onChange(next);
    setDraft(String(next));
  };

  return (
    <input
      id={id}
      type="number"
      inputMode={decimals > 0 ? 'decimal' : 'numeric'}
      min={min}
      max={max}
      step={step}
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
  value,
  onChange,
}: {
  id: string;
  label: string;
  mono?: boolean;
  placeholder?: string;
  description: string;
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
  decimals = 0,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  value: number;
  min: number;
  max: number;
  decimals?: number;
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
        decimals={decimals}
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
                  onChange={(value) => update('transport', value)}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <SelectCard<KenshiPlayerMode>
                  id="kenshi-playerMode"
                  label={f.playerMode.label}
                  description={f.playerMode.description}
                  value={config.playerMode}
                  options={KENSHI_PLAYER_MODE_OPTIONS}
                  optionLabels={f.playerMode.options}
                  onChange={(value) => update('playerMode', value)}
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

              <ToggleCard
                id="kenshi-public"
                label={f.public.label}
                hint={f.public.hint}
                checked={config.public}
                onToggle={() => update('public', !config.public)}
              />

              {config.public && (
                <NumberCard
                  id="kenshi-publicPort"
                  label={f.publicPort.label}
                  description={f.publicPort.description}
                  value={config.publicPort}
                  min={KENSHI_CONFIG_LIMITS.port.min}
                  max={KENSHI_CONFIG_LIMITS.port.max}
                  onChange={(value) => update('publicPort', value)}
                />
              )}

              <ToggleCard
                id="kenshi-pauseWhenEmpty"
                label={f.pauseWhenEmpty.label}
                hint={f.pauseWhenEmpty.hint}
                checked={config.pauseWhenEmpty}
                onToggle={() => update('pauseWhenEmpty', !config.pauseWhenEmpty)}
              />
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
                id="kenshi-spawnTowns"
                label={f.spawnTowns.label}
                mono
                placeholder={f.spawnTowns.placeholder}
                description={f.spawnTowns.description}
                value={config.spawnTowns}
                onChange={(value) => update('spawnTowns', value)}
              />
            </div>
          </section>

          <section
            aria-labelledby="kenshi-offline-pvp-heading"
            className={sectionCardClassName}
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
              <h2 id="kenshi-offline-pvp-heading" className={sectionHeadingClassName}>
                {t.sections.offlinePvp}
              </h2>
            </div>

            <div className="mt-5 space-y-3">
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
                  id="kenshi-offlineCagesOpen"
                  label={f.offlineCagesOpen.label}
                  hint={f.offlineCagesOpen.hint}
                  checked={config.offlineCagesOpen}
                  onToggle={() => update('offlineCagesOpen', !config.offlineCagesOpen)}
                />
                <ToggleCard
                  id="kenshi-mutualWar"
                  label={f.mutualWar.label}
                  hint={f.mutualWar.hint}
                  checked={config.mutualWar}
                  onToggle={() => update('mutualWar', !config.mutualWar)}
                />
              </div>

              <TextFieldCard
                id="kenshi-pvpZone"
                label={f.pvpZone.label}
                mono
                placeholder={f.pvpZone.placeholder}
                description={f.pvpZone.description}
                value={config.pvpZone}
                onChange={(value) => update('pvpZone', value)}
              />
            </div>
          </section>

          <section
            aria-labelledby="kenshi-squad-limits-heading"
            className={sectionCardClassName}
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
              <h2 id="kenshi-squad-limits-heading" className={sectionHeadingClassName}>
                {t.sections.squadLimits}
              </h2>
            </div>

            <div className="mt-5 space-y-3">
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
                <NumberCard
                  id="kenshi-coopFactionSize"
                  label={f.coopFactionSize.label}
                  description={f.coopFactionSize.description}
                  value={config.coopFactionSize}
                  min={KENSHI_CONFIG_LIMITS.coopSize.min}
                  max={KENSHI_CONFIG_LIMITS.coopSize.max}
                  onChange={(value) => update('coopFactionSize', value)}
                />
                <NumberCard
                  id="kenshi-coopSquadSize"
                  label={f.coopSquadSize.label}
                  description={f.coopSquadSize.description}
                  value={config.coopSquadSize}
                  min={KENSHI_CONFIG_LIMITS.coopSize.min}
                  max={KENSHI_CONFIG_LIMITS.coopSize.max}
                  onChange={(value) => update('coopSquadSize', value)}
                />
                <NumberCard
                  id="kenshi-coopMaxSquads"
                  label={f.coopMaxSquads.label}
                  description={f.coopMaxSquads.description}
                  value={config.coopMaxSquads}
                  min={KENSHI_CONFIG_LIMITS.coopSize.min}
                  max={KENSHI_CONFIG_LIMITS.coopSize.max}
                  onChange={(value) => update('coopMaxSquads', value)}
                />
              </div>
            </div>
          </section>

          <details className={`group ${sectionCardClassName}`}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
                <span className={sectionHeadingClassName}>{t.sections.respawnEconomy}</span>
              </span>
              <ChevronIcon />
            </summary>

            <div className="mt-5 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <ToggleCard
                  id="kenshi-vendorRespawn"
                  label={f.vendorRespawn.label}
                  hint={f.vendorRespawn.hint}
                  checked={config.vendorRespawn}
                  onToggle={() => update('vendorRespawn', !config.vendorRespawn)}
                />
                <ToggleCard
                  id="kenshi-dailyRestock"
                  label={f.dailyRestock.label}
                  hint={f.dailyRestock.hint}
                  checked={config.dailyRestock}
                  onToggle={() => update('dailyRestock', !config.dailyRestock)}
                />
                <ToggleCard
                  id="kenshi-perPlayerVendorCats"
                  label={f.perPlayerVendorCats.label}
                  hint={f.perPlayerVendorCats.hint}
                  checked={config.perPlayerVendorCats}
                  onToggle={() => update('perPlayerVendorCats', !config.perPlayerVendorCats)}
                />
                <ToggleCard
                  id="kenshi-learnInPlace"
                  label={f.learnInPlace.label}
                  hint={f.learnInPlace.hint}
                  checked={config.learnInPlace}
                  onToggle={() => update('learnInPlace', !config.learnInPlace)}
                />
                <ToggleCard
                  id="kenshi-realDayBilling"
                  label={f.realDayBilling.label}
                  hint={f.realDayBilling.hint}
                  checked={config.realDayBilling}
                  onToggle={() => update('realDayBilling', !config.realDayBilling)}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <NumberCard
                  id="kenshi-bossRespawn"
                  label={f.bossRespawn.label}
                  description={f.bossRespawn.description}
                  value={config.bossRespawn}
                  min={KENSHI_CONFIG_LIMITS.respawnHours.min}
                  max={KENSHI_CONFIG_LIMITS.respawnHours.max}
                  onChange={(value) => update('bossRespawn', value)}
                />
                <NumberCard
                  id="kenshi-bossRegear"
                  label={f.bossRegear.label}
                  description={f.bossRegear.description}
                  value={config.bossRegear}
                  min={KENSHI_CONFIG_LIMITS.respawnHours.min}
                  max={KENSHI_CONFIG_LIMITS.respawnHours.max}
                  onChange={(value) => update('bossRegear', value)}
                />
                <NumberCard
                  id="kenshi-nestRespawn"
                  label={f.nestRespawn.label}
                  description={f.nestRespawn.description}
                  value={config.nestRespawn}
                  min={KENSHI_CONFIG_LIMITS.respawnHours.min}
                  max={KENSHI_CONFIG_LIMITS.respawnHours.max}
                  onChange={(value) => update('nestRespawn', value)}
                />
                <NumberCard
                  id="kenshi-lootRespawn"
                  label={f.lootRespawn.label}
                  description={f.lootRespawn.description}
                  value={config.lootRespawn}
                  min={KENSHI_CONFIG_LIMITS.respawnHours.min}
                  max={KENSHI_CONFIG_LIMITS.respawnHours.max}
                  onChange={(value) => update('lootRespawn', value)}
                />
                <NumberCard
                  id="kenshi-uniqueRespawn"
                  label={f.uniqueRespawn.label}
                  description={f.uniqueRespawn.description}
                  value={config.uniqueRespawn}
                  min={KENSHI_CONFIG_LIMITS.respawnHours.min}
                  max={KENSHI_CONFIG_LIMITS.respawnHours.max}
                  onChange={(value) => update('uniqueRespawn', value)}
                />
                <NumberCard
                  id="kenshi-blueprintRecovery"
                  label={f.blueprintRecovery.label}
                  description={f.blueprintRecovery.description}
                  value={config.blueprintRecovery}
                  min={KENSHI_CONFIG_LIMITS.blueprintRecovery.min}
                  max={KENSHI_CONFIG_LIMITS.blueprintRecovery.max}
                  onChange={(value) => update('blueprintRecovery', value)}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <TextFieldCard
                  id="kenshi-outpostUpkeep"
                  label={f.outpostUpkeep.label}
                  mono
                  placeholder={f.outpostUpkeep.placeholder}
                  description={f.outpostUpkeep.description}
                  value={config.outpostUpkeep}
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
            </div>
          </details>

          <details className={`group ${sectionCardClassName}`}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
                <span className={sectionHeadingClassName}>{t.sections.chatQol}</span>
              </span>
              <ChevronIcon />
            </summary>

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
                <ToggleCard
                  id="kenshi-noVoice"
                  label={f.noVoice.label}
                  hint={f.noVoice.hint}
                  checked={config.noVoice}
                  onToggle={() => update('noVoice', !config.noVoice)}
                />
                <ToggleCard
                  id="kenshi-noCameraLeash"
                  label={f.noCameraLeash.label}
                  hint={f.noCameraLeash.hint}
                  checked={config.noCameraLeash}
                  onToggle={() => update('noCameraLeash', !config.noCameraLeash)}
                />
                <ToggleCard
                  id="kenshi-playerQuicksaves"
                  label={f.playerQuicksaves.label}
                  hint={f.playerQuicksaves.hint}
                  checked={config.playerQuicksaves}
                  onToggle={() => update('playerQuicksaves', !config.playerQuicksaves)}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <NumberCard
                  id="kenshi-voiceRadius"
                  label={f.voiceRadius.label}
                  description={f.voiceRadius.description}
                  value={config.voiceRadius}
                  min={KENSHI_CONFIG_LIMITS.radius.min}
                  max={KENSHI_CONFIG_LIMITS.radius.max}
                  onChange={(value) => update('voiceRadius', value)}
                />
                <NumberCard
                  id="kenshi-chatLocalRadius"
                  label={f.chatLocalRadius.label}
                  description={f.chatLocalRadius.description}
                  value={config.chatLocalRadius}
                  min={KENSHI_CONFIG_LIMITS.radius.min}
                  max={KENSHI_CONFIG_LIMITS.radius.max}
                  onChange={(value) => update('chatLocalRadius', value)}
                />
                <NumberCard
                  id="kenshi-sparringXp"
                  label={f.sparringXp.label}
                  description={f.sparringXp.description}
                  value={config.sparringXp}
                  min={KENSHI_CONFIG_LIMITS.sparringXp.min}
                  max={KENSHI_CONFIG_LIMITS.sparringXp.max}
                  decimals={2}
                  onChange={(value) => update('sparringXp', value)}
                />
                <NumberCard
                  id="kenshi-interactionTime"
                  label={f.interactionTime.label}
                  description={f.interactionTime.description}
                  value={config.interactionTime}
                  min={KENSHI_CONFIG_LIMITS.interactionTime.min}
                  max={KENSHI_CONFIG_LIMITS.interactionTime.max}
                  decimals={2}
                  onChange={(value) => update('interactionTime', value)}
                />
              </div>
            </div>
          </details>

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
            </div>
          </section>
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
