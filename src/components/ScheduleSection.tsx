import { useState } from 'react';
import { Calendar, Clock } from 'lucide-react';
import { EVENT_SCHEDULE } from '@/src/data/eventContent';

export function ScheduleSection() {
  const [activeDayId, setActiveDayId] = useState<'day1' | 'day2'>('day1');
  const activeDay = EVENT_SCHEDULE.find((day) => day.id === activeDayId) ?? EVENT_SCHEDULE[0];

  return (
    <section id="schedule" className="border-b border-[#E2E8F2] bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-[#E2E8F2] pb-8 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#0052E5]">Event Schedule</p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-[#0A1448] sm:text-4xl">
              Two-day programme overview
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#556282]">
              Programme slots marked as placeholders are awaiting final guest confirmation. No
              unconfirmed speakers are listed; edit confirmed details in{' '}
              <span className="font-medium text-[#0A1448]">src/data/eventContent.ts</span>.
            </p>
          </div>

          {/* Interactive Day Tabs (Functional Segmented Control) */}
          <div
            role="tablist"
            aria-label="Event schedule days"
            className="inline-flex shrink-0 self-start border border-[#E2E8F2] bg-[#F7F9FC] p-1 lg:self-auto"
          >
            {EVENT_SCHEDULE.map((day) => {
              const isSelected = day.id === activeDayId;
              return (
                <button
                  key={day.id}
                  id={`tab-${day.id}`}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  aria-controls={`panel-${day.id}`}
                  onClick={() => setActiveDayId(day.id)}
                  className={`min-h-[40px] whitespace-nowrap px-5 py-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052E5] ${
                    isSelected
                      ? 'bg-[#0A1448] text-white'
                      : 'text-[#334166] hover:text-[#0A1448]'
                  }`}
                >
                  {day.label}
                  <span className={`ml-2 text-xs font-normal ${isSelected ? 'text-white/80' : 'text-[#556282]'}`}>
                    {day.id === 'day1' ? '29 Dec' : '30 Dec'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div
          id={`panel-${activeDay.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeDay.id}`}
          className="mt-8"
        >
          {/* Day Meta Line */}
          <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#334166]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0A1448]">
              <Calendar className="h-4 w-4 text-[#0052E5]" aria-hidden="true" />
              {activeDay.date}
            </span>
            <span aria-hidden="true" className="hidden text-[#E2E8F2] sm:inline">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="h-4 w-4 text-[#E6007E]" aria-hidden="true" />
              {activeDay.window}
            </span>
            <span aria-hidden="true" className="hidden text-[#E2E8F2] sm:inline">
              ·
            </span>
            <span className="text-[#556282]">{activeDay.focus}</span>
          </div>

          {/* Editorial Programme Rows */}
          <ol className="divide-y divide-[#E2E8F2] border-y border-[#E2E8F2]">
            {activeDay.sessions.map((session) => (
              <li
                key={session.id}
                className="grid gap-3 py-6 transition-colors duration-150 hover:bg-[#F7F9FC]/70 sm:px-3 md:grid-cols-12 md:gap-6 md:items-baseline"
              >
                <div className="md:col-span-3">
                  <p className="font-display text-sm font-bold tabular-nums text-[#0A1448]">
                    {session.time}
                  </p>
                  <p className="mt-0.5 text-xs text-[#556282]">
                    {session.format} · {session.pillar}
                  </p>
                </div>

                <div className="md:col-span-6">
                  <h3
                    className={`font-display text-base font-bold leading-snug ${
                      session.isPlaceholder ? 'text-[#24305E]' : 'text-[#0A1448]'
                    }`}
                  >
                    {session.title}
                  </h3>
                </div>

                <div className="md:col-span-3 md:text-right">
                  <p
                    className={`text-sm ${
                      session.isPlaceholder
                        ? 'italic text-[#556282]'
                        : 'font-medium text-[#0A1448]'
                    }`}
                  >
                    {session.contributor}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
