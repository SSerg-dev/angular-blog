import { Injectable } from '@angular/core'
import { HttpClient, HttpErrorResponse } from '@angular/common/http'
import { Observable, catchError, tap, throwError } from 'rxjs'
import { FbAuthResponse, User } from '@app/shared/interfaces'
import { environment } from '@env/environment.development'
import { Subject } from 'rxjs'

@Injectable()
export class AuthService {
  public error$: Subject<string> = new Subject<string>()

  constructor(private http: HttpClient) {}

  get token(): string | null {
    const expDate = new Date(localStorage.getItem('fb-token-exp') || '')
    if (new Date() > expDate) {
      this.logout()
      return null
    }

    return localStorage.getItem('fb-token') || ''
  }

  login(user: User): Observable<any> {
    user.returnSecureToken = true
    return this.http
      .post(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${environment.firebase.apiKey}`,
        {
          ...user,
          returnSecureToken: true,
        },
      )
      .pipe(
        tap((response: any) => {
          this.setToken(response)
        }),
        catchError(this.handleError.bind(this)),
      )
  }

  logout() {
    this.setToken(null)
    // this.http.post('', {})
  }

  isAuthenticated(): boolean {
    return !!this.token
  }

  private setToken(response: FbAuthResponse | null) {
    if (response) {
      const expDate = new Date(
        new Date().getTime() + +response.expiresIn * 1000,
      )
      localStorage.setItem('fb-token', response.idToken)
      localStorage.setItem('fb-token-exp', expDate.toString())
    } else {
      localStorage.removeItem('fb-token')
      localStorage.removeItem('fb-token-exp')
    }
  }

  private handleError(error: HttpErrorResponse) {
    const message: string = error?.error?.error?.message || 'UNKNOWN_ERROR'
    switch (message) {
      case 'INVALID_EMAIL':
        this.error$.next('Invalid email')
        break
      case 'INVALID_PASSWORD':
      case 'INVALID_LOGIN_CREDENTIALS':
        this.error$.next('Invalid email or password')
        break
      case 'EMAIL_NOT_FOUND':
        this.error$.next('Email not found')
        break
      case 'USER_DISABLED':
        this.error$.next('This account has been disabled')
        break
      case 'TOO_MANY_ATTEMPTS_TRY_LATER':
        this.error$.next('Too many attempts. Try again later')
        break
      default:
        this.error$.next(message)
    }
    return throwError(() => message)
  }
}
