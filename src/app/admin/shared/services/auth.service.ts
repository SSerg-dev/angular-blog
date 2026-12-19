import { Injectable } from '@angular/core'
import { HttpClient } from '@angular/common/http'
import { Observable, tap } from 'rxjs'
import { FbAuthResponse, User } from '@app/shared/interfaces'
import { environment } from '@env/environment.development'

@Injectable()
export class AuthService {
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
      console.log('Token set', response.idToken, expDate)
    } else {
      localStorage.removeItem('fb-token')
      localStorage.removeItem('fb-token-exp')
      console.log('Clearing fb-token and fb-token-exp from localStorage')
    }
  }
}
