interface DigitivaLogoProps {
  variant?: 'light' | 'dark';
  showSignature?: boolean;
  compact?: boolean;
  logoUrl?: string | null;
}

export function DigitivaLogo({
  variant = 'light',
  showSignature = false,
  compact = false,
  logoUrl = null,
}: DigitivaLogoProps) {
  const wordColor = variant === 'dark' ? '#FFFFFF' : '#17251B';
  const markPrimary = '#26733F';
  const markAccent = '#F9CF00';

  if (logoUrl && !compact) {
    const imgEl = (
      <img
        src={logoUrl}
        alt="DIGITIVA — BUILD YOUR FUTURE."
        className="h-10 sm:h-11 w-auto max-w-[210px] object-contain select-none"
      />
    );

    if (variant === 'dark') {
      // Wireframe Section 3: Prefer a white or very light background behind the full-colour logo + clear space
      return (
        <span className="inline-flex items-center bg-white px-3.5 py-2 rounded-lg select-none shrink-0">
          {imgEl}
        </span>
      );
    }

    return (
      <span className="inline-flex items-center select-none shrink-0">
        {imgEl}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-3 select-none whitespace-nowrap shrink-0">
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="2" y="2" width="32" height="32" rx="7" fill={markPrimary} />
        <path
          d="M11 10.5H17.5C22.4706 10.5 26.5 14.0817 26.5 18.5C26.5 22.9183 22.4706 26.5 17.5 26.5H11V10.5Z"
          stroke="#FFFFFF"
          strokeWidth="2.75"
          strokeLinejoin="round"
        />
        <rect x="14.5" y="15.5" width="6" height="6" rx="1.5" fill={markAccent} />
      </svg>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className="font-['Space_Grotesk'] text-[20px] font-bold tracking-tight"
            style={{ color: wordColor }}
          >
            DIGITIVA
          </span>
          {showSignature && (
            <span
              className="mt-1 text-[10px] font-medium tracking-[0.14em]"
              style={{ color: variant === 'dark' ? '#F9CF00' : '#26733F' }}
            >
              BUILD YOUR FUTURE.
            </span>
          )}
        </span>
      )}
    </span>
  );
}
