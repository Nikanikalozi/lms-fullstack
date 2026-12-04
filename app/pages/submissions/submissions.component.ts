import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

interface SubjectTeachersGroup {
  subject: string;
  teachers: {
    id: number;
    fullName: string;
  }[];
}

@Component({
  selector: 'app-submissions',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './submissions.component.html',
  styleUrls: ['./submissions.component.css']
})
export class SubmissionsComponent implements OnInit {

  submissions: any[] = [];
  usersMap: Map<number, any> = new Map();
  subjectGroups: SubjectTeachersGroup[] = [];

  // სტუდენტის ჩაბარების ველები
  assignmentId = 0;
  studentId = 0;
  teacherId: number | null = null;
  content = '';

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
    this.loadUsersAndSubjects();
    this.loadSubmissions();
  }

  private getTeacherSubject(u: any): string {
    if (u?.subject && String(u.subject).trim()) {
      return String(u.subject);
    }
    if (u?.id != null) {
      const byId = localStorage.getItem(`teacher_subject_id_${u.id}`);
      if (byId && byId.trim()) return byId;
      const byGenericId = localStorage.getItem(`teacher_subject_${u.id}`);
      if (byGenericId && byGenericId.trim()) return byGenericId;
    }
    if (u?.email) {
      const byEmail = localStorage.getItem(`teacher_subject_email_${String(u.email).toLowerCase()}`);
      if (byEmail && byEmail.trim()) return byEmail;
    }
    return '';
  }

  loadUsersAndSubjects() {
    this.http.get<any[]>('http://localhost:5009/api/User', this.getHeaders())
      .subscribe({
        next: (users) => {
          const list = users || [];
          this.usersMap.clear();
          const grouped = new Map<string, { id: number; fullName: string }[]>();

          for (const u of list) {
            this.usersMap.set(Number(u.id), u);

            const roleLower = String(u.role || '').toLowerCase();
            if (roleLower === 'teacher') {
              const subj = this.getTeacherSubject(u);
              if (subj && subj.trim()) {
                const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email || `User #${u.id}`;
                if (!grouped.has(subj)) {
                  grouped.set(subj, []);
                }
                grouped.get(subj)!.push({ id: Number(u.id), fullName });
              }
            }
          }

          this.subjectGroups = Array.from(grouped.entries()).map(([subject, teachers]) => ({
            subject,
            teachers
          }));
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.log('USERS ERROR:', err);
        }
      });
  }

  getStudentName(studentId: number): string {
    const u = this.usersMap.get(Number(studentId));
    if (!u) return `Student #${studentId}`;
    const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim();
    return fullName || u.email || `Student #${studentId}`;
  }

  getStudentFullDetails(studentId: number): string {
    const u = this.usersMap.get(Number(studentId));
    if (!u) return `Student ID: ${studentId}`;
    const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Student';
    const emailPart = u.email ? ` | Email: ${u.email}` : '';
    return `${fullName}${emailPart} | Student ID: ${studentId}`;
  }

  getTeacherName(teacherId: number | null | undefined): string {
    if (!teacherId) return '';
    const u = this.usersMap.get(Number(teacherId));
    if (!u) return `Teacher #${teacherId}`;
    const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim();
    return fullName || u.email || `Teacher #${teacherId}`;
  }

  getTeacherFullDetails(teacherId: number | null | undefined): string {
    if (!teacherId) return 'მითითებული არ არის';
    const u = this.usersMap.get(Number(teacherId));
    if (!u) return `Teacher ID: ${teacherId}`;
    const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Teacher';
    const emailPart = u.email ? ` | Email: ${u.email}` : '';
    return `${fullName}${emailPart} | Teacher ID: ${teacherId}`;
  }

  formatDateTime(val: any): string {
    if (!val) return '';
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleString('ka-GE');
  }

  loadSubmissions() {
    this.http.get<any[]>('http://localhost:5009/api/Submission', this.getHeaders())
    .subscribe({
      next: (res) => {
        console.log('SUBMISSIONS =', res);
        const list = [...(res || [])];
        const targetMap: Record<string, number> = JSON.parse(localStorage.getItem('submissionTeacherTargets') || '{}');
        this.submissions = list.map(s => ({
          ...s,
          teacherId: s.teacherId ?? targetMap[String(s.id)] ?? null
        }));
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.log('SUBMISSIONS ERROR:', err);
      }
    });
  }

  createSubmission() {
    const chosenTeacherId = this.teacherId ? Number(this.teacherId) : null;
    const payloadContent = chosenTeacherId
      ? `[Teacher ID: ${chosenTeacherId}] ${this.content}`
      : this.content;

    this.http.post<any>(
      'http://localhost:5009/api/Submission',
      {
        id: 0,
        assignmentId: Number(this.assignmentId),
        studentId: Number(this.studentId),
        content: payloadContent,
        score: 0,
        feedback: '',
        submittedAt: new Date().toISOString()
      },
      this.getHeaders()
    )
    .subscribe({
      next: (res) => {
        console.log('SUBMISSION CREATED =', res);
        if (chosenTeacherId && res?.id != null) {
          const targetMap: Record<string, number> = JSON.parse(localStorage.getItem('submissionTeacherTargets') || '{}');
          targetMap[String(res.id)] = chosenTeacherId;
          localStorage.setItem('submissionTeacherTargets', JSON.stringify(targetMap));
        }
        alert('Submission sent successfully');
        this.assignmentId = 0;
        this.studentId = 0;
        this.teacherId = null;
        this.content = '';
        this.loadSubmissions();
      },
      error: (err) => {
        console.log('CREATE SUBMISSION ERROR:', err);
        const msg = typeof err.error === 'string'
          ? err.error
          : 'სუბმიშენის გაგზავნა ვერ მოხერხდა';
        alert(msg);
      }
    });
  }

  updateScore(submission: any) {
    this.http.put(
      `http://localhost:5009/api/Submission/${submission.id}`,
      {
        id: submission.id,
        assignmentId: submission.assignmentId,
        studentId: submission.studentId,
        content: submission.content,
        score: Number(submission.score),
        feedback: submission.feedback || '',
        submittedAt: submission.submittedAt || new Date().toISOString()
      },
      this.getHeaders()
    )
    .subscribe({
      next: () => {
        alert('ქულა წარმატებით განახლდა!');
        this.loadSubmissions();
      },
      error: (err) => {
        console.log('UPDATE SCORE ERROR:', err);
        const msg = typeof err.error === 'string'
          ? err.error
          : 'ქულის შენახვა ვერ მოხერხდა';
        alert(msg);
      }
    });
  }

  deleteSubmission(id: number) {
    this.http.delete(`http://localhost:5009/api/Submission/${id}`, {
      ...this.getHeaders(),
      responseType: 'text'
    })
    .subscribe({
      next: () => {
        this.submissions = this.submissions.filter(s => s.id !== id);
        this.cdr.detectChanges();
        alert('Submission deleted');
      },
      error: (err) => {
        console.log('DELETE ERROR:', err);
        this.loadSubmissions();
        const msg = typeof err.error === 'string' && err.error.trim()
          ? err.error
          : 'წაშლა ვერ მოხერხდა';
        alert(msg);
      }
    });
  }

  isTeacher(): boolean {
    const role = (localStorage.getItem('role') || '').toLowerCase();
    return role === 'teacher';
  }

  isAdmin(): boolean {
    const role = (localStorage.getItem('role') || '').toLowerCase();
    return role === 'admin';
  }

  canGrade(): boolean {
    return this.isTeacher() || this.isAdmin();
  }

  canDeleteSubmission(submission: any): boolean {
    if (this.isAdmin()) return true;
    if (this.isTeacher()) return false; // მასწავლებელს არ შეუძლია სტუდენტის submission-ის წაშლა
    // სტუდენტს შეუძლია საკუთარი ჩაბარებული submission-ის წაშლა
    const currentUserId = Number(localStorage.getItem('userId') || 0);
    return !currentUserId || Number(submission.studentId) === currentUserId;
  }
}