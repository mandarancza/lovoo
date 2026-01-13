import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SwipeService, UserProfile } from '../../core/services/swipe.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="profile-container" *ngIf="profile(); else loading">
      <header class="header">
        <h1>Edit Profile</h1>
        <button class="save-btn" (click)="save()" [disabled]="saving()">
          {{ saving() ? 'Saving...' : 'Save Changes' }}
        </button>
      </header>

      <div class="grid-layout">
        <!-- Left Column: Photos -->
        <div class="column left-col">
          <div class="card profile-pic-card">
            <div class="img-wrapper">
              <img [src]="profile()?.photoURL" alt="Profile" class="main-avatar">
              <button class="edit-icon" (click)="updateMainPhoto()">✏️</button>
            </div>
            <p class="hint">Tap to change main photo</p>
          </div>

          <div class="card gallery-card">
            <div class="card-header">
              <h3>Gallery</h3>
              <button class="add-btn" (click)="addPhoto()">+</button>
            </div>
            <div class="gallery-grid">
              <div class="gallery-item" *ngFor="let photo of profile()?.photos; let i = index">
                <img [src]="photo">
                <button class="delete-btn" (click)="removePhoto(i)">×</button>
              </div>
              <div *ngIf="!profile()?.photos?.length" class="empty-state">
                No photos yet
              </div>
            </div>
          </div>
        </div>

        <!-- Right Column: Info -->
        <div class="column right-col">
          <div class="card info-card">
            <h3>About You</h3>
            
            <div class="form-group">
              <label>Display Name</label>
              <input [(ngModel)]="profile()!.name" type="text" placeholder="Name">
            </div>

            <div class="row">
              <div class="form-group half">
                <label>Age</label>
                <input [(ngModel)]="profile()!.age" type="number">
              </div>
              <div class="form-group half">
                <label>Gender</label>
                <select [(ngModel)]="profile()!.gender">
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="everyone">Non-binary</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label>Location</label>
              <div class="location-row">
                <span class="location-text" *ngIf="profile()?.location">
                  <ng-container *ngIf="profile()?.location?.city; else coords">
                    {{ profile()?.location?.city }}, {{ profile()?.location?.country }}
                  </ng-container>
                  <ng-template #coords>
                    {{ profile()?.location?.lat | number:'1.2-2' }}, {{ profile()?.location?.lng | number:'1.2-2' }}
                  </ng-template>
                </span>
                <button class="location-btn" (click)="updateLocation()">📍 Update Location</button>
              </div>
            </div>

            <div class="form-group">
              <label>Bio</label>
              <textarea [(ngModel)]="profile()!.bio" rows="4" placeholder="Tell us about yourself..."></textarea>
            </div>

            <div class="form-group">
              <label>Interested In</label>
              <select [(ngModel)]="profile()!.genderPreference">
                <option value="male">Men</option>
                <option value="female">Women</option>
                <option value="everyone">Everyone</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <button class="logout-btn" (click)="logout()">Log Out</button>
    </div>
    <ng-template #loading>
      <div class="loading">Loading profile...</div>
    </ng-template>
  `,
  styles: [`
    :host { display: block; height: 100vh; overflow-y: auto; }
    .profile-container { max-width: 900px; margin: 0 auto; padding: 20px; padding-bottom: 100px; font-family: sans-serif; }
    .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    .save-btn { background: #ff3b5c; color: white; border: none; padding: 10px 24px; border-radius: 30px; font-weight: 600; cursor: pointer; transition: opacity 0.2s; }
    .save-btn:disabled { opacity: 0.6; }
    
    .grid-layout { display: grid; grid-template-columns: 1fr 2fr; gap: 24px; }
    @media (max-width: 768px) { .grid-layout { grid-template-columns: 1fr; } }

    .card { background: white; border-radius: 16px; padding: 20px; box-shadow: 0 4px 20px rgba(0,0,0,0.05); margin-bottom: 24px; }
    
    .img-wrapper { position: relative; width: 150px; height: 150px; margin: 0 auto; }
    .main-avatar { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; border: 4px solid #fff; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
    .edit-icon { position: absolute; bottom: 0; right: 0; background: #333; color: white; border: none; width: 36px; height: 36px; border-radius: 50%; cursor: pointer; }
    .hint { text-align: center; color: #888; font-size: 0.85rem; margin-top: 10px; }

    .card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .add-btn { background: #f0f0f0; border: none; width: 32px; height: 32px; border-radius: 50%; font-size: 1.2rem; cursor: pointer; color: #333; }
    
    .gallery-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .gallery-item { position: relative; aspect-ratio: 1; }
    .gallery-item img { width: 100%; height: 100%; object-fit: cover; border-radius: 8px; }
    .delete-btn { position: absolute; top: -6px; right: -6px; background: red; color: white; border: none; width: 20px; height: 20px; border-radius: 50%; font-size: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center; }

    .form-group { margin-bottom: 16px; }
    .row { display: flex; gap: 16px; }
    .half { flex: 1; }
    label { display: block; font-size: 0.85rem; font-weight: 600; color: #555; margin-bottom: 6px; }
    input, select, textarea { width: 100%; padding: 12px; border: 1px solid #eee; border-radius: 10px; font-size: 1rem; background: #f9f9f9; transition: border 0.2s; box-sizing: border-box; }
    input:focus, select:focus, textarea:focus { border-color: #ff3b5c; outline: none; background: white; }
    
    .location-row { display: flex; align-items: center; gap: 10px; background: #f9f9f9; padding: 8px; border-radius: 10px; border: 1px solid #eee; }
    .location-text { font-size: 0.9rem; color: #555; font-family: monospace; }
    .location-btn { background: white; border: 1px solid #ddd; padding: 6px 12px; border-radius: 20px; cursor: pointer; font-size: 0.8rem; font-weight: 600; color: #555; margin-left: auto; }
    .location-btn:hover { background: #f0f0f0; }

    .loading { text-align: center; padding: 50px; color: #888; }
    .logout-btn { width: 100%; padding: 16px; background: #fee2e2; color: #ef4444; border: none; border-radius: 16px; font-weight: bold; margin-top: 32px; cursor: pointer; font-size: 1rem; transition: background 0.2s; }
    .logout-btn:hover { background: #fecaca; }
  `]
})
export class Profile {
  private swipeService = inject(SwipeService);
  private router = inject(Router);
  private auth = inject(AuthService);
  
  profile = signal<UserProfile | null>(null);
  saving = signal(false);

  constructor() {
    this.swipeService.getCurrentUserProfile().then(p => {
      if (p && !p.photos) p.photos = [];
      this.profile.set(p);
    });
  }

  async save() {
    if (!this.profile()) return;
    this.saving.set(true);
    await this.swipeService.updateUserProfile(this.profile()!);
    this.saving.set(false);
    this.router.navigate(['/home']);
  }

  updateMainPhoto() {
    const url = prompt('Enter URL for profile picture:');
    if (url) this.profile.update(p => p ? ({ ...p, photoURL: url }) : null);
  }

  addPhoto() {
    const url = prompt('Enter URL for gallery photo:');
    if (url) this.profile.update(p => p ? ({ ...p, photos: [...(p.photos || []), url] }) : null);
  }

  updateLocation() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        let city, country;

        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
          const data = await res.json();
          city = data.address.city || data.address.town || data.address.village;
          country = data.address.country;
        } catch (e) {
          console.error('Reverse geocoding failed', e);
        }

        this.profile.update(p => p ? ({
          ...p,
          location: {
            lat,
            lng,
            city: city || p.location?.city,
            country: country || p.location?.country
          }
        }) : null);
      }, (err) => alert('Could not get location.'));
    }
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
  