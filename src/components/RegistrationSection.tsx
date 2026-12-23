import { useRef, useState, type FormEvent } from 'react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowRight,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Lock,
} from 'lucide-react';
import { COMMON_COUNTRIES, EVENT_INFO, PILLARS } from '@/src/data/eventContent';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { buildReminderSchedule } from '@/src/lib/notifications';
import {
  downloadEventCalendarInvite,
  generatePortalAccessToken,
  sha256Hex,
  VALIDATION_LIMITS,
  validateRegistrationInput,
  type RegistrationFormInput,
  type ValidationErrors,
} from '@/src/lib/validation';

const SUBMITTED_STORAGE_KEY = 'heartcode2026_submitted_hashes';

function readLocalSubmittedHashes(): string[] {
  try {
    const raw = window.localStorage.getItem(SUBMITTED_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function recordLocalSubmittedHash(hash: string): void {
  try {
    const existing = readLocalSubmittedHashes();
    if (!existing.includes(hash)) {
      window.localStorage.setItem(
        SUBMITTED_STORAGE_KEY,
        JSON.stringify([...existing.slice(-19), hash])
      );
    }
  } catch {
    // Ignore storage quota or privacy-mode failures
  }
}

interface WelcomeNotificationSummary {
  email?: { status: string; error: string };
  whatsapp?: { status: string; error: string };
}

interface ConfirmationRecord {
  fullName: string;
  email: string;
  whatsapp: string;
  country: string;
  topicsOfInterest: string[];
  referenceCode: string;
  emailConsent: boolean;
  whatsappConsent: boolean;
  accessToken: string;
  welcomeStatus: WelcomeNotificationSummary | null;
}

const INITIAL_FORM: RegistrationFormInput = {
  fullName: '',
  email: '',
  whatsapp: '',
  country: '',
  otherCountry: '',
  topicsOfInterest: [],
  goals: '',
  privacyConsent: false,
  emailConsent: true,
  whatsappConsent: true,
  website: '',
};

interface RegistrationSectionProps {
  onRegistrationAuthorized: (accessToken: string) => void;
  onOpenPortal: (accessToken: string) => void;
}

function buildSelfWhatsAppLink(whatsapp: string, fullName: string, portalLink: string): string {
  const digits = whatsapp.replace(/[^0-9]/g, '');
  const message = `HEARTCODE 2026 — Registration Confirmed!\n\nName: ${fullName}\nDates: 29–30 December 2026 (8:00 PM – 11:00 PM WAT)\n\nMy private Zoom Event Access Portal:\n${portalLink}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

function formatSimpleDeliveryNote(status?: string): string {
  if (status === 'sent') return 'Sent';
  if (status === 'skipped_no_consent') return 'Off';
  return 'Use button below';
}

export function RegistrationSection({
  onRegistrationAuthorized,
  onOpenPortal,
}: RegistrationSectionProps) {
  const mountedAtRef = useRef<number>(Date.now());
  const lastSubmitRef = useRef<number>(0);

  const [form, setForm] = useState<RegistrationFormInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitState, setSubmitState] = useState<'idle' | 'submitting' | 'success' | 'error'>(
    'idle'
  );
  const [serverError, setServerError] = useState<string>('');
  const [confirmation, setConfirmation] = useState<ConfirmationRecord | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const toggleTopic = (title: string) => {
    setForm((prev) => {
      const exists = prev.topicsOfInterest.includes(title);
      const next = exists
        ? prev.topicsOfInterest.filter((t) => t !== title)
        : [...prev.topicsOfInterest, title];
      return { ...prev, topicsOfInterest: next };
    });
    if (errors.topicsOfInterest) {
      setErrors((prev) => ({ ...prev, topicsOfInterest: undefined }));
    }
  };

  const selectAllTopics = () => {
    setForm((prev) => ({ ...prev, topicsOfInterest: PILLARS.map((p) => p.title) }));
    if (errors.topicsOfInterest) {
      setErrors((prev) => ({ ...prev, topicsOfInterest: undefined }));
    }
  };

  const clearTopics = () => {
    setForm((prev) => ({ ...prev, topicsOfInterest: [] }));
  };

  const handleCopyAccessCode = async (token: string) => {
    try {
      const portalLink = `${window.location.origin}/?token=${encodeURIComponent(token)}#portal`;
      await navigator.clipboard.writeText(portalLink);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setServerError('');

    if (form.website && form.website.trim().length > 0) {
      setSubmitState('error');
      setServerError('Unable to process this submission. Please refresh and try again.');
      return;
    }

    const now = Date.now();
    if (now - mountedAtRef.current < 2500) {
      setSubmitState('error');
      setServerError('Please review your details for a moment before submitting.');
      return;
    }
    if (now - lastSubmitRef.current < 3000) {
      setSubmitState('error');
      setServerError('Please wait a few seconds before trying again.');
      return;
    }

    const validation = validateRegistrationInput(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      setSubmitState('idle');
      return;
    }

    setErrors({});
    setSubmitState('submitting');
    lastSubmitRef.current = now;

    const { sanitized } = validation;

    try {
      const emailHash = await sha256Hex(sanitized.email);

      if (readLocalSubmittedHashes().includes(emailHash)) {
        setSubmitState('error');
        setServerError(
          'A registration with this email address has already been submitted from this device.'
        );
        return;
      }

      const rawAccessToken = generatePortalAccessToken();
      const accessTokenHash = await sha256Hex(rawAccessToken);
      const scheduleSlots = buildReminderSchedule(new Date().toISOString());

      const path = `registrations/${emailHash}`;
      try {
        const batch = writeBatch(db);

        batch.set(doc(db, 'registrations', emailHash), {
          fullName: sanitized.fullName,
          email: sanitized.email,
          whatsapp: sanitized.whatsapp,
          country: sanitized.country,
          topicsOfInterest: sanitized.topicsOfInterest,
          goals: sanitized.goals,
          privacyConsent: true,
          emailConsent: sanitized.emailConsent,
          whatsappConsent: sanitized.whatsappConsent,
          portalActive: true,
          accessTokenHash,
          event: 'HEARTCODE 2026',
          emailHash,
          createdAt: serverTimestamp(),
        });

        batch.set(doc(db, 'portal_tokens', accessTokenHash), {
          registrationId: emailHash,
          active: true,
          fullName: sanitized.fullName,
          email: sanitized.email,
          whatsapp: sanitized.whatsapp,
          emailConsent: sanitized.emailConsent,
          whatsappConsent: sanitized.whatsappConsent,
          createdAt: serverTimestamp(),
        });

        for (const slot of scheduleSlots) {
          const notifId = `${emailHash.slice(0, 20)}_${slot.trigger}`;
          batch.set(doc(db, 'event_notifications', notifId), {
            registrationId: emailHash,
            fullName: sanitized.fullName,
            email: sanitized.email,
            whatsapp: sanitized.whatsapp,
            trigger: slot.trigger,
            day: slot.day,
            label: slot.label,
            scheduledFor: slot.scheduledFor,
            emailConsent: sanitized.emailConsent,
            whatsappConsent: sanitized.whatsappConsent,
            emailStatus: sanitized.emailConsent ? 'pending' : 'skipped_no_consent',
            whatsappStatus: sanitized.whatsappConsent ? 'pending' : 'skipped_no_consent',
            emailError: '',
            whatsappError: '',
            attempts: 0,
            lastAttemptAt: '',
            createdAt: serverTimestamp(),
          });
        }

        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }

      // Trigger real immediate welcome notification via backend API (never simulates success)
      let welcomeStatus: WelcomeNotificationSummary | null = null;
      try {
        const res = await fetch('/api/notifications/welcome', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accessToken: rawAccessToken,
            portalOrigin: window.location.origin,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as WelcomeNotificationSummary;
          welcomeStatus = { email: data.email, whatsapp: data.whatsapp };
        }
      } catch {
        // Keep honest fallback: welcomeStatus remains null (not faked as sent)
      }

      recordLocalSubmittedHash(emailHash);
      onRegistrationAuthorized(rawAccessToken);
      setConfirmation({
        fullName: sanitized.fullName,
        email: sanitized.email,
        whatsapp: sanitized.whatsapp,
        country: sanitized.country,
        topicsOfInterest: sanitized.topicsOfInterest,
        referenceCode: emailHash.slice(0, 8).toUpperCase(),
        emailConsent: sanitized.emailConsent,
        whatsappConsent: sanitized.whatsappConsent,
        accessToken: rawAccessToken,
        welcomeStatus,
      });
      setSubmitState('success');
      setForm(INITIAL_FORM);
    } catch (caught) {
      setSubmitState('error');
      let rawError = '';
      if (caught instanceof Error) {
        try {
          const parsed = JSON.parse(caught.message) as { error?: string };
          rawError = (parsed.error ?? caught.message).toLowerCase();
        } catch {
          rawError = caught.message.toLowerCase();
        }
      }

      if (rawError.includes('permission-denied') || rawError.includes('insufficient permissions')) {
        setServerError(
          'This email address may already be registered for HEARTCODE 2026, or the registration could not be accepted. Please double-check your details or try a different email address.'
        );
      } else if (rawError.includes('quota')) {
        setServerError(
          'Registration capacity is temporarily paused due to daily database quota limits. Please try again tomorrow.'
        );
      } else if (rawError.includes('offline') || rawError.includes('unavailable')) {
        setServerError(
          'We could not reach the registration database. Please check your internet connection and try again.'
        );
      } else {
        setServerError(
          'Your registration could not be saved right now. Please check your connection and try again.'
        );
      }
    }
  };

  return (
    <section id="register" className="border-b border-[#E2E8F2] bg-[#F7F9FC] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left Guidance Column */}
          <div className="lg:col-span-4">
            <p className="text-xs font-semibold tracking-wide text-[#0052E5]">Registration</p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-[#0A1448] sm:text-4xl">
              Reserve your seat for HEARTCODE 2026.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#334166]">
              No account or login is required. After registering, you will unlock the protected{' '}
              <strong className="text-[#0A1448]">Event Access Portal</strong> with both official
              Zoom sessions.
            </p>

            <dl className="mt-8 space-y-4 border-t border-[#E2E8F2] pt-6 text-sm">
              <div>
                <dt className="text-xs font-medium text-[#556282]">Event Dates</dt>
                <dd className="mt-0.5 font-semibold text-[#0A1448]">{EVENT_INFO.dateLabel}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#556282]">Session Time</dt>
                <dd className="mt-0.5 font-semibold text-[#0A1448]">
                  {EVENT_INFO.timeLabel} (Africa/Lagos)
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#556282]">Platform &amp; Access</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-[#0A1448]">
                  <Lock className="h-3.5 w-3.5 text-[#0052E5]" aria-hidden="true" />
                  Zoom · Links protected in portal
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#556282]">Reminders</dt>
                <dd className="mt-0.5 text-xs leading-relaxed text-[#556282]">
                  Scheduled immediately, 48h, 24h, 1h, and 15m before each session for channels you
                  opt into.
                </dd>
              </div>
            </dl>
          </div>

          {/* Right Form / Confirmation Column */}
          <div className="lg:col-span-8">
            <div className="border border-[#E2E8F2] bg-white p-6 sm:p-10">
              {submitState === 'success' && confirmation ? (
                <div role="status" aria-live="polite" className="py-2">
                  <div className="inline-flex h-12 w-12 items-center justify-center bg-[#F0F5FF] text-[#0052E5]">
                    <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 font-display text-2xl font-bold text-[#0A1448]">
                    Registration confirmed
                  </h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#334166]">
                    Thank you, <strong className="text-[#0A1448]">{confirmation.fullName}</strong>.
                    Your registration and reminder preferences are saved. Open your private Event
                    Access Portal below to retrieve both official Zoom links, Meeting IDs, and
                    passcodes.
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenPortal(confirmation.accessToken)}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 bg-[#0052E5] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0040B8]"
                    >
                      Open Event Access Portal
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyAccessCode(confirmation.accessToken)}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 border border-[#E2E8F2] px-5 py-3 text-sm font-semibold text-[#0A1448] transition-colors hover:border-[#0052E5]"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="h-4 w-4 text-[#0052E5]" aria-hidden="true" />
                          Access Link Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" aria-hidden="true" />
                          Copy Personal Portal Link
                        </>
                      )}
                    </button>
                  </div>

                  <p className="mt-3 text-xs text-[#556282]">
                    Save your personal portal link above so you can return to the Zoom links on any
                    device.
                  </p>

                  <dl className="mt-6 grid gap-4 border-y border-[#E2E8F2] py-5 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-[#556282]">Reference Code</dt>
                      <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#0A1448]">
                        HC26-{confirmation.referenceCode}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#556282]">Registered Email</dt>
                      <dd className="mt-0.5 break-all font-medium text-[#0A1448]">
                        {confirmation.email}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#556282]">Email Updates</dt>
                      <dd className="mt-0.5 text-xs font-medium text-[#334166]">
                        {confirmation.emailConsent
                          ? formatSimpleDeliveryNote(confirmation.welcomeStatus?.email?.status)
                          : 'Off'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#556282]">WhatsApp Updates</dt>
                      <dd className="mt-0.5 text-xs font-medium text-[#334166]">
                        {confirmation.whatsappConsent
                          ? formatSimpleDeliveryNote(confirmation.welcomeStatus?.whatsapp?.status)
                          : 'Off'}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => downloadEventCalendarInvite()}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 border border-[#E2E8F2] px-5 py-2 text-xs font-semibold text-[#0A1448] transition-colors hover:border-[#0A1448]"
                    >
                      <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                      Add to Calendar (Auto Alerts)
                    </button>
                    <a
                      href={buildSelfWhatsAppLink(
                        confirmation.whatsapp,
                        confirmation.fullName,
                        `${window.location.origin}/?token=${encodeURIComponent(
                          confirmation.accessToken
                        )}#portal`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 border border-[#0052E5]/30 bg-[#F0F5FF] px-5 py-2 text-xs font-semibold text-[#0052E5] transition-colors hover:bg-[#0052E5] hover:text-white"
                    >
                      Save Link to WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmation(null);
                        setSubmitState('idle');
                        mountedAtRef.current = Date.now() - 3000;
                      }}
                      className="inline-flex min-h-[42px] items-center text-xs font-semibold text-[#556282] hover:text-[#0A1448] hover:underline"
                    >
                      Register Another Attendee
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-6">
                  {serverError && (
                    <div
                      role="alert"
                      className="flex items-start gap-3 border border-[#E6007E]/30 bg-[#FDF2F8] px-4 py-3.5 text-sm text-[#0A1448]"
                    >
                      <AlertCircle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#E6007E]"
                        aria-hidden="true"
                      />
                      <p>{serverError}</p>
                    </div>
                  )}

                  {/* Honeypot field hidden from human users and assistive tech */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
                  >
                    <label htmlFor="website">Website</label>
                    <input
                      id="website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={form.website}
                      onChange={(e) => setForm((prev) => ({ ...prev, website: e.target.value }))}
                    />
                  </div>

                  {/* Row 1: Full Name + Email */}
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="reg-fullName"
                        className="block text-sm font-semibold text-[#0A1448]"
                      >
                        Full name <span className="text-[#E6007E]">*</span>
                      </label>
                      <input
                        id="reg-fullName"
                        name="fullName"
                        type="text"
                        required
                        autoComplete="name"
                        maxLength={VALIDATION_LIMITS.fullName.max}
                        value={form.fullName}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, fullName: e.target.value }));
                          if (errors.fullName) setErrors((p) => ({ ...p, fullName: undefined }));
                        }}
                        aria-invalid={Boolean(errors.fullName)}
                        aria-describedby={errors.fullName ? 'err-fullName' : undefined}
                        placeholder="Your full name"
                        className={`mt-2 block min-h-[46px] w-full border bg-white px-3.5 text-sm text-[#0A1448] placeholder:text-[#7B88A4] focus:outline-none focus:ring-2 focus:ring-[#0052E5]/25 ${
                          errors.fullName
                            ? 'border-[#E6007E] focus:border-[#E6007E]'
                            : 'border-[#CFD7E6] focus:border-[#0052E5]'
                        }`}
                      />
                      {errors.fullName && (
                        <p id="err-fullName" className="mt-1.5 text-xs font-medium text-[#C4006B]">
                          {errors.fullName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="reg-email"
                        className="block text-sm font-semibold text-[#0A1448]"
                      >
                        Email address <span className="text-[#E6007E]">*</span>
                      </label>
                      <input
                        id="reg-email"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        maxLength={VALIDATION_LIMITS.email.max}
                        value={form.email}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, email: e.target.value }));
                          if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                        }}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? 'err-email' : undefined}
                        placeholder="you@example.com"
                        className={`mt-2 block min-h-[46px] w-full border bg-white px-3.5 text-sm text-[#0A1448] placeholder:text-[#7B88A4] focus:outline-none focus:ring-2 focus:ring-[#0052E5]/25 ${
                          errors.email
                            ? 'border-[#E6007E] focus:border-[#E6007E]'
                            : 'border-[#CFD7E6] focus:border-[#0052E5]'
                        }`}
                      />
                      {errors.email && (
                        <p id="err-email" className="mt-1.5 text-xs font-medium text-[#C4006B]">
                          {errors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Row 2: WhatsApp + Country */}
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="reg-whatsapp"
                        className="block text-sm font-semibold text-[#0A1448]"
                      >
                        WhatsApp number <span className="text-[#E6007E]">*</span>
                      </label>
                      <input
                        id="reg-whatsapp"
                        name="whatsapp"
                        type="tel"
                        required
                        autoComplete="tel"
                        maxLength={VALIDATION_LIMITS.whatsapp.max}
                        value={form.whatsapp}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, whatsapp: e.target.value }));
                          if (errors.whatsapp) setErrors((p) => ({ ...p, whatsapp: undefined }));
                        }}
                        aria-invalid={Boolean(errors.whatsapp)}
                        aria-describedby={errors.whatsapp ? 'err-whatsapp' : undefined}
                        placeholder="+234 800 000 0000"
                        className={`mt-2 block min-h-[46px] w-full border bg-white px-3.5 text-sm tabular-nums text-[#0A1448] placeholder:text-[#7B88A4] focus:outline-none focus:ring-2 focus:ring-[#0052E5]/25 ${
                          errors.whatsapp
                            ? 'border-[#E6007E] focus:border-[#E6007E]'
                            : 'border-[#CFD7E6] focus:border-[#0052E5]'
                        }`}
                      />
                      {errors.whatsapp && (
                        <p id="err-whatsapp" className="mt-1.5 text-xs font-medium text-[#C4006B]">
                          {errors.whatsapp}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="reg-country"
                        className="block text-sm font-semibold text-[#0A1448]"
                      >
                        Country <span className="text-[#E6007E]">*</span>
                      </label>
                      <select
                        id="reg-country"
                        name="country"
                        required
                        value={form.country}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, country: e.target.value }));
                          if (errors.country) setErrors((p) => ({ ...p, country: undefined }));
                        }}
                        aria-invalid={Boolean(errors.country)}
                        aria-describedby={errors.country ? 'err-country' : undefined}
                        className={`mt-2 block min-h-[46px] w-full border bg-white px-3.5 text-sm text-[#0A1448] focus:outline-none focus:ring-2 focus:ring-[#0052E5]/25 ${
                          errors.country
                            ? 'border-[#E6007E] focus:border-[#E6007E]'
                            : 'border-[#CFD7E6] focus:border-[#0052E5]'
                        }`}
                      >
                        <option value="">Select your country</option>
                        {COMMON_COUNTRIES.map((country) => (
                          <option key={country} value={country}>
                            {country}
                          </option>
                        ))}
                      </select>
                      {form.country === 'Other' && (
                        <input
                          id="reg-otherCountry"
                          name="otherCountry"
                          type="text"
                          required
                          maxLength={VALIDATION_LIMITS.country.max}
                          value={form.otherCountry}
                          onChange={(e) => {
                            setForm((prev) => ({ ...prev, otherCountry: e.target.value }));
                            if (errors.country) setErrors((p) => ({ ...p, country: undefined }));
                          }}
                          placeholder="Enter your country name"
                          className="mt-2 block min-h-[46px] w-full border border-[#CFD7E6] bg-white px-3.5 text-sm text-[#0A1448] placeholder:text-[#7B88A4] focus:border-[#0052E5] focus:outline-none focus:ring-2 focus:ring-[#0052E5]/25"
                        />
                      )}
                      {errors.country && (
                        <p id="err-country" className="mt-1.5 text-xs font-medium text-[#C4006B]">
                          {errors.country}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Multi-select Topics of Interest (9 Pillars) */}
                  <fieldset aria-describedby={errors.topicsOfInterest ? 'err-topics' : undefined}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <legend className="text-sm font-semibold text-[#0A1448]">
                        Topics of interest <span className="text-[#E6007E]">*</span>
                        <span className="ml-2 text-xs font-normal text-[#556282]">
                          Select one or more ({form.topicsOfInterest.length} selected)
                        </span>
                      </legend>
                      <div className="flex items-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={selectAllTopics}
                          className="font-semibold text-[#0052E5] hover:underline"
                        >
                          Select all
                        </button>
                        {form.topicsOfInterest.length > 0 && (
                          <button
                            type="button"
                            onClick={clearTopics}
                            className="font-medium text-[#556282] hover:text-[#0A1448] hover:underline"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {PILLARS.map((pillar) => {
                        const checked = form.topicsOfInterest.includes(pillar.title);
                        return (
                          <button
                            key={pillar.number}
                            type="button"
                            role="checkbox"
                            aria-checked={checked}
                            onClick={() => toggleTopic(pillar.title)}
                            className={`flex min-h-[44px] items-center gap-2.5 border px-3 py-2 text-left text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052E5] ${
                              checked
                                ? 'border-[#0052E5] bg-[#F0F5FF] text-[#0A1448]'
                                : 'border-[#E2E8F2] bg-white text-[#334166] hover:border-[#0052E5]/60'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`flex h-4 w-4 shrink-0 items-center justify-center border ${
                                checked
                                  ? 'border-[#0052E5] bg-[#0052E5] text-white'
                                  : 'border-[#B6C2D9] bg-white'
                              }`}
                            >
                              {checked && <Check className="h-3 w-3" strokeWidth={3} />}
                            </span>
                            <span className="leading-snug">{pillar.title}</span>
                          </button>
                        );
                      })}
                    </div>

                    {errors.topicsOfInterest && (
                      <p id="err-topics" className="mt-1.5 text-xs font-medium text-[#C4006B]">
                        {errors.topicsOfInterest}
                      </p>
                    )}
                  </fieldset>

                  {/* What Participants Hope to Gain */}
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <label
                        htmlFor="reg-goals"
                        className="block text-sm font-semibold text-[#0A1448]"
                      >
                        What do you hope to gain from HEARTCODE 2026?{' '}
                        <span className="text-[#E6007E]">*</span>
                      </label>
                      <span className="text-xs tabular-nums text-[#556282]">
                        {form.goals.length}/{VALIDATION_LIMITS.goals.max}
                      </span>
                    </div>
                    <textarea
                      id="reg-goals"
                      name="goals"
                      required
                      rows={4}
                      maxLength={VALIDATION_LIMITS.goals.max}
                      value={form.goals}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, goals: e.target.value }));
                        if (errors.goals) setErrors((p) => ({ ...p, goals: undefined }));
                      }}
                      aria-invalid={Boolean(errors.goals)}
                      aria-describedby={errors.goals ? 'err-goals' : undefined}
                      placeholder="Share the skills, perspectives, or connections you hope to gain during the two evenings."
                      className={`mt-2 block w-full border bg-white px-3.5 py-3 text-sm leading-relaxed text-[#0A1448] placeholder:text-[#7B88A4] focus:outline-none focus:ring-2 focus:ring-[#0052E5]/25 ${
                        errors.goals
                          ? 'border-[#E6007E] focus:border-[#E6007E]'
                          : 'border-[#CFD7E6] focus:border-[#0052E5]'
                      }`}
                    />
                    {errors.goals && (
                      <p id="err-goals" className="mt-1.5 text-xs font-medium text-[#C4006B]">
                        {errors.goals}
                      </p>
                    )}
                  </div>

                  {/* Separate Channel Consents + Privacy Consent */}
                  <div className="space-y-3 border-t border-[#E2E8F2] pt-5">
                    <p className="text-xs font-semibold text-[#0A1448]">
                      Reminder &amp; privacy preferences
                    </p>

                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        id="reg-email-consent"
                        type="checkbox"
                        checked={form.emailConsent}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, emailConsent: e.target.checked }))
                        }
                        className="mt-1 h-4 w-4 shrink-0 border-[#CFD7E6] accent-[#0052E5]"
                      />
                      <span className="text-xs leading-relaxed text-[#334166]">
                        Send me email reminders (registration confirmation, 48h, 24h, 1h, and 15m
                        before each session) with the Zoom link.
                      </span>
                    </label>

                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        id="reg-whatsapp-consent"
                        type="checkbox"
                        checked={form.whatsappConsent}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, whatsappConsent: e.target.checked }))
                        }
                        className="mt-1 h-4 w-4 shrink-0 border-[#CFD7E6] accent-[#0052E5]"
                      />
                      <span className="text-xs leading-relaxed text-[#334166]">
                        Send me WhatsApp reminders via the official WhatsApp Business API using
                        approved templates.
                      </span>
                    </label>

                    <label className="flex cursor-pointer items-start gap-3 pt-1">
                      <input
                        id="reg-consent"
                        type="checkbox"
                        checked={form.privacyConsent}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, privacyConsent: e.target.checked }));
                          if (errors.privacyConsent) {
                            setErrors((p) => ({ ...p, privacyConsent: undefined }));
                          }
                        }}
                        aria-invalid={Boolean(errors.privacyConsent)}
                        aria-describedby={errors.privacyConsent ? 'err-consent' : undefined}
                        className="mt-1 h-4 w-4 shrink-0 border-[#CFD7E6] accent-[#0052E5]"
                      />
                      <span className="text-xs leading-relaxed text-[#334166]">
                        <span className="font-semibold text-[#0A1448]">Required:</span> I consent
                        to the organizers of HEARTCODE 2026 storing my registration information
                        solely to coordinate event access and updates. My details will never be
                        sold or displayed publicly. <span className="text-[#E6007E]">*</span>
                      </span>
                    </label>
                    {errors.privacyConsent && (
                      <p id="err-consent" className="mt-1 text-xs font-medium text-[#C4006B]">
                        {errors.privacyConsent}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      type="submit"
                      disabled={submitState === 'submitting'}
                      className="inline-flex min-h-[50px] items-center justify-center gap-2 bg-[#0052E5] px-8 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#0040B8] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052E5]"
                    >
                      {submitState === 'submitting' ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Saving Registration...
                        </>
                      ) : (
                        'Complete Registration'
                      )}
                    </button>
                    <p className="text-xs text-[#556282]">
                      Required fields marked <span className="text-[#E6007E]">*</span>
                    </p>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
