import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-grades',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './grades.component.html'
})
export class GradesComponent implements OnInit {

  grades: any[] = [];
  role: string = '';

  studentId: number = 0;
  subject: string = '';
  score: number | null = null;
  comment: string = '';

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
    this.role = (localStorage.getItem('role') || 'Student').toLowerCase();
    this.loadGrades();
  }

  loadGrades() {
    this.http.get<any[]>('http://localhost:5009/api/Grade', this.getHeaders())
      .subscribe({
        next: (res) => {
          this.grades = res || [];
          this.cdr.detectChanges();
        },
        error: (err) => console.log('GRADES ERROR:', err)
      });
  }

  addGrade() {
    if (!this.studentId || !this.subject.trim() || this.score === null) {
      alert('შეავსეთ სტუდენტის ID, საგანი და ქულა!');
      return;
    }

    const payload = {
      studentId: Number(this.studentId),
      subject: this.subject,
      score: Number(this.score),
      comment: this.comment
    };

    this.http.post('http://localhost:5009/api/Grade', payload, this.getHeaders())
      .subscribe({
        next: () => {
          alert('ქულა წარმატებით დაიწერა!');
          this.studentId = 0;
          this.subject = '';
          this.score = null;
          this.comment = '';
          this.loadGrades();
        },
        error: (err) => {
          const msg = typeof err.error === 'string' ? err.error : 'ქულის დაწერა ვერ მოხერხდა';
          alert(msg);
        }
      });
  }
}