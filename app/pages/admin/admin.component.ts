import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; // თუ template-driven ფორმებს იყენებ
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service'; // შენი სერვისის ზუსტი გზა

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css'],
})
export class AdminComponent {
// ობიექტი ფორმის მონაცემების შესანახად
  credentials = {
    email: '',
    password: ''
  };
  
  errorMessage: string = '';
  adminStats: any = {};
  constructor(private authService: AuthService, private router: Router) {}

  onLogin() {
    this.authService.login(this.credentials).subscribe({
      next: (response) => {
        // წარმატებული ლოგინის შემდეგ ვამოწმებთ როლს და გადაგვყავს შესაბამის გვერდზე
        const role = localStorage.getItem('role');
        
        if (role === 'admin') {
          this.router.navigate(['/admin']);
        } else {
          this.router.navigate(['/dashboard']);
        }
      },
      
      error: (err) => {
        // თუ მეილი ან პაროლი არასწორია
        this.errorMessage = 'არასწორი ელ-ფოსტა ან პაროლი!';
        console.error('Login error:', err);
      }
    });
  }
    logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    this.router.navigate(['/login']);
  }
}