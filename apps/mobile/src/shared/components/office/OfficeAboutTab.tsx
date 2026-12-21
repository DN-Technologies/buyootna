import { Text, TouchableOpacity, View } from 'react-native';

import OfficeWorkingHours from '@/shared/components/office/OfficeWorkingHours';
import ReviewCardItem from '@/shared/components/profile/ReviewCardItem';
import ReviewsHeader from '@/shared/components/profile/ReviewsHeader';
import ReviewsSummarySection from '@/shared/components/profile/ReviewsSummarySection';
import { ReviewItem, ReviewSummary } from '@/shared/components/profile/types';
import { useReviewReport } from '@/shared/hooks/useReviewReport';
import { t } from '@/shared/i18n';
import type { WorkingDay } from '@/shared/utils/workingHours';

interface OfficeAboutTabProps {
  licenseNumber?: string;
  // مواعيد العمل as the office set them
  workingHours?: WorkingDay[] | null;
  reviewSummary: ReviewSummary;
  reviews: ReviewItem[];
  displayedReviews: ReviewItem[];
  visibleReviewsCount: number;
  onOpenSort: () => void;
  onOpenAddReview: () => void;
  onToggleLike: (reviewId: string) => void;
  onToggleDislike: (reviewId: string) => void;
  onShowMoreReviews: () => void;
}

export default function OfficeAboutTab({
  licenseNumber,
  workingHours,
  reviewSummary,
  reviews,
  displayedReviews,
  visibleReviewsCount,
  onOpenSort,
  onOpenAddReview,
  onToggleLike,
  onToggleDislike,
  onShowMoreReviews,
}: OfficeAboutTabProps) {
  const { reportReview, reportSheet } = useReviewReport();

  return (
    <View>
      {/* License Number & Working Hours */}
      <OfficeWorkingHours
        licenseNumber={licenseNumber}
        hours={workingHours}
      />

      <ReviewsHeader onOpenSort={onOpenSort} />

      {/* Rating Breakdown & Share Opinion Button */}
      <ReviewsSummarySection
        averageRating={reviewSummary.averageRating}
        totalRatingsCount={reviewSummary.totalRatingsCount}
        ratingBreakdown={reviewSummary.ratingBreakdown}
        onAddReview={onOpenAddReview}
      />

      {/* Reviews List */}
      <View className="mt-4 space-y-4">
        {displayedReviews.map((rev) => (
          <ReviewCardItem
            key={rev.id}
            item={rev}
            onToggleLike={onToggleLike}
            onToggleDislike={onToggleDislike}
            onReport={reportReview}
          />
        ))}
      </View>

      {/* Show More Reviews Button */}
      {visibleReviewsCount < reviews.length && (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onShowMoreReviews}
          className="mt-6 self-center rounded-full border border-gray-200 bg-white px-6 py-2.5"
        >
          <Text className="font-cairo-semibold text-xs text-[#111111]">
            {t('office.showMore')}
          </Text>
        </TouchableOpacity>
      )}
      {reportSheet}
    </View>
  );
}
