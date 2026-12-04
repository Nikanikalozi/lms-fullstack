import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

export const authGuard: CanActivateFn = () => {

  const router = inject(Router);

  const token = localStorage.getItem('token');

  if (token) {
    return true;
  }

  router.navigate(['/login']);

  return false;
};


//Profile Page

//Friends Page

//Friend Requests Page

//მე უკვე შევქმენი class FriendRequest, class Friendship, ProfileController და FriendController, ასევე შევქმენი Profile Page Friends Page Friend Requests Page_ები თავის component.html, component.css და component.ts_ანად. About Me სად უნდა დავამატო? User_ში? თუ სად?