import { useState } from 'react';

const FALLBACK_IMAGE = '/images/cotton-tote.jpg';

const SafeImage = ({ src, alt, className, style, loading = 'lazy' }) => {
  const [failedSrc, setFailedSrc] = useState(null);
  const resolvedSrc = !src || failedSrc === src ? FALLBACK_IMAGE : src;

  return (
    <img
      src={resolvedSrc}
      alt={alt || 'EcoBasket sustainable product'}
      className={className}
      style={style}
      loading={loading}
      onError={() => {
        if (src && failedSrc !== src) {
          setFailedSrc(src);
        }
      }}
    />
  );
};

export default SafeImage;
