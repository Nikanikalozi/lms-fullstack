import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css']
})
export class ChatComponent implements OnInit {

  messages: any[] = [];
  recipientId: number = 0;
  messageContent: string = '';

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
    this.loadMessages();
  }

  isAdmin(): boolean {
    return (localStorage.getItem('role') || '').toLowerCase() === 'admin';
  }

  loadMessages() {
    this.http.get<any[]>('http://localhost:5009/api/Chat', this.getHeaders())
      .subscribe({
        next: (res) => {
          this.messages = res || [];
          this.cdr.detectChanges();
        },
        error: (err) => console.log('CHAT ERROR:', err)
      });
  }

  sendMessage() {
    if (!this.recipientId || this.recipientId <= 0) {
      alert('შეიყვანეთ მიმღების სწორი ID!');
      return;
    }
    if (!this.messageContent.trim()) return;

    this.http.post('http://localhost:5009/api/Chat/send', {
      recipientId: Number(this.recipientId),
      content: this.messageContent
    }, this.getHeaders())
    .subscribe({
      next: () => {
        this.messageContent = '';
        this.loadMessages();
      },
      error: (err) => {
        console.log('SEND MESSAGE ERROR:', err);
        const msg = typeof err.error === 'string'
          ? err.error
          : (err.error?.message || 'შეტყობინების გაგზავნა ვერ მოხერხდა');
        alert(msg);
      }
    });
  }
}