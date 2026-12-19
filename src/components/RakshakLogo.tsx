interface RakshakLogoProps {
  size?: number;
  className?: string;
  showText?: boolean;
  subtitle?: string;
  invert?: boolean;
}

export function RakshakLogo({
  size = 32,
  className = '',
  showText = true,
  subtitle,
  invert = false,
}: RakshakLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="sahayakBadge" x1="2" y1="2" x2="38" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#002E6E" />
            <stop offset="100%" stopColor="#0072CE" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="36" rx="11" fill="url(#sahayakBadge)" />
        <path
          d="M20 7.5L9.5 11.8V19.6C9.5 26 13.9 31.1 20 32.8C26.1 31.1 30.5 26 30.5 19.6V11.8L20 7.5Z"
          fill="#FFFFFF"
          fillOpacity="0.14"
          stroke="#00B9F5"
          strokeWidth="1.6"
        />
        <path
          d="M15.5 14.5H24.5M15.5 18H24.5M15.5 18C18.5 18 20.6 19.3 20.6 21.4C20.6 23.4 18.6 24.4 15.8 24.4L21.8 29.2"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showText && (
        <div className="leading-none text-left">
          <div
            className={`font-display font-extrabold tracking-tight text-[15px] sm:text-base whitespace-nowrap ${
              invert ? 'text-white' : 'text-[#002E6E] dark:text-white'
            }`}
          >
            <span>pay</span>
            <span className={invert ? 'text-[#5ED4FF]' : 'text-[#00B9F5]'}>tm</span>
            <span className={`ml-1 font-bold text-[12px] sm:text-[13px] ${invert ? 'text-sky-100/90' : 'text-slate-600 dark:text-slate-300'}`}>
              Sahayak
            </span>
          </div>
          {subtitle && (
            <div
              className={`text-[10px] font-medium tracking-wide mt-0.5 whitespace-nowrap ${
                invert ? 'text-sky-200/80' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
