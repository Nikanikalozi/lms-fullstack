import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CourseService {
  private apiUrl = 'https://localhost:5001/api/courses'; // შენი ბექენდის კურსების მისამართი

  constructor(private http: HttpClient) {}

  // ყველა კურსის წამოღება
  getCourses(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl);
  }

  // ახალი კურსის დამატება (მხოლოდ მასწავლებლისთვის/ადმინისთვის)
  createCourse(courseData: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, courseData);
  }

  // კურსის წაშლა
  deleteCourse(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }
}