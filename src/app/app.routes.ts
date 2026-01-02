import { Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { Home } from './pages/home/home';
import { Matches } from './pages/matches/matches';
import { Profile } from './pages/profile/profile';
import { Chat } from './pages/chat/chat';
// If you haven't created these components yet, you might need to comment them out or generate them now.

export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: Login },
  { path: 'home', component: Home },
  { path: 'matches', component: Matches },
  { path: 'profile', component: Profile },
  { path: 'chat/:id', component: Chat }, // The ':id' is crucial
];