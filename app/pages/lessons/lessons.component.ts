import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-lessons',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './lessons.component.html',
  styleUrls: ['./lessons.component.css']
})
export class LessonsComponent implements OnInit {

  lessons: any[] = [];
  coursesList: any[] = [];
  usersMap: Map<number, any> = new Map();
  coursesMap: Map<number, any> = new Map();
  currentUser: any = null;

  courseId = 0;
  title = '';
  content = '';
  lessonDate = ''; // კალენდრისთვის და გაკვეთილის ბარათისთვის თარიღი (YYYY-MM-DD)

  constructor(private http: HttpClient, private cdr: ChangeDetectorRef) {}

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
    this.loadUsersAndCourses();
    this.loadLessons();
  }

  loadCurrentUser() {
    this.http.get<any>('http://localhost:5009/api/auth/me', this.getHeaders())
      .subscribe({
        next: (me) => {
          this.currentUser = me;
          if (me?.id != null) {
            localStorage.setItem('userId', String(me.id));
          }
          this.applyStudentCourseFilter();
          this.cdr.detectChanges();
        },
        error: () => {}
      });
  }

  private isEnrolledInCourse(courseId: number): boolean {
    const raw: any[] = JSON.parse(localStorage.getItem(`courseEnrollments_${courseId}`) || '[]');
    const myId = Number(this.currentUser?.id || localStorage.getItem('userId') || localStorage.getItem('id') || 0);
    const myEmail = String(this.currentUser?.email || '').toLowerCase();

    return raw.some(st =>
      (myId > 0 && Number(st?.id ?? st?.studentId ?? 0) === myId) ||
      (myEmail && String(st?.email || '').toLowerCase() === myEmail)
    );
  }

  private applyStudentCourseFilter() {
    const role = (localStorage.getItem('role') || 'student').toLowerCase();
    const allLessons: any[] = (this as any)._allLessons || this.lessons;
    if (role === 'student') {
      this.lessons = allLessons.filter(l => this.isEnrolledInCourse(Number(l.courseId)));
    } else {
      this.lessons = [...allLessons];
    }
  }

  loadUsersAndCourses() {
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

    this.http.get<any[]>('http://localhost:5009/api/Course', this.getHeaders())
      .subscribe({
        next: (courses) => {
          this.coursesList = Array.isArray(courses) ? [...courses] : [];
          this.coursesMap.clear();
          for (const c of this.coursesList) {
            this.coursesMap.set(Number(c.id), c);
          }
          this.cdr.detectChanges();
        },
        error: (err) => console.log('COURSES ERROR:', err)
      });
  }

  getCourseTitle(courseId: number): string {
    const c = this.coursesMap.get(Number(courseId));
    return c?.title ? `${c.title}` : '';
  }

  getLessonSubject(lesson: any): string {
    if (lesson?.subject) return lesson.subject;
    const c = this.coursesMap.get(Number(lesson?.courseId));
    return c?.category || '';
  }

  getCreatorDetails(lesson: any): string {
    const uid = Number(lesson?.createdById || 0);
    const u = uid ? this.usersMap.get(uid) : null;
    const fullName = u ? `${u.firstName || ''} ${u.lastName || ''}`.trim() : (lesson?.createdByName || '');
    const email = u?.email || lesson?.createdByEmail || '';
    const parts: string[] = [];
    if (fullName) parts.push(fullName);
    if (email) parts.push(`Email: ${email}`);
    if (uid) parts.push(`ID: ${uid}`);
    return parts.length > 0 ? parts.join(' | ') : 'არ არის დაფიქსირებული';
  }

  formatDateTime(val: any): string {
    if (!val) return '';
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleString('ka-GE');
  }

  private getDateMap(): Record<string, string> {
    return JSON.parse(localStorage.getItem('lessonDatesMap') || '{}');
  }

  private saveLessonDate(lessonId: number | undefined, title: string, courseId: number, date: string) {
    if (!date) return;

    const savedEvents = JSON.parse(localStorage.getItem('lessonEvents') || '[]');
    savedEvents.push({
      date,
      title,
      courseId
    });
    localStorage.setItem('lessonEvents', JSON.stringify(savedEvents));

    const map = this.getDateMap();
    if (lessonId != null) {
      map[`id_${lessonId}`] = date;
    }
    map[`title_${title}_${courseId}`] = date;
    localStorage.setItem('lessonDatesMap', JSON.stringify(map));
  }

  getLessonDate(lesson: any): string {
    if (lesson?.lessonDate) return lesson.lessonDate;
    if (lesson?.date) return lesson.date;

    const map = this.getDateMap();
    if (lesson?.id != null && map[`id_${lesson.id}`]) {
      return map[`id_${lesson.id}`];
    }
    const byTitleKey = `title_${lesson?.title}_${lesson?.courseId}`;
    if (map[byTitleKey]) {
      return map[byTitleKey];
    }

    const savedEvents = JSON.parse(localStorage.getItem('lessonEvents') || '[]');
    const matched = [...savedEvents].reverse().find(
      (ev: any) => ev.title === lesson?.title && Number(ev.courseId) === Number(lesson?.courseId)
    );
    return matched?.date || '';
  }

  loadLessons() {
    this.http.get<any[]>('http://localhost:5009/api/Lesson', this.getHeaders())
      .subscribe({
        next: (res) => {
          (this as any)._allLessons = [...(res || [])];
          this.applyStudentCourseFilter();
          this.cdr.detectChanges();
        },
        error: (err) => console.log('LESSONS ERROR =', err)
      });
  }

  createLesson() {
    if (!this.title) {
      alert('შეიყვანეთ ლექციის სათაური!');
      return;
    }

    if (this.coursesList.length === 0) {
      alert('არცერთი კურსი არ არსებობს! ლექციის შესაქმნელად ჯერ შექმენით კურსი.');
      return;
    }

    const enteredCourseId = Number(this.courseId);
    if (!enteredCourseId || !this.coursesList.some(c => Number(c.id) === enteredCourseId)) {
      alert('მიუთითეთ უკვე შექმნილი კურსის სწორი Course ID!');
      return;
    }

    const dateToSave = this.lessonDate;
    const titleToSave = this.title;
    const courseIdToSave = enteredCourseId;

    this.http.post<any>(
      'http://localhost:5009/api/Lesson',
      {
        id: 0,
        courseId: enteredCourseId,
        title: this.title,
        content: this.content
      },
      this.getHeaders()
    ).subscribe({
      next: (created) => {
        if (dateToSave) {
          this.saveLessonDate(created?.id, titleToSave, courseIdToSave, dateToSave);
        }
        alert('ლექცია წარმატებით შეიქმნა!');
        this.title = '';
        this.content = '';
        this.courseId = 0;
        this.lessonDate = '';
        this.loadLessons();
      },
      error: (err) => {
        console.log('CREATE ERROR:', err);
        const msg = typeof err.error === 'string' && err.error.trim()
          ? err.error
          : 'გაკვეთილის შექმნა ვერ მოხერხდა';
        alert(msg);
      }
    });
  }

  deleteLesson(id: number) {
    this.http.delete(`http://localhost:5009/api/Lesson/${id}`, {
      ...this.getHeaders(),
      responseType: 'text'
    })
      .subscribe({
        next: () => {
          (this as any)._allLessons = ((this as any)._allLessons || []).filter((l: any) => l.id !== id);
          this.lessons = this.lessons.filter(l => l.id !== id);
          this.cdr.detectChanges();
          alert('Lesson deleted');
        },
        error: (err) => {
          console.log('DELETE LESSON ERROR:', err);
          this.loadLessons();
          alert('წაშლა ვერ მოხერხდა');
        }
      });
  }

  isAdmin(): boolean {
    return (localStorage.getItem('role') || '').toLowerCase() === 'admin';
  }

  canCreateLessons(): boolean {
    const role = (localStorage.getItem('role') || '').toLowerCase();
    return role === 'teacher' || role === 'admin';
  }

  canManageLessons(): boolean {
    const role = (localStorage.getItem('role') || '').toLowerCase();
    return role === 'admin';
  }
}