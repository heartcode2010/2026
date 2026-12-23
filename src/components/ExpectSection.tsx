import { Check } from 'lucide-react';
import { WHAT_TO_EXPECT } from '@/src/data/eventContent';

export function ExpectSection() {
  return (
    <section id="expect" className="border-b border-[#E2E8F2] bg-[#F7F9FC] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-14 lg:items-center">
          {/* Left Editorial List */}
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold tracking-wide text-[#0052E5]">What to Expect</p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-[#0A1448] sm:text-4xl">
              Built for substance, practical takeaway, and real dialogue.
            </h2>

            <ul className="mt-10 divide-y divide-[#E2E8F2] border-y border-[#E2E8F2]">
              {WHAT_TO_EXPECT.map((item) => (
                <li key={item.index} className="grid gap-2 py-5 sm:grid-cols-12 sm:gap-4">
                  <div className="flex items-start gap-2.5 sm:col-span-5">
                    <Check
                      className="mt-1 h-4 w-4 shrink-0 text-[#0052E5]"
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                    <h3 className="font-display text-base font-bold text-[#0A1448]">
                      {item.title}
                    </h3>
                  </div>
                  <p className="pl-6 text-sm leading-relaxed text-[#334166] sm:col-span-7 sm:pl-0">
                    {item.description}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          {/* Right Approved "What You'll Gain" Flyer */}
          <div className="lg:col-span-5">
            <figure className="border border-[#E2E8F2] bg-white p-3">
              <img
                src="/assets/aistudio/file_0000000095d481f48e80a2bb0321977a_ce291e88.png"
                alt="Approved HEARTCODE 2026 What You'll Gain flyer featuring Ambassador Heartcode and event benefits"
                referrerPolicy="no-referrer"
                className="aspect-[4/5] w-full object-contain bg-white"
              />
              <figcaption className="mt-3 flex items-center justify-between border-t border-[#E2E8F2] pt-2.5 text-xs text-[#556282]">
                <span>Official Event Visual · What You&rsquo;ll Gain</span>
                <a
                  href="#gallery"
                  className="font-semibold text-[#0052E5] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052E5]"
                >
                  View Gallery
                </a>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
