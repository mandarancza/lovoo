import { Component, signal, inject, OnInit, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { SwipeService } from './core/services/swipe.service';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html'
})
export class App implements OnInit {
  protected readonly title = signal('lovoo');
  public router = inject(Router);
  
  private swipeService = inject(SwipeService); 
  public auth = inject(AuthService);

  constructor() {
    effect(() => {
      if (this.auth.currentUser() === null) {
        this.router.navigate(['/login']);
      }
    });
  }

  ngOnInit() {
    
  }
}