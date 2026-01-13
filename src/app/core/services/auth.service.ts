import { Injectable, inject, computed } from '@angular/core';
import { Auth, GoogleAuthProvider, signInWithPopup, signOut, user, User, createUserWithEmailAndPassword, signInWithEmailAndPassword,updateProfile } from '@angular/fire/auth';
import { Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop'; // <--- The modern way to handle streams
import { 
  Firestore, doc, setDoc, getDoc 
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
  currentUser = toSignal(this.user$);
  // 3. Login Method
  async loginWithGoogle() {
    try {
      const provider = new GoogleAuthProvider();
      const credential = await signInWithPopup(this.auth, provider);
      const user = credential.user;

      // Check if user doc exists
      const userDocRef = doc(this.firestore, `users/${user.uid}`);
      const userSnap = await getDoc(userDocRef);

      if (!userSnap.exists()) {
        // Create new profile
        await setDoc(userDocRef, {
          uid: user.uid,
          name: user.displayName || 'New User',
          email: user.email,
          age: 18,
          bio: "New to Lovoo!",
          photoURL: user.photoURL || null,
          location: {
            lat: 51.5074 + (Math.random() - 0.5) * 0.1, // Random spot near London
            lng: -0.1278 + (Math.random() - 0.5) * 0.1,
            city: 'London',
            country: 'United Kingdom'
          },
          gender: 'everyone',
          genderPreference: 'everyone'
        });
        this.router.navigate(['/profile']);
      } else {
        this.router.navigate(['/home']);
      }
    } catch (error) {
      console.error('Login error:', error);
      throw error; // Re-throw so the UI can handle it if needed
    }
  }

  async signup(email: string, pass: string, name: string, location?: { lat: number, lng: number, city?: string, country?: string }) {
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
        photoURL: null, // They can upload one later
        location: location || {
          lat: 51.5074 + (Math.random() - 0.5) * 0.1,
          lng: -0.1278 + (Math.random() - 0.5) * 0.1,
          city: 'London',
          country: 'United Kingdom'
        },
        gender: 'everyone',
        genderPreference: 'everyone'
      });

      // 3. Go to Profile to complete setup
      this.router.navigate(['/profile']);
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