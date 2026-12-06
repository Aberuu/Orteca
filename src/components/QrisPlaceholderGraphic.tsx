interface QrisPlaceholderGraphicProps {
  qrisImageUrl?: string;
  merchantName: string;
}

export function QrisPlaceholderGraphic({
  qrisImageUrl,
  merchantName,
}: QrisPlaceholderGraphicProps) {
  const hasRealQris = Boolean(qrisImageUrl?.trim());

  return (
    <div className="bg-[#FFFFFF] text-[#090909] border border-[#E5E5E5] p-3.5 flex flex-col items-center gap-2.5 w-full max-w-[260px] mx-auto">
      <div className="w-full flex items-center justify-between border-b border-[#E5E5E5] pb-1.5 font-mono text-[10px] tracking-[0.5px] uppercase text-[#090909]">
        <span className="font-bold">QRIS</span>
        <span className="truncate max-w-[160px]">
          {merchantName || 'ORTECA COMPANY'}
        </span>
      </div>

      {hasRealQris ? (
        <div className="w-full aspect-square bg-[#FFFFFF] flex items-center justify-center overflow-hidden">
          <img
            src={qrisImageUrl}
            alt={`QRIS pembayaran ${merchantName}`}
            className="w-full h-full object-contain"
          />
        </div>
      ) : (
        <div
          role="img"
          aria-label="QRIS Merchant Placeholder"
          className="w-full aspect-square bg-[#FFFFFF] border border-dashed border-[#A3A3A3] p-3 flex flex-col items-center justify-center relative"
        >
          <svg
            viewBox="0 0 120 120"
            className="w-36 h-36 text-[#090909]"
            aria-hidden="true"
          >
            {/* Three QR corner finder squares */}
            <rect x="6" y="6" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="6" />
            <rect x="15" y="15" width="14" height="14" fill="currentColor" />
            <rect x="82" y="6" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="6" />
            <rect x="91" y="15" width="14" height="14" fill="currentColor" />
            <rect x="6" y="82" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="6" />
            <rect x="15" y="91" width="14" height="14" fill="currentColor" />

            {/* Crisp geometric center data modules */}
            <rect x="48" y="10" width="8" height="8" fill="currentColor" />
            <rect x="64" y="10" width="8" height="8" fill="currentColor" />
            <rect x="56" y="24" width="8" height="8" fill="currentColor" />
            <rect x="10" y="48" width="8" height="8" fill="currentColor" />
            <rect x="26" y="56" width="8" height="8" fill="currentColor" />
            <rect x="46" y="46" width="28" height="28" fill="none" stroke="#234B8A" strokeWidth="4" />
            <rect x="54" y="54" width="12" height="12" fill="#234B8A" />
            <rect x="84" y="50" width="8" height="8" fill="currentColor" />
            <rect x="100" y="58" width="10" height="10" fill="currentColor" />
            <rect x="50" y="84" width="10" height="10" fill="currentColor" />
            <rect x="68" y="92" width="10" height="10" fill="currentColor" />
            <rect x="88" y="86" width="20" height="20" fill="currentColor" />
          </svg>
          <span className="mt-2 px-2 py-0.5 bg-[#090909] text-[#F5F5F5] font-mono text-[9px] uppercase tracking-[0.5px] text-center">
            QRIS PLACEHOLDER
          </span>
        </div>
      )}

      <p className="font-mono text-[9px] leading-[13px] tracking-[0.3px] text-center text-[#525252] uppercase">
        {hasRealQris
          ? 'Scan via GoPay / OVO / DANA / BCA / Mandiri / Bank Lain'
          : 'Upload gambar QRIS resmi di Panel Admin -> Tab 03'}
      </p>
    </div>
  );
}
