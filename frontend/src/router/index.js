import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('../views/HomeView.vue'),
  },
  {
    path: '/admin/login',
    name: 'admin-login',
    component: () => import('../views/admin/AdminLoginView.vue'),
  },
  {
    path: '/admin',
    component: () => import('../views/admin/AdminLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', redirect: '/admin/students' },
      {
        path: 'classes',
        name: 'admin-classes',
        component: () => import('../views/admin/ClassesView.vue'),
      },
      {
        path: 'students',
        name: 'admin-students',
        component: () => import('../views/admin/StudentsView.vue'),
      },
      {
        path: 'presets',
        name: 'admin-presets',
        component: () => import('../views/admin/PresetsView.vue'),
      },
      {
        path: 'records/:studentId',
        name: 'admin-student-records',
        component: () => import('../views/admin/StudentRecordsView.vue'),
        props: true,
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to) => {
  const requiresAuth = to.matched.some((r) => r.meta?.requiresAuth)
  if (!requiresAuth) return true
  const auth = useAuthStore()
  if (!auth.isAuthed) {
    return { path: '/admin/login', query: { redirect: to.fullPath } }
  }
  return true
})

export default router

