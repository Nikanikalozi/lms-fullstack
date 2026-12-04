import { RouterModule, Router } from '@angular/router';
import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {

  user: any;
  displayRole: string = '';
  localUserId: string = '';
  friendRequestsCount: number = 0;
  notificationsCount: number = 0;

  // კალენდრის ცვლადები
  currentDate: Date = new Date();
  currentYear: number = this.currentDate.getFullYear();
  currentMonth: number = this.currentDate.getMonth();
  monthNames: string[] = [
    'იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი',
    'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'
  ];
  weekDays: string[] = ['ორშ', 'სამ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ', 'კვი'];
  calendarDays: any[] = [];
  selectedDateLessons: any[] = [];
  selectedDateString: string = '';

  constructor(private router: Router, private http: HttpClient) {}

  ngOnInit(): void {
    this.displayRole = localStorage.getItem('role') || 'Student';
    this.localUserId = localStorage.getItem('userId') || localStorage.getItem('id') || '';

    this.http.get<any>('http://localhost:5009/api/auth/me').subscribe({
      next: (res) => {
        this.user = res;
        if (res) {
          if (res.id != null) {
            this.localUserId = String(res.id);
            localStorage.setItem('userId', String(res.id));
          }
          if (res.role) {
            this.displayRole = res.role;
            localStorage.setItem('role', res.role);
          }
        }
        this.generateCalendar();
      },
      error: (err) => console.log(err)
    });

    this.loadCounters();
    this.generateCalendar();
  }

  private isStudentEnrolledInCourse(courseId: number): boolean {
    if (!courseId) return false;
    const raw: any[] = JSON.parse(localStorage.getItem(`courseEnrollments_${courseId}`) || '[]');
    const myId = Number(this.user?.id || this.localUserId || localStorage.getItem('userId') || localStorage.getItem('id') || 0);
    const myEmail = String(this.user?.email || '').toLowerCase();

    return raw.some(st =>
      (myId > 0 && Number(st?.id ?? st?.studentId ?? 0) === myId) ||
      (myEmail && String(st?.email || '').toLowerCase() === myEmail)
    );
  }

  // კალენდრის გენერაცია
  generateCalendar() {
    this.calendarDays = [];
    const firstDayOfMonth = new Date(this.currentYear, this.currentMonth, 1).getDay();
    // კვირა იწყება ორშაბათით (0=კვირა -> გადაგვყავს 6-ზე, 1=ორშაბათი -> 0-ზე)
    const startOffset = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
    const daysInMonth = new Date(this.currentYear, this.currentMonth + 1, 0).getDate();

    const role = (this.user?.role || this.displayRole || localStorage.getItem('role') || 'Student').toLowerCase();
    const allSavedEvents = JSON.parse(localStorage.getItem('lessonEvents') || '[]');
    const savedEvents = role === 'student'
      ? allSavedEvents.filter((e: any) => this.isStudentEnrolledInCourse(Number(e?.courseId || 0)))
      : allSavedEvents;

    // ცარიელი უჯრები თვის დაწყებამდე
    for (let i = 0; i < startOffset; i++) {
      this.calendarDays.push({ day: null, hasLesson: false, fullDate: '' });
    }

    // თვის რიცხვები
    for (let day = 1; day <= daysInMonth; day++) {
      const monthStr = String(this.currentMonth + 1).padStart(2, '0');
      const dayStr = String(day).padStart(2, '0');
      const fullDate = `${this.currentYear}-${monthStr}-${dayStr}`;

      const lessonsOnDay = savedEvents.filter((e: any) => e.date === fullDate);

      this.calendarDays.push({
        day: day,
        fullDate: fullDate,
        hasLesson: lessonsOnDay.length > 0,
        lessons: lessonsOnDay
      });
    }
  }

  prevMonth() {
    if (this.currentMonth === 0) {
      this.currentMonth = 11;
      this.currentYear--;
    } else {
      this.currentMonth--;
    }
    this.generateCalendar();
  }

  nextMonth() {
    if (this.currentMonth === 11) {
      this.currentMonth = 0;
      this.currentYear++;
    } else {
      this.currentMonth++;
    }
    this.generateCalendar();
  }

  prevYear() {
    this.currentYear--;
    this.generateCalendar();
  }

  nextYear() {
    this.currentYear++;
    this.generateCalendar();
  }

  selectDay(cell: any) {
    if (!cell.day) return;
    this.selectedDateString = cell.fullDate;
    this.selectedDateLessons = cell.lessons || [];
  }

  loadCounters() {
    this.http.get<any[]>('http://localhost:5009/api/Friend/requests').subscribe({
      next: (res) => {
        if (res) this.friendRequestsCount = res.filter(r => r.status === 'Pending').length;
      },
      error: (err) => console.log(err)
    });

    this.http.get<any[]>('http://localhost:5009/api/Notification').subscribe({
      next: (res) => {
        if (res) this.notificationsCount = res.filter(n => !n.isRead).length;
      },
      error: (err) => console.log(err)
    });
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    this.router.navigate(['/login']);
  }
}