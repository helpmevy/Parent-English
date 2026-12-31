(function () {
  const CSS = `
    #pe-auth{position:fixed;inset:0;z-index:9999;background:linear-gradient(160deg,#eef1ff 0%,#f7f8fd 55%,#ece9ff 100%);display:grid;place-items:center;padding:20px;font-family:"Be Vietnam Pro",system-ui,sans-serif;color:#1e2340}
    #pe-card{width:min(420px,100%);background:#fff;border-radius:24px;padding:28px 24px;box-shadow:0 18px 50px rgba(32,46,120,.14);border:1px solid #e4e8f7}
    #pe-card h1{margin:0 0 6px;font-size:1.35rem;color:#2838b8;display:flex;align-items:center;gap:10px}
    #pe-card p{margin:0 0 18px;font-size:.92rem;color:#5c6482;line-height:1.5}
    .pe-members{display:grid;gap:10px;margin-bottom:10px}
    .pe-m{display:flex;align-items:center;gap:14px;width:100%;padding:12px 14px;border-radius:16px;border:1.5px solid #e2e6f5;background:#fff;font-size:1.02rem;font-weight:700;cursor:pointer;color:#2a3052;text-align:left}
    .pe-m:hover,.pe-m:focus-visible{border-color:#4058ed;background:#eef1ff}
    .pe-m small{display:block;margin-top:2px;font-size:.8rem;font-weight:500;color:#5c6482}
    .pe-m::after{content:'›';margin-left:auto;font-size:1.5rem;line-height:1;color:#4058ed}
    #pe-auth .pe-avatar{background:#edf1ff;color:#4058ed;border-color:#e4e9f4}
    .pe-me{display:flex;align-items:center;gap:14px;margin-bottom:16px;font-size:1.15rem}
    .pe-me .pe-avatar{width:54px;height:54px;font-size:18px}
    #pe-card label{display:block;font-size:.86rem;font-weight:600;margin:10px 0 5px;color:#394060}
    #pe-card input{width:100%;box-sizing:border-box;padding:12px 14px;border-radius:12px;border:1.5px solid #d7dcef;font-size:1rem;outline:none}
    #pe-card input:focus{border-color:#4058ed}
    #pe-submit{width:100%;margin-top:16px;padding:13px;border:0;border-radius:14px;background:#4058ed;color:#fff;font-size:1rem;font-weight:700;cursor:pointer}
    #pe-submit:disabled{opacity:.6}
    #pe-err{color:#c62828;font-size:.88rem;min-height:1.2em;margin-top:8px}
  `;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const legacy = 'parentEnglish.v1'
  const owner = 'pe.owner'
  const confirmed = 'pe.device' // the account this phone was confirmed for
  const everyone = 'pe.family'  // the last copy of the family's progress
  let currentUser = JSON.parse(localStorage.getItem(owner) || 'null')
  const key = () => 'pe.progress.' + currentUser.id
  const read = () => JSON.parse(localStorage.getItem(key()) || 'null')
  const write = value => localStorage.setItem(key(), JSON.stringify(value))
  let saveTimer, saving = false, retry = 1000, ready = false
  window.peRead = () => currentUser ? read()?.state : JSON.parse(localStorage.getItem(legacy) || 'null')
  window.peCloudSave = state => {
    if (!currentUser) return localStorage.setItem(legacy, JSON.stringify(state))
    write({state, updated: read()?.updated || 0, dirty: true})
    schedule()
  }

  async function api(url, body) {
    const res = await fetch(url, body ? {
      method: 'POST',
      credentials: 'same-origin',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body)
    } : {credentials: 'same-origin'});
    const data = await res.json()
    if (res.status === 409 && data.conflict) return data
    if (res.status === 401) { ready = false; setTimeout(init, 1000) }
    if (!res.ok) throw new Error(data.error || 'Lỗi kết nối.');
    return data;
  }

  const initials = name => name.split(/\s+/).slice(0,2).map(word => Array.from(word)[0]).join('').toUpperCase()
  function avatar(node, user) {
    node.textContent = initials(user.name)
    if (user.avatar) {
      const img = new Image()
      img.alt = ''
      img.src = user.avatar
      node.replaceChildren(img)
    }
  }
  window.peFace = user => user.avatar ? `<img alt="" src="${escapeHTML(user.avatar)}">` : escapeHTML(initials(user.name))
  window.peWho = () => currentUser ? `<small class="who">${escapeHTML(currentUser.name)}</small>` : ''

  function updatePill() {
    if (!currentUser) return
    let pill = document.getElementById('pe-pill')
    if (!pill) {
      pill = document.createElement('button')
      pill.id = 'pe-pill'
      pill.className = 'pe-avatar'
      pill.onclick = openProfile
      document.querySelector('header .tools').append(pill)
    }
    pill.title = 'Tài khoản · ' + currentUser.name
    pill.setAttribute('aria-label', pill.title)
    avatar(pill, currentUser)
    const row = document.getElementById('pe-settings')
    if (row) {
      avatar(row.querySelector('.pe-avatar'), currentUser)
      row.querySelector('b').textContent = currentUser.name
    }
    const who = document.querySelector('.who')
    if (who) who.textContent = currentUser.name
  }
  window.peAccountRow = () => {
    if (!currentUser) return ''
    queueMicrotask(updatePill)
    return `<button class="pe-row" id="pe-settings" onclick="peOpenProfile()"><span class="pe-avatar"></span>
      <span><b></b><small>Tên, ảnh, mật khẩu, đăng xuất</small></span><span aria-hidden="true">›</span></button>
      <button class="pe-row" onclick="peAddLearner()"><span class="pe-avatar">＋</span>
      <span><b>Thêm người học</b><small>Tạo tài khoản riêng cho người mới</small></span><span aria-hidden="true">›</span></button>`
  }
  window.peOpenProfile = openProfile

  // Everyone's progress for the statistics page. The last copy also shows without a connection.
  let familyAt = 0
  window.peFamily = () => {
    if (!currentUser) return null
    refreshFamily()
    return JSON.parse(localStorage.getItem(everyone) || '[]').map(m => ({...m, me: m.id === currentUser.id}))
  }
  async function refreshFamily() {
    if (!ready || Date.now() - familyAt < 15000) return
    familyAt = Date.now()
    try {
      localStorage.setItem(everyone, JSON.stringify((await api('/api/family')).members))
      window.peShowFamily()
    } catch {}
  }

  async function thumbnail(file) {
    const img = new Image()
    img.src = URL.createObjectURL(file)
    try {
      await img.decode()
      const size = Math.min(img.naturalWidth, img.naturalHeight)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 192
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#edf1ff'
      ctx.fillRect(0,0,192,192)
      ctx.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,0,0,192,192)
      return canvas.toDataURL('image/jpeg', .84)
    } finally { URL.revokeObjectURL(img.src) }
  }

  function sheet(html) {
    const panel = document.createElement('dialog')
    panel.id = 'pe-profile'
    panel.setAttribute('aria-labelledby','pe-title')
    panel.innerHTML = html
    document.body.append(panel)
    panel.onclose = () => panel.remove()
    panel.showModal()
    return panel
  }

  // Asked once on every phone, so each one opens the right person's account from then on.
  function askOwner(state) {
    if (localStorage.getItem(confirmed) === currentUser.id || document.getElementById('pe-profile')) return
    const done = Object.values(state?.days || {}).filter(d => d.date).length
    const panel = sheet(`
      <div class="pe-ask"><span class="pe-avatar"></span><h2 id="pe-title">Máy này của ai?</h2>
      <p>App đang mở tài khoản <b></b>, ${done ? 'đã học xong ' + done + ' bài' : 'chưa học xong bài nào'}.</p></div>
      <button class="primary" id="pe-yes"></button>
      <button id="pe-switch">Không phải tôi</button>`)
    const find = selector => panel.querySelector(selector)
    avatar(find('.pe-avatar'), currentUser)
    find('b').textContent = currentUser.name
    find('#pe-yes').textContent = 'Đúng, tôi là ' + currentUser.name
    find('#pe-yes').onclick = () => { localStorage.setItem(confirmed, currentUser.id); panel.close() }
    find('#pe-switch').onclick = () => { panel.close(); switchLearner() }
  }

  async function switchLearner() {
    try { showAuth((await api('/api/state')).members, true) }
    catch { alert('Cần có mạng để chọn lại tài khoản.') }
  }

  // A new learner gets an account of their own. This phone stays with its owner.
  window.peAddLearner = () => {
    const panel = sheet(`
      <div class="row"><h2 id="pe-title">Thêm người học</h2><button id="pe-close" aria-label="Đóng">×</button></div>
      <form id="pe-create">
        <p>Người mới có tài khoản và tiến độ riêng, học từ ngày 1. Máy này vẫn là của <b></b>.</p>
        <label>Tên người học<input name="who" placeholder="Ví dụ: Ông, Bà, Cô Lan" maxlength="32" required autocomplete="off"></label>
        <label>Mật khẩu của người đó<input name="pass" type="password" placeholder="Ít nhất 4 ký tự" minlength="4" maxlength="128" required autocomplete="new-password"></label>
        <button class="primary">Tạo tài khoản</button>
        <div role="status"></div>
      </form>`)
    const find = selector => panel.querySelector(selector), form = find('form')
    find('#pe-close').onclick = () => panel.close()
    find('b').textContent = currentUser.name
    form.elements.who.focus()
    form.onsubmit = async e => {
      e.preventDefault()
      const btn = find('.primary'), status = find('[role=status]'), who = form.elements.who.value.trim()
      btn.disabled = true
      status.textContent = ''
      try {
        await api('/api/do', {op: 'register', stay: true, name: who, pass: form.elements.pass.value})
        familyAt = 0
        form.outerHTML = `<p>Đã tạo tài khoản <b></b>. Làm tiếp trên máy của người đó:</p>` + peShare(`<ol>
          <li>Quét mã này bằng camera.</li><li>Thêm app vào màn hình chính, mở từ biểu tượng.</li>
          <li>Chọn tên <b></b>, nhập mật khẩu vừa đặt.</li></ol>`)
        panel.querySelectorAll('b').forEach(b => b.textContent = who)
      } catch (e) {
        status.textContent = e instanceof TypeError ? 'Hãy kiểm tra kết nối mạng.' : e.message
        status.classList.add('error')
        btn.disabled = false
      }
    }
  }

  function openProfile() {
    const panel = sheet(`
      <div class="row"><h2 id="pe-title">Tài khoản</h2><button id="pe-close" aria-label="Đóng" autofocus>×</button></div>
      <div class="pe-now"><span class="pe-avatar"></span><div><strong></strong><small>Tài khoản của máy này</small></div></div>
      <details><summary>Sửa tên và ảnh</summary>
      <form id="pe-edit">
        <div class="pe-photo"><span class="pe-avatar"></span>
          <div><button type="button" id="pe-pick">Chọn ảnh</button>
          <button type="button" id="pe-remove">Gỡ ảnh</button></div>
          <input type="file" accept="image/*" hidden>
        </div>
        <label>Tên hiển thị<input name="nickname" maxlength="32" required autocomplete="nickname"></label>
        <button class="primary">Lưu tên và ảnh</button>
        <div role="status"></div>
      </form>
      </details>
      <details><summary>Đổi mật khẩu</summary>
        <form id="pe-password">
          <label>Mật khẩu hiện tại<input name="current" type="password" autocomplete="current-password" required maxlength="128"></label>
          <label>Mật khẩu mới<input name="next" type="password" placeholder="Ít nhất 4 ký tự" autocomplete="new-password" required minlength="4" maxlength="128"></label>
          <small>Các máy khác sẽ cần đăng nhập lại.</small>
          <button class="primary">Lưu mật khẩu</button>
          <div role="status"></div>
        </form>
      </details>
      <button id="pe-more">＋ Thêm người học</button>
      <button id="pe-out">Đăng xuất khỏi máy này</button>`)
    const find = selector => panel.querySelector(selector)
    const edit = find('#pe-edit'), password = find('#pe-password')
    const picker = find('[type=file]'), name = edit.elements.nickname
    const showNow = () => {
      avatar(find('.pe-now .pe-avatar'), currentUser)
      find('.pe-now strong').textContent = currentUser.name
    }
    showNow()
    name.value = currentUser.name
    let photo
    const preview = value => {
      avatar(find('#pe-edit .pe-avatar'), {name: currentUser.name, avatar: value})
      find('#pe-remove').hidden = !value
    }
    preview(currentUser.avatar)
    const message = (form, text, error = false) => {
      const status = form.querySelector('[role=status]')
      status.textContent = text
      status.classList.toggle('error',error)
    }
    find('#pe-close').onclick = () => panel.close()
    find('#pe-pick').onclick = () => picker.click()
    find('#pe-remove').onclick = () => { preview(photo = ''); message(edit,'') }
    picker.onchange = async () => {
      const file = picker.files[0]
      if (!file) return
      const btn = edit.querySelector('.primary')
      btn.disabled = true
      message(edit,'')
      try { preview(photo = await thumbnail(file)) }
      catch { message(edit,'Không đọc được ảnh. Hãy chọn ảnh JPG hoặc PNG.',true) }
      finally { picker.value = ''; btn.disabled = false }
    }
    async function submit(form, fields) {
      const btn = form.querySelector('.primary')
      btn.disabled = true
      message(form,'')
      try {
        const res = await api('/api/do',{...fields, mid: currentUser.id})
        currentUser = res.user
        localStorage.setItem(owner, JSON.stringify(currentUser))
        updatePill()
        if (form === edit) {
          name.value = currentUser.name
          photo = undefined
          preview(currentUser.avatar)
          showNow()
          familyAt = 0
          message(edit,'Đã lưu.')
        } else {
          password.reset()
          message(password,'Đã đổi mật khẩu.')
        }
      } catch(e) { message(form,e instanceof TypeError ? 'Hãy kiểm tra kết nối mạng.' : e.message,true) }
      finally { btn.disabled = false }
    }
    edit.onsubmit = e => { e.preventDefault(); submit(edit,{op:'profile', name:name.value.trim(), avatar:photo}) }
    password.onsubmit = e => { e.preventDefault(); submit(password,{op:'password', ...Object.fromEntries(new FormData(password))}) }
    find('#pe-more').onclick = () => { panel.close(); peAddLearner() }
    find('#pe-out').onclick = async () => {
      if (!confirm('Đăng xuất khỏi ' + currentUser.name + '?')) return
      await flushSave()
      try { await api('/api/do', {op:'logout'}) }
      catch { return alert('Cần có mạng để đăng xuất.') }
      for (const item of [owner, confirmed, everyone]) localStorage.removeItem(item)
      location.reload()
    }
  }

  // Preserve completed sessions and attendance when another device saved first.
  function merge(remote, local) {
    if (!remote) return local
    const days = {...remote.days, ...local.days}
    for (const [n, a] of Object.entries(remote.days)) {
      const b = local.days[n]
      if (!b) continue
      const parts = {...b.parts, ...a.parts}
      const item = days[n] = {...a, ...b, parts, steps: {...a.steps, ...b.steps}}
      if (a.score || b.score) item.score = {...b.score, ...a.score}
      if ((a.text || '').length > (b.text || '').length) item.text = a.text
      if (parts[2]) delete item.queue
      for (const i in parts) delete item.steps[i]
      // A day has five parts. Days finished with four, before the one-year plan, already carry a date.
      const date = a.date || b.date || (Object.keys(parts).length >= 5 ? Math.max(...Object.values(parts)) : 0)
      if (date) item.date = date
    }
    const activity = {...remote.activity}
    for (const [d, level] of Object.entries(local.activity || {})) activity[d] = Math.max(activity[d] || 0, level)
    const unlocked = Math.max(remote.unlocked || 0, local.unlocked || 0)
    // Dates studied again: completed ones stay completed, half-done ones keep the parts from both phones.
    const made = [...new Set([...remote.made || [], ...local.made || []])], redo = {}
    for (const side of [remote.redo, local.redo]) for (const [d, lessons] of Object.entries(side || {})) {
      if (made.includes(Number(d))) continue
      for (const [n, parts] of Object.entries(lessons)) (redo[d] ??= {})[n] = [...new Set([...redo[d]?.[n] || [], ...parts])]
    }
    return {...remote, ...local, days, activity, made, redo, ...unlocked && {unlocked}}
  }

  function connect(data) {
    const newcomer = currentUser?.id !== data.user.id // the app then opens at this person's own lesson
    currentUser = data.user
    const saved = read()
    // Lessons from before signing in belong to the phone's first account, never to someone added later.
    const first = !Object.keys(localStorage).some(k => k.startsWith('pe.progress.'))
    const old = first ? JSON.parse(localStorage.getItem(legacy) || 'null') : null
    const local = saved?.dirty ? saved.state : (!saved && !data.state ? old : null)
    const state = local && saved?.updated !== data.updated ? merge(data.state, local) : local || data.state || saved?.state
    write({state, updated: data.updated, dirty: !!local})
    localStorage.setItem(owner, JSON.stringify(currentUser))
    if (old && local === old) localStorage.removeItem(legacy)
    ready = true
    window.peApplyState(state, newcomer)
    updatePill()
    flushSave()
    askOwner(state)
  }

  // One phone, one learner: pick a name, type its password once, and the phone stays with that account.
  function showAuth(members, back = false) {
    let overlay = document.getElementById('pe-auth')
    if (!overlay) {
      overlay = document.createElement('div')
      overlay.id = 'pe-auth'
      document.body.append(overlay)
    }
    const find = selector => overlay.querySelector(selector)
    const title = text => `<h1><img src="mascot-192.png" width="36" height="36" style="border-radius:10px" alt=""> ${text}</h1>`

    function pick() {
      overlay.innerHTML = `<div id="pe-card">${title('Ai đang học trên máy này?')}
        <p>Chọn tên và nhập mật khẩu một lần. Từ đó máy này luôn mở tài khoản của người đó.</p>
        <div class="pe-members"></div>
        <button type="button" id="pe-new">＋ Tôi là người mới</button>
        ${back ? '<button type="button" id="pe-cancel">Quay lại</button>' : ''}${peInstall()}</div>`
      find('.pe-members').append(...members.map(m => {
        const here = m.id === currentUser?.id
        const button = document.createElement('button'), face = document.createElement('span'), name = document.createElement('span')
        button.type = 'button'
        button.className = 'pe-m'
        face.className = 'pe-avatar'
        avatar(face, here ? currentUser : m)
        name.textContent = m.name
        if (here) name.insertAdjacentHTML('beforeend','<small>Đang dùng trên máy này</small>')
        button.append(face, name)
        button.onclick = () => {
          if (!here || !back) return enter(m)
          localStorage.setItem(confirmed, m.id)
          overlay.remove()
        }
        return button
      }))
      find('#pe-new').onclick = () => enter()
      if (back) find('#pe-cancel').onclick = () => overlay.remove()
    }

    // With a member: ask for the password. Without one: a new learner.
    function enter(member) {
      overlay.innerHTML = `<form id="pe-card">
        ${member ? '<div class="pe-me"><span class="pe-avatar"></span><strong></strong></div><input autocomplete="username" readonly hidden>'
          : title('Người học mới') + '<p>Bạn có tài khoản và tiến độ riêng, học từ ngày 1.</p><label for="pe-name">Tên của bạn</label><input id="pe-name" placeholder="Ví dụ: Bố, Mẹ, Cô Lan..." maxlength="32" required autocomplete="username">'}
        <label for="pe-pass">Mật khẩu${member ? '' : ' (ít nhất 4 ký tự)'}</label>
        <input id="pe-pass" type="password" placeholder="Nhập mật khẩu" minlength="4" maxlength="128" required autocomplete="${member ? 'current-password' : 'new-password'}">
        <div id="pe-err" role="alert"></div>
        <button id="pe-submit">${member ? 'Vào học' : 'Tạo tài khoản và vào học'}</button>
        ${members.length || back ? `<button type="button" id="pe-cancel">${member ? 'Chọn người khác' : 'Quay lại'}</button>` : ''}
      </form>`
      const form = find('form'), btn = find('#pe-submit'), err = find('#pe-err')
      if (member) {
        avatar(find('.pe-avatar'), member)
        find('strong').textContent = find('[autocomplete=username]').value = member.name
      }
      if (find('#pe-cancel')) find('#pe-cancel').onclick = pick
      find(member ? '#pe-pass' : '#pe-name').focus()
      form.onsubmit = async e => {
        e.preventDefault()
        err.textContent = ''
        btn.disabled = true
        try {
          // Before changing learners, the current one's progress must be on the server.
          if (back) {
            await flushSave()
            if (read()?.dirty) throw new Error('Tiến độ của ' + currentUser.name + ' chưa lưu xong. Kiểm tra mạng rồi thử lại.')
          }
          const pass = find('#pe-pass').value
          const res = await api('/api/do', member ? {op: 'login', id: member.id, pass}
            : {op: 'register', name: find('#pe-name').value.trim(), pass})
          localStorage.setItem(confirmed, res.user.id)
          if (currentUser && currentUser.id !== res.user.id) {
            localStorage.setItem(owner, JSON.stringify(res.user))
            return location.reload()
          }
          connect(res)
          overlay.remove()
        } catch (e) {
          err.textContent = e instanceof TypeError ? 'Hãy kiểm tra kết nối mạng.' : e.message
          btn.disabled = false
        }
      }
    }
    members.length ? pick() : enter()
  }

  function schedule(delay = 800) {
    clearTimeout(saveTimer)
    saveTimer = setTimeout(flushSave, delay)
  }

  async function flushSave() {
    if (saving || !ready || !currentUser) return
    const before = read()
    if (!before?.dirty) return
    saving = true
    const id = currentUser.id
    try {
      const res = await api('/api/do', {op: 'save', mid: id, state: before.state, updated: before.updated})
      if (currentUser?.id !== id) return
      const latest = read()
      if (latest.updated !== before.updated) return
      if (res.conflict) {
        latest.state = merge(res.state, latest.state)
      } else {
        latest.dirty = JSON.stringify(latest.state) !== JSON.stringify(before.state)
      }
      latest.updated = res.updated
      write(latest)
      if (res.conflict) window.peApplyState(latest.state)
      retry = 1000
      if (latest.dirty) schedule(100)
    } catch {
      if (ready) schedule(retry)
      else setTimeout(init, retry)
      retry = Math.min(30000, retry * 2)
    } finally {
      saving = false
    }
  }

  let checking = false
  async function init() {
    if (ready) return flushSave()
    if (checking || document.getElementById('pe-auth') || !window.peApplyState) return
    checking = true
    try {
      const data = await api('/api/state')
      if (data.user) connect(data)
      else if (data.members) showAuth(data.members)
    } catch {
      if (location.hostname.endsWith('.workers.dev')) setTimeout(init, 15000)
    } finally { checking = false }
  }
  window.addEventListener('online', init)
  window.addEventListener('pagehide', flushSave)
  document.addEventListener('visibilitychange', () => document.hidden ? flushSave() : init())
  window.addEventListener('storage', e => {
    if (e.key === owner) location.reload()
    else if (currentUser && e.key === key() && e.newValue) window.peApplyState(read().state)
  })
  updatePill()
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
})()
