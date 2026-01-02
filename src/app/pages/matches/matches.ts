import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SwipeService } from '../../core/services/swipe.service';
import { AuthService } from '../../core/services/auth.service';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';

@Component({
  selector: 'app-matches',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="h-full bg-white pb-20">
      
      <div class="p-6 pt-12 bg-white border-b border-gray-100">
        <h1 class="text-3xl font-bold text-rose-500">Messages</h1>
        <p class="text-gray-400 text-sm mt-1">Recent matches</p>
      </div>

      <div class="p-4 space-y-4">
        
        @if (detailedMatches().length === 0) {
          <div class="text-center mt-20 opacity-50">
            <span class="material-icons text-6xl text-gray-300">favorite_border</span>
            <p class="mt-4">No matches yet. Keep swiping!</p>
          </div>
        }

        @for (m of detailedMatches(); track m.chatId) {
          <a [routerLink]="['/chat', m.chatId]" class="flex items-center gap-4 p-3 hover:bg-gray-50 rounded-xl transition cursor-pointer">
            
            <img [src]="m.photoURL || 'https://via.placeholder.com/150'" 
                 class="w-16 h-16 rounded-full object-cover border-2 border-rose-100">
            
            <div class="flex-1 min-w-0"> <h3 class="font-bold text-gray-800 text-lg">{{ m.name }}</h3>
  
              <p class="text-sm truncate pr-4" 
                [ngClass]="{
                  'font-bold text-black': !m.isRead, 
                  'text-gray-500': m.isRead
                }">
                
                @if (!m.isRead) {
                  <span class="inline-block w-2 h-2 bg-blue-500 rounded-full mr-1"></span>
                }
                
                {{ m.lastMessage }}
              </p>

            </div>

            <span class="material-icons text-gray-300">chevron_right</span>
          </a>
        }

      </div>
    </div>
  `
})
export class Matches implements OnInit {
  private swipeService = inject(SwipeService);
  private auth = inject(AuthService);
  private firestore = inject(Firestore);

  // Holds the formatted data (Name, Photo) for the UI
  detailedMatches = signal<any[]>([]);

  ngOnInit() {
    // 1. Start listening for matches
    this.swipeService.listenToMatches();

    // 2. Watch the signal and fetch details when it changes
    // (We use an effect or just manual subscription logic here. 
    //  For simplicity in Angular 21, let's just react to the signal changes manually 
    //  using the framework's reactivity, but here is a simple fetcher:)
    
    // NOTE: In a real app we would use computed() or effect(), 
    // but fetching async data inside computed is tricky. 
    // Let's use a simple interval check or subscription for now to keep it easy.
    // Ideally, we wait for 'myMatches' to have data.
    
    // Let's just hook into the service's signal directly in a simple way:
    // This is a "quick fix" logic to load names.
    const interval = setInterval(async () => {
      const rawMatches = this.swipeService.myMatches();
      if (rawMatches.length > 0 && this.detailedMatches().length === 0) {
        await this.loadUserDetails(rawMatches);
      }
    }, 1000);
  }

  // In MatchesComponent

async loadUserDetails(rawMatches: any[]) {
  const myUid = this.auth.currentUser()?.uid;
  const details = [];

  for (const match of rawMatches) {
    const otherUid = match.users.find((u: string) => u !== myUid);
    
    if (otherUid) {
      const userSnap = await getDoc(doc(this.firestore, `users/${otherUid}`));
      if (userSnap.exists()) {
        const userData = userSnap.data();
        
        // CHECK: Is my UID in the 'readBy' list?
        // If the array doesn't exist yet (old matches), assume it's read (true)
        const isRead = match.readBy ? match.readBy.includes(myUid) : true;

        details.push({
          chatId: match.id,
          name: userData['name'],
          photoURL: userData['photoURL'],
          
          // Pass the message data to the UI
          lastMessage: match.lastMessage || 'Start a conversation',
          isRead: isRead 
        });
      }
    }
  }
  this.detailedMatches.set(details);
}
}