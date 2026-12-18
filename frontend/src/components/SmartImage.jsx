import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';

export default function SmartImage({ src, alt, className = '', iconSize = 28 }) {
  const [failed, setFailed] = useState(false);

  // Reset when the source changes (e.g. after a successful admin upload).
  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div className={`grid place-items-center bg-gradient-to-br from-ink-100 to-ink-200 text-ink-400 ${className}`}>
        <ImageOff size={iconSize} />
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={`object-cover ${className}`} />;
}
