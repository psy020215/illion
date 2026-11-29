/* 공통: 내용 파일 읽기 + 머리말/꼬리말
   내용은 content/ 폴더의 파일에서 고치세요. 이 파일은 고칠 필요가 없어요. */
document.documentElement.classList.add('js');
window.ILION = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // UTF-8(엑셀 'CSV UTF-8' 포함)과 엑셀 기본 CSV(EUC-KR)를 모두 읽어요
  const text = async url => {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error(url + ' (' + r.status + ')');
    const buf = await r.arrayBuffer();
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^﻿/, ''); }
    catch { return new TextDecoder('euc-kr').decode(buf); }
  };

  const parseCSV = t => {
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) {
        if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && t[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  };

  const site = text('content/site.yml').catch(() => text('content/site.yml.txt')).then(t => jsyaml.load(t) || {});

  let _products;
  const products = () => _products ||= text('content/products.csv').then(t => {
    const rows = parseCSV(t).filter(r => r.some(c => c.trim()));
    return rows.slice(1).map(r => ({
      maker: (r[0] || '').trim(), name: (r[1] || '').trim(),
      inci: (r[2] || '').replace(/\s+/g, ' ').trim(), eff: (r[3] || '').trim()
    })).filter(p => p.name);
  });

  const effects = p => p.eff.split(/[,\n]+/).map(s => s.trim()).filter(Boolean);
  const inCat = (p, cat) => (cat.keywords || []).some(k => p.eff.toLowerCase().includes(String(k).toLowerCase()));
  const isOwn = (p, s) => p.maker.toLowerCase() === String(s?.company?.short || 'ILION KOREA').toLowerCase();

  let _partners;
  const partners = () => _partners ||= text('content/partners.csv').then(t =>
    parseCSV(t).filter(r => r.some(c => c.trim())).slice(1).map(r => ({
      name: (r[0] || '').trim(), site: (r[1] || '').trim(), logo: (r[2] || '').trim(), desc: (r[3] || '').trim()
    })).filter(p => p.name));

  let _notices;
  const notices = () => _notices ||= text('content/notices.md').then(t => {
    t = t.replace(/<!--[\s\S]*?-->/g, '');
    return t.split(/^##\s+/m).slice(1).map((blk, i) => {
      const nl = blk.indexOf('\n');
      const head = (nl < 0 ? blk : blk.slice(0, nl)).trim();
      const body = nl < 0 ? '' : blk.slice(nl + 1).trim();
      const m = head.match(/^(\d{4}-\d{2}-\d{2})\s*\|?\s*(.*)$/);
      const date = m ? m[1] : '';
      return { date, title: (m ? m[2] : head) || '제목 없음', body, id: 'n-' + (date.replace(/-/g, '') || 'x') + '-' + i };
    }).sort((a, b) => b.date.localeCompare(a.date));
  });

  const fail = (el, e) => {
    if (!el) return;
    el.innerHTML = `<div class="err">내용 파일을 불러오지 못했어요: ${esc(e.message)}<br>
      파일을 컴퓨터에서 바로 열면 이렇게 보일 수 있어요. GitHub Pages 주소에서 확인해 주세요.
      content 폴더의 파일을 고쳤다면 형식(들여쓰기, 쉼표)을 확인해 주세요.</div>`;
  };

  // 머리말·꼬리말
  const page = document.body.dataset.page || 'home';
  const links = [['about', 'about.html', '회사 소개'], ['products', 'products.html', '취급 원료'], ['partners', 'partners.html', '파트너스'], ['notice', 'notice.html', '공지사항'], ['contact', 'contact.html', '문의하기']];
  const header = document.getElementById('site-header');
  if (header) {
    header.className = 'top';
    header.innerHTML = `<div class="wrap">
      <a class="logo" href="index.html"><img class="mark" src="assets/logo-mark.png" alt="" width="34" height="43"><span class="logo-text"><span>ILION KOREA</span><small>(주)이리온 코리아</small></span></a>
      <button class="menu" aria-label="메뉴 열기" aria-expanded="false" aria-controls="nav">☰</button>
      <nav class="nav" id="nav">${links.map(([k, h, t]) => `<a href="${h}"${k === page ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav></div>`;
    const btn = header.querySelector('.menu'), nav = header.querySelector('.nav');
    btn.addEventListener('click', () => btn.setAttribute('aria-expanded', nav.classList.toggle('open')));
  }
  const footer = document.getElementById('site-footer');
  site.then(s => {
    const c = s.company || {};
    if (header && c.short) header.querySelector('.logo-text span').textContent = c.short;
    if (header && c.name_ko) header.querySelector('.logo-text small').textContent = c.name_ko;
    if (!footer) return;
    footer.className = 'foot';
    footer.innerHTML = `<div class="wrap">
      <div><a class="logo" href="index.html"><img class="mark" src="assets/logo-mark-white.png" alt="" width="34" height="43"><span class="logo-text"><span>${esc(c.short)}</span><small>${esc(c.name_ko)}</small></span></a>
        <p style="margin-top:12px">${esc(c.name_en)}</p></div>
      <div><h4>바로가기</h4>${links.map(([, h, t]) => `<a href="${h}">${t}</a>`).join('')}</div>
      <div><h4>연락처</h4><span>${esc(c.address)}</span><br>
        <span>전화 ${esc(c.tel)}</span><br><span>팩스 ${esc(c.fax)}</span><br><span>${esc(c.email)}</span>
        ${c.biz_no ? `<br><span>사업자등록번호 ${esc(c.biz_no)}</span>` : ''}</div>
      <div class="copy">© ${new Date().getFullYear()} ${esc(c.name_en || c.short)} All rights reserved.</div></div>`;
  }).catch(e => fail(footer, e));

  // ── 움직임: 스크롤 등장, 숫자 카운트업, 큰 문장, 맨 위로 버튼 ──
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px' }) : null;
  const reveal = () => document.querySelectorAll('.rv:not(.in)').forEach(el => (io && !still) ? io.observe(el) : el.classList.add('in'));
  reveal();

  const countUp = root => {
    const els = root.querySelectorAll('[data-n]');
    const run = el => {
      const to = +el.dataset.n, from = +(el.dataset.from || 0);
      if (still || !isFinite(to)) { el.textContent = el.dataset.n; return; }
      const t0 = performance.now(), D = 1400;
      const step = now => { const k = Math.min(1, (now - t0) / D), e = 1 - (1 - k) ** 3;
        el.textContent = Math.round(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    if (!('IntersectionObserver' in window)) return els.forEach(run);
    const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { o.disconnect(); els.forEach(run); } }), { threshold: .4 });
    o.observe(root);
  };

  const st = document.getElementById('statement');
  if (st) {
    const parts = [];
    for (const node of [...st.childNodes]) {
      const hl = node.nodeType === 1, txt = node.textContent;
      txt.split(/(\s+)/).forEach(w => { if (!w) return;
        if (/^\s+$/.test(w)) parts.push(document.createTextNode(w));
        else { const sp = document.createElement('span'); sp.textContent = w; if (hl) sp.className = 'hl'; parts.push(sp); } });
    }
    st.replaceChildren(...parts);
    const words = st.querySelectorAll('span');
    const paint = () => {
      const r = st.getBoundingClientRect(), vh = innerHeight;
      const p = still ? 1 : Math.min(1, Math.max(0, (vh * .85 - r.top) / (vh * .5)));
      const k = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < k));
    };
    addEventListener('scroll', paint, { passive: true }); paint();
  }

  const top = document.createElement('button');
  top.className = 'totop'; top.type = 'button'; top.setAttribute('aria-label', '맨 위로'); top.textContent = '↑';
  top.addEventListener('click', () => scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }));
  document.body.append(top);
  const onScroll = () => { top.classList.toggle('show', scrollY > 600); header?.classList.toggle('scrolled', scrollY > 10); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ── 메뉴 아래 원료 검색 줄 (취급 원료 페이지 제외) ──
  if (header && page !== 'products') {
    const bar = document.createElement('div');
    bar.className = 'sbar';
    bar.innerHTML = `<div class="wrap"><form class="hsearch" id="hsearch" action="products.html" method="get" role="search">
      <label for="hq" class="sr">원료 검색</label>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
      <input id="hq" name="q" type="search" placeholder="원료명, INCI, 효능, 제조사로 검색" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="hsug" aria-autocomplete="list">
      <button class="btn pri" type="submit">검색</button>
      <ul class="hsug" id="hsug" role="listbox" hidden></ul></form></div>`;
    header.after(bar);
    const form = bar.querySelector('form'), q = bar.querySelector('#hq'), box = bar.querySelector('#hsug');
    let ps = null, sel = -1;
    const load = () => ps ? Promise.resolve(ps) : products().then(x => (ps = x));
    const mark = (txt, k) => { const e = esc(txt); if (!k) return e;
      return e.replace(new RegExp(esc(k).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => `<mark>${m}</mark>`); };
    const close = () => { box.hidden = true; q.setAttribute('aria-expanded', 'false'); sel = -1; };
    const show = async () => {
      const k = q.value.trim(); if (!k) return close();
      const list = await load(); if (q.value.trim() !== k) return;
      const kl = k.toLowerCase();
      const hits = list.filter(p => [p.name, p.maker, p.inci, p.eff].join(' ').toLowerCase().includes(kl));
      box.innerHTML = hits.slice(0, 6).map((p, i) => `<li><a role="option" id="hs${i}" href="products.html?q=${encodeURIComponent(p.name)}">
          <b>${mark(p.name, k)}</b><small>${mark(p.maker, k)}${p.eff ? ' · ' + mark(p.eff, k) : ''}</small></a></li>`).join('')
        + (hits.length ? `<li><a class="all" href="products.html?q=${encodeURIComponent(k)}">'${esc(k)}' 검색 결과 ${hits.length}개 모두 보기 →</a></li>`
                       : `<li class="none">'${esc(k)}'에 맞는 원료가 없어요. 다른 단어로 찾아보세요.</li>`);
      box.hidden = false; q.setAttribute('aria-expanded', 'true'); sel = -1;
    };
    const move = d => {
      const links = [...box.querySelectorAll('a')]; if (!links.length) return;
      sel = (sel + d + links.length) % links.length;
      links.forEach((a, i) => a.setAttribute('aria-selected', i === sel));
      q.setAttribute('aria-activedescendant', links[sel].id || '');
    };
    q.addEventListener('input', show);
    q.addEventListener('focus', () => { load(); if (q.value.trim()) show(); });
    q.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (box.hidden) show(); else move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Escape') close();
      else if (e.key === 'Enter' && sel >= 0) { e.preventDefault(); box.querySelectorAll('a')[sel].click(); }
    });
    document.addEventListener('click', e => { if (!form.contains(e.target)) close(); });
    form.addEventListener('submit', e => { if (!q.value.trim()) { e.preventDefault(); q.focus(); } });
  }

  return { esc, site, products, partners, notices, effects, inCat, isOwn, fail, reveal, countUp };
})();
