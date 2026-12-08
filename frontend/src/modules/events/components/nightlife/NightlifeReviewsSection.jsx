import React, { useState } from 'react';
import { Star, ShieldCheck, Flag, Calendar, MessageSquare, CheckCircle2, X } from 'lucide-react';
import { nightlifeService } from '../../services/nightlifeService';
import { useAppStore } from '../../store/appStore';

export function NightlifeReviewsSection({
  title = 'Verified Attendee Reviews',
  averageRating = 0,
  reviewCount = 0,
  ratingBreakdown = {},
  reviews = [],
  onReported
}) {
  const { addToast } = useAppStore();
  const [reportingId, setReportingId] = useState(null);
  const [reportReason, setReportReason] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [photoLightbox, setPhotoLightbox] = useState(null);

  const handleReportSubmit = async (reviewId) => {
    setSubmittingReport(true);
    try {
      await nightlifeService.reportReview(reviewId, reportReason || 'Inappropriate content');
      addToast({
        title: 'Review Reported',
        message: 'Thank you. Our moderation team has flagged this review for inspection.',
        type: 'info'
      });
      setReportingId(null);
      setReportReason('');
      onReported?.();
    } catch (err) {
      addToast({ title: 'Report Failed', message: err.message, type: 'error' });
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <section className="bg-white p-6 sm:p-8 rounded-3xl border border-border/80 shadow-card space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/70">
        <div>
          <h3 className="text-lg font-extrabold text-brandText flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary" />
            <span>{title}</span>
          </h3>
          <p className="text-xs text-brandText-secondary mt-0.5">
            Ratings calculated exclusively from approved, verified-attendee bookings.
          </p>
        </div>

        <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-200/80">
          <div className="flex items-center gap-1">
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
            <span className="text-xl font-black text-brandText">
              {reviewCount > 0 ? Number(averageRating).toFixed(1) : '—'}
            </span>
          </div>
          <div className="text-xs text-brandText-secondary border-l border-amber-200 pl-3">
            <span className="font-bold text-brandText block">{reviewCount} Review{reviewCount === 1 ? '' : 's'}</span>
            <span className="text-[10px]">Verified Attendees</span>
          </div>
        </div>
      </div>

      {/* 5-Star Rating Distribution Bars */}
      {reviewCount > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 p-4 rounded-2xl bg-gray-50 border border-border/70">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = Number(ratingBreakdown?.[star] ?? ratingBreakdown?.[String(star)] ?? reviews.filter((r) => Math.round(r.rating) === star).length);
            const pct = reviewCount > 0 ? Math.round((count / reviewCount) * 100) : 0;
            return (
              <div key={star} className="flex items-center gap-2 text-[11px]">
                <span className="font-bold text-brandText w-7 shrink-0">{star}★</span>
                <div className="flex-1 h-2 rounded-full bg-gray-200 overflow-hidden">
                  <div className="h-full bg-amber-500 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                </div>
                <span className="text-brandText-muted w-6 text-right">{count}</span>
              </div>
            );
          })}
        </div>
      )}

      {reviews.length === 0 ? (
        <div className="py-8 text-center text-xs text-brandText-secondary">
          No verified attendee reviews published yet. Attend an event and share your experience after it ends!
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-5 rounded-2xl bg-gray-50/70 border border-border/70 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-brandText">{rev.reviewerDisplayName}</span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      <ShieldCheck className="w-3 h-3" />
                      Verified attendee
                    </span>
                    {rev.verifiedCheckIn && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[10px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        Checked in
                      </span>
                    )}
                    {rev.edited && (
                      <span className="text-[10px] text-brandText-muted italic">(Edited)</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-brandText-secondary">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-primary" />
                      Attended: <strong className="text-brandText">{rev.eventTitle}</strong> ({rev.eventDate})
                    </span>
                    <span>•</span>
                    <span>Reviewed {rev.reviewDate}</span>
                  </div>
                </div>

                {/* Star Rating */}
                <div className="flex items-center gap-0.5 bg-white px-2.5 py-1 rounded-xl border border-border/80">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-3.5 h-3.5 ${
                        star <= rev.rating ? 'text-amber-500 fill-amber-500' : 'text-gray-300'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Tags */}
              {rev.tags && rev.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {rev.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-0.5 rounded-full bg-white border border-border text-[10px] font-semibold text-brandText-secondary"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Review Text */}
              {rev.reviewText && (
                <p className="text-xs sm:text-sm text-brandText leading-relaxed">{rev.reviewText}</p>
              )}

              {/* Photos */}
              {rev.photos && rev.photos.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {rev.photos.map((src, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setPhotoLightbox(src)}
                      className="rounded-xl overflow-hidden border border-border hover:border-primary transition-colors"
                    >
                      <img
                        src={src}
                        alt="Attendee experience"
                        className="w-20 h-20 object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Report action */}
              <div className="pt-1 flex justify-end">
                {reportingId === rev.id ? (
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <input
                      type="text"
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder="Reason for report..."
                      className="flex-1 sm:w-56 px-2.5 py-1 rounded-lg border border-border text-xs bg-white"
                    />
                    <button
                      type="button"
                      disabled={submittingReport}
                      onClick={() => handleReportSubmit(rev.id)}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                    >
                      Submit
                    </button>
                    <button
                      type="button"
                      onClick={() => setReportingId(null)}
                      className="px-2 py-1 text-[11px] text-brandText-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setReportingId(rev.id)}
                    className="text-[11px] text-brandText-muted hover:text-rose-600 inline-flex items-center gap-1 transition-colors"
                  >
                    <Flag className="w-3 h-3" />
                    <span>Report review</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {photoLightbox && (
        <div
          className="fixed inset-0 z-[150] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPhotoLightbox(null)}
        >
          <div className="relative max-w-2xl w-full bg-black rounded-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setPhotoLightbox(null)}
              aria-label="Close photo preview"
              className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-primary"
            >
              <X className="w-4 h-4" />
            </button>
            <img src={photoLightbox} alt="Review attachment" className="w-full max-h-[75vh] object-contain" />
          </div>
        </div>
      )}
    </section>
  );
}

