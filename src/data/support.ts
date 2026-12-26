import type { Lang } from '../i18n';

export interface SupportCopy {
  footerLabel: string;
  toolPrompt: string;
  buttonLabel: string;
}

export interface SupportConfig {
  boostyUrl: string;
  copy: Record<Lang, SupportCopy>;
}

export const SUPPORT_CONFIG: SupportConfig = {
  boostyUrl: 'https://boosty.to/srvcraft/donate',
  copy: {
    en: {
      footerLabel: 'Support SrvCraft',
      toolPrompt: 'Saved you time? Support SrvCraft development on Boosty',
      buttonLabel: 'Boosty ↗',
    },
    ru: {
      footerLabel: 'Поддержать проект',
      toolPrompt: 'Сэкономило время? Поддержать развитие SrvCraft на Boosty',
      buttonLabel: 'Boosty ↗',
    },
  },
};
