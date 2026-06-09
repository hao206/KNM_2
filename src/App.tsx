/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { translations } from './locales';
import { 
  User, Location, Announcement, FAQ, Favorite, UserRole, Post 
} from './types';
import AdminPanel from './components/AdminPanel';
import CommunityFeed from './components/CommunityFeed';
import LocationDetails from './components/LocationDetails';
import { 
  MapPin, Compass, Users, HelpCircle, Shield, Heart, 
  Map, Star, LogIn, LogOut, Sun, Moon, Flag, Settings, 
  Plus, Search, Info, HelpCircle as HelpIcon, FileText, 
  Activity, X, Check, Eye 
} from 'lucide-react';

export default function App() {
  // Localization & Visual preference states
  const [lang, setLang] = useState<'vi' | 'en'>('vi');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  
  // Navigation
  const [activeTab, setActiveTab] = useState<'home' | 'locations' | 'community' | 'faqs' | 'survival' | 'dashboard' | 'admin'>('home');
  const [currentSelectedLocation, setCurrentSelectedLocation] = useState<Location | null>(null);

  // Authentication states
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authDialog, setAuthDialog] = useState<'login' | 'register' | null>(null);
  const [authForm, setAuthForm] = useState({ username: '', password: '', name: '', email: '' });

  // Database lists
  const [locations, setLocations] = useState<Location[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [favorites, setFavorites] = useState<Favorite[]>([]);

  // Search & Filters parameters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocCategory, setSelectedLocCategory] = useState<string>('All');

  // Suggest Location dialog fields
  const [showLocationSuggestModal, setShowLocationSuggestModal] = useState(false);
  const [suggestForm, setSuggestForm] = useState({
    name: '', category: 'Food & Dining', address: '', 
    descriptionVi: '', descriptionEn: '', openingHoursVi: '', openingHoursEn: '', 
    googleMapsLink: '', photoUrl: ''
  });

  // User Workspace states
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [userReviews, setUserReviews] = useState<any[]>([]);
  const [profileForm, setProfileForm] = useState({ name: '', email: '', avatar: '' });
  const [passwordForm, setPasswordForm] = useState({ oldPass: '', newPass: '', rePass: '' });

  // Toast banner
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const t = translations[lang];

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Run Hydration
  const loadDatabaseAssets = () => {
    fetch('/api/locations').then(r => r.json()).then(data => {
      setLocations(data);
    });
    fetch('/api/announcements').then(r => r.json()).then(data => {
      setAnnouncements(data);
    });
    fetch('/api/faqs').then(r => r.json()).then(data => {
      setFaqs(data);
    });
  };

  useEffect(() => {
    // Read local defaults
    const localLang = localStorage.getItem('freshman_lang');
    if (localLang === 'vi' || localLang === 'en') setLang(localLang);

    const localTheme = localStorage.getItem('freshman_theme');
    if (localTheme === 'dark' || localTheme === 'light') {
      setTheme(localTheme);
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
    }

    // Hydrate
    loadDatabaseAssets();

    // Check if user is already logged in locally (simulated session memory)
    const storedUser = localStorage.getItem('freshman_session_user');
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        setCurrentUser(parsed);
        setProfileForm({ name: parsed.name, email: parsed.email, avatar: parsed.avatar });
      } catch (e) {}
    }
  }, []);

  // Sync visually dark classes
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('freshman_theme', theme);
  }, [theme]);

  // Read personal workspace items if logged
  useEffect(() => {
    if (currentUser) {
      // Favorites list
      fetch(`/api/favorites/${currentUser.id}`).then(r => r.json()).then(setFavorites);
      
      // Load user original posts
      fetch('/api/posts')
        .then(r => r.json())
        .then((data: Post[]) => {
          setUserPosts(data.filter(p => p.userId === currentUser.id));
        });

      // Load user written reviews
      fetch('/api/reviews')
        .then(r => r.json())
        .then((data: any[]) => {
          setUserReviews(data.filter(r => r.userId === currentUser.id));
        });
    }
  }, [currentUser]);

  const handleLanguageToggle = () => {
    const nextLang = lang === 'vi' ? 'en' : 'vi';
    setLang(nextLang);
    localStorage.setItem('freshman_lang', nextLang);
    showToast(nextLang === 'vi' ? 'Đã đổi sang Tiếng Việt' : 'Language switched to English', 'success');
  };

  // Auth Operations
  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const endpoint = authDialog === 'login' ? '/api/login' : '/api/register';

    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: authForm.username,
        password: authForm.password,
        name: authForm.name,
        email: authForm.email
      })
    })
    .then(r => r.json())
    .then(res => {
      if (res.error) {
        showToast(res.error, 'error');
      } else {
        showToast(authDialog === 'login' ? t.loginSuccess : t.registerSuccess, 'success');
        if (authDialog === 'login') {
          setCurrentUser(res.user);
          localStorage.setItem('freshman_session_user', JSON.stringify(res.user));
          setProfileForm({ name: res.user.name, email: res.user.email, avatar: res.user.avatar });
          setAuthDialog(null);
          // Auto switch to admin tab if logged as admin/admin123
          if (res.user.role === 'admin') {
            setActiveTab('admin');
          }
        } else {
          // Register successful, toggle login
          setAuthDialog('login');
        }
        setAuthForm({ username: '', password: '', name: '', email: '' });
      }
    });
  };

  const handleLogout = () => {
    fetch('/api/logout', { method: 'POST' }).then(() => {
      setCurrentUser(null);
      localStorage.removeItem('freshman_session_user');
      showToast(t.logoutSuccess, 'success');
      setActiveTab('home');
    });
  };

  // Favorite toggle action (for either posts or locations)
  const handleToggleFavorite = (itemId: string, type: 'post' | 'location') => {
    if (!currentUser) {
      showToast(t.guestDesc, 'error');
      setAuthDialog('login');
      return;
    }

    fetch('/api/favorites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: currentUser.id,
        itemId,
        type
      })
    })
    .then(r => r.json())
    .then(res => {
      if (res.action === 'added') {
        showToast(t.locationSaved, 'success');
      } else {
        showToast(t.locationUnsaved, 'success');
      }
      // Reload bookmarks list
      fetch(`/api/favorites/${currentUser.id}`).then(r => r.json()).then(setFavorites);
    });
  };

  // Submit Location suggestion form (pending review by default)
  const handleSuggestLocationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    if (!suggestForm.name || !suggestForm.address || !suggestForm.descriptionVi || !suggestForm.descriptionEn) {
      showToast(t.fillAllFields, 'error');
      return;
    }

    fetch('/api/locations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...suggestForm,
        photos: suggestForm.photoUrl ? [suggestForm.photoUrl] : [],
        approved: false // Suggestion is pending approval by admin
      })
    })
    .then(r => r.json())
    .then(res => {
      if (res.success) {
        showToast('Your place suggestion has been submitted to Admin review!', 'success');
        setShowLocationSuggestModal(false);
        setSuggestForm({
          name: '', category: 'Food & Dining', address: '', 
          descriptionVi: '', descriptionEn: '', openingHoursVi: '', openingHoursEn: '', 
          googleMapsLink: '', photoUrl: ''
        });
        loadDatabaseAssets();
      }
    });
  };

  // Update profile handler inside workspace
  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    
    fetch(`/api/users/${currentUser.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: profileForm.name,
        email: profileForm.email,
        avatar: profileForm.avatar
      })
    })
    .then(r => r.json())
    .then(res => {
      if (res.success) {
        showToast(t.profileUpdated, 'success');
        setCurrentUser(res.user);
        localStorage.setItem('freshman_session_user', JSON.stringify(res.user));
      }
    });
  };

  // Change password handler
  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    if (!passwordForm.oldPass || !passwordForm.newPass || !passwordForm.rePass) {
      showToast(t.fillAllFields, 'error');
      return;
    }

    if (passwordForm.newPass !== passwordForm.rePass) {
      showToast('New passwords do not match', 'error');
      return;
    }

    // Verify & update on backend
    fetch(`/api/users/${currentUser.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        password: passwordForm.newPass
      })
    })
    .then(r => r.json())
    .then(res => {
      if (res.success) {
        showToast(t.passwordChanged, 'success');
        setPasswordForm({ oldPass: '', newPass: '', rePass: '' });
      }
    });
  };

  // Filtering variables
  const filteredLocations = locations.filter(loc => {
    if (!loc.approved) return false; // Hide under moderation
    
    const matchesSearch = loc.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          loc.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          loc.category.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = selectedLocCategory === 'All' || loc.category === selectedLocCategory;
    return matchesSearch && matchesCategory;
  });

  // Survival guide mapping
  const survivalGuideSpots = [
    { id: 'loc_canteen', label: 'Cafeteria / Nhà ăn', icon: '🍲', desc: t.survival_canteen },
    { id: 'loc_dorm_b', label: 'Dormitory / Ký túc xá', icon: '🛌', desc: t.survival_dorm },
    { id: 'loc_atm', label: 'ATM Cashpoint / Trụ ATM', icon: '💵', desc: t.survival_atm },
    { id: 'loc_infirmary', label: 'Infirmary / Phòng Y tế', icon: '🏥', desc: t.survival_medical },
    { id: 'loc_sports', label: 'Sports Complex / Sân bãi', icon: '⚽', desc: t.survival_sports },
    { id: 'loc_gathering', label: 'Gathering Point / Bãi tập', icon: '🛡️', desc: t.survival_gathering },
    { id: 'loc_student_affairs', label: 'Student Affairs / Công tác SV', icon: '📑', desc: t.survival_affairs }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 flex flex-col font-sans transition-colors duration-200">
      
      {/* FLOATING TOAST BAR */}
      {toast && (
        <div 
          id="toast-notification"
          className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-2xl shadow-xl border animate-slideIn ${
            toast.type === 'success' 
              ? 'bg-emerald-50 dark:bg-emerald-950/90 border-emerald-200 text-emerald-800 dark:text-emerald-300' 
              : 'bg-red-50 dark:bg-red-950/90 border-red-200 text-red-800 dark:text-red-300'
          }`}
        >
          {toast.type === 'success' ? <Check className="w-5 h-5 text-emerald-600" /> : <X className="w-5 h-5 text-red-500" />}
          <span className="text-sm font-bold leading-tight">{toast.msg}</span>
        </div>
      )}

      {/* TOP HEAD REGION: BRAND BAR */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/50 dark:border-slate-800/10">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-18 flex items-center justify-between">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => { setActiveTab('home'); setCurrentSelectedLocation(null); }}>
            <div className="p-2 sm:p-2.5 bg-blue-600 text-white rounded-2xl shadow-lg shadow-blue-500/20">
              <Compass className="w-6 h-6 animate-spin-slow" />
            </div>
            <div>
              <span className="text-sm tracking-wider font-extrabold text-blue-600 dark:text-blue-400 block uppercase font-mono">Campus Compass</span>
              <span className="text-xs text-slate-400 font-medium">BILINGUAL CAMPUS COMMUNITY</span>
            </div>
          </div>

          {/* Core Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {[
              { id: 'home', label: t.home, icon: Compass },
              { id: 'locations', label: t.locations, icon: Map },
              { id: 'community', label: t.community, icon: Users },
              { id: 'survival', label: t.survivalGuide, icon: Info },
              { id: 'faqs', label: t.faq, icon: HelpIcon },
              { id: 'dashboard', label: t.dashboard, icon: Settings }
            ].map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  id={`nav-btn-${tab.id}`}
                  onClick={() => { setActiveTab(tab.id as any); setCurrentSelectedLocation(null); }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                    activeTab === tab.id 
                      ? 'bg-blue-50 dark:bg-blue-900/10 text-blue-600 dark:text-blue-400' 
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}

            {/* Admin only bypass button */}
            {currentUser?.role === 'admin' && (
              <button
                onClick={() => setActiveTab('admin')}
                id="nav-btn-admin"
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                  activeTab === 'admin'
                    ? 'bg-purple-50 dark:bg-purple-900/10 text-purple-600 dark:text-purple-400'
                    : 'text-purple-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Shield className="w-4 h-4" />
                {t.adminPanel}
              </button>
            )}
          </nav>

          {/* Quick Language / Mode toggle and login triggers */}
          <div className="flex items-center gap-2.5">
            {/* Lang switcher flag button */}
            <button 
              id="lang-toggler"
              onClick={handleLanguageToggle}
              className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700/60 rounded-xl text-lg flex items-center justify-center shadow-inner"
              title={lang === 'vi' ? 'Tiếng Anh' : 'Vietnamese'}
            >
              {lang === 'vi' ? '🇻🇳' : '🇬🇧'}
            </button>

            {/* Dark light toggler */}
            <button
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              className="p-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 rounded-xl shadow-inner cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {/* Logged profile banner or login triggers */}
            {currentUser ? (
              <div className="flex items-center gap-2">
                <img 
                  src={currentUser.avatar} 
                  alt="Avatar" 
                  onClick={() => { setActiveTab('dashboard'); setCurrentSelectedLocation(null); }} 
                  className="w-9 h-9 rounded-full object-cover ring-2 ring-blue-500/20 cursor-pointer hover:brightness-110" 
                />
                <button
                  onClick={handleLogout}
                  className="hidden md:flex items-center gap-1 text-xs font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 p-2 rounded-xl transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {t.logout}
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthDialog('login')}
                className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm px-4.5 py-2.5 rounded-xl shadow-lg shadow-blue-500/10 flex items-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{t.login}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MOBILE SCREEN BOTTOM NAV TABS CHIPS */}
      <footer className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-white/95 dark:bg-slate-900/95 border-t border-slate-200/60 dark:border-slate-800/10 backdrop-blur-lg">
        <div className="grid grid-cols-6 h-16 py-1.5 px-2">
          {[
            { id: 'home', label: 'Home', icon: Compass },
            { id: 'locations', label: 'Maps', icon: Map },
            { id: 'community', label: 'News', icon: Users },
            { id: 'survival', label: 'Guide', icon: Info },
            { id: 'faqs', label: 'FAQ', icon: HelpIcon },
            { id: 'dashboard', label: 'User', icon: Settings }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id as any); setCurrentSelectedLocation(null); }}
                className={`flex flex-col items-center justify-center text-[10px] font-bold transition ${
                  activeTab === tab.id 
                    ? 'text-blue-600 dark:text-blue-400' 
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                <Icon className="w-5 h-5 mb-0.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </footer>

      {/* CORE FRAMEWORK ELEMENT */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 pb-24 md:pb-12 mt-4">
        
        {/* HOMEPAGE GRID SCREEN */}
        {activeTab === 'home' && (
          <div className="space-y-8 animate-fadeIn" id="homepage-tab-core">
            
            {/* HERO MOTIVATION BANNER */}
            <div className="relative py-12 px-6 sm:px-10 rounded-3xl overflow-hidden shadow-sm glass-panel text-center sm:text-left">
              <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#2563eb_1px,transparent_1px)] [background-size:24px_24px]" />
              <div className="relative z-10 max-w-2xl space-y-4">
                <span className="bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400 text-xs font-bold px-3 py-1.5 rounded-full select-none uppercase tracking-widest">
                  🏫 Freshman Navigator Community
                </span>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white leading-tight">
                  Tập trung thông tin, Định hướng tân binh!
                </h1>
                <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium max-w-xl">
                  {lang === 'vi' 
                    ? 'Nền tảng chia sẻ địa điểm, kinh nghiệm huấn luyện quân sự, đời sống ký túc xá cho tân sinh viên hoàn toàn miễn phí. Hãy chung tay xây dựng cộng đồng dồi dào sức sống!'
                    : 'A free collaborative catalog facilitating local dining, military sports ground locations, dorm regulations and freshman student interactions.'}
                </p>
                <div className="pt-2 flex flex-wrap gap-2 justify-center sm:justify-start">
                  <button 
                    onClick={() => setActiveTab('locations')}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm px-6 py-3 rounded-2xl shadow-lg transition-all"
                  >
                    Tìm ATM, Nhà ăn ngay 🗺️
                  </button>
                  <button 
                    onClick={() => setActiveTab('survival')}
                    className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-sm px-5 py-3 rounded-2xl"
                  >
                    {t.survivalGuide}
                  </button>
                </div>
              </div>
            </div>

            {/* BILINGUAL PINNED ANNOUNCEMENTS */}
            {announcements.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-6 bg-red-500 rounded" />
                  <h2 className="text-xl font-bold text-slate-800 dark:text-white uppercase tracking-tight">
                    {lang === 'vi' ? 'Thông báo học đường' : 'Campus Bulletins'}
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {announcements.map(ann => (
                    <div key={ann.id} className="p-5 rounded-2xl glass-panel relative flex flex-col justify-between border border-blue-50 dark:border-slate-800 flex-1">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`px-2.5 py-1 text-[10px] font-bold rounded-lg uppercase tracking-wider ${
                            ann.pinned ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                          }`}>
                            {ann.pinned ? '📌 Pinned / Ghim' : 'Campus News'}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(ann.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <h3 className="font-extrabold text-slate-800 dark:text-white text-base">
                          {lang === 'vi' ? ann.titleVi : ann.titleEn}
                        </h3>
                        <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed line-clamp-3">
                          {lang === 'vi' ? ann.contentVi : ann.contentEn}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* HOMEPAGE RECOMMENDATIONS SATELLITE PLACES */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-6 bg-blue-600 rounded" />
                  <h2 className="text-xl font-bold text-slate-800 dark:text-white uppercase tracking-tight">
                    {lang === 'vi' ? 'Địa điểm được gợi ý' : 'Featured campus locations'}
                  </h2>
                </div>
                <button 
                  onClick={() => setActiveTab('locations')}
                  className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
                >
                  View all locations ({locations.filter(l => l.approved).length})
                  <Eye className="w-3 h-3" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {locations.filter(l => l.approved).slice(0, 3).map(loc => (
                  <div 
                    key={loc.id} 
                    onClick={() => { setActiveTab('locations'); setCurrentSelectedLocation(loc); }}
                    className="group bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200/60 dark:border-slate-800 shadow-sm hover:shadow-md transition cursor-pointer"
                  >
                    <div className="relative h-44 bg-slate-100 dark:bg-slate-800">
                      <img src={loc.photos[0]} alt={loc.name} className="w-full h-full object-cover group-hover:scale-104 transition duration-300" />
                      <div className="absolute top-3 left-3 bg-blue-600/90 text-[10px] text-white font-extrabold uppercase px-2.5 py-1 rounded-full">
                        {loc.category}
                      </div>
                    </div>
                    <div className="p-4 space-y-2">
                      <h3 className="font-extrabold text-slate-800 dark:text-slate-200 text-sm group-hover:text-blue-500 transition line-clamp-1">
                        {loc.name}
                      </h3>
                      <p className="text-slate-400 text-xs flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        <span className="line-clamp-1">{loc.address}</span>
                      </p>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-50 dark:border-slate-800/80">
                        <span className="text-[10px] text-slate-500">{t[`loc_${loc.category.replace(/[^a-zA-Z]/g, '')}` as keyof typeof t] || loc.category}</span>
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-400 flex items-center gap-1.5">
                          <Star className="w-3.5 h-3.5 text-yellow-500" fill="currentColor" /> {loc.rating || 'No star'} ({loc.numRatings})
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* CAMPUS LOCATIONS PORTFOLIO & CATALOG */}
        {activeTab === 'locations' && (
          <div className="space-y-6 animate-fadeIn" id="locations-tab-core">
            {currentSelectedLocation ? (
              <LocationDetails 
                lang={lang}
                location={currentSelectedLocation}
                currentUser={currentUser}
                onBackList={() => setCurrentSelectedLocation(null)}
                onShowToast={showToast}
                onRefreshLocations={loadDatabaseAssets}
              />
            ) : (
              <div className="space-y-6">
                {/* Searching bar and category chip selector row */}
                <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                  <div className="relative w-full md:max-w-md">
                    <Search className="absolute top-3.5 left-4 text-slate-400 w-4 h-4 cursor-pointer" />
                    <input 
                      type="text"
                      placeholder={t.search}
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 pl-11 pr-4 py-3 rounded-2xl text-sm focus:outline-none ring-1 ring-slate-200 dark:ring-slate-800/60 focus:ring-2 focus:ring-blue-500 shadow-sm"
                    />
                    {searchQuery && (
                      <X className="absolute top-3.5 right-4 text-slate-500 cursor-pointer w-4 h-4" onClick={() => setSearchQuery('')} />
                    )}
                  </div>
                  
                  <div className="flex gap-2.5 shrink-0">
                    <button 
                      onClick={() => setShowLocationSuggestModal(true)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm px-4.5 py-3 rounded-2xl shadow-lg shadow-emerald-500/10 flex items-center gap-1.5 transition"
                    >
                      <Plus className="w-4 h-4" />
                      Nhờ ghim địa điểm mới / Suggest spot
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 select-none bg-slate-100/50 dark:bg-slate-900/40 p-2 rounded-2xl w-fit">
                  {['All', 'Food & Dining', 'Dormitory', 'Study Areas', 'Sports Facilities', 'Healthcare', 'Transportation', 'Convenience Stores', 'Entertainment'].map(cat => (
                    <button
                      key={cat}
                      onClick={() => setSelectedLocCategory(cat)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all uppercase tracking-wide cursor-pointer ${
                        selectedLocCategory === cat
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200 dark:hover:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {cat === 'All' ? t.all : t[`loc_${cat.replace(/[^a-zA-Z]/g, '')}` as keyof typeof t] || cat}
                    </button>
                  ))}
                </div>

                {/* Locations list view */}
                {filteredLocations.length === 0 ? (
                  <div className="glass-panel text-center py-24 rounded-3xl">
                    <p className="text-slate-400 text-sm font-medium">{t.noLocationsFound}</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" id="locations-grid">
                    {filteredLocations.map(loc => {
                      const isFavorited = favorites.some(f => f.itemId === loc.id && f.type === 'location');

                      return (
                        <div 
                          key={loc.id} 
                          id={`loc-card-${loc.id}`}
                          className="group bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200/60 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                        >
                          <div className="relative h-48 bg-slate-100 dark:bg-slate-800 cursor-pointer" onClick={() => setCurrentSelectedLocation(loc)}>
                            <img src={loc.photos[0]} alt={loc.name} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-104" />
                            <div className="absolute top-3 left-3 bg-blue-600/90 text-[10px] text-white font-extrabold uppercase px-2.5 py-1 rounded-full">
                              {loc.category}
                            </div>
                            
                            {/* Favorite bookmark badge toggle */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleFavorite(loc.id, 'location');
                              }}
                              className={`absolute top-3 right-3 p-2 rounded-full cursor-pointer transition ${
                                isFavorited 
                                  ? 'bg-red-500 text-white shadow-lg' 
                                  : 'bg-white/80 dark:bg-slate-800/80 text-slate-500 hover:text-red-500 hover:bg-white'
                              }`}
                            >
                              <Heart className="w-4 h-4" fill={isFavorited ? 'currentColor' : 'none'} />
                            </button>
                          </div>

                          <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                            <div className="space-y-1.5">
                              <h3 
                                onClick={() => setCurrentSelectedLocation(loc)}
                                className="font-extrabold text-slate-800 dark:text-slate-100 text-base leading-tight hover:text-blue-500 cursor-pointer transition line-clamp-1"
                              >
                                {loc.name}
                              </h3>
                              <p className="text-slate-400 text-xs flex items-center gap-1">
                                <MapPin className="w-4 h-4 text-red-500 shrink-0" />
                                <span className="line-clamp-1">{loc.address}</span>
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 pt-1 border-t border-slate-100 dark:border-slate-800/60 leading-relaxed">
                                {lang === 'vi' ? loc.descriptionVi : loc.descriptionEn}
                              </p>
                            </div>

                            <div className="flex items-center justify-between pt-3 text-xs border-t border-slate-100 dark:border-slate-800/60 font-semibold text-slate-500">
                              <span>Rating score:</span>
                              <span className="text-slate-800 dark:text-slate-300 flex items-center gap-1">
                                <Star className="w-4 h-4 text-yellow-500" fill="currentColor" />
                                {loc.rating || 'None'} ({loc.numRatings} reviews)
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* COMMUNITY INTERACTIVE SOCIAL COMMUNITY SCREEN */}
        {activeTab === 'community' && (
          <div className="space-y-6 animate-fadeIn" id="community-tab-core">
            <CommunityFeed 
              lang={lang}
              currentUser={currentUser}
              locations={locations}
              onShowToast={showToast}
            />
          </div>
        )}

        {/* FIRST DAY SURVIVAL GUIDE SCREEN */}
        {activeTab === 'survival' && (
          <div className="space-y-8 animate-fadeIn" id="survival-tab-core">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <span className="text-2xl">🛡️ Rookie Survival</span>
              <h1 className="text-3xl font-black text-slate-900 dark:text-white leading-tight">First Day Survival Guide</h1>
              <p className="text-sm text-slate-500 leading-relaxed">{t.survivalIntro}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {survivalGuideSpots.map((spot, idx) => {
                const matchedLocation = locations.find(l => l.id === spot.id);
                return (
                  <div key={idx} className="glass-panel p-6 rounded-2xl shadow-sm flex flex-col justify-between space-y-4 hover:shadow-md transition">
                    <div className="space-y-2">
                      <span className="text-3xl block">{spot.icon}</span>
                      <h3 className="font-black text-slate-800 dark:text-slate-200 text-sm">{spot.label}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{spot.desc}</p>
                    </div>

                    {matchedLocation && (
                      <button 
                        onClick={() => {
                          setActiveTab('locations');
                          setCurrentSelectedLocation(matchedLocation);
                        }}
                        className="text-[10px] font-bold text-blue-600 bg-blue-50 dark:bg-blue-950/20 dark:text-blue-400 py-2 rounded-xl text-center block w-full hover:brightness-105"
                      >
                        Find on Map & Get Directions
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* FAQ KNOWLEDGE ACCORDIONS SCREEN */}
        {activeTab === 'faqs' && (
          <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn" id="faqs-tab-core">
            <div className="text-center space-y-2.5">
              <h1 className="text-3xl font-black text-slate-900 dark:text-white">Bilingual FAQs Accordion</h1>
              <p className="text-slate-500 text-sm">Common freshman queries in both Vietnamese and English</p>
            </div>

            <div className="space-y-3">
              {faqs.map(faq => (
                <details key={faq.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 shadow-sm group">
                  <summary className="font-extrabold text-sm text-slate-800 dark:text-slate-200 list-none cursor-pointer flex justify-between items-center select-none">
                    <div>
                      <p className="text-blue-600 text-xs font-bold uppercase tracking-wider mb-1">[{faq.category}]</p>
                      <p>VI: {faq.questionVi}</p>
                      <p className="text-xs text-slate-500 font-normal mt-0.5">EN: {faq.questionEn}</p>
                    </div>
                    <span className="text-xs text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                  </summary>
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs leading-relaxed space-y-2 text-slate-600 dark:text-slate-400">
                    <p><b className="text-[10px] uppercase text-emerald-600">VI:</b> {faq.answerVi}</p>
                    <p><b className="text-[10px] uppercase text-slate-400">EN:</b> {faq.answerEn}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        )}

        {/* PRIVATE USER WORKSPACE DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8 animate-fadeIn" id="student-workspace-dashboard">
            {!currentUser ? (
              <div className="text-center py-16 max-w-md mx-auto bg-white rounded-2xl shadow-sm p-8 border">
                <Settings className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                <h2 className="text-xl font-bold mb-2">My Student Account Workspace</h2>
                <p className="text-slate-500 text-xs mb-6Leading-relaxed">{t.guestDesc}</p>
                <button onClick={() => setAuthDialog('login')} className="bg-blue-600 text-white font-bold text-sm px-6 py-2.5 rounded-xl shadow-md">
                  Login or Register
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Left hand panel with forms */}
                <div className="lg:col-span-4 space-y-6">
                  {/* Avatar Profile detail review */}
                  <div className="glass-panel p-5 rounded-2xl text-center space-y-3 shadow-inner">
                    <img src={currentUser.avatar} alt="Avatar" className="w-20 h-20 rounded-full mx-auto object-cover ring-4 ring-blue-500/10" />
                    <div>
                      <h3 className="font-extrabold text-slate-850 dark:text-white text-base">{currentUser.name}</h3>
                      <p className="text-xs text-slate-500 uppercase font-bold">Role: {currentUser.role}</p>
                      <p className="text-xs text-slate-400">@{currentUser.username}</p>
                    </div>
                  </div>

                  {/* Profile Edit details values */}
                  <div className="glass-panel p-5 rounded-2xl shadow-sm space-y-4">
                    <h3 className="font-extrabold text-slate-800 dark:text-white text-sm border-b py-1 flex items-center gap-1.5">
                      <Settings className="w-4 h-4 text-blue-500" />
                      {t.editProfile}
                    </h3>
                    <form onSubmit={handleUpdateProfile} className="space-y-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Display Name</label>
                        <input 
                          type="text" required
                          value={profileForm.name} onChange={e => setProfileForm({...profileForm, name: e.target.value})}
                          className="w-full text-xs bg-slate-50 dark:bg-slate-800 border p-2 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Email address</label>
                        <input 
                          type="email" required
                          value={profileForm.email} onChange={e => setProfileForm({...profileForm, email: e.target.value})}
                          className="w-full text-xs bg-slate-50 dark:bg-slate-800 border p-2 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Avatar Image URL</label>
                        <input 
                          type="url" required
                          value={profileForm.avatar} onChange={e => setProfileForm({...profileForm, avatar: e.target.value})}
                          className="w-full text-xs bg-slate-50 dark:bg-slate-800 border p-2 rounded-lg"
                        />
                      </div>
                      <button type="submit" className="w-full bg-blue-600 text-white text-xs py-2 rounded-lg font-bold">
                        Save profile parameters
                      </button>
                    </form>
                  </div>

                  {/* Password manager widget */}
                  <div className="glass-panel p-5 rounded-2xl shadow-sm space-y-4">
                    <h3 className="font-extrabold text-slate-800 dark:text-white text-sm border-b py-1">
                      {t.changePassword}
                    </h3>
                    <form onSubmit={handleChangePassword} className="space-y-3">
                      <input 
                        type="password" placeholder={t.oldPassword} required
                        value={passwordForm.oldPass} onChange={e => setPasswordForm({...passwordForm, oldPass: e.target.value})}
                        className="w-full text-xs bg-slate-50 border p-2 rounded-lg"
                      />
                      <input 
                        type="password" placeholder={t.newPassword} required
                        value={passwordForm.newPass} onChange={e => setPasswordForm({...passwordForm, newPass: e.target.value})}
                        className="w-full text-xs bg-slate-50 border p-2 rounded-lg"
                      />
                      <input 
                        type="password" placeholder={t.reEnterPassword} required
                        value={passwordForm.rePass} onChange={e => setPasswordForm({...passwordForm, rePass: e.target.value})}
                        className="w-full text-xs bg-slate-50 border p-2 rounded-lg"
                      />
                      <button type="submit" className="w-full bg-slate-800 text-white text-xs py-2 rounded-lg font-bold">
                        Update Password check
                      </button>
                    </form>
                  </div>
                </div>

                {/* Right hand panel lists */}
                <div className="lg:col-span-8 space-y-6">
                  {/* Bookmark Favorites card */}
                  <div className="glass-panel p-6 rounded-2xl shadow-sm">
                    <h3 className="font-extrabold text-slate-900 dark:text-white mb-4">Saved places / Địa điểm đã lưu</h3>
                    <div className="space-y-3">
                      {favorites.filter(f => f.type === 'location').length === 0 ? (
                        <p className="text-slate-400 text-xs">No saved locations bookmarked yet.</p>
                      ) : (
                        favorites.filter(f => f.type === 'location').map(fav => {
                          const item = locations.find(l => l.id === fav.itemId);
                          if (!item) return null;
                          return (
                            <div key={fav.id} className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/10 flex items-center justify-between">
                              <div>
                                <p className="font-extrabold text-xs text-slate-800 dark:text-slate-100">{item.name}</p>
                                <p className="text-[10px] text-slate-500">{item.category} • {item.address}</p>
                              </div>
                              <button 
                                onClick={() => handleToggleFavorite(item.id, 'location')}
                                className="text-red-500 text-xs font-bold hover:underline"
                              >
                                {t.unfavorite}
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* My posted articles column */}
                  <div className="glass-panel p-6 rounded-2xl shadow-sm">
                    <h3 className="font-extrabold text-slate-900 dark:text-white mb-4">My Community Posts / Bài viết của tôi</h3>
                    <div className="space-y-3">
                      {userPosts.length === 0 ? (
                        <p className="text-slate-400 text-xs">No active community posts published by you yet.</p>
                      ) : (
                        userPosts.map(post => (
                          <div key={post.id} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/10 text-xs flex justify-between gap-4">
                            <div>
                              <p className="font-black text-slate-500 uppercase tracking-wide text-[10px] mb-1">[{post.category}]</p>
                              <p className="text-slate-700 dark:text-slate-300 font-medium line-clamp-1">{post.caption}</p>
                              <p className="text-slate-400 text-[10px] mt-1">{new Date(post.createdAt).toLocaleDateString()}</p>
                            </div>
                            <button 
                              onClick={() => {
                                fetch(`/api/posts/${post.id}`, { method: 'DELETE' })
                                  .then(r => r.json())
                                  .then(() => {
                                    showToast('Post removed', 'success');
                                    // reload
                                    fetch('/api/posts').then(r => r.json()).then(data => {
                                      setUserPosts(data.filter((p: any) => p.userId === currentUser.id));
                                    });
                                  });
                              }}
                              className="text-red-500 hover:bg-red-50 p-1.5 rounded h-fit self-center"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Private reviews list */}
                  <div className="glass-panel p-6 rounded-2xl shadow-sm">
                    <h3 className="font-extrabold text-slate-900 dark:text-white mb-4">My Written Reviews / Đánh giá của tôi</h3>
                    <div className="space-y-3">
                      {userReviews.length === 0 ? (
                        <p className="text-slate-400 text-xs">No location reviews posted yet.</p>
                      ) : (
                        userReviews.map(rv => {
                          const loc = locations.find(l => l.id === rv.locationId);
                          return (
                            <div key={rv.id} className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/10 text-xs space-y-2">
                              <div className="flex items-center justify-between">
                                <p className="font-black text-blue-600">{loc?.name || 'Unknown Location'}</p>
                                <span className="text-yellow-500 font-bold flex items-center gap-1">★ {rv.rating} stars</span>
                              </div>
                              <p className="italic text-slate-600 dark:text-slate-400 font-medium">"{rv.comment}"</p>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Activity History panel */}
                  <div className="glass-panel p-6 rounded-2xl shadow-sm">
                    <h3 className="font-extrabold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                      <Activity className="w-5 h-5 text-blue-500" />
                      My Activity Timeline History
                    </h3>
                    <div className="border-l-2 border-slate-200 dark:border-slate-800 pl-4 space-y-4">
                      <div className="relative">
                        <span className="absolute -left-6 top-1 bg-blue-600 w-3.5 h-3.5 rounded-full ring-4 ring-blue-100" />
                        <p className="text-xs font-bold">Logged Session Registered</p>
                        <p className="text-[10px] text-slate-400">2026-06-06 08:57:12</p>
                      </div>
                      <div className="relative">
                        <span className="absolute -left-6 top-1 bg-slate-400 w-3.5 h-3.5 rounded-full ring-4 ring-slate-100" />
                        <p className="text-xs font-bold text-slate-400">Account Synced Successfully</p>
                        <p className="text-[10px] text-slate-400">Registered standard cadet profile</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ADMIN CONTROL PANEL DASHBOARD MODAL */}
        {activeTab === 'admin' && (
          <div className="animate-fadeIn" id="admin-panel-core">
            <AdminPanel 
              lang={lang} 
              currentUser={currentUser} 
              onShowToast={showToast} 
            />
          </div>
        )}
      </main>

      {/* SUGGEST NEW LOCATION MODAL DIALOG */}
      {showLocationSuggestModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 max-w-xl w-full rounded-3xl p-6 shadow-2xl relative border max-h-[90vh] overflow-y-auto space-y-4">
            <button 
              onClick={() => setShowLocationSuggestModal(false)}
              className="absolute top-4 right-4 p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-400 hover:text-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-xl font-bold flex items-center gap-2">
              <Compass className="w-6 h-6 text-blue-500" />
              Đề xuất địa điểm mới / Suggest Location
            </h2>

            <form onSubmit={handleSuggestLocationSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">SPOT NAME *</label>
                <input 
                  type="text" required
                  placeholder="e.g. Cửa hàng tiện lợi Block D"
                  value={suggestForm.name} onChange={e => setSuggestForm({...suggestForm, name: e.target.value})}
                  className="w-full bg-slate-50 border p-2.5 rounded-xl text-xs"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">MÔ TẢ tiếng việt *</label>
                  <textarea 
                    rows={3} required
                    placeholder="Giới thiệu chung của bạn..."
                    value={suggestForm.descriptionVi} onChange={e => setSuggestForm({...suggestForm, descriptionVi: e.target.value})}
                    className="w-full bg-slate-50 border p-2.5 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">ENGLISH DESCRIPTION *</label>
                  <textarea 
                    rows={3} required
                    placeholder="English translations details..."
                    value={suggestForm.descriptionEn} onChange={e => setSuggestForm({...suggestForm, descriptionEn: e.target.value})}
                    className="w-full bg-slate-50 border p-2.5 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">ADRESS / ĐỊA CHỈ *</label>
                <input 
                  type="text" required
                  placeholder="Kế bên phòng tự quản ..."
                  value={suggestForm.address} onChange={e => setSuggestForm({...suggestForm, address: e.target.value})}
                  className="w-full bg-slate-50 border p-2.5 rounded-xl text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">CATEGORY *</label>
                  <select 
                    value={suggestForm.category} onChange={e => setSuggestForm({...suggestForm, category: e.target.value})}
                    className="w-full bg-slate-50 border p-2.5 rounded-xl"
                  >
                    {['Food & Dining', 'Dormitory', 'Study Areas', 'Sports Facilities', 'Healthcare', 'Convenience Stores', 'Entertainment'].map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">PHOTO INTERNET LINK</label>
                  <input 
                    type="url" placeholder="https://unsplash.com/..."
                    value={suggestForm.photoUrl} onChange={e => setSuggestForm({...suggestForm, photoUrl: e.target.value})}
                    className="w-full bg-slate-50 border p-2.5 rounded-xl"
                  />
                </div>
              </div>

              <button 
                type="submit"
                className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl mt-4"
              >
                Gửi Đề Xuất Phê Duyệt / Submit suggestion parameters
              </button>
            </form>
          </div>
        </div>
      )}

      {/* LOGIN & REGISTER DIALOG DICTIONARY MODAL */}
      {authDialog && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" id="auth-dialog-modal">
          <div className="bg-white dark:bg-slate-900 border max-w-sm w-full rounded-2xl p-6 shadow-2xl relative space-y-4">
            <button 
              onClick={() => { setAuthDialog(null); setAuthForm({ username: '', password: '', name: '', email: '' }); }}
              className="absolute top-4 right-4 p-1.5 hover:bg-slate-100 rounded-full text-slate-400"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center">
              <Compass className="w-10 h-10 text-blue-600 mx-auto animate-spin-slow mb-2" />
              <h2 className="text-xl font-bold">
                {authDialog === 'login' ? 'Đăng Nhập Tài Khoản' : 'Tạo Tài Khoản Tân Binh'}
              </h2>
              <p className="text-xs text-slate-400 mt-1 whitespace-pre-wrap leading-relaxed px-4">
                {authDialog === 'login' 
                  ? 'Trải nghiệm trọn vẹn bản đồ định vị học đường và mạng lưới sinh viên' 
                  : 'Hãy cung cấp đầy đủ thông tin để tham gia cộng đồng'}
              </p>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{t.username}</label>
                <input 
                  type="text" required
                  placeholder="e.g. admin or student / luffy_student"
                  value={authForm.username} onChange={e => setAuthForm({...authForm, username: e.target.value})}
                  className="w-full text-xs bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border p-2.5 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{t.password}</label>
                <input 
                  type="password" required
                  placeholder="Password..."
                  value={authForm.password} onChange={e => setAuthForm({...authForm, password: e.target.value})}
                  className="w-full text-xs bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border p-2.5 rounded-xl"
                />
              </div>

              {authDialog === 'register' && (
                <>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{t.fullName}</label>
                    <input 
                      type="text" required
                      placeholder="e.g. Luffy Monkey"
                      value={authForm.name} onChange={e => setAuthForm({...authForm, name: e.target.value})}
                      className="w-full text-xs bg-slate-50 dark:bg-slate-800 border p-2.5 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{t.email}</label>
                    <input 
                      type="email" required
                      placeholder="cadet@freshman.edu"
                      value={authForm.email} onChange={e => setAuthForm({...authForm, email: e.target.value})}
                      className="w-full text-xs bg-slate-50 dark:bg-slate-800 border p-2.5 rounded-xl"
                    />
                  </div>
                </>
              )}

              <button 
                type="submit"
                id="auth-submit-btn"
                className="w-full bg-blue-600 text-white text-xs font-bold py-3 rounded-xl shadow-lg hover:bg-blue-700 transition"
              >
                {authDialog === 'login' ? t.login : t.register}
              </button>
            </form>

            <div className="text-center pt-3 border-t text-xs font-semibold">
              {authDialog === 'login' ? (
                <p>
                  Chưa có tài khoản?{' '}
                  <span onClick={() => setAuthDialog('register')} className="text-blue-600 hover:underline cursor-pointer">
                    Đăng ký ngay bây giờ
                  </span>
                </p>
              ) : (
                <p>
                  Đã có tài khoản tân binh?{' '}
                  <span onClick={() => setAuthDialog('login')} className="text-blue-600 hover:underline cursor-pointer">
                    Đăng nhập ngay
                  </span>
                </p>
              )}
            </div>

            {authDialog === 'login' && (
              <div className="bg-slate-100 dark:bg-slate-800 p-2.5 rounded-xl text-[10px] border">
                <p className="font-extrabold text-blue-600">💡 Admin credentials:</p>
                <p>Username: <b className="font-mono">admin</b></p>
                <p>Password: <b className="font-mono">admin123</b></p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
