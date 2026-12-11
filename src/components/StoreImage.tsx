'use client';

import { useState } from 'react';
import Image, { type ImageProps } from 'next/image';

/** Remote hosts that next.config.ts allows the image optimizer to fetch. */
const OPTIMIZABLE = /^https:\/\/([^/]+\.supabase\.(co|com)|placehold\.co)\//i;

/**
 * next/image that serves resized storage images, and falls back to the original
 * file if resizing fails (e.g. the hosting plan's image quota runs out).
 */
export function StoreImage({ src, alt, ...props }: Omit<ImageProps, 'src' | 'unoptimized' | 'onError'> & { src: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const isRemote = /^https?:\/\//i.test(src);

  return (
    <Image
      {...props}
      src={src}
      alt={alt}
      unoptimized={(isRemote && !OPTIMIZABLE.test(src)) || failedSrc === src}
      onError={() => setFailedSrc(src)}
    />
  );
}
