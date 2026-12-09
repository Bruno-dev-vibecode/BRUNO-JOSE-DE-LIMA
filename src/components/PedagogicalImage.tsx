import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface PedagogicalImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const PedagogicalImage: React.FC<PedagogicalImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle = 'Efetiva Já · Pedagogia',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#0F4C5C] to-[#1D6B7E] flex flex-col items-center justify-center p-6 text-white text-center">
        <BookOpen className="w-10 h-10 text-amber-300 mb-2" />
        <span className="font-display text-base font-semibold">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
