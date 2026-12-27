import type { Lang } from '../i18n';
import type { GameSlug } from './games';

export const HOSTING_CONFIG_ENABLED = true;

export type HostingPlacement =
  | 'ram_calc'
  | 'ram_calculator'
  | 'tool_footer'
  | 'guide_footer'
  | 'firewall_generator';

export interface HostingPartner {
  id: string;
  langs: Lang[];
  games: GameSlug[];
  placements: HostingPlacement[];
  name: string;
  url: string;
  highlight: { en: string; ru: string };
  startingPrice: { en: string; ru: string };
  badge: { en: string; ru: string };
}

export interface RecommendedHostingQuery {
  lang: Lang;
  gameSlug: GameSlug;
  ramGb?: number;
  placement?: HostingPlacement;
}

export interface HostingRecommendation {
  partner: HostingPartner;
  specLabel: string;
}

const ALL_GAMES: GameSlug[] = [
  'minecraft',
  'valheim',
  'project-zomboid',
  'palworld',
  'rust',
  'enshrouded',
  'v-rising',
  '7-days-to-die',
  'kenshi',
];

export const HOSTING_PARTNERS: HostingPartner[] = [
  {
    id: 'play2go-ru',
    langs: ['ru'],
    games: ['minecraft'],
    placements: ['ram_calc', 'tool_footer'],
    name: 'Play2Go Cloud',
    url: 'https://play2go.cloud/?ref_id=ib9v47uLDK8',
    highlight: {
      en: 'Ryzen 9 game hosting with a clean panel, NVMe, and DDoS protection',
      ru: 'Игровой хостинг на Ryzen 9 с удобной панелью, NVMe и защитой от DDoS',
    },
    startingPrice: {
      en: 'from 290 ₽/mo',
      ru: 'от 290 ₽/мес',
    },
    badge: {
      en: 'Game Hosting',
      ru: 'Игровой хостинг',
    },
  },
  {
    id: 'aeza-ru',
    langs: ['ru'],
    games: ALL_GAMES,
    placements: ['ram_calc', 'tool_footer', 'guide_footer', 'firewall_generator'],
    name: 'Aeza VPS',
    url: 'https://aeza.ru/?ref=532986',
    highlight: {
      en: 'High-clock Ryzen 9 VPS, NVMe SSD, DDoS protection, RU and EU locations',
      ru: 'Высокочастотные VPS на Ryzen 9, NVMe SSD, защита от DDoS, локации РФ и ЕС',
    },
    startingPrice: {
      en: 'from 590 ₽/mo',
      ru: 'от 590 ₽/мес',
    },
    badge: {
      en: 'Recommended VPS',
      ru: 'Рекомендуемый VPS',
    },
  },
  {
    id: 'apex-en',
    langs: ['en'],
    games: ALL_GAMES,
    placements: ['ram_calc', 'tool_footer', 'guide_footer', 'firewall_generator'],
    name: 'Apex Hosting',
    url: 'https://billing.apexminecrafthosting.com/aff.php?aff=17511',
    highlight: {
      en: 'Instant setup, high-clock CPUs, DDoS protection, and 1-click modpack installer',
      ru: 'Мгновенная установка, высокочастотные CPU, защита от DDoS и установка модпаков в один клик',
    },
    startingPrice: {
      en: 'from $7.49/mo',
      ru: 'от $7.49/мес',
    },
    badge: {
      en: 'Recommended Host',
      ru: 'Рекомендуемый хостинг',
    },
  },
];

const DEFAULT_SPEC_LABELS: Record<GameSlug, string> = {
  minecraft: '4–8 GB RAM · NVMe · 2+ vCPU',
  valheim: '4–8 GB RAM · NVMe · 2+ vCPU',
  'project-zomboid': '6–8 GB RAM · NVMe · 2+ vCPU',
  palworld: '16 GB+ RAM · NVMe · 4+ vCPU',
  rust: '10–16 GB RAM · NVMe · 4+ vCPU',
  enshrouded: '8–16 GB RAM · NVMe · 4+ vCPU',
  'v-rising': '8–16 GB RAM · NVMe · 4+ vCPU',
  '7-days-to-die': '6–12 GB RAM · NVMe · 4+ vCPU',
  kenshi: '8–16 GB RAM · NVMe · 4+ vCPU',
};

function buildSpecLabel(gameSlug: GameSlug, ramGb?: number): string {
  if (typeof ramGb === 'number' && Number.isFinite(ramGb) && ramGb > 0) {
    const rounded = Math.max(1, Math.round(ramGb));
    const vcpu = rounded <= 8 ? 2 : rounded <= 16 ? 4 : 6;
    return `${rounded} GB RAM · NVMe · ${vcpu}+ vCPU`;
  }

  return DEFAULT_SPEC_LABELS[gameSlug];
}

export function getRecommendedHosting({
  lang,
  gameSlug,
  ramGb,
  placement,
}: RecommendedHostingQuery): HostingRecommendation | null {
  if (!HOSTING_CONFIG_ENABLED) return null;

  const candidates = HOSTING_PARTNERS.filter(
    (item) => item.langs.includes(lang) && item.games.includes(gameSlug),
  );

  const normalizedPlacement = placement === 'ram_calculator' ? 'ram_calc' : placement;
  const partner = normalizedPlacement
    ? candidates.find((item) => item.placements.includes(normalizedPlacement))
    : candidates[0];
  if (!partner) return null;

  return {
    partner,
    specLabel: buildSpecLabel(gameSlug, ramGb),
  };
}
