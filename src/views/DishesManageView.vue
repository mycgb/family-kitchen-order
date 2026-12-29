<template>
  <div class="manage-page">
    <van-nav-bar class="page-nav" title="菜品管理" left-arrow @click-left="goBack">
      <template #right>
        <button class="add-btn" @click="openCreate">+ 新增</button>
      </template>
    </van-nav-bar>

    <div class="manage-flow">
      <div class="m-filter">
        <span v-for="c in filterTabs" :key="c.id" :class="{ on: activeFilter === c.id }" @click="activeFilter = c.id">{{ c.name }}</span>
      </div>
      <div class="card feat-card">
        <div class="feat-head">
          <div>
            <h4>⭐ 首页推荐菜品</h4>
            <div class="feat-sub">按此顺序显示在首页「热门推荐」，加几道显示几道</div>
          </div>
          <button class="feat-reset" @click="resetFeatured">恢复默认</button>
        </div>
        <div v-if="store.featuredDishes.length" class="feat-list">
          <div v-for="(d, i) in store.featuredDishes" :key="d.id" class="feat-item">
            <span class="feat-idx">{{ i + 1 }}</span>
            <img :src="imgUrl(d.image)" :alt="d.name">
            <span class="feat-name">{{ d.name }}</span>
            <div class="feat-ops">
              <button :disabled="i === 0" @click="moveFeatured(d.id, -1)">↑</button>
              <button :disabled="i === store.featuredDishes.length - 1" @click="moveFeatured(d.id, 1)">↓</button>
              <button class="rm" @click="toggleFeatured(d)">✕</button>
            </div>
          </div>
        </div>
        <div v-else class="feat-empty">还没有推荐菜品，在下方菜品列表点 ☆ 添加</div>
      </div>

      <div class="m-tip">点菜品右侧 ☆ 设置首页推荐；新增、改价或删除后会自动同步到所有设备。</div>

      <van-empty v-if="!visibleDishes.length" description="这个分类还没有菜品" />

      <div v-for="d in visibleDishes" :key="d.id" class="card m-row">
        <img :src="imgUrl(d.image)" :alt="d.name">
        <div class="m-info">
          <div class="m-name">{{ d.name }}<span v-if="!isCustom(d)" class="m-tag">内置</span><button class="star-btn" :class="{ on: isFeatured(d) }" @click="toggleFeatured(d)">{{ isFeatured(d) ? '★' : '☆' }}</button></div>
          <div class="m-cats">{{ categoryNames(d) }}</div>
          <div class="m-price">¥{{ d.price }}</div>
        </div>
        <div v-if="isCustom(d)" class="m-ops">
          <button @click="openEdit(d)">编辑</button>
          <button class="del" @click="confirmDelete(d)">删除</button>
        </div>
      </div>
    </div>

    <van-popup v-model:show="formOpen" round position="bottom" class="m-popup" :style="{ maxHeight: '92vh', overflowY: 'auto' }">
      <div class="popup-panel">
        <h3>{{ form.id ? '编辑菜品' : '新增菜品' }}</h3>
        <div class="upload-box" @click="pickImage">
          <img v-if="form.image" :src="imgUrl(form.image)" alt="菜品图片">
          <div v-else class="upload-hint">点击上传菜品图片</div>
          <input ref="fileInput" type="file" accept="image/*" hidden @change="onFileChange">
        </div>
        <div class="upload-tip">{{ uploading ? '图片上传中…' : '不传图将使用默认配图，建议上传家常实拍或 AI 生成图' }}</div>

        <van-field v-model="form.name" label="菜名" placeholder="例如 番茄蛋花汤" maxlength="30" />
        <van-field v-model="form.price" type="digit" label="价格" placeholder="18" />
        <van-field v-model="form.desc" label="简介" placeholder="例如 酸甜开胃" maxlength="40" />
        <div class="field-label">分类（可多选）</div>
        <div class="cat-picks">
          <span v-for="c in pickCategories" :key="c.id" :class="{ on: form.categories.includes(c.id) }" @click="toggleCat(c.id)">{{ c.name }}</span>
        </div>
        <div class="kid-row">
          <span>适合儿童</span>
          <van-switch v-model="form.kidFriendly" size="20px" active-color="#E8402C" />
        </div>
        <van-field v-model="form.intro" label="详情" type="textarea" rows="2" maxlength="300" placeholder="简单介绍口味或做法" autosize />

        <button class="btn-red m-save" :disabled="saving || uploading" @click="submit">{{ saving ? '保存中…' : '保存菜品' }}</button>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { CATEGORIES, HOT_DISH_IDS } from '../data/menu'
import { useKitchenStore, imgUrl } from '../stores/kitchen'

const router = useRouter()
const store = useKitchenStore()
const filterTabs = [{ id: 'all', name: '全部' }, ...CATEGORIES]
const pickCategories = CATEGORIES
const activeFilter = ref('all')
const formOpen = ref(false)
const saving = ref(false)
const uploading = ref(false)
const fileInput = ref(null)
const form = ref({})

const visibleDishes = computed(() =>
  activeFilter.value === 'all'
    ? store.allDishes
    : store.allDishes.filter((d) => d.categories.includes(activeFilter.value))
)
const isCustom = (d) => !d.builtin
const isFeatured = (d) => store.featuredIds.some((x) => String(x) === String(d.id))
const categoryNames = (d) => (d.categories || []).map((id) => CATEGORIES.find((c) => c.id === id)?.name || id).join('、')

const toggleFeatured = async (d) => {
  const r = await store.toggleFeatured(d.id)
  if (!r.ok) return showToast(r.error || '设置失败')
  showToast(r.on ? `已将「${d.name}」加入首页推荐` : `已取消「${d.name}」的推荐`)
}
const moveFeatured = async (id, delta) => {
  const r = await store.moveFeatured(id, delta)
  if (!r.ok) showToast(r.error || '排序失败')
}
const resetFeatured = async () => {
  const r = await store.saveFeatured(HOT_DISH_IDS)
  if (!r.ok) return showToast(r.error || '恢复失败')
  showToast('已恢复默认推荐')
}

const goBack = () => router.push('/parent')
const openCreate = () => {
  form.value = {
    id: '',
    name: '',
    price: '',
    desc: '',
    intro: '',
    categories: activeFilter.value !== 'all' && activeFilter.value !== 'recommend' ? [activeFilter.value] : ['soup'],
    image: '',
    kidFriendly: true
  }
  formOpen.value = true
}
const openEdit = (d) => {
  form.value = {
    id: d.id,
    name: d.name,
    price: String(d.price),
    desc: d.desc || '',
    intro: d.intro || '',
    categories: [...(d.categories || [])],
    image: d.image || '',
    kidFriendly: Boolean(d.kidFriendly)
  }
  formOpen.value = true
}
const toggleCat = (id) => {
  const list = form.value.categories || []
  form.value.categories = list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
}
const pickImage = () => fileInput.value?.click()

const onFileChange = async (e) => {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  uploading.value = true
  try {
    const dataUrl = await compressImage(file)
    const result = await store.uploadImage(dataUrl)
    if (!result.ok) return showToast(result.error || '上传失败')
    form.value.image = result.url
    showToast('图片已上传')
  } catch {
    showToast('读取图片失败')
  } finally {
    uploading.value = false
  }
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => {
      const img = new Image()
      img.onerror = reject
      img.onload = () => {
        const size = 400
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 0, size, size)
        const scale = Math.min(size / img.width, size / img.height)
        const w = img.width * scale
        const h = img.height * scale
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h)
        resolve(canvas.toDataURL('image/jpeg', 0.85))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

const submit = async () => {
  const f = form.value
  if (!f.name?.trim()) return showToast('请填写菜名')
  if (!Number(f.price) || Number(f.price) <= 0) return showToast('请填写正确价格')
  if (!f.categories?.length) return showToast('请至少选择一个分类')
  saving.value = true
  const result = await store.saveDish({
    id: f.id || undefined,
    name: f.name.trim(),
    price: Number(f.price),
    desc: f.desc?.trim() || '',
    sub: f.desc?.trim() || '',
    intro: f.intro?.trim() || '',
    categories: f.categories,
    image: f.image || './assets/dish_tomato_egg.png',
    kidFriendly: Boolean(f.kidFriendly)
  })
  saving.value = false
  if (!result.ok) return showToast(result.error || '保存失败')
  formOpen.value = false
  showToast(f.id ? '菜品已更新' : '菜品已添加，同步到所有设备')
}

const confirmDelete = async (d) => {
  try {
    await showConfirmDialog({ title: '删除菜品', message: `确定删除「${d.name}」吗？已下单记录不受影响。` })
    const result = await store.removeDish(d.id)
    if (!result.ok) return showToast(result.error || '删除失败')
    showToast('已删除')
  } catch {}
}
</script>

<style scoped>
.manage-page { display: flex; flex-direction: column; flex: 1; min-height: 0; }
.add-btn { border: none; background: var(--red-soft); color: var(--red); font-size: 12px; font-weight: 700; border-radius: 999px; padding: 6px 12px; }
.manage-flow { padding: 0 14px 24px; }
.m-filter { display: flex; gap: 8px; overflow-x: auto; padding: 4px 0 10px; }
.m-filter::-webkit-scrollbar { height: 0; }
.m-filter span { flex-shrink: 0; padding: 6px 14px; border-radius: 999px; font-size: 12px; font-weight: 600; color: #7A6B5F; background: #FFFDF9; border: 1px solid var(--line); cursor: pointer; }
.m-filter span.on { background: var(--red); color: #fff; border-color: var(--red); }
.m-tip { font-size: 11px; color: var(--sub); line-height: 1.6; margin-bottom: 12px; }
.m-row { display: flex; align-items: center; gap: 11px; padding: 10px; margin-bottom: 10px; }
.m-row img { width: 56px; height: 56px; border-radius: 10px; object-fit: cover; flex-shrink: 0; }
.m-info { flex: 1; min-width: 0; }
.m-name { font-size: 14px; font-weight: 700; display: flex; align-items: center; gap: 6px; }
.m-tag { font-size: 10px; font-weight: 600; color: var(--sub); background: #F5EFE6; border-radius: 6px; padding: 2px 5px; }
.star-btn { margin-left: auto; border: none; background: none; color: #C9B8A5; font-size: 20px; line-height: 1; padding: 2px 4px; cursor: pointer; }
.star-btn.on { color: #F5A623; }
.feat-card { padding: 12px; margin-bottom: 12px; background: #FFF8EE; }
.feat-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
.feat-head h4 { font-size: 14px; font-weight: 800; color: var(--ink); }
.feat-sub { font-size: 10px; color: var(--sub); margin-top: 3px; line-height: 1.4; }
.feat-reset { flex-shrink: 0; border: 1px solid #E7C9A5; background: #FFFDF9; color: #8A5A1A; font-size: 11px; font-weight: 700; border-radius: 999px; padding: 4px 10px; }
.feat-list { display: flex; flex-direction: column; gap: 6px; }
.feat-item { display: flex; align-items: center; gap: 8px; background: #FFFDF9; border: 1px solid #F0E2D0; border-radius: 10px; padding: 5px 8px; }
.feat-idx { width: 16px; font-size: 11px; font-weight: 800; color: var(--red); text-align: center; flex-shrink: 0; }
.feat-item img { width: 34px; height: 34px; border-radius: 6px; object-fit: cover; flex-shrink: 0; }
.feat-name { flex: 1; min-width: 0; font-size: 12px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.feat-ops { display: flex; gap: 4px; flex-shrink: 0; }
.feat-ops button { width: 24px; height: 24px; border: 1px solid var(--line); background: #FFF8F0; color: var(--ink); font-size: 11px; font-weight: 700; border-radius: 6px; line-height: 1; padding: 0; }
.feat-ops button:disabled { opacity: .35; }
.feat-ops button.rm { color: var(--red); background: var(--red-soft); border-color: #F7C7BD; }
.feat-empty { font-size: 11px; color: var(--sub); text-align: center; padding: 12px 4px; border: 1px dashed #E7C9A5; border-radius: 10px; }
.m-cats { font-size: 11px; color: var(--sub); margin-top: 4px; }
.m-price { font-size: 15px; font-weight: 800; color: var(--red); margin-top: 4px; }
.m-ops { display: flex; flex-direction: column; gap: 6px; flex-shrink: 0; }
.m-ops button { border: 1px solid var(--line); background: #FFF8F0; color: var(--ink); font-size: 11px; font-weight: 700; border-radius: 999px; padding: 5px 10px; }
.m-ops button.del { color: var(--red); background: var(--red-soft); border-color: #F7C7BD; }
.m-popup { background: #FFFDF9; }
.upload-box { width: 110px; height: 110px; border-radius: 14px; border: 1.5px dashed #E7C9A5; background: #FFF8EE; display: flex; align-items: center; justify-content: center; overflow: hidden; margin: 0 auto 6px; cursor: pointer; }
.upload-box img { width: 100%; height: 100%; object-fit: cover; }
.upload-hint { font-size: 11px; color: #A4886C; text-align: center; padding: 0 10px; }
.upload-tip { font-size: 10px; color: var(--sub); text-align: center; margin-bottom: 10px; }
.field-label { font-size: 13px; font-weight: 700; padding: 12px 16px 8px; }
.cat-picks { display: flex; flex-wrap: wrap; gap: 8px; padding: 0 16px; }
.cat-picks span { padding: 6px 12px; border-radius: 999px; font-size: 12px; color: #7A6B5F; background: #FFF8F0; border: 1px solid var(--line); cursor: pointer; }
.cat-picks span.on { background: var(--red-soft); color: var(--red); border-color: var(--red); font-weight: 700; }
.kid-row { display: flex; align-items: center; justify-content: space-between; padding: 14px 16px 6px; font-size: 13px; font-weight: 700; }
.m-save { width: calc(100% - 32px); height: 42px; font-size: 14px; margin: 16px; }
@media (min-width: 768px) {
  .manage-flow { padding: 8px 40px 24px; }
  .m-row, .feat-card { max-width: 680px; }
}
</style>
