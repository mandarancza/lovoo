import { Component, inject, OnInit, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SwipeService, UserProfile } from '../../core/services/swipe.service';
import { UserCard } from './user-card'; 

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, UserCard],
  template: `
    <div class="h-full bg-gray-100 flex flex-col items-center justify-center p-4 overflow-hidden relative">

      @if (matchUser()) {
        <div class="absolute inset-0 z-50 bg-black/80 flex flex-col items-center justify-center animate-fade-in p-6 text-center">
          <h1 class="text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-orange-500 italic mb-6">
            It's a Match!
          </h1>
          <img [src]="matchUser()?.photoURL" class="w-32 h-32 rounded-full border-4 border-white mb-4">
          <p class="text-white text-xl mb-8">You and {{ matchUser()?.name }} like each other.</p>
          
          <button (click)="closeMatch()" 
                  class="bg-white text-rose-500 font-bold px-8 py-3 rounded-full hover:scale-105 transition">
            Keep Swiping
          </button>
        </div>
      }

      @if (loading()) {
        <div class="animate-pulse flex flex-col items-center">
          <div class="w-20 h-20 bg-gray-300 rounded-full mb-4"></div>
          <p class="text-gray-400">Finding people nearby...</p>
        </div>
      }

      @else if (!currentUser()) {
        <div class="text-center">
          <span class="material-icons text-6xl text-gray-300">style</span>
          <h2 class="text-xl text-gray-500 mt-2">That's everyone!</h2>
          <button (click)="refresh()" class="mt-4 text-rose-500 font-bold">Refresh List</button>
        </div>
      }

      @else {
        <div class="transition-transform duration-500 ease-out"
             [ngClass]="{
               'translate-x-[150%] rotate-12 opacity-0': animationState() === 'right',
               '-translate-x-[150%] -rotate-12 opacity-0': animationState() === 'left',
               'translate-x-0': animationState() === 'idle'
             }">
           
           <app-user-card [profile]="currentUser()!" />
           
        </div>

        <div class="flex gap-8 mt-8 z-10">
          <button (click)="triggerSwipe('left')" [disabled]="animationState() !== 'idle'"
                  class="w-16 h-16 rounded-full bg-white shadow-lg text-rose-500 border border-gray-100 flex items-center justify-center hover:scale-110 active:scale-95 transition">
            <span class="material-icons text-3xl">close</span>
          </button>

          <button (click)="triggerSwipe('right')" [disabled]="animationState() !== 'idle'"
                  class="w-16 h-16 rounded-full bg-gradient-to-r from-rose-500 to-pink-600 shadow-lg text-white flex items-center justify-center hover:scale-110 active:scale-95 transition">
            <span class="material-icons text-3xl">favorite</span>
          </button>
        </div>
      }
    </div>
  `
})
export class Home implements OnInit {
  private swipeService = inject(SwipeService);
  
  // Local UI State
  loading = signal(true);
  currentIndex = signal(0);
  animationState = signal<'idle' | 'left' | 'right'>('idle');
  
  // Read Signals from Service
  matchUser = this.swipeService.currentMatch; // Connects to the service popup signal
  currentUser = signal<UserProfile | null>(null);

  async ngOnInit() {
    await this.refresh();
  }

  async refresh() {
    this.loading.set(true);
    await this.swipeService.fetchUsersToSwipe();
    this.updateCurrentUser();
    this.loading.set(false);
  }

  updateCurrentUser() {
    const list = this.swipeService.potentialMatches();
    const index = this.currentIndex();
    this.currentUser.set(list[index] || null);
  }

  triggerSwipe(direction: 'left' | 'right') {
    const user = this.currentUser();
    if (!user) return;

    // 1. Trigger Animation
    this.animationState.set(direction);

    // 2. Wait 300ms for animation to finish, then process logic
    setTimeout(() => {
      this.swipeService.recordSwipe(user, direction);
      
      // Reset for next card
      this.currentIndex.update(i => i + 1);
      this.updateCurrentUser();
      this.animationState.set('idle'); // Bring next card into view
    }, 300);
  }

  closeMatch() {
    this.swipeService.currentMatch.set(null); // Hide popup
  }
}