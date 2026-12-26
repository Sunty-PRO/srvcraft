import { useState, type FormEvent } from 'react';
import { trackGoal } from '../utils/analytics';

export interface MinecraftStatusCheckerProps {
  translations: {
    title: string;
    description: string;
    form: {
      hostLabel: string;
      hostPlaceholder: string;
      portLabel: string;
      portPlaceholder: string;
      submit: string;
      submitting: string;
      hint: string;
    };
    results: {
      title: string;
      online: string;
      portOpenNotMinecraft: string;
      offline: string;
      portStatus: string;
      portOpen: string;
      portClosed: string;
      ping: string;
      players: string;
      version: string;
      motd: string;
      none: string;
      ms: string;
    };
    errors: {
      hostRequired: string;
      invalidOrBlocked: string;
      rateLimit: string;
      network: string;
      server: string;
    };
  };
}

interface StatusResponse {
  online: boolean;
  portOpen: boolean;
  host: string;
  port: number;
  latencyMs: number | null;
  version: string | null;
  playersOnline: number | null;
  playersMax: number | null;
  motd: string | null;
}

const DEFAULT_PORT = '25565';

function MinecraftStatusChecker({ translations }: MinecraftStatusCheckerProps) {
  const t = translations;
  const apiBase =
    import.meta.env.PUBLIC_API_URL ?? (import.meta.env.DEV ? 'http://localhost:3001' : '');

  const [host, setHost] = useState('');
  const [port, setPort] = useState(DEFAULT_PORT);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<StatusResponse | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    trackGoal('server_status_check');

    let nextHost = host.trim();
    let nextPort = port.trim() || DEFAULT_PORT;

    const hostPortMatch = /^([^:\s]+):(\d{1,5})$/.exec(nextHost);
    if (hostPortMatch) {
      const candidatePort = Number(hostPortMatch[2]);
      if (candidatePort >= 1 && candidatePort <= 65535) {
        nextHost = hostPortMatch[1];
        nextPort = hostPortMatch[2];
        setHost(nextHost);
        setPort(nextPort);
      }
    }

    if (!nextHost) {
      setResult(null);
      setError(t.errors.hostRequired);
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(
        `${apiBase}/api/status?host=${encodeURIComponent(nextHost)}&port=${encodeURIComponent(nextPort)}`,
      );

      if (response.status === 400) {
        setError(t.errors.invalidOrBlocked);
        return;
      }

      if (response.status === 429) {
        setError(t.errors.rateLimit);
        return;
      }

      if (!response.ok) {
        setError(t.errors.server);
        return;
      }

      const data = (await response.json()) as StatusResponse;
      setResult(data);
    } catch {
      setError(t.errors.network);
    } finally {
      setLoading(false);
    }
  }

  const badge = result
    ? result.online
      ? {
          label: t.results.online,
          className: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300',
        }
      : result.portOpen
        ? {
            label: t.results.portOpenNotMinecraft,
            className: 'border-amber-400/40 bg-amber-400/10 text-amber-300',
          }
        : {
            label: t.results.offline,
            className: 'border-red-400/40 bg-red-400/10 text-red-300',
          }
    : null;

  const pingText =
    result && result.latencyMs !== null
      ? `${result.latencyMs} ${t.results.ms}`
      : t.results.none;

  const playersText =
    result && result.playersOnline !== null && result.playersMax !== null
      ? `${result.playersOnline} / ${result.playersMax}`
      : t.results.none;

  const versionText = result && result.version ? result.version : t.results.none;

  const inputClassName =
    'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 placeholder:text-gray-500 transition-colors focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/[0.15]';

  return (
    <div className="mx-auto max-w-4xl">
      <section className="rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6">
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_160px]">
          <div>
            <label htmlFor="mc-status-host" className="text-sm font-medium text-gray-300">
              {t.form.hostLabel}
            </label>
            <input
              id="mc-status-host"
              type="text"
              name="host"
              value={host}
              onChange={(event) => setHost(event.target.value)}
              placeholder={t.form.hostPlaceholder}
              autoComplete="off"
              spellCheck={false}
              className={`mt-2 ${inputClassName}`}
            />
          </div>

          <div>
            <label htmlFor="mc-status-port" className="text-sm font-medium text-gray-300">
              {t.form.portLabel}
            </label>
            <input
              id="mc-status-port"
              type="number"
              name="port"
              min={1}
              max={65535}
              inputMode="numeric"
              value={port}
              onChange={(event) => setPort(event.target.value)}
              placeholder={t.form.portPlaceholder}
              className={`mt-2 font-mono tabular-nums ${inputClassName}`}
            />
          </div>

          <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-gray-500">{t.form.hint}</p>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-emerald-400/50 bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-gray-950 transition-colors hover:border-emerald-300/60 hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#1e2128] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
            >
              {loading && (
                <svg
                  className="h-4 w-4 animate-spin"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                  />
                </svg>
              )}
              {loading ? t.form.submitting : t.form.submit}
            </button>
          </div>
        </form>

        {error && (
          <p
            role="alert"
            aria-live="polite"
            className="mt-4 rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm leading-relaxed text-red-300"
          >
            {error}
          </p>
        )}
      </section>

      {result && badge && (
        <section
          aria-live="polite"
          className="mt-6 rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              {t.results.title}
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${badge.className}`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
              {badge.label}
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-white/[0.10] bg-[#111317] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.portStatus}
              </p>
              <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-gray-100">
                {result.portOpen ? t.results.portOpen : t.results.portClosed}
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#111317] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.ping}
              </p>
              <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-gray-100">
                {pingText}
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#111317] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.players}
              </p>
              <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-gray-100">
                {playersText}
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#111317] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.version}
              </p>
              <p className="mt-1.5 break-words font-mono text-lg font-semibold tabular-nums text-gray-100">
                {versionText}
              </p>
            </div>
          </div>

          {result.motd && (
            <div className="mt-4 rounded-lg border border-white/[0.10] bg-[#111317] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.motd}
              </p>
              <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-sm leading-relaxed tabular-nums text-emerald-300">
                {result.motd}
              </pre>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default MinecraftStatusChecker;
