import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
fs.mkdirSync(dist, { recursive: true })

// 构建前清理旧产物，保留 data/（每日点菜记录、菜品与上传图片）
for (const name of fs.readdirSync(dist)) {
  if (name === 'data') continue
  fs.rmSync(path.join(dist, name), { recursive: true, force: true })
}
console.log('dist cleaned, data preserved')
