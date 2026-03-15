'use client';

import { useEffect, useState } from 'react';
import { generateGradientFromSeed, generateGradientFromTitle } from '@/lib/gradient';
import { getCachedThumbnail, cacheThumbnail } from '@/lib/indexeddb';

interface CardProps {
  id: string;
  type: string;
  title: string;
  description?: string | null;
  thumbnail_url?: string | null;
  image_url?: string | null;
  gradient_seed?: string | null;
  url?: string | null;
  platform?: string | null;
  embed_url?: string | null;
  metadata?: Record<string, any>;
  onDelete?: () => void;
}

export default function Card({
  id,
  type,
  title,
  description,
  thumbnail_url,
  image_url,
  gradient_seed,
  url,
  platform,
  embed_url,
  metadata,
  onDelete,
}: CardProps) {
  const [thumbnailSrc, setThumbnailSrc] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadThumbnail = async () => {
      if (image_url || thumbnail_url) {
        const imageToLoad = image_url || thumbnail_url;
        const cached = await getCachedThumbnail(imageToLoad!);

        if (cached) {
          setThumbnailSrc(cached);
          setIsLoading(false);
        } else {
          try {
            const response = await fetch(imageToLoad!);
            const blob = await response.blob();
            await cacheThumbnail(imageToLoad!, blob);
            setThumbnailSrc(URL.createObjectURL(blob));
          } catch (error) {
            console.error('Failed to load thumbnail:', error);
            setThumbnailSrc(imageToLoad!);
          }
          setIsLoading(false);
        }
      } else {
        setIsLoading(false);
      }
    };

    loadThumbnail();
  }, [image_url, thumbnail_url]);

  const handleClick = () => {
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const getBackgroundStyle = () => {
    if (thumbnailSrc) {
      return {
        backgroundImage: `url(${thumbnailSrc})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      };
    }

    if (gradient_seed) {
      return {
        background: generateGradientFromSeed(gradient_seed),
      };
    }

    return {
      background: generateGradientFromTitle(title),
    };
  };

  return (
    <div
      onClick={handleClick}
      className={`relative rounded-lg overflow-hidden ${url ? 'cursor-pointer' : ''} transition-transform hover:scale-[1.02] active:scale-[0.98]`}
      style={{
        aspectRatio: type === 'text' || type === 'idea' ? '3/4' : '16/9',
      }}
    >
      <div className="absolute inset-0" style={getBackgroundStyle()}>
        {isLoading && (
          <div className="absolute inset-0 bg-zinc-800 animate-pulse" />
        )}

        {!thumbnailSrc && (
          <div className="absolute inset-0 flex items-center justify-center p-4 text-center">
            <div>
              <h3 className="text-lg font-semibold text-white drop-shadow-lg">
                {title}
              </h3>
              {description && (
                <p className="text-sm text-white/90 mt-2 drop-shadow-md line-clamp-2">
                  {description}
                </p>
              )}
            </div>
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3">
          <h3 className="text-sm font-semibold text-white line-clamp-2">
            {title}
          </h3>
          {platform && (
            <p className="text-xs text-white/70 mt-1 capitalize">
              {platform}
            </p>
          )}
        </div>
      </div>

      {onDelete && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="absolute top-2 right-2 w-8 h-8 bg-black/50 hover:bg-red-600 rounded-full flex items-center justify-center text-white transition-colors"
        >
          ×
        </button>
      )}
    </div>
  );
}
