/* Trang người nhận. Nội dung nằm trong thư mục data/, sửa bằng admin.html. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var it = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var thamSo = new URLSearchParams(location.search);
  var xemTruoc = thamSo.has('xem-truoc');
  var NS = 'http://www.w3.org/2000/svg';
  document.documentElement.classList.add('js');

  /* ---------- Đọc dữ liệu ---------- */
  var thiep = null;
  function nap(duongDan) {
    return new Promise(function (ok, hong) {
      var s = document.createElement('script');
      s.src = duongDan + '?t=' + Date.now();
      s.onload = function () { s.remove(); ok(); };
      s.onerror = function () { s.remove(); hong(new Error(duongDan)); };
      document.head.appendChild(s);
    });
  }
  var danhSach = null;
  window.NM = {
    nhanDanhSach: function (d) { danhSach = d; },
    nhanThiep: function (d) { thiep = d; }
  };
  var maHopLe = function (m) { return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(m || ''); };
  function baoLoi(t) { var e = $('#loiTai'); e.textContent = t; e.hidden = false; }

  async function batDau() {
    if (xemTruoc) {
      addEventListener('message', function (e) {
        if (e.source !== parent || !e.data || e.data.loai !== 'thiep') return;
        ve(e.data.thiep);
      });
      parent.postMessage({ loai: 'san-sang' }, '*');
      return;
    }
    try {
      var ma = thamSo.get('gui');
      if (!maHopLe(ma)) { await nap('data/danh-sach.js'); ma = danhSach && danhSach.macDinh; }
      if (!maHopLe(ma)) throw new Error('chưa có ai');
      await nap('data/' + ma + '/thiep.js');
      ve(thiep, 'data/' + ma + '/');
    } catch (e) {
      baoLoi('Không tìm thấy lá thư này. Bạn kiểm tra lại đường link nhé.');
    }
  }

  /* ---------- Đưa nội dung vào trang ---------- */
  function datAnh(img, a, goc) {
    if (!a || !a.src) { img.removeAttribute('src'); return; }
    var src = /^data:image\//.test(a.src) ? a.src : (a.src.indexOf('/') < 0 ? goc + a.src : a.src);
    if (/^\s*javascript:/i.test(src)) return;
    if (img.getAttribute('src') !== src) img.src = src;
    img.style.objectPosition = (a.x == null ? 50 : a.x) + '% ' + (a.y == null ? 50 : a.y) + '%';
  }
  var MAU = [['#FF4F93', '#FFFFFF'], ['#FFC21A', '#B80D1C'], ['#E3202B', '#FFC21A'], ['#2438B8', '#FFFFFF']];
  var HOA = ['mai', 'dao', 'mai', 'dao'];
  function hoa(ten) {
    var s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use');
    u.setAttribute('href', '#' + ten); s.appendChild(u); s.setAttribute('aria-hidden', 'true'); return s;
  }
  function taoAnh() {
    var day = $('#day');
    for (var i = 0; i < 4; i++) (function (i) {
      var treo = document.createElement('div'); treo.className = 'treo';
      treo.style.setProperty('--m', MAU[i][0]); treo.style.setProperty('--c', MAU[i][1]);
      var the = document.createElement('button'); the.type = 'button'; the.className = 'the'; the.setAttribute('aria-pressed', 'false');
      var x = document.createElement('span'); x.className = 'xoay';
      var t = document.createElement('span'); t.className = 'truoc';
      var im = document.createElement('img'); im.alt = ''; t.appendChild(im);
      var s = document.createElement('span'); s.className = 'sau'; s.appendChild(hoa(HOA[i]));
      var c = document.createElement('span'); s.appendChild(c);
      x.append(t, s); the.appendChild(x); treo.appendChild(the); day.appendChild(treo);
      the.addEventListener('click', function () {
        var lat = the.getAttribute('aria-pressed') !== 'true';
        the.setAttribute('aria-pressed', lat);
        the.setAttribute('aria-label', lat ? c.textContent : 'Ảnh ' + (i + 2) + ', chạm để xem lời chúc');
        dua(treo);
        if (lat) { var r = the.getBoundingClientRect(); giay.no(r.left + r.width / 2, r.top + r.height / 3, 26); }
      });
      the.setAttribute('aria-label', 'Ảnh ' + (i + 2) + ', chạm để xem lời chúc');
    })(i);
  }
  function dua(el) { el.classList.remove('dua'); void el.offsetWidth; el.classList.add('dua'); }

  /* Cành đào vẽ bằng SVG */
  function taoCanh() {
    var s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 1600 168');
    var g = '<g fill="none" stroke="#4A0716" stroke-linecap="round"><path stroke-width="15" d="M-20 30C200 70 340 20 560 54S980 84 1180 44S1480 60 1620 26"/><path stroke-width="8" d="M300 46C380 100 420 96 470 128M640 62C700 20 760 24 800 4M860 72C900 120 960 112 1000 140M1180 44C1240 90 1290 92 1330 120"/></g>';
    var h = [[90, 50, 62], [180, 34, 44], [300, 62, 56], [392, 104, 62], [470, 130, 44], [560, 50, 70], [622, 78, 44], [690, 30, 52], [750, 66, 74], [806, 12, 48], [868, 84, 56], [936, 118, 62], [1004, 140, 42], [1030, 66, 60], [1130, 44, 74], [1216, 84, 50], [1290, 104, 60], [1400, 48, 64], [1500, 46, 50]];
    h.forEach(function (p, i) { g += '<use href="#' + (i % 3 === 1 ? 'mai' : 'dao') + '" x="' + (p[0] - p[2] / 2) + '" y="' + (p[1] - p[2] / 2) + '" width="' + p[2] + '" height="' + p[2] + '"/>'; });
    s.innerHTML = g; $('#canh').appendChild(s);
  }

  function vuaKhung() {
    $$('.vua').forEach(function (e) {
      e.style.fontSize = '';
      var cha = e.parentElement, cs = getComputedStyle(cha);
      var rong = cha.classList.contains('ruy-bang') ? parseFloat(cs.maxWidth) - parseFloat(cs.paddingLeft) * 2 : cha.clientWidth - parseFloat(cs.paddingLeft) * 2;
      var r = document.createRange(); r.selectNodeContents(e);
      var w = e.scrollWidth > e.clientWidth ? e.scrollWidth : e.offsetWidth;
      if (cha.classList.contains('ruy-bang')) { e.style.display = 'inline-block'; w = e.offsetWidth; }
      if (w > rong && rong > 0) e.style.fontSize = Math.floor(parseFloat(getComputedStyle(e).fontSize) * rong / w) + 'px';
    });
  }

  function ve(d, goc) {
    if (!d) return;
    goc = goc || 'data/' + (d.ma || '') + '/';
    var ten = (d.ten || '').trim() || 'bạn', nam = String(d.nam || '').trim() || '2027';
    $$('[data-ten]').forEach(function (e) { e.textContent = ten; });
    $$('[data-nam]').forEach(function (e) { e.textContent = nam; });
    $('[data-nam-dau]').textContent = nam.slice(0, 2); $('[data-nam-cuoi]').textContent = nam.slice(2);
    document.title = 'Chúc mừng năm mới ' + nam + ', ' + ten;
    var loi = $('#loi'); loi.textContent = '';
    (d.thu || '').trim().split(/\n\s*\n/).forEach(function (doan) {
      var p = document.createElement('p'); p.textContent = doan.trim(); loi.appendChild(p);
    });
    $('#ky').textContent = d.ky || '';
    var anh = d.anh || [];
    datAnh($('#anhThiep'), anh[0], goc);
    datAnh($('[data-anh="0"]'), anh[0], goc); $('[data-anh="0"]').alt = 'Ảnh của ' + ten;
    $$('.treo').forEach(function (t, i) {
      datAnh(t.querySelector('img'), anh[i + 1], goc);
      t.querySelector('.sau span').textContent = (d.loiChuc || [])[i] || 'Chúc mừng năm mới!';
    });
    vuaKhung();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(vuaKhung);
  }

  /* ---------- Cánh hoa giấy (canvas phủ toàn trang) ---------- */
  function khungVe(cv, dom) {
    var g = cv.getContext('2d'), o = { W: 0, H: 0, g: g };
    o.do = function () {
      var k = Math.min(devicePixelRatio || 1, 2), r = dom();
      o.W = r[0]; o.H = r[1]; cv.width = o.W * k; cv.height = o.H * k; g.setTransform(k, 0, 0, k, 0, 0);
    };
    o.do(); addEventListener('resize', o.do); return o;
  }
  var giay = (function () {
    var k = khungVe($('#giayMau'), function () { return [innerWidth, innerHeight]; }), g = k.g, P = [], chay = 0, truoc = 0;
    var C = ['#FFC21A', '#FF8FBB', '#E3202B', '#FFFFFF', '#00A06A', '#2438B8'];
    function them(x, y, vx, vy, song) { P.push({ x: x, y: y, vx: vx, vy: vy, r: rand(0, 6.3), vr: rand(-.14, .14), s: rand(7, 13), c: C[Math.random() * C.length | 0], t: 0, song: song, n: rand(0, 6.3) }); }
    function khung(luc) {
      var dt = Math.min((luc - truoc) / 16.7, 3) || 1; truoc = luc;
      g.clearRect(0, 0, k.W, k.H);
      P = P.filter(function (p) { return p.t < p.song && p.y < k.H + 30; });
      P.forEach(function (p) {
        p.t += dt; p.vy += .11 * dt; var c = Math.pow(.965, dt); p.vx *= c; p.vy *= c;
        p.x += (p.vx + Math.sin(p.t * .05 + p.n) * .8) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        g.save(); g.globalAlpha = Math.min(1, (p.song - p.t) / 30); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, .35 + .65 * Math.abs(Math.cos(p.t * .06 + p.n)));
        g.fillStyle = p.c; g.beginPath(); g.moveTo(0, p.s); g.bezierCurveTo(-p.s, p.s * .4, -p.s * .9, -p.s, 0, -p.s * .8); g.bezierCurveTo(p.s * .9, -p.s, p.s, p.s * .4, 0, p.s); g.fill(); g.restore();
      });
      if (P.length) chay = requestAnimationFrame(khung); else { chay = 0; g.clearRect(0, 0, k.W, k.H); }
    }
    function di() { if (!chay) { truoc = performance.now(); chay = requestAnimationFrame(khung); } }
    return {
      no: function (x, y, n) { if (it) return; for (var i = 0; i < n; i++) { var a = rand(0, 6.283), v = rand(3, 15); them(x, y, Math.cos(a) * v, Math.sin(a) * v - 5, rand(90, 170)); } di(); },
      roi: function (giay_) { if (it) return; var het = Date.now() + giay_ * 1000; (function b() { if (Date.now() > het && !P.length) return;
        /* đã kéo xuống đọc thư thì thôi rơi, khỏi che chữ */
        if (scrollY > innerHeight * .35) { P.forEach(function (p) { p.song = Math.min(p.song, p.t + 30); }); return; }
        if (Date.now() < het) them(rand(0, k.W), -20, rand(-1, 1), rand(1, 2), 500); di(); setTimeout(b, 110); })(); }
    };
  })();

  /* ---------- Pháo hoa ---------- */
  var phao = (function () {
    var dem = $('#dem'), k = khungVe($('#phao'), function () { return [dem.clientWidth, dem.clientHeight]; }), g = k.g;
    var P = [], R = [], on = false, chay = 0, hen = 0, truoc = 0;
    var C = [['#FFC21A', '#FFF1B8'], ['#FF4F93', '#FFC4DB'], ['#FF5B3A', '#FFC21A'], ['#3DF0B5', '#FFFFFF'], ['#7FB4FF', '#FFFFFF']];
    function no(x, y) {
      var c = C[Math.random() * C.length | 0], hoa5 = Math.random() < .55, goc = rand(0, 6.28), n = hoa5 ? 110 : 80, suc = Math.min(k.W, 900) / 900 * 3 + 3.2;
      for (var i = 0; i < n; i++) {
        var a = i / n * 6.283, v = hoa5 ? suc * (.45 + .6 * Math.abs(Math.cos(2.5 * a))) : suc * rand(.35, 1);
        P.push({ x: x, y: y, vx: Math.cos(a + goc) * v, vy: Math.sin(a + goc) * v, t: 0, song: rand(60, 95), c: c[hoa5 ? 0 : i % 2], s: 2.3 });
      }
      for (i = 0; i < 22; i++) { a = rand(0, 6.28); v = suc * .3; P.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, song: 60, c: c[1], s: 2.6 }); }
    }
    function ban(x, y) { R.push({ x: x + rand(-40, 40), y: k.H - 90, tx: x, ty: y, t: 0, c: '#FFE9A8' }); }
    function khung(luc) {
      var dt = Math.min((luc - truoc) / 16.7, 3) || 1; truoc = luc;
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,' + Math.min(.22 * dt, 1) + ')'; g.fillRect(0, 0, k.W, k.H);
      g.globalCompositeOperation = 'lighter';
      R = R.filter(function (r) {
        r.t += dt / 38; var e = 1 - Math.pow(1 - Math.min(r.t, 1), 2), x = r.x + (r.tx - r.x) * e, y = r.y + (r.ty - r.y) * e;
        g.fillStyle = r.c; g.beginPath(); g.arc(x, y, 2.6, 0, 6.3); g.fill();
        if (r.t >= 1) { no(r.tx, r.ty); return false; } return true;
      });
      P = P.filter(function (p) {
        p.t += dt; var c = Math.pow(.968, dt); p.vx *= c; p.vy = p.vy * c + .035 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        g.globalAlpha = Math.max(0, 1 - p.t / p.song); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.s, 0, 6.3); g.fill();
        return p.t < p.song;
      });
      g.globalAlpha = 1;
      if (on || P.length || R.length) chay = requestAnimationFrame(khung); else { chay = 0; g.clearRect(0, 0, k.W, k.H); }
    }
    function di() { if (!chay) { truoc = performance.now(); chay = requestAnimationFrame(khung); } }
    function tuBan() { if (!on) return; ban(rand(.12, .88) * k.W, rand(.08, .5) * k.H); di(); hen = setTimeout(tuBan, rand(650, 1400)); }
    dem.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      var r = dem.getBoundingClientRect(); ban(e.clientX - r.left, Math.min(e.clientY - r.top, k.H - 190)); di();
    });
    return { bat: function (b) { if (b === on) return; on = b; clearTimeout(hen); if (b) { k.do(); if (!it) tuBan(); } } };
  })();

  /* ---------- Nhạc ---------- */
  var nhac = $('#nhac'), nut = $('#nutNhac');
  function hienNhac() { var b = !nhac.paused; nut.setAttribute('aria-pressed', b); $('#nhanNhac').textContent = b ? 'Tắt nhạc' : 'Bật nhạc'; }
  nhac.volume = .85;
  nhac.addEventListener('play', hienNhac); nhac.addEventListener('pause', hienNhac);
  nut.addEventListener('click', function () { if (nhac.paused) nhac.play().catch(hienNhac); else nhac.pause(); });
  var dangNghe = false;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { dangNghe = !nhac.paused; nhac.pause(); } else if (dangNghe) nhac.play().catch(hienNhac);
  });

  /* ---------- Mở phong thư ---------- */
  var phong = $('#phong'), cong = $('#cong'), daMo = false;
  var cho = function (ms) { return new Promise(function (r) { setTimeout(r, it ? 0 : ms); }); };
  phong.addEventListener('click', async function () {
    if (daMo) return; daMo = true;
    nhac.play().catch(hienNhac);
    cong.classList.add('dang-mo'); phong.classList.add('mo');
    await cho(560); phong.classList.add('len');
    await cho(420); giay.no(innerWidth / 2, innerHeight * .36, 120);
    await cho(1250); cong.classList.add('dong');
    document.body.classList.add('da-mo'); document.body.classList.remove('khoa');
    $('#noiDung').inert = false; nut.hidden = false; hienNhac(); scrollTo(0, 0);
    document.querySelector('meta[name=theme-color]').content = '#FFC21A';
    giay.roi(7);
    await cho(950); cong.remove(); vuaKhung(); theoDoi();
  });

  function theoDoi() {
    if (!('IntersectionObserver' in window)) { $('#giay').classList.add('ra'); phao.bat(true); return; }
    var a = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { $('#giay').classList.add('ra'); a.disconnect(); } }); }, { rootMargin: '0px 0px -28% 0px' });
    a.observe($('#thu'));
    var b = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { dua(e.target); b.unobserve(e.target); } }); }, { threshold: .5 });
    $$('.treo').forEach(function (t) { b.observe(t); });
    new IntersectionObserver(function (es) { phao.bat(es[es.length - 1].isIntersecting); }, { threshold: .25 }).observe($('#dem'));
  }
  $('#docLai').addEventListener('click', function () { $('#thu').scrollIntoView(); });
  addEventListener('resize', vuaKhung);

  taoAnh(); taoCanh(); batDau();
})();
