import { inject } from '@angular/core'
import { CanActivateFn, Router, UrlTree } from '@angular/router'
import { AuthService } from './auth.service'

export const authGuard: CanActivateFn = (route, state): boolean => {
  const auth = inject(AuthService)
  const router = inject(Router)

  if (auth.isAuthenticated()) {
    return true
  } else {
    auth.logout()
    router.navigate(['/admin', 'login'], {
      queryParams: {
        loginAgain: true,
      },
    })
    return false
  }
}
