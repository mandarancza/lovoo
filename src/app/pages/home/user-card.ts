import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserProfile } from '../../core/services/swipe.service'; // We import the interface here

@Component({
  selector: 'app-user-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="relative w-full max-w-sm h-[65vh] max-h-[600px] bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-200 select-none cursor-grab active:cursor-grabbing">
      
      <img [src]="profile().photoURL || 'https://via.placeholder.com/400'" 
           class="w-full h-full object-cover pointer-events-none">

      <div class="absolute bottom-0 w-full bg-gradient-to-t from-black/90 via-black/50 to-transparent p-6 pt-20 text-white">
        
        <h2 class="text-3xl font-bold drop-shadow-md">
          {{ profile().name }}, 
          <span class="text-2xl font-normal opacity-90">{{ profile().age }}</span>
        </h2>
        
        <p class="mt-2 text-lg text-gray-200 line-clamp-2 drop-shadow-sm">
          {{ profile().bio }}
        </p>

      </div>
    </div>
  `
})
export class UserCard {
  // Angular 21 Signal Input
  // This tells Angular: "I must be given a profile to work"
  profile = input.required<UserProfile>();
}