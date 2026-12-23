import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CalendarPlus,
  Check,
  Clock,
  Copy,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  Video,
} from 'lucide-react';
import { EVENT_INFO } from '@/src/data/eventContent';
import { CountdownTimer } from '@/src/components/CountdownTimer';
import { downloadEventCalendarInvite } from '@/src/lib/validation';

interface AuthorizedMeeting {
  title: string;
  dateLabel: string;
  timeLabel: string;
  platform: string;
  meetingId: string;
  passcode: string;
  joinUrl: string;
  startIso: string;
  endIso: string;
}

interface PortalResponse {
  authorized: true;
  timezone: string;
  participant: {
    fullName: string;
    emailConsent: boolean;
    whatsappConsent: boolean;
  };
  meetings: {
    day1: AuthorizedMeeting;
    day2: AuthorizedMeeting;
  };
}

interface EventPortalPageProps {
  initialToken: string;
  onTokenChange: (token: string) => void;
  onBackHome: (hash?: string) => void;
}

function extractToken(rawInput: string): string {
  const trimmed = rawInput.trim();
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const url = new URL(trimmed);
      const fromQuery = url.searchParams.get('token');
      if (fromQuery) return fromQuery.trim().toLowerCase();
    }
  } catch {
    // Fallback to raw input
  }
  return trimmed.toLowerCase();
}

export function EventPortalPage({
  initialToken,
  onTokenChange,
  onBackHome,
}: EventPortalPageProps) {
  const [tokenInput, setTokenInput] = useState(initialToken);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [portalData, setPortalData] = useState<PortalResponse | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fetchAuthorizedMeetings = useCallback(
    async (rawToken: string) => {
      const cleanToken = extractToken(rawToken);
      if (!cleanToken) {
        setPortalData(null);
        setError('');
        return;
      }

      setLoading(true);
      setError('');
      try {
        const res = await fetch('/api/portal/meetings', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cleanToken}`,
            'Content-Type': 'application/json',
          },
        });

        const data = (await res.json()) as Partial<PortalResponse> & { error?: string };
        if (!res.ok || !data.authorized || !data.meetings || !data.participant) {
          setPortalData(null);
          setError(
            data.error ||
              'Access denied. Only registered participants with a valid access link can view the Zoom meetings.'
          );
          return;
        }

        onTokenChange(cleanToken);
        setPortalData(data as PortalResponse);
      } catch {
        setPortalData(null);
        setError('Unable to verify your access right now. Please check your connection.');
      } finally {
        setLoading(false);
      }
    },
    [onTokenChange]
  );

  useEffect(() => {
    if (initialToken) {
      setTokenInput(initialToken);
      void fetchAuthorizedMeetings(initialToken);
    }
  }, [initialToken, fetchAuthorizedMeetings]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void fetchAuthorizedMeetings(tokenInput);
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      setCopiedKey(null);
    }
  };

  return (
    <section className="min-h-[75vh] border-b border-[#E2E8F2] bg-[#F7F9FC] py-14 sm:py-20">
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <button
          type="button"
          onClick={() => onBackHome('#top')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#334166] transition-colors hover:text-[#0052E5]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to HEARTCODE 2026 homepage
        </button>

        <div className="mt-6 border border-[#E2E8F2] bg-white p-6 sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-6 border-b border-[#E2E8F2] pb-8">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#0052E5]">
                Protected Participant Portal
              </p>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0A1448] sm:text-4xl">
                HEARTCODE 2026 Event Access
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#334166]">
                {portalData
                  ? `Welcome, ${portalData.participant.fullName}. Use the verified Zoom buttons below to join Day 1 and Day 2.`
                  : 'Zoom meeting links, Meeting IDs, and passcodes are authorized server-side exclusively for registered participants.'}
              </p>
            </div>
            <img
              src={EVENT_INFO.emblemSrc}
              alt=""
              width={48}
              height={40}
              referrerPolicy="no-referrer"
              className="hidden h-10 w-auto object-contain mix-blend-multiply sm:block"
            />
          </div>

          <div className="py-8">
            <CountdownTimer compact />
          </div>

          {loading ? (
            <div className="flex items-center justify-center border-t border-[#E2E8F2] py-16 text-sm text-[#556282]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#0052E5]" aria-hidden="true" />
              Verifying registration access with server...
            </div>
          ) : portalData ? (
            <div className="border-t border-[#E2E8F2] pt-8">
              <div className="grid gap-6 md:grid-cols-2">
                {([
                  { key: 'day1', label: 'DAY 1', joinLabel: 'JOIN DAY 1', data: portalData.meetings.day1, accent: 'bg-[#0052E5] hover:bg-[#0040B8]' },
                  { key: 'day2', label: 'DAY 2', joinLabel: 'JOIN DAY 2', data: portalData.meetings.day2, accent: 'bg-[#E6007E] hover:bg-[#C4006B]' },
                ] as const).map(({ key, label, joinLabel, data, accent }) => (
                  <article
                    key={key}
                    className="flex flex-col border border-[#E2E8F2] bg-[#F7F9FC] p-6"
                  >
                    <p className="text-xs font-bold tracking-wide text-[#0052E5]">{label}</p>
                    <h2 className="mt-1.5 font-display text-xl font-bold text-[#0A1448]">
                      {data.title}
                    </h2>

                    <dl className="mt-5 space-y-2.5 border-y border-[#E2E8F2] py-4 text-sm text-[#334166]">
                      <div className="flex items-center gap-2.5">
                        <Calendar className="h-4 w-4 shrink-0 text-[#0052E5]" aria-hidden="true" />
                        <dt className="sr-only">Date</dt>
                        <dd className="font-medium text-[#0A1448]">{data.dateLabel}</dd>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Clock className="h-4 w-4 shrink-0 text-[#0052E5]" aria-hidden="true" />
                        <dt className="sr-only">Time</dt>
                        <dd className="tabular-nums">{data.timeLabel} (Africa/Lagos)</dd>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Video className="h-4 w-4 shrink-0 text-[#E6007E]" aria-hidden="true" />
                        <dt className="sr-only">Platform</dt>
                        <dd>{data.platform}</dd>
                      </div>
                    </dl>

                    {/* Meeting ID & Passcode */}
                    <dl className="mt-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2 bg-white px-3 py-2.5 border border-[#E2E8F2]">
                        <div>
                          <dt className="text-[#556282]">Meeting ID</dt>
                          <dd className="font-mono text-sm font-semibold tabular-nums text-[#0A1448]">
                            {data.meetingId}
                          </dd>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopy(`${key}-id`, data.meetingId)}
                          className="inline-flex min-h-[34px] items-center gap-1 border border-[#E2E8F2] px-2.5 text-xs font-semibold text-[#0A1448] hover:border-[#0052E5]"
                        >
                          {copiedKey === `${key}-id` ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#0052E5]" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Copy
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 bg-white px-3 py-2.5 border border-[#E2E8F2]">
                        <div>
                          <dt className="text-[#556282]">Passcode</dt>
                          <dd className="font-mono text-sm font-semibold text-[#0A1448]">
                            {data.passcode}
                          </dd>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopy(`${key}-pwd`, data.passcode)}
                          className="inline-flex min-h-[34px] items-center gap-1 border border-[#E2E8F2] px-2.5 text-xs font-semibold text-[#0A1448] hover:border-[#0052E5]"
                        >
                          {copiedKey === `${key}-pwd` ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#0052E5]" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Copy
                            </>
                          )}
                        </button>
                      </div>
                    </dl>

                    {/* Primary Join & Copy Link Buttons */}
                    <div className="mt-6 flex flex-col gap-2.5">
                      <a
                        href={data.joinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white transition-colors ${accent}`}
                      >
                        {joinLabel}
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleCopy(`${key}-url`, data.joinUrl)}
                        className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 border border-[#CFD7E6] bg-white px-4 py-2 text-xs font-semibold text-[#0A1448] transition-colors hover:border-[#0052E5]"
                      >
                        {copiedKey === `${key}-url` ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#0052E5]" aria-hidden="true" />
                            Meeting Link Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            Copy {label} Meeting Link
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F2] pt-6 text-xs text-[#556282]">
                <p>
                  Email reminders:{' '}
                  <strong className="text-[#0A1448]">
                    {portalData.participant.emailConsent ? 'Enabled' : 'Disabled'}
                  </strong>{' '}
                  · WhatsApp reminders:{' '}
                  <strong className="text-[#0A1448]">
                    {portalData.participant.whatsappConsent ? 'Enabled' : 'Disabled'}
                  </strong>
                </p>
                <button
                  type="button"
                  onClick={() =>
                    downloadEventCalendarInvite({
                      day1: portalData.meetings.day1,
                      day2: portalData.meetings.day2,
                    })
                  }
                  className="inline-flex min-h-[40px] items-center gap-2 border border-[#E2E8F2] bg-white px-4 py-2 text-xs font-semibold text-[#0A1448] hover:border-[#0052E5]"
                >
                  <CalendarPlus className="h-4 w-4 text-[#0052E5]" aria-hidden="true" />
                  Save Both Sessions to Calendar (.ics)
                </button>
              </div>
            </div>
          ) : (
            <div className="border-t border-[#E2E8F2] pt-8">
              <div className="max-w-xl">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#0A1448]">
                  <Lock className="h-4 w-4 text-[#0052E5]" aria-hidden="true" />
                  Verify your registration to unlock Zoom access
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#556282]">
                  Paste the personal portal link or access token you received immediately after
                  registering. New attendees can register free below.
                </p>

                {error && (
                  <div
                    role="alert"
                    className="mt-5 flex items-start gap-2.5 border border-[#E6007E]/30 bg-[#FDF2F8] px-4 py-3 text-sm text-[#0A1448]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E6007E]" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="portal-token"
                      className="block text-xs font-semibold text-[#0A1448]"
                    >
                      Personal portal link or access token
                    </label>
                    <div className="relative mt-2">
                      <KeyRound
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#556282]"
                        aria-hidden="true"
                      />
                      <input
                        id="portal-token"
                        type="text"
                        required
                        value={tokenInput}
                        onChange={(e) => setTokenInput(e.target.value)}
                        placeholder="Paste your access link or 64-character token"
                        className="block min-h-[46px] w-full border border-[#CFD7E6] bg-white pl-10 pr-3.5 text-sm text-[#0A1448] placeholder:text-[#7B88A4] focus:border-[#0052E5] focus:outline-none focus:ring-2 focus:ring-[#0052E5]/25"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      className="inline-flex min-h-[46px] items-center justify-center bg-[#0052E5] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0040B8]"
                    >
                      Unlock Event Access
                    </button>
                    <button
                      type="button"
                      onClick={() => onBackHome('#register')}
                      className="inline-flex min-h-[46px] items-center justify-center border border-[#E2E8F2] px-5 py-2.5 text-sm font-semibold text-[#0A1448] hover:border-[#0A1448]"
                    >
                      Register for Free
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
