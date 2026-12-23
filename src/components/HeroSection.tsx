import { ArrowRight, Calendar, Clock, Video } from 'lucide-react';
import { EVENT_INFO } from '@/src/data/eventContent';
import { CountdownTimer } from '@/src/components/CountdownTimer';

export function HeroSection() {
  return (
    <section id="top" className="relative overflow-hidden border-b border-[#E2E8F2] bg-white">
      {/* Restrained geometric accent echoing approved flyer edge lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rotate-12 bg-[#F0F5FF] opacity-80 lg:hidden"
      />

      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16 lg:py-20">
        <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Editorial Column */}
          <div className="flex flex-col justify-center lg:col-span-7">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold tracking-wide text-[#0052E5]">
              <span>Online Knowledge Conference</span>
              <span aria-hidden="true" className="text-[#E2E8F2]">
                ·
              </span>
              <span className="text-[#556282]">Hosted by {EVENT_INFO.host}</span>
            </div>

            <h1 className="mt-4 font-display text-[clamp(2.5rem,5.2vw,4.15rem)] font-extrabold leading-[1.03] tracking-[-0.03em] text-[#0A1448]">
              HEARTCODE <span className="text-[#0052E5]">20</span>
              <span className="text-[#E6007E]">26</span>
            </h1>

            <p className="mt-3 font-display text-lg font-bold tracking-tight text-[#0A1448] sm:text-xl">
              {EVENT_INFO.theme}
            </p>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#334166] sm:text-lg">
              {EVENT_INFO.tagline}
            </p>

            {/* Unboxed Event Details Row */}
            <dl className="mt-7 grid gap-3 border-y border-[#E2E8F2] py-4 text-sm text-[#0A1448] sm:grid-cols-3 sm:gap-5">
              <div className="flex items-start gap-2.5">
                <Calendar
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#0052E5]"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs text-[#556282]">Dates</dt>
                  <dd className="font-semibold tabular-nums">{EVENT_INFO.dateLabel}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#0052E5]" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-[#556282]">Time</dt>
                  <dd className="font-semibold tabular-nums">{EVENT_INFO.timeLabel}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Video className="mt-0.5 h-4 w-4 shrink-0 text-[#E6007E]" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-[#556282]">Format</dt>
                  <dd className="font-semibold">Online Live Meeting</dd>
                </div>
              </div>
            </dl>

            {/* Primary CTA + Quiet Secondary Link */}
            <div className="mt-7 flex flex-wrap items-center gap-5">
              <a
                href="#register"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap bg-[#0052E5] px-7 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#0040B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052E5]"
              >
                Register Now
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={EVENT_INFO.speakerApplicationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center whitespace-nowrap text-sm font-semibold text-[#0A1448] underline decoration-[#E6007E] decoration-2 underline-offset-8 transition-colors hover:text-[#E6007E] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E6007E]"
              >
                Apply to Speak or Contribute
              </a>
            </div>

            <div className="mt-8">
              <CountdownTimer />
            </div>
          </div>

          {/* Right Original Portrait Column */}
          <div className="flex flex-col lg:col-span-5">
            <div className="relative flex h-full flex-col justify-end overflow-hidden border border-[#E2E8F2] bg-white">
              <img
                src={EVENT_INFO.portraitSrc}
                alt="Original portrait of Ambassador Heartcode, host of HEARTCODE 2026"
                referrerPolicy="no-referrer"
                className="h-auto w-full object-cover object-top lg:h-full"
              />
              <div className="border-t border-[#E2E8F2] bg-white px-5 py-3.5">
                <p className="font-display text-sm font-bold text-[#0A1448]">{EVENT_INFO.host}</p>
                <p className="text-xs text-[#556282]">Host &amp; Convener · HEARTCODE 2026</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
