import { Component, inject, OnInit, OnDestroy, signal, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink, Router } from '@angular/router'; // Added Router
import { ChatService } from '../../core/services/chat.service';
import { AuthService } from '../../core/services/auth.service';
import { SwipeService } from '../../core/services/swipe.service'; // <--- Import SwipeService
import { Firestore, doc, getDoc } from '@angular/fire/firestore';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './chat.html',
  styleUrls: ['./chat.scss']
})
export class Chat implements OnInit, OnDestroy, AfterViewChecked {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private chatService = inject(ChatService);
  private swipeService = inject(SwipeService);
  private auth = inject(AuthService);
  private firestore = inject(Firestore);

  messages = this.chatService.messages;
  
  chatId = '';
  newMessage = '';
  chatPartner = signal<any>(null);
  private unsubscribe: any;

  // For auto-scrolling
  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

  async ngOnInit() {
    this.chatId = this.route.snapshot.paramMap.get('id') || '';
    
    if (this.chatId) {
      this.unsubscribe = this.chatService.listenToChat(this.chatId);
      this.chatService.markChatAsRead(this.chatId);
      await this.loadChatPartnerInfo();
    }
  }

  isMe(senderId: string) {
    return senderId === this.auth.currentUser()?.uid;
  }

  async send() {
    if (!this.newMessage.trim()) return;
    
    const text = this.newMessage;
    this.newMessage = ''; 
    
    await this.chatService.sendMessage(this.chatId, text);
  }

  async unmatchUser() {
    if (confirm('Are you sure you want to unmatch? This conversation will be deleted forever.')) {
      await this.swipeService.unmatch(this.chatId);
      this.router.navigate(['/matches']);
    }
  }

  async loadChatPartnerInfo() {
    const myUid = this.auth.currentUser()?.uid;
    
    const matchRef = doc(this.firestore, `matches/${this.chatId}`);
    const matchSnap = await getDoc(matchRef);

    if (matchSnap.exists()) {
      const data = matchSnap.data() as any;
      const users = data['users'] as string[];
      
      const otherUid = users.find(u => u !== myUid);

      if (otherUid) {
        const userSnap = await getDoc(doc(this.firestore, `users/${otherUid}`));
        if (userSnap.exists()) {
          this.chatPartner.set(userSnap.data());
        }
      }
    }
  }

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  scrollToBottom(): void {
    try {
      this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
    } catch(err: any) { }
  }

  ngOnDestroy() {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
  }
}