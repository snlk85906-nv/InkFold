import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Icon } from './icons/Icon';
import { announcementConfig } from '../config/announcementConfig';

export const AnnouncementBar: React.FC = () => {
  const config = announcementConfig;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const announcements = config.announcements;

  // Check localStorage for closed state
  useEffect(() => {
    if (config.rememberClosed) {
      const closed = localStorage.getItem('announcement_closed');
      if (closed === 'true') {
        setIsVisible(false);
      }
    }
  }, [config.rememberClosed]);

  const goToNext = useCallback(() => {
    if (announcements.length <= 1) return;
    setIsAnimating(true);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % announcements.length);
      setIsAnimating(false);
    }, 150);
  }, [announcements.length]);

  const goToPrev = useCallback(() => {
    if (announcements.length <= 1) return;
    setIsAnimating(true);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev - 1 + announcements.length) % announcements.length);
      setIsAnimating(false);
    }, 150);
  }, [announcements.length]);

  const goToIndex = useCallback((index: number) => {
    if (index === currentIndex) return;
    setIsAnimating(true);
    setTimeout(() => {
      setCurrentIndex(index);
      setIsAnimating(false);
    }, 150);
  }, [currentIndex]);

  // Auto-rotation
  useEffect(() => {
    if (!config.rotation.enabled || isPaused || announcements.length <= 1) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = setInterval(goToNext, config.rotation.interval);
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [config.rotation.enabled, config.rotation.interval, isPaused, goToNext, announcements.length]);

  const handleClose = () => {
    setIsVisible(false);
    if (config.rememberClosed) {
      localStorage.setItem('announcement_closed', 'true');
    }
  };

  const handleMouseEnter = () => {
    if (config.rotation.pauseOnHover) {
      setIsPaused(true);
    }
  };

  const handleMouseLeave = () => {
    if (config.rotation.pauseOnHover) {
      setIsPaused(false);
    }
  };

  if (!config.enabled || !isVisible || announcements.length === 0) {
    return null;
  }

  const current = announcements[currentIndex];
  const bgStyle = current.backgroundGradient
    ? { background: `linear-gradient(135deg, ${current.backgroundGradient[0]}, ${current.backgroundGradient[1]})` }
    : { backgroundColor: current.backgroundColor || '#6366f1' };

  // Truncate text for mobile
  const displayText = config.mobile.truncateText && typeof window !== 'undefined' && window.innerWidth < 640
    ? current.text.length > config.mobile.maxTextLength
      ? current.text.substring(0, config.mobile.maxTextLength) + '...'
      : current.text
    : current.text;

  return (
    <div
      className="relative overflow-hidden z-announcement"
      style={{
        ...bgStyle,
        color: current.textColor || '#ffffff',
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div 
        className="flex items-center justify-center px-3 sm:px-5 py-2 sm:py-2.5"
        style={{ minHeight: 'auto' }}
      >
        {/* Left Arrow - Desktop only */}
        {config.rotation.showArrows && announcements.length > 1 && !config.mobile.hideArrows && (
          <button
            onClick={goToPrev}
            className="hidden sm:flex absolute left-2 sm:left-4 p-1 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            aria-label="Previous"
          >
            <Icon name="chevron-left" size={14} className="text-current" />
          </button>
        )}

        {/* Content */}
        <div 
          className={`flex items-center justify-center gap-1.5 sm:gap-2 transition-opacity duration-150 ${
            isAnimating ? 'opacity-0' : 'opacity-100'
          }`}
        >
          {/* Icon */}
          {current.icon && !config.mobile.hideIcon && (
            <span className="text-sm sm:text-base flex-shrink-0">{current.icon}</span>
          )}
          
          {/* Text */}
          <span className="text-xs sm:text-sm font-medium text-center leading-tight">
            {displayText}
          </span>
          
          {/* Link */}
          {current.linkText && current.linkUrl && (
            <a
              href={current.linkUrl}
              className="hidden xs:inline-flex items-center gap-0.5 text-xs sm:text-sm font-semibold underline underline-offset-2 hover:no-underline transition-all flex-shrink-0 ml-1"
            >
              <span className={config.mobile.hideLinkText ? 'hidden sm:inline' : ''}>
                {current.linkText}
              </span>
              <Icon name="chevron-right" size={12} className="text-current" />
            </a>
          )}
        </div>

        {/* Right Arrow - Desktop only */}
        {config.rotation.showArrows && announcements.length > 1 && !config.mobile.hideArrows && (
          <button
            onClick={goToNext}
            className="hidden sm:flex absolute right-10 sm:right-12 p-1 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            aria-label="Next"
          >
            <Icon name="chevron-right" size={14} className="text-current" />
          </button>
        )}

        {/* Close Button */}
        {config.closable && (
          <button
            onClick={handleClose}
            className="absolute right-2 sm:right-3 p-1 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            aria-label="Close"
          >
            <Icon name="x" size={12} className="text-current" />
          </button>
        )}
      </div>

      {/* Dots Navigation */}
      {config.rotation.showDots && announcements.length > 1 && (
        <div className="absolute bottom-0.5 left-1/2 -translate-x-1/2 flex gap-1">
          {announcements.map((_, index) => (
            <button
              key={index}
              onClick={() => goToIndex(index)}
              className={`w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full transition-all ${
                index === currentIndex
                  ? 'bg-white'
                  : 'bg-white/40 hover:bg-white/60'
              }`}
              aria-label={`Go to announcement ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default AnnouncementBar;
