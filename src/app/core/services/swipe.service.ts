import { Injectable, inject, signal, effect } from '@angular/core';
import { 
  Firestore, collection, getDocs, query, limit, doc, setDoc, getDoc, addDoc, serverTimestamp, 
  where, onSnapshot, writeBatch, updateDoc, deleteDoc 
} from '@angular/fire/firestore';
import { AuthService } from './auth.service';

export interface UserProfile {
  uid: string;
  name: string;
  age: number;
  city?: string;
  bio: string;
  photoURL: string;
  lastSuperLike?: any; // Timestamp
  photos?: string[];
  gender: 'male' | 'female' | 'everyone';
  genderPreference: 'male' | 'female' | 'everyone';
}

@Injectable({
  providedIn: 'root'
})
export class SwipeService {
  private firestore = inject(Firestore);
  private auth = inject(AuthService);

  potentialMatches = signal<UserProfile[]>([]);
  currentMatch = signal<UserProfile | null>(null);
  matchesList = signal<any[]>([]); 
  ageFilter = signal({ min: 18, max: 99 }); // Default age range
  isFilterOpen = signal(false);

  private userCache = new Map<string, any>();
  private unsubscribeMatches: any;
  
  private swipedUserIds = new Set<string>();

  private authListener = effect(() => {
    if (this.auth.currentUser()) {
      this.loadSwipeHistory().then(() => {
        this.fetchUsersToSwipe();
      });

      this.initMatchListener();
    }
  });

  async loadSwipeHistory() {
    const user = this.auth.currentUser();
    if (!user) return;
    
    const swipesRef = collection(this.firestore, 'swipes');
    const q = query(swipesRef, where('from', '==', user.uid));
    
    const snapshot = await getDocs(q);
    
    this.swipedUserIds.clear();
    snapshot.forEach(doc => {
      this.swipedUserIds.add(doc.data()['to']); 
    });
  }

  async fetchUsersToSwipe() {
    const user = this.auth.currentUser();
    if (!user) return;

    const myProfileSnap = await getDoc(doc(this.firestore, `users/${user.uid}`));
    const myProfile = myProfileSnap.data() as UserProfile;
    if (!myProfile) return;

    const swipesRef = collection(this.firestore, 'swipes');
    const qSuper = query(swipesRef, where('to', '==', user.uid), where('action', '==', 'superlike'));
    const superSnap = await getDocs(qSuper);
    const superLikerIds = new Set<string>();
    superSnap.forEach(d => {
      if (!this.swipedUserIds.has(d.data()['from'])) superLikerIds.add(d.data()['from']);
    });

    const usersRef = collection(this.firestore, 'users');

    let q = query(usersRef, limit(50));

    if (myProfile.genderPreference !== 'everyone') {
      q = query(usersRef, 
        where('gender', '==', myProfile.genderPreference),
        limit(50)
      );
    }

    const snapshot = await getDocs(q);
    const users: UserProfile[] = [];
    const filter = this.ageFilter();
    
    snapshot.forEach(doc => {
      const data = doc.data() as UserProfile;
      
      // FILTER LOGIC:
      // 1. Not Me
      // 2. Not in my "Swiped History" Set
      // 3. Within Age Range
      if (data.uid !== user.uid && !this.swipedUserIds.has(data.uid)) {
        if (data.age >= filter.min && data.age <= filter.max) {
          users.push(data);
        }
      }
    });

    // SORT: Put Super Likers at the top
    users.sort((a, b) => (superLikerIds.has(b.uid) ? 1 : 0) - (superLikerIds.has(a.uid) ? 1 : 0));

    this.potentialMatches.set(users.slice(0, 20)); // Limit back to 20 for the UI
  }

  async getCurrentUserProfile(): Promise<UserProfile | null> {
    const user = this.auth.currentUser();
    if (!user) return null;
    const snap = await getDoc(doc(this.firestore, `users/${user.uid}`));
    return snap.exists() ? snap.data() as UserProfile : null;
  }

  async updateUserProfile(data: Partial<UserProfile>) {
    const user = this.auth.currentUser();
    if (!user) return;
    await updateDoc(doc(this.firestore, `users/${user.uid}`), data);
  }


  async recordSwipe(targetUser: UserProfile, direction: 'left' | 'right' | 'superlike') {
    const myUid = this.auth.currentUser()?.uid;
    if (!myUid) return;

    this.swipedUserIds.add(targetUser.uid);

    const swipeId = `${myUid}_${targetUser.uid}`;
    await setDoc(doc(this.firestore, 'swipes', swipeId), {
      from: myUid,
      to: targetUser.uid,
      action: direction,
      timestamp: serverTimestamp()
    });

    if (direction === 'right' || direction === 'superlike') {
      await this.checkForMatch(myUid, targetUser);
    }
  }

  async superLike(targetUser: UserProfile): Promise<boolean> {
    const user = this.auth.currentUser();
    if (!user) return false;

    const profile = await this.getCurrentUserProfile();
    if (profile?.lastSuperLike) {
      const last = profile.lastSuperLike.toDate ? profile.lastSuperLike.toDate() : new Date(profile.lastSuperLike);
      const now = new Date();
      // Check if 24 hours have passed
      if (now.getTime() - last.getTime() < 24 * 60 * 60 * 1000) {
        return false;
      }
    }

    await updateDoc(doc(this.firestore, `users/${user.uid}`), {
      lastSuperLike: serverTimestamp()
    });
    await this.recordSwipe(targetUser, 'superlike');
    return true;
  }

  async unmatch(chatId: string) {
    if (!chatId) return;
    
    await deleteDoc(doc(this.firestore, `matches/${chatId}`));
  }

  async resetSwipes() {
    const user = this.auth.currentUser();
    if (!user) return;

    const batch = writeBatch(this.firestore);

    const swipesRef = collection(this.firestore, 'swipes');
    const qSwipes = query(swipesRef, where('from', '==', user.uid));
    const swipeSnap = await getDocs(qSwipes);
    swipeSnap.forEach(doc => batch.delete(doc.ref));

    const matchesRef = collection(this.firestore, 'matches');
    const qMatches = query(matchesRef, where('users', 'array-contains', user.uid));
    const matchSnap = await getDocs(qMatches);
    matchSnap.forEach(doc => batch.delete(doc.ref));

    await batch.commit();

    this.swipedUserIds.clear();
    this.potentialMatches.set([]);
    await this.fetchUsersToSwipe();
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

  //  REAL-TIME MATCH LISTENER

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

  //  SEEDING (Admin Tool)

  async seedDatabase() {
    const batch = writeBatch(this.firestore);
    const dummyUsers = [
       { uid: 'user_1_sarah', name: 'Sarah', age: 24, city: 'New York', bio: 'Architect.', photoURL: 'https://i.pravatar.cc/400?img=5', gender: 'female', genderPreference: 'male' },
       { uid: 'user_2_mike', name: 'Mike', age: 28, city: 'Chicago', bio: 'Gym rat.', photoURL: 'https://i.pravatar.cc/400?img=11', gender: 'male', genderPreference: 'female' },
       // ...
    ];

    dummyUsers.forEach((u: any) => {
      const ref = doc(this.firestore, `users/${u.uid}`);
      batch.set(ref, { ...u, email: `${u.uid}@test.com` });
    });

    await batch.commit();
    alert('Database seeded!');
  }
}