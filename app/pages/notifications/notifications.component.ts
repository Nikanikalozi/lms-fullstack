import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

interface NotificationDisplayItem {
  id: string;
  title: string;
  subtitle?: string;
  createdAt?: string | Date;
  canDelete: boolean;
  rawId?: number;
}

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './notifications.component.html',
  styleUrls: ['./notifications.component.css']
})
export class NotificationsComponent implements OnInit {

  notifications: any[] = [];
  roleNotifications: NotificationDisplayItem[] = [];
  calculatedBadgeCount: number = 0;

  private usersMap: Map<number, any> = new Map();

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
    this.loadNotifications();
    this.buildRoleNotifications();
  }

  getRole(): string {
    return (localStorage.getItem('role') || 'student').toLowerCase();
  }

  private getCurrentUserId(): number {
    return Number(localStorage.getItem('userId') || 0);
  }

  private formatUserLabel(userId: number, fallbackName?: string): string {
    const u = this.usersMap.get(Number(userId));
    if (u) {
      const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim();
      const emailPart = u.email ? ` | ${u.email}` : '';
      return `${fullName || 'User'}${emailPart} (ID: ${u.id})`;
    }
    return fallbackName ? `${fallbackName} (ID: ${userId})` : `ID: ${userId}`;
  }

  loadNotifications() {
    this.http.get<any[]>('http://localhost:5009/api/Notification', this.getHeaders())
      .subscribe({
        next: (res) => {
          console.log('NOTIFICATIONS =', res);
          this.notifications = Array.isArray(res) ? res : [];
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.log('NOTIFICATIONS ERROR:', err);
        }
      });
  }

  buildRoleNotifications() {
    const role = this.getRole();
    const myId = this.getCurrentUserId();
    const headers = this.getHeaders();

    this.http.get<any[]>('http://localhost:5009/api/User', headers).subscribe({
      next: (users) => {
        this.usersMap.clear();
        for (const u of users || []) {
          this.usersMap.set(Number(u.id), u);
        }

        this.http.get<any[]>('http://localhost:5009/api/Chat', headers).subscribe({
          next: (msgs) => {
            const messages = Array.isArray(msgs) ? msgs : [];

            if (role === 'admin') {
              // Admin: ყველა შეტყობინება ვინ ვის გაუგზავნა (საკუთარი თავის გარდა) + დრო, ტექსტის გარეშე
              const validMsgs = messages.filter(m => Number(m.senderId) !== Number(m.recipientId));
              const uniqueSenders = new Set<number>();
              const uniquePairs = new Set<string>();

              const items: NotificationDisplayItem[] = validMsgs.map((m, idx) => {
                const sid = Number(m.senderId);
                const rid = Number(m.recipientId);
                uniqueSenders.add(sid);
                uniquePairs.add(`${sid}->${rid}`);

                return {
                  id: `msg_${m.id ?? idx}`,
                  title: `შეტყობინება: ${this.formatUserLabel(sid, m.senderName)} ➔ ${this.formatUserLabel(rid, m.recipientName)}`,
                  subtitle: 'მესიჯის შინაარსის სანახავად გადადით Chat გვერდზე',
                  createdAt: m.sentAt || m.createdAt,
                  canDelete: false
                };
              });

              // Badge count Admin-ისთვის: ვინებმა მისწერეს (უნიკალური გამგზავნელები) + ერთმანეთში რამდენმა წყვილმა მიწერა
              this.calculatedBadgeCount = uniqueSenders.size + uniquePairs.size;
              this.roleNotifications = items;
              this.cdr.detectChanges();
              return;
            }

            if (role === 'teacher') {
              const incomingMsgs = messages.filter(m => Number(m.recipientId) === myId && Number(m.senderId) !== myId);
              const uniqueSenders = new Set<number>();
              const items: NotificationDisplayItem[] = [];

              for (const m of incomingMsgs) {
                const sid = Number(m.senderId);
                uniqueSenders.add(sid);
                items.push({
                  id: `t_msg_${m.id}`,
                  title: `ახალი შეტყობინება მომხმარებლისგან: ${this.formatUserLabel(sid, m.senderName)}`,
                  subtitle: 'შეტყობინების სანახავად გადადით Chat გვერდზე',
                  createdAt: m.sentAt || m.createdAt,
                  canDelete: false
                });
              }

              this.http.get<any[]>('http://localhost:5009/api/Submission', headers).subscribe({
                next: (subs) => {
                  const submissions = Array.isArray(subs) ? subs : [];
                  for (const s of submissions) {
                    const stId = Number(s.studentId);
                    items.push({
                      id: `t_sub_${s.id}`,
                      title: `სტუდენტმა ატვირთა დავალება: ${this.formatUserLabel(stId)}`,
                      subtitle: 'ატვირთული დავალების სანახავად გადადით Submissions გვერდზე',
                      createdAt: s.submittedAt || s.createdAt,
                      canDelete: false
                    });
                  }

                  // Badge count Teacher-ისთვის: ვინებმა მისწერეს + სტუდენტების მიერ ატვირთული დავალებების რაოდენობა
                  this.calculatedBadgeCount = uniqueSenders.size + submissions.length;
                  this.roleNotifications = items;
                  this.cdr.detectChanges();
                },
                error: () => {
                  this.calculatedBadgeCount = uniqueSenders.size;
                  this.roleNotifications = items;
                  this.cdr.detectChanges();
                }
              });
              return;
            }

            // Student: ვინ აუტვირთა დავალება (დავალების სახელის გარეშე), ვინ დაუწერა ქულა (ქულის გარეშე), ვინ მიწერა (მესიჯის გარეშე)
            const incomingMsgs = messages.filter(m => Number(m.recipientId) === myId && Number(m.senderId) !== myId);
            const uniqueSenders = new Set<number>();
            const items: NotificationDisplayItem[] = [];

            for (const m of incomingMsgs) {
              const sid = Number(m.senderId);
              uniqueSenders.add(sid);
              items.push({
                id: `s_msg_${m.id}`,
                title: `ახალი შეტყობინება მომხმარებლისგან: ${this.formatUserLabel(sid, m.senderName)}`,
                subtitle: 'შეტყობინების სანახავად გადადით Chat გვერდზე',
                createdAt: m.sentAt || m.createdAt,
                canDelete: false
              });
            }

            this.http.get<any[]>('http://localhost:5009/api/Assignment', headers).subscribe({
              next: (assignments) => {
                const assignList = Array.isArray(assignments) ? assignments : [];
                for (const a of assignList) {
                  const tid = Number(a.teacherId || 0);
                  items.push({
                    id: `s_asg_${a.id}`,
                    title: `დავალება აგიტვირთათ: ${tid ? this.formatUserLabel(tid, a.teacherName) : (a.teacherName || 'მასწავლებელმა')}`,
                    subtitle: 'დავალების სანახავად გადადით Assignments გვერდზე',
                    createdAt: a.createdAt,
                    canDelete: false
                  });
                }

                this.http.get<any[]>('http://localhost:5009/api/Grade', headers).subscribe({
                  next: (grades) => {
                    const gradeList = Array.isArray(grades) ? grades : [];
                    const myGrades = gradeList.filter(g => !myId || Number(g.studentId) === myId);

                    for (const g of myGrades) {
                      const gid = Number(g.teacherId || g.gradedById || 0);
                      items.push({
                        id: `s_grd_${g.id}`,
                        title: `ნიშანი დაგიწერათ: ${gid ? this.formatUserLabel(gid, g.teacherName) : 'მასწავლებელმა'}`,
                        subtitle: 'ნიშნის სანახავად გადადით Grades გვერდზე',
                        createdAt: g.createdAt || g.gradedAt,
                        canDelete: false
                      });
                    }

                    // Badge count Student-ისთვის: ქულების რაოდენობა + ადამიანების რაოდენობა (ვინებმა მისწერეს) + დავალებების რაოდენობა
                    this.calculatedBadgeCount = myGrades.length + uniqueSenders.size + assignList.length;
                    this.roleNotifications = items;
                    this.cdr.detectChanges();
                  },
                  error: () => {
                    this.calculatedBadgeCount = uniqueSenders.size + assignList.length;
                    this.roleNotifications = items;
                    this.cdr.detectChanges();
                  }
                });
              },
              error: () => {
                this.calculatedBadgeCount = uniqueSenders.size;
                this.roleNotifications = items;
                this.cdr.detectChanges();
              }
            });
          },
          error: () => {
            this.calculatedBadgeCount = 0;
            this.roleNotifications = [];
            this.cdr.detectChanges();
          }
        });
      },
      error: (err) => console.log('USERS IN NOTIFICATIONS ERROR:', err)
    });
  }

  deleteNotification(id: number) {
    this.http.delete(`http://localhost:5009/api/Notification/${id}`, {
      ...this.getHeaders(),
      responseType: 'text'
    })
      .subscribe({
        next: () => {
          this.notifications = this.notifications.filter(n => n.id !== id);
          this.cdr.detectChanges();
          alert('Notification deleted');
        },
        error: (err) => {
          console.log('DELETE NOTIFICATION ERROR:', err);
          alert('წაშლა ვერ მოხერხდა');
        }
      });
  }
}