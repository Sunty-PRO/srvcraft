import en from './en.json';
import ru from './ru.json';

export type Lang = 'en' | 'ru';

export type Translations = typeof en;

const translations: Record<Lang, Translations> = { en, ru };

export function getTranslations(lang: Lang): Translations {
  return translations[lang];
}

export function getSwitchLangUrl(currentPath: string, targetLang: Lang): string {
  const path = currentPath.startsWith('/') ? currentPath : `/${currentPath}`;

  if (/^\/(en|ru)(?=\/|$)/.test(path)) {
    return path.replace(/^\/(en|ru)/, `/${targetLang}`);
  }

  return `/${targetLang}${path === '/' ? '/' : path}`;
}
