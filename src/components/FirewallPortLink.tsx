import { getTranslations, type Lang } from '../i18n';

export interface FirewallPortLinkProps {
  lang: Lang;
  gameSlug: string;
  className?: string;
}

export default function FirewallPortLink({
  lang,
  gameSlug,
  className,
}: FirewallPortLinkProps) {
  const copy = getTranslations(lang).firewallPortGenerator.contextLink;
  const href = `/${lang}/tools/firewall-port-generator/?game=${gameSlug}`;

  return (
    <p className={className ?? 'mt-2 text-xs leading-relaxed text-gray-400'}>
      {copy.prefix}{' '}
      <a
        href={href}
        className="font-medium text-gray-300 underline decoration-white/20 underline-offset-4 transition-colors hover:text-white hover:decoration-white/60 motion-reduce:transition-none"
      >
        {copy.label}
      </a>
    </p>
  );
}
