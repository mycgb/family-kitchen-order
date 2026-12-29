<template>
  <div class="category-page">
    <van-nav-bar class="page-nav" title="菜品分类" left-arrow @click-left="goBack">
      <template #right>
        <button class="icon-btn" @click="searchOpen = true"><svg class="ic"><use href="#i-search" /></svg></button>
      </template>
    </van-nav-bar>

    <template v-if="isTablet">
      <div class="t-catalog">
        <div class="t-cat-rail">
          <van-sidebar :model-value="activeCat" @change="onCatChange">
            <van-sidebar-item v-for="c in CATEGORIES" :key="c.id">
              <template #title><span class="ci">{{ c.icon }}</span>{{ c.name }}</template>
            </van-sidebar-item>
          </van-sidebar>
        </div>
        <div class="t-cat-grid">
          <div v-if="specialMode" class="mode-bar"><b>{{ modeTitle }}</b><span @click="clearMode">按分类查看 ›</span></div>
          <div v-for="d in currentDishes" :key="d.id" class="t-dish" @click="openDish(d.id)">
            <img :src="imgUrl(d.image)" :alt="d.name">
            <div class="info">
              <div class="n">{{ d.name }}</div>
              <div class="d">{{ d.desc }}</div>
              <div class="p">¥{{ d.price }}</div>
            </div>
            <button class="plus" @click.stop="addDish(d)">+</button>
          </div>
          <van-empty v-if="!currentDishes.length" description="这类菜品正在准备中~" />
        </div>
        <div class="t-cart-panel">
          <h4>已选菜品 <span style="color:var(--red)">({{ store.cartCount }})</span></h4>
          <div v-if="!store.cart.length" style="font-size:12px;color:var(--sub);padding:12px 0">还没有选菜哦</div>
          <div v-for="item in store.cart" :key="item.key" class="t-cart-line">
            <span>{{ item.name }} ×{{ item.qty }}</span><b>¥{{ item.price * item.qty }}</b>
          </div>
          <div class="t-cart-tip">现做现炒，预计 15 分钟出餐<br>家庭自取，无需配送费</div>
          <div class="sum"><span>合计</span><b>¥{{ store.cartTotal }}</b></div>
          <button class="btn-red" :disabled="!store.cart.length" @click="goCheckout">去结算</button>
        </div>
      </div>
    </template>

    <template v-else>
      <div class="cat-body">
        <div class="cat-rail">
          <van-sidebar :model-value="activeCat" @change="onCatChange">
            <van-sidebar-item v-for="c in CATEGORIES" :key="c.id">
              <template #title><span class="ci">{{ c.icon }}</span>{{ c.name }}</template>
            </van-sidebar-item>
          </van-sidebar>
        </div>
        <div class="cat-list">
          <div v-if="specialMode" class="mode-bar"><b>{{ modeTitle }}</b><span @click="clearMode">按分类查看 ›</span></div>
          <div v-for="d in currentDishes" :key="d.id" class="dish-row" @click="openDish(d.id)">
            <img :src="imgUrl(d.image)" :alt="d.name">
            <div class="info">
              <div class="n">{{ d.name }}</div>
              <div class="d">{{ d.desc }}</div>
              <div class="p">¥{{ d.price }}</div>
            </div>
            <button class="plus" @click.stop="addDish(d)">+</button>
          </div>
          <van-empty v-if="!currentDishes.length" description="这类菜品正在准备中~" />
        </div>
      </div>
      <van-submit-bar class="cart-submit-bar" button-text="去结算" :disabled="!store.cart.length" @submit="goCheckout">
        <template #default>
          <div class="cart-bar-left" @click="goCart">
            <div class="cart-ico">
              <svg class="ic"><use href="#i-cart" /></svg>
              <van-badge v-if="store.cartCount" :content="store.cartCount" />
            </div>
            <div class="price">¥{{ store.cartTotal }}</div>
          </div>
        </template>
      </van-submit-bar>
    </template>

    <van-popup v-model:show="searchOpen" position="top" :style="{ padding: '16px', background: '#FFFDF9' }">
      <van-field v-model="keyword" placeholder="搜索想吃的菜，如 番茄" clearable autofocus />
      <div class="search-results">
        <div v-for="d in searchResults" :key="d.id" class="dish-row" @click="openDish(d.id)">
          <img :src="imgUrl(d.image)" :alt="d.name">
          <div class="info">
            <div class="n">{{ d.name }}</div>
            <div class="d">{{ d.desc }}</div>
            <div class="p">¥{{ d.price }}</div>
          </div>
          <button class="plus" @click.stop="addDish(d)">+</button>
        </div>
        <van-empty v-if="keyword && !searchResults.length" description="没有找到这道菜" />
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'
import { CATEGORIES, HOT_DISH_IDS } from '../data/menu'
import { useKitchenStore, imgUrl } from '../stores/kitchen'

const route = useRoute()
const router = useRouter()
const store = useKitchenStore()
const isTablet = ref(window.innerWidth >= 768)
const onResize = () => { isTablet.value = window.innerWidth >= 768 }
onMounted(() => window.addEventListener('resize', onResize))
onUnmounted(() => window.removeEventListener('resize', onResize))

const specialMode = computed(() => route.query.view === 'all' || route.query.hot === '1')
const modeTitle = computed(() => (route.query.hot === '1' ? '🔥 热销榜' : '全部菜品'))
const activeCat = ref(-1)
const syncCatFromRoute = () => {
  activeCat.value = specialMode.value ? -1 : Math.max(0, CATEGORIES.findIndex((c) => c.id === route.query.cat))
}
syncCatFromRoute()
watch(() => [route.query.cat, route.query.view, route.query.hot], syncCatFromRoute)
const onCatChange = (index) => {
  activeCat.value = index
  router.replace({ path: '/category', query: { cat: CATEGORIES[index].id } })
}
const clearMode = () => router.replace({ path: '/category', query: { cat: 'recommend' } })
const searchOpen = ref(false)
const keyword = ref('')

const currentCat = computed(() => CATEGORIES[activeCat.value] || CATEGORIES[0])
const currentDishes = computed(() => {
  if (route.query.hot === '1') return HOT_DISH_IDS.map((id) => store.dishById(id)).filter(Boolean)
  if (route.query.view === 'all') return store.allDishes
  return store.allDishes.filter((d) => d.categories.includes(currentCat.value.id))
})
const searchResults = computed(() => {
  const kw = keyword.value.trim()
  return kw
    ? store.allDishes.filter((d) => [d.name, d.desc, d.sub, d.intro].some((s) => String(s || '').includes(kw)))
    : store.allDishes
})

const goBack = () => router.push('/')
const goCart = () => router.push('/cart')
const goCheckout = () => router.push('/address')
const openDish = (id) => router.push(`/dish/${id}`)
const addDish = (dish) => {
  store.addToCart(dish, '中份', 1)
  showToast({ message: `已加入 ${dish.name}`, duration: 1000 })
}
</script>

<style scoped>
.category-page { display: flex; flex-direction: column; flex: 1; min-height: 0; }
.cart-submit-bar.van-submit-bar { position: static; background: #FFFDF9; border-top: 1px solid var(--line); flex-shrink: 0; }
.cart-submit-bar .van-submit-bar__button { width: auto; height: 38px; padding: 0 24px; border-radius: 999px; background: linear-gradient(135deg, #F2503A, #D92E1F); font-size: 13px; font-weight: 700; box-shadow: 0 5px 14px rgba(224, 60, 40, .28); }
.cart-bar-left { display: flex; align-items: center; gap: 12px; cursor: pointer; }
.cart-bar-left .cart-ico { display: flex; align-items: center; justify-content: center; }
.cart-bar-left .price { font-size: 17px; font-weight: 800; color: var(--red); }
.search-results { max-height: 60vh; overflow-y: auto; }
.mode-bar { display: flex; align-items: center; justify-content: space-between; padding: 8px 12px 12px; border-bottom: 1px solid var(--line); margin-bottom: 4px; }
.mode-bar b { font-size: 14px; font-weight: 800; }
.mode-bar span { font-size: 11px; color: var(--red); cursor: pointer; }
@media (min-width: 768px) { .mode-bar { grid-column: 1 / -1; } }
</style>
