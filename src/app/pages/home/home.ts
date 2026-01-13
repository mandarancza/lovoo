import { Component, inject, OnInit, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SwipeService, UserProfile } from '../../core/services/swipe.service';
import { UserCard } from './user-card'; 
import { Router } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, UserCard],
  template: `
<div class="flex flex-col items-center justify-center min-h-full w-full relative overflow-hidden p-2 md:p-4">
      @if (matchUser()) {
        <div class="absolute inset-0 z-50 bg-black/90 flex flex-col items-center justify-center animate-fade-in p-6 text-center">
          
          <h1 class="text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-orange-500 italic mb-6">
            It's a Match!
          </h1>
          
          <img [src]="matchUser()?.photoURL" class="w-32 h-32 rounded-full border-4 border-white mb-4 shadow-lg">
          
          <p class="text-white text-xl mb-8">
            You and {{ matchUser()?.name }} like each other.
          </p>
          
          <div class="flex flex-col gap-4 w-full max-w-xs">
            
            <button (click)="goToChat()" 
                    class="w-full bg-rose-500 text-white font-bold py-3 rounded-full hover:bg-rose-600 transition shadow-lg flex items-center justify-center gap-2">
              <span class="material-icons">chat</span>
              Send a Message
            </button>

            <button (click)="closeMatch()" 
                    class="w-full bg-transparent border-2 border-white text-white font-bold py-3 rounded-full hover:bg-white/10 transition">
              Keep Swiping
            </button>

          </div>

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
        <!-- Sort Controls -->
        <div class="absolute top-4 right-4 z-40 bg-white/80 backdrop-blur-sm rounded-full p-1 shadow-sm flex text-xs font-bold border border-gray-200">
          <button (click)="setSort('default')" [class.text-rose-500]="sortMode() === 'default'" class="px-3 py-1.5 rounded-full transition hover:bg-white">
            Recommended
          </button>
          <button (click)="setSort('distance')" [class.text-rose-500]="sortMode() === 'distance'" class="px-3 py-1.5 rounded-full transition hover:bg-white">
            Nearest
          </button>
          <button (click)="setSort('age')" [class.text-rose-500]="sortMode() === 'age'" class="px-3 py-1.5 rounded-full transition hover:bg-white">
            Youngest
          </button>
        </div>

        <div class="w-full max-w-sm transition-transform duration-500 ease-out"
             [ngClass]="{
               'translate-x-[150%] rotate-12 opacity-0': animationState() === 'right',
               '-translate-x-[150%] -rotate-12 opacity-0': animationState() === 'left',
               'translate-x-0': animationState() === 'idle'
             }">
           
           <app-user-card [profile]="currentUser()!" />
           
        </div>

        <div class="flex items-center gap-6 mt-4 md:mt-8 z-10">
          <button (click)="triggerSwipe('left')" [disabled]="animationState() !== 'idle'"
                  class="w-16 h-16 rounded-full bg-rose-500 shadow-lg text-white flex items-center justify-center hover:scale-110 active:scale-95 transition">
            <span class="material-icons text-3xl">close</span>
          </button>

          <!-- Super Like Button -->
          <button (click)="triggerSuperLike()" [disabled]="animationState() !== 'idle'"
                  class="w-16 h-16 rounded-full bg-blue-500 shadow-lg text-white flex items-center justify-center hover:scale-110 active:scale-95 transition">
            <span class="material-icons text-3xl">star</span>
          </button>

          <button (click)="triggerSwipe('right')" [disabled]="animationState() !== 'idle'"
                  class="w-16 h-16 rounded-full bg-green-500 shadow-lg text-white flex items-center justify-center hover:scale-110 active:scale-95 transition">
            <span class="material-icons text-3xl">favorite</span>
          </button>
        </div>
      }
    </div>
  `
})
export class Home implements OnInit {
  private swipeService = inject(SwipeService);
  private router = inject(Router); // <--- Inject Router

  // Local UI State
  loading = signal(true);
  currentIndex = signal(0);
  animationState = signal<'idle' | 'left' | 'right'>('idle');
  
  // Read Signals from Service
  matchUser = this.swipeService.currentMatch; // Connects to the service popup signal
  currentUser = signal<UserProfile | null>(null);
  sortMode = this.swipeService.sortPreference;

  constructor() {
    effect(() => {
      const list = this.swipeService.potentialMatches();
      if (list.length > 0) {
        this.loading.set(false);
        this.updateCurrentUser();
      }
    });
  }

  async ngOnInit() {
    // Wait for service to auto-fetch. If no users found after 2s, stop loading to show "No users" state.
    setTimeout(() => {
      if (this.loading()) this.loading.set(false);
    }, 2000);
  }

  async refresh() {
    this.loading.set(true);
    await this.swipeService.fetchUsersToSwipe();
    this.updateCurrentUser();
    this.loading.set(false);
  }

  async setSort(mode: 'default' | 'age' | 'distance') {
    this.loading.set(true);
    await this.swipeService.updateSortPreference(mode);
    this.updateCurrentUser();
    this.loading.set(false);
  }

  updateCurrentUser() {
    const list = this.swipeService.potentialMatches();
    const index = this.currentIndex();
    this.currentUser.set(list[index] || null);
  }

  async triggerSuperLike() {
    const user = this.currentUser();
    if (!user) return;

    const success = await this.swipeService.superLike(user);
    if (!success) {
      alert('You can only give 1 Super Like per day!');
      return;
    }

    // Animate like a right swipe but maybe we could add a blue effect later
    this.animationState.set('right');
    setTimeout(() => {
      this.currentIndex.update(i => i + 1);
      this.updateCurrentUser();
      this.animationState.set('idle');
    }, 300);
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

  async goToChat() {
    const user = this.matchUser();
    if (!user) return;

    // We need the Match ID to navigate. 
    // Since we just created it, we might not have the ID handy in the UI cleanly.
    // A simple trick: Go to the matches page, OR find the match ID from the service.
    
    // EASIEST WAY: Just go to the matches tab.
    this.closeMatch();
    this.router.navigate(['/matches']);
  }
}