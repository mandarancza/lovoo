import { Component, signal, inject, OnInit, effect } from '@angular/core'; // <--- Import OnInit
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { SwipeService } from './core/services/swipe.service'; // <--- Import the Service
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="h-screen h-[100dvh] flex flex-col bg-gray-50">
      
      <!-- Desktop Top Navbar (Hidden on Mobile) -->
      @if (auth.currentUser()) {
        <nav class="hidden md:flex fixed top-0 left-0 right-0 h-16 bg-white border-b border-gray-200 items-center justify-between px-6 z-50">
          <div class="flex items-center gap-2 text-rose-500">
            <span class="material-icons text-3xl">favorite</span>
            <h1 class="text-2xl font-bold tracking-tight">Lovoo</h1>
          </div>
          
          <div class="flex items-center gap-8">
            <a routerLink="/home" routerLinkActive="text-rose-500 scale-110" class="text-gray-400 hover:text-rose-500 transition transform hover:scale-110">
              <span class="material-icons text-4xl">style</span>
            </a>
            
            <a routerLink="/matches" routerLinkActive="text-rose-500 scale-110" class="text-gray-400 hover:text-rose-500 transition transform hover:scale-110">
              <span class="material-icons text-4xl">chat_bubble</span>
            </a>
            
            <a routerLink="/profile" routerLinkActive="text-rose-500 scale-110" class="text-gray-400 hover:text-rose-500 transition transform hover:scale-110">
              <span class="material-icons text-4xl">person</span>
            </a>
          </div>
        </nav>
      }

      <!-- Main Content -->
      <main class="flex-1 overflow-hidden relative" [ngClass]="{'md:pt-16': auth.currentUser()}">
        <router-outlet></router-outlet>
      </main>

      <!-- Mobile Bottom Navbar (Visible only on Mobile & Logged In) -->
      @if (auth.currentUser() && !router.url.includes('/chat')) {
        <nav class="bg-white border-t border-gray-200 flex justify-around items-center py-2 md:hidden z-50 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
          <a routerLink="/home" routerLinkActive="text-rose-500 scale-110" class="flex flex-col items-center text-gray-400 p-1 transition duration-200">
            <span class="material-icons text-2xl mb-0.5">style</span>
            <span class="text-[10px] font-bold">Discover</span>
          </a>
          
          <a routerLink="/matches" routerLinkActive="text-rose-500 scale-110" class="flex flex-col items-center text-gray-400 p-1 transition duration-200">
            <span class="material-icons text-2xl mb-0.5">chat_bubble</span>
            <span class="text-[10px] font-bold">Matches</span>
          </a>
          
          <a routerLink="/profile" routerLinkActive="text-rose-500 scale-110" class="flex flex-col items-center text-gray-400 p-1 transition duration-200">
            <span class="material-icons text-2xl mb-0.5">person</span>
            <span class="text-[10px] font-bold">Profile</span>
          </a>
        </nav>
      }

    </div>
  `
})
export class App implements OnInit { // <--- Add 'implements OnInit'
  protected readonly title = signal('lovoo');
  public router = inject(Router);
  
  // Inject the service so we can start it up
  private swipeService = inject(SwipeService); 
  public auth = inject(AuthService);

  constructor() {
    effect(() => {
      // If auth is initialized (not undefined) and user is null (logged out), redirect to login
      if (this.auth.currentUser() === null) {
        this.router.navigate(['/login']);
      }
    });
  }

  ngOnInit() {
    // START THE ENGINE!
    // This starts fetching matches immediately, even before you log in.
    // (The service handles the "if not logged in, do nothing" check internally)
    //this.swipeService.initMatchListener();
  }
}