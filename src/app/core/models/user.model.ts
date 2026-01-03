// src/app/core/models/user.model.ts

export interface UserProfile {
  uid: string;
  name: string;
  email?: string;
  photoURL: string;
  bio: string;
  age: number;
  location?: string;
  gender: 'male' | 'female' | 'everyone';
  genderPreference: 'male' | 'female' | 'everyone';
}

export interface ChatMessage {
  text: string;
  senderId: string;
  timestamp: any;
}

export interface ChatConversation {
  chatId: string;
  name: string;
  photoURL: string;
  lastMessage: string;
  timestamp: any;
  isRead: boolean;
}