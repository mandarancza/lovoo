import { Component, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserProfile } from '../../core/services/swipe.service';

@Component({
  selector: 'app-user-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './user-card.html',
  styleUrls: ['./user-card.scss']
})
export class UserCard {
  profile = input.required<UserProfile>();
  showDetails = signal(false);

  toggleDetails() {
    this.showDetails.update(v => !v);
  }
}