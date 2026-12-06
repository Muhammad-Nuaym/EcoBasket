/**
 * EcoBasket BrandLogo Component
 *
 * Variants:
 * - "primary" (default): Custom geometric E-basket-leaf emblem + wordmark + tagline
 * - "compact": Emblem + wordmark without tagline (ideal for mobile/tight headers)
 * - "light": High-contrast white & sage logo for dark green backgrounds
 * - "dark": Deep green monochrome-accented logo for light surfaces
 * - "monochrome": Single-color charcoal logo
 * - "icon": Standalone geometric emblem only
 */
const BrandLogo = ({ variant = 'primary', showTagline = true, size = 'md' }) => {
  const isLight = variant === 'light';
  const isMono = variant === 'monochrome';
  const isDark = variant === 'dark';

  const emblemSizes = {
    sm: 32,
    md: 40,
    lg: 46,
  };
  const iconPx = emblemSizes[size] || 40;

  const cradleColor = isLight
    ? '#FFFFFF'
    : isMono
    ? '#242B25'
    : isDark
    ? '#123B29'
    : '#174F32';

  const leafColor = isLight
    ? '#8EAA88'
    : isMono
    ? '#242B25'
    : isDark
    ? '#174F32'
    : '#8EAA88';

  const ribColor = isLight
    ? '#123B29'
    : isDark
    ? '#EAF1E6'
    : '#123B29';

  const ecoTextColor = isLight ? '#EAF1E6' : '#242B25';
  const basketTextColor = isLight
    ? '#FFFFFF'
    : isMono
    ? '#242B25'
    : isDark
    ? '#123B29'
    : '#174F32';
  const taglineColor = isLight ? '#B8CEB4' : isMono ? '#242B25' : '#6C756D';

  const shouldShowTagline =
    variant !== 'compact' && variant !== 'icon' && showTagline;

  return (
    <span className="brand-logo-wrap">
      <svg
        width={iconPx}
        height={iconPx}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="brand-emblem-svg"
        aria-hidden={variant !== 'icon'}
        role={variant === 'icon' ? 'img' : undefined}
        aria-label={variant === 'icon' ? 'EcoBasket' : undefined}
      >
        <path
          d="M36 9H17.5C12.2533 9 8 13.2533 8 18.5V29.5C8 34.7467 12.2533 39 17.5 39H34.5C37.6 39 40.25 36.9 41 33.9L41.8 30.8H35.2L34.7 32.3C34.3 33.4 33.3 34 32 34H17.8C15.149 34 13 31.851 13 29.2V18.8C13 16.149 15.149 14 17.8 14H36C37.3807 14 38.5 12.8807 38.5 11.5C38.5 10.1193 37.3807 9 36 9Z"
          fill={cradleColor}
        />
        <path
          d="M17.5 24C17.5 19.6 21.6 17.5 29.8 18.2C33.4 18.5 36.2 19.5 38 21.1C35.8 25.9 31.3 28.5 24.6 28.5C20.2 28.5 17.5 26.8 17.5 24Z"
          fill={leafColor}
        />
        {!isMono && (
          <path
            d="M19.5 24.1C23.5 23.6 27.9 22.8 32.5 21.2"
            stroke={ribColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        )}
      </svg>

      {variant !== 'icon' && (
        <span className="brand-text-wrap">
          <span className="brand-wordmark">
            <span style={{ fontWeight: 600, color: ecoTextColor }}>Eco</span>
            <span style={{ fontWeight: 800, color: basketTextColor }}>Basket</span>
          </span>
          {shouldShowTagline && (
            <span className="brand-subtitle" style={{ color: taglineColor }}>
              Shop Eco-Friendly. Live Sustainably.
            </span>
          )}
        </span>
      )}
    </span>
  );
};

export default BrandLogo;
