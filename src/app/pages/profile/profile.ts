import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; // Needed for inputs
import { Router } from '@angular/router';
import { Firestore, doc, setDoc } from '@angular/fire/firestore';
import { AuthService } from '../../core/services/auth.service';
import { SwipeService } from '../../core/services/swipe.service'

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule], // Import FormsModule to use inputs
  template: `
    <div class="min-h-screen bg-gray-50 p-6 flex flex-col items-center">
    <div class="mt-8 pt-8 border-t border-gray-200 w-full">
  <p class="text-xs text-center text-gray-400 mb-2">Developer Tools</p>
  <button (click)="seed()" 
          class="w-full border border-gray-300 text-gray-500 py-2 rounded-lg text-sm hover:bg-gray-100">
    Reset / Seed Database (10 Users)
  </button>
</div>
      
      <h1 class="text-3xl font-bold text-gray-800 mb-6">Create Your Profile</h1>

      <div class="bg-white p-6 rounded-xl shadow-lg w-full max-w-md space-y-4">
        
        <div>
          <label class="block text-sm font-medium text-gray-700">Display Name</label>
          <input type="text" 
                 [ngModel]="name()" (ngModelChange)="name.set($event)"
                 class="w-full p-3 border rounded-lg mt-1 focus:ring-2 focus:ring-rose-500 outline-none" 
                 placeholder="e.g. Alex">
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700">Age</label>
          <input type="number" 
                 [ngModel]="age()" (ngModelChange)="age.set($event)"
                 class="w-full p-3 border rounded-lg mt-1 outline-none" 
                 placeholder="25">
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700">Bio</label>
          <textarea 
                 [ngModel]="bio()" (ngModelChange)="bio.set($event)"
                 class="w-full p-3 border rounded-lg mt-1 h-24 outline-none" 
                 placeholder="I love hiking and coffee..."></textarea>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700">I am a...</label>
          <select [(ngModel)]="gender" class="w-full p-3 border rounded-lg mt-1 bg-white">
            <option value="male">Man</option>
            <option value="female">Woman</option>
            <option value="nonbinary">Non-binary</option>
          </select>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700">Looking for...</label>
          <select [(ngModel)]="preference" class="w-full p-3 border rounded-lg mt-1 bg-white">
            <option value="male">Men</option>
            <option value="female">Women</option>
            <option value="everyone">Everyone</option>
          </select>
        </div>

        <button (click)="saveProfile()" 
                [disabled]="loading()"
                class="w-full bg-rose-500 text-white font-bold py-3 rounded-lg hover:bg-rose-600 transition disabled:opacity-50">
          
          @if (loading()) {
            Saving...
          } @else {
            Start Swiping!
          }
        </button>

      </div>
    </div>
    
  `
})
export class Profile {
  // Dependencies
  private firestore = inject(Firestore);
  private authService = inject(AuthService);
  private router = inject(Router);
  private swipeService = inject(SwipeService);

  // State (Using Signals)
  name = signal('');
  age = signal<number | null>(null);
  bio = signal('');
  loading = signal(false);
  gender = signal<'male' | 'female' | 'nonbinary'>('male');
  preference = signal<'male' | 'female' | 'everyone'>('everyone');

  async saveProfile() {
    const user = this.authService.currentUser();
    
    if (!user) return; // Safety check
    
    this.loading.set(true);

    try {
      // Create the user document reference
      const userDoc = doc(this.firestore, `users/${user.uid}`);
      
      // Save to Firebase
      await setDoc(userDoc, {
        uid: user.uid,
        name: this.name(),
        age: this.age(),
        bio: this.bio(),
        photoURL: user.photoURL, // Grab photo from Google Auth
        email: user.email,
        gender: this.gender(),
        genderPreference: this.preference()
      }, { merge: true });

      // Go to home page
      this.router.navigate(['/home']);
      
    } catch (error) {
      console.error(error);
      alert('Error saving profile');
    } finally {
      this.loading.set(false);
    }
  }

  seed() {
    this.swipeService.seedDatabase();
  }
}