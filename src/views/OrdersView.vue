<template>
  <div class="orders-page">
    <van-nav-bar class="page-nav" title="我的订单" left-arrow @click-left="goBack" />

    <div class="family-entry" @click="goParent">
      <div class="fe-left"><span class="fe-label">家庭码</span><b>{{ store.familyCode }}</b></div>
      <div class="fe-right">家长端 · 看孩子点了什么菜 <svg class="ic sm"><use href="#i-right" /></svg></div>
    </div>

    <div class="fav-entry" @click="favOpen = true">
      <span>我的收藏（{{ store.favoriteDishes.length }}）</span>
      <span class="fav-go">点开查看 <svg class="ic sm"><use href="#i-right" /></svg></span>
    </div>

    <div class="order-tabs">
      <span v-for="t in tabs" :key="t.id" :class="{ on: activeTab === t.id }" @click="activeTab = t.id">{{ t.name }}</span>
    </div>

    <div v-if="!filteredOrders.length" style="padding:30px 0"><van-empty description="暂无订单" /></div>
    <div v-else>
      <div v-for="order in filteredOrders" :key="order.id" class="card order-card">
        <div class="oc-head"><span>订单号：{{ order.id }}</span><span class="done">{{ order.status }}</span></div>
        <div v-for="(item, idx) in order.items" :key="idx" class="oc-item">
          <img :src="imgUrl(item.image)" :alt="item.name">
          <div class="n">{{ item.name }}</div>
          <div class="x">×{{ item.qty }}</div>
        </div>
        <div class="oc-time">下单时间：{{ order.createdAt }}</div>
        <div class="oc-btns">
          <button class="btn-outline" @click="reorder(order)">再次点餐</button>
          <button class="btn-red" @click="showDetail(order)">查看详情</button>
        </div>
      </div>
    </div>

    <img class="order-art soft-art" :src="imgUrl(ASSETS.mountains)" alt="">

    <van-popup v-model:show="favOpen" round position="bottom" class="order-popup">
      <div class="popup-panel">
        <h3>我的收藏</h3>
        <van-empty v-if="!store.favoriteDishes.length" description="还没有收藏菜品" />
        <div v-for="d in store.favoriteDishes" :key="d.id" class="fav-row" @click="openFavorite(d.id)">
          <img :src="imgUrl(d.image)" :alt="d.name">
          <div class="n">{{ d.name }}<small>{{ d.desc }}</small></div>
          <b>¥{{ d.price }}</b>
        </div>
        <button class="btn-red" style="margin-top:14px" @click="favOpen = false">关闭</button>
      </div>
    </van-popup>

    <van-popup v-model:show="detailOpen" round position="bottom" class="order-popup">
      <div class="popup-panel" v-if="currentOrder">
        <h3>订单详情</h3>
        <div class="info-rows" style="padding:0">
          <div class="ir"><span>订单号</span><b>{{ currentOrder.id }}</b></div>
          <div class="ir"><span>收货地址</span><b>{{ currentOrder.address }}</b></div>
          <div class="ir"><span>配送方式</span><b>{{ currentOrder.delivery }}</b></div>
          <div class="ir"><span>备注</span><b>{{ currentOrder.remark || '无' }}</b></div>
          <div class="ir"><span>合计</span><b style="color:var(--red)">¥{{ currentOrder.total }}</b></div>
        </div>
        <button class="btn-red" style="margin-top:16px" @click="detailOpen = false">知道了</button>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { ASSETS } from '../data/menu'
import { useKitchenStore, imgUrl } from '../stores/kitchen'

const router = useRouter()
const store = useKitchenStore()
const tabs = [
  { id: 'all', name: '全部' },
  { id: 'pending', name: '待上菜' },
  { id: 'done', name: '已完成' }
]
const activeTab = ref('all')
const detailOpen = ref(false)
const currentOrder = ref(null)
const favOpen = ref(false)
const openFavorite = (id) => { favOpen.value = false; router.push(`/dish/${id}`) }

const filteredOrders = computed(() => {
  if (activeTab.value === 'all') return store.allOrders
  return store.allOrders.filter((o) => o.statusType === activeTab.value)
})

onMounted(() => { store.loadRemoteOrders() })
const goBack = () => router.push('/')
const goParent = () => router.push('/parent')
const showDetail = (order) => { currentOrder.value = order; detailOpen.value = true }
const reorder = (order) => {
  order.items.forEach((item) => {
    const dish = store.dishById(item.dishId)
    if (dish) store.addToCart(dish, item.portion || '中份', item.qty)
  })
  showToast('已加入购物车')
  router.push('/cart')
}
</script>

<style scoped>
.orders-page { display: flex; flex-direction: column; flex: 1; min-height: 0; }
.order-popup { background: #FFFDF9; }
.family-entry { margin: 0 14px 12px; padding: 11px 14px; border-radius: 14px; background: linear-gradient(100deg, #FFF2D8, #FDE8CF); border: 1px solid #F5D9AE; display: flex; align-items: center; justify-content: space-between; gap: 8px; cursor: pointer; }
.fe-left { display: flex; align-items: baseline; gap: 6px; }
.fe-label { font-size: 11px; color: #8A5A1A; font-weight: 700; }
.fe-left b { font-size: 16px; letter-spacing: 2px; color: var(--red); }
.fe-right { display: flex; align-items: center; gap: 4px; font-size: 11px; color: #8A5A1A; font-weight: 600; }
.fav-entry { margin: 0 14px 12px; padding: 10px 14px; border-radius: 12px; background: #FFFDF9; border: 1px solid var(--line); display: flex; align-items: center; justify-content: space-between; font-size: 12px; font-weight: 700; cursor: pointer; }
.fav-go { display: flex; align-items: center; gap: 4px; font-size: 11px; color: var(--sub); font-weight: 400; }
.fav-row { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--line); cursor: pointer; }
.fav-row img { width: 52px; height: 52px; border-radius: 10px; object-fit: cover; flex-shrink: 0; }
.fav-row .n { flex: 1; font-size: 13px; font-weight: 700; display: flex; flex-direction: column; gap: 2px; }
.fav-row .n small { font-size: 11px; color: var(--sub); font-weight: 400; }
.fav-row b { font-size: 14px; color: var(--red); }
@media (min-width: 768px) {
  .orders-page { padding: 0 40px; }
  .order-card { max-width: 680px; }
}
</style>
