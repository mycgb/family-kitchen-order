<template>
  <div class="address-page">
    <van-nav-bar class="page-nav" title="收货地址" left-arrow @click-left="goBack">
      <template #right>
        <button class="icon-btn" @click="openAdd"><svg class="ic"><use href="#i-plus" /></svg></button>
      </template>
    </van-nav-bar>

    <div :class="isTablet ? 't-wide' : 'addr-flow'">
      <div>
        <div class="card addr-card">
          <div v-for="addr in store.addresses" :key="addr.id" class="addr-row" @click="choose(addr.id)">
            <svg class="pin" viewBox="0 0 24 24">
              <use href="#i-pin" :fill="addr.id === store.selectedAddressId ? '#E8402C' : '#B9AEA3'" />
            </svg>
            <div class="txt">
              <div class="n">{{ addr.name }}</div>
              <div class="a">{{ addr.address }}</div>
            </div>
            <div class="radio" :class="{ on: addr.id === store.selectedAddressId }">
              <svg v-if="addr.id === store.selectedAddressId" class="ic sm" style="stroke:#fff"><use href="#i-check" /></svg>
            </div>
          </div>
        </div>
        <div class="addr-submit"><button class="btn-red" @click="confirmAddress">{{ backToConfirm ? '保存并返回' : '下一步 · 确认订单' }}</button></div>
      </div>
      <img class="house-art soft-art" :src="imgUrl(ASSETS.house)" alt="">
    </div>

    <van-popup v-model:show="addOpen" round position="bottom" class="addr-popup">
      <div class="popup-panel">
        <h3>新增收货地址</h3>
        <van-field v-model="newName" label="称呼" placeholder="如：我家、妈妈家" maxlength="12" />
        <van-field v-model="newAddress" label="地址" placeholder="请输入详细地址" rows="2" autosize type="textarea" maxlength="80" />
        <button class="btn-red" :disabled="!newName.trim() || !newAddress.trim()" @click="saveAddress">保存地址</button>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'
import { ASSETS } from '../data/menu'
import { useKitchenStore, imgUrl } from '../stores/kitchen'

const route = useRoute()
const router = useRouter()
const store = useKitchenStore()
const isTablet = ref(window.innerWidth >= 768)
const onResize = () => { isTablet.value = window.innerWidth >= 768 }
onMounted(() => window.addEventListener('resize', onResize))
onUnmounted(() => window.removeEventListener('resize', onResize))

const backToConfirm = computed(() => route.query.back === '1')
const addOpen = ref(false)
const newName = ref('')
const newAddress = ref('')

const goBack = () => router.back()
const choose = (id) => store.selectAddress(id)
const confirmAddress = () => router.push('/confirm')
const openAdd = () => { newName.value = ''; newAddress.value = ''; addOpen.value = true }
const saveAddress = () => {
  store.addAddress(newName.value, newAddress.value)
  addOpen.value = false
  showToast('地址已保存')
}
</script>

<style scoped>
.address-page { display: flex; flex-direction: column; flex: 1; min-height: 0; }
.addr-flow { display: flex; flex-direction: column; flex: 1; min-height: 0; }
.addr-submit { padding: 18px 14px 10px; }
.addr-submit button { width: 100%; height: 46px; font-size: 15px; }
.addr-popup { background: #FFFDF9; }
@media (min-width: 768px) {
  .addr-flow { display: block; }
  .addr-submit { padding: 18px 28px 0; }
  .addr-submit button { max-width: 300px; }
}
</style>
