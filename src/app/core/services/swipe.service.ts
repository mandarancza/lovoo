import { Injectable, inject, signal } from '@angular/core';
import { 
  Firestore, collection, getDocs, query, limit, doc, setDoc, getDoc, addDoc, serverTimestamp, 
  where
} from '@angular/fire/firestore';
import { AuthService } from './auth.service';

export interface UserProfile {
  uid: string;
  name: string;
  age: number;
  bio: string;
  photoURL: string;
  gender: 'male' | 'female' | 'everyone';
  genderPreference: 'male' | 'female' | 'everyone';
}

@Injectable({
  providedIn: 'root'
})
export class SwipeService {
  private firestore = inject(Firestore);
  private auth = inject(AuthService);

  // Signal: The list of cards currently in the stack
  potentialMatches = signal<UserProfile[]>([]);

  // Signal: Stores the "Matched User" if we get a match (to show popup)
  currentMatch = signal<UserProfile | null>(null);

  // 1. Fetch Users (Simplified for demo)
  // Inside swipe.service.ts

async fetchUsersToSwipe() {
  const user = this.auth.currentUser();
  if (!user) return;

  // 1. Get MY full profile to know my preference
  // (We need to fetch my document first to know what I like)
  const myProfileSnap = await getDoc(doc(this.firestore, `users/${user.uid}`));
  const myProfile = myProfileSnap.data() as UserProfile;

  if (!myProfile) return;

  // 2. Build the Query
  const usersRef = collection(this.firestore, 'users');
  
  // Start with the base reference
  let q = query(usersRef, limit(20));

  // 3. Apply Gender Filter (if preference is NOT 'everyone')
  if (myProfile.genderPreference !== 'everyone') {
    q = query(usersRef, 
      where('gender', '==', myProfile.genderPreference), // <--- The Magic Filter
      limit(20)
    );
  }

  // 4. Execute
  const snapshot = await getDocs(q);
  const users: UserProfile[] = [];
  
  snapshot.forEach(doc => {
    const data = doc.data() as UserProfile;
    // Still filter out myself
    if (data.uid !== user.uid) {
      users.push(data);
    }
  });

  this.potentialMatches.set(users);
}

  // 2. The Core Logic: Handle Swipe
  async recordSwipe(targetUser: UserProfile, direction: 'left' | 'right') {
    const myUid = this.auth.currentUser()?.uid;
    if (!myUid) return;

    // A. Save the swipe to Firestore
    // Path: swipes/{myUid}_{targetUid}
    const swipeId = `${myUid}_${targetUser.uid}`;
    await setDoc(doc(this.firestore, 'swipes', swipeId), {
      from: myUid,
      to: targetUser.uid,
      action: direction,
      timestamp: serverTimestamp()
    });

    // B. If it was a LIKE (Right Swipe), check for a match
    if (direction === 'right') {
      await this.checkForMatch(myUid, targetUser);
    }
  }

  private async checkForMatch(myUid: string, targetUser: UserProfile) {
    // Check if THE OTHER person already swiped 'right' on ME
    const reverseSwipeId = `${targetUser.uid}_${myUid}`;
    const snapshot = await getDoc(doc(this.firestore, 'swipes', reverseSwipeId));

    if (snapshot.exists() && snapshot.data()['action'] === 'right') {
      // IT'S A MATCH! 
      
      // 1. Create a "Match" document (so they can chat later)
      await addDoc(collection(this.firestore, 'matches'), {
        users: [myUid, targetUser.uid],
        timestamp: serverTimestamp(),
        lastMessage: ''
      });

      // 2. Trigger the popup Signal
      this.currentMatch.set(targetUser);
    }
  }
}