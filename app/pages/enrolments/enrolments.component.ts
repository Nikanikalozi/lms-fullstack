import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-enrolments',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './enrolments.component.html',
  styleUrls: ['./enrolments.component.css']
})
export class EnrolmentsComponent implements OnInit {

  enrolments: any[] = [];

  // რეგისტრაციის ფორმის ველები
  userId = 0;
  courseId = 0;

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadEnrolments();
  }

  loadEnrolments() {
    this.http.get<any[]>('http://localhost:5009/api/Enrolment')
    .subscribe({
      next: (res) => {
        console.log('ENROLMENTS =', res);
        this.enrolments = [...res];
      },
      error: (err) => {
        console.log('ENROLMENTS ERROR:', err);
      }
    });
  }

  createEnrolment() {
    this.http.post(
      'http://localhost:5009/api/Enrolment',
      {
        id: 0,
        userId: this.userId,
        courseId: this.courseId,
        enrolledAt: new Date().toISOString()
      }
    )
    .subscribe({
      next: (res) => {
        console.log('ENROLMENT CREATED =', res);
        alert('Enrolled successfully');
        this.userId = 0;
        this.courseId = 0;
        this.loadEnrolments();
      },
      error: (err) => {
        console.log('CREATE ENROLMENT ERROR:', err);
        alert('კურსზე რეგისტრაცია ვერ მოხერხდა');
      }
    });
  }

  deleteEnrolment(id: number) {
    this.http.delete(`http://localhost:5009/api/Enrolment/${id}`)
    .subscribe({
      next: () => {
        this.enrolments = this.enrolments.filter(e => e.id !== id);
        alert('Enrolment deleted');
      },
      error: (err) => {
        console.log('DELETE ERROR:', err);
      }
    });
  }
}