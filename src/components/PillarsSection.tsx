import { PILLARS } from '@/src/data/eventContent';

export function PillarsSection() {
  return (
    <section id="pillars" className="border-b border-[#E2E8F2] bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold tracking-wide text-[#E6007E]">
              The H-E-A-R-T-C-O-D-E Framework
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-[#0A1448] sm:text-4xl">
              Nine pillars guiding every conversation.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#556282] lg:col-span-5 lg:justify-self-end">
            Each letter in HEARTCODE represents a core area of knowledge and capability essential
            for navigating today&rsquo;s intellectual, digital, and economic landscape.
          </p>
        </div>

        <ol className="mt-12 grid border-t border-[#E2E8F2] md:grid-cols-2 lg:grid-cols-3">
          {PILLARS.map((pillar) => {
            const isPink = pillar.accent === 'pink';
            return (
              <li
                key={pillar.number}
                className="group flex flex-col border-b border-[#E2E8F2] py-8 pr-6 transition-colors duration-150 md:odd:pr-8 md:even:pl-8 lg:px-7 lg:first:pl-0 lg:[&:nth-child(3n+1)]:pl-0 lg:[&:nth-child(3n)]:pr-0 lg:[&:not(:nth-child(3n))]:border-r"
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center font-display text-sm font-extrabold text-white ${
                      isPink ? 'bg-[#E6007E]' : 'bg-[#0052E5]'
                    }`}
                    aria-hidden="true"
                  >
                    {pillar.letter}
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-[#556282]">
                    Pillar {pillar.number}
                  </span>
                </div>

                <h3 className="mt-5 font-display text-lg font-bold leading-snug text-[#0A1448] transition-colors duration-150 group-hover:text-[#0052E5]">
                  {pillar.title}
                </h3>

                <p className="mt-2.5 text-sm leading-[1.7] text-[#334166]">{pillar.description}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
