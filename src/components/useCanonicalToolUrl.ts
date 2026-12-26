import { useEffect, useState } from 'react';
import { DEFAULT_TOOL_URL, getCanonicalToolUrl } from '../utils/attribution';

/** Resolves the current tool URL on the client, keeping SSR output deterministic. */
export function useCanonicalToolUrl(fallbackUrl?: string): string {
  const [toolUrl, setToolUrl] = useState(fallbackUrl ?? DEFAULT_TOOL_URL);

  useEffect(() => {
    setToolUrl(getCanonicalToolUrl());
  }, []);

  return toolUrl;
}
