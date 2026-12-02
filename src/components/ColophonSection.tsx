interface ColophonSectionProps {
  onOpenBag: () => void;
  onOpenAdmin: () => void;
}

export function ColophonSection({
  onOpenBag,
  onOpenAdmin,
}: ColophonSectionProps) {
  return (
    <footer
      id="about"
      className="bg-[#090909] text-[#F5F5F5] border-t border-[#242424] px-4 sm:px-8 py-16 max-w-screen-xl mx-auto"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 flex flex-col gap-4">
          <span className="font-mono text-[11px] leading-[14px] tracking-[0.4px] uppercase text-[#A3A3A3]">
            BIOGRAPHY · LONDON
          </span>
          <h2 className="headline-lg-type text-[#F5F5F5]">
            OBSERVING THE QUIET CHOREOGRAPHY OF LONDON STREETS
          </h2>
          <p className="text-[13px] leading-[20px] tracking-[0.2px] text-[#A3A3A3] max-w-md">
            Francesco Gioia is an Italian-born documentary and street photographer
            working in London. Shooting exclusively on 35mm rangefinder film, his
            monographs study fleeting light, architectural geometry, and human
            presence across East and Central London.
          </p>
        </div>

        <div className="md:col-span-4 flex flex-col gap-4">
          <span className="font-mono text-[11px] leading-[14px] tracking-[0.4px] uppercase text-[#A3A3A3]">
            SELECTED EXHIBITIONS
          </span>
          <ul className="flex flex-col gap-3 text-[13px] leading-[18px]">
            <li className="flex items-baseline justify-between gap-4 border-b border-[#242424] pb-2">
              <span className="text-[#F5F5F5]">Weather Theatres, Barbican</span>
              <span className="font-mono text-[11px] tabular-nums text-[#A3A3A3]">
                2021
              </span>
            </li>
            <li className="flex items-baseline justify-between gap-4 border-b border-[#242424] pb-2">
              <span className="text-[#F5F5F5]">Night Light, Soho Monograph</span>
              <span className="font-mono text-[11px] tabular-nums text-[#A3A3A3]">
                2020
              </span>
            </li>
            <li className="flex items-baseline justify-between gap-4 border-b border-[#242424] pb-2">
              <span className="text-[#F5F5F5]">London Faces, Redchurch Gallery</span>
              <span className="font-mono text-[11px] tabular-nums text-[#A3A3A3]">
                2019
              </span>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-3">
            <span className="font-mono text-[11px] leading-[14px] tracking-[0.4px] uppercase text-[#A3A3A3]">
              ARCHIVAL PRINTS
            </span>
            <p className="text-[13px] leading-[18px] text-[#A3A3A3]">
              All editions are printed on Hahnemühle Photo Rag 308gsm in London,
              signed and numbered verso in pencil.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="#edition"
                className="text-[12px] leading-[16px] tracking-[0.8px] uppercase text-[#F5F5F5] border border-[#3A3A3A] px-4 py-2 hover:border-[#F5F5F5] transition-colors duration-150 whitespace-nowrap"
              >
                VIEW EDITIONS
              </a>
              <button
                type="button"
                onClick={onOpenBag}
                className="text-[12px] leading-[16px] tracking-[0.8px] uppercase text-[#090909] bg-[#F5F5F5] px-4 py-2 hover:bg-[#A3A3A3] transition-colors duration-150 whitespace-nowrap cursor-pointer"
              >
                OPEN BAG
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-14 pt-6 border-t border-[#242424] text-[10px] leading-[14px] tracking-[0.6px] uppercase text-[#A3A3A3]">
        <span className="font-mono tabular-nums">
          ©2021 FRANCESCO GIOIA · ALL RIGHTS RESERVED
        </span>
        <div className="flex items-center gap-6">
          <a
            href="#top"
            className="hover:text-[#F5F5F5] transition-colors duration-150"
          >
            BACK TO TOP ↑
          </a>
          <a
            href="#admin"
            onClick={(e) => {
              e.preventDefault();
              onOpenAdmin();
            }}
            className="hover:text-[#F5F5F5] transition-colors duration-150"
          >
            ADMIN
          </a>
          <span>OCTOBER, 2021</span>
        </div>
      </div>
    </footer>
  );
}
