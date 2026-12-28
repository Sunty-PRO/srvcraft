function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Escape raw guide copy and render a tiny, safe subset of inline markup:
 * `code` spans and **bold** emphasis. All guide content is static and local.
 */
export function renderInline(text: string): string {
  const escaped = escapeHtml(text);
  const withCode = escaped.replace(
    /`([^`]+)`/g,
    '<code class="rounded border border-white/[0.10] bg-recessed px-1.5 py-0.5 font-mono text-[0.85em] text-gray-100">$1</code>',
  );
  const withLinks = withCode.replace(
    /\[([^\]]+)\]\(((?:\/(?:en|ru)\/[A-Za-z0-9\-_/]+(?:[?#][A-Za-z0-9\-_=&%#]*)?)|https:\/\/[^\s)]+)\)/g,
    (_, label: string, href: string) =>
      `<a href="${href}"${href.startsWith('https://') ? ' target="_blank" rel="noopener noreferrer"' : ''} class="font-medium text-gray-100 underline decoration-white/25 underline-offset-4 transition-colors hover:text-white hover:decoration-white/60">${label}</a>`,
  );
  return withLinks.replace(
    /\*\*([^*]+)\*\*/g,
    '<strong class="font-semibold text-gray-100">$1</strong>',
  );
}
