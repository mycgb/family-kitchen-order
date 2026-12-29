<template>
  <div class="parent-page">
    <van-nav-bar class="page-nav" title="家长端" left-arrow @click-left="goHome" />

    <div :class="isTablet ? 'parent-wide' : 'parent-flow'">
      <div class="parent-left">
        <div class="parent-code-card">
          <div class="pc-tag">家庭码 · 跨设备同步</div>
          <div class="pc-code">{{ store.familyCode }}</div>
          <div class="pc-desc">孩子点菜时自动关联此码，家长在另一台设备输入相同家庭码即可查看点了什么菜。</div>
          <div class="pc-actions">
            <button class="btn-outline" @click="codeInputOpen = true">输入家庭码</button>
            <button class="btn-outline" @click="newCode">换一个码</button>
          </div>
          <button class="btn-red pc-manage" @click="goDishes">菜品管理 · 新增 / 改价 / 删除</button>
        </div>

        <div class="parent-summary card">
          <div class="ps-item"><b>{{ todayOrders.length }}</b><span>今日订单</span></div>
          <div class="ps-item"><b>{{ todayDishCount }}</b><span>今日菜品</span></div>
          <div class="ps-item"><b style="color:var(--red)">¥{{ todayTotal }}</b><span>今日金额</span></div>
        </div>
      </div>

      <div class="parent-right">
        <div class="parent-sec-head">
          <h3>孩子点了什么菜</h3>
          <div class="parent-tools">
            <span class="sync-tip" :class="store.syncState">{{ syncText }}</span>
            <button class="refresh-btn" @click="refresh">刷新</button>
          </div>
        </div>

        <div v-if="store.dailyHistory.length" class="day-history">
          <div class="dh-title">每日点菜记录 <span>按天保存，点日期查看当天明细</span></div>
          <div class="dh-list">
            <button :class="{ on: selectedDate === '' }" @click="selectedDate = ''">
              <b>全部</b><small>{{ store.remoteOrders.length }} 单</small>
            </button>
            <button v-for="d in store.dailyHistory" :key="d.date" :class="{ on: selectedDate === d.date }" @click="selectedDate = d.date">
              <b>{{ formatDay(d.date) }}</b><small>{{ d.orders }} 单 · ¥{{ d.total }}</small>
            </button>
          </div>
        </div>

        <van-empty v-if="!visibleOrders.length" :description="store.syncState === 'offline' ? '暂时连不上同步服务，请稍后刷新' : '还没有收到孩子的点菜'" />

        <div v-for="order in visibleOrders" :key="order.id" class="card order-card">
          <div class="oc-head">
            <span>订单号：{{ order.id }}</span>
            <span class="done">{{ order.status }}</span>
          </div>
          <div v-for="(item, idx) in order.items" :key="idx" class="oc-item">
            <img :src="imgUrl(item.image)" :alt="item.name">
            <div class="n">{{ item.name }}<span v-if="item.portion" style="font-size:11px;color:var(--sub);font-weight:400">（{{ item.portion }}）</span></div>
            <div class="x">×{{ item.qty }}</div>
            <div style="font-size:12px;color:var(--red);font-weight:700">¥{{ item.price * item.qty }}</div>
          </div>
          <div class="oc-time">下单时间：{{ order.createdAt }} · {{ order.address || '我家' }}</div>
          <div v-if="order.remark" class="parent-remark">备注：{{ order.remark }}</div>
          <div class="parent-total">合计 <b>¥{{ order.total }}</b></div>
        </div>

        <div class="parent-foot">每 15 秒自动刷新 · 孩子下单后这里会自动出现</div>
      </div>
    </div>

    <van-popup v-model:show="codeInputOpen" round position="bottom" class="code-popup">
      <div class="popup-panel">
        <h3>输入家庭码</h3>
        <van-field v-model="codeDraft" type="digit" maxlength="6" placeholder="请输入 6 位家庭码" @keyup.enter="saveCode" />
        <button class="btn-red" :disabled="!/^\d{6}$/.test(codeDraft)" @click="saveCode">查看这个家庭的订单</button>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { useKitchenStore, imgUrl } from '../stores/kitchen'

const router = useRouter()
const store = useKitchenStore()
const isTablet = ref(window.innerWidth >= 768)
const onResize = () => { isTablet.value = window.innerWidth >= 768 }
const codeInputOpen = ref(false)
const codeDraft = ref('')
const selectedDate = ref('')
let timer = null

const syncText = computed(() => ({
  online: '已同步',
  syncing: '同步中…',
  offline: '离线',
  idle: '待同步'
}[store.syncState] || '待同步'))

const pad = (n) => String(n).padStart(2, '0')
const localDate = () => {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
const orderDateOf = (order) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(order?.orderDate || ''))) return order.orderDate
  const m = String(order?.createdAt || '').match(/^(\d{1,2})月(\d{1,2})日/)
  if (m) return `${new Date().getFullYear()}-${pad(m[1])}-${pad(m[2])}`
  return String(order?.syncedAt || '').slice(0, 10)
}
const formatDay = (date) => {
  const [y, m, d] = String(date || '').split('-')
  const text = `${Number(m)}月${Number(d)}日`
  return date === localDate() ? `今天 · ${text}` : text
}
const isToday = (order) => orderDateOf(order) === localDate()
const todayOrders = computed(() => store.remoteOrders.filter(isToday))
const todayDishCount = computed(() => todayOrders.value.reduce((s, o) => s + (o.items?.length || 0), 0))
const todayTotal = computed(() => todayOrders.value.reduce((s, o) => s + Number(o.total || 0), 0))
const visibleOrders = computed(() => {
  if (!selectedDate.value) return store.remoteOrders
  return store.remoteOrders.filter((o) => orderDateOf(o) === selectedDate.value)
})

const refresh = async () => {
  const ok = await store.loadRemoteOrders()
  if (!ok) showToast('同步服务暂不可用，显示本机数据')
}
const goHome = () => router.push('/')
const goDishes = () => router.push('/dishes')
const newCode = async () => {
  try {
    await showConfirmDialog({ title: '更换家庭码', message: '换码后需要把新码告诉孩子端，原家庭码的订单将不再显示。确定更换吗？' })
    store.regenerateFamilyCode()
    await store.loadRemoteOrders()
    showToast('已生成新的家庭码')
  } catch {}
}
const saveCode = async () => {
  if (!/^\d{6}$/.test(codeDraft.value)) return
  store.setFamilyCode(codeDraft.value)
  codeInputOpen.value = false
  await store.loadRemoteOrders()
  showToast('已切换到家庭码 ' + store.familyCode)
}

onMounted(() => {
  window.addEventListener('resize', onResize)
  refresh()
  timer = setInterval(() => store.loadRemoteOrders(), 15000)
})
onUnmounted(() => {
  window.removeEventListener('resize', onResize)
  if (timer) clearInterval(timer)
})
</script>

<style scoped>
.parent-page { display: flex; flex-direction: column; flex: 1; min-height: 0; }
.parent-flow, .parent-wide { padding-bottom: 20px; }
.parent-code-card {
  margin: 4px 14px 12px; padding: 18px; border-radius: 18px;
  background: linear-gradient(135deg, #FFF2D8, #FDE3BE); border: 1px solid #F5D9AE;
  box-shadow: 0 4px 16px rgba(180, 120, 50, .08);
}
.pc-tag { font-size: 12px; font-weight: 700; color: #A4641B; letter-spacing: 1px; }
.pc-code { font-size: 38px; font-weight: 800; letter-spacing: 6px; color: var(--red); margin: 6px 0; font-variant-numeric: tabular-nums; }
.pc-desc { font-size: 12px; color: #8A6A48; line-height: 1.6; }
.pc-actions { display: flex; gap: 10px; margin-top: 14px; }
.pc-actions button { flex: 1; height: 36px; font-size: 12px; }
.pc-manage { width: 100%; height: 38px; font-size: 13px; margin-top: 10px; }
.parent-summary { margin: 0 14px 16px; padding: 14px 8px; display: flex; }
.ps-item { flex: 1; text-align: center; display: flex; flex-direction: column; gap: 4px; border-right: 1px solid var(--line); }
.ps-item:last-child { border-right: none; }
.ps-item b { font-size: 20px; font-weight: 800; }
.ps-item span { font-size: 11px; color: var(--sub); }
.parent-sec-head { display: flex; align-items: center; justify-content: space-between; padding: 0 16px 10px; }
.parent-sec-head h3 { font-size: 17px; font-weight: 800; }
.parent-tools { display: flex; align-items: center; gap: 8px; }
.sync-tip { font-size: 11px; color: var(--sub); background: #FFFDF9; border: 1px solid var(--line); border-radius: 999px; padding: 4px 10px; }
.sync-tip.online { color: var(--green); border-color: #CDECDC; background: #F2FBF5; }
.sync-tip.offline { color: var(--red); border-color: #F7C7BD; background: var(--red-soft); }
.refresh-btn { border: none; background: var(--red-soft); color: var(--red); font-size: 12px; font-weight: 700; border-radius: 999px; padding: 5px 12px; }
.day-history { margin: 0 14px 14px; padding: 12px 12px 10px; background: #FFFDF9; border: 1px solid var(--line); border-radius: 14px; }
.dh-title { font-size: 13px; font-weight: 800; color: var(--ink); margin-bottom: 10px; display: flex; align-items: baseline; gap: 8px; }
.dh-title span { font-size: 10px; font-weight: 400; color: var(--sub); }
.dh-list { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 2px; scrollbar-width: none; }
.dh-list::-webkit-scrollbar { display: none; }
.dh-list button { flex: 0 0 auto; min-width: 88px; border: 1px solid var(--line); background: #FFF7EC; border-radius: 10px; padding: 7px 10px; display: flex; flex-direction: column; align-items: flex-start; gap: 3px; cursor: pointer; }
.dh-list button b { font-size: 12px; font-weight: 700; color: var(--ink); }
.dh-list button small { font-size: 10px; color: var(--sub); }
.dh-list button.on { background: var(--red); border-color: var(--red); }
.dh-list button.on b, .dh-list button.on small { color: #fff; }
.parent-remark { font-size: 12px; color: #8A5A1A; background: var(--gold-soft); border-radius: 8px; padding: 7px 10px; margin-bottom: 8px; }
.parent-total { text-align: right; font-size: 13px; color: #6A5B4F; }
.parent-total b { font-size: 18px; color: var(--red); margin-left: 4px; }
.parent-foot { text-align: center; font-size: 11px; color: var(--sub); padding: 16px 0 6px; }
.code-popup { background: #FFFDF9; }

@media (min-width: 768px) {
  .parent-wide { display: grid; grid-template-columns: 300px 1fr; gap: 20px; padding: 8px 26px 20px; align-items: start; }
  .parent-code-card { margin: 0 0 12px; }
  .parent-summary { margin: 0; }
  .parent-sec-head { padding: 0 0 10px; }
  .day-history { margin: 0 0 14px; }
}
</style>
