import { Component, inject, OnInit, OnDestroy, signal, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ChatService } from '../../core/services/chat.service';
import { AuthService } from '../../core/services/auth.service';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="flex flex-col h-screen bg-gray-50">

      <div class="bg-white p-4 shadow-sm flex items-center gap-4 z-10 border-b border-gray-200">
        <a routerLink="/matches" class="text-gray-500 hover:text-rose-500">
          <span class="material-icons">arrow_back</span>
        </a>
        
        <img [src]="chatPartner()?.photoURL || 'https://via.placeholder.com/150'" 
             class="w-10 h-10 rounded-full object-cover">
        
        <h2 class="font-bold text-lg text-gray-800">
          {{ chatPartner()?.name || 'Loading...' }}
        </h2>
      </div>

      <div #scrollContainer class="flex-1 overflow-y-auto p-4 space-y-4">
        
        @for (msg of messages(); track msg.timestamp) {
          <div class="flex" 
               [ngClass]="{'justify-end': isMe(msg.senderId), 'justify-start': !isMe(msg.senderId)}">
            
            <div class="max-w-[70%] p-3 rounded-2xl shadow-sm text-sm"
                 [ngClass]="{
                   'bg-rose-500 text-white rounded-tr-none': isMe(msg.senderId),
                   'bg-white text-gray-800 border border-gray-200 rounded-tl-none': !isMe(msg.senderId)
                 }">
              {{ msg.text }}
            </div>

          </div>
        }

      </div>

      <div class="p-4 bg-white border-t border-gray-200 flex gap-2">
        <input type="text" 
               [(ngModel)]="newMessage" 
               (keydown.enter)="send()"
               placeholder="Type a message..." 
               class="flex-1 bg-gray-100 rounded-full px-4 py-3 outline-none focus:ring-2 focus:ring-rose-500 transition">
        
        <button (click)="send()" 
                [disabled]="!newMessage.trim()"
                class="w-12 h-12 bg-rose-500 text-white rounded-full flex items-center justify-center hover:bg-rose-600 disabled:opacity-50 transition shadow-lg">
          <span class="material-icons text-xl">send</span>
        </button>
      </div>

    </div>
  `
})
export class Chat implements OnInit, OnDestroy, AfterViewChecked {
  private route = inject(ActivatedRoute);
  private chatService = inject(ChatService);
  private auth = inject(AuthService);
  private firestore = inject(Firestore);

  // Signal for the list of messages
  messages = this.chatService.messages;
  
  // Local state
  chatId = '';
  newMessage = '';
  chatPartner = signal<any>(null);
  private unsubscribe: any;

  // For auto-scrolling
  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

  async ngOnInit() {
    // 1. Get the Chat ID from the URL (e.g. /chat/abc_123)
    this.chatId = this.route.snapshot.paramMap.get('id') || '';
    
    if (this.chatId) {
      // 2. Start listening for messages
      this.unsubscribe = this.chatService.listenToChat(this.chatId);

      this.chatService.markChatAsRead(this.chatId);
      
      // 3. Load the other person's name
      await this.loadChatPartnerInfo();
    }
  }

  // Identify if a message was sent by ME
  isMe(senderId: string) {
    return senderId === this.auth.currentUser()?.uid;
  }

  async send() {
    if (!this.newMessage.trim()) return;
    
    const text = this.newMessage;
    this.newMessage = ''; // Clear input immediately for speed
    
    await this.chatService.sendMessage(this.chatId, text);
  }

  // Helper to find out who we are talking to
  async loadChatPartnerInfo() {
    const myUid = this.auth.currentUser()?.uid;
    
    // Get the Match Document first to find the User IDs
    const matchRef = doc(this.firestore, `matches/${this.chatId}`);
    const matchSnap = await getDoc(matchRef);

    if (matchSnap.exists()) {
      const users = matchSnap.data()['users'] as string[];
      // Find the ID that isn't mine
      const otherUid = users.find(u => u !== myUid);

      if (otherUid) {
        // Fetch their profile
        const userSnap = await getDoc(doc(this.firestore, `users/${otherUid}`));
        if (userSnap.exists()) {
          this.chatPartner.set(userSnap.data());
        }
      }
    }
  }

  // Auto-scroll to bottom whenever view updates (new message)
  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  scrollToBottom(): void {
    try {
      this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
    } catch(err) { }
  }

  ngOnDestroy() {
    // Stop listening when we leave the page to save data
    if (this.unsubscribe) {
      this.unsubscribe();
    }
  }

  
}