import { EVENT_INFO } from '@/src/data/eventContent';

interface FooterProps {
  onOpenOrganizer: () => void;
  onOpenPortal: () => void;
}

export function Footer({ onOpenOrganizer, onOpenPortal }: FooterProps) {
  return (
    <footer className="bg-white">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 border-b border-[#E2E8F2] pb-12 md:grid-cols-12">
          {/* Identity */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5">
              <img
                src={EVENT_INFO.emblemSrc}
                alt=""
                width={32}
                height={26}
                referrerPolicy="no-referrer"
                className="h-6 w-auto object-contain mix-blend-multiply"
              />
              <span className="font-display text-lg font-extrabold tracking-tight text-[#0A1448]">
                HEARTCODE <span className="text-[#0052E5]">2026</span>
              </span>
            </div>
            <p className="mt-3 max-w-sm text-sm font-medium text-[#0A1448]">{EVENT_INFO.theme}</p>
            <p className="mt-1.5 max-w-sm text-sm text-[#556282]">{EVENT_INFO.tagline}</p>
            <p className="mt-4 text-xs tabular-nums text-[#556282]">
              {EVENT_INFO.dateLabel} · {EVENT_INFO.timeLabel} · Zoom (Online)
            </p>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3">
            <h3 className="font-display text-xs font-bold tracking-wide text-[#0A1448]">
              Programme
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#334166]">
              <li>
                <a href="#about" className="hover:text-[#0052E5] hover:underline">
                  About the Experience
                </a>
              </li>
              <li>
                <a href="#pillars" className="hover:text-[#0052E5] hover:underline">
                  The Nine Pillars
                </a>
              </li>
              <li>
                <a href="#schedule" className="hover:text-[#0052E5] hover:underline">
                  Event Schedule
                </a>
              </li>
              <li>
                <a href="#host" className="hover:text-[#0052E5] hover:underline">
                  Meet the Host
                </a>
              </li>
              <li>
                <a href="#gallery" className="hover:text-[#0052E5] hover:underline">
                  Event Gallery
                </a>
              </li>
            </ul>
          </div>

          {/* Contact & Editable Social Links */}
          <div className="md:col-span-4">
            <h3 className="font-display text-xs font-bold tracking-wide text-[#0A1448]">
              Connect &amp; Access
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#334166]">
              <li>
                <a href="#register" className="font-medium text-[#0052E5] hover:underline">
                  Register for HEARTCODE 2026
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenPortal}
                  className="font-medium text-[#0A1448] hover:text-[#0052E5] hover:underline"
                >
                  Registered Participant Event Portal
                </button>
              </li>
              <li>
                <a
                  href={EVENT_INFO.speakerApplicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#E6007E] hover:underline"
                >
                  Apply to Speak or Contribute
                </a>
              </li>
            </ul>

            <div className="mt-5 border-t border-[#E2E8F2] pt-4">
              <p className="text-xs text-[#556282]">
                Contact email:{' '}
                {EVENT_INFO.contact.isPlaceholderEmail ? (
                  <span className="italic">{EVENT_INFO.contact.emailDisplay}</span>
                ) : (
                  <a
                    href={`mailto:${EVENT_INFO.contact.email}`}
                    className="font-medium text-[#0A1448] hover:text-[#0052E5] hover:underline"
                  >
                    {EVENT_INFO.contact.email}
                  </a>
                )}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#556282]">
                {EVENT_INFO.contact.socials.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    title={social.note}
                    className="hover:text-[#0A1448] hover:underline"
                  >
                    {social.label}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-3 pt-6 text-xs text-[#556282] sm:flex-row sm:items-center">
          <p>
            &copy; 2026 HEARTCODE 2026 · Hosted by {EVENT_INFO.host}.
          </p>
          <button
            type="button"
            onClick={onOpenOrganizer}
            className="text-xs font-medium text-[#556282] underline-offset-4 transition-colors hover:text-[#0A1448] hover:underline"
          >
            Organizer Access
          </button>
        </div>
      </div>
    </footer>
  );
}
