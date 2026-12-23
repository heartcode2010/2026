export type NotificationTrigger =
  | 'immediate'
  | 'day1_48h'
  | 'day1_24h'
  | 'day1_1h'
  | 'day1_15m'
  | 'day2_48h'
  | 'day2_24h'
  | 'day2_1h'
  | 'day2_15m';

export interface ReminderScheduleSlot {
  trigger: NotificationTrigger;
  day: 'both' | 'day1' | 'day2';
  label: string;
  /** Exact UTC ISO timestamp computed from Africa/Lagos (UTC+1) */
  scheduledFor: string;
}

export function buildReminderSchedule(nowIso: string = new Date().toISOString()): ReminderScheduleSlot[] {
  return [
    {
      trigger: 'immediate',
      day: 'both',
      label: 'Welcome & Event Access Link',
      scheduledFor: nowIso,
    },
    {
      trigger: 'day1_48h',
      day: 'day1',
      label: 'Day 1 — 48 Hours Before',
      scheduledFor: '2026-12-27T19:00:00.000Z', // 27 Dec, 8:00 PM WAT
    },
    {
      trigger: 'day1_24h',
      day: 'day1',
      label: 'Day 1 — 24 Hours Before',
      scheduledFor: '2026-12-28T19:00:00.000Z', // 28 Dec, 8:00 PM WAT
    },
    {
      trigger: 'day1_1h',
      day: 'day1',
      label: 'Day 1 — 1 Hour Before',
      scheduledFor: '2026-12-29T18:00:00.000Z', // 29 Dec, 7:00 PM WAT
    },
    {
      trigger: 'day1_15m',
      day: 'day1',
      label: 'Day 1 — 15 Minutes Before',
      scheduledFor: '2026-12-29T18:45:00.000Z', // 29 Dec, 7:45 PM WAT
    },
    {
      trigger: 'day2_48h',
      day: 'day2',
      label: 'Day 2 — 48 Hours Before',
      scheduledFor: '2026-12-28T19:00:00.000Z', // 28 Dec, 8:00 PM WAT
    },
    {
      trigger: 'day2_24h',
      day: 'day2',
      label: 'Day 2 — 24 Hours Before',
      scheduledFor: '2026-12-29T19:00:00.000Z', // 29 Dec, 8:00 PM WAT
    },
    {
      trigger: 'day2_1h',
      day: 'day2',
      label: 'Day 2 — 1 Hour Before',
      scheduledFor: '2026-12-30T18:00:00.000Z', // 30 Dec, 7:00 PM WAT
    },
    {
      trigger: 'day2_15m',
      day: 'day2',
      label: 'Day 2 — 15 Minutes Before',
      scheduledFor: '2026-12-30T18:45:00.000Z', // 30 Dec, 7:45 PM WAT
    },
  ];
}

export function formatLagosTimestamp(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-NG', {
      timeZone: 'Africa/Lagos',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(iso)) + ' WAT';
  } catch {
    return iso;
  }
}
