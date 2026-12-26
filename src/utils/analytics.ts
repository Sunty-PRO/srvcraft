const YANDEX_METRIKA_ID = 115708856;

type YmFunction = (
  id: number,
  method: string,
  goalName: string,
  params?: Record<string, unknown>,
) => void;

export function trackGoal(goalName: string, params?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;

  const ym = (window as unknown as { ym?: YmFunction }).ym;
  if (typeof ym !== 'function') return;

  try {
    ym(YANDEX_METRIKA_ID, 'reachGoal', goalName, params);
  } catch {
    // Fail silently when adblockers block Metrika.
  }
}

export function attachHostingClickTracking(): void {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  if (root.dataset.infraTrackingAttached === 'true') return;
  root.dataset.infraTrackingAttached = 'true';

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const trigger = target.closest<HTMLElement>('[data-infra-cta]');
    if (!trigger) return;

    const rawRam = trigger.dataset.ram;
    const parsedRam = rawRam !== undefined && rawRam.trim() !== '' ? Number(rawRam) : undefined;
    const ramGb =
      parsedRam !== undefined && Number.isFinite(parsedRam) ? parsedRam : undefined;

    trackGoal('hosting_cta_click', {
      partner: trigger.dataset.partner ?? '',
      game: trigger.dataset.game ?? '',
      placement: trigger.dataset.placement ?? '',
      ramGb,
      lang: trigger.dataset.lang ?? '',
    });
  });
}
