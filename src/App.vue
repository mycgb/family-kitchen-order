<template>
  <AppIcons />
  <div class="app-shell">
    <main class="app-main" :class="{ 'has-tabbar': showTabbar }">
      <router-view v-slot="{ Component }">
        <component :is="Component" />
      </router-view>
    </main>

    <van-tabbar v-if="showTabbar" :model-value="activeTab" :fixed="false" :border="false" class="app-tabbar" @change="onTabChange">
      <van-tabbar-item name="/">
        <template #icon><svg class="ic"><use href="#i-home" /></svg></template>
        首页
      </van-tabbar-item>
      <van-tabbar-item name="/category">
        <template #icon><svg class="ic"><use href="#i-fork" /></svg></template>
        点餐
      </van-tabbar-item>
      <van-tabbar-item name="/cart" :badge="store.cartCount || undefined">
        <template #icon><svg class="ic"><use href="#i-cart" /></svg></template>
        购物车
      </van-tabbar-item>
      <van-tabbar-item name="/orders" :badge="store.allOrders.length || undefined">
        <template #icon><svg class="ic"><use href="#i-user" /></svg></template>
        我的
      </van-tabbar-item>
    </van-tabbar>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useKitchenStore } from './stores/kitchen'
import AppIcons from './components/AppIcons.vue'

const route = useRoute()
const router = useRouter()
const store = useKitchenStore()

const showTabbar = computed(() => Boolean(route.meta.tab))
const activeTab = computed(() => route.path)

function onTabChange(path) {
  router.push(path)
}

onMounted(() => {
  store.loadDishes()
  store.loadFeatured()
})
</script>
