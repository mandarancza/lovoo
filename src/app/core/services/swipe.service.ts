import { Injectable, inject, signal, effect } from '@angular/core';
import { 
  Firestore, collection, getDocs, query, limit, doc, setDoc, getDoc, addDoc, serverTimestamp, 
  where, onSnapshot, writeBatch, updateDoc, deleteDoc 
} from '@angular/fire/firestore'; // <--- Added deleteDoc
import { AuthService } from './auth.service';

export interface UserProfile {
  uid: string;
  name: string;
  age: number;
  bio: string;
  photoURL: string;
  lastSuperLike?: any; // Timestamp
  photos?: string[];
  location?: { lat: number; lng: number; city?: string; country?: string };
  distance?: number; // Calculated field in km
  gender: 'male' | 'female' | 'everyone';
  genderPreference: 'male' | 'female' | 'everyone';
}

@Injectable({
  providedIn: 'root'
})
export class SwipeService {
  private firestore = inject(Firestore);
  private auth = inject(AuthService);

  // --- SIGNALS ---
  potentialMatches = signal<UserProfile[]>([]);
  currentMatch = signal<UserProfile | null>(null);
  matchesList = signal<any[]>([]); 
  sortPreference = signal<'default' | 'age' | 'distance'>('default');

  // --- INTERNAL STATE ---
  private userCache = new Map<string, any>();
  private unsubscribeMatches: any;
  
  // NEW: A "Blocklist" of IDs you have already seen
  private swipedUserIds = new Set<string>();

  // --- 1. AUTOMATIC STARTUP LOGIC ---
  // Assign to a property to fix the "return type" error and run on startup
  private authListener = effect(() => {
    if (this.auth.currentUser()) {
      // Step A: Load history first (so we don't show old people)
      this.loadSwipeHistory().then(() => {
        // Step B: THEN fetch new people
        this.fetchUsersToSwipe();
      });

      // Step C: Start listening for chat matches
      this.initMatchListener();
    }
  });

  // =========================================================================
  //  2. SWIPE HISTORY & FETCHING
  // =========================================================================

  // NEW: Download the list of people I have already swiped on
  async loadSwipeHistory() {
    const user = this.auth.currentUser();
    if (!user) return;

    // "Give me all swipes where I am the sender"
    
    const swipesRef = collection(this.firestore, 'swipes');
    const q = query(swipesRef, where('from', '==', user.uid));
    
    const snapshot = await getDocs(q);
    
    this.swipedUserIds.clear();
    snapshot.forEach(doc => {
      // Add the TARGET user's ID to our blocklist
      this.swipedUserIds.add(doc.data()['to']); 
    });
  }

  async fetchUsersToSwipe() {
    const user = this.auth.currentUser();
    if (!user) return;

    const myProfileSnap = await getDoc(doc(this.firestore, `users/${user.uid}`));
    const myProfile = myProfileSnap.data() as UserProfile;
    if (!myProfile) return;

    // 1. Find people who Super Liked me (to prioritize them)
    const swipesRef = collection(this.firestore, 'swipes');
    const qSuper = query(swipesRef, where('to', '==', user.uid), where('action', '==', 'superlike'));
    const superSnap = await getDocs(qSuper);
    const superLikerIds = new Set<string>();
    superSnap.forEach(d => {
      if (!this.swipedUserIds.has(d.data()['from'])) superLikerIds.add(d.data()['from']);
    });

    // 2. Fetch Users
    const usersRef = collection(this.firestore, 'users');
    // Fetch a few more than 20 because we might filter some out
    let q = query(usersRef, limit(50));

    if (myProfile.genderPreference !== 'everyone') {
      q = query(usersRef, 
        where('gender', '==', myProfile.genderPreference),
        limit(50)
      );
    }

    const snapshot = await getDocs(q);
    const users: UserProfile[] = [];
    
    snapshot.forEach(doc => {
      const data = doc.data() as UserProfile;
      
      // FILTER LOGIC:
      // 1. Not Me
      // 2. Not in my "Swiped History" Set
      if (data.uid !== user.uid && !this.swipedUserIds.has(data.uid)) {
        users.push(data);
      }
    });

    // 3. Calculate Distances
    if (myProfile.location) {
      users.forEach(u => {
        if (u.location) {
          u.distance = this.getDistance(
            myProfile.location!.lat, myProfile.location!.lng,
            u.location.lat, u.location.lng
          );
        }
      });
    }

    // 4. SORT based on preference
    if (this.sortPreference() === 'age') {
      users.sort((a, b) => a.age - b.age);
    } else if (this.sortPreference() === 'distance') {
      users.sort((a, b) => (a.distance || 99999) - (b.distance || 99999));
    } else {
      // Default: Put Super Likers at the top
      users.sort((a, b) => (superLikerIds.has(b.uid) ? 1 : 0) - (superLikerIds.has(a.uid) ? 1 : 0));
    }

    // If we filtered everyone out (users.length is 0), we might need to fetch more from DB.
    // (For this simplified version, we'll just show what we have)
    this.potentialMatches.set(users.slice(0, 20)); // Limit back to 20 for the UI
  }

  async updateSortPreference(pref: 'default' | 'age' | 'distance') {
    this.sortPreference.set(pref);
    await this.fetchUsersToSwipe();
  }

  // NEW: Get current user profile for editing
  async getCurrentUserProfile(): Promise<UserProfile | null> {
    const user = this.auth.currentUser();
    if (!user) return null;
    const snap = await getDoc(doc(this.firestore, `users/${user.uid}`));
    return snap.exists() ? snap.data() as UserProfile : null;
  }

  // NEW: Update user profile
  async updateUserProfile(data: Partial<UserProfile>) {
    const user = this.auth.currentUser();
    if (!user) return;
    await updateDoc(doc(this.firestore, `users/${user.uid}`), data);
  }

  // =========================================================================
  //  3. RECORDING SWIPES & UNMATCHING
  // =========================================================================

  async recordSwipe(targetUser: UserProfile, direction: 'left' | 'right' | 'superlike') {
    const myUid = this.auth.currentUser()?.uid;
    if (!myUid) return;

    // 1. Add to local blocklist immediately (so they don't come back if you refresh)
    this.swipedUserIds.add(targetUser.uid);

    // 2. Save to Firestore
    const swipeId = `${myUid}_${targetUser.uid}`;
    await setDoc(doc(this.firestore, 'swipes', swipeId), {
      from: myUid,
      to: targetUser.uid,
      action: direction,
      timestamp: serverTimestamp()
    });

    // 3. Check Match
    if (direction === 'right' || direction === 'superlike') {
      await this.checkForMatch(myUid, targetUser);
    }
  }

  // NEW: Super Like Logic
  async superLike(targetUser: UserProfile): Promise<boolean> {
    const user = this.auth.currentUser();
    if (!user) return false;

    const profile = await this.getCurrentUserProfile();
    if (profile?.lastSuperLike) {
      const last = profile.lastSuperLike.toDate ? profile.lastSuperLike.toDate() : new Date(profile.lastSuperLike);
      const now = new Date();
      // Check if 24 hours have passed
      if (now.getTime() - last.getTime() < 24 * 60 * 60 * 1000) {
        return false; // Limit reached
      }
    }

    await updateDoc(doc(this.firestore, `users/${user.uid}`), {
      lastSuperLike: serverTimestamp()
    });
    await this.recordSwipe(targetUser, 'superlike');
    return true;
  }

  // NEW: Unmatch Function
  async unmatch(chatId: string) {
    if (!chatId) return;
    
    
    // Delete the Match Document entirely.
    // The 'onSnapshot' listener in the UI will see this deletion and remove it from the list instantly.
    await deleteDoc(doc(this.firestore, `matches/${chatId}`));
  }

  private async checkForMatch(myUid: string, targetUser: UserProfile) {
    const reverseSwipeId = `${targetUser.uid}_${myUid}`;
    const snapshot = await getDoc(doc(this.firestore, 'swipes', reverseSwipeId));

    if (snapshot.exists() && (snapshot.data()['action'] === 'right' || snapshot.data()['action'] === 'superlike')) {
      await addDoc(collection(this.firestore, 'matches'), {
        users: [myUid, targetUser.uid],
        timestamp: serverTimestamp(),
        lastMessage: '',
        readBy: []
      });
      this.currentMatch.set(targetUser);
    }
  }

  // =========================================================================
  //  4. REAL-TIME MATCH LISTENER
  // =========================================================================

  initMatchListener() {
    if (this.unsubscribeMatches) return;

    const user = this.auth.currentUser();
    if (!user) return;

    const matchesRef = collection(this.firestore, 'matches');
    const q = query(matchesRef, where('users', 'array-contains', user.uid));

    this.unsubscribeMatches = onSnapshot(q, async (snapshot) => {
      const fullList = [];

      for (const d of snapshot.docs) {
        const matchData = d.data();
        const matchId = d.id;

        const otherUid = matchData['users'].find((u: string) => u !== user.uid);
        let otherUser = this.userCache.get(otherUid);
        
        if (!otherUser) {
          const userSnap = await getDoc(doc(this.firestore, `users/${otherUid}`));
          if (userSnap.exists()) {
            otherUser = userSnap.data();
            this.userCache.set(otherUid, otherUser);
          }
        }

        const isRead = matchData['readBy'] ? matchData['readBy'].includes(user.uid) : true; 

        if (otherUser) {
          fullList.push({
            chatId: matchId,
            name: otherUser.name,
            photoURL: otherUser.photoURL,
            lastMessage: matchData['lastMessage'] || 'Start a conversation',
            timestamp: matchData['timestamp'],
            isRead: isRead
          });
        }
      }

      fullList.sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
      this.matchesList.set(fullList);
    });
  }

  // =========================================================================
  //  5. SEEDING (Admin Tool)
  // =========================================================================

  async seedDatabase() {
    const batch = writeBatch(this.firestore);
    const dummyUsers = [
       { uid: 'user_1_sarah', name: 'Sarah', age: 24, bio: 'Architect.', photoURL: 'https://i.pravatar.cc/400?img=5', gender: 'female', genderPreference: 'male' },
       { uid: 'user_2_mike', name: 'Mike', age: 28, bio: 'Gym rat.', photoURL: 'https://i.pravatar.cc/400?img=11', gender: 'male', genderPreference: 'female' },
       // ... add the rest of your users here if you need to re-seed ...
    ];

    dummyUsers.forEach((u: any) => {
      const ref = doc(this.firestore, `users/${u.uid}`);
      batch.set(ref, { ...u, email: `${u.uid}@test.com` });
    });

    await batch.commit();
    alert('Database seeded!');
  }

  // --- HELPER: Haversine Formula ---
  private getDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6371; // Radius of the earth in km
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return c; // Distance in km
  }

  private deg2rad(deg: number) {
    return deg * (Math.PI / 180);
  }
}