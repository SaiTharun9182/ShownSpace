import React, { useState, useEffect } from 'react';
import { Star, Upload, X, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { Modal } from '../common/Modal';
import { nightlifeService } from '../../services/nightlifeService';
import { useAppStore } from '../../store/appStore';

const FEEDBACK_TAGS = [
  'Music',
  'Atmosphere',
  'Staff',
  'Entry Experience',
  'Venue Facilities'
];

export function RateExperienceModal({ isOpen, onClose, booking, onSubmitted }) {
  const { authUser, setDemoAuthModalOpen, addToast } = useAppStore();

  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState([]);
  const [reviewText, setReviewText] = useState('');
  const [photos, setPhotos] = useState([]);
  const [loadingEligibility, setLoadingEligibility] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!isOpen || !booking?.bookingReference) return;
    setErrorMsg('');
    setSuccessMsg('');

    if (booking.existingReview) {
      setRating(booking.existingReview.rating || 5);
      setReviewText(booking.existingReview.reviewText || '');
      setSelectedTags([]);
      setPhotos([]);
    } else {
      setRating(5);
      setReviewText('');
      setSelectedTags([]);
      setPhotos([]);
    }

    if (authUser?.token) {
      setLoadingEligibility(true);
      nightlifeService.checkReviewEligibility(booking.bookingReference)
        .then((res) => {
          if (res.existingReview) {
            setRating(res.existingReview.rating || 5);
            setSelectedTags(res.existingReview.tags || []);
            setReviewText(res.existingReview.reviewText || '');
            setPhotos(res.existingReview.photos || []);
          }
          if (!res.eligible) {
            setErrorMsg('This booking is not eligible for review until the event ends in the venue timezone.');
          }
        })
        .catch((err) => {
          setErrorMsg(err.message);
        })
        .finally(() => setLoadingEligibility(false));
    }
  }, [isOpen, booking?.bookingReference, authUser?.token]);

  const toggleTag = (tag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (photos.length + files.length > 3) {
      setErrorMsg('You can attach up to 3 photos.');
      return;
    }
    files.forEach((file) => {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setErrorMsg('Only JPEG, PNG, and WebP images are supported.');
        return;
      }
      if (file.size > 1_200_000) {
        setErrorMsg('Each image must be under 1.2 MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPhotos((prev) => [...prev, reader.result].slice(0, 3));
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!authUser?.token) {
      setDemoAuthModalOpen(true);
      return;
    }
    if (rating < 1 || rating > 5) {
      setErrorMsg('Please select a star rating between 1 and 5.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      const saved = await nightlifeService.submitReview(booking.bookingReference, {
        rating,
        tags: selectedTags,
        reviewText,
        photos
      });
      setSuccessMsg('Thank you! Your verified attendee review has been published.');
      addToast({
        title: 'Review Submitted',
        message: `You rated ${booking.eventTitle} ${rating}/5 stars.`,
        type: 'success'
      });
      onSubmitted?.(saved);
      setTimeout(() => {
        onClose();
      }, 900);
    } catch (err) {
      setErrorMsg(err.message || 'Could not save review');
    } finally {
      setSubmitting(false);
    }
  };

  if (!booking) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={booking.existingReview ? 'Edit Your Experience Review' : 'Rate Your Experience'}
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3.5 rounded-2xl bg-gray-50 border border-border text-xs">
          <p className="font-extrabold text-brandText">{booking.eventTitle}</p>
          <p className="text-brandText-secondary mt-0.5">
            {booking.venue} • {booking.eventDate}
          </p>
        </div>

        {!authUser?.token && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-2">
            <span>Sign in to verify booking ownership and submit your review.</span>
            <button
              type="button"
              onClick={() => setDemoAuthModalOpen(true)}
              className="px-3 py-1 rounded-lg bg-primary text-white font-bold flex-shrink-0"
            >
              Sign In
            </button>
          </div>
        )}

        {loadingEligibility ? (
          <div className="py-6 text-center text-xs text-brandText-secondary">
            <Loader2 className="w-5 h-5 animate-spin text-primary mx-auto mb-1" />
            Checking review eligibility...
          </div>
        ) : (
          <>
            {/* Star Rating */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-brandText block">Overall Rating *</label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 transition-transform hover:scale-110 focus:outline-none"
                    aria-label={`${star} star`}
                  >
                    <Star
                      className={`w-7 h-7 ${
                        star <= rating ? 'text-amber-500 fill-amber-500' : 'text-gray-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="text-xs font-bold text-brandText ml-2">{rating} / 5</span>
              </div>
            </div>

            {/* Optional Feedback Tags */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-brandText block">What stood out? (Optional)</label>
              <div className="flex flex-wrap gap-1.5">
                {FEEDBACK_TAGS.map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-primary text-white border-primary'
                          : 'bg-white text-brandText-secondary border-border hover:border-gray-300'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Written Review */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-brandText block">Written Review (Optional)</label>
              <textarea
                rows={3}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Share how the music, atmosphere, entry, and venue hospitality were..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs text-brandText focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {/* Optional Photo Upload */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-brandText block">Photos (Optional, max 3 JPEG/PNG/WebP)</label>
              <div className="flex flex-wrap items-center gap-2">
                {photos.map((src, idx) => (
                  <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-border">
                    <img src={src} alt="Upload preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                {photos.length < 3 && (
                  <label className="w-16 h-16 rounded-xl border-2 border-dashed border-border hover:border-primary flex flex-col items-center justify-center text-brandText-muted hover:text-primary cursor-pointer transition-colors">
                    <Upload className="w-4 h-4" />
                    <span className="text-[9px] font-bold mt-0.5">Add</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl bg-gray-100 text-xs font-bold text-brandText hover:bg-gray-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !authUser?.token}
                className="flex-1 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : booking.existingReview ? 'Update Review' : 'Submit Review'}
              </button>
            </div>
          </>
        )}
      </form>
    </Modal>
  );
}

