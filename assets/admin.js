/* Trang soạn thư: lưu thẳng nội dung và ảnh vào repo GitHub của bạn qua GitHub API. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var API = 'https://api.github.com';
  var LOI_CHUC = [
    'Sức khỏe đầy bình, cả năm khỏi cần nhớ tên thuốc',
    'Tiền vô như nước, tiền ra thì từ từ thôi',
    'Đi đâu cũng gặp người tử tế, trời thì luôn đẹp',
    'Cười nhiều tới mức ảnh nào chụp cũng xinh'
  ];
  var kn = null;            // {chu, kho, token, nhanh}
  var ds = { macDinh: '', nguoi: [] };
  var ma = null;            // mã của người đang sửa, null = người mới
  var anh = [null, null, null, null, null]; // {src: dataURL hoặc đường dẫn, ten: tên tệp đã có, x, y}
  var daSua = false, dangDang = false;

  function bao(el, t, kieu) { el.textContent = t || ''; el.className = 'bao' + (kieu ? ' ' + kieu : ''); }
  function namToi() { var d = new Date(); return String(d.getMonth() >= 9 ? d.getFullYear() + 1 : d.getFullYear()); }
  function taoMa(ten) {
    return ten.toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '') || 'ban';
  }
  var maHopLe = function (m) { return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(m || ''); };

  /* ---------- Gọi GitHub ---------- */
  async function gh(duong, tuyChon) {
    tuyChon = tuyChon || {};
    var r;
    try {
      r = await fetch(API + duong, {
        method: tuyChon.method || 'GET', cache: 'no-store',
        headers: { Accept: tuyChon.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', Authorization: 'Bearer ' + (tuyChon.token || kn.token), 'X-GitHub-Api-Version': '2022-11-28' },
        body: tuyChon.body ? JSON.stringify(tuyChon.body) : undefined
      });
    } catch (e) { var m = new Error('Không kết nối được tới GitHub. Kiểm tra mạng rồi thử lại.'); m.ma = 0; throw m; }
    if (!r.ok) { var l = new Error(giaiThich(r.status)); l.ma = r.status; throw l; }
    return tuyChon.raw ? r.text() : r.json();
  }
  function giaiThich(s) {
    if (s === 401) return 'Token sai hoặc đã hết hạn. Tạo token mới rồi dán lại.';
    if (s === 403) return 'Token chưa có quyền ghi. Sửa token, mục Contents chọn Read and write.';
    if (s === 404) return 'Không thấy repo này. Kiểm tra tên tài khoản, tên repo, và token đã được chọn đúng repo chưa.';
    if (s === 409) return 'Repo đang trống. Tải toàn bộ file code lên repo trước đã.';
    return 'GitHub báo lỗi ' + s + '. Đợi một chút rồi thử lại.';
  }
  var repo = function () { return '/repos/' + encodeURIComponent(kn.chu) + '/' + encodeURIComponent(kn.kho); };
  function docJs(t) { var a = t.indexOf('('), b = t.lastIndexOf(')'); return JSON.parse(t.slice(a + 1, b)); }
  function ghiJs(ham, d) { return 'NM.' + ham + '(' + JSON.stringify(d, null, 2).replace(/[\u2028\u2029]/g, ' ') + ');\n'; }
  function docTep(p, ref) { return gh(repo() + '/contents/' + p + '?ref=' + encodeURIComponent(ref || kn.nhanh), { raw: true }); }
  function goc() {
    if (/^https?:$/.test(location.protocol) && !/^(localhost|127\.|\[::1)/.test(location.host)) return location.href.replace(/[^/]*([?#].*)?$/, '');
    if (!kn) return 'https://ten-ban.github.io/ten-repo/';
    var h = kn.chu.toLowerCase() + '.github.io';
    return 'https://' + h + '/' + (kn.kho.toLowerCase() === h ? '' : kn.kho + '/');
  }
  var linkCua = function (m) { return goc() + '?gui=' + m; };

  async function docDanhSach(ref) {
    try { var d = docJs(await docTep('data/danh-sach.js', ref)); return { macDinh: d.macDinh || '', nguoi: (d.nguoi || []).filter(function (n) { return maHopLe(n.ma); }) }; }
    catch (e) { if (e.ma === 404) return { macDinh: '', nguoi: [] }; throw e; }
  }

  /* Ghi nhiều tệp trong một lần lưu. tep: [{path, noiDung | base64 | xoa}] ; taoTep nhận danh sách mới nhất */
  async function luu(loiNhan, taoTep) {
    var blobs = {};
    for (var lan = 0; ; lan++) {
      var ref = await gh(repo() + '/git/ref/heads/' + kn.nhanh), cha = ref.object.sha;
      var cm = await gh(repo() + '/git/commits/' + cha);
      var moi = await docDanhSach(cha), tep = taoTep(moi), cay = [];
      for (var i = 0; i < tep.length; i++) {
        var t = tep[i];
        if (t.xoa) { cay.push({ path: t.path, mode: '100644', type: 'blob', sha: null }); continue; }
        if (t.noiDung != null) { cay.push({ path: t.path, mode: '100644', type: 'blob', content: t.noiDung }); continue; }
        if (!blobs[t.path]) {
          bao($('#baoDang'), 'Đang tải ảnh lên (' + (Object.keys(blobs).length + 1) + '/' + tep.filter(function (q) { return q.base64; }).length + ')…');
          blobs[t.path] = (await gh(repo() + '/git/blobs', { method: 'POST', body: { content: t.base64, encoding: 'base64' } })).sha;
        }
        cay.push({ path: t.path, mode: '100644', type: 'blob', sha: blobs[t.path] });
      }
      var tr = await gh(repo() + '/git/trees', { method: 'POST', body: { base_tree: cm.tree.sha, tree: cay } });
      var nc = await gh(repo() + '/git/commits', { method: 'POST', body: { message: loiNhan, tree: tr.sha, parents: [cha] } });
      try { await gh(repo() + '/git/refs/heads/' + kn.nhanh, { method: 'PATCH', body: { sha: nc.sha } }); ds = moi; return; }
      catch (e) { if (e.ma !== 422 || lan >= 2) throw e; }
    }
  }
  async function tepTrong(m) {
    try { return (await gh(repo() + '/contents/data/' + m + '?ref=' + encodeURIComponent(kn.nhanh))).filter(function (f) { return f.type === 'file'; }).map(function (f) { return f.name; }); }
    catch (e) { if (e.ma === 404) return []; throw e; }
  }

  /* ---------- Kết nối ---------- */
  function kho(k) { try { return window[k]; } catch (e) { return null; } }
  var LS = kho('localStorage'), SS = kho('sessionStorage'), KHOA = 'thu-nam-moi';
  function layNho() { try { return JSON.parse((SS && SS.getItem(KHOA)) || (LS && LS.getItem(KHOA)) || 'null'); } catch (e) { return null; } }
  function ghiNho(lau) { var t = JSON.stringify({ chu: kn.chu, kho: kn.kho, token: kn.token }); try { SS.setItem(KHOA, t); if (lau) LS.setItem(KHOA, t); else LS.removeItem(KHOA); } catch (e) {} }

  async function ketNoi(tuDong) {
    var b = $('#baoKetNoi'), n = $('#nutKetNoi');
    var t = { chu: $('#chu').value.trim(), kho: $('#kho').value.trim(), token: $('#token').value.trim() };
    if (!t.chu || !t.kho || !t.token) { bao(b, 'Điền đủ tên tài khoản, tên repo và token nhé.', 'loi'); return; }
    n.disabled = true; bao(b, 'Đang kết nối…');
    try {
      kn = t;
      var r = await gh(repo());
      if (r.permissions && !r.permissions.push) { var e = new Error(giaiThich(403)); throw e; }
      kn.nhanh = r.default_branch; kn.chu = r.owner.login; kn.kho = r.name;
      ds = await docDanhSach();
      if (!tuDong) ghiNho($('#nho').checked);
      $('#ttKetNoi').textContent = kn.chu + '/' + kn.kho; $('#ttKetNoi').className = 'tot';
      $('#nutQuen').hidden = false; $('#oNguoi').hidden = false; $('#oKetNoi').open = false;
      bao(b, r.has_pages ? 'Đã kết nối.' : 'Đã kết nối, nhưng repo chưa bật GitHub Pages. Vào Settings, Pages để bật thì link mới mở được.', r.has_pages ? 'tot' : 'loi');
      if (!r.has_pages) $('#oKetNoi').open = true;
      veDanhSach();
      if (ma && ds.nguoi.some(function (x) { return x.ma === ma; }) && !daSua) await moNguoi(ma, true);
    } catch (e) { kn = null; bao(b, e.message, 'loi'); $('#oKetNoi').open = true; }
    n.disabled = false;
  }
  $('#fKetNoi').addEventListener('submit', function (e) { e.preventDefault(); ketNoi(false); });
  $('#nutQuen').addEventListener('click', function () {
    try { SS.removeItem(KHOA); LS.removeItem(KHOA); } catch (e) {}
    kn = null; $('#token').value = ''; $('#nutQuen').hidden = true; $('#oNguoi').hidden = true;
    $('#ttKetNoi').textContent = 'Chưa kết nối'; $('#ttKetNoi').className = ''; bao($('#baoKetNoi'), 'Đã xóa token khỏi trình duyệt này.');
  });

  /* ---------- Danh sách người nhận ---------- */
  function nutNho(chu, lam) { var b = document.createElement('button'); b.type = 'button'; b.textContent = chu; b.addEventListener('click', function () { lam(b); }); return b; }
  function veDanhSach() {
    var u = $('#dsNguoi'); u.textContent = '';
    if (!ds.nguoi.length) { var t = document.createElement('li'); t.textContent = 'Chưa có ai. Điền thư bên dưới rồi bấm đăng.'; u.appendChild(t); return; }
    ds.nguoi.forEach(function (n) {
      var li = document.createElement('li'), s = document.createElement('span'); s.textContent = n.ten;
      if (n.ma === ds.macDinh) { var g = document.createElement('small'); g.textContent = 'Đang hiện ở link gốc'; s.appendChild(g); }
      li.append(s,
        nutNho('Sửa', function () { if (duocBo()) moNguoi(n.ma); }),
        nutNho('Chép link', function (b) { chep(linkCua(n.ma), b); }),
        nutNho('Xóa', function (b) {
          if (b.dataset.chac) return xoa(n, b);
          b.dataset.chac = 1; b.textContent = 'Bấm lần nữa để xóa thư của ' + n.ten;
          setTimeout(function () { if (b.isConnected && !b.disabled) { delete b.dataset.chac; b.textContent = 'Xóa'; } }, 5000);
        }));
      u.appendChild(li);
    });
  }
  async function xoa(n, b) {
    b.disabled = true; b.textContent = 'Đang xóa…';
    try {
      var cu = await tepTrong(n.ma);
      await luu('Xóa thư của ' + n.ten, function (d) {
        d.nguoi = d.nguoi.filter(function (x) { return x.ma !== n.ma; });
        if (d.macDinh === n.ma) d.macDinh = d.nguoi.length ? d.nguoi[0].ma : '';
        return cu.map(function (f) { return { path: 'data/' + n.ma + '/' + f, xoa: true }; }).concat({ path: 'data/danh-sach.js', noiDung: ghiJs('nhanDanhSach', d) });
      });
      if (ma === n.ma) ma = null;
      veDanhSach();
    } catch (e) { b.disabled = false; delete b.dataset.chac; b.textContent = 'Xóa'; bao($('#baoDang'), e.message, 'loi'); }
  }
  async function chep(t, b) {
    var cu = b.textContent;
    try { await navigator.clipboard.writeText(t); } catch (e) { var i = document.createElement('textarea'); i.value = t; document.body.appendChild(i); i.select(); document.execCommand('copy'); i.remove(); }
    b.textContent = 'Đã chép'; setTimeout(function () { b.textContent = cu; }, 1600);
  }
  function duocBo() { return !daSua || confirm('Những gì vừa sửa chưa được đăng. Bỏ luôn?'); }
  $('#nutMoi').addEventListener('click', function () {
    if (!duocBo()) return;
    dien({ ten: '', nam: namToi(), thu: '', ky: $('#ky').value, loiChuc: LOI_CHUC, anh: [] }, null); $('#ten').focus();
  });
  async function moNguoi(m, im) {
    try { dien(docJs(await docTep('data/' + m + '/thiep.js')), m); if (!im) $('#fThu').scrollIntoView({ behavior: 'smooth' }); }
    catch (e) { bao($('#baoDang'), e.message, 'loi'); }
  }

  /* ---------- Biểu mẫu ---------- */
  LOI_CHUC.forEach(function (_, i) {
    var l = document.createElement('label'); l.textContent = 'Sau ảnh ' + (i + 2);
    var n = document.createElement('input'); n.maxLength = 90; n.className = 'lc'; l.appendChild(n); $('#oLoiChuc').appendChild(l);
  });
  var oLC = function () { return Array.prototype.slice.call(document.querySelectorAll('.lc')); };
  function dien(d, m) {
    ma = m;
    $('#ten').value = d.ten || ''; $('#nam').value = d.nam || namToi(); $('#thu').value = d.thu || ''; $('#ky').value = d.ky || '';
    oLC().forEach(function (e, i) { e.value = (d.loiChuc || [])[i] || LOI_CHUC[i]; });
    anh = [0, 1, 2, 3, 4].map(function (i) {
      var a = (d.anh || [])[i]; if (!a || !/^[\w.-]+$/.test(a.src)) return null;
      var k = 'data/' + m + '/' + a.src; return { src: BO_NHO[k] || k, ten: a.src, x: a.x, y: a.y };
    });
    $('#macDinh').checked = !m || ds.macDinh === m || !ds.macDinh;
    $('#xong').hidden = true; bao($('#baoDang')); daSua = false; veAnh(); xem();
  }
  function lay() {
    return { ma: ma || 'xem-truoc', ten: $('#ten').value.trim(), nam: $('#nam').value.trim(), thu: $('#thu').value.trim(), ky: $('#ky').value.trim(), loiChuc: oLC().map(function (e) { return e.value.trim(); }), anh: anh.map(function (a) { return a && { src: a.src, x: a.x, y: a.y }; }) };
  }

  /* ---------- Ảnh ---------- */
  var BO_NHO = {}; // ảnh vừa đăng, dùng tạm trong lúc GitHub Pages cập nhật
  function sua() { daSua = true; $('#xong').hidden = true; xem(); }
  function veAnh() {
    var L = $('#luoi'); L.textContent = '';
    anh.forEach(function (a, i) {
      var o = document.createElement('div'); o.className = 'anh-o';
      var h = document.createElement('button'); h.type = 'button'; h.className = 'hinh' + (a ? ' co' : '');
      if (a) {
        h.setAttribute('aria-label', 'Ảnh ' + (i + 1) + ', chạm vào gương mặt để canh khung');
        var im = document.createElement('img'); im.alt = ''; im.src = a.src; h.appendChild(im);
        im.onerror = function () { if (kn && a.ten && !a.thu) { a.thu = 1; layAnh(a); } };
        var c = document.createElement('i'); h.appendChild(c);
        var cham = function () {
          var R = h.clientWidth / h.clientHeight, r = im.naturalWidth / im.naturalHeight || R, w = r > R ? 1 : r / R, k = r > R ? R / r : 1;
          c.style.left = ((1 - w) / 2 + w * a.x / 100) * 100 + '%'; c.style.top = ((1 - k) / 2 + k * a.y / 100) * 100 + '%';
          return [w, k];
        };
        im.onload = cham; if (im.complete) cham();
        h.addEventListener('click', function (e) {
          if (!e.detail) return; var q = cham(), b = h.getBoundingClientRect();
          var x = ((e.clientX - b.left) / b.width - (1 - q[0]) / 2) / q[0], y = ((e.clientY - b.top) / b.height - (1 - q[1]) / 2) / q[1];
          a.x = Math.round(Math.max(0, Math.min(1, x)) * 100); a.y = Math.round(Math.max(0, Math.min(1, y)) * 100); cham(); sua();
        });
      } else { h.textContent = 'Ảnh ' + (i + 1); h.addEventListener('click', function () { chonCho = i; $('#tep').click(); }); }
      o.appendChild(h);
      if (a) {
        var n = document.createElement('div'); n.className = 'nho';
        var t = nutNho('◀', function () { var q = anh[i - 1]; anh[i - 1] = a; anh[i] = q; veAnh(); sua(); }); t.disabled = !i; t.setAttribute('aria-label', 'Dời ảnh ' + (i + 1) + ' lên trước');
        n.append(t, nutNho('Đổi', function () { chonCho = i; $('#tep').click(); })); o.appendChild(n);
      }
      L.appendChild(o);
    });
  }
  async function layAnh(a) {
    try {
      var d = await gh(repo() + '/contents/data/' + ma + '/' + a.ten + '?ref=' + encodeURIComponent(kn.nhanh));
      if (!d.content) d = await gh(repo() + '/git/blobs/' + d.sha);
      a.src = 'data:image/jpeg;base64,' + d.content.replace(/\s/g, ''); veAnh(); xem();
    } catch (e) {}
  }
  var chonCho = null;
  async function nen(f) {
    var b = await createImageBitmap(f, { imageOrientation: 'from-image' });
    var k = Math.min(1, 1500 / Math.max(b.width, b.height)), c = document.createElement('canvas');
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); b.close();
    return c.toDataURL('image/jpeg', .85);
  }
  $('#tep').addEventListener('change', async function (e) {
    var fs = Array.prototype.slice.call(e.target.files), dau = chonCho; chonCho = null; e.target.value = '';
    if (!fs.length) return;
    var hong = [], cho;
    if (dau != null) cho = [dau].concat([0, 1, 2, 3, 4].filter(function (i) { return i !== dau && !anh[i]; }));
    else { cho = [0, 1, 2, 3, 4].filter(function (i) { return !anh[i]; }); if (cho.length < Math.min(fs.length, 5)) cho = [0, 1, 2, 3, 4]; }
    bao($('#baoDang'), 'Đang xử lý ảnh…');
    for (var j = 0; j < fs.length && cho.length; j++) {
      try { var u = await nen(fs[j]); anh[cho.shift()] = { src: u, x: 50, y: 40 }; } catch (x) { hong.push(fs[j].name); }
    }
    bao($('#baoDang'), hong.length ? 'Không đọc được ảnh: ' + hong.join(', ') + '. Đổi sang JPG hoặc PNG rồi chọn lại.' : '', 'loi');
    veAnh(); sua();
  });
  document.querySelector('.chon').addEventListener('click', function (e) { if (e.isTrusted) chonCho = null; });

  /* ---------- Xem trước ---------- */
  var hen, khung = $('#xem'), san = false;
  function xem() { clearTimeout(hen); hen = setTimeout(function () { if (san) khung.contentWindow.postMessage({ loai: 'thiep', thiep: lay() }, '*'); }, 200); $('#tdThu').textContent = $('#ten').value.trim() ? 'Thư gửi ' + $('#ten').value.trim() : 'Thư cho người mới'; }
  addEventListener('message', function (e) { if (e.source === khung.contentWindow && e.data && e.data.loai === 'san-sang') { san = true; xem(); } });
  $('#xemLai').addEventListener('click', function () { san = false; khung.src = 'index.html?xem-truoc&l=' + Date.now(); });
  $('#fThu').addEventListener('input', function (e) { if (e.target.id === 'tep') return; e.target.classList.remove('sai'); sua(); });

  /* ---------- Đăng ---------- */
  $('#fThu').addEventListener('submit', async function (e) {
    e.preventDefault(); if (dangDang) return;
    var b = $('#baoDang'), d = lay(), thieu = null;
    [['#ten', d.ten], ['#nam', /^\d{4}$/.test(d.nam)], ['#thu', d.thu]].forEach(function (x) { $(x[0]).classList.toggle('sai', !x[1]); if (!x[1] && !thieu) thieu = $(x[0]); });
    if (thieu) { bao(b, thieu.id === 'nam' ? 'Năm cần đủ 4 chữ số.' : 'Điền tên người nhận và nội dung thư trước khi đăng.', 'loi'); thieu.focus(); return; }
    var soAnh = anh.filter(Boolean).length;
    if (soAnh < 5) { bao(b, 'Còn thiếu ' + (5 - soAnh) + ' ảnh.', 'loi'); return; }
    if (!kn) { bao(b, 'Kết nối GitHub trước thì mới đăng được.', 'loi'); $('#oKetNoi').open = true; $('#oKetNoi').scrollIntoView({ behavior: 'smooth' }); $($('#chu').value ? '#token' : '#chu').focus({ preventScroll: true }); return; }

    dangDang = true; var nutD = $('#nutDang'); nutD.disabled = true; nutD.textContent = 'Đang đăng…'; $('#xong').hidden = true;
    try {
      var tem = Date.now().toString(36), lamGoc = $('#macDinh').checked, cuoi = null, kq = null;
      var cu = ma ? await tepTrong(ma) : [];
      await luu('Thư năm mới gửi ' + d.ten, function (moi) {
        var m = ma; if (!m) { var g = taoMa(d.ten), i = 2; m = g; while (moi.nguoi.some(function (x) { return x.ma === m; })) m = g + '-' + i++; }
        var tep = [], ghi = Object.assign({}, d, { ma: m, capNhat: tem }); kq = [];
        ghi.anh = anh.map(function (a, i) {
          var ten = a.ten;
          if (!ten) { ten = 'anh-' + (i + 1) + '-' + tem + '.jpg'; tep.push({ path: 'data/' + m + '/' + ten, base64: a.src.split(',')[1] }); kq.push([a, ten]); }
          return { src: ten, x: a.x, y: a.y };
        });
        var dung = ghi.anh.map(function (a) { return a.src; });
        cu.filter(function (f) { return /\.jpg$/.test(f) && dung.indexOf(f) < 0; }).forEach(function (f) { tep.push({ path: 'data/' + m + '/' + f, xoa: true }); });
        var n = moi.nguoi.filter(function (x) { return x.ma === m; })[0];
        if (n) n.ten = d.ten; else moi.nguoi.push({ ma: m, ten: d.ten });
        if (lamGoc || !moi.macDinh) moi.macDinh = m;
        tep.push({ path: 'data/' + m + '/thiep.js', noiDung: ghiJs('nhanThiep', ghi) }, { path: 'data/danh-sach.js', noiDung: ghiJs('nhanDanhSach', moi) });
        cuoi = m; return tep;
      });
      ma = cuoi; kq.forEach(function (x) { x[0].ten = x[1]; BO_NHO['data/' + ma + '/' + x[1]] = x[0].src; });
      daSua = false; veDanhSach();
      $('#link').value = linkCua(ma); $('#moLink').href = linkCua(ma); $('#xong').hidden = false; bao(b);
      $('#xongChu').textContent = 'Đã lưu. GitHub đang cập nhật web, thường mất khoảng 1 phút…';
      doiLen(ma, tem);
    } catch (x) { bao(b, x.message, 'loi'); }
    dangDang = false; nutD.disabled = false; nutD.textContent = 'Đăng lên web';
  });
  async function doiLen(m, tem) {
    for (var i = 0; i < 40; i++) {
      await new Promise(function (r) { setTimeout(r, 6000); });
      if (m !== ma || $('#xong').hidden) return;
      try { var r = await fetch(goc() + 'data/' + m + '/thiep.js?t=' + Date.now(), { cache: 'no-store' }); if (r.ok && (await r.text()).indexOf('"' + tem + '"') > 0) { $('#xongChu').textContent = 'Web đã cập nhật xong. Gửi link này cho ' + $('#ten').value.trim() + ' được rồi.'; return; } } catch (e) {}
    }
    $('#xongChu').textContent = 'Đã lưu, nhưng web chưa cập nhật. Vào tab Actions trong repo xem GitHub Pages có báo lỗi không.';
  }
  $('#chepLink').addEventListener('click', function () { chep($('#link').value, this); });
  addEventListener('beforeunload', function (e) { if (daSua) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- Khởi động ---------- */
  function napTaiCho(p) { return new Promise(function (ok) { var s = document.createElement('script'); s.src = p + '?t=' + Date.now(); s.onload = s.onerror = function () { s.remove(); ok(); }; document.head.appendChild(s); }); }
  (async function () {
    var h = /^([\w-]+)\.github\.io$/i.exec(location.hostname);
    if (h) { $('#chu').value = h[1]; $('#kho').value = location.pathname.split('/').length > 2 ? location.pathname.split('/')[1] : location.hostname; }
    else { $('#chu').value = 'LeVietDuongg'; $('#kho').value = 'chucmungnammoi'; }
    var tc = null;
    window.NM = { nhanDanhSach: function (d) { ds = d; }, nhanThiep: function (d) { tc = d; } };
    await napTaiCho('data/danh-sach.js');
    if (maHopLe(ds.macDinh)) await napTaiCho('data/' + ds.macDinh + '/thiep.js');
    if (tc) dien(tc, ds.macDinh); else dien({ nam: namToi(), loiChuc: LOI_CHUC }, null);
    var n = layNho();
    if (n && n.token) { $('#chu').value = n.chu; $('#kho').value = n.kho; $('#token').value = n.token; ketNoi(true); }
  })();
})();
