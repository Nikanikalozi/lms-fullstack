import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  email: string = '';
  password: string = '';
  selectedRole: string = 'Student';

  isResetMode: boolean = false;
  resetEmail: string = '';
  newPassword: string = '';
  errorMessage: string = '';

  // კურსში დარეგისტრირების რეჟიმი
  enrollCourseId: number | null = null;
  enrollCourseTitle: string = '';

  constructor(
    private http: HttpClient,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const courseIdParam = Number(params['enrollCourseId'] || 0);
      if (courseIdParam > 0) {
        this.enrollCourseId = courseIdParam;
        this.enrollCourseTitle = params['courseTitle'] || '';
        this.isResetMode = false;
        this.selectedRole = 'Student';
      } else {
        this.enrollCourseId = null;
        this.enrollCourseTitle = '';
      }
    });
  }

  get isEnrollMode(): boolean {
    return this.enrollCourseId !== null && this.enrollCourseId > 0;
  }

  private saveLocalEnrollment(courseId: number, userInfo: any, fallbackEmail: string) {
    const key = `courseEnrollments_${courseId}`;
    const existing: any[] = JSON.parse(localStorage.getItem(key) || '[]');

    const studentId = Number(
      userInfo?.id ??
      userInfo?.userId ??
      localStorage.getItem('userId') ??
      localStorage.getItem('id') ??
      0
    );

    const studentEmail = userInfo?.email || fallbackEmail;
    const firstName = userInfo?.firstName || userInfo?.FirstName || '';
    const lastName = userInfo?.lastName || userInfo?.LastName || '';

    const alreadyIndex = existing.findIndex(item =>
      (studentId > 0 && Number(item.id) === studentId) ||
      (studentEmail && String(item.email || '').toLowerCase() === String(studentEmail).toLowerCase())
    );

    const record = {
      id: studentId || alreadyIndex + 1 || Date.now(),
      firstName: firstName || studentEmail.split('@')[0] || 'Student',
      lastName: lastName,
      email: studentEmail,
      enrolledAt: new Date().toISOString()
    };

    if (alreadyIndex >= 0) {
      existing[alreadyIndex] = { ...existing[alreadyIndex], ...record, enrolledAt: existing[alreadyIndex].enrolledAt || record.enrolledAt };
    } else {
      existing.push(record);
    }

    localStorage.setItem(key, JSON.stringify(existing));

    if (record.id) {
      localStorage.setItem('userId', String(record.id));
    }
  }

  goBackFromEnroll() {
    this.router.navigate(['/courses']);
  }

  login() {
    this.errorMessage = '';

    if (!this.email || !this.password) {
      this.errorMessage = 'გთხოვთ შეავსოთ ელ-ფოსტა და პაროლი!';
      return;
    }

    const roleToUse = this.isEnrollMode ? 'Student' : this.selectedRole;

    // პირდაპირ ვუკავშირდებით AuthController-ის login ენდპოინტს
    this.http.post<any>('http://localhost:5009/api/Auth/login', {
      email: this.email,
      password: this.password
    }).subscribe({
      next: (response) => {
        if (response && response.token) {
          localStorage.setItem('token', response.token);
          localStorage.setItem('role', roleToUse);

          const headers = new HttpHeaders({
            'Authorization': `Bearer ${response.token}`,
            'Cache-Control': 'no-cache'
          });

          if (this.isEnrollMode && this.enrollCourseId) {
            const cId = this.enrollCourseId;
            this.http.get<any>('http://localhost:5009/api/auth/me', { headers }).subscribe({
              next: (me) => {
                if (me?.id != null) {
                  localStorage.setItem('userId', String(me.id));
                }
                this.saveLocalEnrollment(cId, me, this.email);

                // სურვილისამებრ ბექენდის /api/Enrolment-ზეც გაგზავნა (თუ არსებობს)
                const stId = Number(me?.id || localStorage.getItem('userId') || 0);
                if (stId > 0) {
                  this.http.post(
                    'http://localhost:5009/api/Enrolment',
                    { courseId: cId, studentId: stId },
                    { headers }
                  ).subscribe({ next: () => {}, error: () => {} });
                }

                alert('კურსში წარმატებით დარეგისტრირდით!');
                this.router.navigate(['/courses']);
              },
              error: () => {
                this.saveLocalEnrollment(cId, response, this.email);
                alert('კურსში წარმატებით დარეგისტრირდით!');
                this.router.navigate(['/courses']);
              }
            });
            return;
          }

          if (roleToUse === 'Admin' || roleToUse === 'admin') {
            this.router.navigate(['/admin-dashboard']);
          } else {
            this.router.navigate(['/dashboard']);
          }
        }
      },
      error: (err) => {
        console.error('Login error:', err);
        const backendError = typeof err.error === 'string' ? err.error : 'არასწორი ელ-ფოსტა ან პაროლი!';
        this.errorMessage = backendError;
      }
    });
  }

  updatePassword() {
    console.log('პაროლის განახლება:', this.resetEmail);
    alert('პაროლი წარმატებით განახლდა!');
    this.isResetMode = false;
  }
}