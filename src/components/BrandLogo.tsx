import React from 'react';
import { useApp } from '../context/AppContext';

export type BrandLogoVariant = 'wordmark' | 'full' | 'dark' | 'light' | 'icon' | 'mono';

interface BrandLogoProps {
  variant?: BrandLogoVariant;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'wordmark',
  size = 'md',
  className = '',
}) => {
  const { theme } = useApp();
  const isDark = theme === 'dark';

  const iconSizeMap = {
    sm: 28,
    md: 32,
    lg: 40,
    xl: 48,
  };

  const fullHeightMap = {
    sm: 32,
    md: 40,
    lg: 48,
    xl: 56,
  };

  if (variant === 'icon') {
    const dim = iconSizeMap[size];
    return (
      <img
        src="/brand/icons/mrs_icon_v1.svg"
        alt="M R S"
        width={dim}
        height={dim}
        style={{ width: dim, height: dim }}
        className={`shrink-0 object-contain select-none ${className}`}
      />
    );
  }

  // Clean wordmark ("MRS" + small "Ops" tag) anchored with the official /public/brand/ icon
  if (variant === 'wordmark') {
    const dim = iconSizeMap[size];
    return (
      <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
        <img
          src="/brand/icons/mrs_icon_v1.svg"
          alt="M R S"
          width={dim}
          height={dim}
          style={{ width: dim, height: dim }}
          className="shrink-0 object-contain"
        />
        <span className="inline-flex items-center gap-1.5">
          <span className="font-heading font-bold tracking-tight text-lg text-[#0F172A] dark:text-[#E8EEF7]">
            MRS
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-[#EEF2F6] text-[#0E7C86] border border-[#E2E8F0] dark:bg-[#172033] dark:text-[#2CC4CF] dark:border-[#1F2A3D]">
            Ops
          </span>
        </span>
      </span>
    );
  }

  let src = isDark ? '/brand/logo/mrs_logo_dark_v1.svg' : '/brand/logo/mrs_logo_light_v1.svg';
  if (variant === 'dark') src = '/brand/logo/mrs_logo_dark_v1.svg';
  if (variant === 'light') src = '/brand/logo/mrs_logo_light_v1.svg';
  if (variant === 'mono') {
    src = isDark ? '/brand/logo/mrs_logo_mono_white_v1.svg' : '/brand/logo/mrs_logo_mono_black_v1.svg';
  }

  const h = fullHeightMap[size];

  return (
    <img
      src={src}
      alt="M R S — Professional Automation & Digital Services"
      height={h}
      style={{ height: h, width: 'auto' }}
      className={`shrink-0 object-contain select-none ${className}`}
    />
  );
};
