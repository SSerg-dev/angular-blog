import { NgModule } from '@angular/core'
import { RouterModule, Routes, PreloadAllModules } from '@angular/router'

import { MainLayoutComponent } from './shared/components/main-layout/main-layout.component'
import { HomePageComponent } from './home-page/home-page.component'
import { PostPageComponent } from './post-page/post-page.component'

/**
 * Application route configuration.
 *
 * Public pages are rendered inside MainLayoutComponent, while the admin
 * section is lazy-loaded to keep the initial application bundle smaller.
 */
const routes: Routes = [
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      /**
       * Home page route.
       * Displays the list of blog posts at the root URL.
       */
      { path: '', component: HomePageComponent },

      /**
       * Blog post details route.
       * The id parameter is used to load and display a single post.
       */
      { path: 'post/:id', component: PostPageComponent },
    ],
  },
  {
    /**
     * Admin feature module.
     * Loaded only when the user navigates to /admin.
     */
    path: 'admin',
    loadChildren: () =>
      import('./admin/admin.module').then((m) => m.AdminModule),
  },
]

@NgModule({
  imports: [
    RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules }),
  ],
  exports: [RouterModule],
})
export class AppRoutingModule {}
