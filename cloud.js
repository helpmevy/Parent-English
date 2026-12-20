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
    #pe-pill{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:99px;background:#eef1ff;color:#2b3fd6;border:1px solid #d8dffb;font-size:.82rem;font-weight:700;cursor:pointer;white-space:nowrap}
    #pe-pill:hover{background:#e2e8ff}
  `;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  let currentUser = null;
  let saveTimer = null;
  let saving = false;
  let pendingState = null;

  async function api(url, body) {
    const res = await fetch(url, body ? {
      method: 'POST',
      credentials: 'same-origin',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body)
    } : {credentials: 'same-origin'});
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Lỗi kết nối.');
    return data;
  }

  function updatePill() {
    let pill = document.getElementById('pe-pill');
    const tools = document.querySelector('header .tools');
    if (!currentUser || !tools) {
      if (pill) pill.remove();
      return;
    }
    if (!pill) {
      pill = document.createElement('button');
      pill.id = 'pe-pill';
      pill.type = 'button';
      pill.title = 'Tài khoản đang đăng nhập (bấm để đổi người)';
      pill.addEventListener('click', async () => {
        if (!confirm(`Đăng xuất khỏi tài khoản "${currentUser.name}" để đổi người dùng?`)) return;
        await flushSave();
        await api('/api/do', {op: 'logout'}).catch(() => {});
        currentUser = null;
        localStorage.removeItem('parentEnglish.v1');
        location.reload();
      });
      tools.prepend(pill);
    }
    pill.textContent = '👤 ' + currentUser.name;
  }

  function applyCloudState(cloudState) {
    const localRaw = localStorage.getItem('parentEnglish.v1');
    const localObj = localRaw ? JSON.parse(localRaw) : null;
    if (cloudState && typeof cloudState === 'object') {
      if (typeof window.peApplyState === 'function') window.peApplyState(cloudState);
      else localStorage.setItem('parentEnglish.v1', JSON.stringify(cloudState));
    } else if (localObj && localObj.days && Object.keys(localObj.days).length > 0) {
      // First time logging into a fresh cloud account from a device with local progress
      scheduleSave(localObj, 100);
    }
  }

  function showAuth(members) {
    let overlay = document.getElementById('pe-auth');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'pe-auth';
      document.body.appendChild(overlay);
    }
    let mode = members.length ? 'login' : 'register';
    let selectedId = members[0]?.id || '';

    function draw() {
      overlay.innerHTML = `
        <form id="pe-card">
          <h1><img src="mascot-192.png" width="36" height="36" style="border-radius:10px" alt=""> Parent English</h1>
          <p>Đăng nhập 1 lần để lưu tiến độ học lên cloud. Lần sau mở trên máy này sẽ tự động vào đúng tài khoản của bạn.</p>
          <div class="pe-tabs">
            ${members.length ? `<button type="button" data-m="login" class="${mode==='login'?'on':''}">Đăng nhập</button>` : ''}
            <button type="button" data-m="register" class="${mode==='register'?'on':''}">Tạo mới</button>
          </div>
          ${mode === 'login' ? `
            <div class="pe-members">
              ${members.map(m => `<button type="button" class="pe-m ${m.id===selectedId?'on':''}" data-id="${m.id}">${m.name.replace(/[<>&"]/g,'')}</button>`).join('')}
            </div>
          ` : `
            <label for="pe-name">Tên của bạn</label>
            <input id="pe-name" placeholder="Ví dụ: Bố, Mẹ, Cô Lan..." maxlength="32" required autocomplete="name">
          `}
          <label for="pe-pass">Mật khẩu${mode==='register'?' (tối thiểu 4 ký tự)':''}</label>
          <input id="pe-pass" type="password" placeholder="Nhập mật khẩu" minlength="4" maxlength="128" required autocomplete="${mode==='login'?'current-password':'new-password'}">
          <div id="pe-err"></div>
          <button id="pe-submit" type="submit">${mode==='login'?'Vào học':'Tạo tài khoản & Vào học'}</button>
        </form>
      `;
      overlay.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
      overlay.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { selectedId = b.dataset.id; draw(); });
      const form = overlay.querySelector('form');
      form.onsubmit = async (ev) => {
        ev.preventDefault();
        const err = overlay.querySelector('#pe-err');
        const btn = overlay.querySelector('#pe-submit');
        err.textContent = '';
        btn.disabled = true;
        try {
          const pass = overlay.querySelector('#pe-pass').value;
          const payload = mode === 'login'
            ? {op: 'login', id: selectedId, pass}
            : {op: 'register', name: overlay.querySelector('#pe-name').value.trim(), pass};
          const res = await api('/api/do', payload);
          currentUser = res.user;
          overlay.remove();
          applyCloudState(res.state);
          updatePill();
        } catch (e) {
          err.textContent = e.message;
          btn.disabled = false;
        }
      };
    }
    draw();
  }

  async function flushSave() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    if (!currentUser || !pendingState || saving) return;
    const toSend = pendingState;
    pendingState = null;
    saving = true;
    try {
      await api('/api/do', {op: 'save', state: toSend});
    } catch {
      pendingState = toSend;
    } finally {
      saving = false;
    }
  }

  function scheduleSave(state, delay = 1200) {
    if (!currentUser) return;
    pendingState = state;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(flushSave, delay);
  }

  window.peCloudSave = scheduleSave;
  window.addEventListener('pagehide', flushSave);

  async function init() {
    try {
      const data = await api('/api/state');
      if (data.user) {
        currentUser = data.user;
        applyCloudState(data.state);
        updatePill();
      } else {
        showAuth(data.members || []);
      }
    } catch {
      // Offline fallback: keep local learning working without blocking
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
