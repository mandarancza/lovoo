import { Injectable, inject, signal } from '@angular/core';
import { Firestore, collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, doc, updateDoc, arrayUnion } from '@angular/fire/firestore';
import { AuthService } from './auth.service';

export interface ChatMessage {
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
  
  messages = signal<ChatMessage[]>([]);
  private unsubscribe: any;

  listenToChat(chatId: string) {
    if (this.unsubscribe) this.unsubscribe();

    const messagesRef = collection(this.firestore, `matches/${chatId}/messages`);
    const q = query(messagesRef, orderBy('timestamp', 'asc'));

    this.unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => doc.data() as ChatMessage);
      this.messages.set(msgs);
    });

    return this.unsubscribe;
  }

  async sendMessage(chatId: string, text: string) {
    const myUid = this.auth.currentUser()?.uid;
    if (!myUid || !text.trim()) return;

    // 1. Add Message to Subcollection
    const messagesRef = collection(this.firestore, `matches/${chatId}/messages`);
    await addDoc(messagesRef, {
      text: text,
      senderId: myUid,
      timestamp: serverTimestamp()
    });

    // 2. Update Main Match Document (for the list view)
    const matchRef = doc(this.firestore, `matches/${chatId}`);
    await updateDoc(matchRef, {
      lastMessage: text,
      timestamp: serverTimestamp(),
      readBy: [myUid] // Mark as read by me, unread by them
    });
  }

  async markChatAsRead(chatId: string) {
    const myUid = this.auth.currentUser()?.uid;
    if (!myUid) return;

    const matchRef = doc(this.firestore, `matches/${chatId}`);
    await updateDoc(matchRef, {
      readBy: arrayUnion(myUid)
    });
  }
}