import { ArrowUpRight } from 'lucide-react';
import { EVENT_INFO, HOST_PROFILE } from '@/src/data/eventContent';

export function HostSection() {
  return (
    <section id="host" className="border-b border-[#E2E8F2] bg-[#F7F9FC] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Original Host Portrait */}
          <div className="lg:col-span-5">
            <div className="h-full overflow-hidden border border-[#E2E8F2] bg-white">
              <img
                src={HOST_PROFILE.portraitSrc}
                alt="Portrait of Ambassador Heartcode, host of HEARTCODE 2026"
                referrerPolicy="no-referrer"
                className="h-auto w-full object-cover object-top lg:h-full"
              />
            </div>
          </div>

          {/* Host Biography */}
          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-xs font-semibold tracking-wide text-[#0052E5]">Meet the Host</p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-[#0A1448] sm:text-4xl">
              {HOST_PROFILE.name}
            </h2>
            <p className="mt-2 text-sm font-medium text-[#556282]">{HOST_PROFILE.role}</p>

            <div className="mt-7 space-y-4 border-t border-[#E2E8F2] pt-7 text-base leading-[1.75] text-[#334166]">
              {HOST_PROFILE.bioParagraphs.map((paragraph, index) => (
                <p
                  key={index}
                  className={
                    paragraph.startsWith('[') ? 'text-sm italic text-[#556282]' : undefined
                  }
                >
                  {paragraph}
                </p>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-6 border-t border-[#E2E8F2] pt-6">
              <a
                href="#register"
                className="inline-flex min-h-[44px] items-center justify-center bg-[#0A1448] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0052E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052E5]"
              >
                Join the Experience
              </a>
              <a
                href={EVENT_INFO.speakerApplicationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0052E5] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0052E5]"
              >
                Connect as a Guest Contributor
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
