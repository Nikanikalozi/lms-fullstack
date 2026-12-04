import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {

  user: any = null;
  avatarUrl: string = '';
  aboutMe: string = '';
  subject: string = '';
  isLoading: boolean = true;
  isSaving: boolean = false;

  constructor(private http: HttpClient, private router: Router) {}

  private getHeaders() {
    const token = localStorage.getItem('token') || '';
    return {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`
      })
    };
  }

  private getSubjectStorageKey(userObj: any): string {
    const id = userObj?.id ?? localStorage.getItem('userId') ?? '';
    const email = userObj?.email || userObj?.username || localStorage.getItem('email') || '';
    return `teacher_subject_${id || email || 'default'}`;
  }

  isTeacher(): boolean {
    const role = (this.user?.role || localStorage.getItem('role') || '').toString().toLowerCase();
    return role === 'teacher';
  }

  ngOnInit(): void {
    this.loadUserProfile();
  }

  loadUserProfile() {
    this.isLoading = true;
    this.http.get<any>('http://localhost:5009/api/Profile', this.getHeaders()).subscribe({
      next: (res) => {
        this.user = res;
        this.avatarUrl = res.avatarUrl || '';
        this.aboutMe = res.aboutMe || '';
        const key = this.getSubjectStorageKey(res);
        this.subject = res.subject || localStorage.getItem(key) || '';
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading profile:', err);
        this.user = {
          email: 'მომხმარებელი',
          role: localStorage.getItem('role') || 'Student'
        };
        const key = this.getSubjectStorageKey(this.user);
        this.subject = localStorage.getItem(key) || '';
        this.isLoading = false;
      }
    });
  }

  updateProfile() {
    this.isSaving = true;

    if (this.isTeacher()) {
      const key = this.getSubjectStorageKey(this.user);
      const trimmedSubject = (this.subject || '');
      if (trimmedSubject.trim()) {
        localStorage.setItem(key, trimmedSubject);
        if (this.user?.id != null) {
          localStorage.setItem(`teacher_subject_id_${this.user.id}`, trimmedSubject);
        }
        if (this.user?.email) {
          localStorage.setItem(`teacher_subject_email_${String(this.user.email).toLowerCase()}`, trimmedSubject);
        }
      } else {
        localStorage.removeItem(key);
        if (this.user?.id != null) {
          localStorage.removeItem(`teacher_subject_id_${this.user.id}`);
        }
        if (this.user?.email) {
          localStorage.removeItem(`teacher_subject_email_${String(this.user.email).toLowerCase()}`);
        }
      }
    }

    const updateData: any = {
      avatarUrl: this.avatarUrl,
      aboutMe: this.aboutMe
    };
    if (this.isTeacher()) {
      updateData.subject = this.subject || '';
    }

    this.http.put('http://localhost:5009/api/Profile', updateData, this.getHeaders()).subscribe({
      next: () => {
        alert('პროფილი წარმატებით განახლდა!');
        this.isSaving = false;
        this.loadUserProfile();
      },
      error: (err) => {
        console.error('Error updating profile:', err);
        alert('პროფილის განახლება ვერ მოხერხდა.');
        this.isSaving = false;
      }
    });
  }

  goBack() {
    this.router.navigate(['/dashboard']);
  }
}