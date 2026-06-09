/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Location, Review, User } from '../types';
import { translations } from '../locales';
import { 
  Star, MapPin, Clock, Compass, ExternalLink, MessageSquare, Send, 
  ArrowLeft, CheckCheck, Smile 
} from 'lucide-react';

interface LocationDetailsProps {
  lang: 'vi' | 'en';
  location: Location;
  currentUser: User | null;
  onBackList: () => void;
  onShowToast: (msg: string, type: 'success' | 'error') => void;
  onRefreshLocations: () => void;
}

export default function LocationDetails({ 
  lang, location, currentUser, onBackList, onShowToast, onRefreshLocations 
}: LocationDetailsProps) {
  const t = translations[lang];
  const [reviewsList, setReviewsList] = useState<Review[]>([]);
  const [newRating, setNewRating] = useState(5);
  const [newReviewText, setNewReviewText] = useState('');

  const fetchReviews = () => {
    fetch('/api/reviews')
      .then(r => r.json())
      .then((data: Review[]) => {
        setReviewsList(data.filter(r => r.locationId === location.id));
      });
  };

  useEffect(() => {
    fetchReviews();
  }, [location.id]);

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onShowToast(t.guestDesc, 'error');
      return;
    }

    if (!newReviewText.trim()) {
      onShowToast('Please type some review comments first!', 'error');
      return;
    }

    fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        locationId: location.id,
        userId: currentUser.id,
        rating: newRating,
        comment: newReviewText
      })
    })
    .then(r => r.json())
    .then(res => {
      if (res.success) {
        onShowToast('Thank you for rating this location!', 'success');
        setNewReviewText('');
        setNewRating(5);
        fetchReviews();
        onRefreshLocations(); // Reload stats in parent Component
      }
    });
  };

  return (
    <div className="space-y-6" id={`location-details-${location.id}`}>
      {/* Return to Map button */}
      <button 
        onClick={onBackList}
        className="flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600 transition-colors bg-white dark:bg-slate-800 px-4 py-2 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800"
      >
        <ArrowLeft className="w-4 h-4" />
        Return to Campus Maps Catalog
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* LEFT COLUMN: Main info page, map representation */}
        <div className="lg:col-span-7 space-y-6">
          <div className="glass-panel rounded-2xl overflow-hidden shadow-sm">
            {/* Primary spotlight photo */}
            <div className="relative h-64 sm:h-80 w-full bg-slate-100 dark:bg-slate-800">
              <img 
                src={location.photos[0] || 'https://images.unsplash.com/photo-1541252260730-0412e8e2108e?auto=format&fit=crop&q=80&w=800'} 
                alt={location.name} 
                className="w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4 bg-blue-600 text-white font-bold text-xs uppercase px-3 py-1.5 rounded-full shadow-lg">
                {location.category}
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <h1 className="text-2xl font-black text-slate-800 dark:text-white leading-tight">
                  {location.name}
                </h1>
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex text-yellow-500">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star 
                        key={s} 
                        className="w-4 h-4" 
                        fill={s <= Math.round(location.rating) ? 'currentColor' : 'none'} 
                      />
                    ))}
                  </div>
                  <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    {location.rating || 'No ratings'}
                  </span>
                  <span className="text-xs text-slate-400">
                    ({location.numRatings} written reviews)
                  </span>
                </div>
              </div>

              {/* Descriptive Paragraphs */}
              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">MÔ TẢ tiếng việt</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400 font-medium leading-relaxed mt-1">
                    {location.descriptionVi}
                  </p>
                </div>
                <div className="border-l-2 border-slate-300 pl-4 py-1 dark:border-slate-700">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ENGLISH DESCRIPTION</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400 italic leading-relaxed mt-1">
                    {location.descriptionEn}
                  </p>
                </div>
              </div>

              {/* Specs parameters lists */}
              <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-105">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Address / Vị trí</p>
                    <p className="text-sm text-slate-700 dark:text-slate-400">{location.address}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Operating hours</p>
                    <p className="text-xs text-slate-700 dark:text-slate-400">
                      <b>VI:</b> {location.openingHoursVi}<br/>
                      <b>EN:</b> {location.openingHoursEn}
                    </p>
                  </div>
                </div>
              </div>

              {/* Google maps direction triggers */}
              <div className="pt-4 flex gap-3">
                <a 
                  href={location.googleMapsLink} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm py-3 px-4 rounded-xl text-center shadow-lg hover:shadow-blue-500/20 transition flex items-center justify-center gap-2"
                >
                  <Compass className="w-4 h-4" />
                  {t.getDirections} (Google maps)
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* SIMULATED EMBEDDED MAP CANVAS */}
          <div className="glass-panel p-4 rounded-2xl shadow-sm text-center">
            <p className="text-xs font-bold text-slate-500 uppercase mb-3 flex items-center justify-center gap-1.5">
              <Compass className="w-4 h-4 text-blue-500" />
              Bản đồ định vị vệ tinh / Satellite Grid
            </p>
            <div className="h-64 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden relative flex items-center justify-center">
              {/* Complex visual layout representing a real map block */}
              <div className="absolute inset-0 opacity-25 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]" />
              <div className="absolute inset-0 bg-gradient-to-tr from-slate-200/40 via-blue-50/10 to-emerald-50/20 pointer-events-none" />
              
              <div className="text-center space-y-2 z-10 p-6">
                <MapPin className="w-10 h-10 text-red-500 mx-auto animate-bounce" />
                <p className="font-bold text-sm text-slate-800 dark:text-white">{location.name}</p>
                <p className="text-xs text-slate-400 leading-tight max-w-sm">{location.address}</p>
                <div className="pt-2">
                  <span className="text-[11px] bg-slate-200/50 dark:bg-slate-800 text-slate-500 px-3 py-1 rounded-full font-bold">
                    GPS Link: {location.googleMapsLink.substring(0, 32)}...
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Reviews Feed and rating submit form */}
        <div className="lg:col-span-5 space-y-6">
          {/* Write review widget */}
          <div className="glass-panel p-5 rounded-2xl shadow-sm">
            <h3 className="font-bold text-slate-800 dark:text-white text-lg flex items-center gap-2 mb-4">
              <Smile className="w-5 h-5 text-yellow-500" />
              {t.writeReview}
            </h3>

            {currentUser ? (
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">Chọn số sao / Star Rating</label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setNewRating(star)}
                        className={`p-1 text-yellow-500 transition-all ${newRating >= star ? 'scale-110' : 'opacity-40 hover:opacity-72'}`}
                      >
                        <Star className="w-8 h-8" fill={newRating >= star ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">Nội dung nhận xét / Feedback comments</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Món ăn ngon, khuôn viên đỗ xe rộng rãi..."
                    value={newReviewText}
                    onChange={e => setNewReviewText(e.target.value)}
                    className="w-full text-sm bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700/60 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 text-white font-bold text-xs py-2.5 rounded-xl shadow-lg hover:bg-blue-700 transition uppercase flex items-center justify-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  Submit rating
                </button>
              </form>
            ) : (
              <div className="text-center py-4 bg-slate-50 dark:bg-slate-900/40 rounded-xl">
                <p className="text-xs text-slate-400 leading-relaxed px-4">{t.guestDesc}</p>
              </div>
            )}
          </div>

          {/* User Reviews Feed lists */}
          <div className="glass-panel p-5 rounded-2xl shadow-sm space-y-4">
            <h3 className="font-bold text-slate-800 dark:text-white text-lg flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-blue-500" />
              Bình luận cộng đồng ({reviewsList.length})
            </h3>

            <div className="space-y-4 max-h-[360px] overflow-y-auto pr-1">
              {reviewsList.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs">
                  Chưa có nhận xét nào. Hãy trở thành người đầu tiên đánh giá!
                </div>
              ) : (
                reviewsList.map(item => (
                  <div key={item.id} className="p-3 bg-slate-100/40 dark:bg-slate-800/20 rounded-xl space-y-2 border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <img src={item.userAvatar} alt="avatar" className="w-7 h-7 rounded-full object-cover shadow-sm" />
                        <div>
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">@{item.username}</p>
                          <p className="text-[9px] text-slate-400">{new Date(item.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="flex text-yellow-500 shrink-0">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star 
                            key={s} 
                            className="w-3 h-3" 
                            fill={s <= item.rating ? 'currentColor' : 'none'} 
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400 text-xs font-medium leading-relaxed italic pl-1">
                      "{item.comment}"
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
