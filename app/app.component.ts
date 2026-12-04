import { Component, OnInit } from '@angular/core';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  
  friendRequestsCount: number = 0;
  notificationsCount: number = 0;
  isDarkMode: boolean = false;

  constructor(public router: Router, private http: HttpClient) {}

  private getHeaders() {
    const token = localStorage.getItem('token') || '';
    return {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`,
        'Cache-Control': 'no-cache'
      })
    };
  }

  ngOnInit(): void {
    // აპლიკაციის ჩატვირთვისას ვამოწმებთ შენახულ Dark Mode პარამეტრს
    if (localStorage.getItem('darkMode') === 'enabled') {
      document.body.classList.add('dark-mode');
      this.isDarkMode = true;
    } else {
      document.body.classList.remove('dark-mode');
      this.isDarkMode = false;
    }

    this.refreshNotificationsCount();
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        this.refreshNotificationsCount();
      });
  }

  refreshNotificationsCount(): void {
    const token = localStorage.getItem('token');
    if (!token) {
      this.notificationsCount = 0;
      return;
    }

    const role = (localStorage.getItem('role') || 'student').toLowerCase();
    const myId = Number(localStorage.getItem('userId') || 0);
    const headers = this.getHeaders();

    this.http.get<any[]>('http://localhost:5009/api/Chat', headers).subscribe({
      next: (msgs) => {
        const messages = Array.isArray(msgs) ? msgs : [];

        if (role === 'admin') {
          const validMsgs = messages.filter(m => Number(m.senderId) !== Number(m.recipientId));
          const uniqueSenders = new Set<number>();
          const uniquePairs = new Set<string>();
          for (const m of validMsgs) {
            const sid = Number(m.senderId);
            const rid = Number(m.recipientId);
            uniqueSenders.add(sid);
            uniquePairs.add(`${sid}->${rid}`);
          }
          this.notificationsCount = uniqueSenders.size + uniquePairs.size;
          return;
        }

        const incomingMsgs = messages.filter(m => Number(m.recipientId) === myId && Number(m.senderId) !== myId);
        const uniqueSenders = new Set<number>(incomingMsgs.map(m => Number(m.senderId)));

        if (role === 'teacher') {
          this.http.get<any[]>('http://localhost:5009/api/Submission', headers).subscribe({
            next: (subs) => {
              const submissions = Array.isArray(subs) ? subs : [];
              this.notificationsCount = uniqueSenders.size + submissions.length;
            },
            error: () => {
              this.notificationsCount = uniqueSenders.size;
            }
          });
          return;
        }

        // Student
        this.http.get<any[]>('http://localhost:5009/api/Assignment', headers).subscribe({
          next: (assignments) => {
            const assignList = Array.isArray(assignments) ? assignments : [];
            this.http.get<any[]>('http://localhost:5009/api/Grade', headers).subscribe({
              next: (grades) => {
                const gradeList = Array.isArray(grades) ? grades : [];
                const myGrades = gradeList.filter(g => !myId || Number(g.studentId) === myId);
                this.notificationsCount = myGrades.length + uniqueSenders.size + assignList.length;
              },
              error: () => {
                this.notificationsCount = uniqueSenders.size + assignList.length;
              }
            });
          },
          error: () => {
            this.notificationsCount = uniqueSenders.size;
          }
        });
      },
      error: () => {
        this.notificationsCount = 0;
      }
    });
  }

  // ამოწმებს, ვართ თუ არა ლოგინის/რეგისტრაციის გვერდზე ან არ გვაქვს ტოკენი
  isLoginPage(): boolean {
    return this.router.url === '/' || this.router.url === '/login' || this.router.url === '/register' || !localStorage.getItem('token');
  }

  // ამოწმებს არის თუ არა ადმინი
  isAdmin(): boolean {
    const role = localStorage.getItem('role');
    // ვამოწმებთ როგორც პატარა, ისე დიდი ასოებით ჩაწერილ როლებს უსაფრთხოებისთვის
    return role === 'admin' || role === 'Admin';
  }

  isTeacherOrAdmin(): boolean {
    const role = localStorage.getItem('role');
    return role === 'admin' || role === 'Admin' || role === 'teacher' || role === 'Teacher';
  }

  toggleNotifications() {
    // შეგიძლია გადამისამართო შეტყობინებების გვერდზე: this.router.navigate(['/notifications']);
    alert('ნოტიფიკაციების პანელი');
  }

  // გლობალური Dark Mode-ის გადამრთველი
  toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    this.isDarkMode = isDark;
    localStorage.setItem('darkMode', isDark ? 'enabled' : 'disabled');
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    this.router.navigate(['/login']);
  }
}