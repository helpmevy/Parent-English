import {DurableObject} from 'cloudflare:workers'

const MAX_MEMBERS = 10
const COOKIE_LIFE = 31536000 // 1 year
const send = (body, status = 200, headers = {}) =>
  Response.json(body, {status, headers: {'cache-control': 'no-store', ...headers}})
const check = (ok, msg = 'Thao tác không hợp lệ.', status = 400) => {
  if (!ok) throw Object.assign(new Error(msg), {status})
}
const uid = () => crypto.randomUUID()
const bytes = s => new TextEncoder().encode(s)
const hex = buf => Array.from(new Uint8Array(buf), n => n.toString(16).padStart(2, '0')).join('')
const hash = async s => hex(await crypto.subtle.digest('SHA-256', bytes(s)))
const cookie = (value, life = COOKIE_LIFE) => ({
  'Set-Cookie': `pe=${value}; HttpOnly; Path=/; Max-Age=${life}; SameSite=Strict; Secure`
})

async function hashPass(s, salt = uid()) {
  check(typeof s === 'string' && s.trim().length >= 4 && s.length <= 128, 'Mật khẩu cần ít nhất 4 ký tự.')
  const k = await crypto.subtle.importKey('raw', bytes(s), 'PBKDF2', false, ['deriveBits'])
  const value = hex(await crypto.subtle.deriveBits(
    {name: 'PBKDF2', salt: bytes(salt), iterations: 100000, hash: 'SHA-256'},
    k, 256
  ))
  return {salt, value}
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url)
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req)
    if (req.method === 'POST' && req.headers.get('Origin') !== url.origin) {
      return send({error: 'Sai nguồn truy cập.'}, 403)
    }
    return env.ENGLISH_HOME.getByName('family').fetch(req)
  }
}

export class EnglishHome extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS members (id TEXT PRIMARY KEY, name TEXT UNIQUE COLLATE NOCASE, salt TEXT, pass TEXT, created INTEGER);
      CREATE TABLE IF NOT EXISTS sessions (sid TEXT PRIMARY KEY, mid TEXT, expires INTEGER);
      CREATE TABLE IF NOT EXISTS progress (mid TEXT PRIMARY KEY, json TEXT, updated INTEGER);
      CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT);
    `)
  }
  run(q, ...args) { return this.sql.exec(q, ...args).toArray() }
  members() { return this.run('SELECT id, name FROM members ORDER BY created ASC') }
  profile(id) {
    const {name} = this.run('SELECT name FROM members WHERE id=?', id)[0]
    const avatar = this.run('SELECT v FROM kv WHERE k=?', 'avatar:' + id)[0]?.v || ''
    return {id, name, avatar}
  }
  async verify(m, pass) {
    const bucket = 'try:' + m.id
    const row = this.run('SELECT v FROM kv WHERE k = ?', bucket)[0]
    let att = row ? JSON.parse(row.v) : {at: 0, n: 0}
    if (Date.now() - att.at > 300000) att = {at: Date.now(), n: 0}
    check(att.n < 15, 'Thử lại sau 5 phút.', 429)
    this.run('INSERT OR REPLACE INTO kv VALUES (?,?)', bucket, JSON.stringify({...att, n: att.n + 1}))
    const candidate = await hashPass(pass, m.salt)
    check(candidate.value === m.pass, 'Mật khẩu chưa đúng.', 400)
    this.run('DELETE FROM kv WHERE k = ?', bucket)
  }
  firstLogin() {
    for (const name of ['Bố Chivas', 'Mẹ Chivas']) {
      const member = this.run('SELECT id FROM members WHERE name = ?', name)[0]
      if (member && !this.run('SELECT 1 FROM kv WHERE k = ?', 'claimed:' + member.id).length) return member.id
    }
    return null
  }
  session(sid) {
    return this.run(
      'SELECT s.sid, s.mid, m.name FROM sessions s JOIN members m ON m.id = s.mid WHERE s.sid = ? AND s.expires > ?',
      sid, Date.now()
    )[0]
  }
  progress(mid) {
    const row = this.run('SELECT json, updated FROM progress WHERE mid = ?', mid)[0]
    return row ? {state: JSON.parse(row.json), updated: row.updated} : {state: null, updated: 0}
  }
  async fetch(req) {
    try { return await this.handle(req) }
    catch (e) {
      if (!e.status) console.error('PE error', e.name, e.message)
      return send({error: e.status ? e.message : 'Không lưu được. Vui lòng thử lại.'}, e.status || 500)
    }
  }
  async handle(req) {
    const url = new URL(req.url)
    const token = req.headers.get('Cookie')?.match(/(?:^|; *)pe=([^;]+)/)?.[1] || ''
    const sid = token ? await hash(token) : ''
    const sess = sid ? this.session(sid) : null

    if (req.method === 'GET' && url.pathname === '/api/state') {
      if (!sess) return send({user: null, members: this.members(), firstLogin: this.firstLogin()})
      const {state, updated} = this.progress(sess.mid)
      return send({user: this.profile(sess.mid), state, updated, members: this.members()})
    }

    check(req.method === 'POST' && url.pathname === '/api/do')
    const raw = await req.text()
    check(raw.length <= 262144, 'Dữ liệu quá lớn.')
    const p = JSON.parse(raw)
    const {op} = p

    if (op === 'register') {
      const name = String(p.name || '').trim()
      check(name.length >= 1 && name.length <= 32, 'Nhập tên từ 1 đến 32 ký tự.')
      const total = this.run('SELECT count(*) AS n FROM members')[0].n
      check(total < MAX_MEMBERS, 'Đã đạt tối đa 10 tài khoản trong gia đình.')
      const exists = this.run('SELECT id FROM members WHERE name = ?', name)[0]
      check(!exists, 'Tên này đã có người dùng. Hãy chọn đăng nhập hoặc đổi tên khác.')
      const hp = await hashPass(p.pass)
      const mid = uid()
      this.run('INSERT INTO members VALUES (?,?,?,?,?)', mid, name, hp.salt, hp.value, Date.now())
      if (total >= 2) this.run('INSERT OR REPLACE INTO kv VALUES (?,?)', 'claimed:' + mid, '1')
      const nextTok = uid() + uid()
      const nextSid = await hash(nextTok)
      if (sid) this.run('DELETE FROM sessions WHERE sid = ?', sid)
      this.run('INSERT INTO sessions VALUES (?,?,?)', nextSid, mid, Date.now() + COOKIE_LIFE * 1000)
      return send({user: {id: mid, name}, state: null, updated: 0, members: this.members()}, 200, cookie(nextTok))
    }

    if (op === 'login') {
      const m = this.run('SELECT * FROM members WHERE id = ?', String(p.id || ''))[0]
      check(m, 'Không tìm thấy tài khoản.', 404)
      const first = this.firstLogin()
      if ((p.firstLogin && first !== p.firstLogin) || (first && m.id === first && !p.firstLogin)) return send({error: 'Tải lại để chọn đúng tài khoản.'}, 409)
      await this.verify(m, p.pass)
      check(this.run('SELECT 1 FROM members WHERE id=? AND pass=?', m.id, m.pass).length, 'Vui lòng đăng nhập lại.')
      const nextTok = uid() + uid()
      const nextSid = await hash(nextTok)
      if (sid) this.run('DELETE FROM sessions WHERE sid = ?', sid)
      this.run('INSERT INTO sessions VALUES (?,?,?)', nextSid, m.id, Date.now() + COOKIE_LIFE * 1000)
      if (p.firstLogin) {
        check(this.firstLogin() === m.id, 'Tải lại để chọn đúng tài khoản.', 409)
        this.run('INSERT OR REPLACE INTO kv VALUES (?,?)', 'claimed:' + m.id, '1')
      }
      const {state, updated} = this.progress(m.id)
      return send({user: this.profile(m.id), state, updated, members: this.members()}, 200, cookie(nextTok))
    }

    if (op === 'logout') {
      if (sid) this.run('DELETE FROM sessions WHERE sid = ?', sid)
      return send({user: null, members: this.members(), firstLogin: this.firstLogin()}, 200, cookie('', 0))
    }

    check(sess, 'Vui lòng đăng nhập lại.', 401)

    if (op === 'profile' || op === 'password') {
      check(p.mid === sess.mid, 'Vui lòng đăng nhập lại.', 401)
      const id = sess.mid
      if (op === 'password') {
        const m = this.run('SELECT * FROM members WHERE id=?', id)[0]
        await this.verify(m, p.current)
        const hp = await hashPass(p.next)
        check(this.session(sid) && this.run('SELECT 1 FROM members WHERE id=? AND pass=?', id, m.pass).length,
          'Vui lòng đăng nhập lại.', 401)
        this.run('UPDATE members SET salt=?, pass=? WHERE id=?', hp.salt, hp.value, id)
        this.run('DELETE FROM sessions WHERE mid=? AND sid<>?', id, sid)
      } else {
        const name = String(p.name || '').trim()
        check(name.length && name.length <= 32, 'Nhập tên từ 1 đến 32 ký tự.')
        check(!this.run('SELECT 1 FROM members WHERE name=? AND id<>?', name, id).length, 'Tên này đã có người dùng.')
        if (p.avatar !== undefined) {
          check(typeof p.avatar === 'string' && p.avatar.length <= 100000 &&
            (!p.avatar || /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(p.avatar)), 'Ảnh không hợp lệ.')
          this.run('INSERT OR REPLACE INTO kv VALUES (?,?)', 'avatar:' + id, p.avatar)
        }
        this.run('UPDATE members SET name=? WHERE id=?', name, id)
      }
      return send({user: this.profile(id)})
    }

    if (op === 'save') {
      check(p.state && typeof p.state === 'object' && !Array.isArray(p.state), 'Dữ liệu học không hợp lệ.')
      check(p.mid === sess.mid, 'Vui lòng đăng nhập lại.', 401)
      const prev = this.progress(sess.mid)
      if (prev.updated !== p.updated) return send({conflict: true, ...prev}, 409)
      const updated = Math.max(Date.now(), prev.updated + 1)
      this.run('INSERT OR REPLACE INTO progress VALUES (?,?,?)', sess.mid, JSON.stringify(p.state), updated)
      return send({ok: true, updated})
    }

    check(false)
  }
}
