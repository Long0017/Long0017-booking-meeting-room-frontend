import { createRouter, createWebHistory } from 'vue-router'
import ScheduleView from '@/views/ScheduleView.vue'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: ScheduleView }
  ]
})
