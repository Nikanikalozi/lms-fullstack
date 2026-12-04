import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-assignments',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule
  ],
  templateUrl: './assignments.component.html',
  styleUrls: ['./assignments.component.css']
})
export class AssignmentsComponent implements OnInit {

  assignments: any[] = [];
  coursesList: any[] = [];
  usersMap: Map<number, any> = new Map();

  courseId = 0;
  title = '';
  description = '';
  dueDate = '';

  sendMode: 'all' | 'specific' = 'all';
  studentId: number | null = null;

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
    this.loadUsers();
    this.loadCourses();
    this.loadAssignments();
  }

  loadCourses() {
    this.http.get<any[]>('http://localhost:5009/api/Course', this.getHeaders())
      .subscribe({
        next: (courses) => {
          this.coursesList = Array.isArray(courses) ? [...courses] : [];
          this.cdr.detectChanges();
        },
        error: (err) => console.log('COURSES ERROR:', err)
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

  formatDateTime(val: any): string {
    if (!val) return '';
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleString('ka-GE');
  }

  getTeacherDetails(assignment: any): string {
    const tid = Number(assignment?.teacherId || 0);
    const u = tid ? this.usersMap.get(tid) : null;
    const firstName = u?.firstName || '';
    const lastName = u?.lastName || '';
    const fullName = `${firstName} ${lastName}`.trim() || assignment?.teacherName || 'მასწავლებელი';
    const email = u?.email || assignment?.teacherEmail || '';
    const parts = [fullName];
    if (email) parts.push(`Email: ${email}`);
    if (tid) parts.push(`ID: ${tid}`);
    return parts.join(' | ');
  }

  getResolvedRecipients(assignment: any): { id: number; firstName: string; lastName: string; email: string }[] {
    if (Array.isArray(assignment?.targetStudents) && assignment.targetStudents.length > 0) {
      return assignment.targetStudents.map((s: any) => {
        const u = this.usersMap.get(Number(s.id));
        return {
          id: Number(s.id),
          firstName: s.firstName || u?.firstName || '',
          lastName: s.lastName || u?.lastName || '',
          email: s.email || u?.email || ''
        };
      });
    }
    return [];
  }

  loadAssignments() {
    this.http.get<any[]>('http://localhost:5009/api/Assignment', this.getHeaders())
    .subscribe({
       next: (res) => {
         console.log('ASSIGNMENTS =', res);
         this.assignments = [...(res || [])];
         this.cdr.detectChanges();
       },
       error: (err) => {
         console.log('ASSIGNMENTS ERROR:', err);
       }
    });
  }

  createAssignment() {
    if (!this.title.trim()) {
      alert('შეიყვანეთ დავალების სათაური!');
      return;
    }

    if (this.coursesList.length === 0) {
      alert('არცერთი კურსი არ არსებობს! დავალების გასაგზავნად ჯერ შექმენით კურსი.');
      return;
    }

    const enteredCourseId = Number(this.courseId);
    if (!enteredCourseId || !this.coursesList.some(c => Number(c.id) === enteredCourseId)) {
      alert('მიუთითეთ უკვე შექმნილი კურსის სწორი Course ID!');
      return;
    }

    if (this.sendMode === 'specific' && (!this.studentId || this.studentId <= 0)) {
      alert('შეიყვანეთ კონკრეტული სტუდენტის სწორი ID!');
      return;
    }

    this.http.post(
      'http://localhost:5009/api/Assignment',
      {
        courseId: enteredCourseId,
        title: this.title,
        description: this.description,
        dueDate: this.dueDate,
        sendToAllMyStudents: this.sendMode === 'all',
        studentId: this.sendMode === 'specific' ? Number(this.studentId) : null
      },
      this.getHeaders()
    )
    .subscribe({
      next: (res) => {
        console.log('ASSIGNMENT CREATED =', res);
        alert('დავალება წარმატებით შეიქმნა და გაიგზავნა!');
        this.title = '';
        this.description = '';
        this.dueDate = '';
        this.courseId = 0;
        this.studentId = null;
        this.loadAssignments();
      },
      error: (err) => {
        console.log('CREATE ASSIGNMENT ERROR:', err);
        const msg = typeof err.error === 'string'
          ? err.error
          : 'დავალების შექმნა ვერ მოხერხდა (შესაძლოა არ გაქვთ საკმარისი უფლება)';
        alert(msg);
      }
    });
  }

  deleteAssignment(id: number) {
    console.log('DELETE ID =', id);

    this.http.delete(`http://localhost:5009/api/Assignment/${id}`, {
      ...this.getHeaders(),
      responseType: 'text'
    })
    .subscribe({
      next: () => {
        this.assignments = this.assignments.filter(a => a.id !== id);
        this.cdr.detectChanges();
        alert('Assignment deleted');
      },
      error: (err) => {
        console.log('DELETE ASSIGNMENT ERROR:', err);
        this.loadAssignments();
        const msg = typeof err.error === 'string' && err.error.trim()
          ? err.error
          : 'წაშლა ვერ მოხერხდა';
        alert(msg);
      }
    });
  }

  isAdmin(): boolean {
    return (localStorage.getItem('role') || '').toLowerCase() === 'admin';
  }

  canManageAssignments(): boolean {
    const role = localStorage.getItem('role');
    return role === 'admin' || role === 'Admin' || role === 'Teacher' || role === 'teacher';
  }
}