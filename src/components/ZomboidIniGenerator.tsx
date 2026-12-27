import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ClipboardEvent } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import FirewallPortLink from './FirewallPortLink';
import { useCanonicalToolUrl } from './useCanonicalToolUrl';
import {
  ZOMBOID_CONFIG_DEFAULTS,
  ZOMBOID_PRESETS,
  extractWorkshopId,
  generateServerTestIni,
  parseBulkWorkshopInput,
  type ZomboidAntiCheatMode,
  type ZomboidIniConfig,
  type ZomboidModEntry,
  type ZomboidPresetId,
} from '../utils/zomboidIniGenerator';

export interface ZomboidIniGeneratorProps {
  lang: 'en' | 'ru';
  translations: Translations['zomboidGenerator'];
}

type TabId = 'core' | 'pvp' | 'safehouse' | 'workshop' | 'world';
type CopyStatus = 'copied' | 'error' | null;
type BulkStatus = { tone: 'ok' | 'error'; message: string } | null;

const TAB_IDS: readonly TabId[] = ['core', 'pvp', 'safehouse', 'workshop', 'world'];
const PRESET_IDS: readonly ZomboidPresetId[] = ['coop', 'pvp', 'rp'];
const OUTPUT_FILENAME = 'servertest.ini';
const STATUS_DURATION_MS = 2000;

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60';

const actionButtonClassName =
  'inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 motion-reduce:transition-none';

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

function PlusIcon() {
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
      <path d="M12 5v14" />
      <path d="M5 12h14" />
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
      <path d="M4 7h16" />
      <path d="M9 7V4h6v3" />
      <path d="m6 7 1 13h10l1-13" />
      <path d="M10 11v5M14 11v5" />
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
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#16181d] motion-reduce:transition-none',
        checked ? 'bg-rose-500' : 'bg-[#272b34]',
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
          <label htmlFor={id} className="cursor-pointer text-sm font-semibold text-gray-100">
            {label}
          </label>
          <p id={`${id}-hint`} className="mt-1.5 text-xs leading-relaxed text-gray-400">
            {hint}
          </p>
        </div>
        <ToggleSwitch
          id={id}
          checked={checked}
          describedBy={`${id}-hint`}
          onToggle={onToggle}
        />
      </div>
    </div>
  );
}

function TextField({
  id,
  label,
  value,
  placeholder,
  mono = false,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  placeholder?: string;
  mono?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-300">
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => onChange(event.target.value)}
        className={`mt-2 ${fieldControlClassName}${mono ? ' font-mono' : ''}`}
      />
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

function NumberField({
  id,
  label,
  value,
  min,
  max,
  hint,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  hint: string;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-300">
        {label}
      </label>
      <div className="mt-2 max-w-56">
        <NumberInput
          id={id}
          value={value}
          min={min}
          max={max}
          describedBy={`${id}-hint`}
          onChange={onChange}
        />
      </div>
      <p id={`${id}-hint`} className="mt-1.5 text-xs leading-relaxed text-gray-400">
        {hint}
      </p>
    </div>
  );
}

function SelectField({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  options: { value: number; label: string }[];
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-300">
        {label}
      </label>
      <select
        id={id}
        value={String(value)}
        onChange={(event) => onChange(Number(event.target.value))}
        className={`mt-2 ${fieldControlClassName} font-mono tabular-nums`}
      >
        {options.map((option) => (
          <option
            key={option.value}
            value={String(option.value)}
            className="bg-[#1e2128] text-gray-100"
          >
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

const ANTI_CHEAT_KEYS = [
  'AntiCheatSafety',
  'AntiCheatSpeed',
  'AntiCheatNoClip',
  'AntiCheatHit',
  'AntiCheatPacketException',
  'AntiCheatPermission',
  'AntiCheatXP',
  'AntiCheatSafeHouse',
  'AntiCheatPlayer',
  'AntiCheatChecksum',
] as const;

const ANTI_CHEAT_MODES = [1, 2, 3, 4] as const;

export default function ZomboidIniGenerator({ lang, translations }: ZomboidIniGeneratorProps) {
  const t = translations;
  const toolUrl = useCanonicalToolUrl();

  const [config, setConfig] = useState<ZomboidIniConfig>(() => ({
    ...ZOMBOID_CONFIG_DEFAULTS,
    mods: [],
    customMaps: [],
  }));
  const [activeTab, setActiveTab] = useState<TabId>('core');
  const [activePreset, setActivePreset] = useState<ZomboidPresetId | null>(null);
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);

  const [workshopInput, setWorkshopInput] = useState('');
  const [modIdInput, setModIdInput] = useState('');
  const [mapFolderInput, setMapFolderInput] = useState('');
  const [bulkInput, setBulkInput] = useState('');
  const [bulkStatus, setBulkStatus] = useState<BulkStatus>(null);
  const [customMapsDraft, setCustomMapsDraft] = useState('');

  const nextModId = useRef(0);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const updateField = <K extends keyof ZomboidIniConfig>(
    key: K,
    value: ZomboidIniConfig[K],
  ) => {
    setConfig((previous) => ({ ...previous, [key]: value }));
    setActivePreset(null);
  };

  const applyPreset = (presetId: ZomboidPresetId) => {
    setConfig((previous) => ({ ...previous, ...ZOMBOID_PRESETS[presetId].values }));
    setActivePreset(presetId);
  };

  const parsedWorkshop = useMemo(() => extractWorkshopId(workshopInput), [workshopInput]);
  const workshopInvalid = workshopInput.trim() !== '' && parsedWorkshop === '';
  const canAddMod = parsedWorkshop !== '' || modIdInput.trim() !== '';

  const handleWorkshopBlur = () => {
    setWorkshopInput((current) => extractWorkshopId(current));
  };

  const handleWorkshopPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const extracted = extractWorkshopId(event.clipboardData.getData('text'));
    if (extracted !== '') {
      event.preventDefault();
      setWorkshopInput(extracted);
    }
  };

  const handleAddMod = () => {
    const workshopId = extractWorkshopId(workshopInput);
    const modId = modIdInput.trim();
    const mapFolder = mapFolderInput.trim();

    if (workshopId === '' && modId === '') return;

    const entry: ZomboidModEntry = {
      id: `mod-${nextModId.current++}`,
      workshopId,
      modId,
      mapFolder: mapFolder === '' ? undefined : mapFolder,
    };

    setConfig((previous) => ({ ...previous, mods: [...previous.mods, entry] }));
    setWorkshopInput('');
    setModIdInput('');
    setMapFolderInput('');
  };

  const updateModEntry = (entryId: string, patch: Partial<ZomboidModEntry>) => {
    setConfig((previous) => ({
      ...previous,
      mods: previous.mods.map((entry) =>
        entry.id === entryId ? { ...entry, ...patch } : entry,
      ),
    }));
  };

  const removeModEntry = (entryId: string) => {
    setConfig((previous) => ({
      ...previous,
      mods: previous.mods.filter((entry) => entry.id !== entryId),
    }));
  };

  const handleEntryWorkshopBlur = (entryId: string, raw: string) => {
    updateModEntry(entryId, { workshopId: extractWorkshopId(raw) });
  };

  const handleEntryWorkshopPaste = (
    event: ClipboardEvent<HTMLInputElement>,
    entryId: string,
  ) => {
    const extracted = extractWorkshopId(event.clipboardData.getData('text'));
    if (extracted !== '') {
      event.preventDefault();
      updateModEntry(entryId, { workshopId: extracted });
    }
  };

  const handleBulkAdd = () => {
    const ids = parseBulkWorkshopInput(bulkInput);
    if (ids.length === 0) {
      setBulkStatus({ tone: 'error', message: t.workshop.bulkEmpty });
      return;
    }

    const existing = new Set(
      config.mods
        .map((entry) => extractWorkshopId(entry.workshopId))
        .filter((id) => id !== ''),
    );
    const fresh = ids.filter((id) => !existing.has(id));

    if (fresh.length === 0) {
      setBulkStatus({ tone: 'error', message: t.workshop.bulkDuplicate });
      return;
    }

    const newEntries: ZomboidModEntry[] = fresh.map((id) => ({
      id: `mod-${nextModId.current++}`,
      workshopId: id,
      modId: '',
    }));

    setConfig((previous) => ({ ...previous, mods: [...previous.mods, ...newEntries] }));
    setBulkInput('');
    setBulkStatus({
      tone: 'ok',
      message: t.workshop.bulkAdded.replace('{count}', String(fresh.length)),
    });
  };

  const handleCustomMapsChange = (raw: string) => {
    setCustomMapsDraft(raw);
    const maps = raw
      .split(/[,\n;]+/)
      .map((value) => value.trim())
      .filter((value) => value !== '');
    setConfig((previous) => ({ ...previous, customMaps: maps }));
  };

  const handleCustomMapsBlur = () => {
    setCustomMapsDraft(config.customMaps.join(', '));
  };

  const workshopCount = useMemo(() => {
    const ids = new Set<string>();
    for (const entry of config.mods) {
      const id = extractWorkshopId(entry.workshopId);
      if (id !== '') ids.add(id);
    }
    return ids.size;
  }, [config.mods]);

  const modCount = useMemo(() => {
    const ids = new Set<string>();
    for (const entry of config.mods) {
      const id = entry.modId.trim().toLowerCase();
      if (id !== '') ids.add(id);
    }
    return ids.size;
  }, [config.mods]);

  const output = useMemo(() => generateServerTestIni(config, toolUrl), [config, toolUrl]);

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
      trackGoal('zomboid_ini_copy', { preset: activePreset ?? 'custom' });
      trackGoal('tool_copy', { tool: 'project-zomboid-server-ini', preset: activePreset ?? 'custom' });
    }
  };

  const handleDownload = () => {
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = OUTPUT_FILENAME;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    trackGoal('zomboid_ini_download', { preset: activePreset ?? 'custom' });
    trackGoal('tool_download', { tool: 'project-zomboid-server-ini', preset: activePreset ?? 'custom' });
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
      'rounded-md border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 motion-reduce:transition-none',
      active
        ? 'border-rose-400/50 bg-rose-500/10 text-rose-300'
        : 'border-transparent text-gray-400 hover:border-white/[0.10] hover:bg-[#272b34]/60 hover:text-gray-100',
    ].join(' ');

  return (
    <div lang={lang} className="w-full">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          {t.quickPresets.label}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {PRESET_IDS.map((presetId) => {
            const active = activePreset === presetId;
            return (
              <button
                key={presetId}
                type="button"
                aria-pressed={active}
                onClick={() => applyPreset(presetId)}
                className={[
                  'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 motion-reduce:transition-none',
                  active
                    ? 'border-rose-400/50 bg-rose-500/10 text-rose-300'
                    : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:bg-[#272b34] hover:text-gray-100',
                ].join(' ')}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-rose-500' : 'bg-gray-600'}`}
                  aria-hidden="true"
                />
                {t.quickPresets[presetId]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:items-start">
        <section className="rounded-xl border border-white/[0.10] bg-[#1e2128] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6">
          <div
            role="tablist"
            aria-label={t.tabs.label}
            className="flex flex-wrap gap-1.5 border-b border-white/[0.08] pb-4"
          >
            {TAB_IDS.map((tabId) => (
              <button
                key={tabId}
                id={`zomboid-tab-${tabId}`}
                type="button"
                role="tab"
                aria-selected={activeTab === tabId}
                aria-controls={`zomboid-panel-${tabId}`}
                tabIndex={activeTab === tabId ? 0 : -1}
                onClick={() => setActiveTab(tabId)}
                className={tabClassName(activeTab === tabId)}
              >
                {t.tabs[tabId]}
              </button>
            ))}
          </div>

          <div
            id={`zomboid-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`zomboid-tab-${activeTab}`}
            className="mt-5"
          >
            {activeTab === 'core' && (
              <div>
                <h2 className="sr-only">{t.tabs.core}</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    id="zomboid-public-name"
                    label={t.core.publicName}
                    value={config.PublicName}
                    placeholder={t.core.publicNamePlaceholder}
                    onChange={(value) => updateField('PublicName', value)}
                  />
                  <TextField
                    id="zomboid-public-description"
                    label={t.core.publicDescription}
                    value={config.PublicDescription}
                    placeholder={t.core.publicDescriptionPlaceholder}
                    onChange={(value) => updateField('PublicDescription', value)}
                  />
                  <TextField
                    id="zomboid-password"
                    label={t.core.password}
                    value={config.Password}
                    placeholder={t.core.passwordPlaceholder}
                    mono
                    onChange={(value) => updateField('Password', value)}
                  />
                  <NumberField
                    id="zomboid-max-players"
                    label={t.core.maxPlayers}
                    value={config.MaxPlayers}
                    min={2}
                    max={100}
                    hint={t.core.maxPlayersHint}
                    onChange={(value) => updateField('MaxPlayers', value)}
                  />
                  <NumberField
                    id="zomboid-default-port"
                    label={t.core.defaultPort}
                    value={config.DefaultPort}
                    min={1}
                    max={65535}
                    hint={t.core.defaultPortHint}
                    onChange={(value) => updateField('DefaultPort', value)}
                  />
                  <NumberField
                    id="zomboid-udp-port"
                    label={t.core.udpPort}
                    value={config.UDPPort}
                    min={1}
                    max={65535}
                    hint={t.core.udpPortHint}
                    onChange={(value) => updateField('UDPPort', value)}
                  />
                  <NumberField
                    id="zomboid-rcon-port"
                    label={t.core.rconPort}
                    value={config.RCONPort}
                    min={1}
                    max={65535}
                    hint={t.core.rconPortHint}
                    onChange={(value) => updateField('RCONPort', value)}
                  />
                  <TextField
                    id="zomboid-rcon-password"
                    label={t.core.rconPassword}
                    value={config.RCONPassword}
                    placeholder={t.core.rconPasswordPlaceholder}
                    mono
                    onChange={(value) => updateField('RCONPassword', value)}
                  />
                </div>

                <FirewallPortLink lang={lang} gameSlug="project-zomboid" className="mt-3 text-xs leading-relaxed text-gray-400" />

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <ToggleCard
                    id="zomboid-public"
                    label={t.core.public}
                    hint={t.core.publicHint}
                    checked={config.Public}
                    onToggle={() => updateField('Public', !config.Public)}
                  />
                  <ToggleCard
                    id="zomboid-open"
                    label={t.core.open}
                    hint={t.core.openHint}
                    checked={config.Open}
                    onToggle={() => updateField('Open', !config.Open)}
                  />
                  <ToggleCard
                    id="zomboid-pause-empty"
                    label={t.core.pauseEmpty}
                    hint={t.core.pauseEmptyHint}
                    checked={config.PauseEmpty}
                    onToggle={() => updateField('PauseEmpty', !config.PauseEmpty)}
                  />
                  <ToggleCard
                    id="zomboid-global-chat"
                    label={t.core.globalChat}
                    hint={t.core.globalChatHint}
                    checked={config.GlobalChat}
                    onToggle={() => updateField('GlobalChat', !config.GlobalChat)}
                  />
                  <ToggleCard
                    id="zomboid-voice-enable"
                    label={t.core.voiceEnable}
                    hint={t.core.voiceEnableHint}
                    checked={config.VoiceEnable}
                    onToggle={() => updateField('VoiceEnable', !config.VoiceEnable)}
                  />
                </div>
              </div>
            )}

            {activeTab === 'pvp' && (
              <div>
                <h2 className="sr-only">{t.tabs.pvp}</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <ToggleCard
                    id="zomboid-pvp"
                    label={t.pvp.pvp}
                    hint={t.pvp.pvpHint}
                    checked={config.PVP}
                    onToggle={() => updateField('PVP', !config.PVP)}
                  />
                  <ToggleCard
                    id="zomboid-safety-system"
                    label={t.pvp.safetySystem}
                    hint={t.pvp.safetySystemHint}
                    checked={config.SafetySystem}
                    onToggle={() => updateField('SafetySystem', !config.SafetySystem)}
                  />
                  <ToggleCard
                    id="zomboid-show-safety"
                    label={t.pvp.showSafety}
                    hint={t.pvp.showSafetyHint}
                    checked={config.ShowSafety}
                    onToggle={() => updateField('ShowSafety', !config.ShowSafety)}
                  />
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <NumberField
                    id="zomboid-safety-toggle-timer"
                    label={t.pvp.safetyToggleTimer}
                    value={config.SafetyToggleTimer}
                    min={0}
                    max={60}
                    hint={t.pvp.safetyToggleTimerHint}
                    onChange={(value) => updateField('SafetyToggleTimer', value)}
                  />
                  <NumberField
                    id="zomboid-safety-cooldown-timer"
                    label={t.pvp.safetyCooldownTimer}
                    value={config.SafetyCooldownTimer}
                    min={0}
                    max={60}
                    hint={t.pvp.safetyCooldownTimerHint}
                    onChange={(value) => updateField('SafetyCooldownTimer', value)}
                  />
                  <NumberField
                    id="zomboid-melee-modifier"
                    label={t.pvp.meleeModifier}
                    value={config.PVPMeleeDamageModifier}
                    min={0}
                    max={100}
                    hint={t.pvp.meleeModifierHint}
                    onChange={(value) => updateField('PVPMeleeDamageModifier', value)}
                  />
                  <NumberField
                    id="zomboid-firearm-modifier"
                    label={t.pvp.firearmModifier}
                    value={config.PVPFirearmDamageModifier}
                    min={0}
                    max={100}
                    hint={t.pvp.firearmModifierHint}
                    onChange={(value) => updateField('PVPFirearmDamageModifier', value)}
                  />
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <ToggleCard
                    id="zomboid-no-fire"
                    label={t.pvp.noFire}
                    hint={t.pvp.noFireHint}
                    checked={config.NoFire}
                    onToggle={() => updateField('NoFire', !config.NoFire)}
                  />
                </div>
              </div>
            )}

            {activeTab === 'safehouse' && (
              <div>
                <h2 className="sr-only">{t.tabs.safehouse}</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <ToggleCard
                    id="zomboid-player-safehouse"
                    label={t.safehouse.playerSafehouse}
                    hint={t.safehouse.playerSafehouseHint}
                    checked={config.PlayerSafehouse}
                    onToggle={() => updateField('PlayerSafehouse', !config.PlayerSafehouse)}
                  />
                  <ToggleCard
                    id="zomboid-admin-safehouse"
                    label={t.safehouse.adminSafehouse}
                    hint={t.safehouse.adminSafehouseHint}
                    checked={config.AdminSafehouse}
                    onToggle={() => updateField('AdminSafehouse', !config.AdminSafehouse)}
                  />
                  <ToggleCard
                    id="zomboid-safehouse-trepass"
                    label={t.safehouse.allowTrepass}
                    hint={t.safehouse.allowTrespassHint}
                    checked={config.SafehouseAllowTrepass}
                    onToggle={() =>
                      updateField('SafehouseAllowTrepass', !config.SafehouseAllowTrepass)
                    }
                  />
                  <ToggleCard
                    id="zomboid-safehouse-fire"
                    label={t.safehouse.allowFire}
                    hint={t.safehouse.allowFireHint}
                    checked={config.SafehouseAllowFire}
                    onToggle={() =>
                      updateField('SafehouseAllowFire', !config.SafehouseAllowFire)
                    }
                  />
                  <ToggleCard
                    id="zomboid-safehouse-loot"
                    label={t.safehouse.allowLoot}
                    hint={t.safehouse.allowLootHint}
                    checked={config.SafehouseAllowLoot}
                    onToggle={() =>
                      updateField('SafehouseAllowLoot', !config.SafehouseAllowLoot)
                    }
                  />
                  <ToggleCard
                    id="zomboid-safehouse-respawn"
                    label={t.safehouse.allowRespawn}
                    hint={t.safehouse.allowRespawnHint}
                    checked={config.SafehouseAllowRespawn}
                    onToggle={() =>
                      updateField('SafehouseAllowRespawn', !config.SafehouseAllowRespawn)
                    }
                  />
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <NumberField
                    id="zomboid-safehouse-days-claim"
                    label={t.safehouse.daySurvivedToClaim}
                    value={config.SafehouseDaySurvivedToClaim}
                    min={0}
                    max={1000}
                    hint={t.safehouse.daySurvivedToClaimHint}
                    onChange={(value) => updateField('SafehouseDaySurvivedToClaim', value)}
                  />
                  <NumberField
                    id="zomboid-safehouse-removal"
                    label={t.safehouse.removalTime}
                    value={config.SafeHouseRemovalTime}
                    min={0}
                    max={87600}
                    hint={t.safehouse.removalTimeHint}
                    onChange={(value) => updateField('SafeHouseRemovalTime', value)}
                  />
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <ToggleCard
                    id="zomboid-faction"
                    label={t.safehouse.faction}
                    hint={t.safehouse.factionHint}
                    checked={config.Faction}
                    onToggle={() => updateField('Faction', !config.Faction)}
                  />
                  <NumberField
                    id="zomboid-faction-days"
                    label={t.safehouse.factionDaySurvivedToCreate}
                    value={config.FactionDaySurvivedToCreate}
                    min={0}
                    max={1000}
                    hint={t.safehouse.factionDaySurvivedToCreateHint}
                    onChange={(value) => updateField('FactionDaySurvivedToCreate', value)}
                  />
                </div>
              </div>
            )}

            {activeTab === 'workshop' && (
              <div>
                <h2 className="sr-only">{t.tabs.workshop}</h2>
                <p className="text-sm font-semibold text-gray-100">{t.workshop.label}</p>
                <p className="mt-1 text-xs leading-relaxed text-gray-400">
                  {t.workshop.description}
                </p>

                <div className="mt-4 rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {t.workshop.rowLabel}
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="zomboid-workshop-id"
                        className="block text-sm font-medium text-gray-300"
                      >
                        {t.workshop.workshopId}
                      </label>
                      <input
                        id="zomboid-workshop-id"
                        type="text"
                        value={workshopInput}
                        placeholder={t.workshop.workshopIdPlaceholder}
                        autoComplete="off"
                        spellCheck={false}
                        aria-invalid={workshopInvalid || undefined}
                        onChange={(event) => setWorkshopInput(event.target.value)}
                        onBlur={handleWorkshopBlur}
                        onPaste={handleWorkshopPaste}
                        className={`mt-2 ${fieldControlClassName} font-mono`}
                      />
                      {workshopInvalid && (
                        <p role="alert" className="mt-1.5 text-xs text-rose-300">
                          {t.workshop.invalidId}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="zomboid-mod-id"
                        className="block text-sm font-medium text-gray-300"
                      >
                        {t.workshop.modId}
                      </label>
                      <input
                        id="zomboid-mod-id"
                        type="text"
                        value={modIdInput}
                        placeholder={t.workshop.modIdPlaceholder}
                        autoComplete="off"
                        spellCheck={false}
                        onChange={(event) => setModIdInput(event.target.value)}
                        className={`mt-2 ${fieldControlClassName} font-mono`}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="zomboid-map-folder"
                        className="block text-sm font-medium text-gray-300"
                      >
                        {t.workshop.mapFolder}
                      </label>
                      <input
                        id="zomboid-map-folder"
                        type="text"
                        value={mapFolderInput}
                        placeholder={t.workshop.mapFolderPlaceholder}
                        autoComplete="off"
                        spellCheck={false}
                        onChange={(event) => setMapFolderInput(event.target.value)}
                        className={`mt-2 ${fieldControlClassName} font-mono`}
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        type="button"
                        disabled={!canAddMod}
                        onClick={handleAddMod}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-200 transition-colors hover:border-rose-400/60 hover:bg-rose-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
                      >
                        <PlusIcon />
                        <span>{t.workshop.add}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      {t.workshop.listLabel}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] text-gray-500">{t.workshop.previewLabel}</span>
                      <code className="rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 font-mono text-[11px] tabular-nums text-rose-300">
                        {t.workshop.workshopPreview}={workshopCount}
                      </code>
                      <code className="rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 font-mono text-[11px] tabular-nums text-rose-300">
                        {t.workshop.modsPreview}={modCount}
                      </code>
                    </div>
                  </div>

                  {config.mods.length === 0 ? (
                    <p className="mt-2 rounded-lg border border-dashed border-white/[0.10] bg-[#16181d] px-3 py-3 text-xs leading-relaxed text-gray-400">
                      {t.workshop.empty}
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {config.mods.map((entry) => (
                        <li
                          key={entry.id}
                          className="rounded-lg border border-white/[0.10] bg-[#16181d] p-3"
                        >
                          <div className="grid gap-3 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
                            <div>
                              <label
                                htmlFor={`zomboid-entry-workshop-${entry.id}`}
                                className="block text-[10px] font-medium uppercase tracking-wide text-gray-500"
                              >
                                {t.workshop.entryWorkshopLabel}
                              </label>
                              <input
                                id={`zomboid-entry-workshop-${entry.id}`}
                                type="text"
                                value={entry.workshopId}
                                placeholder={t.workshop.workshopIdPlaceholder}
                                autoComplete="off"
                                spellCheck={false}
                                onChange={(event) =>
                                  updateModEntry(entry.id, { workshopId: event.target.value })
                                }
                                onBlur={(event) =>
                                  handleEntryWorkshopBlur(entry.id, event.target.value)
                                }
                                onPaste={(event) => handleEntryWorkshopPaste(event, entry.id)}
                                className={`mt-1 ${fieldControlClassName} font-mono text-xs`}
                              />
                            </div>
                            <div>
                              <label
                                htmlFor={`zomboid-entry-mod-${entry.id}`}
                                className="block text-[10px] font-medium uppercase tracking-wide text-gray-500"
                              >
                                {t.workshop.entryModLabel}
                              </label>
                              <input
                                id={`zomboid-entry-mod-${entry.id}`}
                                type="text"
                                value={entry.modId}
                                placeholder={t.workshop.modIdPlaceholder}
                                autoComplete="off"
                                spellCheck={false}
                                onChange={(event) =>
                                  updateModEntry(entry.id, { modId: event.target.value })
                                }
                                className={`mt-1 ${fieldControlClassName} font-mono text-xs`}
                              />
                            </div>
                            <div>
                              <label
                                htmlFor={`zomboid-entry-map-${entry.id}`}
                                className="block text-[10px] font-medium uppercase tracking-wide text-gray-500"
                              >
                                {t.workshop.entryMapLabel}
                              </label>
                              <input
                                id={`zomboid-entry-map-${entry.id}`}
                                type="text"
                                value={entry.mapFolder ?? ''}
                                placeholder={t.workshop.mapFolderPlaceholder}
                                autoComplete="off"
                                spellCheck={false}
                                onChange={(event) =>
                                  updateModEntry(entry.id, {
                                    mapFolder:
                                      event.target.value === '' ? undefined : event.target.value,
                                  })
                                }
                                className={`mt-1 ${fieldControlClassName} font-mono text-xs`}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => removeModEntry(entry.id)}
                              aria-label={t.workshop.removeLabel}
                              title={t.workshop.removeLabel}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.10] bg-[#272b34] text-gray-400 transition-colors hover:border-rose-400/50 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 motion-reduce:transition-none sm:justify-self-end"
                            >
                              <TrashIcon />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-4 rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
                  <label
                    htmlFor="zomboid-bulk-workshop"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.workshop.bulkLabel}
                  </label>
                  <textarea
                    id="zomboid-bulk-workshop"
                    rows={3}
                    value={bulkInput}
                    placeholder={t.workshop.bulkPlaceholder}
                    spellCheck={false}
                    onChange={(event) => setBulkInput(event.target.value)}
                    className={`mt-2 ${fieldControlClassName} resize-y font-mono text-xs leading-relaxed`}
                  />
                  <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <button
                      type="button"
                      onClick={handleBulkAdd}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm font-medium text-gray-200 transition-colors hover:border-rose-400/50 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 motion-reduce:transition-none"
                    >
                      <PlusIcon />
                      <span>{t.workshop.bulkButton}</span>
                    </button>
                    <p className="text-xs leading-relaxed text-gray-400">{t.workshop.bulkHint}</p>
                  </div>
                  {bulkStatus && (
                    <p
                      role="status"
                      className={`mt-2 text-xs leading-relaxed ${
                        bulkStatus.tone === 'error' ? 'text-rose-300' : 'text-emerald-300'
                      }`}
                    >
                      {bulkStatus.message}
                    </p>
                  )}
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="zomboid-custom-maps"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.workshop.mapsLabel}
                  </label>
                  <input
                    id="zomboid-custom-maps"
                    type="text"
                    value={customMapsDraft}
                    placeholder={t.workshop.mapsPlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="zomboid-custom-maps-hint"
                    onChange={(event) => handleCustomMapsChange(event.target.value)}
                    onBlur={handleCustomMapsBlur}
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                  <p
                    id="zomboid-custom-maps-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.workshop.mapsHint}
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'world' && (
              <div>
                <h2 className="sr-only">{t.tabs.world}</h2>
                <div>
                  <TextField
                    id="zomboid-reset-id"
                    label={t.world.resetId}
                    value={config.ResetID}
                    placeholder={t.world.resetIdPlaceholder}
                    mono
                    onChange={(value) => updateField('ResetID', value.replace(/\D/g, ''))}
                  />
                  <p className="mt-1.5 border-l-2 border-amber-400/50 pl-2.5 text-xs leading-relaxed text-amber-200/90">
                    {t.world.resetIdHint}
                  </p>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <ToggleCard
                    id="zomboid-sleep-allowed"
                    label={t.world.sleepAllowed}
                    hint={t.world.sleepAllowedHint}
                    checked={config.SleepAllowed}
                    onToggle={() => updateField('SleepAllowed', !config.SleepAllowed)}
                  />
                  <ToggleCard
                    id="zomboid-sleep-needed"
                    label={t.world.sleepNeeded}
                    hint={t.world.sleepNeededHint}
                    checked={config.SleepNeeded}
                    onToggle={() => updateField('SleepNeeded', !config.SleepNeeded)}
                  />
                  <ToggleCard
                    id="zomboid-drop-whitelist"
                    label={t.world.dropOffWhiteListAfterDeath}
                    hint={t.world.dropOffWhiteListAfterDeathHint}
                    checked={config.DropOffWhiteListAfterDeath}
                    onToggle={() =>
                      updateField('DropOffWhiteListAfterDeath', !config.DropOffWhiteListAfterDeath)
                    }
                  />
                </div>

                <div className="mt-6 border-t border-white/[0.08] pt-5">
                  <p className="text-sm font-semibold text-gray-100">{t.antiCheat.heading}</p>
                  <p className="mt-1 text-xs leading-relaxed text-gray-400">
                    {t.antiCheat.hint}
                  </p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {ANTI_CHEAT_KEYS.map((key) => (
                      <SelectField
                        key={key}
                        id={`zomboid-${key}`}
                        label={t.antiCheat.checks[key]}
                        value={config[key]}
                        options={ANTI_CHEAT_MODES.map((mode) => ({
                          value: mode,
                          label: t.antiCheat.modes[String(mode) as '1' | '2' | '3' | '4'],
                        }))}
                        onChange={(value) =>
                          updateField(key, value as ZomboidAntiCheatMode)
                        }
                      />
                    ))}
                  </div>
                  <div className="mt-4">
                    <ToggleCard
                      id="zomboid-do-lua-checksum"
                      label={t.antiCheat.doLuaChecksum}
                      hint={t.antiCheat.doLuaChecksumHint}
                      checked={config.DoLuaChecksum}
                      onToggle={() => updateField('DoLuaChecksum', !config.DoLuaChecksum)}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <aside
          aria-labelledby="zomboid-output-heading"
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="zomboid-output-heading"
            className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />
            {t.output.title}
          </h2>

          <div className="overflow-hidden rounded-xl border border-white/[0.10] bg-[#111317] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#1a1d24] px-3 py-2">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] font-medium text-gray-300">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />
                {t.output.filename}
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label={copyLabel}
                  className={`${actionButtonClassName} ${
                    copyStatus === 'copied'
                      ? 'border-rose-400/50 bg-rose-500/10 text-rose-300'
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

            <pre className="max-h-[32rem] overflow-auto p-4 font-mono text-xs leading-relaxed text-gray-200 sm:text-[13px]">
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

            <div className="space-y-1 border-t border-white/[0.08] px-4 py-3 text-xs leading-relaxed text-gray-400">
              <p>{t.output.pathHint}</p>
              <p className="font-mono text-[11px] tabular-nums text-gray-500">
                {t.output.portsHint}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
