const $ = (id) => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 3D scenes further down are prepared one at a time and between scrolls, so they never stop a scroll halfway.
   A section that is almost in view does not wait. */
let moved = 0, line = Promise.resolve();
addEventListener('scroll', () => { moved = performance.now(); }, { passive: true });
const calm = (section, load) => {
  const pause = () => new Promise((go) => { const look = () => (performance.now() - moved > 350 || section.getBoundingClientRect().top < innerHeight * 1.12 ? go() : setTimeout(look, 90)); look(); });
  line = line.then(pause).then(load);
};

/* ---------- The hero ---------- */
{
  const hero = $('hero'), off = (e) => { hero.toggleAttribute('data-off', true); window.heroReady = true; if (e) console.warn('3D hero unavailable:', e); };
  if (document.createElement('canvas').getContext('webgl2')) import('./hero.js').then((m) => m.start(hero, { still })).then(() => { window.heroReady = true; }).catch(off);
  else off();
}

/* ---------- Work ---------- */
  /* id, name, kind, about, Behance case (if there is one). Each id has video/<id>.mp4, video/small/<id>.mp4 and img/<id>.webp. */
  const work = [
    ['atelier', 'Tech Atelier', 'Website', 'A fashion house site with a lookbook, a look at how pieces are made and fittings booked online.'],
    ['ride', 'Tech Ride', 'Landing page', 'An electric bike page that changes color with each of its three models.'],
    ['homii', 'HOMII', 'Landing page', 'A roofing company page where the house builds itself, from the foundation to the last roof tile.'],
    ['fitness', 'Fitness App', 'Mobile app', 'A fitness app with workouts that follow your mood and energy.', '248517593/Tech-Mold-Fitness-App'],
    ['solar', 'Solar Tech', 'Landing page', 'A solar energy page that leads with the panels, the products and the savings.'],
    ['green', 'Vig Green', 'Mobile app', 'The first screens of an app where plant lovers meet.'],
    ['moldpay', 'Mold-Pay', 'Landing page', 'A digital wallet page that shows balances, tap to pay and transfers as you scroll.'],
    ['camera', 'Mold Store', 'Mobile app', 'A camera shop app that puts one product on each screen.'],
    ['film', 'Tech Film', 'Landing page', 'A launch page for video software, opened by a row of round film previews.'],
    ['identra', 'IDENTRA', 'Mobile app', 'An app to register what you own, prove it is yours, and check a used phone before you pay for it.'],
  ];
{
  const plate = ([id, name, kind, about, href]) => {
    const inner = `<span class="shot"><img src="./img/${id}.webp" width="1160" height="800" alt="" loading="lazy"><video data-id="${id}" width="1160" height="800" muted loop playsinline preload="none" disablepictureinpicture aria-hidden="true" tabindex="-1"></video></span><span class="cap2"><b>${name}</b><i>${kind}</i></span><small>${about}</small>`;
    return href
      ? `<a class="plate" href="https://www.behance.net/gallery/${href}" target="_blank" rel="noopener">${inner}</a>`
      : `<div class="plate">${inner}</div>`;
  };
  /* Five on the right, four under the title on the left, so both columns end together. The last one takes the full width. */
  $('colB').innerHTML = [0, 2, 4, 6, 8].map((i) => plate(work[i])).join('');
  $('colA').innerHTML = [1, 3, 5, 7].map((i) => plate(work[i])).join('');
  $('wide').innerHTML = plate(work[9]).replaceAll('width="1160"', 'width="1600"');

  /* Videos: load just before they are needed, play only while in view. The picture stays underneath
     until the first frame is ready, and is all you see if the browser refuses to play. */
  const videos = [...document.querySelectorAll('.shot video')], seen = new Set(), button = $('motion');
  const small = Math.min(innerWidth, screen.width) * Math.min(devicePixelRatio || 1, 2) < 1300 || innerWidth <= 760;
  let on = !still;
  const load = (v) => { if (!v.src) { v.muted = true; v.src = `./video/${small ? 'small/' : ''}${v.dataset.id}.mp4`; } };
  const sync = (v) => {
    if (on && seen.has(v) && !document.hidden) { load(v); v.play().catch(() => {}); } else v.pause();
  };
  const label = () => { button.textContent = on ? 'Pause the videos' : 'Play the videos'; };
  videos.forEach((v) => v.addEventListener('playing', () => v.toggleAttribute('data-on', true), { once: true }));
  const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && on) { e.target.preload = 'auto'; load(e.target); } }), { rootMargin: '400px 0px' });
  const view = new IntersectionObserver((es) => es.forEach((e) => { seen[e.isIntersecting ? 'add' : 'delete'](e.target); sync(e.target); }), { threshold: 0.2 });
  /* Wait for the hero, so no video competes with the opening. Without WebGL there is nothing to wait for. */
  const start = () => videos.forEach((v) => { near.observe(v); view.observe(v); });
  const webgl = !!document.createElement('canvas').getContext('webgl2');
  const from = Date.now();
  const wait = () => (!webgl || window.heroReady || Date.now() - from > 15000 ? start() : setTimeout(wait, 300));
  wait();
  document.addEventListener('visibilitychange', () => videos.forEach(sync));
  button.addEventListener('click', () => { on = !on; label(); videos.forEach(sync); });
  label();

  /* The book: fetched one screen before it is reached, never while the opening loads. Without 3D, the list takes its place. */
  const section = $('work'), list = (yes) => section.toggleAttribute('data-list', yes);
  section.querySelectorAll('button[data-list]').forEach((b) => b.addEventListener('click', () => {
    list(!section.hasAttribute('data-list'));
    section.scrollIntoView({ behavior: 'instant' });
    [...section.querySelectorAll('button[data-list]')].find((x) => x.offsetParent)?.focus({ preventScroll: true });
  }));
  $('rings').querySelector('[data-all]').addEventListener('click', () => { list(true); section.scrollIntoView({ behavior: 'instant' }); section.querySelector('.list [data-list]').focus({ preventScroll: true }); });
  const plain = () => { list(true); section.toggleAttribute('data-off', true); };
  if (!webgl) plain();
  else {
    const close = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      close.disconnect();
      calm(section, () => import('./book.js').then((m) => m.start(section, work, { still, small })).catch((e) => { console.warn('3D book unavailable:', e); plain(); }));
    }, { rootMargin: '100% 0px' });
    const hold = () => (window.heroReady || Date.now() - from > 15000 ? close.observe(section) : setTimeout(hold, 300));
    hold();
  }
}

/* ---------- The keyboard and the lines: two more 3D scenes. Each is fetched about two screens before it is reached, and never while the opening loads ---------- */
{
  const from = Date.now(), webgl = document.createElement('canvas').getContext('webgl2');
  for (const [id, file] of [['inside', './keyboard.js'], ['lines', './lines.js']]) {
    const section = $(id), off = () => section.toggleAttribute('data-off', true);
    if (!webgl) { off(); continue; }
    const near = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      near.disconnect();
      calm(section, () => import(file).then((m) => m.start(section)).catch((e) => { console.warn('3D scene unavailable:', e); off(); }));
    }, { rootMargin: '200% 0px' });
    const wait = () => (window.heroReady || Date.now() - from > 15000 ? near.observe(section) : setTimeout(wait, 300));
    wait();
  }
}

/* ---------- The two films, rings and street: fetched one screen before they are reached, play only while on screen, silent until asked ---------- */
for (const section of document.querySelectorAll('[data-film]')) {
  const film = section.querySelector('video'), play = section.querySelector('[data-play]'), sound = section.querySelector('[data-sound]');
  const upright = matchMedia('(max-aspect-ratio: 4/5)');
  let wanted = !still, seen = false;
  const label = () => { play.firstElementChild.textContent = wanted ? 'Pause the film' : 'Play the film'; };
  const run = () => { if (wanted && seen && !document.hidden) film.play().catch((e) => { if (e.name === 'NotAllowedError') { wanted = false; label(); } }); else film.pause(); };
  const pick = () => {
    const at = film.currentTime, name = section.dataset.film + (upright.matches ? '-tall' : '');
    film.classList.toggle('upright', upright.matches);
    film.poster = `./img/${name}.webp`; film.src = `./video/${name}.mp4`;
    if (at) film.addEventListener('loadedmetadata', () => { film.currentTime = at; }, { once: true });
    run();
  };
  film.classList.toggle('upright', upright.matches);
  label();
  const near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { near.disconnect(); pick(); upright.addEventListener('change', pick); } }, { rootMargin: '100% 0px' });
  near.observe(film);
  new IntersectionObserver((es) => { seen = es.at(-1).isIntersecting; run(); }, { threshold: 0.2 }).observe(film);
  document.addEventListener('visibilitychange', run);
  play.addEventListener('click', () => { wanted = !wanted; label(); run(); });
  sound?.addEventListener('click', () => {
    film.muted = !film.muted;
    sound.textContent = film.muted ? 'Turn the street sound on' : 'Turn the street sound off';
    if (!film.muted && !wanted) { wanted = true; label(); run(); }
  });
}

/* ---------- Early access: writes the message, never sends it ---------- */
$('join').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = `Hi Ganiyy, I'd like early access to new Tech Mold work. My email is ${$('join-email').value.trim()}.`;
  open('https://wa.me/2347082353807?text=' + encodeURIComponent(text), '_blank', 'noopener');
  $('join-note').textContent = 'WhatsApp is open. Send the message to finish.';
});

/* ---------- Bar: clear over the hero, solid over the page ---------- */
{
  let clear = null;
  const look = () => { const c = scrollY < $('page').offsetTop - 80; if (c !== clear) { clear = c; $('bar').toggleAttribute('data-clear', c); } };
  addEventListener('scroll', look, { passive: true });
  addEventListener('resize', look);
  look();

  const go = (hash, smooth) => document.querySelector(hash)?.scrollIntoView({ behavior: smooth && !still ? 'smooth' : 'instant' });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    if (a.dataset.kind) { $(a.dataset.kind).checked = true; $('brief').dispatchEvent(new Event('input')); }
    if (a.id === 'replay') scrollTo({ top: 0, behavior: 'instant' });
    else go(a.getAttribute('href'), a.id !== 'skip');
  });
  if (/^#(work|services|studio|start)$/.test(location.hash)) addEventListener('load', () => setTimeout(() => go(location.hash), 400));
}

/* ---------- Project brief: writes the message, never sends it ---------- */
{
  const form = $('brief');
  const write = () => {
    const idea = $('idea').value.trim();
    const text = `Hi Ganiyy, I'd like to talk about ${form.elements.kind.value}.` + (idea ? `\n\n${idea}` : '');
    $('wa').href = 'https://wa.me/2347082353807?text=' + encodeURIComponent(text);
    $('mail').href = `mailto:ganiyyishola2018@gmail.com?subject=${encodeURIComponent('Project enquiry')}&body=${encodeURIComponent(text)}`;
  };
  form.addEventListener('input', write);
  form.addEventListener('submit', (e) => e.preventDefault());
  write();
}

/* ---------- TECHMOLD keys: press them, or type the letters. They also type themselves when they come into view ---------- */
{
  const word = $('word');
  word.innerHTML = [...'TECHMOLD'].map((c) => `<span class="key green" data-c="${c}"><span>${c}</span></span>`).join('');
  const press = (el, on) => el.toggleAttribute('data-down', on);
  word.addEventListener('pointerover', (e) => { const k = e.target.closest('.key'); if (k) press(k, true); });
  word.addEventListener('pointerout', (e) => { const k = e.target.closest('.key'); if (k) press(k, false); });
  const typed = (on) => (e) => {
    if (e.target.closest?.('input,textarea')) return;
    const k = word.querySelector(`[data-c="${/^[a-z]$/i.test(e.key) ? e.key.toUpperCase() : ''}"]`);
    if (k) press(k, on);
  };
  addEventListener('keydown', typed(true));
  addEventListener('keyup', typed(false));
}

/* ---------- Motion: every section moves in as it is reached. Skipped when the visitor asks for less motion ---------- */
if (!still) {
  const page = $('page'), all = (q) => [...page.querySelectorAll(q)];
  /* Headings: each word rises from behind its own line. */
  const words = (el, cls) => {
    const list = el.textContent.trim().split(/\s+/);
    el.innerHTML = list.map((w, i) => `<span class="${cls}" style="--i:${i}"><span>${w}</span></span>`).join(' ');
  };
  all('h2:not(.kb h2, .ln h2)').forEach((h) => { words(h, 'w'); h.classList.add('mv'); });
  /* Everything else rises, one after the other within its group. */
  const group = (q, step = 90, from = 0) => all(q).forEach((el, i) => { el.classList.add('mv', 'up'); el.style.setProperty('--d', `${from + i * step}ms`); });
  all('.intro').forEach((box) => box.querySelectorAll('p, .acts').forEach((el, i) => { el.classList.add('mv', 'up'); el.style.setProperty('--d', `${200 + i * 120}ms`); }));
  all('.plate').forEach((el) => el.classList.add('mv', 'card'));
  group('.services > p', 0, 200);
  group('.board .key', 110);
  group('.who');
  group('.studio li', 140);
  group('.start > div > p', 0, 200);
  group('.picks .key', 80, 100);
  group('#brief > label, #idea, .send, .fine', 90, 100);
  group('footer p');

  const tap = (el, after) => setTimeout(() => { el.toggleAttribute('data-down', true); setTimeout(() => el.toggleAttribute('data-down', false), 170); }, after);
  const enter = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    enter.unobserve(e.target);
    e.target.classList.add('in');
    /* A service key lands, then gets pressed once. */
    if (e.target.matches('.board .key')) tap(e.target, 780 + parseFloat(e.target.style.getPropertyValue('--d')));
  }), { threshold: 0.12 });
  all('.mv').forEach((el) => enter.observe(el));

  /* The name types itself each time it comes back into view. */
  new IntersectionObserver((es) => { if (es[0].isIntersecting) [...$('word').children].forEach((k, i) => tap(k, 250 + i * 130)); }, { threshold: 0.5 }).observe($('word'));

  /* The studio statement lights up word by word with the scroll. */
  const say = page.querySelector('.say');
  words(say, 'lit');
  const lit = [...say.children];
  let queued = false;
  const light = () => {
    queued = false;
    const r = say.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200) return;
    const p = (innerHeight * 0.88 - r.top) / (r.height + innerHeight * 0.3);
    lit.forEach((w, i) => { w.style.opacity = Math.min(1, Math.max(0.28, (p * (lit.length + 4) - i) / 4)); });
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(light); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  light();
}

/* ---------- Phones: if the film still runs slowly, draw it a little less sharply ---------- */
if (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 820) {
  const steps = [1, 0.8].filter((d) => d < devicePixelRatio);
  let used = Math.min(devicePixelRatio, 1.25), before = 0, frames = 0, sum = 0, last = 0;
  const watch = (now) => {
    const gap = now - last;
    last = now;
    const playing = window.techMoldSharpness && !document.querySelector('[data-loading]') && scrollY < $('page').offsetTop - innerHeight;
    if (!playing || gap > 1500) { frames = -8; sum = 0; }
    else if (++frames > 0) sum += gap;
    if (frames >= 60 || (frames > 5 && sum > 2500)) {
      const pace = sum / frames;
      /* Fewer pixels did not help, so the phone is limiting its own frame rate: go back to the sharper picture. */
      if (before && pace > before * 0.9) return window.techMoldSharpness(used);
      if (pace < 24 || !steps.length) return;
      if (before) used = steps.used;
      before = pace;
      steps.used = steps.shift();
      window.techMoldSharpness(steps.used);
      frames = -8; sum = 0;
    }
    requestAnimationFrame(watch);
  };
  requestAnimationFrame(watch);
}
