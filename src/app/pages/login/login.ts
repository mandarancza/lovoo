import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; // <--- IMPORTANT: Needed for [(ngModel)]
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule], // <--- Add FormsModule here
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-rose-500 via-purple-500 to-indigo-500 p-4">
      
      <div class="bg-white p-8 rounded-2xl shadow-2xl max-w-sm w-full text-center">
        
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
    </div>
  `
})
export class Login {
  auth = inject(AuthService);

  // Form State using Signals is overkill for simple forms, plain properties work great in Angular 21 too
  email = '';
  password = '';
  name = '';
  
  // UI State
  isSignup = signal(false);
  errorMessage = signal('');

  toggleMode() {
    this.isSignup.update(val => !val);
    this.errorMessage.set(''); // Clear errors when switching
  }

  async submit() {
    this.errorMessage.set(''); // Clear previous errors

    try {
      if (this.isSignup()) {
        await this.auth.signup(this.email, this.password, this.name);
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