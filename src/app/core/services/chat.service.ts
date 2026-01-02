import { Injectable, inject, signal } from '@angular/core';
import { 
  Firestore, collection, addDoc, query, orderBy, onSnapshot, doc, updateDoc, serverTimestamp, arrayUnion
} from '@angular/fire/firestore';
import { AuthService } from './auth.service';

export interface Message {
  text: string;
  senderId: string;
  timestamp: any;
}

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private firestore = inject(Firestore);
  private auth = inject(AuthService);

  // Signal to hold the current conversation's messages
  messages = signal<Message[]>([]);

  // 1. Listen to a specific Chat Room
  listenToChat(chatId: string) {
    // Reference to: matches/{chatId}/messages
    const messagesRef = collection(this.firestore, `matches/${chatId}/messages`);
    
    // Order by time so oldest is at the top
    const q = query(messagesRef, orderBy('timestamp', 'asc'));

    // Real-time listener
    return onSnapshot(q, (snapshot) => {
      const msgs: Message[] = [];
      snapshot.forEach(doc => {
        msgs.push(doc.data() as Message);
      });
      this.messages.set(msgs);
    });
  }

  

  async sendMessage(chatId: string, text: string) {
    const myUid = this.auth.currentUser()?.uid;
    if (!myUid || !text.trim()) return;

    const messagesRef = collection(this.firestore, `matches/${chatId}/messages`);
    await addDoc(messagesRef, {
      text: text,
      senderId: myUid,
      timestamp: serverTimestamp()
    });

    // Update the Match Document
    const matchDoc = doc(this.firestore, `matches/${chatId}`);
    await updateDoc(matchDoc, {
      lastMessage: text,
      timestamp: serverTimestamp(),
      readBy: [myUid] // <--- RESET: Only the sender has read this new message
    });
  }

  // 2. NEW: Mark a chat as read (add myself to the list)
  async markChatAsRead(chatId: string) {
    const myUid = this.auth.currentUser()?.uid;
    if (!myUid) return;

    const matchDoc = doc(this.firestore, `matches/${chatId}`);
    await updateDoc(matchDoc, {
      readBy: arrayUnion(myUid) // <--- APPEND: Add me to the list of readers
    });
  }
}