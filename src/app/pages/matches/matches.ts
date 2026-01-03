import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SwipeService } from '../../core/services/swipe.service';

@Component({
  selector: 'app-matches',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="h-full bg-white pb-20">
      
      <div class="p-6 pt-12 bg-white border-b border-gray-100">
        <h1 class="text-3xl font-bold text-rose-500">Messages</h1>
      </div>

      <div class="p-4 space-y-4">
        
        @for (m of swipeService.matchesList(); track m.chatId) {
          
          <a [routerLink]="['/chat', m.chatId]" class="flex items-center gap-4 p-3 hover:bg-gray-50 rounded-xl transition cursor-pointer">
            <img [src]="m.photoURL || 'https://via.placeholder.com/150'" 
                 class="w-16 h-16 rounded-full object-cover border-2 border-rose-100">
            
            <div class="flex-1 min-w-0">
              <h3 class="font-bold text-gray-800 text-lg">{{ m.name }}</h3>
              
              <p class="text-sm truncate pr-4" 
                 [ngClass]="{'font-bold text-black': !m.isRead, 'text-gray-500': m.isRead}">
                @if (!m.isRead) { <span class="inline-block w-2 h-2 bg-blue-500 rounded-full mr-1"></span> }
                {{ m.lastMessage }}
              </p>
            </div>
            
            <span class="material-icons text-gray-300">chevron_right</span>
          </a>

        }

        @if (swipeService.matchesList().length === 0) {
           <div class="text-center mt-20 text-gray-400">No matches yet</div>
        }

      </div>
    </div>
  `
})
export class Matches {
  // Make service public so HTML can see it
  public swipeService = inject(SwipeService); 
}