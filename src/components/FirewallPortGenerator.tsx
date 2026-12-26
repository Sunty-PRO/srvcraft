import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FIREWALL_PORT_PRESETS,
  getFirewallPreset,
  type FirewallGameId,
} from '../data/firewallPortPresets';
import { getGameBySlug } from '../data/games';
import { getTranslations, type Lang, type Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import {
  cleanRuleName,
  DEFAULT_LAN_IP,
  generateFirewalldRules,
  generateIptablesRules,
  generatePowerShellRules,
  generateRouterRows,
  generateUfwRules,
  isValidIpv4,
  parsePortSpec,
  sanitizeIpInput,
  sanitizePortInput,
  serializeRouterTable,
  type ActivePortRule,
  type FirewallProtocol,
} from '../utils/firewallPortGenerator';
import InfraRecommendationCard from './InfraRecommendationCard';
import { useCanonicalToolUrl } from './useCanonicalToolUrl';

export interface FirewallPortGeneratorProps {
  lang: Lang;
}

type OutputTab = 'windows' | 'ufw' | 'firewalld' | 'iptables' | 'router';
type CopyStatus = 'copied' | 'error' | null;

interface EditableRule {
  id: string;
  name: string;
  ports: string;
  protocol: FirewallProtocol;
  enabled: boolean;
  custom: boolean;
}

const OUTPUT_TABS: readonly OutputTab[] = [
  'windows',
  'ufw',
  'firewalld',
  'iptables',
  'router',
];

const OUTPUT_FILENAMES: Record<OutputTab, string> = {
  windows: 'firewall-rules.ps1',
  ufw: 'firewall-ufw.sh',
  firewalld: 'firewall-firewalld.sh',
  iptables: 'firewall-iptables.sh',
  router: 'port-forwarding.txt',
};

const PROTOCOL_OPTIONS: readonly FirewallProtocol[] = ['tcp', 'udp', 'both'];

const STATUS_DURATION_MS = 2000;

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/[0.15] motion-reduce:transition-none';

const actionButtonClassName =
  'inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/[0.25] disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none';

function buildEditableRules(
  presetId: FirewallGameId,
  copy: Translations['firewallPortGenerator'],
): EditableRule[] {
  const preset = getFirewallPreset(presetId);
  return preset.rules.map((rule, index) => ({
    id: `${presetId}-${rule.key}-${index}`,
    name: copy.ruleNames[rule.key],
    ports: rule.ports,
    protocol: rule.protocol,
    enabled: rule.enabled,
    custom: presetId === 'custom',
  }));
}

function presetLabel(id: FirewallGameId, customLabel: string): string {
  if (id === 'custom') return customLabel;
  return getGameBySlug(id)?.name ?? id;
}

function presetColor(id: FirewallGameId): string {
  if (id === 'custom') return '#9ca3af';
  return getGameBySlug(id)?.hex ?? '#9ca3af';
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

function RemoveIcon() {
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
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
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

interface RuleRowProps {
  rule: EditableRule;
  color: string;
  copy: Translations['firewallPortGenerator'];
  onUpdate: (patch: Partial<Pick<EditableRule, 'name' | 'ports' | 'protocol' | 'enabled'>>) => void;
  onRemove: () => void;
}

function RuleRow({ rule, color, copy, onUpdate, onRemove }: RuleRowProps) {
  const inputBaseId = `firewall-rule-${rule.id}`;
  const nameId = `${inputBaseId}-name`;
  const portId = `${inputBaseId}-port`;
  const protocolId = `${inputBaseId}-protocol`;
  const errorId = `${inputBaseId}-port-error`;

  const parsedPort = parsePortSpec(rule.ports);
  const portInvalid =
    parsedPort === null && (rule.enabled || rule.ports.trim().length > 0);
  const displayName =
    cleanRuleName(rule.name) ||
    copy.ui.ruleFallback.replace('{port}', rule.ports.trim() || '—');

  return (
    <div
      className={[
        'rounded-lg border bg-[#16181d] p-3 transition-colors sm:p-4',
        rule.enabled ? 'border-white/[0.10]' : 'border-white/[0.06]',
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={rule.enabled}
          aria-label={copy.ui.enableRule.replace('{name}', displayName)}
          onClick={() => onUpdate({ enabled: !rule.enabled })}
          className="relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/[0.30] focus-visible:ring-offset-2 focus-visible:ring-offset-[#16181d] motion-reduce:transition-none"
          style={{ backgroundColor: rule.enabled ? color : '#272b34' }}
        >
          <span
            aria-hidden="true"
            className={[
              'block h-5 w-5 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none',
              rule.enabled ? 'translate-x-5' : 'translate-x-0',
            ].join(' ')}
          />
        </button>

        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <label
              htmlFor={nameId}
              className="block text-[11px] font-medium uppercase tracking-wide text-gray-500"
            >
              {copy.ui.ruleName}
            </label>
            <input
              id={nameId}
              type="text"
              value={rule.name}
              maxLength={64}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => onUpdate({ name: event.target.value })}
              className={`mt-1 ${fieldControlClassName} font-medium`}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-[minmax(0,10rem)_minmax(0,9rem)]">
            <div>
              <label
                htmlFor={portId}
                className="block text-[11px] font-medium uppercase tracking-wide text-gray-500"
              >
                {copy.ui.portLabel}
              </label>
              <input
                id={portId}
                type="text"
                inputMode="numeric"
                value={rule.ports}
                maxLength={11}
                autoComplete="off"
                spellCheck={false}
                placeholder={copy.ui.portPlaceholder}
                aria-invalid={portInvalid}
                aria-describedby={portInvalid ? errorId : undefined}
                onChange={(event) => onUpdate({ ports: sanitizePortInput(event.target.value) })}
                className={[
                  'mt-1 w-full rounded-lg border bg-[#272b34] px-3 py-2 font-mono text-sm tabular-nums text-gray-100 transition-colors placeholder:text-gray-500 focus:outline-none focus-visible:ring-2 motion-reduce:transition-none',
                  portInvalid
                    ? 'border-rose-500/60 focus:border-rose-400 focus-visible:ring-rose-400/40'
                    : 'border-white/[0.10] focus:border-white/[0.25] focus-visible:ring-white/[0.15]',
                ].join(' ')}
              />
            </div>

            <div>
              <label
                htmlFor={protocolId}
                className="block text-[11px] font-medium uppercase tracking-wide text-gray-500"
              >
                {copy.ui.protocolLabel}
              </label>
              <select
                id={protocolId}
                value={rule.protocol}
                onChange={(event) =>
                  onUpdate({ protocol: event.target.value as FirewallProtocol })
                }
                className={`mt-1 ${fieldControlClassName}`}
              >
                {PROTOCOL_OPTIONS.map((protocol) => (
                  <option
                    key={protocol}
                    value={protocol}
                    className="bg-[#1e2128] text-gray-100"
                  >
                    {copy.ui.protocols[protocol]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {portInvalid && (
            <p id={errorId} className="text-xs leading-relaxed text-rose-400">
              {copy.ui.invalidPort}
            </p>
          )}
        </div>

        {rule.custom && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={copy.ui.removeRule.replace('{name}', displayName)}
            title={copy.ui.removeRule.replace('{name}', displayName)}
            className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/[0.10] bg-[#272b34] text-gray-400 transition-colors hover:border-rose-500/40 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/[0.25] motion-reduce:transition-none"
          >
            <RemoveIcon />
          </button>
        )}
      </div>
    </div>
  );
}

export default function FirewallPortGenerator({ lang }: FirewallPortGeneratorProps) {
  const t = getTranslations(lang).firewallPortGenerator;
  const toolUrl = useCanonicalToolUrl(
    `https://srvcraft.pro/${lang}/tools/firewall-port-generator/`,
  );

  const [selectedGame, setSelectedGame] = useState<FirewallGameId>('minecraft');
  const [rules, setRules] = useState<EditableRule[]>(() =>
    buildEditableRules('minecraft', t),
  );
  const [lanIp, setLanIp] = useState(DEFAULT_LAN_IP);
  const [activeTab, setActiveTab] = useState<OutputTab>('windows');
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const customCounter = useRef(0);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const requestedGame = new URLSearchParams(window.location.search).get('game');
    if (!requestedGame || requestedGame === 'custom') return;
    const preset = FIREWALL_PORT_PRESETS.find(
      (item) => item.id === requestedGame && item.id !== 'custom',
    );
    if (!preset) return;
    setSelectedGame(preset.id);
    setRules(buildEditableRules(preset.id, t));
    setCopyStatus(null);
  }, [t]);

  const flashCopyStatus = useCallback((next: Exclude<CopyStatus, null>) => {
    setCopyStatus(next);
    if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => {
      setCopyStatus(null);
      copyTimer.current = null;
    }, STATUS_DURATION_MS);
  }, []);

  const selectedColor = presetColor(selectedGame);
  const trimmedLanIp = lanIp.trim();
  const lanIpValid = isValidIpv4(trimmedLanIp);
  const effectiveLanIp = lanIpValid ? trimmedLanIp : DEFAULT_LAN_IP;

  const selectGame = (id: FirewallGameId) => {
    if (id === selectedGame) return;
    setSelectedGame(id);
    setRules(buildEditableRules(id, t));
    setCopyStatus(null);
  };

  const updateRule = (
    id: string,
    patch: Partial<Pick<EditableRule, 'name' | 'ports' | 'protocol' | 'enabled'>>,
  ) => {
    setRules((previous) =>
      previous.map((rule) => (rule.id === id ? { ...rule, ...patch } : rule)),
    );
  };

  const removeRule = (id: string) => {
    setRules((previous) => previous.filter((rule) => rule.id !== id));
  };

  const addCustomRule = () => {
    customCounter.current += 1;
    const nextId = `custom-${customCounter.current}`;
    setRules((previous) => [
      ...previous,
      {
        id: nextId,
        name: t.ruleNames.custom,
        ports: '25565',
        protocol: 'tcp',
        enabled: true,
        custom: true,
      },
    ]);
  };

  const activeRules = useMemo<ActivePortRule[]>(() => {
    const active: ActivePortRule[] = [];

    for (const rule of rules) {
      if (!rule.enabled) continue;
      const parsed = parsePortSpec(rule.ports);
      if (!parsed) continue;

      const cleanedName = cleanRuleName(rule.name);
      const fallbackName = t.ui.ruleFallback.replace('{port}', parsed.text);
      active.push({
        name: cleanedName || fallbackName,
        ports: parsed,
        protocol: rule.protocol,
      });
    }

    return active;
  }, [rules, t]);

  const scripts = useMemo(
    () => ({
      windows: generatePowerShellRules(activeRules, toolUrl),
      ufw: generateUfwRules(activeRules, toolUrl),
      firewalld: generateFirewalldRules(activeRules, toolUrl),
      iptables: generateIptablesRules(activeRules, toolUrl),
    }),
    [activeRules, toolUrl],
  );

  const routerRows = useMemo(
    () => generateRouterRows(activeRules, effectiveLanIp),
    [activeRules, effectiveLanIp],
  );

  const routerText = useMemo(
    () =>
      serializeRouterTable(routerRows, {
        name: t.router.columns.name,
        externalPort: t.router.columns.externalPort,
        internalPort: t.router.columns.internalPort,
        protocol: t.router.columns.protocol,
        lanIp: t.router.columns.lanIp,
        protocols: t.ui.protocols,
      }),
    [routerRows, t],
  );

  const activeText = activeTab === 'router' ? routerText : scripts[activeTab];
  const hasActiveRules = activeRules.length > 0;
  const previewLines = activeText.split('\n');

  const handleSelectTab = (tab: OutputTab) => {
    setActiveTab(tab);
    setCopyStatus(null);
  };

  const handleCopy = async () => {
    if (!hasActiveRules) return;
    const succeeded = await copyTextToClipboard(activeText);
    flashCopyStatus(succeeded ? 'copied' : 'error');
    if (succeeded) {
      trackGoal('tool_copy', { tool: 'firewall-port-generator', format: activeTab });
    }
  };

  const handleDownload = () => {
    if (!hasActiveRules) return;
    const blob = new Blob([activeText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = OUTPUT_FILENAMES[activeTab];
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    trackGoal('tool_download', { tool: 'firewall-port-generator', format: activeTab });
  };

  const copyLabel =
    copyStatus === 'copied'
      ? t.ui.copied
      : copyStatus === 'error'
        ? t.ui.copyFailed
        : t.ui.copy;
  const statusText =
    copyStatus === 'copied'
      ? t.ui.copied
      : copyStatus === 'error'
        ? t.ui.copyFailed
        : '';

  const tabClassName = (active: boolean): string =>
    [
      'rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/[0.25] motion-reduce:transition-none sm:text-xs',
      active
        ? 'border-white/[0.20] bg-white/[0.08] text-gray-100'
        : 'border-transparent text-gray-400 hover:border-white/[0.10] hover:bg-[#272b34]/60 hover:text-gray-100',
    ].join(' ');

  const hostingGameSlug = selectedGame === 'custom' ? 'minecraft' : selectedGame;
  const trackingGame = selectedGame === 'custom' ? 'general' : selectedGame;

  return (
    <div lang={lang} className="mt-6 w-full">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-start">
        <div className="space-y-5">
          <section
            aria-labelledby="firewall-setup-heading"
            className="rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
          >
            <h2
              id="firewall-setup-heading"
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: selectedColor }}
                aria-hidden="true"
              />
              {t.ui.setupHeading}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-gray-400">{t.ui.setupHint}</p>

            <div className="mt-4">
              <p className="text-sm font-medium text-gray-300">{t.ui.gameLabel}</p>
              <div
                role="group"
                aria-label={t.ui.gameLabel}
                className="mt-2 flex flex-wrap gap-2"
              >
                {FIREWALL_PORT_PRESETS.map((preset) => {
                  const label = presetLabel(preset.id, t.games.custom);
                  const color = presetColor(preset.id);
                  const active = selectedGame === preset.id;

                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => selectGame(preset.id)}
                      className={[
                        'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/[0.30] motion-reduce:transition-none sm:text-sm',
                        active
                          ? 'text-gray-100'
                          : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:bg-[#272b34] hover:text-gray-100',
                      ].join(' ')}
                      style={
                        active
                          ? {
                              borderColor: `${color}88`,
                              backgroundColor: `${color}1f`,
                              color: '#f3f4f6',
                            }
                          : undefined
                      }
                    >
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: color }}
                        aria-hidden="true"
                      />
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5">
              <label
                htmlFor="firewall-lan-ip"
                className="block text-sm font-medium text-gray-300"
              >
                {t.ui.lanIpLabel}
              </label>
              <input
                id="firewall-lan-ip"
                type="text"
                inputMode="decimal"
                value={lanIp}
                maxLength={15}
                autoComplete="off"
                spellCheck={false}
                placeholder={DEFAULT_LAN_IP}
                aria-invalid={!lanIpValid}
                aria-describedby="firewall-lan-ip-hint"
                onChange={(event) => setLanIp(sanitizeIpInput(event.target.value))}
                className={[
                  'mt-2 w-full max-w-xs rounded-lg border bg-[#272b34] px-3 py-2 font-mono text-sm tabular-nums text-gray-100 transition-colors placeholder:text-gray-500 focus:outline-none focus-visible:ring-2 motion-reduce:transition-none',
                  lanIpValid
                    ? 'border-white/[0.10] focus:border-white/[0.25] focus-visible:ring-white/[0.15]'
                    : 'border-rose-500/60 focus:border-rose-400 focus-visible:ring-rose-400/40',
                ].join(' ')}
              />
              <p
                id="firewall-lan-ip-hint"
                className={[
                  'mt-1.5 text-xs leading-relaxed',
                  lanIpValid ? 'text-gray-500' : 'text-rose-400',
                ].join(' ')}
              >
                {lanIpValid ? t.ui.lanIpHint : t.ui.invalidIp}
              </p>
            </div>
          </section>

          <section
            aria-labelledby="firewall-rules-heading"
            className="rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
          >
            <h2
              id="firewall-rules-heading"
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: selectedColor }}
                aria-hidden="true"
              />
              {t.ui.rulesHeading}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-gray-400">{t.ui.rulesHint}</p>

            <div className="mt-4 space-y-3">
              {rules.length === 0 ? (
                <p className="rounded-lg border border-dashed border-white/[0.10] bg-[#16181d] p-6 text-center text-sm text-gray-400">
                  {t.ui.noRulesYet}
                </p>
              ) : (
                rules.map((rule) => (
                  <RuleRow
                    key={rule.id}
                    rule={rule}
                    color={selectedColor}
                    copy={t}
                    onUpdate={(patch) => updateRule(rule.id, patch)}
                    onRemove={() => removeRule(rule.id)}
                  />
                ))
              )}
            </div>

            <button
              type="button"
              onClick={addCustomRule}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-white/[0.18] bg-transparent px-3 py-2 text-sm font-medium text-gray-300 transition-colors hover:border-white/[0.30] hover:bg-white/[0.04] hover:text-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/[0.25] motion-reduce:transition-none"
            >
              <PlusIcon />
              {t.ui.addRule}
            </button>
          </section>
        </div>

        <aside
          aria-labelledby="firewall-output-heading"
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="firewall-output-heading"
            className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: selectedColor }}
              aria-hidden="true"
            />
            {t.ui.outputTitle}
          </h2>

          <div className="overflow-hidden rounded-xl border border-white/[0.10] bg-[#111317] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div
              role="tablist"
              aria-label={t.ui.outputTitle}
              className="flex flex-wrap gap-1 border-b border-white/[0.08] bg-[#1a1d24] p-2"
            >
              {OUTPUT_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab}
                  onClick={() => handleSelectTab(tab)}
                  className={tabClassName(activeTab === tab)}
                >
                  {t.ui.tabs[tab]}
                </button>
              ))}
            </div>

            <div
              role="tabpanel"
              aria-label={t.ui.tabs[activeTab]}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#1a1d24] px-3 py-2">
                <code className="min-w-0 truncate font-mono text-[11px] text-gray-500">
                  {OUTPUT_FILENAMES[activeTab]}
                </code>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopy}
                    disabled={!hasActiveRules}
                    aria-label={copyLabel}
                    className={[
                      actionButtonClassName,
                      copyStatus === 'copied'
                        ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300'
                        : '',
                    ].join(' ')}
                  >
                    {copyStatus === 'copied' ? <CheckIcon /> : <CopyIcon />}
                    <span>{copyLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={!hasActiveRules}
                    aria-label={t.ui.download}
                    className={actionButtonClassName}
                  >
                    <DownloadIcon />
                    <span>{t.ui.download}</span>
                  </button>
                </div>
              </div>

              {activeTab === 'router' ? (
                <div className="overflow-x-auto p-3 sm:p-4">
                  <table className="w-full min-w-[34rem] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.10] font-mono text-[10px] uppercase tracking-[0.12em] text-gray-500">
                        <th scope="col" className="px-2 py-2 pr-4 font-medium">
                          {t.router.columns.name}
                        </th>
                        <th scope="col" className="px-2 py-2 pr-4 font-medium">
                          {t.router.columns.externalPort}
                        </th>
                        <th scope="col" className="px-2 py-2 pr-4 font-medium">
                          {t.router.columns.internalPort}
                        </th>
                        <th scope="col" className="px-2 py-2 pr-4 font-medium">
                          {t.router.columns.protocol}
                        </th>
                        <th scope="col" className="px-2 py-2 font-medium">
                          {t.router.columns.lanIp}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {routerRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-2 py-6 text-center text-sm text-gray-400"
                          >
                            {t.ui.emptyRules}
                          </td>
                        </tr>
                      ) : (
                        routerRows.map((row, index) => (
                          <tr
                            key={`${row.name}-${row.externalPort}-${row.protocol}-${index}`}
                          >
                            <td className="px-2 py-2 pr-4 font-medium text-gray-100">
                              {row.name}
                            </td>
                            <td className="px-2 py-2 pr-4 font-mono tabular-nums text-gray-200">
                              {row.externalPort}
                            </td>
                            <td className="px-2 py-2 pr-4 font-mono tabular-nums text-gray-200">
                              {row.internalPort}
                            </td>
                            <td className="px-2 py-2 pr-4 font-mono text-gray-200">
                              {t.ui.protocols[row.protocol]}
                            </td>
                            <td className="px-2 py-2 font-mono tabular-nums text-gray-200">
                              {row.lanIp}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                  <p className="mt-3 rounded-lg border border-white/[0.08] bg-[#16181d] px-3 py-2 text-xs leading-relaxed text-gray-400">
                    {t.router.tip.replace('{ip}', effectiveLanIp)}
                  </p>
                </div>
              ) : !hasActiveRules ? (
                <p className="p-4 text-sm leading-relaxed text-gray-400">
                  {t.ui.emptyRules}
                </p>
              ) : (
                <pre className="max-h-[30rem] overflow-auto p-4 font-mono text-xs leading-relaxed sm:text-[13px]">
                  <code>
                    {previewLines.map((line, index) => (
                      <span
                        key={`${index}-${line}`}
                        className={line.startsWith('#') ? 'text-gray-500' : 'text-gray-200'}
                      >
                        {line}
                        {index < previewLines.length - 1 ? '\n' : ''}
                      </span>
                    ))}
                  </code>
                </pre>
              )}
            </div>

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

      <div className="mt-6">
        <InfraRecommendationCard
          gameSlug={hostingGameSlug}
          lang={lang}
          placement="firewall_generator"
          trackingGame={trackingGame}
          note={t.hosting.note}
          titleOverride={selectedGame === 'custom' ? t.hosting.customTitle : undefined}
          ariaLabelOverride={
            selectedGame === 'custom' ? t.hosting.customAriaLabel : undefined
          }
        />
      </div>
    </div>
  );
}
