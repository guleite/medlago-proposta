/* =========================================================
   MedLago — "Ritmo & Lago" · interactions
   ========================================================= */
(() => {
  'use strict';

  // >>> Número do WhatsApp da clínica (DDI + DDD + número) <<<
  const WHATSAPP = '556138770384';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  $('#year').textContent = new Date().getFullYear();

  /* ---------------- Nav ---------------- */
  const nav = $('#nav');
  const burger = $('.nav__burger');
  const menu = $('#mobileMenu');
  let lastY = 0;
  const progBar = $('.pulse-progress span');
  const progDot = $('.pulse-progress i');

  function onScroll() {
    const y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 40);
    nav.classList.toggle('is-hidden', y > 600 && y > lastY && !menu.classList.contains('is-open'));
    lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? y / max : 0;
    progBar.style.width = (p * 100) + '%';
    progDot.style.left = (p * 100) + '%';
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  burger.addEventListener('click', () => {
    const open = !menu.classList.contains('is-open');
    menu.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  });
  $$('#mobileMenu a, #mobileMenu button').forEach(a => a.addEventListener('click', () => {
    menu.classList.remove('is-open');
    burger.setAttribute('aria-expanded', false);
    document.body.style.overflow = '';
  }));

  /* ---------------- Open status (Brasília) ---------------- */
  function brasiliaNow() {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
    const get = t => parts.find(p => p.type === t).value;
    const days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { d: days[get('weekday')], h: +get('hour') % 24, m: +get('minute') };
  }
  function updateOpen() {
    const { d, h } = brasiliaNow();
    const open = d >= 1 && d <= 5 && h >= 9 && h < 18;
    const chip = $('#statusChip');
    if (chip) {
      chip.classList.toggle('is-open', open);
      $('.status-chip__text', chip).textContent = open ? 'Aberto agora · até 18h' : 'Seg a Sex · 9h às 18h';
    }
    const on = $('#openNow');
    on.classList.toggle('is-open', open);
    on.textContent = open ? 'aberto agora' : 'fechado agora';
  }
  updateOpen();
  setInterval(updateOpen, 60000);

  /* ---------------- Reveal + counters ---------------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      if (e.target.classList.contains('js-count')) countUp(e.target);
      io.unobserve(e.target);
    });
  }, { threshold: .2 });
  $$('.reveal, .js-count').forEach(el => io.observe(el));

  function countUp(el) {
    const to = +el.dataset.to, dur = 1800, t0 = performance.now();
    const tick = now => {
      const p = clamp((now - t0) / dur, 0, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------------- Hero ECG → lake waves ---------------- */
  (function heroEcg() {
    const cv = $('#heroEcg');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    let W, H, dpr, mouseX = -999, mouseY = -999, amp = 1;
    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size(); addEventListener('resize', size);
    $('.hero').addEventListener('pointermove', e => {
      const r = cv.getBoundingClientRect();
      mouseX = e.clientX - r.left; mouseY = e.clientY - r.top;
    });
    $('.hero').addEventListener('pointerleave', () => { mouseX = -999; });

    // one heartbeat (PQRST) as function of phase 0..1
    function beat(p) {
      const g = (c, w, a) => a * Math.exp(-Math.pow((p - c) / w, 2));
      return g(.18, .035, -.12) + g(.30, .012, .14) + g(.33, .012, -1) + g(.36, .012, .35) + g(.58, .06, -.22);
    }
    const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    let t = 0;
    function draw() {
      t += reduce ? 0 : 1;
      ctx.clearRect(0, 0, W, H);
      const period = Math.max(260, W / 4.2);
      const speed = 2.1;
      const offset = t * speed;
      const lines = [{ dy: 0, a: 1 }, { dy: 18, a: .45 }, { dy: 36, a: .22 }];
      lines.forEach((ln, li) => {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 3) {
          const b = ss(W * .42, W * .82, x);          // 0 = ECG, 1 = waves
          const ecgOn = li === 0 ? 1 - b : 0;
          const ph = (((x + offset) % period) + period) % period / period;
          const prox = mouseX > -900 ? Math.exp(-Math.pow((x - mouseX) / 160, 2)) * .6 : 0;
          const ecg = beat(ph) * 70 * (1 + prox) * ecgOn;
          const wave = Math.sin(x * .012 + t * .03 + li * .9) * 9 + Math.sin(x * .021 - t * .02) * 5;
          const y = H * .5 + ln.dy * b + ecg + wave * b + (li ? (1 - b) * ln.dy * .0 : 0);
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        const grad = ctx.createLinearGradient(0, 0, W, 0);
        if (li === 0) {
          grad.addColorStop(0, 'rgba(127,224,181,0)');
          grad.addColorStop(.12, 'rgba(127,224,181,.55)');
          grad.addColorStop(.5, 'rgba(236,213,148,.85)');
          grad.addColorStop(1, 'rgba(210,165,72,.9)');
        } else {
          grad.addColorStop(0, 'rgba(236,213,148,0)');
          grad.addColorStop(.55, 'rgba(236,213,148,0)');
          grad.addColorStop(.85, `rgba(236,213,148,${ln.a})`);
          grad.addColorStop(1, `rgba(210,165,72,${ln.a})`);
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = li === 0 ? 2 : 1.6;
        ctx.shadowColor = 'rgba(236,213,148,.5)';
        ctx.shadowBlur = li === 0 ? 10 : 0;
        ctx.stroke();
      });
      // travelling glow head on ECG part
      const headX = (t * 3.2) % (W * .6);
      const ph = (((headX + offset) % period) + period) % period / period;
      const b = ss(W * .42, W * .82, headX);
      const hy = H * .5 + beat(ph) * 70 * (1 - b) + (Math.sin(headX * .012 + t * .03) * 9 + Math.sin(headX * .021 - t * .02) * 5) * b;
      const rg = ctx.createRadialGradient(headX, hy, 0, headX, hy, 18);
      rg.addColorStop(0, 'rgba(255,255,255,.95)'); rg.addColorStop(.3, 'rgba(127,224,181,.6)'); rg.addColorStop(1, 'rgba(127,224,181,0)');
      ctx.shadowBlur = 0; ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(headX, hy, 18, 0, Math.PI * 2); ctx.fill();
      requestAnimationFrame(draw);
    }
    draw();
  })();

  /* ---------------- Hero art: 3D tilt ---------------- */
  (function heroTilt() {
    const stage = $('#artStage'), hero = $('.hero');
    if (!stage || reduce || matchMedia('(hover: none)').matches) return;
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      stage.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg');
      stage.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg');
    });
    hero.addEventListener('pointerleave', () => { stage.style.setProperty('--ry', '0deg'); stage.style.setProperty('--rx', '0deg'); });
  })();

  /* ---------------- Manifesto fill text ---------------- */
  (function fillText() {
    const el = $('.js-fill-text');
    const golds = ['ritmo.', 'escuta:', 'holístico,', 'integral'];
    el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="w${golds.includes(w) ? ' gold' : ''}">${w}</span>`).join(' ');
    const words = $$('.w', el);
    function upd() {
      const r = el.getBoundingClientRect();
      const p = clamp((innerHeight * .85 - r.top) / (r.height + innerHeight * .35), 0, 1);
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    }
    addEventListener('scroll', upd, { passive: true }); upd();
  })();

  /* ---------------- Cardio monitor ---------------- */
  const EXAMS = [
    { tag: 'CONSULTA', title: 'Consulta cardiológica', text: 'Uma conversa sem pressa com o cardiologista: histórico, sintomas, hábitos e exame clínico para entender o seu coração por inteiro e definir os próximos passos.', tags: ['Atendimento personalizado', 'Na mesma semana', 'Visão integral'], pick: 'Consulta cardiológica' },
    { tag: 'ECG', title: 'Eletrocardiograma', text: 'Registra a atividade elétrica do coração por meio de eletrodos colocados na pele. É rápido, indolor e fundamental para avaliar o ritmo e a frequência cardíaca.', tags: ['Rápido', 'Indolor', 'Não invasivo'], pick: 'Eletrocardiograma' },
    { tag: 'ECO', title: 'Ecocardiograma', text: 'O ultrassom do coração. Mostra em tempo real o tamanho das cavidades, o funcionamento das válvulas e a força com que o músculo cardíaco bombeia o sangue.', tags: ['Imagem em tempo real', 'Sem radiação', 'Não invasivo'], pick: 'Ecocardiograma' },
    { tag: 'HOLTER 24H', title: 'Holter 24 horas', text: 'Um gravador portátil registra o ritmo do seu coração durante um dia inteiro da sua rotina, revelando alterações que não aparecem em um exame pontual.', tags: ['Portátil', 'Rotina normal', '24 horas'], pick: 'Holter 24h' },
    { tag: 'HOLTER 7D', title: 'Holter de 7 dias', text: 'Monitorização prolongada do ritmo cardíaco, indicada para investigar palpitações e arritmias que acontecem de forma ocasional.', tags: ['Monitorização prolongada', 'Arritmias ocasionais'], pick: 'Holter 7 dias' },
    { tag: 'MAPA', title: 'MAPA · Pressão 24h', text: 'A Monitorização Ambulatorial da Pressão Arterial mede sua pressão automaticamente ao longo de 24 horas — inclusive durante o sono — para um diagnóstico mais fiel.', tags: ['24 horas', 'Inclui o sono', 'Hipertensão'], pick: 'MAPA' },
    { tag: 'DOPPLER', title: 'Doppler de carótidas', text: 'Ultrassom das artérias do pescoço que levam sangue ao cérebro. Avalia o fluxo sanguíneo e a presença de placas, um importante exame de prevenção.', tags: ['Ultrassom vascular', 'Sem radiação', 'Prevenção'], pick: 'Doppler de carótidas' },
    { tag: 'ERGOMÉTRICO', title: 'Teste ergométrico', text: 'O teste de esforço avalia como o coração responde ao exercício na esteira, com monitorização contínua conduzida por especialistas altamente qualificados.', tags: ['Esteira', 'Monitorização contínua', 'Especialistas'], pick: 'Teste ergométrico' },
    { tag: 'CARDIOPULMONAR', title: 'Teste cardiopulmonar', text: 'Une o teste de esforço à análise dos gases respiratórios e mede com precisão a sua capacidade funcional — referência para atletas e para o acompanhamento cardíaco e pulmonar.', tags: ['Análise de gases', 'Capacidade funcional', 'Atletas'], pick: 'Teste cardiopulmonar' }
  ];

  (function monitor() {
    const n = EXAMS.length, VW = 1200, base = 150;
    const xs = EXAMS.map((_, i) => 80 + i * ((VW - 160) / (n - 1)));
    let d = `M0 ${base}`;
    const peaks = [];
    xs.forEach((x, i) => {
      const r = 34 + (i % 3) * 8;
      d += ` L${x - 58} ${base} Q${x - 44} ${base - 16} ${x - 30} ${base} L${x - 12} ${base} L${x - 6} ${base + 12} L${x} ${r} L${x + 7} ${base + 52} L${x + 13} ${base} L${x + 30} ${base} Q${x + 48} ${base - 26} ${x + 66} ${base}`;
      peaks.push({ x, y: r });
    });
    d += ` L${VW} ${base}`;
    const bg = $('#traceBg'), fg = $('#traceFg');
    bg.setAttribute('d', d); fg.setAttribute('d', d);
    const len = fg.getTotalLength();
    fg.style.strokeDasharray = len;
    fg.style.strokeDashoffset = len;
    fg.style.transition = 'stroke-dashoffset 1s cubic-bezier(.22,.8,.2,1)';

    // portion of path length at each peak
    const peakLen = [];
    (function () {
      let li = 0;
      for (let L = 0; L <= len && li < n; L += 2) {
        const pt = fg.getPointAtLength(L);
        if (pt.x >= xs[li]) { peakLen.push(L); li++; }
      }
    })();

    const nodes = $('#monitorNodes'), tabs = $('#monitorTabs'), detail = $('#monitorDetail'), scan = $('#monitorScan');
    EXAMS.forEach((e, i) => {
      const b = document.createElement('button');
      b.className = 'mnode'; b.type = 'button';
      b.setAttribute('aria-label', e.title);
      b.style.left = (peaks[i].x / VW * 100) + '%';
      b.style.top = `calc(50% + ${peaks[i].y - 130}px)`;
      b.innerHTML = `<span>${e.tag}</span>`;
      b.addEventListener('click', () => { stopAuto(); select(i); });
      nodes.appendChild(b);
      const t = document.createElement('button');
      t.type = 'button'; t.setAttribute('role', 'tab'); t.textContent = e.title.replace(' · Pressão 24h', '');
      t.addEventListener('click', () => { stopAuto(); select(i); });
      tabs.appendChild(t);
    });
    let cur = -1;
    function select(i) {
      if (i === cur) return; cur = i;
      $$('.mnode', nodes).forEach((nd, k) => nd.classList.toggle('is-active', k === i));
      $$('button', tabs).forEach((t, k) => { t.classList.toggle('is-active', k === i); t.setAttribute('aria-selected', k === i); });
      fg.style.strokeDashoffset = len - (peakLen[i] + 40);
      scan.style.left = `calc(${(peaks[i].x / VW * 100)}% - 110px)`;
      const e = EXAMS[i];
      detail.innerHTML = `
        <span class="md-kicker">${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')} · ${e.tag}</span>
        <h3>${e.title}</h3>
        <p>${e.text}</p>
        <div class="md-tags">${e.tags.map(t => `<span>${t}</span>`).join('')}</div>
        <button class="btn btn--gold btn--sm" type="button">Agendar ${i === 0 ? 'consulta' : 'este exame'} <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>`;
      $('button', detail).addEventListener('click', () => {
        if (i === 0) openForm({ servico: 'Consulta cardiológica' });
        else openForm({ servico: 'Exames do coração', detalhes: [e.pick] });
      });
    }
    select(0);

    // autoplay while visible
    let auto = null, visible = false, touched = false;
    function stopAuto() { touched = true; clearInterval(auto); auto = null; }
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible && !touched && !auto) auto = setInterval(() => select((cur + 1) % n), 5200);
      if (!visible && auto) { clearInterval(auto); auto = null; }
    }, { threshold: .35 }).observe($('#monitor'));

    // live bpm
    const bpm = $('#bpm');
    setInterval(() => { bpm.textContent = 68 + Math.round(Math.random() * 8); }, 1400);
  })();

  /* ---------------- Duo parallax ---------------- */
  (function duoPar() {
    const img = $('.duo__img img');
    addEventListener('scroll', () => {
      const r = img.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      img.style.setProperty('--py', (p * -40).toFixed(1) + 'px');
    }, { passive: true });
  })();

  /* ---------------- Sonar (ultrasound) ---------------- */
  const US = [
    { k: 'Abdome', area: 'ABDOME', items: [['Abdome total', ''], ['Abdome superior', ''], ['Parede abdominal', ''], ['Aorta e ilíacas abdominais', 'vascular']], blob: [{ x: -.12, y: .55, rx: .2, ry: .12 }, { x: .14, y: .62, rx: .12, ry: .08 }] },
    { k: 'Rins & próstata', area: 'UROLOGIA', items: [['Rins e vias urinárias', ''], ['Próstata por via abdominal', ''], ['Abdome inferior masculino', '']], blob: [{ x: -.13, y: .58, rx: .1, ry: .16 }, { x: .13, y: .58, rx: .1, ry: .16 }] },
    { k: 'Saúde da mulher', area: 'PELVE', items: [['Abdome inferior feminino', ''], ['Pélvica por via abdominal', 'com ou sem doppler'], ['Transvaginal', ''], ['Transvaginal com doppler', 'doppler']], blob: [{ x: 0, y: .6, rx: .16, ry: .11 }] },
    { k: 'Gestação', area: 'OBSTETRÍCIA', items: [['Gestacional de 1º trimestre', 'com ou sem doppler'], ['Gestacional de 2º e 3º trimestres', 'com ou sem doppler']], blob: [{ x: 0, y: .58, rx: .22, ry: .17 }, { x: .04, y: .55, rx: .07, ry: .06 }] },
    { k: 'Tireoide & mamas', area: 'SUPERFICIAL', items: [['Tireoide', 'com ou sem doppler'], ['Mamas com extensão axilar', ''], ['PAAF de nódulos de tireoide', 'punção guiada'], ['PAAF de nódulos de mama', 'punção guiada']], blob: [{ x: -.1, y: .42, rx: .09, ry: .14 }, { x: .1, y: .42, rx: .09, ry: .14 }] }
  ];
  (function sonar() {
    const cv = $('#sonarCanvas'), ctx = cv.getContext('2d');
    const tabs = $('#sonarTabs'), list = $('#sonarList'), area = $('#sonarArea');
    let W, H, dpr, noise;
    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      noise = document.createElement('canvas');
      noise.width = W; noise.height = H;
      const nc = noise.getContext('2d'), id = nc.createImageData(W, H);
      for (let i = 0; i < id.data.length; i += 4) {
        const v = Math.random() < .5 ? Math.random() * 160 : Math.random() * 60;
        id.data[i] = v * .95; id.data[i + 1] = v * .98; id.data[i + 2] = v; id.data[i + 3] = 255;
      }
      nc.putImageData(id, 0, 0);
    }
    size(); addEventListener('resize', size);

    let blobs = US[0].blob.map(b => ({ ...b })), target = US[0].blob;
    function setCat(i) {
      $$('button', tabs).forEach((b, k) => { b.classList.toggle('is-active', k === i); b.setAttribute('aria-selected', k === i); });
      area.textContent = US[i].area;
      list.innerHTML = US[i].items.map((it, k) => `<li style="animation-delay:${k * .07}s">${it[0]}${it[1] ? `<small>${it[1]}</small>` : ''}</li>`).join('');
      target = US[i].blob;
      while (blobs.length < target.length) blobs.push({ ...target[blobs.length], rx: 0, ry: 0 });
    }
    US.forEach((u, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = u.k;
      b.addEventListener('click', () => setCat(i));
      tabs.appendChild(b);
    });
    setCat(0);

    let t = 0, running = false;
    new IntersectionObserver(([e]) => { running = e.isIntersecting; if (running) loop(); }).observe(cv);
    function loop() {
      if (!running) return;
      t += reduce ? 0 : 1;
      const ax = W / 2, ay = H * .06, R = H * .92, span = .62; // radians half-angle
      ctx.clearRect(0, 0, W, H);
      // fan
      ctx.save();
      ctx.beginPath(); ctx.moveTo(ax, ay);
      ctx.arc(ax, ay, R, Math.PI / 2 + span, Math.PI / 2 - span, true);
      ctx.closePath(); ctx.clip();
      ctx.globalAlpha = .55;
      ctx.drawImage(noise, (t * .3) % 3, 0);
      ctx.globalAlpha = 1;
      // depth darkening
      const dg = ctx.createRadialGradient(ax, ay, 0, ax, ay, R);
      dg.addColorStop(0, 'rgba(6,14,29,0)'); dg.addColorStop(.7, 'rgba(6,14,29,.15)'); dg.addColorStop(1, 'rgba(6,14,29,.85)');
      ctx.fillStyle = dg; ctx.fillRect(0, 0, W, H);
      // organ blobs (dark anechoic shapes with bright rim)
      blobs.forEach((b, i) => {
        const tg = target[i] || { x: b.x, y: b.y, rx: 0, ry: 0 };
        b.x = lerp(b.x, tg.x, .06); b.y = lerp(b.y, tg.y, .06); b.rx = lerp(b.rx, tg.rx, .06); b.ry = lerp(b.ry, tg.ry, .06);
        if (b.rx < .005) return;
        const cx = ax + b.x * W, cy = b.y * H, breathe = 1 + Math.sin(t * .03 + i) * .03;
        ctx.save(); ctx.translate(cx, cy); ctx.scale(b.rx * W * breathe, b.ry * H * breathe);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, 'rgba(4,9,18,.95)'); g.addColorStop(.75, 'rgba(4,9,18,.85)'); g.addColorStop(.9, 'rgba(220,228,235,.35)'); g.addColorStop(1, 'rgba(220,228,235,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      });
      blobs = blobs.filter((b, i) => i < target.length || b.rx > .005);
      // sweep line
      const sw = Math.sin(t * .018) * span;
      const ang = Math.PI / 2 + sw;
      const ex = ax + Math.cos(ang) * R, ey = ay + Math.sin(ang) * R;
      const lg = ctx.createLinearGradient(ax, ay, ex, ey);
      lg.addColorStop(0, 'rgba(236,213,148,.9)'); lg.addColorStop(1, 'rgba(236,213,148,0)');
      ctx.strokeStyle = lg; ctx.lineWidth = 2; ctx.shadowColor = 'rgba(236,213,148,.8)'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.restore();
      // fan outline + depth arcs
      ctx.strokeStyle = 'rgba(236,213,148,.25)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.arc(ax, ay, R, Math.PI / 2 + span, Math.PI / 2 - span, true); ctx.closePath(); ctx.stroke();
      ctx.setLineDash([2, 6]); ctx.strokeStyle = 'rgba(236,213,148,.12)';
      [.3, .55, .8].forEach(f => { ctx.beginPath(); ctx.arc(ax, ay, R * f, Math.PI / 2 + span, Math.PI / 2 - span, true); ctx.stroke(); });
      ctx.setLineDash([]);
      // depth scale
      ctx.fillStyle = 'rgba(236,213,148,.55)'; ctx.font = '10px ui-monospace, Menlo, monospace';
      for (let k = 0; k <= 8; k++) {
        const yy = ay + (H * .8) * k / 8;
        ctx.fillRect(W - 26, yy, k % 2 ? 4 : 8, 1);
        if (k % 2 === 0) ctx.fillText(k * 2, W - 44, yy + 3);
      }
      requestAnimationFrame(loop);
    }
  })();

  /* ---------------- Journey dial ---------------- */
  (function journey() {
    const ticks = $('#dialTicks');
    for (let i = 0; i < 72; i++) {
      const a = i / 72 * Math.PI * 2, major = i % 12 === 0;
      const r1 = 82, r2 = major ? 72 : 77;
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      l.setAttribute('x1', 110 + Math.cos(a) * r1); l.setAttribute('y1', 110 + Math.sin(a) * r1);
      l.setAttribute('x2', 110 + Math.cos(a) * r2); l.setAttribute('y2', 110 + Math.sin(a) * r2);
      if (major) l.classList.add('major');
      ticks.appendChild(l);
    }
    const fill = $('#dialFill'), num = $('#dialNum'), C = 2 * Math.PI * 96;
    const steps = $$('.jstep'), list = $('.journey__steps');
    function upd() {
      const r = list.getBoundingClientRect();
      const p = clamp((innerHeight * .6 - r.top) / (r.height - innerHeight * .4), 0, 1);
      const h = Math.round(p * 72);
      num.textContent = h;
      fill.style.strokeDashoffset = C * (1 - p);
      let active = 0;
      steps.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .62) active = i; });
      steps.forEach((s, i) => s.classList.toggle('is-active', i <= active && r.top < innerHeight * .7));
    }
    addEventListener('scroll', upd, { passive: true }); upd();
  })();

  /* ---------------- Lake gallery (drag + inertia + ripple) ---------------- */
  (function lake() {
    const wrap = $('#lake'), track = $('#lakeTrack'), prog = $('#lakeProgress');
    $$('.lake__item', track).forEach(f => f.style.setProperty('--img', `url("${$('img', f).src}")`));
    let x = 0, v = 0, dragging = false, sx = 0, lx = 0, min = 0, idle = 0, inView = false;
    const calc = () => { min = Math.min(0, wrap.clientWidth - track.scrollWidth - parseFloat(getComputedStyle(wrap).paddingLeft)); };
    calc(); addEventListener('resize', calc); addEventListener('load', calc);
    wrap.addEventListener('pointerdown', e => { dragging = true; sx = e.clientX; lx = x; v = 0; wrap.classList.add('is-dragging'); wrap.setPointerCapture(e.pointerId); });
    wrap.addEventListener('pointermove', e => {
      if (!dragging) return;
      const nx = lx + (e.clientX - sx);
      v = nx - x; x = nx; idle = 0;
    });
    const end = () => { dragging = false; wrap.classList.remove('is-dragging'); };
    wrap.addEventListener('pointerup', end); wrap.addEventListener('pointercancel', end);
    wrap.addEventListener('wheel', e => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); v -= e.deltaX * .25; idle = 0; }
    }, { passive: false });
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; }).observe(wrap);
    const turb = $('#rippleTurb');
    let t = 0;
    function loop() {
      if (inView) {
        t++;
        if (!dragging) {
          x += v; v *= .93;
          idle++;
          if (idle > 180 && !reduce) x -= .35; // gentle drift
          if (x > 0) { x = lerp(x, 0, .12); v *= .5; }
          if (x < min) { if (idle > 180) { x = lerp(x, 0, .02); } else { x = lerp(x, min, .12); v *= .5; } }
        }
        track.style.transform = `translate3d(${x}px,0,0)`;
        const p = min ? clamp(x / min, 0, 1) : 0;
        prog.style.left = (p * 80) + '%';
        if (t % 3 === 0 && !reduce) turb.setAttribute('baseFrequency', `${0.006 + Math.sin(t * .01) * .002} ${0.06 + Math.sin(t * .013) * .015}`);
      }
      requestAnimationFrame(loop);
    }
    loop();
  })();

  /* ---------------- Convênio check ---------------- */
  const KNOWN = ['Pró-Saúde TJDFT', 'TJDFT', 'INAS', 'GDF Saúde', 'Plan-Assiste', 'Plan Assiste', 'MPU', 'Saúde Caixa', 'Caixa', 'SIS Senado', 'Senado', 'Saúde BRB', 'BRB'];
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  $('#convCheck').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('#convInput').value.trim(), msg = $('#convMsg');
    if (!v) { msg.textContent = 'Digite o nome do seu convênio para verificarmos.'; return; }
    const hit = KNOWN.some(k => norm(v).includes(norm(k)) || norm(k).includes(norm(v)) && norm(v).length > 2);
    msg.innerHTML = hit
      ? `✓ Boa notícia: <b>${escapeHtml(v)}</b> faz parte da nossa rede. <button type="button">Agendar com este convênio</button>`
      : `Atendemos mais de 40 convênios — vamos confirmar o <b>${escapeHtml(v)}</b> para você. <button type="button">Confirmar pelo WhatsApp</button>`;
    $('button', msg).addEventListener('click', () => openForm({ pagamento: 'Convênio', convenio: v }));
  });
  function escapeHtml(s) { return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  /* ---------------- Finale waves ---------------- */
  (function finale() {
    const paths = $$('.fw');
    let t = 0, on = false;
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) loop(); }).observe($('.finale'));
    function loop() {
      if (!on) return;
      t += reduce ? 0 : 1;
      paths.forEach((p, i) => {
        let d = '';
        for (let x = 0; x <= 1440; x += 24) {
          const y = 190 + i * 34 + Math.sin(x * .006 + t * .02 + i * .8) * (26 - i * 4) + Math.sin(x * .013 - t * .013) * 10;
          d += (x ? ' L' : 'M') + x + ' ' + y.toFixed(1);
        }
        p.setAttribute('d', d);
      });
      requestAnimationFrame(loop);
    }
  })();

  /* ---------------- WA float tooltip ---------------- */
  setTimeout(() => { const w = $('.wa-float'); w.classList.add('show-tip'); setTimeout(() => w.classList.remove('show-tip'), 4200); }, 3500);

  /* =========================================================
     TRIAGEM (form)
     ========================================================= */
  const tri = $('#tri'), form = $('#triForm'), steps = $$('.tri__step', form);
  const btnNext = $('#triNext'), btnBack = $('#triBack'), err = $('#triError');
  const ecg = $('#triEcg'), ecgLen = ecg.getTotalLength();
  ecg.style.strokeDasharray = ecgLen;
  const TOTAL = 5;
  let step = 1, lastFocus = null;
  const state = {};

  const STEP2 = {
    'Consulta cardiológica': { title: 'É a sua primeira consulta conosco?', hint: 'Assim já reservamos o tempo ideal para você.', type: 'radio', opts: ['Primeira consulta', 'Retorno', 'Segunda opinião'] },
    'Exames do coração': { title: 'Quais exames você precisa?', hint: 'Pode marcar mais de um — ou “ainda não sei”.', type: 'checkbox', opts: ['Eletrocardiograma', 'Ecocardiograma', 'Holter 24h', 'Holter 7 dias', 'MAPA', 'Doppler de carótidas', 'Teste ergométrico', 'Teste cardiopulmonar', 'Ainda não sei'] },
    'Ultrassonografia': { title: 'Qual região será examinada?', hint: 'Pode marcar mais de uma opção.', type: 'checkbox', opts: ['Abdome', 'Rins e vias urinárias', 'Próstata', 'Pélvica / Transvaginal', 'Gestacional', 'Tireoide', 'Mamas', 'PAAF (punção)', 'Outra'] },
    'Risco cirúrgico': { title: 'Sua cirurgia já tem data marcada?', hint: 'Priorizamos quem está com a cirurgia próxima.', type: 'radio', opts: ['Sim, nas próximas 2 semanas', 'Sim, em mais de 2 semanas', 'Ainda não tem data'] },
    'Check-up cardiológico': { title: 'O que motiva o seu check-up?', hint: 'Escolha a opção principal.', type: 'radio', opts: ['Prevenção de rotina', 'Tenho algum sintoma', 'Histórico familiar', 'Prática de esportes'] }
  };

  function buildStep2() {
    const cfg = STEP2[state.servico];
    if (!cfg) return;
    $('#step2Title').textContent = cfg.title;
    $('#step2Hint').textContent = cfg.hint;
    const prev = state.detalhes || [];
    $('#step2Opts').innerHTML = cfg.opts.map(o => `<label class="chip"><input type="${cfg.type}" name="detalhe" value="${o}" ${prev.includes(o) ? 'checked' : ''}><span>${o}</span></label>`).join('');
  }

  function readState() {
    const fd = new FormData(form);
    state.servico = fd.get('servico') || state.servico;
    state.detalhes = fd.getAll('detalhe');
    state.pagamento = fd.get('pagamento') || '';
    state.convenio = ($('#triConv').value || '').trim();
    state.periodo = fd.get('periodo') || '';
    state.prazo = fd.get('prazo') || '';
    state.nome = ($('#triNome').value || '').trim();
    state.tel = ($('#triTel').value || '').trim();
    state.obs = ($('#triObs').value || '').trim();
  }

  function summary() {
    readState();
    const rows = [];
    if (state.servico) rows.push(['Serviço', state.servico]);
    if (state.detalhes.length) rows.push(['Detalhes', state.detalhes.join(', ')]);
    if (state.pagamento) rows.push(['Atendimento', state.pagamento === 'Convênio' && state.convenio ? `Convênio · ${state.convenio}` : state.pagamento]);
    if (state.periodo || state.prazo) rows.push(['Preferência', [state.periodo, state.prazo].filter(Boolean).join(' · ')]);
    if (state.nome) rows.push(['Nome', state.nome]);
    $('#triSummaryList').innerHTML = rows.length
      ? rows.map(r => `<li><b>${r[0]}</b><span>${escapeHtml(r[1])}</span></li>`).join('')
      : '<li class="muted">Suas respostas aparecem aqui.</li>';
  }

  function go(n, dir = 1) {
    step = n;
    steps.forEach(s => {
      const on = +s.dataset.step === n;
      s.classList.toggle('is-active', on);
      s.classList.toggle('is-back', on && dir < 0);
    });
    btnBack.classList.toggle('is-visible', n > 1);
    btnNext.classList.toggle('is-final', n === TOTAL);
    btnNext.innerHTML = n === TOTAL
      ? 'Enviar para o WhatsApp <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
      : 'Continuar <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    $('#triStepNum').textContent = n;
    ecg.style.strokeDashoffset = ecgLen * (1 - (n - 1) / TOTAL) ;
    err.textContent = '';
    summary();
    const first = $('.tri__step.is-active input:not([type=hidden])', form);
    if (first && tri.classList.contains('is-open')) setTimeout(() => first.focus({ preventScroll: true }), 350);
  }

  function validate() {
    readState();
    let m = '';
    if (step === 1 && !state.servico) m = 'Escolha uma opção para continuar.';
    if (step === 2 && !state.detalhes.length) m = 'Selecione ao menos uma opção.';
    if (step === 3) {
      if (!state.pagamento) m = 'Informe se o atendimento será por convênio ou particular.';
      else if (state.pagamento === 'Convênio' && state.convenio.length < 2) m = 'Digite o nome do seu convênio.';
    }
    if (step === 4 && (!state.periodo || !state.prazo)) m = 'Escolha o período e para quando você precisa.';
    if (step === 5) {
      const digits = state.tel.replace(/\D/g, '');
      $('#triNome').parentElement.classList.toggle('is-invalid', state.nome.length < 3);
      $('#triTel').parentElement.classList.toggle('is-invalid', digits.length < 10);
      if (state.nome.length < 3) m = 'Digite seu nome completo.';
      else if (digits.length < 10) m = 'Digite um WhatsApp válido com DDD.';
      else if (!$('#triConsent').checked) m = 'Marque a autorização de contato para continuar.';
    }
    if (m) {
      err.textContent = m;
      const dlg = $('.tri__dialog'); dlg.classList.remove('shake'); void dlg.offsetWidth; dlg.classList.add('shake');
      return false;
    }
    return true;
  }

  btnNext.addEventListener('click', () => {
    if (!validate()) return;
    if (step === 1) buildStep2();
    if (step < TOTAL) go(step + 1);
    else submit();
  });
  btnBack.addEventListener('click', () => { if (step > 1) go(step - 1, -1); });

  // auto-advance on single choice steps
  form.addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'servico') { state.detalhes = []; summary(); setTimeout(() => { if (step === 1 && validate()) { buildStep2(); go(2); } }, 380); }
    else if (t.name === 'detalhe' && t.type === 'radio') { summary(); setTimeout(() => { if (step === 2 && validate()) go(3); }, 380); }
    else if (t.name === 'detalhe' && t.value === 'Ainda não sei' && t.checked) { $$('input[name=detalhe]', form).forEach(i => { if (i !== t) i.checked = false; }); summary(); }
    else if (t.name === 'detalhe' && t.checked) { const n = $('input[name=detalhe][value="Ainda não sei"]', form); if (n) n.checked = false; summary(); }
    else if (t.name === 'pagamento') {
      const pill = $('.seg__pill'), conv = t.value === 'Convênio';
      pill.style.setProperty('--o', 1); pill.style.setProperty('--x', conv ? '0%' : '100%');
      $('#convField').classList.toggle('is-shown', conv);
      if (conv) setTimeout(() => $('#triConv').focus(), 300);
      else setTimeout(() => { if (step === 3 && validate()) go(4); }, 420);
      summary();
    } else summary();
  });
  form.addEventListener('input', e => { if (e.target.matches('#triConv, #triNome')) summary(); });
  form.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); btnNext.click(); }
  });

  // phone mask
  $('#triTel').addEventListener('input', e => {
    let d = e.target.value.replace(/\D/g, '').slice(0, 11);
    let out = d;
    if (d.length > 2) out = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length > 7) out = `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
    e.target.value = out;
  });

  function buildMessage() {
    const L = [];
    L.push('Olá, MedLago! Fiz a triagem pelo site e gostaria de agendar.');
    L.push('');
    L.push(`*Nome:* ${state.nome}`);
    L.push(`*WhatsApp:* ${state.tel}`);
    L.push(`*Procuro:* ${state.servico}`);
    if (state.detalhes.length) L.push(`*Detalhes:* ${state.detalhes.join(', ')}`);
    L.push(`*Atendimento:* ${state.pagamento === 'Convênio' ? 'Convênio — ' + state.convenio : 'Particular'}`);
    L.push(`*Preferência:* ${state.periodo} · ${state.prazo}`);
    if (state.obs) L.push(`*Observações:* ${state.obs}`);
    return L.join('\n');
  }

  function submit() {
    readState();
    const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(buildMessage())}`;
    ecg.style.strokeDashoffset = 0;
    window.open(url, '_blank', 'noopener');
    form.hidden = true;
    err.textContent = '';
    const done = $('#triDone');
    done.hidden = false;
    $('#doneName').textContent = state.nome.split(' ')[0];
    $('#doneWa').href = url;
    done.classList.remove('play'); void done.offsetWidth; done.classList.add('play');
    $('#triStepNum').textContent = '5';
    $('.tri__step-label').innerHTML = '<span>✓</span> Triagem concluída';
  }

  function resetForm() {
    form.reset();
    Object.keys(state).forEach(k => delete state[k]);
    $('.seg__pill').style.setProperty('--o', 0);
    $('#convField').classList.remove('is-shown');
    $$('.field.is-invalid', form).forEach(f => f.classList.remove('is-invalid'));
    form.hidden = false;
    $('#triDone').hidden = true;
    $('#triDone').classList.remove('play');
    $('.tri__step-label').innerHTML = '<span id="triStepNum">1</span> de 5 batimentos';
    go(1);
  }
  $('#doneRedo').addEventListener('click', resetForm);

  function openForm(preset = {}) {
    lastFocus = document.activeElement;
    if (!$('#triDone').hidden) resetForm();
    let target = step;
    if (preset.servico) {
      const r = $(`input[name=servico][value="${preset.servico}"]`, form);
      if (r) { r.checked = true; state.servico = preset.servico; state.detalhes = preset.detalhes || []; buildStep2(); target = 2; }
    }
    if (preset.pagamento) {
      const r = $(`input[name=pagamento][value="${preset.pagamento}"]`, form);
      if (r) {
        r.checked = true;
        const pill = $('.seg__pill'); pill.style.setProperty('--o', 1); pill.style.setProperty('--x', '0%');
        $('#convField').classList.add('is-shown');
        $('#triConv').value = preset.convenio || '';
      }
    }
    tri.classList.add('is-open');
    tri.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    go(target);
  }
  function closeForm() {
    tri.classList.remove('is-open');
    tri.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  const PRESETS = {
    risco: { servico: 'Risco cirúrgico' },
    checkup: { servico: 'Check-up cardiológico' },
    ultrassom: { servico: 'Ultrassonografia' }
  };
  $$('.js-open-form').forEach(b => b.addEventListener('click', () => openForm(PRESETS[b.dataset.preset] || {})));
  $$('[data-close]', tri).forEach(b => b.addEventListener('click', closeForm));
  document.addEventListener('keydown', e => {
    if (!tri.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeForm();
    if (e.key === 'Tab') {
      const f = $$('button, input, textarea, a[href]', $('.tri__dialog')).filter(el => el.offsetParent !== null && !el.disabled);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  go(1);
})();
