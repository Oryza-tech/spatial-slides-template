document.addEventListener('DOMContentLoaded', async () => {
  // 1. Fetch Slide Data & Configuration
  const res = await fetch('./data/slides.json');
  const data = await res.json();
  
  const S = data.slides;
  const P = S.map(s => s.pos);
  const WW = data.config.worldWidth || 9600;
  const WH = data.config.worldHeight || 5800;
  const LS = data.config.storagePrefix || 'slide_';
  const N = S.length;

  const world = document.getElementById('world');
  const refs = document.getElementById('refs');
  let cur = 0, nodes = [], imgTarget = null;

  // 2. Generate Smooth Curved Path
  function pathD() {
    let d = `M${P[0][0]},${P[0][1]}`;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[Math.max(i - 1, 0)],
            b = P[i],
            c = P[i + 1],
            e = P[Math.min(i + 2, P.length - 1)];
      d += ` C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c[0]},${c[1]}`;
    }
    return d;
  }

  // Render Background SVG Path
  world.innerHTML = `<svg class="bg" viewBox="0 0 ${WW} ${WH}">
    <circle cx="900" cy="3900" r="260" fill="#D4AF37" opacity=".18"/>
    <path d="M0,5400 Q750,5000 1650,5360 T3450,5390 T5250,5450 L5250,5800 L0,5800Z" fill="#D4AF37" opacity=".13"/>
    <path d="M0,5600 Q1050,5250 2250,5550 T4500,5560 T6600,5650 L6600,5800 L0,5800Z" fill="#D4AF37" opacity=".2"/>
    <g fill="#00732F" opacity=".55" stroke="#D4AF37" stroke-width="6">
      <rect x="7000" y="1100" width="220" height="820"/><rect x="7300" y="850" width="190" height="1070"/>
      <polygon points="7670,1920 7745,720 7805,360 7842,160 7880,360 7940,720 8015,1920"/>
      <rect x="8150" y="920" width="200" height="1000"/><rect x="8430" y="1210" width="250" height="710"/>
      <path d="M8780,1920 V1000 Q8915,770 9050,1000 V1920Z"/><rect x="9140" y="1330" width="190" height="590"/>
    </g>
    <line x1="6600" y1="1920" x2="9500" y2="1920" stroke="#D4AF37" stroke-width="9" opacity=".7"/>
    <path d="${pathD()}" fill="none" stroke="#D4AF37" stroke-width="38" opacity=".12" stroke-linecap="round"/>
    <path d="${pathD()}" fill="none" stroke="#D4AF37" stroke-width="10" stroke-dasharray="6 38" stroke-linecap="round"/>
  </svg>`;

  function ph(i) {
    return `<svg viewBox="0 0 380 420" xmlns="http://www.w3.org/2000/svg">
      <rect width="380" height="420" fill="#0B1914"/>
      <circle cx="270" cy="120" r="40" fill="#D4AF37"/>
      <path d="M0,315 Q100,245 200,300 T380,280 V420 H0Z" fill="#00732F"/>
      <path d="M0,365 Q130,315 240,355 T380,340 V420 H0Z" fill="#D4AF37" opacity=".75"/>
      <g fill="#FAF8F5" opacity=".85">
        <rect x="55" y="210" width="22" height="85"/>
        <polygon points="95,300 106,155 117,300"/>
        <rect x="134" y="230" width="25" height="68"/>
      </g>
      <text x="30" y="65" fill="#D4AF37" font-family="Arial" font-size="36" font-weight="bold">${String(i + 1).padStart(2, '0')}</text>
    </svg>`;
  }

  function fmt(b) {
    const i = b.indexOf(': ');
    return i > 0 && i < 34 ? `<b>${b.slice(0, i + 1)}</b>${b.slice(i + 1)}` : b;
  }

  function setImg(f) {
    const i = f.dataset.i, src = localStorage.getItem(LS + 'img' + i);
    f.innerHTML = '';
    if (src) {
      const im = new Image();
      im.src = src;
      im.onerror = () => f.innerHTML = ph(+i);
      f.appendChild(im);
    } else {
      f.innerHTML = ph(+i);
    }
  }

  function card(i) {
    const s = S[i];
    return `<div class="card">
      <div class="num">${String(i + 1).padStart(2, '0')}</div>
      <div class="txt">
        <h2 class="ed" data-k="t${i}">${s.t}</h2>
        <ul>${s.b.map((b, j) => `<li class="ed${b.startsWith('Takeaway') ? ' take' : ''}" data-k="b${i}_${j}">${fmt(b)}</li>`).join('')}</ul>
      </div>
      <div class="img" data-i="${i}"></div>
    </div>`;
  }

  // 3. Build Nodes
  S.forEach((s, i) => {
    if (i === N - 1) {
      refs.innerHTML = card(i);
      nodes.push(refs);
      return;
    }
    const n = document.createElement('div');
    n.className = 'node';
    n.innerHTML = card(i);
    n.style.cssText = `left:${P[i][0]}px;top:${P[i][1]}px;transform:translate(-50%,-50%) rotate(${P[i][2]}deg)`;
    n.addEventListener('click', () => {
      if (!document.body.classList.contains('edit')) go(i);
    });
    world.appendChild(n);
    nodes.push(n);
  });

  // Inline Editing Listeners
  document.querySelectorAll('.ed').forEach(e => {
    const v = localStorage.getItem(LS + e.dataset.k);
    if (v !== null) e.innerHTML = v;
    e.addEventListener('input', () => {
      localStorage.setItem(LS + e.dataset.k, e.innerHTML);
      cam();
    });
  });

  document.querySelectorAll('.img').forEach(f => {
    setImg(f);
    f.addEventListener('click', ev => {
      if (!document.body.classList.contains('edit')) return;
      ev.stopPropagation();
      imgTarget = f;
      document.getElementById('url').value = '';
      document.getElementById('file').value = '';
      dlg.classList.add('on');
    });
  });

  // 4. Camera Control Logic
  function cam() {
    const W = innerWidth, H = innerHeight;
    let x, y, s, r, cx = W / 2;
    if (cur === N - 1) {
      const aw = W > 900 ? W - 700 : W;
      s = Math.min(aw / WW, H / WH) * .94;
      x = WW / 2; y = WH / 2; r = 0; cx = aw / 2;
    } else {
      const el = nodes[cur];
      s = Math.min(W / (el.offsetWidth + 240), H / (el.offsetHeight + 200));
      x = P[cur][0]; y = P[cur][1]; r = P[cur][2];
    }
    world.style.transform = `translate(${cx}px,${H / 2}px) scale(${s}) rotate(${-r}deg) translate(${-x}px,${-y}px)`;
  }

  function go(i) {
    cur = Math.max(0, Math.min(N - 1, i));
    cam();
    refs.classList.toggle('show', cur === N - 1);
    document.getElementById('count').textContent = (cur + 1) + '/' + N;
  }

  // 5. Controls & Modals
  document.getElementById('prev').onclick = () => go(cur - 1);
  document.getElementById('next').onclick = () => go(cur + 1);

  addEventListener('keydown', e => {
    const t = e.target;
    if (t.isContentEditable || t.tagName === 'INPUT') return;
    if (['ArrowRight', ' ', 'PageDown'].includes(e.key)) { e.preventDefault(); go(cur + 1); }
    if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(cur - 1); }
  });

  addEventListener('resize', cam);

  const editBtn = document.getElementById('edit');
  editBtn.onclick = () => {
    const on = document.body.classList.toggle('edit');
    editBtn.textContent = 'Edit Mode: ' + (on ? 'ON' : 'OFF');
    document.querySelectorAll('.ed').forEach(e => e.contentEditable = on ? 'true' : 'false');
  };

  const dlg = document.getElementById('dlg');
  function saveImg(src) {
    if (!imgTarget) return;
    const k = LS + 'img' + imgTarget.dataset.i;
    try {
      src ? localStorage.setItem(k, src) : localStorage.removeItem(k);
    } catch (err) {
      alert('Gambar terlalu besar untuk localStorage. Gunakan URL gambar.');
      return;
    }
    setImg(imgTarget);
    dlg.classList.remove('on');
  }

  document.getElementById('useUrl').onclick = () => {
    const u = document.getElementById('url').value.trim();
    if (u) saveImg(u);
  };
  document.getElementById('file').onchange = e => {
    const f = e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => saveImg(r.result);
    r.readAsDataURL(f);
  };
  document.getElementById('reset').onclick = () => saveImg('');
  document.getElementById('close').onclick = () => dlg.classList.remove('on');
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.classList.remove('on'); });

  // Init
  world.style.transition = 'none';
  go(0);
  requestAnimationFrame(() => requestAnimationFrame(() => world.style.transition = ''));
});