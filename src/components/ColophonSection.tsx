import {
  DEFAULT_GALLERY_BLOG_URL,
  DEFAULT_INSTAGRAM_URL,
  buildWhatsappUrl,
  formatWhatsappDisplay,
} from '../data/portfolio';

interface ColophonSectionProps {
  whatsappNumber?: string;
  onOpenBag: () => void;
  onOpenOrderLookup: () => void;
  onOpenAdmin: () => void;
}

const ARCHIVE_RELEASES = [
  { label: 'Art. 01 - Stargazer', period: 'OCT 2024' },
  { label: 'Art. 02 - Grey Matter', period: 'MAR 2025' },
  { label: 'Art. 03 - Childhood Becomes Survival', period: 'JUN 2026' },
  { label: 'Art. 04 - Unwritten by Others', period: 'DEC 2026' },
];

export function ColophonSection({
  whatsappNumber,
  onOpenBag,
  onOpenOrderLookup,
  onOpenAdmin,
}: ColophonSectionProps) {
  const waHref = buildWhatsappUrl(
    whatsappNumber,
    'Halo Admin Orteca Company, saya ingin bertanya mengenai artikel dan Pre-Order.'
  );
  const waLabel = formatWhatsappDisplay(whatsappNumber);

  return (
    <footer
      id="about"
      className="bg-[#090909] text-[#F5F5F5] border-t border-[#242424] px-4 sm:px-8 py-12 sm:py-16 max-w-screen-xl mx-auto"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
        <div className="md:col-span-1 lg:col-span-5 flex flex-col gap-4">
          <span className="font-mono text-[11px] leading-[14px] tracking-[0.4px] uppercase text-[#A3A3A3]">
            BRAND PROFILE · EST. 2024
          </span>
          <h2 className="headline-lg-type text-[#F5F5F5]">
            STORIES BEHIND EVERY FABRIC AND PATTERN
          </h2>
          <p className="text-[13px] leading-[20px] tracking-[0.2px] text-[#A3A3A3] max-w-md">
            Orteca Company lahir pada tahun 2024 dengan semangat &ldquo;Creativity has no limit&rdquo;.
            Berbasis sistem Pre-Order, setiap artikel membawa ide, emosi, dan keresahan di balik
            kain serta pola yang dibuat dengan intensi dan dipilih untuk kenyamanan.
          </p>
        </div>

        <div className="md:col-span-1 lg:col-span-4 flex flex-col gap-4">
          <span className="font-mono text-[11px] leading-[14px] tracking-[0.4px] uppercase text-[#A3A3A3]">
            RELEASE ARCHIVE (2024 - 2026)
          </span>
          <ul className="flex flex-col gap-3 text-[13px] leading-[18px]">
            {ARCHIVE_RELEASES.map((release) => (
              <li
                key={release.label}
                className="flex items-baseline justify-between gap-4 border-b border-[#242424] pb-2"
              >
                <span className="text-[#F5F5F5]">{release.label}</span>
                <span className="font-mono text-[11px] tabular-nums text-[#A3A3A3] shrink-0">
                  {release.period}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-2 lg:col-span-3 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-3">
            <span className="font-mono text-[11px] leading-[14px] tracking-[0.4px] uppercase text-[#A3A3A3]">
              PRE-ORDER &amp; CHANNELS
            </span>
            <p className="text-[13px] leading-[18px] text-[#A3A3A3]">
              Cotton Combed 24&apos;s &amp; Enzyme Wash 24s dengan sablon plastisol.
              Konfirmasi order langsung melalui WhatsApp Admin ({waLabel}).
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#edition"
                className="min-h-[44px] inline-flex items-center justify-center text-[12px] leading-[16px] tracking-[0.8px] uppercase text-[#F5F5F5] border border-[#3A3A3A] px-4 py-2 hover:border-[#F5F5F5] transition-colors duration-150 whitespace-nowrap"
              >
                VIEW ARTICLES
              </a>
              <button
                type="button"
                onClick={onOpenBag}
                className="min-h-[44px] inline-flex items-center justify-center text-[12px] leading-[16px] tracking-[0.8px] uppercase text-[#090909] bg-[#F5F5F5] px-4 py-2 hover:bg-[#A3A3A3] transition-colors duration-150 whitespace-nowrap cursor-pointer"
              >
                OPEN BAG
              </button>
              <button
                type="button"
                onClick={onOpenOrderLookup}
                className="min-h-[44px] inline-flex items-center justify-center text-[12px] leading-[16px] tracking-[0.8px] uppercase text-[#F5F5F5] border border-[#3A3A3A] px-4 py-2 hover:border-[#F5F5F5] transition-colors duration-150 whitespace-nowrap cursor-pointer"
              >
                CEK PESANAN
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 font-mono text-[11px] uppercase tracking-[0.4px] text-[#B8B8B8]">
              <a
                href={DEFAULT_INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center hover:text-[#5C85C7] transition-colors duration-150"
              >
                IG @ORTECA.COMPANY
              </a>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center hover:text-[#5C85C7] transition-colors duration-150"
              >
                WHATSAPP ADMIN
              </a>
              <a
                href={DEFAULT_GALLERY_BLOG_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center hover:text-[#5C85C7] transition-colors duration-150"
              >
                JOURNAL BLOG
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-10 sm:mt-14 pt-6 border-t border-[#242424] text-[10px] leading-[14px] tracking-[0.6px] uppercase text-[#A3A3A3]">
        <span className="font-mono tabular-nums">
          ©2026 ORTECA COMPANY · ALL RIGHTS RESERVED
        </span>
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <a
            href="#top"
            className="min-h-[44px] inline-flex items-center hover:text-[#F5F5F5] transition-colors duration-150"
          >
            BACK TO TOP ↑
          </a>
          <a
            href="#admin"
            onClick={(e) => {
              e.preventDefault();
              onOpenAdmin();
            }}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center hover:text-[#F5F5F5] transition-colors duration-150"
          >
            ADMIN
          </a>
          <span>EST. 2024</span>
        </div>
      </div>
    </footer>
  );
}
