/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { 
  User, 
  Location, 
  Post, 
  Comment, 
  Review, 
  Announcement, 
  Favorite, 
  FAQ, 
  UserRole 
} from './src/types';

const app = express();
const PORT = 3000;
const DB_FILE = path.join(process.cwd(), 'db.json');

// Ensure body parser supports base64 image uploads for student posts
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Initial Seed Data Definitions
const INITIAL_USERS: User[] = [
  {
    id: 'usr_admin',
    username: 'admin',
    password: 'admin123', // Admin Credentials requested
    role: 'admin',
    name: 'System Administrator',
    email: 'admin@navigator.edu',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200',
    banned: false,
    language: 'vi',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_std1',
    username: 'student',
    password: 'password123',
    role: 'student',
    name: 'Nguyen Van A',
    email: 'student@navigator.edu',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200',
    banned: false,
    language: 'vi',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_std2',
    username: 'mary_smith',
    password: 'password123',
    role: 'student',
    name: 'Mary Smith',
    email: 'mary@navigator.edu',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=200',
    banned: false,
    language: 'en',
    createdAt: new Date().toISOString()
  }
];

const INITIAL_LOCATIONS: Location[] = [
  {
    id: 'loc_canteen',
    name: 'Military Campus Canteen / Nhà ăn Quân sự',
    category: 'Food & Dining',
    descriptionVi: 'Nhà ăn sinh viên phục vụ 3 bữa mỗi ngày với thực đơn đa dạng, giá cả phải chăng. Có khu vực rửa tay và khay ăn tiệt trùng sạch sẽ.',
    descriptionEn: 'The student cafeteria serves 3 meals a day with a varied menu at affordable prices. It features clean handwashing stations and sterilized food containers.',
    address: 'Khu liên hợp Nhà ăn A1, Tầng 1 / A1 Cafeteria Complex, 1st Floor',
    openingHoursVi: '06:00 - 08:00, 11:00 - 13:00, 17:00 - 19:00',
    openingHoursEn: '06:00 AM - 08:00 AM, 11:00 AM - 01:00 PM, 05:00 PM - 07:00 PM',
    photos: [
      'https://images.unsplash.com/photo-1567521464027-f127ff1443cd?auto=format&fit=crop&q=80&w=800',
      'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=800'
    ],
    rating: 4.5,
    numRatings: 2,
    googleMapsLink: 'https://maps.google.com/?q=Student+Cafeteria',
    approved: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'loc_dorm_b',
    name: 'Zone B Dormitories / Ký túc xá Khu B',
    category: 'Dormitory',
    descriptionVi: 'Khu ký túc xá hiện đại dành riêng cho tân sinh viên, phòng trang bị 8 giường tầng, có tủ đồ riêng, WiFi tốc độ cao và nhà vệ sinh khép kín.',
    descriptionEn: 'Modern dormitory area dedicated to freshmen, rooms equipped with 8 bunk beds, personal lockers, high-speed WiFi, and private bathrooms.',
    address: 'Đường Nội Bộ 3, Kế bên Sân Bóng Đá / Internal Road 3, Next to the Football Field',
    openingHoursVi: 'Mở cửa 24/7 (Giờ giới nghiêm: 23:00)',
    openingHoursEn: 'Open 24/7 (Curfew: 11:00 PM)',
    photos: [
      'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&q=80&w=800',
      'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&q=80&w=800'
    ],
    rating: 4.2,
    numRatings: 1,
    googleMapsLink: 'https://maps.google.com/?q=University+Dormitory',
    approved: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'loc_atm',
    name: 'Agribank Campus ATM / Trụ ATM Agribank',
    category: 'Transportation', // falls under convenient stores/trans/utilities
    descriptionVi: 'Điểm rút tiền ATM tiện lợi ngay trong khuôn viên trường, hỗ trợ thẻ của tất cả các ngân hàng nội địa và quốc tế.',
    descriptionEn: 'Convenient ATM location inside the campus, supporting cards from all domestic and international banks.',
    address: 'Sảnh tòa nhà hành chính trung tâm (Tòa A) / Lobby of the central registration building (Block A)',
    openingHoursVi: '24/7',
    openingHoursEn: '24/7',
    photos: [
      'https://images.unsplash.com/photo-1563013544-824ae1d704d3?auto=format&fit=crop&q=80&w=800'
    ],
    rating: 3.8,
    numRatings: 1,
    googleMapsLink: 'https://maps.google.com/?q=Agribank+ATM',
    approved: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'loc_infirmary',
    name: 'Campus Infirmary / Phòng Y tế Học đường',
    category: 'Healthcare',
    descriptionVi: 'Nơi hỗ trợ chăm sóc sức khỏe ban đầu, phát thuốc miễn phí theo bảo hiểm y tế sinh viên và sơ cứu khẩn cấp.',
    descriptionEn: 'Provides basic healthcare support, free prescribed medications under student health insurance, and emergency first aid.',
    address: 'Block C, Tầng trệt, Phòng 102 / Block C, Ground Floor, Room 102',
    openingHoursVi: '07:30 - 11:30, 13:30 - 17:00 (Sơ cứu hỗ trợ 24/7 qua hotline nội bộ)',
    openingHoursEn: '07:30 AM - 11:30 AM, 01:30 PM - 05:00 PM (Emergency 24/7 support via hotline)',
    photos: [
      'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=800'
    ],
    rating: 4.8,
    numRatings: 1,
    googleMapsLink: 'https://maps.google.com/?q=Infirmary',
    approved: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'loc_sports',
    name: 'Multi-purpose Sports Complex / Khu liên hợp Thể thao',
    category: 'Sports Facilities',
    descriptionVi: 'Khu phức hợp thể thao đa năng gồm sân bóng cỏ nhân tạo, sân bóng rổ, bóng chuyền và đường chạy bộ hiện đại.',
    descriptionEn: 'A versatile sports complex featuring artificial turf football fields, basketball courts, volleyball courts, and a modern running track.',
    address: 'Phía sau ký túc xá Khu B / Behind Dormitory Area B',
    openingHoursVi: '05:00 - 21:30',
    openingHoursEn: '05:00 AM - 09:30 PM',
    photos: [
      'https://images.unsplash.com/photo-1541252260730-0412e8e2108e?auto=format&fit=crop&q=80&w=800'
    ],
    rating: 4.6,
    numRatings: 1,
    googleMapsLink: 'https://maps.google.com/?q=Sports+Complex',
    approved: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'loc_gathering',
    name: 'Hero Plaza & Gathering Point / Quảng trường Anh Hùng',
    category: 'Entertainment',
    descriptionVi: 'Điểm tập trung tập đội ngũ quân sự buổi sáng và địa điểm tổ chức các hoạt động văn nghệ giao lưu ngoài trời.',
    descriptionEn: 'Morning gathering spot for military squad training, and a primary staging ground for outdoor student cultural exchanges.',
    address: 'Khu vực Trung tâm Khu A / Center of Area A',
    openingHoursVi: 'Mở cửa 24/7',
    openingHoursEn: 'Open 24/7',
    photos: [
      'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&q=80&w=800'
    ],
    rating: 4.0,
    numRatings: 1,
    googleMapsLink: 'https://maps.google.com/?q=Central+Plaza',
    approved: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'loc_student_affairs',
    name: 'Student Affairs Office / Văn phòng Ban công tác Sinh viên',
    category: 'Study Areas',
    descriptionVi: 'Văn phòng hành chính giải quyết các vấn đề đăng ký lưu trú, thẻ sinh viên, chế độ chính sách và các thủ tục hành chính.',
    descriptionEn: 'Administrative office handling residency registration, student IDs, insurance policies, and various other student administrative services.',
    address: 'Tòa nhà Hành chính A1, Phòng 101 / Block A1 Admin Building, Room 101',
    openingHoursVi: '08:00 - 11:30, 13:30 - 16:30 (Thứ Hai - Thứ Sáu)',
    openingHoursEn: '08:00 AM - 11:30 AM, 01:30 PM - 04:30 PM (Monday - Friday)',
    photos: [
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=800'
    ],
    rating: 4.3,
    numRatings: 1,
    googleMapsLink: 'https://maps.google.com/?q=Student+Affairs+Office',
    approved: true,
    createdAt: new Date().toISOString()
  }
];

const INITIAL_POSTS: Post[] = [
  {
    id: 'post1',
    userId: 'usr_std1',
    username: 'Nguyen Van A',
    userAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200',
    caption: 'Mọi người ơi cho mình hỏi cơm trưa ở nhà ăn quân sự hôm nay có món gì ngon vậy ạ? Nhìn chung đồ ăn ở đây khá ổn áp, giá sinh viên 25k một phần no căng bụng luôn ý!',
    images: ['https://images.unsplash.com/photo-1567521464027-f127ff1443cd?auto=format&fit=crop&q=80&w=800'],
    locationTagId: 'loc_canteen',
    locationTagName: 'Military Campus Canteen / Nhà ăn Quân sự',
    likes: ['usr_std2'],
    reports: [],
    approved: true,
    pinned: true,
    category: 'Food',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString() // 5 hours ago
  },
  {
    id: 'post2',
    userId: 'usr_std2',
    username: 'Mary Smith',
    userAvatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=200',
    caption: 'Loving the sports complex here! Just did 5 laps on the running track. It gets a bit crowded around 5:30 PM, so I recommend going slightly earlier if you enjoy a quiet jog.',
    images: ['https://images.unsplash.com/photo-1541252260730-0412e8e2108e?auto=format&fit=crop&q=80&w=800'],
    locationTagId: 'loc_sports',
    locationTagName: 'Multi-purpose Sports Complex / Khu liên hợp Thể thao',
    likes: ['usr_std1'],
    reports: [],
    approved: true,
    pinned: false,
    category: 'Campus Life',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString() // 2 hours ago
  },
  {
    id: 'post3',
    userId: 'usr_std1',
    username: 'Nguyen Van A',
    userAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200',
    caption: 'Mẹo sống sót ngày đầu tiên: Các bạn tân sinh viên nhớ đem theo bàn chải, kem đánh răng, và móc quần áo nhé. KTX Khu B chuẩn bị sẵn giường thảm nhưng đồ vệ sinh cá nhân thì tự mua ở văn phòng KTX nha.',
    images: [],
    likes: [],
    reports: [],
    approved: true,
    pinned: false,
    category: 'Tips & Tricks',
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString() // 1 day ago
  }
];

const INITIAL_COMMENTS: Comment[] = [
  {
    id: 'cmt1',
    postId: 'post1',
    userId: 'usr_std2',
    username: 'Mary Smith',
    userAvatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=200',
    content: 'Yes! The grilled pork ribs today are absolute fire. Definitely try them!',
    reports: [],
    approved: true,
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString()
  },
  {
    id: 'cmt2',
    postId: 'post1',
    userId: 'usr_admin',
    username: 'admin',
    userAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200',
    content: 'Thời gian phục vụ buổi trưa là từ 11:00 đến 13:00, các bạn lưu ý đi đúng giờ để luôn có đồ ăn nóng hổi nhé.',
    reports: [],
    approved: true,
    createdAt: new Date(Date.now() - 3600000 * 3.5).toISOString()
  }
];

const INITIAL_REVIEWS: Review[] = [
  {
    id: 'rv1',
    locationId: 'loc_canteen',
    userId: 'usr_std1',
    username: 'Nguyen Van A',
    userAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200',
    rating: 5,
    comment: 'Cơm ngon, nóng sốt, cô múc rất đầy đặn luôn. Chỗ ngồi mát mẻ sạch sẽ.',
    createdAt: new Date(Date.now() - 3600000 * 10).toISOString()
  },
  {
    id: 'rv2',
    locationId: 'loc_canteen',
    userId: 'usr_std2',
    username: 'Mary Smith',
    userAvatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=200',
    rating: 4,
    comment: 'Great value for students. Clean spaces and staff are very disciplined!',
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString()
  },
  {
    id: 'rv3',
    locationId: 'loc_dorm_b',
    userId: 'usr_std1',
    username: 'Nguyen Van A',
    userAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200',
    rating: 4,
    comment: 'KTX mới tinh tươm, rất yên tĩnh thích hợp học tập. Chỉ tiếc là tối hơi muộn mới mở máy lạnh.',
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString()
  },
  {
    id: 'rv4',
    locationId: 'loc_atm',
    userId: 'usr_std1',
    username: 'Nguyen Van A',
    userAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200',
    rating: 4,
    comment: 'Rút tiền nhanh tiện lợi, lúc nào cũng dồi dào tiền mặt không sợ hụt nha.',
    createdAt: new Date(Date.now() - 3600000 * 1).toISOString()
  }
];

const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann1',
    titleVi: 'Thông báo về giờ giới nghiêm tại Ký túc xá Khu B',
    titleEn: 'Notice on Curfew Hours at Zone B Dormitory',
    contentVi: 'Ban Quản lý Ký túc xá thông báo: Giờ khóa cổng ký túc xá là đúng 23:00 hàng ngày. Sinh viên có việc khẩn cấp cần báo cáo phòng tự quản hoặc bảo vệ để được hỗ trợ mở cửa đặc biệt.',
    contentEn: 'The Dormitory Management announces: The gate closure curfew is strictly at 11:00 PM matches daily. Students with emergencies must report to supervisors or guard teams to trigger special entry.',
    pinned: true,
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString()
  },
  {
    id: 'ann2',
    titleVi: 'Khám sức khỏe đầu khóa học dành cho Tân sinh viên khóa mới',
    titleEn: 'Freshmen Mandatory Health Checkups Induction',
    contentVi: 'Tất cả tân sinh viên cần mang theo sổ bảo hiểm y tế và chứng minh thư đến Phòng Y tế Học đường tại Block C để thực hiện kiểm tra sức khỏe từ ngày 10/06 đến ngày 15/06/2026.',
    contentEn: 'All incoming freshmen must present their medical insurance sheets and National IDs at the Block C Infirmary to undergo introductory diagnostics between June 10 and June 15, 2026.',
    pinned: false,
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString()
  }
];

const INITIAL_FAQS: FAQ[] = [
  {
    id: 'faq1',
    questionVi: 'Nhà ăn quân sự nằm ở đâu và mở cửa giờ nào?',
    questionEn: 'Where is the military cafeteria and when does it open?',
    answerVi: 'Nhà ăn phục vụ bữa sáng 06:00-08:00, trưa 11:00-13:00, tối 17:00-19:00 tại Khu liên hợp Nhà ăn A1, Tầng 1.',
    answerEn: 'It organizes breakfast at 06:00-08:00 AM, lunch 11:00-01:00 PM, dinner 05:00-07:00 PM daily in A1 Cafeteria block on the 1st level.',
    category: 'Cafeteria'
  },
  {
    id: 'faq2',
    questionVi: 'Tôi có thể rút tiền ATM ở đâu gần nhất?',
    questionEn: 'Where is the nearest ATM?',
    answerVi: 'Trụ rút tiền ATM của Agribank nằm ngay sảnh tòa nhà hành chính trung tâm (Tòa A), phục vụ 24/7.',
    answerEn: 'The nearest Agribank ATM resides inside the major Lobby of the Central Block A administration structure, accessible 24/7.',
    category: 'ATM'
  },
  {
    id: 'faq3',
    questionVi: 'Khu vực ký túc xá có phủ sóng mạng wifi không?',
    questionEn: 'Is there wireless internet in the dorms?',
    answerVi: 'Có, Ký túc xá Khu B được trang bị mạng WiFi tốc độ cao miễn phí. Thông tin mật khẩu đăng nhập dán tại bảng tin tầng trệt mỗi block.',
    answerEn: 'Yes, Zone B Dorm is completely outfitted with free high-capacity WiFi networks. Connection passwords are displayed on structural boards on the ground floor.',
    category: 'WiFi'
  },
  {
    id: 'faq4',
    questionVi: 'Cần mang những vật dụng gì cho ngày đầu tiên tập trung?',
    questionEn: 'What should I bring on my first training day?',
    answerVi: 'Hãy đem theo giấy báo tập trung, đồ vệ sinh cá nhân (bàn chải, xà phòng, khăn mặt), bàn là quần áo, giày bít mũi thể thao, và tinh thần thể chất sẵn sàng!',
    answerEn: 'Please arrive carrying official registration transcripts, private shower kits (brushes, towels, soaps), iron, complete sneakers, and strong stamina!',
    category: 'First Day'
  },
  {
    id: 'faq5',
    questionVi: 'Nội quy ứng xử văn hóa cơ bản của học viên là gì?',
    questionEn: 'What are the main campus conduct guidelines?',
    answerVi: 'Đi xe tắt máy dắt bộ khi vào cổng, đeo thẻ sinh viên đầy đủ, tắt thiết bị điện khi rời phòng KTX, tôn trọng huấn luyện viên và tuân thủ giờ giấc báo thức.',
    answerEn: 'Walk motorbikes past main entry gates, display student identity cards publicly, power off electronics when quitting dorms, respect officers, and adhere strictly to morning drills.',
    category: 'Rules'
  }
];

// Load Database Store
let users: User[] = [...INITIAL_USERS];
let locations: Location[] = [...INITIAL_LOCATIONS];
let posts: Post[] = [...INITIAL_POSTS];
let comments: Comment[] = [...INITIAL_COMMENTS];
let reviews: Review[] = [...INITIAL_REVIEWS];
let announcements: Announcement[] = [...INITIAL_ANNOUNCEMENTS];
let favorites: Favorite[] = [];
let faqs: FAQ[] = [...INITIAL_FAQS];

// Save DB state to file helper
const persistData = () => {
  try {
    const backup = { users, locations, posts, comments, reviews, announcements, favorites, faqs };
    fs.writeFileSync(DB_FILE, JSON.stringify(backup, null, 2), 'utf-8');
  } catch (error) {
    console.error('Failed to save state to DB file', error);
  }
};

// Hydrate DB state from file if exists
const hydrateData = () => {
  if (fs.existsSync(DB_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
      if (parsed.users) users = parsed.users;
      if (parsed.locations) locations = parsed.locations;
      if (parsed.posts) posts = parsed.posts;
      if (parsed.comments) comments = parsed.comments;
      if (parsed.reviews) reviews = parsed.reviews;
      if (parsed.announcements) announcements = parsed.announcements;
      if (parsed.favorites) favorites = parsed.favorites;
      if (parsed.faqs) faqs = parsed.faqs;
      console.log('Successfully hydrated database from db.json');
    } catch (e) {
      console.log('Hydration failed/empty database, initializing defaults');
      persistData();
    }
  } else {
    persistData();
  }
};

hydrateData();

// Helper to update location ratings average
const recalculateLocationRating = (locationId: string) => {
  const locReviews = reviews.filter(r => r.locationId === locationId);
  if (locReviews.length === 0) return;
  const avg = locReviews.reduce((sum, r) => sum + r.rating, 0) / locReviews.length;
  const locIndex = locations.findIndex(l => l.id === locationId);
  if (locIndex !== -1) {
    locations[locIndex].rating = parseFloat(avg.toFixed(1));
    locations[locIndex].numRatings = locReviews.length;
    persistData();
  }
};

// --- AUTHENTICATION APIS ---
app.post('/api/register', (req, res) => {
  const { username, password, name, email } = req.body;
  
  if (!username || !password || !name || !email) {
    return res.status(400).json({ error: 'All fields are strictly required / Vui lòng điền đầy đủ thông tin' });
  }

  const existing = users.find(u => u.username.toLowerCase() === username.toLowerCase());
  if (existing) {
    return res.status(400).json({ error: 'Username already in use / Tên tài khoản đã tồn tại' });
  }

  const newUser: User = {
    id: 'usr_' + Math.random().toString(36).substr(2, 9),
    username,
    password, // Store as cleartext/simple for simulated environment
    role: 'student',
    name,
    email,
    avatar: `https://images.unsplash.com/photo-${['1535713875002-d1d0cf377fde', '1494790108377-be9c29b29330', '1570295999919-56ceb5ecca61', '1438761681033-6461ffad8d80'][Math.floor(Math.random() * 4)]}?auto=format&fit=crop&q=80&w=200`,
    banned: false,
    language: 'vi',
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  persistData();

  // Create clean client representation
  const { password: _, ...cleanUser } = newUser;
  res.json({ success: true, user: cleanUser });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Provide credentials / Vui lòng nhập tài khoản và mật khẩu' });
  }

  const found = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
  if (!found) {
    return res.status(401).json({ error: 'Incorrect username or password / Tai khoản hoặc mật khẩu không chính xác' });
  }

  if (found.banned) {
    return res.status(403).json({ error: 'Your account has been suspended / Tài khoản của bạn đã bị khóa' });
  }

  const { password: _, ...cleanUser } = found;
  res.json({ success: true, user: cleanUser });
});

app.post('/api/logout', (req, res) => {
  res.json({ success: true });
});

// --- USER MANAGEMENT APIS ---
app.get('/api/users', (req, res) => {
  // Return users with passwords safety-omitted
  const safeUsers = users.map(({ password, ...u }) => u);
  res.json(safeUsers);
});

app.get('/api/users/:id', (req, res) => {
  const found = users.find(u => u.id === req.params.id);
  if (!found) return res.status(404).json({ error: 'User not found' });
  const { password, ...safeUser } = found;
  res.json(safeUser);
});

app.put('/api/users/:id', (req, res) => {
  const { name, email, avatar, banned, language, role, password } = req.body;
  const index = users.findIndex(u => u.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'User not found' });

  // Update properties if provided
  if (name !== undefined) users[index].name = name;
  if (email !== undefined) users[index].email = email;
  if (avatar !== undefined) users[index].avatar = avatar;
  if (banned !== undefined) users[index].banned = banned;
  if (language !== undefined) users[index].language = language;
  if (role !== undefined) users[index].role = role;
  if (password !== undefined && password !== '') users[index].password = password;

  persistData();
  const { password: _, ...safeUser } = users[index];
  res.json({ success: true, user: safeUser });
});

app.delete('/api/users/:id', (req, res) => {
  const victimId = req.params.id;
  if (victimId === 'usr_admin') {
    return res.status(400).json({ error: 'Cannot delete primary Administrator' });
  }

  users = users.filter(u => u.id !== victimId);
  posts = posts.filter(p => p.userId !== victimId);
  comments = comments.filter(c => c.userId !== victimId);
  reviews = reviews.filter(r => r.userId !== victimId);
  favorites = favorites.filter(f => f.userId !== victimId);

  persistData();
  res.json({ success: true });
});

// --- LOCATIONS APIS ---
app.get('/api/locations', (req, res) => {
  res.json(locations);
});

app.post('/api/locations', (req, res) => {
  const {
    name,
    category,
    descriptionVi,
    descriptionEn,
    address,
    openingHoursVi,
    openingHoursEn,
    photos,
    googleMapsLink,
    approved
  } = req.body;

  if (!name || !category || !descriptionVi || !descriptionEn || !address) {
    return res.status(400).json({ error: 'Missing core location properties' });
  }

  const newLocation: Location = {
    id: 'loc_' + Math.random().toString(36).substr(2, 9),
    name,
    category,
    descriptionVi,
    descriptionEn,
    address,
    openingHoursVi: openingHoursVi || 'Mở cửa cả ngày / Open all day',
    openingHoursEn: openingHoursEn || 'Open all day',
    photos: photos && photos.length > 0 ? photos : ['https://images.unsplash.com/photo-1541252260730-0412e8e2108e?auto=format&fit=crop&q=80&w=800'],
    rating: 0,
    numRatings: 0,
    googleMapsLink: googleMapsLink || `https://maps.google.com/?q=${encodeURIComponent(name)}`,
    approved: approved !== undefined ? approved : false, // admin can choose true, student is false (pending)
    createdAt: new Date().toISOString()
  };

  locations.push(newLocation);
  persistData();
  res.json({ success: true, location: newLocation });
});

app.put('/api/locations/:id', (req, res) => {
  const index = locations.findIndex(l => l.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Location not found' });

  const {
    name,
    category,
    descriptionVi,
    descriptionEn,
    address,
    openingHoursVi,
    openingHoursEn,
    photos,
    googleMapsLink,
    approved
  } = req.body;

  if (name !== undefined) locations[index].name = name;
  if (category !== undefined) locations[index].category = category;
  if (descriptionVi !== undefined) locations[index].descriptionVi = descriptionVi;
  if (descriptionEn !== undefined) locations[index].descriptionEn = descriptionEn;
  if (address !== undefined) locations[index].address = address;
  if (openingHoursVi !== undefined) locations[index].openingHoursVi = openingHoursVi;
  if (openingHoursEn !== undefined) locations[index].openingHoursEn = openingHoursEn;
  if (photos !== undefined) locations[index].photos = photos;
  if (googleMapsLink !== undefined) locations[index].googleMapsLink = googleMapsLink;
  if (approved !== undefined) locations[index].approved = approved;

  persistData();
  res.json({ success: true, location: locations[index] });
});

app.delete('/api/locations/:id', (req, res) => {
  locations = locations.filter(l => l.id !== req.params.id);
  reviews = reviews.filter(r => r.locationId !== req.params.id);
  posts.forEach(p => {
    if (p.locationTagId === req.params.id) {
      delete p.locationTagId;
      delete p.locationTagName;
    }
  });

  persistData();
  res.json({ success: true });
});

// --- POSTS COMMUNITY APIS ---
app.get('/api/posts', (req, res) => {
  res.json(posts);
});

app.post('/api/posts', (req, res) => {
  const { caption, images, locationTagId, category, userId } = req.body;
  if (!caption && (!images || images.length === 0)) {
    return res.status(400).json({ error: 'Cannot create empty post / Không thể tạo bài viết rỗng' });
  }

  const postingUser = users.find(u => u.id === userId);
  if (!postingUser) return res.status(404).json({ error: 'User does not exist' });

  let taggedLocationName = undefined;
  if (locationTagId) {
    const loc = locations.find(l => l.id === locationTagId);
    if (loc) taggedLocationName = loc.name;
  }

  const newPost: Post = {
    id: 'post_' + Math.random().toString(36).substr(2, 9),
    userId: postingUser.id,
    username: postingUser.name,
    userAvatar: postingUser.avatar,
    caption: caption || '',
    images: images || [],
    locationTagId,
    locationTagName: taggedLocationName,
    likes: [],
    reports: [],
    approved: true, // Auto approved unless reported, admin can change
    pinned: false,
    category: category || 'Campus Life',
    createdAt: new Date().toISOString()
  };

  posts.unshift(newPost); // Top of the list
  persistData();
  res.json({ success: true, post: newPost });
});

app.put('/api/posts/:id', (req, res) => {
  const index = posts.findIndex(p => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Post not found' });

  const { caption, category, pinned, approved } = req.body;
  if (caption !== undefined) posts[index].caption = caption;
  if (category !== undefined) posts[index].category = category;
  if (pinned !== undefined) posts[index].pinned = pinned;
  if (approved !== undefined) posts[index].approved = approved;

  persistData();
  res.json({ success: true, post: posts[index] });
});

app.delete('/api/posts/:id', (req, res) => {
  posts = posts.filter(p => p.id !== req.params.id);
  comments = comments.filter(c => c.postId !== req.params.id);
  favorites = favorites.filter(f => f.itemId !== req.params.id);

  persistData();
  res.json({ success: true });
});

// Like/Dislike Post
app.post('/api/posts/:id/like', (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: 'Required userId' });

  const postIndex = posts.findIndex(p => p.id === req.params.id);
  if (postIndex === -1) return res.status(404).json({ error: 'Post not found' });

  const alreadyLiked = posts[postIndex].likes.includes(userId);
  if (alreadyLiked) {
    // Unlike
    posts[postIndex].likes = posts[postIndex].likes.filter(id => id !== userId);
  } else {
    // Like
    posts[postIndex].likes.push(userId);
  }

  persistData();
  res.json({ success: true, post: posts[postIndex] });
});

// Report Post / Flag content
app.post('/api/posts/:id/report', (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: 'Required userId' });

  const postIndex = posts.findIndex(p => p.id === req.params.id);
  if (postIndex === -1) return res.status(404).json({ error: 'Post not found' });

  if (!posts[postIndex].reports.includes(userId)) {
    posts[postIndex].reports.push(userId);
    persistData();
  }

  res.json({ success: true, message: 'Content flagged to administrator review / Đã báo cáo vi phạm' });
});

// --- COMMENTS COMMUNITY APIS ---
app.get('/api/posts/:postId/comments', (req, res) => {
  const postComments = comments.filter(c => c.postId === req.params.postId);
  res.json(postComments);
});

app.get('/api/comments', (req, res) => {
  res.json(comments);
});

app.post('/api/comments', (req, res) => {
  const { postId, userId, content } = req.body;
  if (!postId || !userId || !content) {
    return res.status(400).json({ error: 'Missing comment properties' });
  }

  const postingUser = users.find(u => u.id === userId);
  if (!postingUser) return res.status(404).json({ error: 'Posting user not found' });

  const newComment: Comment = {
    id: 'cmt_' + Math.random().toString(36).substr(2, 9),
    postId,
    userId,
    username: postingUser.name,
    userAvatar: postingUser.avatar,
    content,
    reports: [],
    approved: true,
    createdAt: new Date().toISOString()
  };

  comments.push(newComment);
  persistData();
  res.json({ success: true, comment: newComment });
});

app.delete('/api/comments/:id', (req, res) => {
  comments = comments.filter(c => c.id !== req.params.id);
  persistData();
  res.json({ success: true });
});

// Flag comment
app.post('/api/comments/:id/report', (req, res) => {
  const { userId } = req.body;
  const cmtIndex = comments.findIndex(c => c.id === req.params.id);
  if (cmtIndex === -1) return res.status(404).json({ error: 'Comment not found' });

  if (userId && !comments[cmtIndex].reports.includes(userId)) {
    comments[cmtIndex].reports.push(userId);
    persistData();
  }
  res.json({ success: true });
});

// --- FAVORITES SAVED FLOWS ---
app.get('/api/favorites/:userId', (req, res) => {
  const userFavs = favorites.filter(f => f.userId === req.params.userId);
  res.json(userFavs);
});

app.post('/api/favorites', (req, res) => {
  const { userId, itemId, type } = req.body;
  if (!userId || !itemId || !type) {
    return res.status(400).json({ error: 'Missing parameters' });
  }

  const existingIndex = favorites.findIndex(f => f.userId === userId && f.itemId === itemId);
  if (existingIndex !== -1) {
    // Unfavorite if exists
    favorites = favorites.filter((_, idx) => idx !== existingIndex);
    persistData();
    return res.json({ success: true, action: 'removed' });
  }

  const newFav: Favorite = {
    id: 'fav_' + Math.random().toString(36).substr(2, 9),
    userId,
    itemId,
    type,
    createdAt: new Date().toISOString()
  };

  favorites.push(newFav);
  persistData();
  res.json({ success: true, action: 'added', favorite: newFav });
});

// --- REVIEWS & RATINGS APIS ---
app.get('/api/reviews', (req, res) => {
  res.json(reviews);
});

app.post('/api/reviews', (req, res) => {
  const { locationId, userId, rating, comment } = req.body;
  if (!locationId || !userId || !rating || !comment) {
    return res.status(400).json({ error: 'Missing fields' });
  }

  const reviewingUser = users.find(u => u.id === userId);
  if (!reviewingUser) return res.status(404).json({ error: 'Reviewer user not found' });

  const newReview: Review = {
    id: 'rv_' + Math.random().toString(36).substr(2, 9),
    locationId,
    userId,
    username: reviewingUser.name,
    userAvatar: reviewingUser.avatar,
    rating: Number(rating),
    comment,
    createdAt: new Date().toISOString()
  };

  reviews.push(newReview);
  persistData();

  // Recalculate average score for this specific location
  recalculateLocationRating(locationId);

  res.json({ success: true, review: newReview });
});

// --- ANNOUNCEMENTS APIS ---
app.get('/api/announcements', (req, res) => {
  // Sort pinned first
  const sorted = [...announcements].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
  res.json(sorted);
});

app.post('/api/announcements', (req, res) => {
  const { titleVi, titleEn, contentVi, contentEn, pinned } = req.body;
  if (!titleVi || !titleEn || !contentVi || !contentEn) {
    return res.status(400).json({ error: 'Missing bilingual title or content' });
  }

  const newAnn: Announcement = {
    id: 'ann_' + Math.random().toString(36).substr(2, 9),
    titleVi,
    titleEn,
    contentVi,
    contentEn,
    pinned: pinned || false,
    createdAt: new Date().toISOString()
  };

  announcements.unshift(newAnn);
  persistData();
  res.json({ success: true, announcement: newAnn });
});

app.put('/api/announcements/:id', (req, res) => {
  const index = announcements.findIndex(a => a.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Announcement not found' });

  const { titleVi, titleEn, contentVi, contentEn, pinned } = req.body;
  if (titleVi !== undefined) announcements[index].titleVi = titleVi;
  if (titleEn !== undefined) announcements[index].titleEn = titleEn;
  if (contentVi !== undefined) announcements[index].contentVi = contentVi;
  if (contentEn !== undefined) announcements[index].contentEn = contentEn;
  if (pinned !== undefined) announcements[index].pinned = pinned;

  persistData();
  res.json({ success: true, announcement: announcements[index] });
});

app.delete('/api/announcements/:id', (req, res) => {
  announcements = announcements.filter(a => a.id !== req.params.id);
  persistData();
  res.json({ success: true });
});

// --- FAQS APIS ---
app.get('/api/faqs', (req, res) => {
  res.json(faqs);
});

app.post('/api/faqs', (req, res) => {
  const { questionVi, questionEn, answerVi, answerEn, category } = req.body;
  if (!questionVi || !questionEn || !answerVi || !answerEn) {
    return res.status(400).json({ error: 'Missing bilingual FAQ details' });
  }

  const newFaq: FAQ = {
    id: 'faq_' + Math.random().toString(36).substr(2, 9),
    questionVi,
    questionEn,
    answerVi,
    answerEn,
    category: category || 'General / Chung'
  };

  faqs.push(newFaq);
  persistData();
  res.json({ success: true, faq: newFaq });
});

app.put('/api/faqs/:id', (req, res) => {
  const index = faqs.findIndex(f => f.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'FAQ not found' });

  const { questionVi, questionEn, answerVi, answerEn, category } = req.body;
  if (questionVi !== undefined) faqs[index].questionVi = questionVi;
  if (questionEn !== undefined) faqs[index].questionEn = questionEn;
  if (answerVi !== undefined) faqs[index].answerVi = answerVi;
  if (answerEn !== undefined) faqs[index].answerEn = answerEn;
  if (category !== undefined) faqs[index].category = category;

  persistData();
  res.json({ success: true, faq: faqs[index] });
});

app.delete('/api/faqs/:id', (req, res) => {
  faqs = faqs.filter(f => f.id !== req.params.id);
  persistData();
  res.json({ success: true });
});

// --- CODE COMPLIANCY MODERATOR & ADMIN STATISTICS APIS ---
app.get('/api/admin/stats', (req, res) => {
  const totalUsers = users.length;
  const totalPosts = posts.length;
  const totalComments = comments.length;
  const totalReviews = reviews.length;
  const totalLocations = locations.length;
  
  // Pending approvals (locations not approved, or posts marked unapproved)
  const pendingApprovals = locations.filter(l => !l.approved).length;

  // Reported counts
  const reportedPosts = posts.filter(p => p.reports && p.reports.length > 0).length;
  const reportedComments = comments.filter(c => c.reports && c.reports.length > 0).length;
  const reportedContent = reportedPosts + reportedComments;

  res.json({
    totalUsers,
    totalPosts,
    totalComments,
    totalReviews,
    totalLocations,
    pendingApprovals,
    reportedContent
  });
});

app.get('/api/admin/analytics', (req, res) => {
  // Most viewed locations (simulated views via ratings/location popularity)
  const mostViewedLocations = locations
    .map(l => ({ name: l.name, category: l.category, rating: l.rating, numRatings: l.numRatings }))
    .sort((a, b) => b.numRatings - a.numRatings)
    .slice(0, 5);

  // Most active users calculation
  const mostActiveUsers = users.map(u => {
    const postCount = posts.filter(p => p.userId === u.id).length;
    const reviewCount = reviews.filter(r => r.userId === u.id).length;
    return { username: u.username, postCount, reviewCount };
  }).sort((a, b) => (b.postCount + b.reviewCount) - (a.postCount + a.reviewCount)).slice(0, 5);

  // Most popular posts (based on likes)
  const mostPopularPosts = posts
    .map(p => ({ id: p.id, username: p.username, likesCount: p.likes.length, caption: p.caption }))
    .sort((a, b) => b.likesCount - a.likesCount)
    .slice(0, 5);

  // Most rated locations (number of reviews)
  const mostRatedLocations = locations
    .map(l => ({ name: l.name, category: l.category, rating: l.rating, count: l.numRatings }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Simple timeline simulation
  const userActivityStats = [
    { date: '2026-06-01', loginCount: 12, postsCreated: 1 },
    { date: '2026-06-02', loginCount: 20, postsCreated: 3 },
    { date: '2026-06-03', loginCount: 15, postsCreated: 2 },
    { date: '2026-06-04', loginCount: 25, postsCreated: 4 },
    { date: '2026-06-05', loginCount: 32, postsCreated: 5 },
    { date: '2026-06-06', loginCount: 45, postsCreated: 6 }
  ];

  res.json({
    mostViewedLocations,
    mostActiveUsers,
    mostPopularPosts,
    mostRatedLocations,
    userActivityStats
  });
});

// --- VITE DEV / PRODUCTION MIDDLEWARE ---
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Freshman Navigator Community server booted at http://localhost:${PORT}`);
  });
}

startServer();
