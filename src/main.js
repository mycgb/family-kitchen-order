import { createApp } from 'vue'
import { createPinia } from 'pinia'
import {
  NavBar, Tabbar, TabbarItem, Sidebar, SidebarItem, Stepper, SubmitBar,
  Popup, Field, Cell, CellGroup, Empty, Badge, Icon, Dialog, Toast, Image as VanImage
} from 'vant'
import 'vant/lib/index.css'
import './style.css'
import App from './App.vue'
import router from './router'

const app = createApp(App)
app.use(createPinia())
app.use(router)
;[
  NavBar, Tabbar, TabbarItem, Sidebar, SidebarItem, Stepper, SubmitBar,
  Popup, Field, Cell, CellGroup, Empty, Badge, Icon, Dialog, Toast, VanImage
].forEach((c) => app.use(c))
app.mount('#app')
