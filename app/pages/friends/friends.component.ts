import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-friends',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './friends.component.html',
  styleUrls: ['./friends.component.css']
})
export class FriendsComponent implements OnInit {

  friends: any[] = [];
  friendRequests: any[] = [];
  receiverId: number = 0;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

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
    this.loadFriends();
    this.loadRequests();
  }

  loadFriends() {
    this.http.get<any[]>('http://localhost:5009/api/Friend/list', this.getHeaders())
      .subscribe({
        next: (res) => {
          this.friends = res || [];
          this.cdr.detectChanges();
        },
        error: (err) => console.log('FRIENDS ERROR:', err)
      });
  }

  loadRequests() {
    this.http.get<any[]>('http://localhost:5009/api/Friend/requests', this.getHeaders())
      .subscribe({
        next: (res) => {
          this.friendRequests = res || [];
          this.cdr.detectChanges();
        },
        error: (err) => console.log('REQUESTS ERROR:', err)
      });
  }

  sendRequest() {
    if (!this.receiverId || this.receiverId <= 0) {
      alert('შეიყვანეთ სწორი მომხმარებლის ID!');
      return;
    }

    this.http.post('http://localhost:5009/api/Friend/send', { receiverId: Number(this.receiverId) }, this.getHeaders())
      .subscribe({
        next: () => {
          alert('მეგობრობის მოთხოვნა წარმატებით გაიგზავნა!');
          this.receiverId = 0;
          this.loadRequests();
        },
        error: (err) => {
          console.log('SEND REQUEST ERROR:', err);
          const msg = typeof err.error === 'string' ? err.error : 'მოთხოვნის გაგზავნა ვერ მოხერხდა';
          alert(msg);
        }
      });
  }

  acceptRequest(requestId: number) {
    this.http.post(`http://localhost:5009/api/Friend/accept/${requestId}`, {}, this.getHeaders())
      .subscribe({
        next: () => {
          alert('მეგობრობის მოთხოვნა დადასტურდა!');
          this.loadFriends();
          this.loadRequests();
        },
        error: (err) => console.log('ACCEPT ERROR:', err)
      });
  }
}