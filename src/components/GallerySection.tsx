import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { EVENT_GALLERY } from '@/src/data/eventContent';

export function GallerySection() {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const activeItem = selectedIndex !== null ? EVENT_GALLERY[selectedIndex] : null;

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedIndex(null);
      } else if (e.key === 'ArrowRight') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev + 1) % EVENT_GALLERY.length
        );
      } else if (e.key === 'ArrowLeft') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev - 1 + EVENT_GALLERY.length) % EVENT_GALLERY.length
        );
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedIndex]);

  const showPrev = () => {
    setSelectedIndex((prev) =>
      prev === null ? null : (prev - 1 + EVENT_GALLERY.length) % EVENT_GALLERY.length
    );
  };

  const showNext = () => {
    setSelectedIndex((prev) => (prev === null ? null : (prev + 1) % EVENT_GALLERY.length));
  };

  return (
    <section id="gallery" className="border-b border-[#E2E8F2] bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#E6007E]">Event Gallery</p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-[#0A1448] sm:text-4xl">
              Approved HEARTCODE 2026 Designs
            </h2>
          </div>
          <p className="max-w-sm text-sm text-[#556282]">
            Select any official flyer to inspect it full-screen.
          </p>
        </div>

        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {EVENT_GALLERY.map((item, index) => (
            <figure key={item.id} className="group flex flex-col">
              <button
                type="button"
                onClick={() => setSelectedIndex(index)}
                aria-label={`View full size: ${item.title}`}
                className="relative overflow-hidden border border-[#E2E8F2] bg-[#F7F9FC] p-2.5 text-left transition-colors duration-150 hover:border-[#0052E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052E5]"
              >
                <div className="overflow-hidden bg-white">
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="aspect-[4/5] w-full object-contain transition-transform duration-300 group-hover:scale-[1.015]"
                  />
                </div>
                <span className="absolute bottom-5 right-5 inline-flex h-9 w-9 items-center justify-center bg-[#0A1448]/90 text-white opacity-90 transition-opacity group-hover:bg-[#0052E5] group-hover:opacity-100">
                  <Expand className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>

              <figcaption className="mt-4 border-t border-[#E2E8F2] pt-3">
                <h3 className="font-display text-base font-bold text-[#0A1448]">{item.title}</h3>
                <p className="mt-0.5 text-xs text-[#556282]">
                  {item.subtitle} · {item.dimensionsLabel}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>

      {/* Accessible Full-Screen Lightbox */}
      {activeItem && selectedIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060D2E]/95 p-4 sm:p-8"
          onClick={() => setSelectedIndex(null)}
        >
          <div
            className="relative flex max-h-full w-full max-w-4xl flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex w-full items-center justify-between text-white">
              <div>
                <p className="font-display text-sm font-bold sm:text-base">{activeItem.title}</p>
                <p className="text-xs text-white/75">
                  {selectedIndex + 1} / {EVENT_GALLERY.length} · {activeItem.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                aria-label="Close flyer preview"
                className="inline-flex h-11 w-11 items-center justify-center border border-white/25 text-white transition-colors hover:border-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative flex w-full items-center justify-center">
              <button
                type="button"
                onClick={showPrev}
                aria-label="Previous flyer"
                className="absolute left-0 z-10 inline-flex h-11 w-11 items-center justify-center bg-[#0A1448]/85 text-white transition-colors hover:bg-[#0052E5] sm:left-3"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <img
                src={activeItem.src}
                alt={activeItem.alt}
                referrerPolicy="no-referrer"
                className="max-h-[78vh] w-auto max-w-full bg-white object-contain"
              />

              <button
                type="button"
                onClick={showNext}
                aria-label="Next flyer"
                className="absolute right-0 z-10 inline-flex h-11 w-11 items-center justify-center bg-[#0A1448]/85 text-white transition-colors hover:bg-[#0052E5] sm:right-3"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
