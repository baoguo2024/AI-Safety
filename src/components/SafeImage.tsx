import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  aspectClass?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  aspectClass = 'aspect-[4/3]',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${aspectClass} w-full bg-[#EBE6DF] border border-[#D8D1C6] flex flex-col items-center justify-center p-6 text-center text-[#57534E] ${className}`}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="w-6 h-6 text-[#8C2D19]/70 mb-2" strokeWidth={1.5} />
        {fallbackTitle && (
          <span className="font-serif text-sm text-[#1C1917]/80 max-w-[20ch] leading-snug">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
