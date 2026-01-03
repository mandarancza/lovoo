import { Injectable, inject, computed } from '@angular/core';
import { Auth, GoogleAuthProvider, signInWithPopup, signOut, user, User, createUserWithEmailAndPassword, signInWithEmailAndPassword,updateProfile } from '@angular/fire/auth';
import { Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop'; // <--- The modern way to handle streams
import { 
  Firestore, doc, setDoc 
} from '@angular/fire/firestore';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  // 1. Inject dependencies (No constructor needed)
  private auth = inject(Auth);
  private firestore = inject(Firestore); // <--- Inject Firestore
  private router = inject(Router);

  // 2. Create a Signal for the current user
  // 'user(this.auth)' is a stream. toSignal converts it to a value we can read anytime.
  private user$ = user(this.auth); 
  currentUser = toSignal(this.user$, { initialValue: null });
  // 3. Login Method
  async loginWithGoogle() {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(this.auth, provider);
      
      // Navigate to home after successful login
      this.router.navigate(['/home']);
    } catch (error) {
      console.error('Login error:', error);
      throw error; // Re-throw so the UI can handle it if needed
    }
  }

  async signup(email: string, pass: string, name: string) {
    try {
      // 1. Create Auth Account
      const credential = await createUserWithEmailAndPassword(this.auth, email, pass);
      const uid = credential.user.uid;

      // 2. Create Database Entry (Critical Step!)
      const userDoc = doc(this.firestore, `users/${uid}`);
      await setDoc(userDoc, {
        uid: uid,
        name: name,
        email: email,
        age: 18, // Default age (they can edit later)
        bio: "New to Lovoo!",
        photoURL: null // They can upload one later
      });

      // 3. Go to Home
      this.router.navigate(['/home']);
    } catch (err) {
      throw err;
    }
  }

  // NEW: Log In with Email/Password
  async login(email: string, pass: string) {
    try {
      await signInWithEmailAndPassword(this.auth, email, pass);
      this.router.navigate(['/home']);
    } catch (err) {
      throw err;
    }
  }

  // 4. Logout Method
  async logout() {
    await signOut(this.auth);
    this.router.navigate(['/login']);
  }
}