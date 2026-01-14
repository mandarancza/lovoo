import { Component, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html'
})
export class Login {
  auth = inject(AuthService);
  router = inject(Router);

  email = '';
  password = '';
  name = '';
  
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
    this.errorMessage.set('');
  }

  get passwordStrength() {
    const p = this.password;
    return {
      hasMinLength: p.length >= 8,
      hasNumber: /\d/.test(p),
      hasUpper: /[A-Z]/.test(p),
      isValid: p.length >= 8 && /\d/.test(p) && /[A-Z]/.test(p)
    };
  }

  async submit() {
    this.errorMessage.set('');

    try {
      if (this.isSignup()) {
        if (!this.passwordStrength.isValid) {
          this.errorMessage.set('Please meet all password requirements.');
          return;
        }
        await this.auth.signup(this.email, this.password, this.name);
      } else {
        await this.auth.login(this.email, this.password);
      }
    } catch (err: any) {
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