export type UserRole = 'merchant' | 'customer';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  photoURL?: string;
  rating?: number;
  bio?: string;
  storeName?: string;
}

export interface Stream {
  id: string;
  merchantId: string;
  merchantName: string;
  storeName?: string;
  merchantPhoto?: string;
  title: string;
  status: 'live' | 'offline';
  viewersCount: number;
  followersCount?: number;
  rating?: number;
  startedAt: string;
}

export interface Auction {
  id: string;
  streamId: string;
  itemName: string;
  itemImage?: string;
  currentBid: number;
  highestBidderId?: string;
  highestBidderName?: string;
  endTime: string;
  status: 'active' | 'ended';
}

export interface Chat {
  id: string;
  participants: string[];
  lastMessage?: string;
  lastMessageTime?: string;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  timestamp: string;
  mediaUrl?: string;
  mediaType?: 'photo' | 'video';
  expiresAt?: string;
  visibilityDuration?: number;
}
