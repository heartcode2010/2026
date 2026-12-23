import { useEffect, useState } from 'react';

/** Exact event windows in Africa/Lagos timezone (UTC+1, no DST) */
const DAY1_START_MS = new Date('2026-12-29T20:00:00+01:00').getTime();
const DAY1_END_MS = new Date('2026-12-29T23:00:00+01:00').getTime();
const DAY2_START_MS = new Date('2026-12-30T20:00:00+01:00').getTime();
const DAY2_END_MS = new Date('2026-12-30T23:00:00+01:00').getTime();

export type EventPhase =
  | 'before_day1'
  | 'day1_live'
  | 'before_day2'
  | 'day2_live'
  | 'ended';

interface TimeRemaining {
  phase: EventPhase;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  heading: string;
}

export function getEventCountdownState(nowMs: number = Date.now()): TimeRemaining {
  if (nowMs >= DAY2_END_MS) {
    return {
      phase: 'ended',
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      heading: 'HEARTCODE 2026 concluded on 30 December 2026.',
    };
  }
  if (nowMs >= DAY2_START_MS) {
    return {
      phase: 'day2_live',
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      heading: 'Day 2 is currently live on Zoom · 8:00 PM – 11:00 PM WAT (Africa/Lagos)',
    };
  }
  if (nowMs >= DAY1_END_MS) {
    const diff = Math.max(0, DAY2_START_MS - nowMs);
    return {
      phase: 'before_day2',
      days: Math.floor(diff / (1000 * 60 * 60 * 24)),
      hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((diff / (1000 * 60)) % 60),
      seconds: Math.floor((diff / 1000) % 60),
      heading: 'Countdown to Day 2 · 30 December 2026, 8:00 PM WAT (Africa/Lagos)',
    };
  }
  if (nowMs >= DAY1_START_MS) {
    return {
      phase: 'day1_live',
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      heading: 'Day 1 is currently live on Zoom · 8:00 PM – 11:00 PM WAT (Africa/Lagos)',
    };
  }

  const diff = Math.max(0, DAY1_START_MS - nowMs);
  return {
    phase: 'before_day1',
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    heading: 'Countdown to Day 1 · 29 December 2026, 8:00 PM WAT (Africa/Lagos)',
  };
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

interface CountdownTimerProps {
  compact?: boolean;
}

export function CountdownTimer({ compact = false }: CountdownTimerProps) {
  const [remaining, setRemaining] = useState<TimeRemaining>(() => getEventCountdownState());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setRemaining(getEventCountdownState());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (remaining.phase === 'day1_live' || remaining.phase === 'day2_live') {
    return (
      <div className={compact ? '' : 'border-t border-[#E2E8F2] pt-6'}>
        <p className="text-sm font-semibold text-[#E6007E]">{remaining.heading}</p>
      </div>
    );
  }

  if (remaining.phase === 'ended') {
    return (
      <div className={compact ? '' : 'border-t border-[#E2E8F2] pt-6'}>
        <p className="text-sm font-semibold text-[#0A1448]">{remaining.heading}</p>
      </div>
    );
  }

  const units = [
    { label: 'Days', value: pad(remaining.days) },
    { label: 'Hours', value: pad(remaining.hours) },
    { label: 'Minutes', value: pad(remaining.minutes) },
    { label: 'Seconds', value: pad(remaining.seconds) },
  ];

  return (
    <div className={compact ? '' : 'border-t border-[#E2E8F2] pt-6'} aria-live="off">
      <p className="mb-3 text-xs font-medium tracking-wide text-[#556282]">
        {remaining.heading}
      </p>
      <div className="grid max-w-md grid-cols-4 gap-3 sm:gap-5">
        {units.map((unit) => (
          <div key={unit.label} className="border-t-2 border-[#0A1448] pt-2">
            <div className="font-display text-2xl font-bold tabular-nums tracking-tight text-[#0A1448] sm:text-3xl">
              {unit.value}
            </div>
            <div className="mt-0.5 text-xs font-medium text-[#556282]">{unit.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
