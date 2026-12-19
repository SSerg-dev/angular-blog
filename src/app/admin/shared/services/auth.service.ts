import { Injectable } from '@angular/core'
import { HttpClient } from '@angular/common/http'
import { Observable, tap } from 'rxjs'
import { User } from '../../../shared/interfaces'
import { environment } from '../../../../environments/environment.development'
import { FbAuthResponse } from '../../../../environments/interface'

@Injectable()
export class AuthService {
  constructor(private http: HttpClient) { }

  get token(): string {
    return ''
  }

  login(user: User): Observable<any> {
    return this.http.post(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${environment.firebase.apiKey}`,
      {
        ...user,
        returnSecureToken: true,
      }
    )
    .pipe(
      tap((response: any) => {
        this.setToken(response)
      })
    )
  }
  logout() {
    this.http.post('', {})
  }
  isAuthenticated(): boolean {
    return !!this.token
  }
  private setToken(response: FbAuthResponse) {
    console.log('!!!Set token:', response)
  }
}
