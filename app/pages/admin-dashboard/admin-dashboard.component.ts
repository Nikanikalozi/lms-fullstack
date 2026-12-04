import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit {

  users: any[] = [];
  courses: any[] = [];
  stats: any = {
    totalUsers: 0,
    totalCourses: 0,
    totalAssignments: 0
  };

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  private getHeaders() {
    const token = localStorage.getItem('token') || '';
    return {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`,
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      })
    };
  }

  ngOnInit(): void {
    const role = (localStorage.getItem('role') || '').toLowerCase();
    if (role !== 'admin') {
      alert('თქვენ არ გაქვთ ამ გვერდზე წვდომის უფლება!');
      this.router.navigate(['/dashboard']);
      return;
    }

    this.loadAdminData();
  }

  loadAdminData() {
    this.http.get<any[]>('http://localhost:5009/api/User', this.getHeaders())
      .subscribe({
        next: (res) => {
          this.users = res || [];
          this.stats.totalUsers = this.users.length;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.log('USERS ERROR:', err);
          // თუ სერვერმა ტოკენის გარეშე მოითხოვა ან პირიქით, ვცდით ჰედერის გარეშეც
          this.http.get<any[]>('http://localhost:5009/api/User').subscribe({
            next: (fallbackRes) => {
              this.users = fallbackRes || [];
              this.stats.totalUsers = this.users.length;
              this.cdr.detectChanges();
            }
          });
        }
      });

    this.http.get<any[]>('http://localhost:5009/api/Course', this.getHeaders())
      .subscribe({
        next: (res) => {
          this.courses = res || [];
          this.stats.totalCourses = this.courses.length;
          this.cdr.detectChanges();
        },
        error: (err) => console.log('COURSES ERROR:', err)
      });
  }

  deleteUser(id: number) {
    if (confirm('ნამდვილად გსურთ ამ მომხმარებლის წაშლა?')) {
      this.http.delete(`http://localhost:5009/api/User/${id}`, this.getHeaders())
        .subscribe({
          next: () => {
            alert('მომხმარებელი წაიშალა');
            this.users = this.users.filter(u => u.id !== id);
            this.stats.totalUsers = this.users.length;
            this.cdr.detectChanges();
          },
          error: (err) => console.log('DELETE USER ERROR:', err)
        });
    }
  }

  deleteCourse(id: number) {
    if (confirm('ნამდვილად გსურთ ამ კურსის წაშლა?')) {
      this.http.delete(`http://localhost:5009/api/Course/${id}`, this.getHeaders())
        .subscribe({
          next: () => {
            alert('კურსი წაიშალა');
            this.courses = this.courses.filter(c => c.id !== id);
            this.stats.totalCourses = this.courses.length;
            this.cdr.detectChanges();
          },
          error: (err) => console.log('DELETE COURSE ERROR:', err)
        });
    }
  }
}