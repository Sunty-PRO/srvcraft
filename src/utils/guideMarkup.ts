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
  return withCode.replace(
    /\*\*([^*]+)\*\*/g,
    '<strong class="font-semibold text-gray-100">$1</strong>',
  );
}
