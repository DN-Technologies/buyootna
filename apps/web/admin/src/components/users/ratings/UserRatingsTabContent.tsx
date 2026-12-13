'use client'

import { useCallback, useEffect, useState } from 'react'
/* eslint-disable @next/next/no-img-element -- local SVG icons and reviewers' photos */
import DeleteReviewDialog from './DeleteReviewDialog'
import {
  AdminReviewRow,
  AdminReviewsSummary,
  deleteReview,
  fetchUserReviews,
  fetchUserReviewsSummary,
} from '@/lib/admin-ratings'

export default function UserRatingsTabContent({
  userId,
  identityId,
}: {
  userId: string
  identityId?: string
}) {
  const [reviews, setReviews] = useState<AdminReviewRow[]>([])
  const [summary, setSummary] = useState<AdminReviewsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const [reviewsRes, summaryRes] = await Promise.all([
        fetchUserReviews(userId, identityId),
        fetchUserReviewsSummary(userId, identityId),
      ])
      setReviews(reviewsRes.data)
      setSummary(summaryRes)
    } catch (err) {
      console.error('Failed to load reviews:', err)
    } finally {
      setLoading(false)
    }
  }, [userId, identityId])

  useEffect(() => {
    load()
  }, [load])

  if (loading) {
    return (
      <div className="w-full py-16 text-center text-[#6B6A6A] font-['Cairo']">
        جاري التحميل...
      </div>
    )
  }

  if (reviews.length === 0) {
    // Figma 5634:109417: the gold star, title and line, no card
    return (
      <div className="flex flex-col gap-3 items-center text-center w-full pt-20 pb-10 font-['Cairo']" dir="rtl">
        <div className="w-28 h-18.25 flex items-end justify-center">
          <img src="/icons/empty-reviews.svg" width={112} height={75.0504} alt="" />
        </div>
        <div className="flex flex-col gap-2 items-center">
          <h3 className="text-[16px] font-bold leading-normal text-[#111111]">لا توجد أي اراء خاصة بالمستخدم</h3>
          <p className="h-2.5 flex items-center text-[14px] font-semibold leading-none tracking-[0.28px] text-[#6B6A6A]">
            ستظهر الاراء هنا في حالة تواجدها.
          </p>
        </div>
      </div>
    )
  }

  // Errors reach the dialog, which stays open and shows them
  async function handleDelete() {
    if (!deleteTargetId) return
    await deleteReview(deleteTargetId)
    setDeleteTargetId(null)
    await load()
  }

  const breakdown = [5, 4, 3, 2, 1].map(
    (star) => summary?.ratingBreakdown.find((b) => b.star === star)?.pct ?? '0%',
  )

  return (
    <div className="flex flex-col gap-6 w-full font-['Cairo']" dir="rtl">
      {/* Figma 5634:108975: ملخص التقييم */}
      <section className="bg-white border border-[#ECECEC] rounded-lg flex flex-col gap-5 pb-5 w-full">
        <div className="border-b border-[#ECECEC] h-14.5 flex items-center px-5">
          <h3 className="text-[16px] font-bold leading-[1.5] tracking-[-0.408px] text-[#111111]">ملخص التقييم</h3>
        </div>
        <div className="flex items-center gap-5.5 px-5">
          <div className="flex-1 flex flex-col gap-2 min-w-0">
            {[5, 4, 3, 2, 1].map((star, i) => (
              <div key={star} className="flex items-center gap-2">
                <span className="text-[14px] leading-[1.43] tracking-[0.17px] text-[#6B6A6A] w-2 text-center">{star}</span>
                <div
                  className="flex-1 h-2 rounded-sm bg-[#F5F7F9] overflow-hidden"
                  role="img"
                  aria-label={`${star} نجوم: ${breakdown[i]}`}
                >
                  <div className="h-full bg-[#FFB400] rounded-l" style={{ width: breakdown[i] }} />
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-1 items-start shrink-0">
            <div className="flex items-center gap-2">
              <img src="/icons/review-star.svg" width={16} height={16} alt="" />
              <span className="text-[28px] leading-[1.334] text-[#111111]">{summary?.averageRating ?? 0}</span>
            </div>
            <span className="text-[16px] font-medium leading-[1.3] text-[#6B6A6A] whitespace-nowrap">
              {summary?.totalRatingsCount ?? reviews.length} تقييم
            </span>
          </div>
        </div>
      </section>

      {/* Figma 5634:108975: اراء المستخدمين */}
      <section className="bg-white border border-[#ECECEC] rounded-lg flex flex-col w-full">
        <div className="border-b border-[#ECECEC] h-14.5 flex items-center px-5">
          <h3 className="text-[16px] font-bold leading-[1.5] tracking-[-0.408px] text-[#111111]">اراء المستخدمين</h3>
        </div>
        <div className="max-h-[640px] overflow-y-auto px-3 pt-4 flex flex-col gap-4">
          {reviews.map((review) => (
            <article key={review.id} className="border-b border-[#ECECEC] pb-3.5 flex flex-col gap-2.5 last:border-b-0">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3 h-15">
                  <div className="size-12 rounded-full overflow-hidden bg-[#E2E8F0] flex items-center justify-center text-[16px] font-bold text-[#111111] shrink-0">
                    {review.avatarUrl ? (
                      <img src={review.avatarUrl} width={48} height={48} alt="" className="size-full object-cover" />
                    ) : (
                      review.userName.charAt(0)
                    )}
                  </div>
                  <div className="flex-1 flex items-center justify-between min-w-0">
                    <div className="flex flex-col gap-2 min-w-0">
                      <p className="h-2.5 flex items-center text-[14px] font-semibold leading-none tracking-[0.28px] text-black truncate">
                        {review.userName}
                      </p>
                      <p className="text-[12px] leading-[1.2] text-[#6B6A6A]">{review.timeAgo}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(review.id)}
                      aria-label={`حذف رأي ${review.userName}`}
                      className="size-10 flex items-center justify-center rounded cursor-pointer hover:bg-[#FEF3F2]"
                    >
                      <img src="/icons/review-delete.svg" width={24} height={24} alt="" />
                    </button>
                  </div>
                </div>
                <p className="text-[14px] leading-[1.5] tracking-[-0.408px] text-[#6B6A6A] [text-box:trim-both_cap_alphabetic]">
                  {review.comment}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-8 flex items-center gap-2 p-1.5" aria-label={`${review.likes} إعجاب`}>
                  <img src="/icons/review-like.svg" width={16.3254} height={18} alt="" />
                  <span className="h-2.5 flex items-center text-[14px] font-medium leading-none tracking-[-0.408px] text-[#6B6A6A]">
                    ({review.likes})
                  </span>
                </span>
                <span className="w-px h-6.25 bg-[#D7D7D7]" aria-hidden />
                <span className="h-8 flex items-center gap-2 p-1.5" aria-label={`${review.dislikes} عدم إعجاب`}>
                  <img src="/icons/review-dislike.svg" width={16.3254} height={18} alt="" />
                  <span className="h-2.5 flex items-center text-[14px] font-medium leading-none tracking-[-0.408px] text-[#6B6A6A]">
                    ({review.dislikes})
                  </span>
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <DeleteReviewDialog
        open={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
