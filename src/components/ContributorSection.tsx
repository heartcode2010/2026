import { ArrowUpRight } from 'lucide-react';
import { EVENT_INFO } from '@/src/data/eventContent';

export function ContributorSection() {
  return (
    <section id="contribute" className="border-b border-[#E2E8F2] bg-[#0A1448] py-16 text-white sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold tracking-wide text-[#F472B6]">
              Become a Guest Contributor
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
              Share your insight on the HEARTCODE 2026 stage.
            </h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#CBD5E8]">
              We are welcoming thoughtful practitioners, researchers, educators, technologists, and
              communicators interested in contributing to one of the nine pillars during our
              two-day live online experience.
            </p>

            <dl className="mt-8 grid gap-5 border-y border-white/15 py-6 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-[#A5B4D4]">Format</dt>
                <dd className="mt-1 font-semibold text-white">Live Online Talk or Panel</dd>
              </div>
              <div>
                <dt className="text-xs text-[#A5B4D4]">Selection</dt>
                <dd className="mt-1 font-semibold text-white">Reviewed by Organizing Host</dd>
              </div>
              <div>
                <dt className="text-xs text-[#A5B4D4]">Application</dt>
                <dd className="mt-1 font-semibold text-white">Short External Form</dd>
              </div>
            </dl>

            <div className="mt-8">
              <a
                href={EVENT_INFO.speakerApplicationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[50px] items-center justify-center gap-2 whitespace-nowrap bg-[#E6007E] px-7 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#C4006B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Apply to Speak or Contribute
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="mx-auto max-w-sm border border-white/15 bg-white p-2.5 lg:ml-auto lg:mr-0">
              <img
                src="/assets/aistudio/file_00000000957881f4ac4a301cf6c68dae_c4884dac.png"
                alt="Approved HEARTCODE 2026 Call for Speakers flyer"
                loading="lazy"
                referrerPolicy="no-referrer"
                className="aspect-[4/5] w-full object-contain bg-white"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
