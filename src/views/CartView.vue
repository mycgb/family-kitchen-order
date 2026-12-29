<template>
  <div class="cart-page">
    <van-nav-bar class="page-nav" title="购物车" left-arrow @click-left="goBack">
      <template #right>
        <button class="icon-btn" @click="clearCart"><svg class="ic"><use href="#i-trash" /></svg></button>
      </template>
    </van-nav-bar>

    <template v-if="isTablet">
      <div class="t-cart">
        <div class="left">
          <van-empty v-if="!store.cart.length" description="购物车还是空的" />
          <div v-else class="cart-list">
            <div v-for="item in store.cart" :key="item.key" class="cart-item">
              <img :src="imgUrl(item.image)" :alt="item.name">
              <div class="info">
                <div class="n">{{ item.name }}</div>
                <div class="p">¥{{ item.price }}</div>
              </div>
              <van-stepper :model-value="item.qty" :min="0" class="stepper-vant" @change="(v) => store.setQty(item.key, v)" />
            </div>
          </div>
        </div>
        <div class="right">
          <h3>订单小结</h3>
          <div class="t-cart-line"><span>菜品小计</span><b>¥{{ store.cartTotal }}</b></div>
          <div class="t-cart-line"><span>配送方式</span><b>家庭自取</b></div>
          <div class="sum"><span>合计</span><b>¥{{ store.cartTotal }}</b></div>
          <button class="btn-red" :disabled="!store.cart.length" @click="goCheckout">去结算</button>
          <img class="soft-art" :src="imgUrl(ASSETS.kidEating)" alt="">
        </div>
      </div>
    </template>

    <template v-else>
      <van-empty v-if="!store.cart.length" description="购物车还是空的">
        <button class="btn-red" style="padding:0 26px;height:38px;font-size:13px" @click="goCategory">去点餐</button>
      </van-empty>
      <template v-else>
        <div class="cart-list">
          <div v-for="item in store.cart" :key="item.key" class="cart-item">
            <img :src="imgUrl(item.image)" :alt="item.name">
            <div class="info">
              <div class="n">{{ item.name }}</div>
              <div class="p">¥{{ item.price }}</div>
            </div>
            <van-stepper :model-value="item.qty" :min="0" class="stepper-vant" @change="(v) => store.setQty(item.key, v)" />
          </div>
        </div>
        <div class="cart-sum"><div class="s">合计：<b>¥{{ store.cartTotal }}</b></div><button class="btn-red" @click="goCheckout">去结算</button></div>
        <img class="cart-art soft-art" :src="imgUrl(ASSETS.kidEating)" alt="">
      </template>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { showConfirmDialog, showToast } from 'vant'
import { ASSETS } from '../data/menu'
import { useKitchenStore, imgUrl } from '../stores/kitchen'

const router = useRouter()
const store = useKitchenStore()
const isTablet = ref(window.innerWidth >= 768)
const onResize = () => { isTablet.value = window.innerWidth >= 768 }
onMounted(() => window.addEventListener('resize', onResize))
onUnmounted(() => window.removeEventListener('resize', onResize))

const goBack = () => router.push('/category')
const goCategory = () => router.push('/category')
const goCheckout = () => router.push('/address')

const clearCart = async () => {
  if (!store.cart.length) return
  try {
    await showConfirmDialog({ title: '清空购物车', message: '确定要清空已选的菜品吗？' })
    store.clearCart()
    showToast('购物车已清空')
  } catch {
    // 取消
  }
}
</script>

<style scoped>
.cart-page { display: flex; flex-direction: column; flex: 1; min-height: 0; }
</style>
