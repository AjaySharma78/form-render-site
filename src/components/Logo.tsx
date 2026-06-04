import { type SVGProps } from "react";

export function LogoIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <defs>
        <linearGradient id="logo-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#c084fc" />
          <stop offset="50%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#818cf8" />
        </linearGradient>
        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.5" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Decorative glow effect for premium feel */}
      <path
        d="M19 6C15 6 13.5 8.5 13.5 12V13.5C13.5 13.5 17 12 19.5 12C22.5 12 23.5 13.5 23.5 15.5C23.5 17.5 21.5 19 18.5 19H13.5V21.5C13.5 24 15 26 19 26"
        stroke="url(#logo-grad)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.15"
        filter="url(#glow)"
      />
      <path
        d="M18.5 19L22.5 24.5"
        stroke="url(#logo-grad)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.15"
        filter="url(#glow)"
      />

      {/* Main backbone of organic brace + loop */}
      <path
        d="M19 6C15 6 13.5 8.5 13.5 12V13.5C13.5 13.5 17 12 19.5 12C22.5 12 23.5 13.5 23.5 15.5C23.5 17.5 21.5 19 18.5 19H13.5V21.5C13.5 24 15 26 19 26"
        stroke="url(#logo-grad)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Organic R-leg branch */}
      <path
        d="M18.5 19L22.5 24.5"
        stroke="url(#logo-grad)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({
  className = "",
  showText = true,
  textClassName = "",
}: {
  className?: string;
  showText?: boolean;
  textClassName?: string;
}) {
  return (
    <div className={`flex items-center gap-2 select-none ${className}`}>
      <LogoIcon className="size-10 transition-transform duration-300 hover:scale-110" />
      {showText && (
        <span className={`font-sans font-bold text-2xl tracking-tight bg-linear-to-r from-foreground via-foreground/90 to-foreground/80 bg-clip-text text-transparent ${textClassName}`}>
          form - render
        </span>
      )}
    </div>
  );
}
