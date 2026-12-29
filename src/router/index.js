import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import CategoryView from '../views/CategoryView.vue'
import DetailView from '../views/DetailView.vue'
import CartView from '../views/CartView.vue'
import AddressView from '../views/AddressView.vue'
import ConfirmView from '../views/ConfirmView.vue'
import SuccessView from '../views/SuccessView.vue'
import OrdersView from '../views/OrdersView.vue'
import ParentView from '../views/ParentView.vue'
import DishesManageView from '../views/DishesManageView.vue'

const routes = [
  { path: '/', name: 'home', component: HomeView, meta: { tab: true, index: 0 } },
  { path: '/category', name: 'category', component: CategoryView, meta: { tab: true, index: 1 } },
  { path: '/dish/:id', name: 'dish', component: DetailView },
  { path: '/cart', name: 'cart', component: CartView, meta: { tab: true, index: 2 } },
  { path: '/address', name: 'address', component: AddressView },
  { path: '/confirm', name: 'confirm', component: ConfirmView },
  { path: '/success', name: 'success', component: SuccessView },
  { path: '/orders', name: 'orders', component: OrdersView, meta: { tab: true, index: 3 } },
  { path: '/parent', name: 'parent', component: ParentView },
  { path: '/dishes', name: 'dishes-manage', component: DishesManageView },
  { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 })
})

export default router
