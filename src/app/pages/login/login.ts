import { Component, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; // <--- IMPORTANT: Needed for [(ngModel)]
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule], // <--- Add FormsModule here
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-rose-500 via-purple-500 to-indigo-500 p-4">
      
      @if (view() === 'landing') {
        <div class="text-center animate-fade-in">
          <div class="mb-12">
            <span class="material-icons text-8xl text-white drop-shadow-lg">favorite</span>
            <h1 class="text-6xl font-bold text-white tracking-tight drop-shadow-md mt-2">Lovoo</h1>
            <p class="text-white/90 text-xl mt-4 font-medium">Discover people nearby.</p>
          </div>

          <div class="flex flex-col gap-4 w-full max-w-xs mx-auto">
            <button (click)="startLogin()" 
                    class="w-full bg-white text-rose-500 font-bold py-4 rounded-full shadow-xl hover:scale-105 transition transform">
              Sign In
            </button>
            
            <button (click)="startSignup()" 
                    class="w-full bg-white/20 backdrop-blur-sm border-2 border-white text-white font-bold py-4 rounded-full hover:bg-white/30 transition">
              Create Account
            </button>
          </div>
          
          <p class="text-white/60 text-xs mt-12">© 2024 Lovoo Inc.</p>
        </div>
      } @else {
        <div class="bg-white p-8 rounded-2xl shadow-2xl max-w-sm w-full text-center relative animate-fade-in">
          
          <button (click)="view.set('landing')" class="absolute top-4 left-4 text-gray-400 hover:text-gray-600">
            <span class="material-icons">arrow_back</span>
          </button>

          <h1 class="text-3xl font-bold text-gray-800 mb-2">Lovoo</h1>
          <p class="text-gray-500 mb-6">
            {{ isSignup() ? 'Create an account' : 'Welcome back!' }}
          </p>

          <div class="space-y-4 text-left">
            
            @if (isSignup()) {
              <div>
                <label class="text-xs font-bold text-gray-500 uppercase">Name</label>
                <input type="text" [(ngModel)]="name" placeholder="Your Name"
                       class="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 outline-none">
              </div>

              <div>
                <label class="text-xs font-bold text-gray-500 uppercase">Location</label>
                <button (click)="getLocation()" type="button"
                        class="w-full p-3 border border-gray-300 rounded-lg text-left text-gray-500 hover:bg-gray-50 flex items-center justify-between transition">
                  <span>{{ locationStatus() || '📍 Use Current Location' }}</span>
                  <span *ngIf="location" class="material-icons text-green-500">check_circle</span>
                </button>
              </div>
            }

            <div>
              <label class="text-xs font-bold text-gray-500 uppercase">Email</label>
              <input type="email" [(ngModel)]="email" placeholder="hello@example.com"
                     class="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 outline-none">
            </div>

            <div>
              <label class="text-xs font-bold text-gray-500 uppercase">Password</label>
              <input type="password" [(ngModel)]="password" placeholder="••••••••"
                     class="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 outline-none">
            </div>

            @if (errorMessage()) {
              <p class="text-red-500 text-sm text-center">{{ errorMessage() }}</p>
            }

            <button (click)="submit()" 
                    class="w-full bg-rose-500 text-white font-bold py-3 rounded-lg shadow-lg hover:bg-rose-600 transition-all">
              {{ isSignup() ? 'Sign Up' : 'Log In' }}
            </button>

          </div>

          <div class="my-6 flex items-center gap-2">
            <div class="h-px bg-gray-200 flex-1"></div>
            <span class="text-gray-400 text-xs">OR</span>
            <div class="h-px bg-gray-200 flex-1"></div>
          </div>

          <button (click)="auth.loginWithGoogle()" 
                  class="w-full bg-white border border-gray-300 text-gray-700 font-bold py-3 px-4 rounded-lg hover:bg-gray-50 flex items-center justify-center gap-2">
             <span class="text-xl">G</span> Sign in with Google
          </button>

          <p class="mt-6 text-sm text-gray-600">
            {{ isSignup() ? 'Already have an account?' : "Don't have an account?" }}
            <button (click)="toggleMode()" class="text-rose-500 font-bold hover:underline">
              {{ isSignup() ? 'Log In' : 'Sign Up' }}
            </button>
          </p>

        </div>
      }
    </div>
  `
})
export class Login {
  auth = inject(AuthService);
  router = inject(Router);

  // Form State using Signals is overkill for simple forms, plain properties work great in Angular 21 too
  email = '';
  password = '';
  name = '';
  location: { lat: number, lng: number, city?: string, country?: string } | null = null;
  locationStatus = signal('');
  
  // UI State
  view = signal<'landing' | 'auth'>('landing');
  isSignup = signal(false);
  errorMessage = signal('');

  constructor() {
    effect(() => {
      if (this.auth.currentUser()) {
        this.router.navigate(['/home']);
      }
    });
  }

  startLogin() {
    this.isSignup.set(false);
    this.view.set('auth');
    this.errorMessage.set('');
  }

  startSignup() {
    this.isSignup.set(true);
    this.view.set('auth');
    this.errorMessage.set('');
  }

  toggleMode() {
    this.isSignup.update(val => !val);
    this.errorMessage.set(''); // Clear errors when switching
  }

  getLocation() {
    this.locationStatus.set('Locating...');
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          
          this.location = {
            lat,
            lng
          };
          this.locationStatus.set('Fetching address...');

          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
            const data = await res.json();
            const city = data.address.city || data.address.town || data.address.village || 'Unknown City';
            const country = data.address.country || 'Unknown Country';
            
            this.location = { lat, lng, city, country };
            this.locationStatus.set(`${city}, ${country}`);
          } catch (e) {
            this.locationStatus.set('Location set (Coords only)');
          }
        },
        (err) => {
          this.locationStatus.set('Could not get location');
          console.error(err);
        }
      );
    } else {
      this.locationStatus.set('Not supported');
    }
  }

  async submit() {
    this.errorMessage.set(''); // Clear previous errors

    try {
      if (this.isSignup()) {
        await this.auth.signup(this.email, this.password, this.name, this.location || undefined);
      } else {
        await this.auth.login(this.email, this.password);
      }
    } catch (err: any) {
      // Simple error handling
      if (err.code === 'auth/email-already-in-use') {
        this.errorMessage.set('That email is already taken.');
      } else if (err.code === 'auth/invalid-credential') {
        this.errorMessage.set('Wrong email or password.');
      } else {
        this.errorMessage.set('Something went wrong. Try again.');
        console.error(err);
      }
    }
  }
}