'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { isRemoteMediaUrl, normalizeMediaUrl, normalizeSiteUploadUrl } from '@/lib/media';

export interface HeroSlide {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  eyebrowAr: string | null;
  eyebrowEn: string | null;
  ctaAr: string | null;
  ctaEn: string | null;
  imageDesktopPath: string;
  imageMobilePath: string;
  altAr: string;
  altEn: string;
  destinationType: string;
  productId: string | null;
  collectionId: string | null;
  categoryId: string | null;
  internalPath: string | null;
  externalUrl: string | null;
  displayOrder: number;
  isEnabled: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
  openInNewTab: boolean;
  overlayStrength: number;
  textPosition: string;
  product?: { slug: string } | null;
  category?: { slug: string; name: string } | null;
  collection?: { slug: string } | null;
}

export interface CarouselSettings {
  enabled: boolean;
  autoplayEnabled: boolean;
  autoplayIntervalMs: number;
  pauseOnHover: boolean;
  showIndicators: boolean;
  showNavigation: boolean;
  transitionType: string;
}

interface HeroCarouselProps {
  slides: HeroSlide[];
  settings: CarouselSettings;
}

export function HeroCarousel({ slides, settings }: HeroCarouselProps) {
  const { locale = 'ar' } = useParams() as { locale?: string };
  const isAr = locale === 'ar';

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const listener = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', listener);
    return () => mediaQuery.removeEventListener('change', listener);
  }, []);

  const activeSlides = useMemo(() => slides.filter(slide => {
    if (!slide.isEnabled) return false;
    const now = new Date();
    if (slide.startsAt && new Date(slide.startsAt) > now) return false;
    if (slide.endsAt && new Date(slide.endsAt) < now) return false;
    return true;
  }), [slides]);

  const resolveSlideUrl = (slide: HeroSlide) => {
    const prefix = `/${locale}`;
    switch (slide.destinationType) {
      case 'COLLECTION': return slide.collection ? `${prefix}/collections/${slide.collection.slug}` : '#';
      case 'CATEGORY': return slide.category ? `${prefix}/shop?category=${slide.category.slug}` : '#';
      case 'PRODUCT': return slide.product ? `${prefix}/products/${slide.product.slug}` : '#';
      case 'INTERNAL_ROUTE': return slide.internalPath ? `${prefix}${slide.internalPath.startsWith('/') ? '' : '/'}${slide.internalPath}` : '#';
      case 'EXTERNAL_URL': return slide.externalUrl || '#';
      default: return '#';
    }
  };

  const isVideo = (path: string) => /\.(mp4|webm|ogg)$/i.test(path || '');

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleVisibilityChange = () => setIsPaused(document.hidden);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // If no slides are available, we will render a fallback slide
  const slidesToRender = useMemo(() => activeSlides.length > 0 ? activeSlides : [{
    id: 'fallback',
    titleAr: 'أناقةٌ من أرضنا،\n**وجمالٌ يشبهكِ.**',
    titleEn: 'Rooted in Jordan,\n**made to feel like you.**',
    descriptionAr: 'من تراثنا نستلهم الجمال، لنروي حكايتك بأسلوب عصري يجمع الكوزمتكس والعبايات والأثواب الأردنية.',
    descriptionEn: 'From our heritage we draw beauty, to tell your story in a contemporary way — cosmetics, abayas and Jordanian thobes.',
    eyebrowAr: 'رَواق',
    eyebrowEn: 'RAWAQ',
    ctaAr: 'تسوّقي المجموعة',
    ctaEn: 'Shop the collection',
    imageDesktopPath: '',
    imageMobilePath: '',
    altAr: '',
    altEn: '',
    destinationType: 'INTERNAL_ROUTE',
    internalPath: '/shop',
    productId: null,
    collectionId: null,
    categoryId: null,
    externalUrl: null,
    displayOrder: 0,
    isEnabled: true,
    startsAt: null,
    endsAt: null,
    openInNewTab: false,
    overlayStrength: 0,
    textPosition: 'center'
  }], [activeSlides]);

  useEffect(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (!settings.autoplayEnabled || isPaused || prefersReducedMotion || slidesToRender.length <= 1) return;
    const currentSlide = slidesToRender[currentIndex];
    const isVideoMedia = currentSlide ? isVideo(currentSlide.imageDesktopPath) : false;
    if (!isVideoMedia) {
      timeoutRef.current = setTimeout(() => {
        setCurrentIndex(prev => (prev + 1) % slidesToRender.length);
      }, settings.autoplayIntervalMs);
    }
    return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current); };
  }, [currentIndex, isPaused, prefersReducedMotion, slidesToRender, settings.autoplayEnabled, settings.autoplayIntervalMs]);

  const handlePrev = () => {
    setIsPaused(true);
    setCurrentIndex(prev => (prev - 1 + slidesToRender.length) % slidesToRender.length);
  };
  const handleNext = () => {
    setIsPaused(true);
    setCurrentIndex(prev => (prev + 1) % slidesToRender.length);
  };
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      if (isAr) handleNext(); else handlePrev();
    } else if (e.key === 'ArrowRight') {
      if (isAr) handlePrev(); else handleNext();
    }
  };
  const handleTouchStart = (e: React.TouchEvent) => { touchStartXRef.current = e.touches[0].clientX; };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartXRef.current - touchEndX;
    if (Math.abs(diff) > 50) {
      setIsPaused(true);
      if (diff > 0) {
        if (isAr) handlePrev(); else handleNext();
      } else {
        if (isAr) handleNext(); else handlePrev();
      }
    }
    touchStartXRef.current = null;
  };

  const renderTitle = (title: string) => {
    const parts = title.split(/(\*\*.*?\*\*)/g);
    return (
      <>
        {parts.map((part, index) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <span key={index} className="text-[#76584c]">{part.slice(2, -2)}</span>;
          }
          return part.split('\n').map((line, i) => (
            <React.Fragment key={`${index}-${i}`}>{line}{i < part.split('\n').length - 1 && <br />}</React.Fragment>
          ));
        })}
      </>
    );
  };

  if (!settings.enabled) return null;

  return (
    <section
      className="relative isolate overflow-hidden select-none focus:outline-none bg-[#F7F3EA]"
      onMouseEnter={() => settings.pauseOnHover && setIsPaused(true)}
      onMouseLeave={() => settings.pauseOnHover && setIsPaused(false)}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      tabIndex={0}
      aria-label="Hero Carousel"
    >
      {/* All slides share one grid cell, so the banner is as tall as its artwork needs. */}
      <div className="grid w-full">
        {slidesToRender.map((slide, index) => {
          const isActive = index === currentIndex;
          const slideUrl = resolveSlideUrl(slide as any);
          const hasAction = slide.destinationType !== 'NONE';
          const desktopSource = normalizeMediaUrl(slide.imageDesktopPath);
          const desktopMediaPath = isVideo(desktopSource) ? desktopSource : normalizeSiteUploadUrl(desktopSource);
          const mobileSource = normalizeMediaUrl(slide.imageMobilePath || desktopMediaPath);
          const mobileMediaPath = isVideo(mobileSource) ? mobileSource : normalizeSiteUploadUrl(mobileSource);
          const isVideoMedia = isVideo(desktopMediaPath);
          const eyebrow = isAr ? slide.eyebrowAr : slide.eyebrowEn;
          const title = isAr ? slide.titleAr : slide.titleEn;
          const description = isAr ? slide.descriptionAr : slide.descriptionEn;
          const cta = isAr ? slide.ctaAr : slide.ctaEn;
          
          // Determine layout style. In a real app, this could come from slide.textPosition
          // For now, Video is always full-bleed, others alternate or stay full-bleed for max impact.
          const layoutVariant = slide.textPosition === 'SPLIT' ? 'SPLIT' : 'FULL_BLEED';

          const hasText = Boolean(title?.trim() || description?.trim());
          const ctaLabel = cta || (isAr ? 'تسوّقي الآن' : 'Shop Now');
          const isLinked = hasAction && slideUrl !== '#';
          const linkTarget = slide.openInNewTab ? { target: '_blank', rel: 'noopener noreferrer' } : {};
          const alt = (isAr ? slide.altAr : slide.altEn) || title || (isAr ? 'إعلان رَواق' : 'RAWAQ banner');
          // Natural proportions, never cropped; very tall artwork is only height-limited on desktop.
          const mediaClass = 'block h-auto w-full object-contain md:max-h-[85vh]';
          const media = isVideoMedia ? (
            <>
              <video src={mobileMediaPath} autoPlay loop muted playsInline className={`${mediaClass} md:hidden`} />
              <video src={desktopMediaPath} autoPlay loop muted playsInline className={`${mediaClass} !hidden md:!block`} />
            </>
          ) : (
            <>
              <Image
                src={mobileMediaPath} alt={alt} width={1920} height={1080} sizes="100vw" priority={index === 0}
                unoptimized={isRemoteMediaUrl(mobileMediaPath)}
                className={`${mediaClass} md:hidden`}
              />
              <Image
                src={desktopMediaPath} alt={alt} width={1920} height={1080} sizes="100vw" priority={index === 0}
                unoptimized={isRemoteMediaUrl(desktopMediaPath)}
                className={`${mediaClass} !hidden md:!block`}
              />
            </>
          );

          return (
            <div
              key={slide.id}
              inert={!isActive}
              className={`[grid-area:1/1] flex min-w-0 flex-col justify-center transition-opacity duration-1000 ease-in-out ${
                isActive ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              {layoutVariant === 'FULL_BLEED' ? (
                /* -------------------------------------------------------------
                   VARIANT: FULL WIDTH — artwork shown whole, text underneath it
                   ------------------------------------------------------------- */
                <>
                  {desktopMediaPath && (
                    isLinked ? <Link href={slideUrl} {...linkTarget} className="block">{media}</Link> : media
                  )}
                  {(!desktopMediaPath || hasText || (isLinked && cta)) && (
                    <div className="mx-auto w-full max-w-7xl px-5 py-6 text-center md:px-12 md:py-10">
                      {hasText && eyebrow && (
                        <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.25em] text-[#8a6a3b] md:text-sm">{eyebrow}</p>
                      )}
                      {title?.trim() && (
                        <h1 className="mx-auto max-w-3xl font-heading text-2xl font-bold leading-[1.35] text-[#242424] md:text-4xl lg:text-5xl">
                          {renderTitle(title)}
                        </h1>
                      )}
                      {description && (
                        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#626262] md:text-lg">{description}</p>
                      )}
                      {isLinked && (
                        <Link href={slideUrl} {...linkTarget} className="mt-5 inline-block rounded-full bg-[#3F4832] px-6 py-2.5 text-sm font-bold text-white shadow-lg transition-colors hover:bg-[#2A3321] md:px-8 md:py-3.5 md:text-base">
                          {ctaLabel}
                        </Link>
                      )}
                      {hasText && (
                        <Link href={`/${locale}/about`} className="ms-3 mt-5 hidden rounded-full border border-[#3F4832]/50 px-8 py-3.5 text-base font-bold text-[#3F4832] transition-colors hover:bg-[#3F4832]/5 md:inline-block">
                          {isAr ? 'حكاية رَواق' : 'Our Story'}
                        </Link>
                      )}
                    </div>
                  )}
                </>
              ) : (
                /* -------------------------------------------------------------
                   VARIANT: SPLIT (IMAGE LEFT/RIGHT + TEXT)
                   ------------------------------------------------------------- */
                <div className="relative w-full min-h-[560px] md:h-[85vh] md:min-h-[600px] md:max-h-[900px] bg-[#F7F3EA] flex flex-col md:flex-row">
                  <div className="w-full md:w-1/2 h-72 md:h-full relative overflow-hidden">
                     {slide.imageDesktopPath ? (
                        <Image
                          src={desktopMediaPath} alt={isAr ? slide.altAr : slide.altEn} fill priority={index === 0}
                          unoptimized={isRemoteMediaUrl(desktopMediaPath)}
                          className="absolute inset-0 h-full w-full object-contain"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center bg-[#E9DDCC]"><span className="text-white/50 text-6xl">✦</span></div>
                      )}
                  </div>
                  <div className="w-full md:w-1/2 flex-1 py-8 md:h-full flex flex-col justify-center px-8 md:px-16 lg:px-24">
                    <div className={`transform transition-all duration-[1000ms] delay-300 ${isActive ? 'translate-x-0 opacity-100' : (isAr ? '-translate-x-12 opacity-0' : 'translate-x-12 opacity-0')}`}>
                      <p className="text-[#A69A8C] text-[11px] md:text-sm font-bold tracking-[0.25em] uppercase mb-4">
                        {eyebrow || 'RAWAQ'}
                      </p>
                      <h1 className="text-4xl md:text-5xl lg:text-6xl leading-[1.15] text-[#242424] font-heading font-bold">
                        {renderTitle(title)}
                      </h1>
                      {description && (
                        <p className="mt-5 text-base md:text-lg text-[#626262] leading-relaxed">
                          {description}
                        </p>
                      )}
                      <div className="mt-8 flex flex-wrap gap-4 items-center">
                        {hasAction && (
                          <Link href={slideUrl} className="bg-[#3F4832] text-white hover:bg-[#2A3321] px-8 py-3.5 rounded-full text-sm md:text-base font-bold shadow-lg transition-all">
                            {cta || (isAr ? 'اكتشفي المزيد' : 'Discover More')}
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

      </div>

      {/* Indicators sit below the banner so they never cover the artwork */}
      {settings.showIndicators && activeSlides.length > 1 && (
        <div className="flex items-center justify-center gap-2.5 py-3" role="tablist">
          {slidesToRender.map((_, dotIndex) => (
            <button
              key={dotIndex}
              role="tab"
              aria-selected={dotIndex === currentIndex}
              aria-label={`Slide ${dotIndex + 1}`}
              onClick={() => { setIsPaused(true); setCurrentIndex(dotIndex); }}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                dotIndex === currentIndex ? 'w-10 bg-[#3F4832]' : 'w-2 bg-[#3F4832]/30 hover:bg-[#3F4832]/60'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default HeroCarousel;
