import { Component, inject, OnInit, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SwipeService, UserProfile } from '../../core/services/swipe.service';
import { UserCard } from './user-card'; 
import { Router } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, UserCard, FormsModule],
  styleUrls: ['./home.scss'],
  templateUrl: './home.html'
})
export class Home implements OnInit {
  private swipeService = inject(SwipeService);
  private router = inject(Router);

  loading = signal(true);
  currentIndex = signal(0);
  animationState = signal<'idle' | 'left' | 'right'>('idle');
  
  matchUser = this.swipeService.currentMatch;
  currentUser = signal<UserProfile | null>(null);

  showFilters = signal(false);
  minAge = 18;
  maxAge = 99;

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
    const currentFilter = this.swipeService.ageFilter();
    this.minAge = currentFilter.min;
    this.maxAge = currentFilter.max;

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

  toggleFilters() {
    if (!this.showFilters()) {
      const current = this.swipeService.ageFilter();
      this.minAge = current.min;
      this.maxAge = current.max;
    }
    this.showFilters.update(v => !v);
  }

  async applyFilters() {
    this.swipeService.ageFilter.set({ min: this.minAge, max: this.maxAge });
    this.showFilters.set(false);
    await this.refresh();
  }

  validateRange() {
    if (this.minAge > this.maxAge) {
      const temp = this.minAge;
      this.minAge = this.maxAge;
      this.maxAge = temp;
    }
  }

  getMinPercent() {
    return ((this.minAge - 18) / (99 - 18)) * 100;
  }

  getMaxPercent() {
    return ((this.maxAge - 18) / (99 - 18)) * 100;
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

    this.animationState.set(direction);

    setTimeout(() => {
      this.swipeService.recordSwipe(user, direction);
      
      this.currentIndex.update(i => i + 1);
      this.updateCurrentUser();
      this.animationState.set('idle');
    }, 300);
  }

  closeMatch() {
    this.swipeService.currentMatch.set(null);
  }

  async goToChat() {
    const user = this.matchUser();
    if (!user) return;

    this.closeMatch();
    this.router.navigate(['/matches']);
  }
}