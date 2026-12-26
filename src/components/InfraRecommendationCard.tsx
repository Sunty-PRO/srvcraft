import { getGameBySlug, type GameSlug } from '../data/games';
import {
  getRecommendedHosting,
  HOSTING_CONFIG_ENABLED,
  type HostingPlacement,
} from '../data/hostingPartners';
import { getTranslations, type Lang } from '../i18n';
import { trackGoal } from '../utils/analytics';

export interface InfraRecommendationCardProps {
  gameSlug: GameSlug;
  lang: Lang;
  placement: HostingPlacement;
  ramGb?: number;
  trackingGame?: string;
  note?: string;
  titleOverride?: string;
  ariaLabelOverride?: string;
}

export default function InfraRecommendationCard({
  gameSlug,
  lang,
  placement,
  ramGb,
  trackingGame,
  note,
  titleOverride,
  ariaLabelOverride,
}: InfraRecommendationCardProps) {
  if (!HOSTING_CONFIG_ENABLED) return null;

  const game = getGameBySlug(gameSlug);
  if (!game) return null;

  const recommendation = getRecommendedHosting({ lang, gameSlug, ramGb, placement });
  if (!recommendation) return null;

  const { partner, specLabel } = recommendation;
  const t = getTranslations(lang);
  const copy = t.hosting;
  const ramValue =
    typeof ramGb === 'number' && Number.isFinite(ramGb) && ramGb > 0
      ? Math.round(ramGb)
      : undefined;

  const title =
    titleOverride ??
    (ramValue !== undefined
      ? copy.titleWithRam.replace('{ram}', String(ramValue)).replace('{game}', game.name)
      : copy.title.replace('{game}', game.name));
  const ariaLabel = ariaLabelOverride ?? copy.ariaLabel.replace('{game}', game.name);

  const handleCtaClick = () => {
    trackGoal('hosting_cta_click', {
      partner: partner.id,
      game: trackingGame ?? gameSlug,
      placement,
      ramGb,
      lang,
    });
  };

  return (
    <aside
      aria-label={ariaLabel}
      className="rounded-xl border border-l-2 border-white/[0.10] bg-[#1e2128] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-5"
      style={{ borderLeftColor: game.hex }}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2">
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: game.hex }}
            aria-hidden="true"
          />
          <span className="truncate font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-gray-400">
            {copy.label}
          </span>
        </span>
        <span className="shrink-0 text-[10px] text-zinc-500">{copy.partnerTag}</span>
      </div>

      <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="font-display text-base font-semibold leading-snug tracking-tight text-gray-100">
            {title}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-gray-400">{partner.highlight[lang]}</p>
          {note && (
            <p className="mt-3 rounded-lg border border-white/[0.08] bg-[#16181d] px-3 py-2 text-xs leading-relaxed text-gray-400">
              {note}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-2">
            <code className="rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 font-mono text-[11px] tabular-nums text-gray-300">
              {specLabel}
            </code>
            <span className="text-xs text-gray-400">{partner.name}</span>
            <span className="font-mono text-[11px] tabular-nums text-gray-500">
              {partner.startingPrice[lang]}
            </span>
            <span className="rounded border border-white/[0.10] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10px] text-gray-400">
              {partner.badge[lang]}
            </span>
          </div>
        </div>

        <a
          href={partner.url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          onClick={handleCtaClick}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start whitespace-nowrap rounded-lg bg-zinc-100 px-4 py-2 text-sm font-semibold text-[#16181d] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#1e2128] motion-reduce:transition-none sm:self-center"
        >
          {copy.cta}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-3.5 w-3.5 shrink-0"
            aria-hidden="true"
          >
            <path d="M7 17 17 7" />
            <path d="M8 7h9v9" />
          </svg>
        </a>
      </div>
    </aside>
  );
}
