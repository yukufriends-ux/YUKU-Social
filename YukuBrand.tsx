import React, { createContext, useContext } from 'react';

const YUKU_MASTER_LOGO = '/assets/aistudio/yuku-logo-master-padded_85d696a1.png';

export interface BrandAppearance {
  customLogo?: string;
  brandName?: string;
  headerStyle?: 'logo-only' | 'logo-with-name';
}

const BrandAppearanceContext = createContext<BrandAppearance>({});

export function BrandAppearanceProvider({
  value,
  children
}: {
  value: BrandAppearance;
  children: React.ReactNode;
}) {
  return (
    <BrandAppearanceContext.Provider value={value}>
      {children}
    </BrandAppearanceContext.Provider>
  );
}

export function useBrandAppearance() {
  return useContext(BrandAppearanceContext);
}

interface YukuBrandProps {
  className?: string;
  inverted?: boolean;
  showTagline?: boolean;
  showIcon?: boolean;
}

export function YukuIcon({ className = 'w-7 h-7' }: { className?: string }) {
  const { customLogo, brandName } = useBrandAppearance();
  const label = brandName?.trim() || 'YUKU';

  if (customLogo) {
    return (
      <span className={`relative inline-flex items-center justify-center overflow-hidden shrink-0 rounded-[24%] bg-white/95 dark:bg-[#14141F] ${className}`}>
        <img
          src={customLogo}
          alt={`Ikon ${label}`}
          draggable={false}
          className="w-full h-full object-contain select-none pointer-events-none"
        />
      </span>
    );
  }

  return (
    <span className={`relative inline-block overflow-hidden shrink-0 rounded-[24%] ${className}`}>
      <img
        src={YUKU_MASTER_LOGO}
        alt={`Ikon ${label}`}
        draggable={false}
        className="absolute max-w-none w-[388.89%] h-[133.33%] -left-[261.11%] -top-[16.67%] select-none pointer-events-none"
      />
    </span>
  );
}

export function YukuWordmark({
  className = 'h-[22px]',
  showTagline = false
}: {
  className?: string;
  showTagline?: boolean;
}) {
  const { customLogo, brandName } = useBrandAppearance();
  const trimmedName = brandName?.trim();
  const hasCustomName = Boolean(trimmedName && trimmedName !== 'YUKU');

  if (customLogo || hasCustomName) {
    const label = trimmedName || 'YUKU';
    return (
      <span className={`inline-flex flex-col justify-center leading-none ${className}`}>
        <span className="font-display font-extrabold tracking-tight text-[#661DC9] dark:text-white text-[18px]">
          {label}
        </span>
        {showTagline && (
          <span className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 tracking-wide mt-0.5">
            Real Friends. Real Moments.
          </span>
        )}
      </span>
    );
  }

  return (
    <span
      className={`relative inline-block overflow-hidden shrink-0 ${
        showTagline ? 'aspect-[792/306]' : 'aspect-[792/246]'
      } ${className}`}
    >
      <img
        src={YUKU_MASTER_LOGO}
        alt={showTagline ? 'YUKU - Real Friends. Real Moments.' : 'YUKU'}
        draggable={false}
        className={
          showTagline
            ? 'absolute max-w-none w-[176.77%] h-[156.86%] -left-[10.61%] -top-[29.41%] select-none pointer-events-none'
            : 'absolute max-w-none w-[176.77%] h-[195.12%] -left-[10.61%] -top-[36.59%] select-none pointer-events-none'
        }
      />
    </span>
  );
}

export function YukuBrand({
  className = '',
  inverted = false,
  showTagline = false,
  showIcon = true
}: YukuBrandProps) {
  const { customLogo, brandName, headerStyle } = useBrandAppearance();
  const trimmedName = brandName?.trim();
  const label = trimmedName || 'YUKU';
  const usesTextWordmark = Boolean(customLogo || (trimmedName && trimmedName !== 'YUKU'));

  if (customLogo && showIcon && !showTagline && headerStyle === 'logo-only') {
    return (
      <span
        className={`inline-flex items-center select-none whitespace-nowrap shrink-0 transition-all ${
          inverted ? 'bg-white px-2.5 py-1 rounded-[12px] shadow-[0_3px_12px_rgba(15,23,42,0.14)]' : ''
        } ${className}`}
      >
        <img
          src={customLogo}
          alt={label}
          draggable={false}
          className={`${inverted ? 'h-6' : 'h-7'} max-w-[132px] w-auto object-contain select-none pointer-events-none`}
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 select-none whitespace-nowrap shrink-0 transition-all ${
        inverted
          ? 'bg-white px-2 py-1 rounded-[12px] shadow-[0_3px_12px_rgba(15,23,42,0.14)]'
          : customLogo
            ? ''
            : 'dark:bg-white/95 dark:px-2 dark:py-1 dark:rounded-[11px]'
      } ${className}`}
    >
      {showIcon && <YukuIcon className={inverted ? 'w-[19px] h-[19px]' : 'w-[25px] h-[25px]'} />}
      <YukuWordmark
        showTagline={showTagline}
        className={
          showTagline
            ? usesTextWordmark
              ? 'min-h-[36px] items-center text-center'
              : 'h-[44px]'
            : inverted
              ? 'h-[17px]'
              : 'h-[20px]'
        }
      />
    </span>
  );
}
