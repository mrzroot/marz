// Motion for marz (comparison section): your app's requests travel toward a country border; assets marz flags for that country stop at the border in their status colour, the rest cross. The pointer drags the border, a click switches the country (IR → CN → RU).
(() => {
  const sec = document.querySelector('#compare'); // the hero already has its own radar canvas (fx.js), so this lives in the comparison section
  if (!sec) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'site-motion';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;border-radius:inherit';
  sec.style.position = 'relative';
  sec.style.isolation = 'isolate';
  sec.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0, inside: false };
  let w = 0, h = 0, raf = 0, visible = true, cs = null, rtl = false;
  const color = (name, fb) => cs.getPropertyValue(name).trim() || fb;
  const X = f => (rtl ? 1 - f : f) * w;

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = sec.clientWidth; h = sec.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    frame();
  }

  // --- subject-specific state and drawing ---
  // same entries as the departures board in site.js
  const COUNTRIES = {
    IR: [['Firebase', 'sanctioned'], ['Google Maps', 'sanctioned'], ['YouTube', 'blocked'], ['jsDelivr', 'ok']],
    CN: [['Google Fonts', 'degraded'], ['reCAPTCHA', 'blocked'], ['Gemini API', 'unavailable']],
    RU: [['OpenAI API', 'unavailable'], ['Stripe', 'unavailable'], ['Telegram', 'ok']]
  };
  const VAR = { blocked: ['--red', '#ff5d5d'], sanctioned: ['--mag', '#e07cff'], unavailable: ['--orange', '#ffa53b'], degraded: ['--yellow', '#e8d36b'], ok: ['--green', '#53d98a'] };
  const ORDER = ['IR', 'CN', 'RU'];
  let cc = 'IR', lanes = [], border = 0.82;
  const setCountry = c => { cc = c; lanes = COUNTRIES[c].map(([name, st], i) => ({ name, st, f: -i * 0.18, hold: 0 })); };
  setCountry('IR');

  function step() {
    const want = pointer.inside ? Math.min(0.92, Math.max(0.72, rtl ? 1 - pointer.x / w : pointer.x / w)) : 0.82;
    border += (want - border) * 0.08;
    for (const l of lanes) {
      const stops = l.st !== 'ok';
      if (l.hold) { if (--l.hold === 0) l.f = 0; continue; }
      l.f += 0.004;
      if (stops && l.f >= border - 0.6) { l.f = border - 0.6; l.hold = 110; } // f runs 0..0.38 from the app (0.6) to the inline-end edge
      if (l.f > 0.38) l.f = 0;
    }
  }

  function draw() {
    const ink = color('--ink', '#ecebe6'), amber = color('--amber', '#ffc531'), muted = color('--muted', '#9d9b94');
    const top = 34, gap = 20, bx = X(border);
    ctx.font = '10px ui-monospace, Menlo, Consolas, monospace'; ctx.direction = 'ltr'; ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.3; ctx.strokeStyle = amber; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(bx, top - 18); ctx.lineTo(bx, top + gap * 4); ctx.stroke(); ctx.setLineDash([]);
    ctx.textAlign = 'center'; ctx.fillStyle = amber; ctx.globalAlpha = 0.45; ctx.fillText('border · ' + cc, bx, top - 22);
    lanes.forEach((l, i) => {
      const y = top + i * gap, st = l.hold ? l.st : 'ok', [v, fb] = VAR[st], x = X(0.6 + Math.max(0, l.f));
      ctx.globalAlpha = 0.14; ctx.strokeStyle = muted; ctx.beginPath(); ctx.moveTo(X(0.6), y); ctx.lineTo(X(0.98), y); ctx.stroke();
      ctx.globalAlpha = 0.3; ctx.fillStyle = ink; ctx.textAlign = rtl ? 'left' : 'right'; ctx.fillText(l.name, X(0.6) + (rtl ? 6 : -6), y + 3);
      if (l.f < 0) return;
      ctx.globalAlpha = l.hold ? 0.55 : 0.4; ctx.fillStyle = color(v, fb);
      ctx.beginPath(); ctx.arc(x, y, l.hold ? 5 : 4, 0, Math.PI * 2); ctx.fill();
      if (l.hold) { ctx.textAlign = 'center'; ctx.fillText('✖ ' + l.st, Math.min(Math.max(x, 40), w - 40), y - 8); }
    });
  }

  function frame() {
    cs = getComputedStyle(document.documentElement); rtl = getComputedStyle(sec).direction === 'rtl';
    ctx.clearRect(0, 0, w, h); draw(); ctx.globalAlpha = 1;
  }
  function loop() {
    raf = 0;
    if (!visible || document.hidden || reduced.matches) return;
    step(); frame();
    raf = requestAnimationFrame(loop);
  }
  const start = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const at = e => { const r = sec.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; };

  sec.addEventListener('pointermove', e => { at(e); pointer.inside = true; });
  sec.addEventListener('pointerleave', () => { pointer.inside = false; });
  sec.addEventListener('pointerdown', () => {
    setCountry(ORDER[(ORDER.indexOf(cc) + 1) % ORDER.length]);
    if (reduced.matches) { for (let i = 0; i < 70; i++) step(); frame(); }
  });
  new ResizeObserver(resize).observe(sec);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(sec);
  new MutationObserver(() => { if (reduced.matches) frame(); }).observe(document.documentElement, { attributes: true }); // theme / dir toggles
  document.addEventListener('visibilitychange', start);
  reduced.addEventListener('change', () => { frame(); start(); });
  for (let i = 0; i < 120; i++) step(); // warm up so the first (or reduced-motion) frame already shows stopped assets
  resize(); start();
})();
