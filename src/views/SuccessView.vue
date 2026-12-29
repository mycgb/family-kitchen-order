<template>
  <div class="success">
    <div class="confetti">
      <i style="top:20px;left:26px;background:#FFC847;transform:rotate(25deg)" />
      <i style="top:5px;left:90px;background:#49A6E8;transform:rotate(-30deg)" />
      <i style="top:30px;right:80px;background:#A97EE8;transform:rotate(20deg)" />
      <i style="top:8px;right:30px;background:#59C677;transform:rotate(-20deg)" />
      <i style="top:62px;left:54px;background:#F27E6B;transform:rotate(45deg)" />
      <i style="top:60px;right:56px;background:#FFA94D;transform:rotate(-40deg)" />
    </div>
    <div class="check-circle"><svg class="ic"><use href="#i-check" /></svg></div>
    <h2>订单提交成功！</h2>
    <p>快去享用美食吧~</p>
    <p class="sync-note">{{ syncMessage }}</p>
    <img class="soft-art" :src="imgUrl(ASSETS.pandaSuccess)" alt="">
    <button class="btn-red" @click="goHome">返回首页</button>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { ASSETS } from '../data/menu'
import { useKitchenStore, imgUrl } from '../stores/kitchen'

const router = useRouter()
const store = useKitchenStore()
const latestOrder = computed(() => store.remoteOrders[0] || store.orders[0])
const syncMessage = computed(() => latestOrder.value?.localOnly
  ? '当前网络不可用，订单已保存在本机'
  : `订单已同步至家庭码 ${store.familyCode}，家长端可查看`)
const goHome = () => router.push('/')
</script>

<style scoped>
.sync-note { font-size: 12px; color: var(--green); margin-top: 6px; }
</style>
