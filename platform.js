/* Phần nền của bản chạy độc lập: lưu dữ liệu trên máy, nối Google Sheet, thông báo và cài đặt app.
   index.html chỉ gọi window.claude.use(tên), nên có thể thay phần nền này bằng máy chủ riêng sau này. */
(() => {
  const DB = 'st-db', HK = 'st-hook';
  const load = k => { try { return JSON.parse(localStorage.getItem(k) || '{}') } catch { return {} } };
  let data = load(DB);
  const subs = new Set(), fire = () => subs.forEach(f => f());
  const flush = () => localStorage.setItem(DB, JSON.stringify(data));
  addEventListener('storage', e => { if (e.key === DB) { data = load(DB); fire() } });
  const snap = p => ({ exists: p in data, id: p.split('/').pop(), data: () => structuredClone(data[p]), metadata: { fromCache: false } });
  const sub = f => { let on = true; const g = () => on && f(); subs.add(g); queueMicrotask(g); return () => { on = false; subs.delete(g) } };
  const db = {
    doc: p => ({
      set: async d => { data = load(DB); data[p] = structuredClone(d); flush(); fire() },
      delete: async () => { data = load(DB); delete data[p]; flush(); fire() },
      onSnapshot: f => sub(() => f(snap(p))),
    }),
    collection: c => ({ onSnapshot: f => sub(() => f({ docs: Object.keys(data).filter(k => k.startsWith(c + '/') && !k.slice(c.length + 1).includes('/')).map(snap) })) }),
  };

  /* Google Sheet qua đoạn Apps Script của chính người dùng */
  const fail = vi => Object.assign(new Error(vi), { vi });
  const okUrl = u => /^https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(u);
  const hook = {
    get url() { return load(HK).url || '' },
    get key() { const h = load(HK); if (!h.key) { h.key = [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, '0')).join(''); localStorage.setItem(HK, JSON.stringify(h)) } return h.key },
    save(url) { localStorage.setItem(HK, JSON.stringify({ url, key: hook.key })) },
    async script() { const t = await (await fetch('google-apps-script.gs')).text(); return t.replace('__KEY__', hook.key) },
    async send(body, url = hook.url) {
      if (!url) throw fail('Chưa nối Google Sheet. Làm theo 4 bước trong Cài đặt, Mẫu Sheet.');
      if (!okUrl(url)) throw fail('Link kết nối chưa đúng. Link phải bắt đầu bằng https://script.google.com và kết thúc bằng /exec.');
      let r;
      try { r = await (await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...body, key: hook.key }) })).json() }
      catch { throw fail(navigator.onLine ? 'Chưa gọi được Apps Script. Kiểm tra bước Triển khai: quyền truy cập phải là Bất kỳ ai.' : 'Máy đang mất mạng. Kiểm tra mạng rồi thử lại.') }
      if (r.ok) return r.data;
      console.error(r);
      throw fail(r.code === 'key' ? 'Mã trong Apps Script không khớp. Sao chép lại đoạn mã, dán đè, lưu và triển khai phiên bản mới.' : r.code === 'tab' ? 'Không tìm thấy tab này trong Sheet. Kiểm tra tên tab.' : 'Google Sheet không nhận dữ liệu. Kiểm tra dòng tiêu đề và các ô bị khoá.');
    },
  };
  const A1 = r => { const m = /^'((?:[^']|'')*)'!A(\d+):([A-Z])(\d+)$/.exec(r); return { tab: m[1].replace(/''/g, "'"), r1: +m[2], c2: m[3].charCodeAt(0) - 64, r2: +m[4] } };
  const cell = v => {
    if (v === null || v === undefined) return null;
    if (typeof v === 'number') return { t: 'num', v };
    if (/^\d\d\/\d\d\/\d{4}$/.test(v)) return { t: 'date', v };
    if (/^\d+(\.\d+)?%$/.test(v)) return { t: 'pct', v: parseFloat(v) / 100 };
    return { t: 'text', v: v.replace(/^'/, '') };
  };
  const mcp = {
    async callTool(_s, tool, i) {
      if (tool === 'get_values') return { payload: { values: await hook.send({ op: 'read', ...A1(i.range) }) } };
      if (tool === 'update_values') { const a = A1(i.range); await hook.send({ op: 'write', tab: a.tab, row: a.r1, cells: i.values[0].map(cell) }); return { payload: {} } }
      const a = A1(i.ranges[0]), l = await hook.send({ op: 'lists', tab: a.tab, row: a.r1 });
      const values = Array.from({ length: 26 }, (x, n) => l[n] ? { dataValidation: { condition: { type: 'ONE_OF_LIST', values: l[n].map(v => ({ userEnteredValue: v })) } } } : {});
      return { payload: { sheets: [{ data: [{ rowData: [{ values }] }] }] } };
    },
  };

  const downloads = { async save({ filename, data }) { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return { status: 'saved' } } };

  /* cửa sổ app, thông báo, cài đặt */
  const isApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const corner = () => { if (isApp()) try { moveTo(screen.availLeft + screen.availWidth - outerWidth - 12, screen.availTop + screen.availHeight - outerHeight - 12) } catch {} };
  const reg = 'serviceWorker' in navigator && location.protocol !== 'file:' ? navigator.serviceWorker.register('sw.js').catch(() => null) : Promise.resolve(null);
  const nst = () => !('Notification' in self) ? 'unavailable' : { granted: 'granted', denied: 'denied', default: 'prompt' }[Notification.permission];
  const all = () => ({ notifications: nst(), 'menu-bar': 'unavailable' });
  const desktop = {
    window: { show: async () => focus(), place: async () => corner(), setOptions: async () => { if (isApp() && !localStorage.getItem('st-size')) { localStorage.setItem('st-size', '1'); try { resizeTo(430, 720) } catch {} } } },
    app: { dock: { setIcon: async () => {} } }, os: { platform: async () => 'web' },
    permissions: { state: async n => n ? all()[n] : all(), request: async () => { if (nst() === 'prompt') await Notification.requestPermission(); return all() }, manage: async () => {} },
    notification: 'Notification' in self ? { async show({ body }) { const o = { body, icon: 'icon-192.png', tag: 'so-tay', renotify: true, requireInteraction: true }, r = await reg; if (r) await r.showNotification(document.title, o); else new Notification(document.title, o) } } : null,
  };
  let ask = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; dispatchEvent(new Event('st-install')) });
  addEventListener('appinstalled', () => { ask = null; dispatchEvent(new Event('st-install')) });
  const install = { isApp, ready: () => !!ask, async run() { if (!ask) return false; await ask.prompt(); ask = null; dispatchEvent(new Event('st-install')); return true } };

  const backup = {
    save: () => downloads.save({ filename: 'so-tay-sao-luu-' + new Date().toLocaleDateString('sv') + '.json', data: JSON.stringify({ app: 'so-tay-cong-viec', data: load(DB) }, null, 1) }),
    restore(text) { const j = JSON.parse(text); if (j?.app !== 'so-tay-cong-viec' || typeof j.data !== 'object') throw 0; data = j.data; flush(); fire() },
  };
  navigator.storage?.persist?.();
  window.sotay = { hook, install, backup };
  window.claude = { use: async n => ({ db, mcp, downloads, desktop, user: { id: async () => 'me' } })[n] ?? null };
})();
