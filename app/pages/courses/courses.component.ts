import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-courses',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule
  ],
  templateUrl: './courses.component.html',
  styleUrls: ['./courses.component.css']
})
export class CoursesComponent implements OnInit {

  courses: any[] = [];
  usersMap: Map<number, any> = new Map();
  currentUser: any = null;

  courseId: number | null = null;
  title = '';
  description = '';
  category = '';
  duration = 0;
  price = 0;
  editingId = 0;

  // სტუდენტის მიერ კურსის დატოვების დადასტურების მდგომარეობა
  confirmLeaveCourseId: number | null = null;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {}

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
    this.loadCurrentUser();
    this.loadUsers();
    this.loadCourses();
  }

  loadCurrentUser() {
    this.http.get<any>('http://localhost:5009/api/auth/me', this.getHeaders())
      .subscribe({
        next: (me) => {
          this.currentUser = me;
          if (me?.id != null) {
            localStorage.setItem('userId', String(me.id));
          }
          this.cdr.detectChanges();
        },
        error: () => {}
      });
  }

  loadUsers() {
    this.http.get<any[]>('http://localhost:5009/api/User', this.getHeaders())
      .subscribe({
        next: (users) => {
          this.usersMap.clear();
          for (const u of users || []) {
            this.usersMap.set(Number(u.id), u);
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.log('USERS ERROR:', err)
      });
  }

  getCreatorInfo(course: any): string {
    const uid = Number(course?.teacherId ?? course?.userId ?? course?.createdById ?? 0);
    const u = uid ? this.usersMap.get(uid) : null;
    if (u) {
      const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim();
      const emailPart = u.email ? ` | Email: ${u.email}` : '';
      return `${fullName || 'User'}${emailPart} | ID: ${u.id}`;
    }
    if (uid) return `ID: ${uid}`;
    return 'არ არის მითითებული';
  }

  formatDateTime(val: any): string {
    if (!val) return '';
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleString('ka-GE');
  }

  getEnrolledStudents(courseId: number): any[] {
    const raw: any[] = JSON.parse(localStorage.getItem(`courseEnrollments_${courseId}`) || '[]');
    return raw.map((item, index) => {
      const uid = Number(item?.id || item?.studentId || 0);
      const u = uid ? this.usersMap.get(uid) : null;
      return {
        id: uid || item?.id || index + 1,
        firstName: item?.firstName || u?.firstName || '',
        lastName: item?.lastName || u?.lastName || '',
        email: item?.email || u?.email || '',
        enrolledAt: item?.enrolledAt || item?.createdAt || ''
      };
    });
  }

  isStudentEnrolled(courseId: number): boolean {
    const enrolled = this.getEnrolledStudents(courseId);
    const myId = Number(this.currentUser?.id || localStorage.getItem('userId') || localStorage.getItem('id') || 0);
    const myEmail = String(this.currentUser?.email || '').toLowerCase();

    return enrolled.some(st =>
      (myId > 0 && Number(st.id) === myId) ||
      (myEmail && String(st.email || '').toLowerCase() === myEmail)
    );
  }

  goToCourseLogin(course: any) {
    this.router.navigate(['/login'], {
      queryParams: {
        enrollCourseId: course.id,
        courseTitle: course.title || ''
      }
    });
  }

  askLeaveCourse(courseId: number) {
    this.confirmLeaveCourseId = courseId;
  }

  cancelLeaveCourse() {
    this.confirmLeaveCourseId = null;
  }

  confirmLeaveCourse(courseId: number) {
    const key = `courseEnrollments_${courseId}`;
    const existing: any[] = JSON.parse(localStorage.getItem(key) || '[]');
    const myId = Number(this.currentUser?.id || localStorage.getItem('userId') || localStorage.getItem('id') || 0);
    const myEmail = String(this.currentUser?.email || '').toLowerCase();

    const filtered = existing.filter(st => {
      const matchId = myId > 0 && Number(st?.id ?? st?.studentId ?? 0) === myId;
      const matchEmail = myEmail && String(st?.email || '').toLowerCase() === myEmail;
      return !(matchId || matchEmail);
    });

    localStorage.setItem(key, JSON.stringify(filtered));
    this.confirmLeaveCourseId = null;
    this.cdr.detectChanges();
  }

  loadCourses() {
    this.http.get<any[]>('http://localhost:5009/api/Course', this.getHeaders())
      .subscribe({
        next: (res) => {
          console.log('API RESPONSE:', res);
          this.courses = [...(res || [])];
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.log(err);
        }
      });
  }

  createCourse() {
    console.log('CREATE CLICKED');
    const currentUserId = Number(localStorage.getItem('userId') || 0) || 1005;

    this.http.post<any>(
      'http://localhost:5009/api/Course',
      {
        id: 0,
        title: this.title,
        description: this.description,
        teacherId: currentUserId,
        category: this.category,
        duration: this.duration,
        price: this.price,
        status: 'Active',
        createdAt: new Date().toISOString()
      },
      this.getHeaders()
    )
    .subscribe({
      next: (res) => {
        console.log('COURSE CREATED =', res);
        const createdId = res?.id ?? res?.Id;
        alert(createdId ? `Course created successfully (ID: ${createdId})` : 'Course created successfully');
        this.courseId = null;
        this.title = '';
        this.description = '';
        this.category = '';
        this.duration = 0;
        this.price = 0;
        this.loadCourses();
      },
      error: (err) => {
        console.log(err);
        const msg = typeof err.error === 'string' && err.error.trim()
          ? err.error
          : 'კურსის შექმნა ვერ მოხერხდა';
        alert(msg);
      }
    });
  }

  deleteCourse(id: number) {
    this.http.delete(`http://localhost:5009/api/Course/${id}`, {
      ...this.getHeaders(),
      responseType: 'text'
    })
    .subscribe({
      next: () => {
        this.courses = this.courses.filter(c => c.id !== id);
        this.cdr.detectChanges();
        alert('Course deleted');
      },
      error: (err) => {
        console.log(err);
        this.loadCourses();
        alert('წაშლა ვერ მოხერხდა');
      }
    });
  }

  updateCourse() {
    if (this.editingId === 0) {
      alert('Choose course first');
      return;
    }

    const currentUserId = Number(localStorage.getItem('userId') || 0) || 1005;

    this.http.put(
      `http://localhost:5009/api/Course/${this.editingId}`,
      {
        id: this.editingId,
        title: this.title,
        description: this.description,
        teacherId: currentUserId,
        category: this.category,
        duration: this.duration,
        price: this.price,
        status: 'Active',
        createdAt: new Date().toISOString()
      },
      this.getHeaders()
    )
    .subscribe({
      next: (res) => {
        console.log('COURSE UPDATED', res);
        alert('Course updated');
        this.editingId = 0;
        this.courseId = null;
        this.title = '';
        this.description = '';
        this.category = '';
        this.duration = 0;
        this.price = 0;
        this.loadCourses();
      },
      error: (err) => {
        console.log(err);
        alert('განახლება ვერ მოხერხდა');
      }
    });
  }

  fillForUpdate(course: any) {
    this.editingId = course.id;
    this.courseId = course.id;
    this.title = course.title;
    this.description = course.description;
    this.category = course.category;
    this.duration = course.duration;
    this.price = course.price;
  }

  isAdmin(): boolean {
    return (localStorage.getItem('role') || '').toLowerCase() === 'admin';
  }

  isStudent(): boolean {
    return (localStorage.getItem('role') || '').toLowerCase() === 'student';
  }

  canManageCourses(): boolean {
    const role = (localStorage.getItem('role') || '').toLowerCase();
    return role === 'admin' || role === 'teacher';
  }
}