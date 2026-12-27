import { useMemo, useState } from 'react';
import {
  calculateMinecraftSpecs,
  type MinecraftSoftware,
} from '../utils/minecraftCalc';
import type { Lang } from '../i18n';
import InfraRecommendationCard from './InfraRecommendationCard';

export interface MinecraftRamCalculatorProps {
  lang: Lang;
  translations: {
    title: string;
    description: string;
    software: {
      label: string;
      vanilla: string;
      paper: string;
      fabric: string;
      forge: string;
    };
    players: {
      label: string;
    };
    mods: {
      label: string;
      pluginsLabel: string;
      mixedLabel: string;
      disabledHint: string;
    };
    results: {
      title: string;
      recommendedRam: string;
      recommendedRamNote: string;
      minimumRam: string;
      minimumRamNote: string;
      cpu: string;
      cpuNote: string;
      storage: string;
      jvm: string;
      jvmNote: string;
      gb: string;
    };
  };
}

const SOFTWARE_OPTIONS: MinecraftSoftware[] = ['vanilla', 'paper', 'fabric', 'forge'];

export default function MinecraftRamCalculator({
  lang,
  translations,
}: MinecraftRamCalculatorProps) {
  const t = translations;
  const [software, setSoftware] = useState<MinecraftSoftware>('paper');
  const [players, setPlayers] = useState(20);
  const [mods, setMods] = useState(0);

  const isVanilla = software === 'vanilla';
  const effectiveMods = isVanilla ? 0 : mods;

  const specs = useMemo(
    () => calculateMinecraftSpecs({ software, players, mods: effectiveMods }),
    [software, players, effectiveMods],
  );
  const calculatedRamGb = specs.recommendedRamGb;

  const softwareLabels: Record<MinecraftSoftware, string> = {
    vanilla: t.software.vanilla,
    paper: t.software.paper,
    fabric: t.software.fabric,
    forge: t.software.forge,
  };

  const modsLabel =
    software === 'paper'
      ? t.mods.pluginsLabel
      : software === 'vanilla'
        ? t.mods.mixedLabel
        : t.mods.label;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="space-y-6 rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6">
          <fieldset>
            <legend className="text-sm font-medium text-gray-300">{t.software.label}</legend>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SOFTWARE_OPTIONS.map((option) => {
                const active = software === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSoftware(option)}
                    className={[
                      'rounded-lg border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none',
                      active
                        ? 'border-emerald-400/50 bg-[#272b34] text-emerald-300'
                        : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:text-gray-100',
                    ].join(' ')}
                  >
                    {softwareLabels[option]}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="mc-players" className="text-sm font-medium text-gray-300">
                {t.players.label}
              </label>
              <output
                htmlFor="mc-players"
                className="min-w-14 rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 text-center font-mono text-sm font-semibold tabular-nums text-emerald-300"
              >
                {players}
              </output>
            </div>
            <input
              id="mc-players"
              type="range"
              min={1}
              max={100}
              step={1}
              value={players}
              onChange={(event) => setPlayers(Number(event.target.value))}
              className="mt-3 w-full"
            />
            <div className="mt-1 flex justify-between font-mono text-xs tabular-nums text-gray-500">
              <span>1</span>
              <span>100</span>
            </div>
          </div>

          <div className={isVanilla ? 'opacity-60' : undefined}>
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="mc-mods" className="text-sm font-medium text-gray-300">
                {modsLabel}
              </label>
              <output
                htmlFor="mc-mods"
                className="min-w-14 rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 text-center font-mono text-sm font-semibold tabular-nums text-emerald-300"
              >
                {effectiveMods}
              </output>
            </div>
            <input
              id="mc-mods"
              type="range"
              min={0}
              max={200}
              step={1}
              value={effectiveMods}
              disabled={isVanilla}
              onChange={(event) => setMods(Number(event.target.value))}
              className="mt-3 w-full"
            />
            <div className="mt-1 flex justify-between font-mono text-xs tabular-nums text-gray-500">
              <span>0</span>
              <span>200</span>
            </div>
            {isVanilla && (
              <p className="mt-2 text-xs leading-relaxed text-gray-400">{t.mods.disabledHint}</p>
            )}
          </div>
        </section>

        <aside
          aria-live="polite"
          className="rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
        >
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            {t.results.title}
          </h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-emerald-400/30 bg-[#111317] p-4 sm:col-span-2">
              <p className="text-xs font-medium uppercase tracking-wide text-emerald-300/80">
                {t.results.recommendedRam}
              </p>
              <p className="mt-2 font-mono text-4xl font-bold tabular-nums text-emerald-300">
                {specs.recommendedRamGb}{' '}
                <span className="text-lg font-semibold">{t.results.gb}</span>
              </p>
              <p className="mt-2 text-xs leading-relaxed text-gray-400">
                {t.results.recommendedRamNote}
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.minimumRam}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-gray-100">
                {specs.minRamGb}{' '}
                <span className="text-base font-medium text-gray-400">{t.results.gb}</span>
              </p>
              <p className="mt-2 text-xs leading-relaxed text-gray-400">
                {t.results.minimumRamNote}
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.storage}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-gray-100">
                {specs.storageGb}{' '}
                <span className="text-base font-medium text-gray-400">{t.results.gb}</span>
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4 sm:col-span-2">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.cpu}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-gray-100">
                {specs.cpuCores}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-gray-400">{t.results.cpuNote}</p>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4 sm:col-span-2">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.jvm}
              </p>
              <code className="mt-2 block overflow-x-auto rounded-md border border-white/[0.10] bg-[#111317] px-3 py-2 font-mono text-sm tabular-nums text-emerald-300">
                {specs.jvmXmsXmx}
              </code>
              <p className="mt-2 text-xs leading-relaxed text-gray-400">{t.results.jvmNote}</p>
            </div>
          </div>
        </aside>
      </div>
      <div className="mt-6">
        <InfraRecommendationCard
          gameSlug="minecraft"
          lang={lang}
          ramGb={calculatedRamGb}
          placement="ram_calc"
        />
      </div>
    </div>
  );
}
