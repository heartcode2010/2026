export interface MeetingDetails {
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

export interface MeetingsConfig {
  portalAccessEnabled: boolean;
  day1: MeetingDetails;
  day2: MeetingDetails;
  updatedAtIso: string;
}

const DEFAULT_MEETINGS: MeetingsConfig = {
  portalAccessEnabled: process.env.PORTAL_ACCESS_ENABLED !== 'false',
  day1: {
    title: process.env.ZOOM_DAY1_TITLE || 'Day 1 — HEARTCODE 2026',
    dateLabel: process.env.ZOOM_DAY1_DATE_LABEL || 'Tuesday, 29 December 2026',
    timeLabel: process.env.ZOOM_DAY1_TIME_LABEL || '8:00 PM – 11:00 PM WAT',
    platform: 'Zoom',
    meetingId: process.env.ZOOM_DAY1_MEETING_ID || '871 3954 1234',
    passcode: process.env.ZOOM_DAY1_PASSCODE || 'Xxw5Dt',
    joinUrl:
      process.env.ZOOM_DAY1_JOIN_URL ||
      'https://us05web.zoom.us/j/87139541234?pwd=hn00oHyxLVzB1mfU3CBy1PYJ2MP1De.1',
    startIso: '2026-12-29T20:00:00+01:00',
    endIso: '2026-12-29T23:00:00+01:00',
  },
  day2: {
    title: process.env.ZOOM_DAY2_TITLE || 'Day 2 — HEARTCODE 2026',
    dateLabel: process.env.ZOOM_DAY2_DATE_LABEL || 'Wednesday, 30 December 2026',
    timeLabel: process.env.ZOOM_DAY2_TIME_LABEL || '8:00 PM – 11:00 PM WAT',
    platform: 'Zoom',
    meetingId: process.env.ZOOM_DAY2_MEETING_ID || '879 9128 2313',
    passcode: process.env.ZOOM_DAY2_PASSCODE || '6Q8wUN',
    joinUrl:
      process.env.ZOOM_DAY2_JOIN_URL ||
      'https://us05web.zoom.us/j/87991282313?pwd=ohpbD10DiuZLlb84UONXNLNawIStkV.1',
    startIso: '2026-12-30T20:00:00+01:00',
    endIso: '2026-12-30T23:00:00+01:00',
  },
  updatedAtIso: new Date().toISOString(),
};

let runtimeConfig: MeetingsConfig = structuredClone(DEFAULT_MEETINGS);

export function getMeetingsConfig(): MeetingsConfig {
  return structuredClone(runtimeConfig);
}

export function setMeetingsConfig(next: MeetingsConfig): MeetingsConfig {
  runtimeConfig = {
    portalAccessEnabled: Boolean(next.portalAccessEnabled),
    day1: { ...next.day1 },
    day2: { ...next.day2 },
    updatedAtIso: new Date().toISOString(),
  };
  return getMeetingsConfig();
}

export function isSafeMeetingUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'zoom.us' ||
      host.endsWith('.zoom.us') ||
      host === 'meet.google.com' ||
      host === 'teams.microsoft.com'
    );
  } catch {
    return false;
  }
}

export function validateMeetingDetails(input: unknown): MeetingDetails | null {
  if (!input || typeof input !== 'object') return null;
  const obj = input as Record<string, unknown>;
  const fields = [
    'title',
    'dateLabel',
    'timeLabel',
    'platform',
    'meetingId',
    'passcode',
    'joinUrl',
    'startIso',
    'endIso',
  ] as const;

  for (const key of fields) {
    if (typeof obj[key] !== 'string' || obj[key].trim().length === 0) {
      return null;
    }
  }

  const title = (obj.title as string).trim();
  const dateLabel = (obj.dateLabel as string).trim();
  const timeLabel = (obj.timeLabel as string).trim();
  const platform = (obj.platform as string).trim();
  const meetingId = (obj.meetingId as string).trim();
  const passcode = (obj.passcode as string).trim();
  const joinUrl = (obj.joinUrl as string).trim();
  const startIso = (obj.startIso as string).trim();
  const endIso = (obj.endIso as string).trim();

  if (
    title.length < 2 ||
    title.length > 120 ||
    dateLabel.length < 2 ||
    dateLabel.length > 80 ||
    timeLabel.length < 2 ||
    timeLabel.length > 80 ||
    platform.length < 2 ||
    platform.length > 40 ||
    meetingId.length < 4 ||
    meetingId.length > 40 ||
    passcode.length < 1 ||
    passcode.length > 40 ||
    joinUrl.length > 500 ||
    !isSafeMeetingUrl(joinUrl) ||
    Number.isNaN(Date.parse(startIso)) ||
    Number.isNaN(Date.parse(endIso))
  ) {
    return null;
  }

  return { title, dateLabel, timeLabel, platform, meetingId, passcode, joinUrl, startIso, endIso };
}
