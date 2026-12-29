<template>
  <div class="confirm-page">
    <van-nav-bar class="page-nav" title="确认订单" left-arrow @click-left="goBack" />

    <div :class="isTablet ? 't-wide' : 'confirm-flow'">
      <template v-if="!store.activeItems.length">
        <van-empty description="还没有选菜，先去点餐吧">
          <button class="btn-red" style="padding:0 26px;height:38px;font-size:13px" @click="goCategory">去点餐</button>
        </van-empty>
      </template>
      <template v-else>
        <div class="confirm">
          <div class="card addr-card" @click="goAddress">
            <svg class="pin" viewBox="0 0 24 24"><use href="#i-pin" fill="#E8402C" /></svg>
            <div class="txt">
              <div class="n">{{ store.selectedAddress?.name }}</div>
              <div class="a">{{ store.selectedAddress?.address }}</div>
            </div>
            <svg class="ic sm" style="color:#B9AEA3"><use href="#i-right" /></svg>
          </div>
          <div class="card order-items">
            <div v-for="item in store.activeItems" :key="item.key" class="oi">
              <img :src="imgUrl(item.image)" :alt="item.name">
              <div class="n">{{ item.name }}<span v-if="item.portion !== '中份'" style="font-size:11px;color:var(--sub);font-weight:400">（{{ item.portion }}）</span></div>
              <div class="p">¥{{ item.price }}</div>
              <div class="x">×{{ item.qty }}</div>
            </div>
          </div>
          <div class="card info-rows">
            <div class="ir"><span>配送方式</span><b>{{ store.delivery }}</b></div>
            <div class="ir" @click="openRemark" style="cursor:pointer"><span>备注</span><b>{{ store.remark || '点击填写备注' }}</b></div>
          </div>
          <div class="confirm-total">合计：<b>¥{{ store.activeTotal }}</b></div>
        </div>
        <div class="confirm-submit"><button class="btn-red" @click="submit">提交订单</button></div>
      </template>

      <div v-if="isTablet" class="t-confirm-art">
        <img class="soft-art" :src="imgUrl(ASSETS.house)" alt="">
      </div>
    </div>

    <van-popup v-model:show="remarkOpen" round position="bottom" class="remark-popup">
      <div class="popup-panel">
        <h3>订单备注</h3>
        <van-field v-model="remarkDraft" placeholder="例如：少放辣，谢谢！" maxlength="50" />
        <button class="btn-red" @click="saveRemark">保存备注</button>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { ASSETS } from '../data/menu'
import { useKitchenStore, imgUrl } from '../stores/kitchen'

const router = useRouter()
const store = useKitchenStore()
const isTablet = ref(window.innerWidth >= 768)
const onResize = () => { isTablet.value = window.innerWidth >= 768 }
onMounted(() => window.addEventListener('resize', onResize))
onUnmounted(() => window.removeEventListener('resize', onResize))

const remarkOpen = ref(false)
const remarkDraft = ref('')

const goBack = () => (store.directItems.length ? router.back() : router.push('/cart'))
const goCategory = () => router.push('/category')
const goAddress = () => router.push('/address?back=1')
const saveRemark = () => {
  store.setRemark(remarkDraft.value.trim())
  remarkOpen.value = false
  showToast('备注已更新')
}
const openRemark = () => { remarkDraft.value = store.remark; remarkOpen.value = true }
const submit = async () => {
  const order = await store.submitOrder()
  if (order?.localOnly) showToast('网络不可用，订单已保存在本机')
  if (order) router.replace('/success')
}
</script>

<style scoped>
.confirm-page { display: flex; flex-direction: column; flex: 1; min-height: 0; }
.confirm-flow { display: flex; flex-direction: column; flex: 1; min-height: 0; }
.remark-popup { background: #FFFDF9; }
.t-confirm-art { padding: 20px 10px; }
@media (min-width: 768px) {
  .confirm-flow { display: block; }
  .confirm-submit { padding: 10px 28px 20px; }
  .confirm-submit button { max-width: 300px; }
}
</style>
