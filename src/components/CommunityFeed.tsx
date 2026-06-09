/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Post, Comment, User, Location, PostCategory } from '../types';
import { translations } from '../locales';
import { 
  Heart, MessageCircle, AlertTriangle, Pin, Image as ImageIcon, Send, 
  Trash2, X, Tag, ListFilter, User as UserIcon, ShieldAlert 
} from 'lucide-react';

interface CommunityFeedProps {
  lang: 'vi' | 'en';
  currentUser: User | null;
  locations: Location[];
  onShowToast: (msg: string, type: 'success' | 'error') => void;
}

const CATEGORIES: PostCategory[] = [
  'Food', 'Dormitory', 'Sports', 'Study Areas', 'Transportation', 'Healthcare', 'Campus Life', 'Tips & Tricks'
];

export default function CommunityFeed({ lang, currentUser, locations, onShowToast }: CommunityFeedProps) {
  const t = translations[lang];
  
  // Feed statuses
  const [posts, setPosts] = useState<Post[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<Post[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<PostCategory | 'All'>('All');
  const [commentInput, setCommentInput] = useState<{ [postId: string]: string }>({});
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [postComments, setPostComments] = useState<{ [postId: string]: Comment[] }>({});

  // Posting form state
  const [newPostCaption, setNewPostCaption] = useState('');
  const [newPostCategory, setNewPostCategory] = useState<PostCategory>('Campus Life');
  const [newPostLocationId, setNewPostLocationId] = useState('');
  const [uploadedBase64Images, setUploadedBase64Images] = useState<string[]>([]);
  const [imageDragging, setImageDragging] = useState(false);

  const fetchPosts = () => {
    fetch('/api/posts')
      .then(r => r.json())
      .then(data => {
        // Sort: Approved first; pinned first, then date descending
        const sorted = data.sort((a: Post, b: Post) => {
          if (a.pinned && !b.pinned) return -1;
          if (!a.pinned && b.pinned) return 1;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
        setPosts(sorted);
      });
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  useEffect(() => {
    if (selectedCategory === 'All') {
      setFilteredPosts(posts);
    } else {
      setFilteredPosts(posts.filter(p => p.category === selectedCategory));
    }
  }, [posts, selectedCategory]);

  const loadCommentsForPost = (postId: string) => {
    fetch(`/api/posts/${postId}/comments`)
      .then(r => r.json())
      .then(data => {
        setPostComments(prev => ({ ...prev, [postId]: data }));
      });
  };

  const handleToggleCommentsPanel = (postId: string) => {
    if (activeCommentPostId === postId) {
      setActiveCommentPostId(null);
    } else {
      setActiveCommentPostId(postId);
      loadCommentsForPost(postId);
    }
  };

  // Image Upload helper (transforms into base64 strings)
  const processImageFiles = (files: FileList) => {
    const promises = Array.from(files).map(file => {
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
        reader.readAsDataURL(file);
      });
    });

    Promise.all(promises)
      .then(base64s => {
        setUploadedBase64Images(prev => [...prev, ...base64s]);
        onShowToast(t.photoUploaded, 'success');
      })
      .catch(() => {
        onShowToast('Could not load image file', 'error');
      });
  };

  const handleImageFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processImageFiles(e.target.files);
    }
  };

  const handleImageDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setImageDragging(true);
  };

  const handleImageDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setImageDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processImageFiles(e.dataTransfer.files);
    }
  };

  const clearImageIndex = (index: number) => {
    setUploadedBase64Images(prev => prev.filter((_, idx) => idx !== index));
  };

  // Post Submission
  const handleCreatePostSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onShowToast(t.guestDesc, 'error');
      return;
    }

    if (!newPostCaption.trim() && uploadedBase64Images.length === 0) {
      onShowToast('Please provide some caption or attach photos', 'error');
      return;
    }

    fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        caption: newPostCaption,
        images: uploadedBase64Images,
        locationTagId: newPostLocationId || undefined,
        category: newPostCategory,
        userId: currentUser.id
      })
    })
    .then(r => r.json())
    .then(res => {
      if (res.success) {
        onShowToast(t.postCreated, 'success');
        setNewPostCaption('');
        setNewPostLocationId('');
        setUploadedBase64Images([]);
        fetchPosts();
      } else {
        onShowToast(res.error || 'Failed to publish post', 'error');
      }
    });
  };

  // Interaction handlers
  const handleLikePost = (postId: string) => {
    if (!currentUser) {
      onShowToast(t.guestDesc, 'error');
      return;
    }

    fetch(`/api/posts/${postId}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.id })
    })
    .then(r => r.json())
    .then(() => {
      fetchPosts();
    });
  };

  const handleReportPost = (postId: string) => {
    if (!currentUser) {
      onShowToast(t.guestDesc, 'error');
      return;
    }

    fetch(`/api/posts/${postId}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.id })
    })
    .then(r => r.json())
    .then(res => {
      onShowToast(t.contentReported, 'success');
      fetchPosts();
    });
  };

  const handleAddCommentSubmit = (postId: string) => {
    if (!currentUser) {
      onShowToast(t.guestDesc, 'error');
      return;
    }

    const value = commentInput[postId];
    if (!value || !value.trim()) return;

    fetch('/api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        postId,
        userId: currentUser.id,
        content: value
      })
    })
    .then(r => r.json())
    .then(res => {
      if (res.success) {
        setCommentInput(prev => ({ ...prev, [postId]: '' }));
        onShowToast(t.commentAdded, 'success');
        loadCommentsForPost(postId);
        fetchPosts(); // refresh comment totals
      }
    });
  };

  const handleReportComment = (commentId: string, postId: string) => {
    if (!currentUser) {
      onShowToast(t.guestDesc, 'error');
      return;
    }

    fetch(`/api/comments/${commentId}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.id })
    })
    .then(r => r.json())
    .then(() => {
      onShowToast(t.contentReported, 'success');
      loadCommentsForPost(postId);
    });
  };

  const handleDeleteComment = (commentId: string, postId: string) => {
    if (confirm('Delete this comment? / Bạn muốn xóa bình luận này?')) {
      fetch(`/api/comments/${commentId}`, { method: 'DELETE' })
      .then(r => r.json())
      .then(() => {
        onShowToast(t.commentDeleted, 'success');
        loadCommentsForPost(postId);
        fetchPosts(); // update counts
      });
    }
  };

  const handleDeletePost = (postId: string) => {
    if (confirm('Xác nhận xóa bài viết này? / Delete your post permanently?')) {
      fetch(`/api/posts/${postId}`, { method: 'DELETE' })
      .then(r => r.json())
      .then(() => {
        onShowToast('Post deleted successfully', 'success');
        fetchPosts();
      });
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="social-community-core">
      {/* LEFT COLUMN: Categories selection and new posting tool */}
      <div className="lg:col-span-4 space-y-6">
        {/* Category Filters panel */}
        <div className="glass-panel p-5 rounded-2xl shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-4">
            <ListFilter className="w-4 h-4 text-blue-500" />
            Filter categories
          </span>
          <div className="flex flex-wrap lg:flex-col gap-2">
            <button
              onClick={() => setSelectedCategory('All')}
              className={`px-3 py-2 text-left rounded-xl text-sm font-medium transition-all ${
                selectedCategory === 'All'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-slate-50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              🚀 {t.all}
            </button>
            {CATEGORIES.map(category => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-3 py-2 text-left rounded-xl text-sm font-medium transition-all ${
                  selectedCategory === category
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-slate-50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                📝 {t[`cat_${category.replace(/\s+/g, '')}` as keyof typeof t] || category}
              </button>
            ))}
          </div>
        </div>

        {/* Create Post Widget (only for logged students or admin) */}
        <div className="glass-panel p-5 rounded-2xl shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            {currentUser ? (
              <img src={currentUser.avatar} alt="Current" className="w-10 h-10 rounded-full object-cover ring-2 ring-blue-500/10" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-500"><UserIcon className="w-5 h-5" /></div>
            )}
            <div>
              <p className="font-bold text-sm text-slate-800 dark:text-slate-100">
                {currentUser ? `${currentUser.name} (Student)` : 'Guest Mode'}
              </p>
              <p className="text-xs text-slate-400">Freshman Sharing Hub</p>
            </div>
          </div>

          {currentUser ? (
            <form onSubmit={handleCreatePostSubmit} className="space-y-3">
              <textarea
                rows={3}
                placeholder={t.createPostPlaceholder}
                value={newPostCaption}
                onChange={e => setNewPostCaption(e.target.value)}
                className="w-full text-sm bg-slate-50 dark:bg-slate-800/50 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 border border-slate-200 dark:border-slate-700/60 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              {/* Tagging section */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">{t.selectCategoryLabel}</label>
                  <select
                    value={newPostCategory}
                    onChange={e => setNewPostCategory(e.target.value as any)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-slate-700 dark:text-slate-300 focus:outline-none"
                  >
                    {CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{t[`cat_${cat.replace(/\s+/g, '')}` as keyof typeof t] || cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 font-semibold mb-1">{t.tagLocationLabel}</label>
                  <select
                    value={newPostLocationId}
                    onChange={e => setNewPostLocationId(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-slate-700 dark:text-slate-300 focus:outline-none"
                  >
                    <option value="">-- None --</option>
                    {locations.filter(l => l.approved).map(l => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Drag drop images block */}
              <div 
                onDragOver={handleImageDragOver}
                onDragLeave={() => setImageDragging(false)}
                onDrop={handleImageDrop}
                className={`border-2 border-dashed rounded-xl p-4 text-center transition-all ${
                  imageDragging 
                    ? 'border-blue-500 bg-blue-50/20' 
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-350 bg-slate-50 dark:bg-slate-800/10'
                }`}
              >
                <ImageIcon className="w-6 h-6 mx-auto text-slate-400 mb-1.5" />
                <label className="text-[11px] text-slate-500 cursor-pointer block">
                  <span className="font-semibold text-blue-600 hover:underline">Click to upload photos</span> or drag & drop images
                  <input 
                    type="file" multiple accept="image/*" 
                    onChange={handleImageFileSelect}
                    className="hidden" 
                  />
                </label>
              </div>

              {/* Show uploaded previews */}
              {uploadedBase64Images.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {uploadedBase64Images.map((img, index) => (
                    <div key={index} className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-200">
                      <img src={img} alt="Preview" className="w-full h-full object-cover" />
                      <button 
                        type="button"
                        onClick={() => clearImageIndex(index)}
                        className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 shadow hover:bg-red-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-blue-600 text-white font-bold text-sm py-2.5 rounded-xl shadow-lg shadow-blue-500/10 hover:bg-blue-700 transition flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                {t.post}
              </button>
            </form>
          ) : (
            <div className="text-center py-2">
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">{t.guestDesc}</p>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Posts Listings Grid */}
      <div className="lg:col-span-8 space-y-6" id="community-feed-posts">
        {filteredPosts.length === 0 ? (
          <div className="glass-panel p-12 text-center rounded-2xl">
            <p className="text-slate-400 dark:text-slate-500 text-sm font-medium">{t.emptyFeed}</p>
          </div>
        ) : (
          filteredPosts.map(post => {
            const hasLiked = currentUser && post.likes.includes(currentUser.id);
            const isAuthor = currentUser && post.userId === currentUser.id;
            const isAdmin = currentUser?.role === 'admin';
            const commentsList = postComments[post.id] || [];

            return (
              <div 
                key={post.id} 
                id={`post-card-${post.id}`} 
                className="glass-panel p-6 rounded-2xl shadow-sm space-y-4 hover:shadow-md transition duration-300"
              >
                {/* Post Author / Header context */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img src={post.userAvatar} alt="user" className="w-10 h-10 rounded-full object-cover ring-2 ring-slate-100 dark:ring-slate-800" />
                    <div>
                      <span className="font-extrabold text-slate-800 dark:text-slate-100 hover:underline cursor-pointer block text-sm">
                        {post.username}
                      </span>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1.5 uppercase font-semibold">
                        {new Date(post.createdAt).toLocaleDateString()} 
                        • 
                        <span>{t[`cat_${post.category.replace(/\s+/g, '')}` as keyof typeof t] || post.category}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {post.pinned && (
                      <span className="bg-orange-50 text-orange-600 dark:bg-orange-950/20 dark:text-orange-400 text-xs font-extrabold px-3 py-1 rounded-full flex items-center gap-1">
                        <Pin className="w-3 h-3" fill="currentColor" /> Pin
                      </span>
                    )}

                    {(isAuthor || isAdmin) && (
                      <button 
                        onClick={() => handleDeletePost(post.id)}
                        className="text-red-500 p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
                        title="Delete Post"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Caption Description */}
                <p className="text-slate-700 dark:text-slate-400 text-sm whitespace-pre-wrap leading-relaxed">
                  {post.caption}
                </p>

                {/* Tagged spot highlight */}
                {post.locationTagName && (
                  <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300 px-3 py-2 rounded-xl text-xs font-semibold w-fit">
                    <Tag className="w-3.5 h-3.5 text-blue-500" />
                    {post.locationTagName}
                  </div>
                )}

                {/* Display grid of photos */}
                {post.images && post.images.length > 0 && (
                  <div className={`grid gap-2 rounded-xl overflow-hidden ${
                    post.images.length === 1 ? 'grid-cols-1' : post.images.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                  }`}>
                    {post.images.map((img, i) => (
                      <img 
                        key={i} 
                        src={img} 
                        alt="Shared Spot" 
                        className="w-full max-h-96 object-cover hover:scale-105 transition-transform duration-300 cursor-pointer" 
                      />
                    ))}
                  </div>
                )}

                {/* Post Footer Actions panel (Like, Comment, Report) */}
                <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 pt-3">
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={() => handleLikePost(post.id)}
                      className={`flex items-center gap-1.5 text-xs font-bold transition-colors ${
                        hasLiked ? 'text-red-500' : 'text-slate-500 hover:text-red-500'
                      }`}
                    >
                      <Heart className="w-4 h-4" fill={hasLiked ? 'currentColor' : 'none'} />
                      {post.likes.length} {t.likesCount}
                    </button>

                    <button 
                      onClick={() => handleToggleCommentsPanel(post.id)}
                      className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-blue-500 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {postComments[post.id]?.length || 0} {t.commentsCount}
                    </button>
                  </div>

                  <button 
                    onClick={() => handleReportPost(post.id)}
                    className="flex items-center gap-1 text-slate-400 hover:text-red-500 text-xs font-medium"
                    title={t.report}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Report</span>
                  </button>
                </div>

                {/* ACTIVE COMMENTS SECTION */}
                {activeCommentPostId === post.id && (
                  <div className="bg-slate-50 dark:bg-slate-900/40 p-4 rounded-xl space-y-3 border-t border-slate-100 dark:border-slate-800/60 animate-fadeIn" id={`comments-column-${post.id}`}>
                    <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                      {commentsList.map(comment => {
                        const isCmtAuthor = currentUser && comment.userId === currentUser.id;
                        return (
                          <div key={comment.id} className="flex gap-2.5 text-xs items-start bg-white dark:bg-slate-900 p-2.5 rounded-lg shadow-sm">
                            <img src={comment.userAvatar} alt="commenter" className="w-7 h-7 rounded-full object-cover shrink-0" />
                            <div className="flex-1 space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-700 dark:text-slate-300">@{comment.username}</span>
                                <span className="text-[9px] text-slate-400">{new Date(comment.createdAt).toLocaleDateString()}</span>
                              </div>
                              <p className="text-slate-600 dark:text-slate-400">{comment.content}</p>
                            </div>
                            
                            {/* Comment tools */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button 
                                onClick={() => handleReportComment(comment.id, post.id)}
                                className="p-1 text-slate-400 hover:text-red-500"
                                title="Report comment"
                              >
                                <AlertTriangle className="w-3 h-3" />
                              </button>
                              {(isCmtAuthor || isAdmin) && (
                                <button 
                                  onClick={() => handleDeleteComment(comment.id, post.id)}
                                  className="p-1 text-red-500"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Write comment field */}
                    <div className="flex gap-2">
                      <input 
                        type="text"
                        placeholder={t.addCommentPlaceholder}
                        value={commentInput[post.id] || ''}
                        onChange={e => setCommentInput(prev => ({ ...prev, [post.id]: e.target.value }))}
                        onKeyDown={e => { if (e.key === 'Enter') handleAddCommentSubmit(post.id); }}
                        className="flex-1 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 rounded-xl px-3 py-1.5 focus:outline-none"
                      />
                      <button 
                        onClick={() => handleAddCommentSubmit(post.id)}
                        className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-3 py-1.5 flex items-center justify-center shadow-md shadow-blue-500/10"
                      >
                        <Send className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
