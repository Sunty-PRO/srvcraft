import { useMemo, useState } from 'react';
import { getTranslations, type Lang } from '../i18n';
import {
  calculateUniversalRam,
  getDefaultUniversalRamSelections,
  getUniversalRamConfig,
  type UniversalRamFieldKind,
  type UniversalRamGameSlug,
  type UniversalRamOs,
} from '../utils/universalRamCalc';
import InfraRecommendationCard from './InfraRecommendationCard';

export interface UniversalRamCalculatorProps {
  gameSlug: UniversalRamGameSlug;
  lang: Lang;
}

type UniversalRamGameKey = 'enshrouded' | 'vRising' | 'sevenDays' | 'kenshi';

const GAME_KEYS: Record<UniversalRamGameSlug, UniversalRamGameKey> = {
  enshrouded: 'enshrouded',
  'v-rising': 'vRising',
  '7-days-to-die': 'sevenDays',
  kenshi: 'kenshi',
};

const ACCENTS: Record<
  UniversalRamGameSlug,
  {
    text: string;
    dot: string;
    soft: string;
    border: string;
    strongBorder: string;
    ring: string;
  }
> = {
  enshrouded: {
    text: 'text-amber-300',
    dot: 'bg-amber-400',
    soft: 'bg-amber-300/10',
    border: 'border-amber-300/30',
    strongBorder: 'border-amber-300/50',
    ring: 'focus-visible:ring-amber-300/60',
  },
  'v-rising': {
    text: 'text-red-400',
    dot: 'bg-red-500',
    soft: 'bg-red-500/10',
    border: 'border-red-500/30',
    strongBorder: 'border-red-500/50',
    ring: 'focus-visible:ring-red-500/60',
  },
  '7-days-to-die': {
    text: 'text-red-400',
    dot: 'bg-red-500',
    soft: 'bg-red-500/10',
    border: 'border-red-500/30',
    strongBorder: 'border-red-500/50',
    ring: 'focus-visible:ring-red-500/60',
  },
  kenshi: {
    text: 'text-amber-300',
    dot: 'bg-amber-400',
    soft: 'bg-amber-300/10',
    border: 'border-amber-300/30',
    strongBorder: 'border-amber-300/50',
    ring: 'focus-visible:ring-amber-300/60',
  },
};

function formatGb(value: number): string {
  return String(Number(value.toFixed(2)));
}

export default function UniversalRamCalculator({
  gameSlug,
  lang,
}: UniversalRamCalculatorProps) {
  const t = getTranslations(lang).universalRamCalculator;
  const config = getUniversalRamConfig(gameSlug);
  const gameKey = GAME_KEYS[gameSlug];
  const accent = ACCENTS[gameSlug];

  const [players, setPlayers] = useState(config.players.default);
  const [os, setOs] = useState<UniversalRamOs>('linux');
  const [selections, setSelections] = useState<Record<string, string>>(() =>
    getDefaultUniversalRamSelections(gameSlug),
  );

  const result = useMemo(
    () => calculateUniversalRam(gameSlug, players, os, selections),
    [gameSlug, players, os, selections],
  );

  const optionLabel = (kind: UniversalRamFieldKind, optionId: string): string => {
    const gameOptions = t.options[gameKey] as unknown as Record<
      string,
      Record<string, string>
    >;
    return gameOptions[kind]?.[optionId] ?? optionId;
  };

  const fieldLabel = (kind: UniversalRamFieldKind): string => {
    if (kind === 'world') {
      if (gameSlug === 'kenshi') return t.controls.zonesKenshi;
      return gameSlug === 'v-rising' ? t.controls.worldVRising : t.controls.worldEnshrouded;
    }
    if (kind === 'map') return t.controls.mapSevenDays;
    if (kind === 'horde') return t.controls.horde;
    if (gameSlug === 'kenshi') return t.controls.modpackKenshi;
    return t.controls.mods;
  };

  const breakdownLabel = (kind: UniversalRamFieldKind): string => {
    if (kind === 'world') {
      if (gameSlug === 'kenshi') return t.results.breakdown.zones;
      return gameSlug === 'v-rising'
        ? t.results.breakdown.castle
        : t.results.breakdown.world;
    }
    if (kind === 'map') return t.results.breakdown.map;
    if (kind === 'horde') return t.results.breakdown.horde;
    if (gameSlug === 'kenshi') return t.results.breakdown.modpack;
    return t.results.breakdown.mods;
  };

  const fieldControlClassName =
    'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 motion-reduce:transition-none';

  return (
    <div lang={lang} className="w-full">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
        <section
          aria-labelledby="universal-ram-controls-heading"
          className="space-y-5 rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
        >
          <h2
            id="universal-ram-controls-heading"
            className="text-xs font-semibold uppercase tracking-wide text-gray-500"
          >
            {t.controls.heading}
          </h2>

          <div>
            <div className="flex items-center justify-between gap-4">
              <label htmlFor={`universal-ram-players-${gameSlug}`} className="text-sm font-medium text-gray-300">
                {t.controls.players}
              </label>
              <output
                htmlFor={`universal-ram-players-${gameSlug}`}
                className={`min-w-16 rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 text-center font-mono text-sm font-semibold tabular-nums ${accent.text}`}
              >
                {result.players}
              </output>
            </div>
            <input
              id={`universal-ram-players-${gameSlug}`}
              type="range"
              min={config.players.min}
              max={config.players.max}
              step={1}
              value={players}
              onChange={(event) => setPlayers(Number(event.target.value))}
              className="mt-3 w-full"
            />
            <div className="mt-1 flex justify-between font-mono text-xs tabular-nums text-gray-500">
              <span>{config.players.min}</span>
              <span>{config.players.max}</span>
            </div>
          </div>

          {config.fields.map((field) => {
            const fieldId = `universal-ram-${gameSlug}-${field.kind}`;
            return (
              <div key={field.kind}>
                <label htmlFor={fieldId} className="block text-sm font-medium text-gray-300">
                  {fieldLabel(field.kind)}
                </label>
                <select
                  id={fieldId}
                  value={result.selections[field.kind] ?? field.defaultValue}
                  onChange={(event) =>
                    setSelections((previous) => ({
                      ...previous,
                      [field.kind]: event.target.value,
                    }))
                  }
                  className={`mt-2 ${fieldControlClassName} ${accent.ring}`}
                >
                  {field.options.map((option) => (
                    <option
                      key={option.id}
                      value={option.id}
                      className="bg-[#1e2128] text-gray-100"
                    >
                      {optionLabel(field.kind, option.id)}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}

          <div>
            <p className="text-sm font-medium text-gray-300">{t.controls.os}</p>
            <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label={t.controls.os}>
              {(['linux', 'windows'] as const).map((option) => {
                const active = os === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setOs(option)}
                    className={[
                      'rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 motion-reduce:transition-none',
                      accent.ring,
                      active
                        ? `${accent.strongBorder} ${accent.soft} ${accent.text}`
                        : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:bg-[#272b34] hover:text-gray-100',
                    ].join(' ')}
                  >
                    {option === 'linux' ? t.controls.osLinux : t.controls.osWindows}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <aside
          aria-labelledby="universal-ram-results-heading"
          className="space-y-4 lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="universal-ram-results-heading"
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className={`h-1.5 w-1.5 rounded-full ${accent.dot}`} aria-hidden="true" />
            {t.results.title}
          </h2>

          <div aria-live="polite" className="grid gap-3 sm:grid-cols-2">
            <div
              className={`rounded-lg border ${accent.border} bg-[#111317] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:col-span-2`}
            >
              <p className={`text-xs font-medium uppercase tracking-wide ${accent.text} opacity-80`}>
                {t.results.recommendedRam}
              </p>
              <p className={`mt-2 font-mono text-4xl font-bold tabular-nums ${accent.text}`}>
                {result.recommendedRamGb}{' '}
                <span className="text-lg font-semibold">{t.results.gb}</span>
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.vcpu}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-gray-100">
                {t.results.vcpuValue.replace('{count}', String(result.vcpu))}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-gray-400">
                {t.results.clockNotes[gameKey]}
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.disk}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-gray-100">
                {result.diskGb}{' '}
                <span className="text-base font-medium text-gray-400">{t.results.gb}</span>
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4 sm:col-span-2">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.breakdownTitle}
              </p>
              <ul className="mt-3 space-y-2 text-xs">
                <li className="flex items-baseline justify-between gap-3">
                  <span className="text-gray-400">{t.results.breakdown.base}</span>
                  <span className="shrink-0 font-mono tabular-nums text-gray-200">
                    {formatGb(result.baseRamGb)} {t.results.gb}
                  </span>
                </li>
                <li className="flex items-baseline justify-between gap-3">
                  <span className="text-gray-400">
                    {t.results.breakdown.players
                      .replace('{players}', String(result.players))
                      .replace('{perPlayer}', formatGb(config.perPlayerRamGb))}
                  </span>
                  <span className="shrink-0 font-mono tabular-nums text-gray-200">
                    {formatGb(result.playersRamGb)} {t.results.gb}
                  </span>
                </li>
                {result.fieldBreakdown.map((item) => (
                  <li key={item.kind} className="flex items-baseline justify-between gap-3">
                    <span className="text-gray-400">{breakdownLabel(item.kind)}</span>
                    <span className="shrink-0 font-mono tabular-nums text-gray-200">
                      +{formatGb(item.additiveGb)} {t.results.gb}
                    </span>
                  </li>
                ))}
                <li className="flex items-baseline justify-between gap-3">
                  <span className="text-gray-400">
                    {t.results.breakdown.os.replace(
                      '{os}',
                      os === 'linux' ? t.controls.osNames.linux : t.controls.osNames.windows,
                    )}
                  </span>
                  <span className="shrink-0 font-mono tabular-nums text-gray-200">
                    +{formatGb(result.osOverheadGb)} {t.results.gb}
                  </span>
                </li>
              </ul>
              <div className="mt-3 space-y-1 border-t border-white/[0.08] pt-3 text-[11px] leading-relaxed text-gray-500">
                <p className="flex items-baseline justify-between gap-3">
                  <span>{t.results.breakdown.rawTotal}</span>
                  <span className="font-mono tabular-nums text-gray-400">
                    {formatGb(result.rawRamGb)} {t.results.gb}
                  </span>
                </p>
                <p>{t.results.breakdown.rounded}</p>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <div className="mt-6">
        <InfraRecommendationCard
          gameSlug={gameSlug}
          lang={lang}
          ramGb={result.recommendedRamGb}
          placement="ram_calculator"
        />
      </div>
    </div>
  );
}
