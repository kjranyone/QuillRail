#!/usr/bin/env node

/**
 * 管理者ユーザーシードスクリプト
 *
 * 使い方:
 *   pnpm db:seed                              # デフォルトのメール (admin@example.com) で作成
 *   pnpm db:seed -- --email you@example.com   # メールアドレス指定
 *   pnpm db:seed -- --name "Your Name"        # 名前指定
 *
 * GitHub OAuth でログインする際、ここで指定したメールアドレスと
 * GitHub アカウントのメールアドレスが一致すれば admin 権限でログインできます。
 */

import { execSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { parseArgs } from 'node:util'
import { resolve } from 'node:path'

const { values } = parseArgs({
  options: {
    email: { type: 'string', default: 'admin@example.com' },
    name: { type: 'string', default: 'Admin' },
  },
  strict: false,
})

const id = randomUUID()
const email = values.email
const name = values.name
const now = Math.floor(Date.now() / 1000)

const sql = `INSERT INTO users (id, name, email, role, created_at) VALUES ('${id}', '${name}', '${email}', 'admin', ${now}) ON CONFLICT (email) DO UPDATE SET role = 'admin';`

console.log(`\n🌱 管理者ユーザーをシード中...`)
console.log(`   名前:  ${name}`)
console.log(`   Email: ${email}`)
console.log(`   Role:  admin\n`)

try {
  execSync(`npx wrangler d1 execute DB --local --command "${sql}"`, {
    stdio: 'inherit',
    cwd: resolve(import.meta.dirname, '..'),
  })
  console.log(`\n✅ 管理者ユーザーを作成しました (id: ${id})`)
  console.log(`   GitHub OAuth でログインする際、GitHub アカウントのメールアドレスが`)
  console.log(`   「${email}」と一致するようにしてください。\n`)
} catch (e) {
  console.error('\n❌ シードに失敗しました。')
  console.error('   先にマイグレーションを適用してください: pnpm db:migrate\n')
  process.exit(1)
}
