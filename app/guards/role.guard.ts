import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';

export const roleGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  
  // ამოვიღოთ მომხმარებლის როლი localStorage-დან (ან შენი შენახული ადგილიდან)
  // ვვარაუდობთ, რომ როლი ინახება როგორც 'role': 'admin', 'teacher' ან 'student'
  const userRole = localStorage.getItem('role'); 

  // მარშრუტში მოთხოვნილი როლები (გადმოგვეცემა data-ს მეშვეობით)
  const allowedRoles = route.data?.['roles'] as Array<string>;

  if (userRole && allowedRoles && allowedRoles.includes(userRole)) {
    return true; // თუ როლი ემთხვევა, უშვებს შიგნით
  }

  // თუ არ აქვს უფლება, ვაბრუნებთ დაშბორდზე ან ლოგინზე
  router.navigate(['/dashboard']);
  return false;
};