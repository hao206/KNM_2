/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'guest' | 'student' | 'admin';

export interface User {
  id: string;
  username: string;
  password?: string; // Kept secure, omitted on client response
  role: UserRole;
  name: string;
  email: string;
  avatar: string;
  banned: boolean;
  language: 'vi' | 'en';
  createdAt: string;
}

export type LocationCategory =
  | 'Food & Dining'
  | 'Dormitory'
  | 'Study Areas'
  | 'Sports Facilities'
  | 'Healthcare'
  | 'Transportation'
  | 'Convenience Stores'
  | 'Entertainment';

export interface Location {
  id: string;
  name: string;
  category: LocationCategory;
  descriptionVi: string;
  descriptionEn: string;
  address: string;
  openingHoursVi: string;
  openingHoursEn: string;
  photos: string[];
  rating: number; // calculated average
  numRatings: number;
  googleMapsLink: string;
  approved: boolean;
  createdAt: string;
}

export type PostCategory =
  | 'Food'
  | 'Dormitory'
  | 'Sports'
  | 'Study Areas'
  | 'Transportation'
  | 'Healthcare'
  | 'Campus Life'
  | 'Tips & Tricks';

export interface Post {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  caption: string;
  images: string[];
  locationTagId?: string; // References a Location ID
  locationTagName?: string; // Denormalized name for easier rendering
  likes: string[]; // array of User IDs who liked
  reports: string[]; // array of User IDs who reported
  approved: boolean;
  pinned: boolean;
  category: PostCategory;
  createdAt: string;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  reports: string[]; // array of User IDs who reported
  approved: boolean; // default approved, toggleable
  createdAt: string;
}

export interface Review {
  id: string;
  locationId: string;
  userId: string;
  username: string;
  userAvatar: string;
  rating: number; // 1 to 5
  comment: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  titleVi: string;
  titleEn: string;
  contentVi: string;
  contentEn: string;
  pinned: boolean;
  createdAt: string;
}

export interface Favorite {
  id: string;
  userId: string;
  itemId: string; // postId or locationId
  type: 'post' | 'location';
  createdAt: string;
}

export interface SystemStats {
  totalUsers: number;
  totalPosts: number;
  totalComments: number;
  totalReviews: number;
  totalLocations: number;
  pendingApprovals: number;
  reportedContent: number;
}

export interface AnalyticsData {
  mostViewedLocations: { name: string; category: string; rating: number }[];
  mostActiveUsers: { username: string; postCount: number; reviewCount: number }[];
  mostPopularPosts: { id: string; username: string; likesCount: number; caption: string }[];
  mostRatedLocations: { name: string; category: string; count: number; rating: number }[];
  userActivityStats: { date: string; loginCount: number; postsCreated: number }[];
}

export interface FAQ {
  id: string;
  questionVi: string;
  questionEn: string;
  answerVi: string;
  answerEn: string;
  category: string;
}
