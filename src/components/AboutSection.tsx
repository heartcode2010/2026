export function AboutSection() {
  const highlights = [
    { label: 'Duration', value: '2 Days', detail: '29–30 December 2026' },
    { label: 'Structure', value: '9 Pillars', detail: 'H-E-A-R-T-C-O-D-E framework' },
    { label: 'Daily Window', value: '3 Hours', detail: '8:00 PM – 11:00 PM WAT' },
    { label: 'Access', value: 'Online & Free', detail: 'Live video meeting' },
  ];

  return (
    <section id="about" className="border-b border-[#E2E8F2] bg-[#F7F9FC] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold tracking-wide text-[#0052E5]">
              About the Experience
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-[#0A1448] sm:text-4xl">
              An intentional space for intellectual growth and practical advancement.
            </h2>
          </div>

          <div className="space-y-5 text-base leading-[1.75] text-[#334166] lg:col-span-7">
            <p>
              <strong className="font-semibold text-[#0A1448]">HEARTCODE 2026</strong> is a two-day
              online knowledge experience created to encourage deep thinking, personal advancement,
              and practical capability across the ideas shaping our future.
            </p>
            <p>
              Rather than abstract motivation, every evening is structured around nine foundational
              pillars—bridging human development and critical reasoning with artificial
              intelligence, technology, communication, opportunity discovery, and financial
              literacy.
            </p>
            <p>
              Whether you are a student, emerging professional, builder, educator, or curious
              lifelong learner, HEARTCODE 2026 brings honest conversations, real-world frameworks,
              and meaningful collaboration directly to you—wherever you join from.
            </p>
          </div>
        </div>

        {/* Full-Width Key Facts Strip */}
        <dl className="mt-14 grid grid-cols-2 gap-x-6 gap-y-8 border-t border-[#E2E8F2] pt-8 sm:grid-cols-4">
          {highlights.map((item) => (
            <div key={item.label}>
              <dt className="text-xs font-medium text-[#556282]">{item.label}</dt>
              <dd className="mt-1.5 font-display text-2xl font-bold tracking-tight tabular-nums text-[#0A1448]">
                {item.value}
              </dd>
              <dd className="mt-1 text-xs text-[#556282]">{item.detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
