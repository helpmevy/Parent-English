(function () {
  const CSS = `
    #pe-auth{position:fixed;inset:0;z-index:9999;background:linear-gradient(160deg,#eef1ff 0%,#f7f8fd 55%,#ece9ff 100%);display:grid;place-items:center;padding:20px;font-family:"Be Vietnam Pro",system-ui,sans-serif;color:#1e2340}
    #pe-card{width:min(420px,100%);background:#fff;border-radius:24px;padding:28px 24px;box-shadow:0 18px 50px rgba(32,46,120,.14);border:1px solid #e4e8f7}
    #pe-card h1{margin:0 0 6px;font-size:1.35rem;color:#2838b8;display:flex;align-items:center;gap:10px}
    #pe-card p{margin:0 0 18px;font-size:.92rem;color:#5c6482;line-height:1.5}
    .pe-tabs{display:flex;gap:8px;margin-bottom:16px}
    .pe-tabs button{flex:1;padding:10px;border-radius:12px;border:1.5px solid #e2e6f5;background:#f8f9fe;color:#4f5775;font-weight:600;cursor:pointer}
    .pe-tabs button.on{border-color:#4058ed;background:#eef1ff;color:#2b3fd6}
    .pe-members{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;margin-bottom:14px}
    .pe-m{padding:11px 10px;border-radius:14px;border:1.5px solid #e2e6f5;background:#fff;font-weight:600;cursor:pointer;color:#2a3052;text-align:center}
    .pe-m.on{border-color:#4058ed;background:#eef1ff;color:#2b3fd6}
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
    if (res.status === 409) {
      location.reload()
      throw new Error(data.error)
    }
    if (res.status === 401) { ready = false; setTimeout(init, 1000) }
    if (!res.ok) throw new Error(data.error || 'Lỗi kết nối.');
    return data;
  }

  function avatar(node, user) {
    node.textContent = user.name.split(/\s+/).slice(0,2).map(word => Array.from(word)[0]).join('').toUpperCase()
    if (user.avatar) {
      const img = new Image()
      img.alt = ''
      img.src = user.avatar
      node.replaceChildren(img)
    }
  }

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
      row.querySelector('small').textContent = currentUser.name
    }
  }
  window.peAccountRow = () => {
    if (!currentUser) return ''
    queueMicrotask(updatePill)
    return `<button id="pe-settings" onclick="peOpenProfile()"><span class="pe-avatar"></span>
      <span>Tài khoản<small></small></span><span aria-hidden="true">›</span></button>`
  }
  window.peOpenProfile = openProfile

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

  function openProfile() {
    const panel = document.createElement('dialog')
    panel.id = 'pe-profile'
    panel.setAttribute('aria-labelledby','pe-title')
    panel.innerHTML = `
      <div class="row"><h2 id="pe-title">Tài khoản</h2><button id="pe-close" aria-label="Đóng" autofocus>×</button></div>
      <form id="pe-edit">
        <div class="pe-photo"><span class="pe-avatar"></span>
          <div><button type="button" id="pe-pick">Chọn ảnh</button>
          <button type="button" id="pe-remove">Gỡ ảnh</button></div>
          <input type="file" accept="image/*" hidden>
        </div>
        <label>Tên hiển thị<input name="nickname" maxlength="32" required autocomplete="nickname"></label>
        <button class="primary">Lưu hồ sơ</button>
        <div role="status"></div>
      </form>
      <details><summary>Đổi mật khẩu</summary>
        <form id="pe-password">
          <label>Mật khẩu hiện tại<input name="current" type="password" autocomplete="current-password" required maxlength="128"></label>
          <label>Mật khẩu mới<input name="next" type="password" placeholder="Ít nhất 4 ký tự" autocomplete="new-password" required minlength="4" maxlength="128"></label>
          <small>Các máy khác sẽ cần đăng nhập lại.</small>
          <button class="primary">Lưu mật khẩu</button>
          <div role="status"></div>
        </form>
      </details>
      <button id="pe-add">＋ Tạo tài khoản mới</button>
      <button id="pe-out">Đăng xuất</button>`
    document.body.append(panel)
    const find = selector => panel.querySelector(selector)
    const edit = find('#pe-edit'), password = find('#pe-password')
    const picker = find('[type=file]'), name = edit.elements.nickname
    name.value = currentUser.name
    let photo
    const preview = value => {
      avatar(find('.pe-avatar'), {name: currentUser.name, avatar: value})
      find('#pe-remove').hidden = !value
    }
    preview(currentUser.avatar)
    const message = (form, text, error = false) => {
      const status = form.querySelector('[role=status]')
      status.textContent = text
      status.classList.toggle('error',error)
    }
    find('#pe-close').onclick = () => panel.close()
    panel.onclose = () => panel.remove()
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
          message(edit,'Đã lưu hồ sơ.')
        } else {
          password.reset()
          message(password,'Đã đổi mật khẩu.')
        }
      } catch(e) { message(form,e instanceof TypeError ? 'Hãy kiểm tra kết nối mạng.' : e.message,true) }
      finally { btn.disabled = false }
    }
    edit.onsubmit = e => { e.preventDefault(); submit(edit,{op:'profile', name:name.value.trim(), avatar:photo}) }
    password.onsubmit = e => { e.preventDefault(); submit(password,{op:'password', ...Object.fromEntries(new FormData(password))}) }
    find('#pe-add').onclick = () => {
      panel.close()
      showAuth([],null,true)
    }
    find('#pe-out').onclick = async () => {
      if (!confirm('Đăng xuất khỏi ' + currentUser.name + '?')) return
      await flushSave()
      try { await api('/api/do', {op:'logout'}) }
      catch { return alert('Cần kết nối mạng để đổi người học.') }
      localStorage.removeItem(owner)
      location.reload()
    }
    panel.showModal()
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
    return {...remote, ...local, days, activity, ...unlocked && {unlocked}}
  }

  function connect(data) {
    currentUser = data.user
    const saved = read()
    const old = JSON.parse(localStorage.getItem(legacy) || 'null')
    const local = saved?.dirty ? saved.state : (!saved && !data.state ? old : null)
    const state = local && saved?.updated !== data.updated ? merge(data.state, local) : local || data.state || saved?.state
    write({state, updated: data.updated, dirty: !!local})
    localStorage.setItem(owner, JSON.stringify(currentUser))
    if (old && local === old) localStorage.removeItem(legacy)
    ready = true
    window.peApplyState(state)
    updatePill()
    flushSave()
  }

  function showAuth(members, firstLogin, adding = false) {
    // A returning browser can sign back into its own account during family setup.
    const known = members.find(m => localStorage.getItem('pe.progress.' + m.id))
    const preferred = firstLogin && known ? known.id : firstLogin
    // Keep the family setup choice separate from independently registered learners.
    const others = firstLogin ? members.slice(2).filter(m => m.id !== preferred) : []
    if (preferred) members = members.filter(m => m.id === preferred)
    if (preferred !== firstLogin) firstLogin = null
    let overlay = document.getElementById('pe-auth');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'pe-auth';
      document.body.appendChild(overlay);
    }
    let mode = members.length ? 'login' : 'register';
    let selectedId = preferred || '';

    function draw() {
      overlay.innerHTML = `
        <form id="pe-card">
          <h1><img src="mascot-192.png" width="36" height="36" style="border-radius:10px" alt=""> Parent English</h1>
          <p>${mode==='register'?'Tạo hồ sơ riêng cho người học mới. Mỗi người có tiến độ độc lập.':'Chọn tên của bạn để tiếp tục học trên máy này.'}</p>
          <div class="pe-tabs">
            ${members.length ? `<button type="button" data-m="login" class="${mode==='login'?'on':''}">Đăng nhập</button>` : ''}
            <button type="button" data-m="register" class="${mode==='register'?'on':''}">Tạo tài khoản</button>
          </div>
          ${mode === 'login' ? `
            <div class="pe-members">
              ${members.map(m => `<button type="button" class="pe-m ${m.id===selectedId?'on':''}" data-id="${m.id}"></button>`).join('')}
            </div>
            ${others.length ? '<button id="pe-others" type="button">Người học khác</button>' : ''}
          ` : `
            <label for="pe-name">Tên của bạn</label>
            <input id="pe-name" placeholder="Ví dụ: Bố, Mẹ, Cô Lan..." maxlength="32" required autocomplete="name">
          `}
          <label for="pe-pass">Mật khẩu${mode==='register'?' (tối thiểu 4 ký tự)':''}</label>
          <input id="pe-pass" type="password" placeholder="Nhập mật khẩu" minlength="4" maxlength="128" required autocomplete="${mode==='login'?'current-password':'new-password'}">
          <div id="pe-err"></div>
          <button id="pe-submit" type="submit">${mode==='login'?'Vào học':'Tạo tài khoản & Vào học'}</button>
          ${adding ? '<button type="button" id="pe-cancel">Quay lại</button>' : ''}
        </form>
      `;
      if (adding) overlay.querySelector('#pe-cancel').onclick = () => { overlay.remove(); openProfile() }
      overlay.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
      overlay.querySelectorAll('[data-id]').forEach((b,i) => {
        b.textContent = members[i].name
        b.onclick = () => { selectedId = b.dataset.id; draw() }
      })
      const more = overlay.querySelector('#pe-others')
      if (more) more.onclick = () => {
        members = [...members, ...others.splice(0)]
        selectedId = ''
        draw()
      }
      const form = overlay.querySelector('form');
      form.onsubmit = async (ev) => {
        ev.preventDefault();
        const err = overlay.querySelector('#pe-err');
        const btn = overlay.querySelector('#pe-submit');
        err.textContent = '';
        btn.disabled = true;
        try {
          if (mode === 'login' && !selectedId) throw new Error('Chọn tên của bạn trước khi đăng nhập.')
          const pass = overlay.querySelector('#pe-pass').value;
          const payload = mode === 'login'
            ? {op: 'login', id: selectedId, firstLogin: selectedId === firstLogin ? firstLogin : null, pass}
            : {op: 'register', name: overlay.querySelector('#pe-name').value.trim(), pass};
          if (adding) {
            await flushSave()
            if (read()?.dirty) throw new Error('Hãy thử lại khi tiến độ đã lưu xong.')
          }
          const res = await api('/api/do', payload);
          if (adding) {
            localStorage.setItem(owner, JSON.stringify(res.user))
            location.reload()
            return
          }
          connect(res)
          overlay.remove()
        } catch (e) {
          err.textContent = e.message;
          btn.disabled = false;
        }
      };
    }
    draw();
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
      else if (data.members) showAuth(data.members, data.firstLogin)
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
