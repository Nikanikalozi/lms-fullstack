import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  // შენი ბექენდის API-ს მისამართი (შეცვალე შენი პორტით ან ლინკით)
  private apiUrl = 'https://localhost:5001/api/auth'; 

  constructor(private http: HttpClient) {}

  // ლოგინის მეთოდი
  login(credentials: { email: string, password: string }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/login`, credentials).pipe(
      tap(response => {
        // ვინახავთ ტოკენს და როლს ბექენდის პასუხიდან
        if (response && response.token) {
          localStorage.setItem('token', response.token);
          localStorage.setItem('role', response.role); // მაგ: 'admin', 'teacher' ან 'student'
        }
      })
    );
  }

  // რეგისტრაციის მეთოდი
  register(userData: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/register`, userData);
  }

  // გასვლა სისტემიდან
  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
  }

  // შემოწმება არის თუ არა დალოგინებული
  isLoggedIn(): boolean {
    return !!localStorage.getItem('token');
  }

  // მიმდინარე მომხმარებლის როლის მიღება
  getUserRole(): string | null {
    return localStorage.getItem('role');
  }
}