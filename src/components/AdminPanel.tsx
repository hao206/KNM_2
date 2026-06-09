/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  User, Location, Post, Comment, Announcement, FAQ, SystemStats, AnalyticsData 
} from '../types';
import { translations } from '../locales';
import { 
  Users, FileText, MessageSquare, AlertTriangle, MapPin, Megaphone, HelpCircle, 
  Trash2, ShieldCheck, Pin, Star, CheckCheck, XOctagon, Plus, BarChart2 
} from 'lucide-react';

interface AdminPanelProps {
  lang: 'vi' | 'en';
  currentUser: User | null;
  onShowToast: (msg: string, type: 'success' | 'error') => void;
}

export default function AdminPanel({ lang, currentUser, onShowToast }: AdminPanelProps) {
  const t = translations[lang];
  const [activeTab, setActiveTab] = useState<'stats' | 'users' | 'posts' | 'comments' | 'locations' | 'announcements' | 'faqs'>('stats');
  
  // States
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [postsList, setPostsList] = useState<Post[]>([]);
  const [commentsList, setCommentsList] = useState<Comment[]>([]);
  const [locationsList, setLocationsList] = useState<Location[]>([]);
  const [announcementsList, setAnnouncementsList] = useState<Announcement[]>([]);
  const [faqsList, setFaqsList] = useState<FAQ[]>([]);

  // Form states
  const [newLocation, setNewLocation] = useState({
    name: '', category: 'Food & Dining', address: '', 
    descriptionVi: '', descriptionEn: '', openingHoursVi: '', openingHoursEn: '', 
    googleMapsLink: '', photoUrl: ''
  });
  const [newAnnouncement, setNewAnnouncement] = useState({
    titleVi: '', titleEn: '', contentVi: '', contentEn: '', pinned: false
  });
  const [newFaq, setNewFaq] = useState({
    questionVi: '', questionEn: '', answerVi: '', answerEn: '', category: 'First Day'
  });

  const fetchStatsAndAnalytics = () => {
    fetch('/api/admin/stats').then(r => r.json()).then(setStats);
    fetch('/api/admin/analytics').then(r => r.json()).then(setAnalytics);
  };

  const fetchAllData = () => {
    fetchStatsAndAnalytics();
    fetch('/api/users').then(r => r.json()).then(setUsersList);
    fetch('/api/posts').then(r => r.json()).then(setPostsList);
    fetch('/api/locations').then(r => r.json()).then(setLocationsList);
    fetch('/api/announcements').then(r => r.json()).then(setAnnouncementsList);
    fetch('/api/faqs').then(r => r.json()).then(setFaqsList);
    fetch('/api/comments').then(r => r.json()).then(setCommentsList);
  };

  useEffect(() => {
    if (currentUser?.role === 'admin') {
      fetchAllData();
    }
  }, [currentUser]);

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="p-8 text-center glass-panel rounded-2xl max-w-lg mx-auto border border-red-200 my-12" id="unauth-error">
        <XOctagon className="w-16 h-16 text-red-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold mb-2 text-slate-800 dark:text-slate-100">{t.notAuthorized}</h2>
        <p className="text-slate-500 dark:text-slate-400">Please authenticate with an administrator account to view internal resources.</p>
      </div>
    );
  }

  // Action methods
  const handleUserBanToggle = (userId: string, isCurrentlyBanned: boolean) => {
    fetch(`/api/users/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ banned: !isCurrentlyBanned })
    })
    .then(r => r.json())
    .then(() => {
      onShowToast(isCurrentlyBanned ? 'User account restored / Đã mở khóa tài khoản' : 'User account suspended / Đã khóa tài khoản', 'success');
      fetchAllData();
    });
  };

  const handleUserRoleToggle = (userId: string, currentRole: string) => {
    const nextRole = currentRole === 'admin' ? 'student' : 'admin';
    fetch(`/api/users/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: nextRole })
    })
    .then(r => r.json())
    .then(() => {
      onShowToast('User privilege updated / Đã cập nhật quyền hạn', 'success');
      fetchAllData();
    });
  };

  const handleDeleteUser = (userId: string) => {
    if (confirm('Delete this user permanently and all associated data / Xác nhận xóa người dùng?')) {
      fetch(`/api/users/${userId}`, { method: 'DELETE' })
      .then(r => r.json())
      .then(() => {
        onShowToast('User database record dropped', 'success');
        fetchAllData();
      });
    }
  };

  const handlePostApproveToggle = (postId: string, currentStatus: boolean) => {
    fetch(`/api/posts/${postId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approved: !currentStatus })
    })
    .then(r => r.json())
    .then(() => {
      onShowToast('Post approval status updated', 'success');
      fetchAllData();
    });
  };

  const handlePostPinToggle = (postId: string, currentPin: boolean) => {
    fetch(`/api/posts/${postId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pinned: !currentPin })
    })
    .then(r => r.json())
    .then(() => {
      onShowToast(currentPin ? 'Post unpinned successfully' : 'Post pinned to primary banner', 'success');
      fetchAllData();
    });
  };

  const handleDeletePost = (postId: string) => {
    if (confirm('Delete post permanently / Xác nhận xóa bài viết?')) {
      fetch(`/api/posts/${postId}`, { method: 'DELETE' })
      .then(r => r.json())
      .then(() => {
        onShowToast('Post removed successfully', 'success');
        fetchAllData();
      });
    }
  };

  const handleLocationApproveToggle = (locId: string, currentStatus: boolean) => {
    fetch(`/api/locations/${locId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approved: !currentStatus })
    })
    .then(r => r.json())
    .then(() => {
      onShowToast(currentStatus ? 'Location unapproved/hidden' : 'Location approved and made live!', 'success');
      fetchAllData();
    });
  };

  const handleDeleteLocation = (locId: string) => {
    if (confirm('Delete this location permanently from catalog / Xác nhận xóa địa điểm?')) {
      fetch(`/api/locations/${locId}`, { method: 'DELETE' })
      .then(r => r.json())
      .then(() => {
        onShowToast('Location removed', 'success');
        fetchAllData();
      });
    }
  };

  const handleCreateLocation = (e: React.FormEvent) => {
    e.preventDefault();
    const { name, category, address, descriptionVi, descriptionEn, openingHoursVi, openingHoursEn, googleMapsLink, photoUrl } = newLocation;
    if (!name || !category || !address || !descriptionVi || !descriptionEn) {
      onShowToast(t.fillAllFields, 'error');
      return;
    }

    fetch('/api/locations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name, category, address, descriptionVi, descriptionEn,
        openingHoursVi, openingHoursEn,
        photos: photoUrl ? [photoUrl] : [],
        googleMapsLink,
        approved: true // Admins add locations as pre-approved
      })
    })
    .then(r => r.json())
    .then(() => {
      onShowToast('Location successfully added to database!', 'success');
      setNewLocation({
        name: '', category: 'Food & Dining', address: '', 
        descriptionVi: '', descriptionEn: '', openingHoursVi: '', openingHoursEn: '', 
        googleMapsLink: '', photoUrl: ''
      });
      fetchAllData();
    });
  };

  const handleCreateAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    const { titleVi, titleEn, contentVi, contentEn, pinned } = newAnnouncement;
    if (!titleVi || !titleEn || !contentVi || !contentEn) {
      onShowToast(t.bilingualTitleAlert, 'error');
      return;
    }

    fetch('/api/announcements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titleVi, titleEn, contentVi, contentEn, pinned })
    })
    .then(r => r.json())
    .then(() => {
      onShowToast('Campus News published successfully', 'success');
      setNewAnnouncement({ titleVi: '', titleEn: '', contentVi: '', contentEn: '', pinned: false });
      fetchAllData();
    });
  };

  const handleDeleteAnnouncement = (id: string) => {
    fetch(`/api/announcements/${id}`, { method: 'DELETE' })
    .then(r => r.json())
    .then(() => {
      onShowToast('Announcement removed', 'success');
      fetchAllData();
    });
  };

  const handleCreateFaq = (e: React.FormEvent) => {
    e.preventDefault();
    const { questionVi, questionEn, answerVi, answerEn, category } = newFaq;
    if (!questionVi || !questionEn || !answerVi || !answerEn) {
      onShowToast(t.fillAllFields, 'error');
      return;
    }

    fetch('/api/faqs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionVi, questionEn, answerVi, answerEn, category })
    })
    .then(r => r.json())
    .then(() => {
      onShowToast('FAQ added bilingually', 'success');
      setNewFaq({ questionVi: '', questionEn: '', answerVi: '', answerEn: '', category: 'First Day' });
      fetchAllData();
    });
  };

  const handleDeleteFaq = (id: string) => {
    fetch(`/api/faqs/${id}`, { method: 'DELETE' })
    .then(r => r.json())
    .then(() => {
      onShowToast('FAQ removed', 'success');
      fetchAllData();
    });
  };

  // Helper arrays for simple chart render
  const maxActivityValue = analytics?.userActivityStats?.reduce((m, d) => Math.max(m, d.loginCount), 1) || 10;

  return (
    <div className="space-y-8" id="admin-dashboard-container">
      {/* Header and Quick Selector */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-white flex items-center gap-3">
            <ShieldCheck className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            {t.adminPanel}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            System administration console. Manage student content and database properties.
          </p>
        </div>
        
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'stats', label: t.adminStats, icon: BarChart2 },
            { id: 'users', label: t.userManagement, icon: Users },
            { id: 'posts', label: t.postModeration, icon: FileText },
            { id: 'locations', label: t.locationManagement, icon: MapPin },
            { id: 'announcements', label: t.announcementManagement, icon: Megaphone },
            { id: 'faqs', label: t.faqManagement, icon: HelpCircle }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                id={`admin-btn-${tab.id}`}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* STATS OVERVIEW TAB */}
      {activeTab === 'stats' && stats && (
        <div className="space-y-8" id="admin-stats-tab">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: t.totalUsers, value: stats.totalUsers, icon: Users, color: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400' },
              { label: t.totalPosts, value: stats.totalPosts, icon: FileText, color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/20 dark:text-indigo-400' },
              { label: t.totalLocations, value: stats.totalLocations, icon: MapPin, color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400' },
              { label: t.reportedContent, value: stats.reportedContent, icon: AlertTriangle, color: stats.reportedContent > 0 ? 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 animate-pulse' : 'bg-slate-50 text-slate-500 dark:bg-slate-800 dark:text-slate-400' }
            ].map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className="glass-panel p-5 rounded-2xl flex items-center justify-between shadow-sm">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest">{stat.label}</p>
                    <p className="text-3xl font-bold text-slate-800 dark:text-white mt-1.5">{stat.value}</p>
                  </div>
                  <div className={`p-3 rounded-xl ${stat.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Graphical Analytics Section */}
          {analytics && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Custom SVG line chart for login trends */}
              <div className="glass-panel p-6 rounded-2xl shadow-sm">
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-4">
                  <BarChart2 className="w-5 h-5 text-blue-500" />
                  Active Users Logins Trend (Past Week)
                </span>
                
                <div className="h-64 flex items-end gap-3 pt-6 border-b border-l border-slate-200 dark:border-slate-800 px-4">
                  {analytics.userActivityStats.map((day, idx) => {
                    const heightPercent = (day.loginCount / maxActivityValue) * 80 + 10;
                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer h-full justify-end">
                        <div className="relative w-full flex justify-center">
                          {/* Value tooltip */}
                          <div className="absolute -top-10 bg-slate-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
                            {day.loginCount} Logins & {day.postsCreated} Posts
                          </div>
                          
                          <div 
                            className="w-full bg-gradient-to-t from-blue-500 via-blue-400 to-sky-300 dark:from-blue-600 dark:via-blue-500 dark:to-sky-400 rounded-t-lg transition-all duration-500 hover:brightness-110" 
                            style={{ height: `${heightPercent}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono tracking-tighter shrink-0 mt-1 uppercase">
                          {day.date.substring(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-center gap-4 mt-4 text-xs font-medium text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 bg-blue-500 rounded-full" />
                    Daily Active Session Hits
                  </div>
                </div>
              </div>

              {/* Top lists grids */}
              <div className="glass-panel p-6 rounded-2xl shadow-sm space-y-6">
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2 mb-3">
                    <Star className="w-4 h-4 text-yellow-500" fill="currentColor" />
                    {t.ratedLocations}
                  </h3>
                  <div className="space-y-2">
                    {analytics.mostRatedLocations.map((loc, i) => (
                      <div key={i} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40">
                        <div>
                          <p className="font-semibold text-slate-700 dark:text-slate-200">{loc.name}</p>
                          <p className="text-[10px] text-slate-400">{loc.category}</p>
                        </div>
                        <div className="flex items-center gap-1.5 bg-yellow-50 dark:bg-yellow-900/10 text-yellow-700 dark:text-yellow-400 px-2.5 py-1 rounded-lg font-bold">
                          {loc.rating} <Star className="w-3 h-3" fill="currentColor" /> ({loc.count})
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2 mb-3">
                    <Users className="w-4 h-4 text-emerald-500" />
                    {t.activeUsers}
                  </h3>
                  <div className="space-y-2">
                    {analytics.mostActiveUsers.map((usr, i) => (
                      <div key={i} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40">
                        <span className="font-semibold text-slate-700 dark:text-slate-300 cursor-pointer hover:underline">@{usr.username}</span>
                        <span className="text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2.5 py-1 rounded-lg">
                          {usr.postCount} posts • {usr.reviewCount} reviews
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* USER MANAGEMENT TAB */}
      {activeTab === 'users' && (
        <div className="glass-panel p-6 rounded-2xl shadow-sm" id="admin-users-tab">
          <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-4">{t.userManagement}</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-xs tracking-wider">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {usersList.map(usr => (
                  <tr key={usr.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10">
                    <td className="py-3 px-4 flex items-center gap-3">
                      <img src={usr.avatar} alt="avatar" className="w-9 h-9 rounded-full object-cover shadow-sm ring-1 ring-slate-100 dark:ring-slate-800" />
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-200">{usr.name}</p>
                        <p className="text-xs text-slate-400">@{usr.username}</p>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{usr.email}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${
                        usr.role === 'admin' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/20 dark:text-purple-400' : 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400'
                      }`}>
                        {usr.role.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${
                        usr.banned ? 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400' : 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400'
                      }`}>
                        {usr.banned ? 'Suspended' : 'Active'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button 
                        onClick={() => handleUserRoleToggle(usr.id, usr.role)}
                        className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-500 hover:text-purple-600 transition-colors"
                        title="Toggle Admin Privilege"
                        disabled={usr.id === 'usr_admin'}
                      >
                        <ShieldCheck className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleUserBanToggle(usr.id, usr.banned)}
                        className={`p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors ${
                          usr.banned ? 'text-green-600' : 'text-orange-500'
                        }`}
                        title={usr.banned ? 'Activate' : 'Suspend'}
                        disabled={usr.id === 'usr_admin'}
                      >
                        <AlertTriangle className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDeleteUser(usr.id)}
                        className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-red-500 transition-colors"
                        title="Delete Permanently"
                        disabled={usr.id === 'usr_admin'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* POST MODERATION TAB */}
      {activeTab === 'posts' && (
        <div className="glass-panel p-6 rounded-2xl shadow-sm" id="admin-posts-tab">
          <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-4">{t.postModeration}</h2>
          <div className="space-y-4">
            {postsList.length === 0 ? (
              <p className="text-center py-12 text-slate-400">No student post items.</p>
            ) : (
              postsList.map(post => {
                const isReported = post.reports && post.reports.length > 0;
                return (
                  <div key={post.id} className={`p-4 rounded-xl border ${
                    isReported ? 'border-red-200 bg-red-50/20 dark:border-red-900/10' : 'border-slate-100 dark:border-slate-800'
                  } flex flex-col md:flex-row md:items-center justify-between gap-4`}>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-700 dark:text-slate-300">@{post.username}</span>
                        <span className="text-xs text-slate-400">{new Date(post.createdAt).toLocaleDateString()}</span>
                        <span className="bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-500 px-2 py-0.5 rounded font-bold uppercase">{post.category}</span>
                        {post.pinned && <span className="bg-orange-100 text-orange-700 px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1"><Pin className="w-3 h-3" /> Pinned</span>}
                      </div>
                      <p className="text-slate-600 dark:text-slate-400 text-sm line-clamp-2">{post.caption}</p>
                      {isReported && (
                        <p className="text-red-500 font-semibold text-xs flex items-center gap-1">
                          <AlertTriangle className="w-4 h-4" /> Flagged: Reported by {post.reports.length} user(s)
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button 
                        onClick={() => handlePostApproveToggle(post.id, post.approved)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          post.approved ? 'bg-green-50 text-green-700 hover:bg-green-100' : 'bg-orange-50 text-orange-700 hover:bg-orange-100'
                        }`}
                      >
                        {post.approved ? 'Approved ✓' : 'Suspended 🚫'}
                      </button>
                      <button 
                        onClick={() => handlePostPinToggle(post.id, post.pinned)}
                        className={`p-1.5 rounded-lg hover:bg-slate-100 ${post.pinned ? 'text-orange-500' : 'text-slate-400'}`}
                        title="Toggle Pin"
                      >
                        <Pin className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDeletePost(post.id)}
                        className="p-1.5 rounded-lg bg-red-50 text-red-500 hover:bg-red-100"
                        title="Remove"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* COMMENTS MODERATION TAB */}
      {activeTab === 'comments' && (
        <div className="glass-panel p-6 rounded-2xl shadow-sm" id="admin-comments-tab">
          <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-4">Comment Moderation</h2>
          {commentsList.length === 0 ? (
            <p className="text-center py-12 text-slate-400">No comments available yet.</p>
          ) : (
            <div className="space-y-4">
              {commentsList.map(comment => {
                const reported = comment.reports && comment.reports.length > 0;
                return (
                  <div key={comment.id} className={`p-4 rounded-2xl border ${reported ? 'border-red-200 bg-red-50/20 dark:border-red-900/10' : 'border-slate-200 dark:border-slate-800/80'} shadow-sm`}> 
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img src={comment.userAvatar} alt={comment.username} className="w-10 h-10 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700" />
                        <div>
                          <p className="font-semibold text-slate-800 dark:text-slate-100">@{comment.username}</p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">{new Date(comment.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 text-[10px] rounded-full font-bold ${reported ? 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400'}`}>
                          {reported ? `Flagged ${comment.reports.length}` : 'Clean'}
                        </span>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{comment.content}</p>
                    <div className="mt-4 flex flex-wrap gap-2 text-xs">
                      <button
                        onClick={() => {
                          fetch(`/api/comments/${comment.id}`, { method: 'DELETE' })
                            .then(r => r.json())
                            .then(() => {
                              onShowToast('Comment removed', 'success');
                              fetchAllData();
                            });
                        }}
                        className="px-3 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition"
                      >
                        Delete
                      </button>
                      {reported && (
                        <button
                          onClick={() => {
                            fetch(`/api/comments/${comment.id}/report`, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ userId: 'usr_admin' })
                            })
                              .then(r => r.json())
                              .then(() => {
                                onShowToast('Comment marked for review', 'success');
                                fetchAllData();
                              });
                          }}
                          className="px-3 py-2 bg-yellow-500 text-slate-950 rounded-xl hover:bg-yellow-600 transition"
                        >
                          Re-review
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* LOCATION MANAGEMENT TAB */}
      {activeTab === 'locations' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8" id="admin-locations-tab">
          {/* Add location form */}
          <div className="glass-panel p-6 rounded-2xl shadow-sm h-fit">
            <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2 mb-4">
              <Plus className="w-5 h-5 text-blue-500" />
              {t.addLocation} (Bilingual Input)
            </h2>
            <form onSubmit={handleCreateLocation} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">LOCATION NAME / TÊN ĐỊA ĐIỂM *</label>
                <input 
                  type="text" required
                  placeholder="e.g. Canteen Block A / Nhà ăn Khu B"
                  value={newLocation.name} onChange={e => setNewLocation({...newLocation, name: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">CATEGORY / DANH MỤC *</label>
                <select 
                  value={newLocation.category} onChange={e => setNewLocation({...newLocation, category: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {['Food & Dining', 'Dormitory', 'Study Areas', 'Sports Facilities', 'Healthcare', 'Transportation', 'Convenience Stores', 'Entertainment'].map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">DESCRIPION (VIETNAMESE) *</label>
                  <textarea 
                    rows={3} required
                    placeholder="Mô tả bằng tiếng Việt..."
                    value={newLocation.descriptionVi} onChange={e => setNewLocation({...newLocation, descriptionVi: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl p-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">DESCRIPTION (ENGLISH) *</label>
                  <textarea 
                    rows={3} required
                    placeholder="English description representation..."
                    value={newLocation.descriptionEn} onChange={e => setNewLocation({...newLocation, descriptionEn: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl p-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">HOURS (VI)*</label>
                  <input 
                    type="text" placeholder="07:00 - 21:00"
                    value={newLocation.openingHoursVi} onChange={e => setNewLocation({...newLocation, openingHoursVi: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">HOURS (EN)*</label>
                  <input 
                    type="text" placeholder="07:00 AM - 09:00 PM"
                    value={newLocation.openingHoursEn} onChange={e => setNewLocation({...newLocation, openingHoursEn: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">ADDRESS / ĐỊA CHỈ *</label>
                <input 
                  type="text" required
                  placeholder="Khu C, Tầng trệt..."
                  value={newLocation.address} onChange={e => setNewLocation({...newLocation, address: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">PHOTO INTERNET LINK (OPTONAL)</label>
                <input 
                  type="url" placeholder="https://unsplash.com/..."
                  value={newLocation.photoUrl} onChange={e => setNewLocation({...newLocation, photoUrl: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">GOOGLE MAPS URL LINK (OPTIONAL)</label>
                <input 
                  type="url" placeholder="https://maps.google.com/?q=..."
                  value={newLocation.googleMapsLink} onChange={e => setNewLocation({...newLocation, googleMapsLink: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2"
                />
              </div>

              <button 
                type="submit"
                className="w-full bg-blue-600 text-white font-bold text-sm py-3 rounded-xl shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                {t.addLocation}
              </button>
            </form>
          </div>

          {/* List of Locations with active moderator approving toggle */}
          <div className="glass-panel p-6 rounded-2xl shadow-sm space-y-4">
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">Active Database Map Locations</h2>
            
            <div className="space-y-3 max-h-[620px] overflow-y-auto pr-1">
              {locationsList.map(loc => (
                <div key={loc.id} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/20 dark:bg-slate-900/10 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-bold text-slate-800 dark:text-slate-100">{loc.name}</p>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider">{loc.category} • {loc.address}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{loc.descriptionVi}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => handleLocationApproveToggle(loc.id, loc.approved)}
                      className={`px-3 py-1 rounded-lg text-[10px] font-bold ${
                        loc.approved ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                      }`}
                    >
                      {loc.approved ? 'Approved ✓' : 'Pending ⏳'}
                    </button>
                    <button 
                      onClick={() => handleDeleteLocation(loc.id)}
                      className="p-1 text-red-500 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ANNOUNCEMENT TAB */}
      {activeTab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8" id="admin-announcements-tab">
          {/* Add announcement form */}
          <div className="glass-panel p-6 rounded-2xl shadow-sm h-fit">
            <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2 mb-4">
              <Megaphone className="w-5 h-5 text-indigo-500" />
              {t.addAnnouncement}
            </h2>
            <form onSubmit={handleCreateAnnouncement} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">TITLE (VIETNAMESE) *</label>
                <input 
                  type="text" required
                  placeholder="e.g. Thông báo dọn vệ sinh ký túc xá"
                  value={newAnnouncement.titleVi} onChange={e => setNewAnnouncement({...newAnnouncement, titleVi: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">TITLE (ENGLISH) *</label>
                <input 
                  type="text" required
                  placeholder="e.g. Schedule announcement on dormitory cleanliness"
                  value={newAnnouncement.titleEn} onChange={e => setNewAnnouncement({...newAnnouncement, titleEn: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">CONTENT (VI)*</label>
                <textarea 
                  rows={3} required
                  placeholder="Nội dung thông báo chi tiết..."
                  value={newAnnouncement.contentVi} onChange={e => setNewAnnouncement({...newAnnouncement, contentVi: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl p-3 text-sm focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">CONTENT (EN)*</label>
                <textarea 
                  rows={3} required
                  placeholder="English announcement details..."
                  value={newAnnouncement.contentEn} onChange={e => setNewAnnouncement({...newAnnouncement, contentEn: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl p-3 text-sm focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" id="pin-chk"
                  checked={newAnnouncement.pinned} onChange={e => setNewAnnouncement({...newAnnouncement, pinned: e.target.checked})}
                />
                <label htmlFor="pin-chk" className="text-xs font-bold text-slate-600 dark:text-slate-300 select-none cursor-pointer">
                  Pin this announcement to top of feed / Ghim thông báo lên trang chủ
                </label>
              </div>

              <button 
                type="submit"
                className="w-full bg-blue-600 text-white font-bold text-sm py-3 rounded-xl shadow-lg hover:bg-blue-700 transition"
              >
                Publish Announcement
              </button>
            </form>
          </div>

          {/* List of active notifications */}
          <div className="glass-panel p-6 rounded-2xl shadow-sm space-y-4">
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">Active Notifications</h2>
            <div className="space-y-4">
              {announcementsList.map(ann => (
                <div key={ann.id} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/20 dark:bg-slate-950/10 space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 text-sm">
                        {ann.pinned && <Pin className="w-3.5 h-3.5 text-orange-500" fill="currentColor" />}
                        VI: {ann.titleVi}
                      </p>
                      <p className="font-extrabold text-slate-600 dark:text-slate-300 text-sm">
                        EN: {ann.titleEn}
                      </p>
                    </div>
                    <button 
                      onClick={() => handleDeleteAnnouncement(ann.id)}
                      className="p-1 Text-red-500 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1 pt-1 border-t border-slate-100/60 dark:border-slate-800">
                    <p><b className="text-[10px]">VI:</b> {ann.contentVi}</p>
                    <p><b className="text-[10px]">EN:</b> {ann.contentEn}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* FAQS TAB */}
      {activeTab === 'faqs' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8" id="admin-faqs-tab">
          {/* Add FAQ form */}
          <div className="glass-panel p-6 rounded-2xl shadow-sm h-fit">
            <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2 mb-4">
              <HelpCircle className="w-5 h-5 text-emerald-500" />
              {t.addFaq}
            </h2>
            <form onSubmit={handleCreateFaq} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">CATEGORY / DANH MỤC *</label>
                <select 
                  value={newFaq.category} onChange={e => setNewFaq({...newFaq, category: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-2 text-sm focus:outline-none"
                >
                  {['First Day', 'Cafeteria', 'ATM', 'Rules', 'WiFi', 'Others'].map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">QUESTION (VI)*</label>
                <input 
                  type="text" required
                  placeholder="e.g. Có kết nối mạng WiFi miễn phí không?"
                  value={newFaq.questionVi} onChange={e => setNewFaq({...newFaq, questionVi: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-2 text-sm focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">QUESTION (EN)*</label>
                <input 
                  type="text" required
                  placeholder="e.g. Is there a free wireless network connection?"
                  value={newFaq.questionEn} onChange={e => setNewFaq({...newFaq, questionEn: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-2 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">ANSWER (VI)*</label>
                <textarea 
                  rows={3} required
                  placeholder="Câu trả lời cụ thể..."
                  value={newFaq.answerVi} onChange={e => setNewFaq({...newFaq, answerVi: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl p-3 text-sm focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">ANSWER (EN)*</label>
                <textarea 
                  rows={3} required
                  placeholder="Detailed English answer..."
                  value={newFaq.answerEn} onChange={e => setNewFaq({...newFaq, answerEn: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl p-3 text-sm focus:outline-none"
                />
              </div>

              <button 
                type="submit"
                className="w-full bg-emerald-600 text-white font-bold text-sm py-3 rounded-xl shadow-lg hover:bg-emerald-700 transition"
              >
                Add Bilingual FAQ
              </button>
            </form>
          </div>

          {/* List of active FAQs */}
          <div className="glass-panel p-6 rounded-2xl shadow-sm space-y-4">
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">Active FAQ Items ({faqsList.length})</h2>
            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
              {faqsList.map(faq => (
                <div key={faq.id} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/20 dark:bg-slate-950/10 space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-500 font-bold px-2 py-0.5 rounded uppercase">{faq.category}</span>
                      <p className="font-extrabold text-slate-800 dark:text-slate-100 mt-1 text-sm">VI: {faq.questionVi}</p>
                      <p className="font-extrabold text-slate-600 dark:text-slate-300 text-sm">EN: {faq.questionEn}</p>
                    </div>
                    <button 
                      onClick={() => handleDeleteFaq(faq.id)}
                      className="p-1 text-red-500 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="pt-2 text-xs border-t border-slate-100 dark:border-slate-800 space-y-1">
                    <p className="text-slate-600 dark:text-slate-400"><b>VI:</b> {faq.answerVi}</p>
                    <p className="text-slate-600 dark:text-slate-400"><b>EN:</b> {faq.answerEn}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
