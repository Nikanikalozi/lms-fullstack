import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {
  firstName: string = '';
  lastName: string = '';
  email: string = '';
  password: string = '';
  selectedRole: string = 'Student';

  constructor(private http: HttpClient, private router: Router) {}

  register() {
    if (!this.firstName || !this.lastName || !this.email || !this.password) {
      alert('გთხოვთ შეავსოთ ყველა ველი!');
      return;
    }

    const payload = {
      firstName: this.firstName,
      lastName: this.lastName,
      email: this.email,
      password: this.password,
      role: this.selectedRole
    };

    this.http.post<any>('http://localhost:5009/api/Auth/register', payload).subscribe({
      next: (res) => {
        alert(`წარმატებით დარეგისტრირდით როგორც ${this.selectedRole}!`);
        localStorage.setItem('role', this.selectedRole);
        
        if (res && res.token) {
          localStorage.setItem('token', res.token);
          this.router.navigate([this.selectedRole === 'Admin' ? '/admin-dashboard' : '/dashboard']);
        } else {
          this.autoLoginAfterRegister();
        }
      },
      error: (err) => {
        console.error('Register error:', err);
        // თუ ბექენდიდან ბრუნდება კონკრეტული შეცდომა (მაგ. Email already exists), პირდაპირ გვიჩვენებს
        let msg = 'რეგისტრაცია ვერ მოხერხდა.';
        if (typeof err.error === 'string') {
          msg = err.error;
        } else if (err.error?.errors) {
          msg = JSON.stringify(err.error.errors);
        }
        alert(msg);
      }
    });
  }

  autoLoginAfterRegister() {
    this.http.post<any>('http://localhost:5009/api/Auth/login', {
      email: this.email,
      password: this.password
    }).subscribe({
      next: (res) => {
        if (res && res.token) {
          localStorage.setItem('token', res.token);
          localStorage.setItem('role', this.selectedRole);
          this.router.navigate([this.selectedRole === 'Admin' ? '/admin-dashboard' : '/dashboard']);
        }
      },
      error: () => {
        this.router.navigate(['/login']);
      }
    });
  }
}