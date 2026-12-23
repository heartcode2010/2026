import { PILLARS } from '@/src/data/eventContent';

/**
 * Validation constants mirroring firebase-blueprint.json and firestore.rules verbatim.
 */
export const VALIDATION_LIMITS = {
  fullName: { min: 2, max: 120 },
  email: { min: 5, max: 160 },
  whatsapp: { min: 7, max: 24 },
  country: { min: 2, max: 80 },
  topicsOfInterest: { min: 1, max: 9 },
  goals: { min: 10, max: 1200 },
} as const;

export const VALIDATION_PATTERNS = {
  email: /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/,
  whatsapp: /^\+?[0-9][0-9\s\-()]{6,22}$/,
  nonWhitespace: /\S/,
  sha256: /^[a-f0-9]{64}$/,
} as const;

export const ALLOWED_PILLAR_TITLES: readonly string[] = PILLARS.map((p) => p.title);

export interface RegistrationFormInput {
  fullName: string;
  email: string;
  whatsapp: string;
  country: string;
  otherCountry?: string;
  topicsOfInterest: string[];
  goals: string;
  privacyConsent: boolean;
  emailConsent: boolean;
  whatsappConsent: boolean;
  /** Honeypot field: must stay empty */
  website?: string;
}

export type ValidationErrors = Partial<Record<keyof RegistrationFormInput, string>>;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** Generate a cryptographically random 256-bit hex token for Event Access Portal auth */
export function generatePortalAccessToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function validateRegistrationInput(input: RegistrationFormInput): {
  valid: boolean;
  errors: ValidationErrors;
  sanitized: {
    fullName: string;
    email: string;
    whatsapp: string;
    country: string;
    topicsOfInterest: string[];
    goals: string;
    emailConsent: boolean;
    whatsappConsent: boolean;
  };
} {
  const errors: ValidationErrors = {};

  const fullName = input.fullName.trim().slice(0, VALIDATION_LIMITS.fullName.max);
  const email = normalizeEmail(input.email).slice(0, VALIDATION_LIMITS.email.max);
  const whatsapp = input.whatsapp.trim().slice(0, VALIDATION_LIMITS.whatsapp.max);
  const resolvedCountry =
    input.country === 'Other' ? (input.otherCountry ?? '').trim() : input.country.trim();
  const country = resolvedCountry.slice(0, VALIDATION_LIMITS.country.max);
  const goals = input.goals.trim().slice(0, VALIDATION_LIMITS.goals.max);
  const topicsOfInterest = Array.from(
    new Set(input.topicsOfInterest.filter((t) => ALLOWED_PILLAR_TITLES.includes(t)))
  ).slice(0, VALIDATION_LIMITS.topicsOfInterest.max);

  if (
    fullName.length < VALIDATION_LIMITS.fullName.min ||
    !VALIDATION_PATTERNS.nonWhitespace.test(fullName)
  ) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  }

  if (email.length < VALIDATION_LIMITS.email.min || !VALIDATION_PATTERNS.email.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (
    whatsapp.length < VALIDATION_LIMITS.whatsapp.min ||
    !VALIDATION_PATTERNS.whatsapp.test(whatsapp)
  ) {
    errors.whatsapp = 'Please enter a valid WhatsApp number (e.g., +234 800 000 0000).';
  }

  if (
    country.length < VALIDATION_LIMITS.country.min ||
    !VALIDATION_PATTERNS.nonWhitespace.test(country)
  ) {
    errors.country = 'Please select or enter your country.';
  }

  if (topicsOfInterest.length < VALIDATION_LIMITS.topicsOfInterest.min) {
    errors.topicsOfInterest = 'Please select at least one pillar of interest.';
  }

  if (
    goals.length < VALIDATION_LIMITS.goals.min ||
    !VALIDATION_PATTERNS.nonWhitespace.test(goals)
  ) {
    errors.goals = 'Please share a brief note on what you hope to gain (at least 10 characters).';
  }

  if (!input.privacyConsent) {
    errors.privacyConsent = 'Please confirm privacy consent before registering.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      fullName,
      email,
      whatsapp,
      country,
      topicsOfInterest,
      goals,
      emailConsent: Boolean(input.emailConsent),
      whatsappConsent: Boolean(input.whatsappConsent),
    },
  };
}

export interface CalendarMeetingDetails {
  day1?: { meetingId: string; passcode: string; joinUrl: string };
  day2?: { meetingId: string; passcode: string; joinUrl: string };
}

/** Generate an RFC 5545 .ics calendar invitation for HEARTCODE 2026 (only includes Zoom links when passed from authorized portal) */
export function downloadEventCalendarInvite(authorizedMeetings?: CalendarMeetingDetails): void {
  const day1Desc = authorizedMeetings?.day1
    ? `HEARTCODE 2026 Day 1 on Zoom. Meeting ID: ${authorizedMeetings.day1.meetingId} | Passcode: ${authorizedMeetings.day1.passcode} | Join URL: ${authorizedMeetings.day1.joinUrl}`
    : 'Two Days. Nine Pillars. One Mission: Empowering a Generation. Sign in to your Event Access Portal to retrieve the Zoom meeting link.';
  const day2Desc = authorizedMeetings?.day2
    ? `HEARTCODE 2026 Day 2 on Zoom. Meeting ID: ${authorizedMeetings.day2.meetingId} | Passcode: ${authorizedMeetings.day2.passcode} | Join URL: ${authorizedMeetings.day2.joinUrl}`
    : 'Two Days. Nine Pillars. One Mission: Empowering a Generation. Sign in to your Event Access Portal to retrieve the Zoom meeting link.';

  const alarmBlocks = [
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    'DESCRIPTION:HEARTCODE 2026 starts tomorrow at 8:00 PM WAT',
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    'DESCRIPTION:HEARTCODE 2026 starts in 1 hour (8:00 PM WAT)',
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'ACTION:DISPLAY',
    'DESCRIPTION:HEARTCODE 2026 starts in 15 minutes — join Zoom now',
    'END:VALARM',
  ];

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HEARTCODE 2026//Event Website//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:heartcode-2026-day1@heartcode.event',
    'DTSTAMP:20261201T000000Z',
    'DTSTART:20261229T190000Z',
    'DTEND:20261229T220000Z',
    'SUMMARY:HEARTCODE 2026 – Day 1 (The Knowledge & Human Advancement Experience)',
    `DESCRIPTION:${day1Desc}`,
    `LOCATION:${authorizedMeetings?.day1?.joinUrl ?? 'Online – Zoom (via Event Access Portal)'}`,
    ...alarmBlocks,
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:heartcode-2026-day2@heartcode.event',
    'DTSTAMP:20261201T000000Z',
    'DTSTART:20261230T190000Z',
    'DTEND:20261230T220000Z',
    'SUMMARY:HEARTCODE 2026 – Day 2 (The Knowledge & Human Advancement Experience)',
    `DESCRIPTION:${day2Desc}`,
    `LOCATION:${authorizedMeetings?.day2?.joinUrl ?? 'Online – Zoom (via Event Access Portal)'}`,
    ...alarmBlocks,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'HEARTCODE-2026.ics';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
