import { ChangeDetectorRef } from '@angular/core';
import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.css']
})
export class UsersComponent implements OnInit {

  users: any[] = [];

  constructor(private http: HttpClient) {}

  ngOnInit(): void {

    this.http.get<any[]>(
      'http://localhost:5009/api/User',).subscribe({
     next: (res) => {

     console.log('USERS =', res);

     this.users = [...res];

     (window as any).testUsers = this.users;

     setTimeout(() => {
    console.log('AFTER 3 SECONDS =', this.users);

     }, 3000);
    },

      error: (err) => {

        //console.log(err);

        console.log('ERROR =', err);

        //console.log('STATUS =', err.status);

        //console.log('ERROR BODY =', err.error);
      }
    });
  }
}