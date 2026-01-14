import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SwipeService } from '../../core/services/swipe.service';

@Component({
  selector: 'app-matches',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './matches.html',
})
export class Matches {
  public swipeService = inject(SwipeService); 
}