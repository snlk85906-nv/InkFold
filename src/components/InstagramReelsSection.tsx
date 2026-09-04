import { useState, useRef } from 'react';
import { Container } from './ui/Container';
import { SectionHeader } from './ui/SectionHeader';
import { Icon } from './icons/Icon';
import { Button } from './ui/Button';
import { siteConfig } from '../config/siteConfig';

export function InstagramReelsSection() {
  const { instagramReels } = siteConfig;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  if (!instagramReels.enabled) return null;

  const { sectionHeader, reels, handle, profileUrl, cta } = instagramReels;

  const handleScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = window.innerWidth < 640 ? 150 : 320;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  return (
    <section id="instagram" className="py-10 sm:py-16 lg:py-24 bg-gradient-to-b from-white to-slate-50">
      <Container>
        <SectionHeader
          label={sectionHeader.label}
          title={sectionHeader.title}
          subtitle={sectionHeader.subtitle}
          align="center"
        />

        {/* Instagram Handle */}
        <div className="text-center mb-4 sm:mb-8">
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 text-white rounded-full text-sm sm:text-base font-medium hover:shadow-lg transition-shadow"
          >
            <Icon name="instagram" size={16} className="sm:hidden" />
            <Icon name="instagram" size={20} className="hidden sm:block" />
            {handle}
          </a>
        </div>

        {/* Reels Carousel */}
        <div className="relative">
          {/* Scroll Buttons - Hidden on mobile */}
          {canScrollLeft && (
            <button
              onClick={() => scroll('left')}
              className="hidden sm:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-10 h-10 lg:w-12 lg:h-12 bg-white rounded-full shadow-lg items-center justify-center hover:bg-gray-50 transition-colors"
              aria-label="Scroll left"
            >
              <Icon name="chevron-left" size={20} />
            </button>
          )}
          {canScrollRight && (
            <button
              onClick={() => scroll('right')}
              className="hidden sm:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-10 h-10 lg:w-12 lg:h-12 bg-white rounded-full shadow-lg items-center justify-center hover:bg-gray-50 transition-colors"
              aria-label="Scroll right"
            >
              <Icon name="chevron-right" size={20} />
            </button>
          )}

          {/* Reels Container */}
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="flex gap-2 sm:gap-3 lg:gap-4 overflow-x-auto scrollbar-hide pb-4 -mx-4 px-4"
          >
            {reels.map((reel) => (
              <ReelCard key={reel.id} reel={reel} />
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="text-center mt-6 sm:mt-10">
          <Button
            variant="outline"
            href={profileUrl}
            icon={cta.icon}
            className="border-2 text-sm sm:text-base"
          >
            {cta.text}
          </Button>
        </div>
      </Container>
    </section>
  );
}

// Reel Card Component
interface ReelCardProps {
  reel: {
    id: string;
    thumbnail: string;
    videoUrl: string;
    caption: string;
    views: string;
    likes: string;
  };
}

function ReelCard({ reel }: ReelCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <a
      href={reel.videoUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="flex-shrink-0 w-28 sm:w-44 md:w-56 lg:w-72 group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative aspect-[9/16] rounded-lg sm:rounded-xl lg:rounded-2xl overflow-hidden bg-gray-100 shadow-md sm:shadow-lg group-hover:shadow-xl transition-shadow">
        {/* Thumbnail with Cover Object-Fit */}
        <img
          src={reel.thumbnail}
          alt={reel.caption}
          className={`absolute inset-0 w-full h-full object-cover transition-transform duration-500 ${
            isHovered ? 'scale-110' : 'scale-100'
          }`}
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

        {/* Play Button */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className={`w-8 h-8 sm:w-12 sm:h-12 lg:w-16 lg:h-16 bg-white/90 rounded-full flex items-center justify-center transition-transform ${
            isHovered ? 'scale-110' : 'scale-100'
          }`}>
            <Icon name="play" size={14} className="text-gray-900 ml-0.5 sm:hidden" />
            <Icon name="play" size={20} className="text-gray-900 ml-0.5 hidden sm:block lg:hidden" />
            <Icon name="play" size={28} className="text-gray-900 ml-1 hidden lg:block" />
          </div>
        </div>

        {/* Instagram Reel Icon */}
        <div className="absolute top-2 right-2 sm:top-3 sm:right-3 lg:top-4 lg:right-4">
          <div className="w-5 h-5 sm:w-6 sm:h-6 lg:w-8 lg:h-8 bg-gradient-to-tr from-purple-600 via-pink-500 to-orange-400 rounded sm:rounded-lg flex items-center justify-center">
            <Icon name="play" size={10} className="text-white sm:hidden" />
            <Icon name="play" size={12} className="text-white hidden sm:block lg:hidden" />
            <Icon name="play" size={16} className="text-white hidden lg:block" />
          </div>
        </div>

        {/* Stats */}
        <div className="absolute bottom-2 left-2 right-2 sm:bottom-3 sm:left-3 sm:right-3 lg:bottom-4 lg:left-4 lg:right-4">
          <div className="flex items-center gap-2 sm:gap-3 lg:gap-4 text-white text-[10px] sm:text-xs lg:text-sm mb-1 sm:mb-2">
            <span className="flex items-center gap-0.5 sm:gap-1">
              <Icon name="eye" size={10} className="sm:hidden" />
              <Icon name="eye" size={12} className="hidden sm:block lg:hidden" />
              <Icon name="eye" size={16} className="hidden lg:block" />
              {reel.views}
            </span>
            <span className="flex items-center gap-0.5 sm:gap-1">
              <Icon name="heart" size={10} className="sm:hidden" />
              <Icon name="heart" size={12} className="hidden sm:block lg:hidden" />
              <Icon name="heart" size={16} className="hidden lg:block" />
              {reel.likes}
            </span>
          </div>
          <p className="text-white text-[10px] sm:text-xs lg:text-sm line-clamp-1 sm:line-clamp-2">{reel.caption}</p>
        </div>
      </div>
    </a>
  );
}
