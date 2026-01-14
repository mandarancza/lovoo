import { Component, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SwipeService, UserProfile } from '../../core/services/swipe.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.html',
  styleUrls: ['./profile.scss']
})
export class Profile {
  private swipeService = inject(SwipeService);
  private router = inject(Router);
  private auth = inject(AuthService);
  
  profile = signal<UserProfile | null>(null);
  saving = signal(false);

  constructor() {
    effect(() => {
      if (this.auth.currentUser()) {
        this.swipeService.getCurrentUserProfile().then(p => {
          if (p && !p.photos) p.photos = [];
          this.profile.set(p);
        });
      }
    });
  }

  async save() {
    if (!this.profile()) return;
    this.saving.set(true);
    await this.swipeService.updateUserProfile(this.profile()!);
    this.saving.set(false);
    this.router.navigate(['/home']);
  }

async resetSwipes() {
    if (confirm('This will reset all your swipes and matches. You will see everyone again. Continue?')) {
      await this.swipeService.resetSwipes();
      alert('Swipes reset!');
    }
  }

  updateMainPhoto() {
    const url = prompt('Enter URL for profile picture:');
    if (url) this.profile.update(p => p ? ({ ...p, photoURL: url }) : null);
  }

  addPhoto() {
    const url = prompt('Enter URL for gallery photo:');
    if (url) this.profile.update(p => p ? ({ ...p, photos: [...(p.photos || []), url] }) : null);
  }

  removePhoto(index: number) {
    this.profile.update(p => {
      if (!p || !p.photos) return p;
      const newPhotos = [...p.photos];
      newPhotos.splice(index, 1);
      return { ...p, photos: newPhotos };
    });
  }

  logout() {
    this.auth.logout();
  }
}
  