import { defineStore } from 'pinia'
import { DISHES as BUILTIN_DISHES, HOT_DISH_IDS, portionPrice } from '../data/menu'

const STORE_KEY = 'family-kitchen-state-v1'
const CODE_KEY = 'family-kitchen-family-code'
const DISHES_KEY = 'family-kitchen-custom-dishes'
const FAV_KEY = 'family-kitchen-favorites'
const FEATURED_KEY = 'family-kitchen-featured'

const defaultAddresses = [
  { id: 1, name: '我家', address: '北京市朝阳区幸福家园123号' },
  { id: 2, name: '姥姥家', address: '北京市海淀区温馨小区456号' }
]

const DEMO_ORDER_ID = '202612280001'

function initialState() {
  const cart = [
    { key: '1-中份', dishId: 1, name: '番茄炒蛋', price: 18, portion: '中份', qty: 1, image: './assets/dish_tomato_egg.png' },
    { key: '4-中份', dishId: 4, name: '西兰花炒肉', price: 22, portion: '中份', qty: 1, image: './assets/dish_broccoli.png' }
  ]
  return {
    cart,
    addresses: defaultAddresses,
    selectedAddressId: 1,
    orders: [],
    remark: '少放辣，谢谢！',
    delivery: '家庭自取（无需配送）',
    remoteOrders: [],
    dailyHistory: [],
    syncState: 'idle',
    familyCode: '',
    customDishes: loadCustomDishes(),
    favorites: loadFavorites(),
    featuredIds: loadFeaturedIds(),
    directItems: []
  }
}

function loadFeaturedIds() {
  try {
    const parsed = JSON.parse(localStorage.getItem(FEATURED_KEY) || 'null')
    if (Array.isArray(parsed)) return parsed.map(String)
  } catch {}
  return HOT_DISH_IDS.map(String)
}

function persistFeaturedIds(ids) {
  try { localStorage.setItem(FEATURED_KEY, JSON.stringify(ids)) } catch {}
}

function loadFavorites() {
  try {
    const parsed = JSON.parse(localStorage.getItem(FAV_KEY) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function persistFavorites(list) {
  try { localStorage.setItem(FAV_KEY, JSON.stringify(list)) } catch {}
}

function randomCode() {
  return String(Math.floor(100000 + Math.random() * 900000))
}

export function apiUrl(path) {
  const params = new URLSearchParams(window.location.search)
  const sc = params.get('sharecode')
  const token = params.get('token')
  if (!sc && !token) return path
  try {
    const url = new URL(path, window.location.href)
    if (sc) url.searchParams.set('sharecode', sc)
    if (token) url.searchParams.set('token', token)
    return url.toString()
  } catch {
    return path
  }
}

// 所有图片统一透传 sharecode，避免发布网关在无 Cookie 时返回 403
export function imgUrl(image) {
  const v = String(image || '')
  if (!v || /^(data:|blob:)/.test(v)) return ''
  return apiUrl(v)
}

// 提交给服务端时还原为相对路径，避免把带 sharecode 的绝对 URL 写进菜品库
export function toRelativeImage(image) {
  const v = String(image || '')
  if (!v) return ''
  try {
    const u = new URL(v, window.location.href)
    if (u.origin !== window.location.origin) return ''
    return `.${u.pathname}`
  } catch {
    return ''
  }
}

const resolveImage = imgUrl

function loadCustomDishes() {
  try {
    const parsed = JSON.parse(localStorage.getItem(DISHES_KEY) || '[]')
    return Array.isArray(parsed) ? parsed.map((d) => ({ ...d, image: resolveImage(d.image), hero: resolveImage(d.hero || d.image) })) : []
  } catch {
    return []
  }
}

function persistCustomDishes(dishes) {
  try {
    localStorage.setItem(DISHES_KEY, JSON.stringify(dishes))
  } catch {}
}

function loadFamilyCode() {
  try {
    const saved = localStorage.getItem(CODE_KEY)
    if (saved && /^\d{6}$/.test(saved)) return saved
    const code = randomCode()
    localStorage.setItem(CODE_KEY, code)
    return code
  } catch {
    return randomCode()
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (!raw) return { ...initialState(), familyCode: loadFamilyCode() }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed.cart) || !Array.isArray(parsed.addresses)) {
      return { ...initialState(), familyCode: loadFamilyCode() }
    }
    return {
      ...initialState(),
      ...parsed,
      orders: Array.isArray(parsed.orders)
        ? parsed.orders.filter((o) => String(o?.id) !== DEMO_ORDER_ID)
        : [],
      familyCode: loadFamilyCode(),
      remoteOrders: [],
      dailyHistory: [],
      directItems: [],
      favorites: loadFavorites(),
      featuredIds: loadFeaturedIds(),
      syncState: 'idle'
    }
  } catch {
    return { ...initialState(), familyCode: loadFamilyCode() }
  }
}

export const useKitchenStore = defineStore('kitchen', {
  state: () => loadState(),

  getters: {
    cartCount: (s) => s.cart.reduce((sum, item) => sum + item.qty, 0),
    cartTotal: (s) => s.cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    activeItems: (s) => (s.directItems.length ? s.directItems : s.cart),
    activeTotal: (s) => (s.directItems.length ? s.directItems : s.cart).reduce((sum, item) => sum + item.price * item.qty, 0),
    favoriteDishes() {
      return this.favorites.map((id) => this.dishById(id)).filter(Boolean)
    },
    featuredDishes() {
      const seen = new Set()
      const list = []
      this.featuredIds.forEach((id) => {
        const key = String(id)
        if (seen.has(key)) return
        const dish = this.dishById(key)
        if (!dish) return
        seen.add(key)
        list.push(dish)
      })
      return list
    },
    selectedAddress: (s) => s.addresses.find((a) => a.id === s.selectedAddressId) || s.addresses[0],
    allDishes: (s) => [...BUILTIN_DISHES, ...s.customDishes],
    dishById() {
      return (id) => this.allDishes.find((d) => String(d.id) === String(id))
    },
    allOrders: (s) => {
      const map = new Map()
      s.orders.forEach((o) => map.set(String(o.id), o))
      s.remoteOrders.forEach((o) => map.set(String(o.id), o))
      return [...map.values()].sort((a, b) => String(b.id).localeCompare(String(a.id)))
    }
  },

  actions: {
    persist() {
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify({
          cart: this.cart,
          addresses: this.addresses,
          selectedAddressId: this.selectedAddressId,
          orders: this.orders,
          remark: this.remark,
          delivery: this.delivery
        }))
      } catch {
        // 忽略隐私模式下的存储异常
      }
    },

    addToCart(dish, portion = '中份', qty = 1) {
      const key = `${dish.id}-${portion}`
      const price = portionPrice(dish.price, portion)
      const existing = this.cart.find((item) => item.key === key)
      if (existing) {
        existing.qty += qty
      } else {
        this.cart.push({ key, dishId: dish.id, name: dish.name, price, portion, qty, image: dish.image })
      }
      this.persist()
    },

    toggleFavorite(id) {
      const key = String(id)
      this.favorites = this.favorites.includes(key)
        ? this.favorites.filter((x) => x !== key)
        : [...this.favorites, key]
      persistFavorites(this.favorites)
      return this.favorites.includes(key)
    },

    startDirectPurchase(dish, portion = '中份', qty = 1) {
      const key = `${dish.id}-${portion}`
      const price = portionPrice(dish.price, portion)
      this.directItems = [{ key, dishId: dish.id, name: dish.name, price, portion, qty, image: dish.image }]
    },

    setQty(key, qty) {
      const item = this.cart.find((i) => i.key === key)
      if (!item) return
      if (qty <= 0) {
        this.removeItem(key)
      } else {
        item.qty = qty
        this.persist()
      }
    },

    removeItem(key) {
      this.cart = this.cart.filter((i) => i.key !== key)
      this.persist()
    },

    clearCart() {
      this.cart = []
      this.persist()
    },

    selectAddress(id) {
      this.selectedAddressId = id
      this.persist()
    },

    addAddress(name, address) {
      const id = Date.now()
      this.addresses.push({ id, name: name.trim(), address: address.trim() })
      this.selectedAddressId = id
      this.persist()
    },

    setRemark(text) {
      this.remark = text
      this.persist()
    },

    setFamilyCode(code) {
      const clean = String(code || '').trim()
      if (!/^\d{6}$/.test(clean)) return false
      this.familyCode = clean
      try { localStorage.setItem(CODE_KEY, clean) } catch {}
      this.remoteOrders = []
      this.dailyHistory = []
      this.orders = []
      this.persist()
      return true
    },

    regenerateFamilyCode() {
      this.setFamilyCode(randomCode())
      return this.familyCode
    },

    async loadDishes() {
      try {
        const res = await fetch(apiUrl('./api/dishes'), { cache: 'no-store' })
        if (!res.ok) throw new Error('HTTP ' + res.status)
        const data = await res.json()
        if (!data.ok || !Array.isArray(data.dishes)) throw new Error('读取失败')
        this.customDishes = data.dishes.map((d) => ({
          ...d,
          image: resolveImage(d.image),
          hero: resolveImage(d.hero || d.image)
        }))
        persistCustomDishes(this.customDishes)
        return true
      } catch {
        return false
      }
    },

    async loadFeatured() {
      try {
        const res = await fetch(apiUrl('./api/featured'), { cache: 'no-store' })
        if (!res.ok) throw new Error('HTTP ' + res.status)
        const data = await res.json()
        if (!data.ok) throw new Error('读取失败')
        if (Array.isArray(data.ids)) {
          this.featuredIds = [...new Set(data.ids.map(String))]
          persistFeaturedIds(this.featuredIds)
        }
        return true
      } catch {
        return false
      }
    },

    async saveFeatured(ids) {
      const clean = [...new Set(ids.map(String))]
      this.featuredIds = clean
      persistFeaturedIds(clean)
      try {
        const res = await fetch(apiUrl('./api/featured'), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: clean })
        })
        const data = await res.json()
        if (!res.ok || !data.ok) return { ok: false, error: data.error || '保存失败' }
        return { ok: true }
      } catch {
        return { ok: false, error: '网络不可用，设置未同步' }
      }
    },

    async toggleFeatured(id) {
      const key = String(id)
      const has = this.featuredIds.includes(key)
      const next = has ? this.featuredIds.filter((x) => x !== key) : [key, ...this.featuredIds]
      const result = await this.saveFeatured(next)
      return { ok: result.ok, on: !has, error: result.error }
    },

    async moveFeatured(id, delta) {
      const key = String(id)
      const list = [...this.featuredIds]
      const idx = list.indexOf(key)
      const to = idx + delta
      if (idx < 0 || to < 0 || to >= list.length) return { ok: true }
      ;[list[idx], list[to]] = [list[to], list[idx]]
      return this.saveFeatured(list)
    },

    async uploadImage(dataUrl) {
      try {
        const res = await fetch(apiUrl('./api/upload'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataUrl })
        })
        const data = await res.json()
        if (!res.ok || !data.ok) return { ok: false, error: data.error || '上传失败' }
        return { ok: true, url: resolveImage(data.url) }
      } catch {
        return { ok: false, error: '网络不可用，图片上传失败' }
      }
    },

    async saveDish(payload) {
      const editing = payload.id
      try {
        const res = await fetch(apiUrl(editing ? `./api/dishes/${encodeURIComponent(editing)}` : './api/dishes'), {
          method: editing ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            image: toRelativeImage(payload.image) || './assets/dish_tomato_egg.png',
            hero: toRelativeImage(payload.hero || payload.image) || './assets/dish_tomato_egg.png'
          })
        })
        const data = await res.json()
        if (!res.ok || !data.ok) return { ok: false, error: data.error || '保存失败' }
        const dish = { ...data.dish, image: resolveImage(data.dish.image), hero: resolveImage(data.dish.hero) }
        if (editing) {
          const idx = this.customDishes.findIndex((d) => String(d.id) === String(editing))
          if (idx >= 0) this.customDishes[idx] = dish
          else this.customDishes.push(dish)
        } else {
          this.customDishes.push(dish)
        }
        persistCustomDishes(this.customDishes)
        return { ok: true, dish }
      } catch {
        return { ok: false, error: '网络不可用，保存失败' }
      }
    },

    async removeDish(id) {
      try {
        const res = await fetch(apiUrl(`./api/dishes/${encodeURIComponent(id)}`), { method: 'DELETE' })
        const data = await res.json()
        if (!res.ok || !data.ok) return { ok: false, error: data.error || '删除失败' }
        this.customDishes = this.customDishes.filter((d) => String(d.id) !== String(id))
        persistCustomDishes(this.customDishes)
        if (this.featuredIds.includes(String(id))) {
          this.featuredIds = this.featuredIds.filter((x) => x !== String(id))
          persistFeaturedIds(this.featuredIds)
        }
        return { ok: true }
      } catch {
        return { ok: false, error: '网络不可用，删除失败' }
      }
    },

    async loadHistory() {
      if (!/^\d{6}$/.test(this.familyCode)) return false
      try {
        const res = await fetch(apiUrl(`./api/orders/history?code=${this.familyCode}`), { cache: 'no-store' })
        if (!res.ok) throw new Error('HTTP ' + res.status)
        const data = await res.json()
        if (!data.ok) throw new Error(data.error || '读取失败')
        this.dailyHistory = Array.isArray(data.history) ? data.history : []
        return true
      } catch {
        return false
      }
    },

    async loadRemoteOrders() {
      if (!/^\d{6}$/.test(this.familyCode)) return false
      this.syncState = 'syncing'
      try {
        const res = await fetch(apiUrl(`./api/orders?code=${this.familyCode}`), { cache: 'no-store' })
        if (!res.ok) throw new Error('HTTP ' + res.status)
        const data = await res.json()
        if (!data.ok) throw new Error(data.error || '读取失败')
        this.remoteOrders = Array.isArray(data.orders) ? data.orders : []
        this.syncState = 'online'
        await this.loadHistory()
        return true
      } catch {
        this.syncState = 'offline'
        return false
      }
    },

    async submitOrder() {
      const items = this.activeItems
      if (!items.length) return null
      const now = new Date()
      const pad = (n) => String(n).padStart(2, '0')
      const id = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}${String(now.getMilliseconds()).padStart(3, '0')}${String(Math.floor(10 + Math.random() * 90))}`
      const orderDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
      const order = {
        id,
        orderDate,
        status: '已完成',
        statusType: 'done',
        createdAt: `${now.getMonth() + 1}月${now.getDate()}日 ${pad(now.getHours())}:${pad(now.getMinutes())}`,
        address: this.selectedAddress?.name || '我家',
        delivery: this.delivery,
        remark: this.remark,
        total: this.activeTotal,
        items: items.map((i) => ({ ...i }))
      }
      const finish = () => {
        if (this.directItems.length) this.directItems = []
        else this.clearCart()
      }

      try {
        const res = await fetch(apiUrl('./api/orders'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: this.familyCode, order })
        })
        if (!res.ok) throw new Error('HTTP ' + res.status)
        const data = await res.json()
        if (!data.ok) throw new Error(data.error || '提交失败')
        this.remoteOrders.unshift(data.order)
        this.syncState = 'online'
        await this.loadHistory()
        finish()
        return data.order
      } catch {
        const localOrder = { ...order, localOnly: true }
        this.orders.unshift(localOrder)
        this.persist()
        this.syncState = 'offline'
        finish()
        return localOrder
      }
    }
  }
})
