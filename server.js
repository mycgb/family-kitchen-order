import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PORT = Number(process.env.PORT || 3000)
const HOST = '0.0.0.0'
const ROOT = path.dirname(fileURLToPath(import.meta.url))
// 本地工作区运行时使用独立目录，避免发布上传 dist 时把本地测试订单覆盖到线上
const IS_LOCAL_WORKSPACE = fs.existsSync(path.join(ROOT, '..', 'src', 'data', 'menu.js'))
const DATA_DIR = process.env.DATA_DIR || (IS_LOCAL_WORKSPACE ? path.join(ROOT, '..', 'data-local') : path.join(ROOT, 'data'))
const WRITE_TOKEN = process.env.WRITE_TOKEN || ''
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')
const DAILY_DIR = path.join(DATA_DIR, 'daily')
const DB_FILE = path.join(DATA_DIR, 'orders.json')
const DISH_FILE = path.join(DATA_DIR, 'dishes.json')
const FEATURED_FILE = path.join(DATA_DIR, 'featured.json')

const CATEGORY_IDS = new Set(['recommend', 'staple', 'meat', 'vegetable', 'soup', 'snack', 'drink'])

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
}

function loadJson(file, fallback) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    return Array.isArray(parsed) ? parsed : fallback
  } catch {
    return fallback
  }
}

function saveJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(data), 'utf8')
  fs.renameSync(tmp, file)
}

const loadDB = () => ({ orders: loadJson(DB_FILE, []) })
const saveDB = (db) => saveJson(DB_FILE, db.orders)
const loadDishes = () => loadJson(DISH_FILE, [])
const saveDishes = (dishes) => saveJson(DISH_FILE, dishes)
// featured.json 不存在时返回 null，表示沿用默认推荐；空数组表示用户清空了首页推荐
const loadFeatured = () => (fs.existsSync(FEATURED_FILE) ? loadJson(FEATURED_FILE, null) : null)
const saveFeatured = (ids) => saveJson(FEATURED_FILE, ids)

function orderDateOf(order) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(order?.orderDate || ''))) return order.orderDate
  const m = String(order?.createdAt || '').match(/^(\d{1,2})月(\d{1,2})日/)
  if (m) {
    const y = new Date().getFullYear()
    const mm = String(m[1]).padStart(2, '0')
    const dd = String(m[2]).padStart(2, '0')
    return `${y}-${mm}-${dd}`
  }
  return String(order?.syncedAt || new Date().toISOString()).slice(0, 10)
}

function dailyFile(date) {
  return path.join(DAILY_DIR, `${date}.json`)
}

function appendDaily(order) {
  const date = order.orderDate = orderDateOf(order)
  const file = dailyFile(date)
  const dayOrders = loadJson(file, [])
  if (!dayOrders.some((o) => String(o.id) === String(order.id))) {
    dayOrders.push(order)
    saveJson(file, dayOrders)
  }
  return date
}

// 把历史 orders.json 里的订单按天归档一次，幂等去重
function migrateDaily() {
  const orders = loadDB().orders
  if (!orders.length) return
  fs.mkdirSync(DAILY_DIR, { recursive: true })
  orders.forEach((order) => appendDaily({ ...order }))
}

migrateDaily()

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  })
  res.end(JSON.stringify(data))
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 2 * 1024 * 1024) reject(new Error('payload too large'))
    })
    req.on('end', () => resolve(raw))
    req.on('error', reject)
  })
}

function safeImage(value) {
  const v = String(value || '').trim()
  if (!v) return ''
  // 兼容带 sharecode 的同源绝对 URL，编辑菜品时不会把图片重置为默认图
  if (/^https?:\/\//.test(v)) {
    try {
      const u = new URL(v)
      const m = u.pathname.match(/^\/(uploads|assets)\/([\w.-]+)$/)
      return m ? `./${m[1]}/${m[2]}` : ''
    } catch {
      return ''
    }
  }
  return /^(\.\/uploads\/|\/uploads\/|\.\/assets\/|\/assets\/)[\w.-]+$/.test(v) ? v : ''
}

function checkWriteAuth(req, url) {
  if (!WRITE_TOKEN) return true
  const token = url.searchParams.get('token') || req.headers['x-write-token'] || ''
  return token === WRITE_TOKEN
}

function normalizeDish(body, fallback = {}) {
  const name = String(body.name ?? fallback.name ?? '').trim()
  const price = Number(body.price ?? fallback.price)
  const categories = Array.isArray(body.categories)
    ? body.categories.filter((c) => CATEGORY_IDS.has(c))
    : (Array.isArray(fallback.categories) ? fallback.categories : [])
  if (!name || name.length > 30) return { error: '菜名需为 1-30 个字符' }
  if (!Number.isFinite(price) || price < 1 || price > 999) return { error: '价格需为 1-999 的数字' }
  if (!categories.length) return { error: '请至少选择一个分类' }
  return {
    name,
    price: Math.round(price * 10) / 10,
    desc: String(body.desc ?? fallback.desc ?? '').trim().slice(0, 40),
    sub: String(body.sub ?? fallback.sub ?? body.desc ?? fallback.desc ?? '').trim().slice(0, 60),
    intro: String(body.intro ?? fallback.intro ?? '').trim().slice(0, 300),
    kidFriendly: Boolean(body.kidFriendly ?? fallback.kidFriendly ?? false),
    image: safeImage(body.image) || safeImage(fallback.image) || './assets/dish_tomato_egg.png',
    hero: safeImage(body.hero) || safeImage(body.image) || safeImage(fallback.hero) || safeImage(fallback.image) || './assets/dish_tomato_egg.png',
    categories: [...new Set(categories)]
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
  const pathname = url.pathname

  if (pathname.startsWith('/api/') && ['POST', 'PUT', 'DELETE'].includes(req.method) && !checkWriteAuth(req, url)) {
    return sendJson(res, 403, { ok: false, error: '无写入权限，请检查访问口令' })
  }

  if (pathname === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, service: 'family-kitchen' })
  }

  // ---- 每日点菜记录汇总 ----
  if (pathname === '/api/orders/history' && req.method === 'GET') {
    const code = (url.searchParams.get('code') || '').trim()
    if (!/^\d{6}$/.test(code)) return sendJson(res, 400, { ok: false, error: '家庭码需为 6 位数字' })
    const days = new Map()
    const seen = new Set()
    const collect = (order) => {
      if (order.familyCode !== code || seen.has(String(order.id))) return
      seen.add(String(order.id))
      const date = orderDateOf(order)
      if (!days.has(date)) days.set(date, { date, orders: 0, dishes: 0, total: 0 })
      const d = days.get(date)
      d.orders += 1
      d.dishes += Array.isArray(order.items) ? order.items.length : 0
      d.total = Math.round((d.total + Number(order.total || 0)) * 10) / 10
    }
    loadDB().orders.forEach(collect)
    try {
      if (fs.existsSync(DAILY_DIR)) {
        fs.readdirSync(DAILY_DIR).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).forEach((f) => {
          loadJson(path.join(DAILY_DIR, f), []).forEach(collect)
        })
      }
    } catch {}
    const history = [...days.values()].sort((a, b) => b.date.localeCompare(a.date))
    return sendJson(res, 200, { ok: true, history })
  }

  // ---- 订单接口 ----
  if (pathname === '/api/orders') {
    const code = (url.searchParams.get('code') || '').trim()
    if (req.method === 'GET') {
      if (!/^\d{6}$/.test(code)) return sendJson(res, 400, { ok: false, error: '家庭码需为 6 位数字' })
      const date = (url.searchParams.get('date') || '').trim()
      const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : ''
      const orders = loadDB().orders
        .filter((o) => o.familyCode === code && (!validDate || orderDateOf(o) === validDate))
        .slice(-1000).reverse()
      return sendJson(res, 200, { ok: true, orders })
    }
    if (req.method === 'POST') {
      try {
        const body = JSON.parse(await readBody(req))
        const orderCode = String(body.code || '').trim()
        const order = body.order
        if (!/^\d{6}$/.test(orderCode)) return sendJson(res, 400, { ok: false, error: '家庭码需为 6 位数字' })
        if (!order || !Array.isArray(order.items) || !order.items.length) {
          return sendJson(res, 400, { ok: false, error: '订单缺少菜品' })
        }
        const db = loadDB()
        const baseId = String(order.id || Date.now())
        let id = baseId
        let suffix = 2
        while (db.orders.some((o) => String(o.id) === id)) {
          id = `${baseId}-r${suffix++}`
        }
        const record = {
          ...order,
          id,
          familyCode: orderCode,
          syncedAt: new Date().toISOString()
        }
        record.orderDate = appendDaily(record)
        db.orders.push(record)
        if (db.orders.length > 20000) db.orders = db.orders.slice(-20000)
        saveDB(db)
        return sendJson(res, 201, { ok: true, order: record })
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message || '请求格式错误' })
      }
    }
    return sendJson(res, 405, { ok: false, error: '不支持的请求方法' })
  }

  // ---- 首页推荐菜品 ----
  if (pathname === '/api/featured') {
    if (req.method === 'GET') {
      return sendJson(res, 200, { ok: true, ids: loadFeatured() })
    }
    if (req.method === 'PUT') {
      try {
        const body = JSON.parse(await readBody(req))
        const raw = body.ids
        if (!Array.isArray(raw)) return sendJson(res, 400, { ok: false, error: '推荐列表格式错误' })
        if (raw.length > 20) return sendJson(res, 400, { ok: false, error: '首页推荐最多 20 道菜' })
        const ids = []
        for (const item of raw) {
          const v = typeof item === 'number' || typeof item === 'string' ? String(item).trim() : ''
          if (!v || v.length > 40) return sendJson(res, 400, { ok: false, error: '菜品 ID 无效' })
          if (!ids.includes(v)) ids.push(v)
        }
        saveFeatured(ids)
        return sendJson(res, 200, { ok: true, ids })
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message || '请求格式错误' })
      }
    }
    return sendJson(res, 405, { ok: false, error: '不支持的请求方法' })
  }

  // ---- 菜品接口 ----
  if (pathname === '/api/dishes') {
    if (req.method === 'GET') {
      return sendJson(res, 200, { ok: true, dishes: loadDishes() })
    }
    if (req.method === 'POST') {
      try {
        const body = JSON.parse(await readBody(req))
        const normalized = normalizeDish(body)
        if (normalized.error) return sendJson(res, 400, { ok: false, error: normalized.error })
        const dishes = loadDishes()
        const dish = {
          id: `c${Date.now()}${Math.floor(100 + Math.random() * 900)}`,
          ...normalized,
          createdAt: new Date().toISOString()
        }
        dishes.push(dish)
        saveDishes(dishes)
        return sendJson(res, 201, { ok: true, dish })
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message || '请求格式错误' })
      }
    }
    return sendJson(res, 405, { ok: false, error: '不支持的请求方法' })
  }

  const dishMatch = pathname.match(/^\/api\/dishes\/([^/]+)$/)
  if (dishMatch) {
    const id = decodeURIComponent(dishMatch[1])
    const dishes = loadDishes()
    const idx = dishes.findIndex((d) => String(d.id) === id)
    if (idx < 0) return sendJson(res, 404, { ok: false, error: '菜品不存在' })
    if (req.method === 'PUT') {
      try {
        const body = JSON.parse(await readBody(req))
        const normalized = normalizeDish(body, dishes[idx])
        if (normalized.error) return sendJson(res, 400, { ok: false, error: normalized.error })
        dishes[idx] = { ...dishes[idx], ...normalized, updatedAt: new Date().toISOString() }
        saveDishes(dishes)
        return sendJson(res, 200, { ok: true, dish: dishes[idx] })
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message || '请求格式错误' })
      }
    }
    if (req.method === 'DELETE') {
      dishes.splice(idx, 1)
      saveDishes(dishes)
      const featured = loadFeatured()
      if (featured && featured.some((x) => String(x) === id)) {
        saveFeatured(featured.filter((x) => String(x) !== id))
      }
      return sendJson(res, 200, { ok: true })
    }
    return sendJson(res, 405, { ok: false, error: '不支持的请求方法' })
  }

  // ---- 图片上传 ----
  if (pathname === '/api/upload' && req.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(req))
      const m = String(body.dataUrl || '').match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/)
      if (!m) return sendJson(res, 400, { ok: false, error: '图片格式不支持' })
      const ext = m[1] === 'jpeg' ? 'jpg' : m[1]
      const buf = Buffer.from(m[2], 'base64')
      if (!buf.length || buf.length > 1.5 * 1024 * 1024) {
        return sendJson(res, 400, { ok: false, error: '图片不能超过 1.5MB' })
      }
      fs.mkdirSync(UPLOAD_DIR, { recursive: true })
      const name = `${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}.${ext}`
      fs.writeFileSync(path.join(UPLOAD_DIR, name), buf)
      return sendJson(res, 201, { ok: true, url: `./uploads/${name}` })
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message || '上传失败' })
    }
  }

  // ---- 上传图片静态访问 ----
  if (pathname.startsWith('/uploads/')) {
    const name = pathname.slice('/uploads/'.length)
    if (!/^[\w.-]+$/.test(name)) {
      res.writeHead(403)
      return res.end('Forbidden')
    }
    const file = path.join(UPLOAD_DIR, name)
    if (!fs.existsSync(file)) {
      res.writeHead(404)
      return res.end('Not found')
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(name).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'public, max-age=86400' })
    return fs.createReadStream(file).pipe(res)
  }

  // ---- 静态文件服务 ----
  let rel = decodeURIComponent(pathname === '/' ? '/index.html' : pathname)
  let filePath = path.resolve(ROOT, `.${rel}`)
  if (!filePath.startsWith(ROOT + path.sep) && filePath !== path.join(ROOT, 'index.html')) {
    res.writeHead(403)
    return res.end('Forbidden')
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(ROOT, 'index.html')
  }
  const ext = path.extname(filePath).toLowerCase()
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600'
  })
  fs.createReadStream(filePath).pipe(res)
})

server.listen(PORT, HOST, () => {
  console.log(`family-kitchen listening on ${HOST}:${PORT}`)
})
