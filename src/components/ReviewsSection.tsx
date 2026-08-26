import { useState } from 'react';
import { Container } from './ui/Container';
import { SectionHeader } from './ui/SectionHeader';
import { Icon } from './icons/Icon';
import { siteConfig } from '../config/siteConfig';

type ViewType = 'grid' | 'list';
type FilterType = 'all' | 'photo' | 'text';

export function ReviewsSection() {
  const { reviews } = siteConfig;
  const [viewType, setViewType] = useState<ViewType>(reviews.display.defaultView);
  const [filter, setFilter] = useState<FilterType>('all');
  const [visibleCount, setVisibleCount] = useState(reviews.display.initialCount);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  if (!reviews.enabled) return null;

  const { textReviews, photoReviews, stats, sectionHeader } = reviews;

  // Combine and filter reviews
  const allReviews = [
    ...photoReviews.map(r => ({ ...r, hasPhotos: true })),
    ...textReviews.map(r => ({ ...r, hasPhotos: false, images: [] as { url: string; alt: string }[] })),
  ].sort((a, b) => b.helpful - a.helpful);

  const filteredReviews = allReviews.filter((review) => {
    if (filter === 'photo') return review.hasPhotos;
    if (filter === 'text') return !review.hasPhotos;
    return true;
  });

  const visibleReviews = filteredReviews.slice(0, visibleCount);
  const hasMore = visibleCount < filteredReviews.length;

  const loadMore = () => {
    setVisibleCount((prev) => prev + reviews.display.loadMoreCount);
  };

  return (
    <section id="reviews" className="py-8 sm:py-14 lg:py-20 bg-slate-50">
      <Container>
        <SectionHeader
          label={sectionHeader.label}
          title={sectionHeader.title}
          subtitle={sectionHeader.subtitle}
          align="center"
        />

        {/* Stats Overview */}
        <div className="max-w-3xl mx-auto mb-4 sm:mb-10">
          <div className="bg-white rounded-lg sm:rounded-2xl shadow-sm p-3 sm:p-6">
            <div className="grid grid-cols-3 gap-2 sm:gap-6">
              {/* Overall Rating */}
              <div className="text-center border-r border-gray-100">
                <div className="text-xl sm:text-4xl font-bold text-gray-900 mb-0.5 sm:mb-1">{stats.averageRating}</div>
                <div className="flex justify-center gap-0.5 mb-0.5 sm:mb-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Icon
                      key={star}
                      name="star"
                      size={10}
                      className={`sm:w-3.5 sm:h-3.5 ${star <= Math.round(stats.averageRating) ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`}
                    />
                  ))}
                </div>
                <div className="text-[9px] sm:text-xs text-gray-500">
                  {stats.totalReviews.toLocaleString()} reviews
                </div>
              </div>

              {/* Rating Distribution - Hidden on Mobile */}
              <div className="hidden sm:block space-y-1.5">
                {stats.distribution.map((item) => (
                  <div key={item.stars} className="flex items-center gap-2">
                    <span className="text-xs text-gray-600 w-10">{item.stars}★</span>
                    <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-500 w-8">{item.percentage}%</span>
                  </div>
                ))}
              </div>

              {/* Simple Mobile Stats */}
              <div className="sm:hidden text-center border-r border-gray-100">
                <div className="text-xl font-bold text-gray-900 mb-0.5">{stats.distribution[0].percentage}%</div>
                <div className="text-[9px] text-gray-500">5-star ratings</div>
              </div>

              {/* Recommendation Rate */}
              <div className="text-center">
                <div className="text-xl sm:text-4xl font-bold text-green-600 mb-0.5 sm:mb-1">{stats.recommendationRate}%</div>
                <div className="text-[9px] sm:text-xs text-gray-500">Would recommend</div>
                <div className="mt-0.5 sm:mt-2 flex items-center justify-center gap-1 text-green-600">
                  <Icon name="thumbs-up" size={10} className="sm:w-3 sm:h-3" />
                  <span className="text-[9px] sm:text-xs font-medium hidden sm:inline">Recommended</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filters & View Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 mb-4 sm:mb-8">
          {/* Filter Tabs */}
          <div className="flex gap-1 sm:gap-2 overflow-x-auto">
            {[
              { id: 'all', label: 'All', fullLabel: 'All Reviews', icon: 'list' as const },
              { id: 'photo', label: 'Photos', fullLabel: 'With Photos', icon: 'image' as const },
              { id: 'text', label: 'Text', fullLabel: 'Text Only', icon: 'message-square' as const },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setFilter(tab.id as FilterType); setVisibleCount(reviews.display.initialCount); }}
                className={`flex items-center gap-1 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Icon name={tab.icon} size={12} className="sm:w-4 sm:h-4" />
                <span className="sm:hidden">{tab.label}</span>
                <span className="hidden sm:inline">{tab.fullLabel}</span>
              </button>
            ))}
          </div>

          {/* View Toggle */}
          {reviews.display.allowToggle && (
            <div className="flex gap-1 bg-white rounded-lg p-0.5 sm:p-1">
              <button
                onClick={() => setViewType('grid')}
                className={`p-1.5 sm:p-2 rounded-md transition-colors ${
                  viewType === 'grid' ? 'bg-indigo-600 text-white' : 'text-gray-500 hover:bg-gray-100'
                }`}
                aria-label="Grid view"
              >
                <Icon name="grid" size={14} className="sm:w-[18px] sm:h-[18px]" />
              </button>
              <button
                onClick={() => setViewType('list')}
                className={`p-1.5 sm:p-2 rounded-md transition-colors ${
                  viewType === 'list' ? 'bg-indigo-600 text-white' : 'text-gray-500 hover:bg-gray-100'
                }`}
                aria-label="List view"
              >
                <Icon name="list" size={14} className="sm:w-[18px] sm:h-[18px]" />
              </button>
            </div>
          )}
        </div>

        {/* Reviews Grid/List */}
        <div
          className={
            viewType === 'grid'
              ? 'grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4 lg:gap-6'
              : 'max-w-3xl mx-auto space-y-3 sm:space-y-6'
          }
        >
          {visibleReviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              viewType={viewType}
              onImageClick={setLightboxImage}
            />
          ))}
        </div>

        {/* Load More */}
        {hasMore && (
          <div className="text-center mt-6 sm:mt-10">
            <button
              onClick={loadMore}
              className="px-5 sm:px-8 py-2 sm:py-3 bg-white border border-gray-300 rounded-full text-gray-700 text-sm sm:text-base font-medium hover:bg-gray-50 transition-colors"
            >
              Load More Reviews
            </button>
          </div>
        )}

        {/* Empty State */}
        {filteredReviews.length === 0 && (
          <div className="text-center py-8 sm:py-12">
            <Icon name="message-square" size={36} className="text-gray-300 mx-auto mb-3 sm:mb-4 sm:w-12 sm:h-12" />
            <p className="text-gray-500 text-sm sm:text-base">No reviews match this filter.</p>
          </div>
        )}
      </Container>

      {/* Image Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <button
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 right-4 text-white hover:text-gray-300"
            aria-label="Close"
          >
            <Icon name="x" size={28} />
          </button>
          <img
            src={lightboxImage}
            alt="Review photo"
            className="max-w-full max-h-[90vh] object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}

// Review Card Component
interface ReviewCardProps {
  review: {
    id: string;
    name: string;
    location: string;
    avatar: string;
    rating: number;
    date: string;
    title: string;
    content: string;
    verified: boolean;
    helpful: number;
    hasPhotos: boolean;
    images: { url: string; alt: string }[];
  };
  viewType: ViewType;
  onImageClick: (url: string) => void;
}

function ReviewCard({ review, viewType, onImageClick }: ReviewCardProps) {
  const [isHelpful, setIsHelpful] = useState(false);

  // Compact card for mobile grid view
  if (viewType === 'grid') {
    return (
      <div className="bg-white rounded-lg sm:rounded-xl p-2.5 sm:p-4 lg:p-6 shadow-sm hover:shadow-md transition-shadow">
        {/* Photos */}
        {review.hasPhotos && review.images.length > 0 && (
          <div className="flex gap-1 sm:gap-2 mb-2 sm:mb-4 overflow-x-auto">
            {review.images.slice(0, 2).map((image, index) => (
              <button
                key={index}
                onClick={() => onImageClick(image.url)}
                className="flex-shrink-0 w-12 h-12 sm:w-16 sm:h-16 lg:w-20 lg:h-20 rounded sm:rounded-lg overflow-hidden hover:opacity-90 transition-opacity"
              >
                <img src={image.url} alt={image.alt} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}

        {/* Header - Compact on mobile */}
        <div className="flex items-start gap-2 sm:gap-3 mb-2 sm:mb-3">
          {/* Avatar */}
          <div className="w-6 h-6 sm:w-8 sm:h-8 lg:w-10 lg:h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-[10px] sm:text-xs lg:text-sm flex-shrink-0">
            {review.avatar}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 sm:gap-2 flex-wrap">
              <span className="font-medium text-gray-900 text-xs sm:text-sm lg:text-base truncate">{review.name}</span>
              {review.verified && (
                <span className="flex items-center gap-0.5 text-[8px] sm:text-[10px] lg:text-xs text-green-600 bg-green-50 px-1 sm:px-1.5 py-0.5 rounded-full flex-shrink-0">
                  <Icon name="check" size={8} className="sm:w-2.5 sm:h-2.5 lg:w-3 lg:h-3" />
                  <span className="hidden sm:inline">Verified</span>
                </span>
              )}
            </div>
            <div className="text-[10px] sm:text-xs text-gray-500 truncate">{review.location}</div>
          </div>
        </div>

        {/* Rating - Smaller on mobile */}
        <div className="flex gap-0.5 mb-1.5 sm:mb-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <Icon
              key={star}
              name="star"
              size={10}
              className={`sm:w-3 sm:h-3 lg:w-4 lg:h-4 ${star <= review.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`}
            />
          ))}
        </div>

        {/* Title */}
        <h4 className="font-semibold text-gray-900 text-xs sm:text-sm lg:text-base mb-1 sm:mb-2 line-clamp-1">{review.title}</h4>

        {/* Content - Truncated on mobile */}
        <p className="text-gray-600 text-[10px] sm:text-xs lg:text-sm leading-relaxed mb-2 sm:mb-4 line-clamp-2 sm:line-clamp-3">{review.content}</p>

        {/* Footer - Date and Helpful */}
        <div className="flex items-center justify-between text-[9px] sm:text-[10px] lg:text-xs text-gray-400">
          <span>{review.date}</span>
          <button
            onClick={() => setIsHelpful(!isHelpful)}
            className={`flex items-center gap-0.5 sm:gap-1 transition-colors ${
              isHelpful ? 'text-indigo-600' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Icon name="thumbs-up" size={10} className={`sm:w-3 sm:h-3 ${isHelpful ? 'fill-indigo-600' : ''}`} />
            <span>{isHelpful ? review.helpful + 1 : review.helpful}</span>
          </button>
        </div>
      </div>
    );
  }

  // List view - full card
  return (
    <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-6 shadow-sm hover:shadow-md transition-shadow flex gap-3 sm:gap-6">
      {/* Photos for list view - side */}
      {review.hasPhotos && review.images.length > 0 && (
        <div className="flex-shrink-0 flex gap-1 sm:gap-2">
          {review.images.slice(0, 2).map((image, index) => (
            <button
              key={index}
              onClick={() => onImageClick(image.url)}
              className="w-14 h-14 sm:w-24 sm:h-24 rounded sm:rounded-lg overflow-hidden hover:opacity-90 transition-opacity"
            >
              <img src={image.url} alt={image.alt} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 min-w-0">
        {/* Header */}
        <div className="flex items-start justify-between mb-2 sm:mb-3 gap-2">
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Avatar */}
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-xs sm:text-sm">
              {review.avatar}
            </div>
            <div>
              <div className="flex items-center gap-1 sm:gap-2">
                <span className="font-medium text-gray-900 text-sm sm:text-base">{review.name}</span>
                {review.verified && (
                  <span className="flex items-center gap-0.5 sm:gap-1 text-[10px] sm:text-xs text-green-600 bg-green-50 px-1.5 sm:px-2 py-0.5 rounded-full">
                    <Icon name="check" size={10} />
                    Verified
                  </span>
                )}
              </div>
              <div className="text-xs sm:text-sm text-gray-500">{review.location}</div>
            </div>
          </div>
          <span className="text-[10px] sm:text-xs text-gray-400 flex-shrink-0">{review.date}</span>
        </div>

        {/* Rating */}
        <div className="flex gap-0.5 mb-1.5 sm:mb-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <Icon
              key={star}
              name="star"
              size={12}
              className={`sm:w-4 sm:h-4 ${star <= review.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`}
            />
          ))}
        </div>

        {/* Title */}
        <h4 className="font-semibold text-gray-900 text-sm sm:text-base mb-1 sm:mb-2">{review.title}</h4>

        {/* Content */}
        <p className="text-gray-600 text-xs sm:text-sm leading-relaxed mb-2 sm:mb-4">{review.content}</p>

        {/* Helpful Button */}
        <button
          onClick={() => setIsHelpful(!isHelpful)}
          className={`flex items-center gap-1 sm:gap-2 text-xs sm:text-sm transition-colors ${
            isHelpful ? 'text-indigo-600' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <Icon name="thumbs-up" size={14} className={isHelpful ? 'fill-indigo-600' : ''} />
          Helpful ({isHelpful ? review.helpful + 1 : review.helpful})
        </button>
      </div>
    </div>
  );
}
