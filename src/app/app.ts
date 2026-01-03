import { Component, signal, inject, OnInit } from '@angular/core'; // <--- Import OnInit
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { SwipeService } from '../app/core/services/swipe.service'; // <--- Import the Service

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit { // <--- Add 'implements OnInit'
  protected readonly title = signal('lovoo');
  public router = inject(Router);
  
  // Inject the service so we can start it up
  private swipeService = inject(SwipeService); 

  ngOnInit() {
    // START THE ENGINE!
    // This starts fetching matches immediately, even before you log in.
    // (The service handles the "if not logged in, do nothing" check internally)
    //this.swipeService.initMatchListener();
  }
}