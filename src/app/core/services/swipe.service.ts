import { Injectable, inject, signal } from '@angular/core';
import { 
  Firestore, collection, getDocs, query, limit, doc, setDoc, getDoc, addDoc, serverTimestamp, 
  where, onSnapshot,writeBatch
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

  myMatches = signal<any[]>([]);

  // Function to listen for new matches in real-time
  listenToMatches() {
    const user = this.auth.currentUser();
    if (!user) return;

    const matchesRef = collection(this.firestore, 'matches');
    
    // Query: Find docs where the 'users' array contains my UID
    const q = query(matchesRef, where('users', 'array-contains', user.uid));

    // Real-time listener (updates automatically when you get a new match)
    return onSnapshot(q, (snapshot) => {
      const matches: any[] = [];
      snapshot.forEach(doc => {
        matches.push({ id: doc.id, ...doc.data() });
      });
      this.myMatches.set(matches);
    });
  }

  async seedDatabase() {
  const batch = writeBatch(this.firestore);
  const usersRef = collection(this.firestore, 'users');

  const dummyUsers = [
    {
      uid: 'user_1_sarah',
      name: 'Sarah',
      age: 24,
      bio: 'Architect. I love sketching and spicy food.',
      photoURL: 'https://i.pravatar.cc/400?img=5',
      gender: 'female',
      genderPreference: 'male'
    },
    {
      uid: 'user_2_mike',
      name: 'Mike',
      age: 28,
      bio: 'Gym rat and coding nerd. Looking for a player 2.',
      photoURL: 'https://i.pravatar.cc/400?img=11',
      gender: 'male',
      genderPreference: 'female'
    },
    {
      uid: 'user_3_jess',
      name: 'Jessica',
      age: 22,
      bio: 'Just moved to the city! Show me around?',
      photoURL: 'https://i.pravatar.cc/400?img=9',
      gender: 'female',
      genderPreference: 'male'
    },
    {
      uid: 'user_4_david',
      name: 'David',
      age: 30,
      bio: 'Chef at a local bistro. I will cook for you.',
      photoURL: 'https://i.pravatar.cc/400?img=3',
      gender: 'male',
      genderPreference: 'female'
    },
    {
      uid: 'user_5_alex',
      name: 'Alex',
      age: 26,
      bio: 'Hiking, photography, and road trips.',
      photoURL: 'https://i.pravatar.cc/400?img=12',
      gender: 'male',
      genderPreference: 'male'
    },
    {
      uid: 'user_6_emma',
      name: 'Emma',
      age: 25,
      bio: 'Artist. I paint what I feel.',
      photoURL: 'https://i.pravatar.cc/400?img=1',
      gender: 'female',
      genderPreference: 'female'
    },
    {
      uid: 'user_7_sam',
      name: 'Sam',
      age: 23,
      bio: 'Non-binary. Lover of vintage vinyls.',
      photoURL: 'https://i.pravatar.cc/400?img=8',
      gender: 'nonbinary',
      genderPreference: 'everyone'
    },
    {
      uid: 'user_8_olivia',
      name: 'Olivia',
      age: 27,
      bio: 'Marketing manager. Always on the go.',
      photoURL: 'https://i.pravatar.cc/400?img=16',
      gender: 'female',
      genderPreference: 'male'
    },
    {
      uid: 'user_9_daniel',
      name: 'Daniel',
      age: 29,
      bio: 'Musician. Let’s make some noise.',
      photoURL: 'https://i.pravatar.cc/400?img=33',
      gender: 'male',
      genderPreference: 'female'
    },
    {
      uid: 'user_10_chloe',
      name: 'Chloe',
      age: 21,
      bio: 'Student. Coffee addict.',
      photoURL: 'https://i.pravatar.cc/400?img=24',
      gender: 'female',
      genderPreference: 'everyone'
    }
  ];

  // Add each user to the batch
  dummyUsers.forEach(u => {
    // We manually set the document ID to match the UID
    const ref = doc(this.firestore, `users/${u.uid}`);
    batch.set(ref, { ...u, email: `${u.uid}@test.com` });
  });

  // Commit all changes at once
  await batch.commit();
  alert('Database seeded with 10 users!');
}
}