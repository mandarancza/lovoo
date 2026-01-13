import { Component, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserProfile } from '../../core/services/swipe.service';

@Component({
  selector: 'app-user-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="grid grid-cols-1 grid-rows-1 place-items-stretch w-full h-[60dvh] md:h-[65vh] max-h-[600px] select-none cursor-pointer shadow-2xl rounded-3xl overflow-hidden border border-gray-200 bg-white"
         (click)="toggleDetails()">
      
      <div class="col-start-1 row-start-1 w-full h-full relative bg-gray-100 transition-opacity duration-300"
           [ngClass]="{'opacity-0 pointer-events-none': showDetails(), 'opacity-100 z-10': !showDetails()}">
          
          <img [src]="profile().photoURL || 'https://via.placeholder.com/400'" 
               class="w-full h-full object-cover pointer-events-none select-none">

          <div class="absolute bottom-0 w-full bg-gradient-to-t from-black/90 via-black/40 to-transparent p-5 pt-24 text-white">
            <h2 class="text-3xl font-bold drop-shadow-md leading-none mb-1">
              {{ profile().name }}, 
              <span class="text-2xl font-normal opacity-90">{{ profile().age }}</span>
            </h2>
            <p class="text-sm font-medium opacity-90 mb-3 flex items-center gap-1">
              <span class="material-icons text-sm">location_on</span> 
              <span *ngIf="profile().location?.city">{{ profile().location?.city }} &bull; </span>
              {{ profile().distance ? (profile().distance | number:'1.0-1') + ' km away' : 'Unknown distance' }}
            </p>
            <p class="text-sm text-gray-300 flex items-center gap-1 opacity-70 border-t border-white/20 pt-3 mt-1">
              <span class="material-icons text-sm">info</span> 
              Tap for bio & photos
            </p>
          </div>
      </div>

      <div class="col-start-1 row-start-1 w-full h-full flex flex-col bg-white scrollbar-hide transition-opacity duration-300"
           [ngClass]="{'opacity-100 z-20': showDetails(), 'opacity-0 pointer-events-none': !showDetails()}">
          
          <div class="overflow-y-auto h-full w-full">
            
            <div class="p-4 pb-2 w-full">
              <div class="flex items-center justify-between mb-2">
                <h3 class="text-2xl font-bold text-gray-800">About {{ profile().name }}</h3>
                <button class="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition">
                  <span class="material-icons text-gray-500 text-sm">close</span>
                </button>
              </div>

              <p class="text-gray-500 text-sm mb-6 flex items-center gap-1">
                <span class="material-icons text-base">location_on</span> 
                <span *ngIf="profile().location?.city">{{ profile().location?.city }} &bull; </span>
                {{ profile().distance ? (profile().distance | number:'1.0-1') + ' km away' : 'Unknown distance' }}
              </p>

              <div class="mb-6">
                <h4 class="text-xs font-bold text-rose-500 uppercase tracking-wider mb-2">Bio</h4>
                <p class="text-gray-700 text-sm leading-relaxed">
                  {{ profile().bio || "No bio available." }}
                </p>
              </div>

              <div class="mb-2">
                <h4 class="text-xs font-bold text-rose-500 uppercase tracking-wider mb-2">Interests</h4>
                <div class="flex flex-wrap gap-2">
                  <span class="px-3 py-1 bg-gray-100 rounded-full text-xs text-gray-600">Travel</span>
                  <span class="px-3 py-1 bg-gray-100 rounded-full text-xs text-gray-600">Music</span>
                  <span class="px-3 py-1 bg-gray-100 rounded-full text-xs text-gray-600">Food</span>
                </div>
              </div>
            </div>

            <div class="mt-2 pb-12 w-full">
              <h4 class="px-4 text-xs font-bold text-rose-500 uppercase tracking-wider mb-3">Album</h4>
              
              <div class="flex flex-col gap-1 w-full">
                <img [src]="profile().photoURL || 'https://via.placeholder.com/400'" class="w-full h-auto">
                @for (photo of profile().photos || []; track photo) {
                  <img [src]="photo" class="w-full h-auto">
                }
              </div>
              
              <div class="p-6 text-center text-gray-300 text-[10px] uppercase tracking-widest">
                End of profile
              </div>
            </div>
          
          </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; width: 100%; }
    .scrollbar-hide::-webkit-scrollbar { display: none; }
    .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
  `]
})
export class UserCard {
  profile = input.required<UserProfile>();
  showDetails = signal(false);

  toggleDetails() {
    this.showDetails.update(v => !v);
  }
}