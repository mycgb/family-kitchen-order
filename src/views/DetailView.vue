<template>
  <div class="detail-page">
    <template v-if="isTablet">
      <div class="t-detail">
        <div class="big">
          <img :src="imgUrl(dish.hero)" :alt="dish.name">
          <div class="ov">
            <button class="ov-btn" @click="goBack"><svg class="ic"><use href="#i-back" /></svg></button>
            <button class="ov-btn" :class="{ on: favorited }" @click="toggleFav"><svg class="ic"><use href="#i-star" /></svg></button>
          </div>
        </div>
        <div class="panel">
          <h2>{{ dish.name }}</h2>
          <div class="sub">{{ dish.sub }}</div>
          <div class="price-row">
            <div class="p">¥{{ currentPrice }}</div>
            <div v-if="dish.kidFriendly" class="kid-tag"><img :src="imgUrl(ASSETS.avatarKid)" alt="">适合儿童</div>
          </div>
          <div class="opt-label">份量选择</div>
          <div class="portions">
            <button v-for="p in PORTIONS" :key="p.name" class="portion" :class="{ on: portion === p.name }" @click="portion = p.name">{{ p.name }}</button>
          </div>
          <div class="qty-row">
            <div class="opt-label">数量</div>
            <van-stepper v-model="qty" :min="1" :max="20" class="stepper-vant" />
          </div>
          <div class="intro"><b>菜品介绍</b>{{ dish.intro }}</div>
          <div class="detail-actions">
            <button class="btn-outline" @click="addCart">加入购物车</button>
            <button class="btn-red" @click="buyNow">立即购买</button>
          </div>
        </div>
      </div>
    </template>

    <template v-else>
      <div class="detail-hero">
        <img :src="imgUrl(dish.hero)" :alt="dish.name">
        <div class="ov">
          <button class="ov-btn" @click="goBack"><svg class="ic"><use href="#i-back" /></svg></button>
          <button class="ov-btn" :class="{ on: favorited }" @click="toggleFav"><svg class="ic"><use href="#i-star" /></svg></button>
        </div>
      </div>
      <div class="detail-body">
        <h2>{{ dish.name }}</h2>
        <div class="sub">{{ dish.sub }}</div>
        <div class="price-row">
          <div class="p">¥{{ currentPrice }}</div>
          <div v-if="dish.kidFriendly" class="kid-tag"><img :src="imgUrl(ASSETS.avatarKid)" alt="">适合儿童</div>
        </div>
        <div class="opt-label">份量选择</div>
        <div class="portions">
          <button v-for="p in PORTIONS" :key="p.name" class="portion" :class="{ on: portion === p.name }" @click="portion = p.name">{{ p.name }}</button>
        </div>
        <div class="qty-row">
          <div class="opt-label">数量</div>
          <van-stepper v-model="qty" :min="1" :max="20" class="stepper-vant" />
        </div>
        <div class="intro"><b>菜品介绍</b>{{ dish.intro }}</div>
      </div>
      <div class="detail-actions">
        <button class="btn-outline" @click="addCart">加入购物车</button>
        <button class="btn-red" @click="buyNow">立即购买</button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'
import { PORTIONS, ASSETS, portionPrice } from '../data/menu'
import { useKitchenStore, imgUrl } from '../stores/kitchen'

const route = useRoute()
const router = useRouter()
const store = useKitchenStore()
const dish = computed(() => store.dishById(route.params.id) || { id: 0, name: '菜品', sub: '', price: 18, image: '', hero: '', intro: '', kidFriendly: false })
const portion = ref('中份')
const qty = ref(1)
const favorited = computed(() => store.favorites.includes(String(dish.value.id)))
const isTablet = ref(window.innerWidth >= 768)
const onResize = () => { isTablet.value = window.innerWidth >= 768 }
onMounted(() => window.addEventListener('resize', onResize))
onUnmounted(() => window.removeEventListener('resize', onResize))

const currentPrice = computed(() => portionPrice(dish.value.price, portion.value))

const goBack = () => router.back()
const ensureDish = () => {
  if (store.dishById(route.params.id)) return true
  showToast('菜品不存在或已下架')
  router.replace('/category')
  return false
}
const toggleFav = () => {
  if (!ensureDish()) return
  const on = store.toggleFavorite(dish.value.id)
  showToast({ message: on ? '已收藏' : '已取消收藏', duration: 900 })
}
const addCart = () => {
  if (!ensureDish()) return
  store.addToCart(dish.value, portion.value, qty.value)
  showToast({ message: '已加入购物车', duration: 1000 })
}
const buyNow = () => {
  if (!ensureDish()) return
  store.startDirectPurchase(dish.value, portion.value, qty.value)
  router.push('/confirm')
}
</script>

<style scoped>
.detail-page { display: flex; flex-direction: column; flex: 1; min-height: 0; }
</style>
