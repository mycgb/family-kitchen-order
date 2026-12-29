<template>
  <div class="home-page">
    <img class="bg-branch" :src="imgUrl(ASSETS.blossom)" alt="">

    <template v-if="isTablet">
      <div class="t-home">
        <div class="home-head">
          <div class="brand"><span class="house-mark"><svg class="ic sm" style="stroke:#fff"><use href="#i-home" /></svg></span>家庭厨房</div>
          <button class="icon-btn" @click="goSettings"><svg class="ic"><use href="#i-gear" /></svg></button>
        </div>
        <div class="t-hero">
          <div class="txt">
            <div class="tag">HOME KITCHEN · 家的味道</div>
            <h3 class="brush">美味家常菜<br>让孩子爱上吃饭</h3>
            <div class="pill">营养 · 健康 · 美味</div>
          </div>
          <img :src="imgUrl(ASSETS.heroHome)" alt="家常菜">
        </div>
        <div class="t-quick">
          <button v-for="q in quickItems" :key="q.label" class="quick-item" @click="q.go">
            <span class="q-icon" v-html="q.svg" />
            <span>{{ q.label }}</span>
          </button>
        </div>
        <div class="t-hot">
          <div class="sec-head"><h3><span style="color:#F05A28">🔥</span> 热门推荐</h3><a @click="goCategory">更多 ›</a></div>
          <div v-if="tabletHot.length" class="t-hot-row">
            <button v-for="d in tabletHot" :key="d.id" class="hot-card" @click="openDish(d.id)">
              <img :src="imgUrl(d.image)" :alt="d.name">
              <div class="name">{{ d.name }}</div>
              <div class="price">¥{{ d.price }}</div>
            </button>
          </div>
          <div v-else class="hot-empty" @click="goFeaturedSettings">还没有设置推荐菜品，点这里去设置 ›</div>
        </div>
      </div>
    </template>

    <template v-else>
      <div class="home-head">
        <div class="brand"><span class="house-mark"><svg class="ic sm" style="stroke:#fff"><use href="#i-home" /></svg></span>家庭厨房</div>
        <button class="icon-btn" @click="goSettings"><svg class="ic"><use href="#i-gear" /></svg></button>
      </div>
      <div class="hero">
        <div class="hero-txt"><div class="t1 brush">美味家常菜<br>让孩子爱上吃饭</div><div class="pill">营养 · 健康 · 美味</div></div>
        <img :src="imgUrl(ASSETS.heroHome)" alt="家常菜">
      </div>
      <div class="quick">
        <button v-for="q in quickItems" :key="q.label" class="quick-item" @click="q.go">
          <span class="q-icon" v-html="q.svg" />
          <span>{{ q.label }}</span>
        </button>
      </div>
      <div class="sec-head"><h3><span style="color:#F05A28">🔥</span> 热门推荐</h3><a @click="goCategory">更多 ›</a></div>
      <div v-if="phoneHot.length" class="hot-row">
        <button v-for="d in phoneHot" :key="d.id" class="hot-card" @click="openDish(d.id)">
          <img :src="imgUrl(d.image)" :alt="d.name">
          <div class="name">{{ d.name }}</div>
          <div class="price">¥{{ d.price }}</div>
        </button>
      </div>
      <div v-else class="hot-empty" @click="goFeaturedSettings">还没有设置推荐菜品，点这里去设置 ›</div>
      <div class="home-more"><span>今日厨房 · 现做现炒，营养搭配</span><span>满 ¥50 免配送费 ›</span></div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ASSETS } from '../data/menu'
import { useKitchenStore, imgUrl } from '../stores/kitchen'

const router = useRouter()
const store = useKitchenStore()
const isTablet = ref(window.innerWidth >= 768)
const onResize = () => { isTablet.value = window.innerWidth >= 768 }
onMounted(() => window.addEventListener('resize', onResize))
onUnmounted(() => window.removeEventListener('resize', onResize))

const phoneHot = computed(() => store.featuredDishes)
const tabletHot = computed(() => store.featuredDishes)

const icons = {
  all: '<svg viewBox="0 0 32 32"><path d="M5 21a11 11 0 0 1 22 0z" fill="#EE4732"/><circle cx="16" cy="8" r="2.5" fill="#EE4732"/><rect x="3" y="22" width="26" height="4" rx="2" fill="#D93624"/></svg>',
  star: '<svg viewBox="0 0 32 32"><path d="M16 3l3.9 8.1 8.9 1.3-6.4 6.3 1.5 8.8L16 24l-7.9 4.5 1.5-8.8-6.4-6.3 8.9-1.3z" fill="#FFB628"/></svg>',
  hot: '<svg viewBox="0 0 32 32"><path d="M4 24L6 10l6 5 4-8 4 8 6-5 2 14z" fill="#43B968"/></svg>',
  grid: '<svg viewBox="0 0 32 32"><rect x="4" y="4" width="10" height="10" rx="3" fill="#4CA6F0"/><rect x="18" y="4" width="10" height="10" rx="3" fill="#4CA6F0"/><rect x="4" y="18" width="10" height="10" rx="3" fill="#4CA6F0"/><rect x="18" y="18" width="10" height="10" rx="3" fill="#4CA6F0"/></svg>'
}

const goCategory = () => router.push('/category')
const openDish = (id) => router.push(`/dish/${id}`)
const goSettings = () => router.push('/parent')
const goFeaturedSettings = () => router.push('/dishes')

const quickItems = [
  { label: '全部菜品', svg: icons.all, go: () => router.push('/category?view=all') },
  { label: '今日推荐', svg: icons.star, go: () => router.push('/category?cat=recommend') },
  { label: '热销榜', svg: icons.hot, go: () => router.push('/category?hot=1') },
  { label: '分类', svg: icons.grid, go: goCategory }
]
</script>
