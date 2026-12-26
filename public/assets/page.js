const $ = (id) => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Work ---------- */
{
  /* id, name, kind, about, Behance case (if there is one). Each id has video/<id>.mp4, video/small/<id>.mp4 and img/<id>.webp. */
  const work = [
    ['kova', 'KOVA', 'Brand identity', 'A fintech brand identity, followed from the logo reveal to cards and the mobile app.', '254981705/KOVA-Fintech-Brand-Identity'],
    ['homii', 'HOMII', 'Landing page', 'A roofing company page where the house builds itself, from the foundation to the last roof tile.'],
    ['moldpay', 'Mold-Pay', 'Landing page', 'A digital wallet page that shows balances, tap to pay and transfers as you scroll.'],
    ['finova', 'Finova', 'Mobile app', 'A fintech app for checking balances, managing cards and sending money.', '251156521/Finova-Fintech-Mobile-App-UIUX-Design'],
    ['ola', 'OLA Street X', 'Landing page', 'A landing page that takes visitors from the watch to its features to checkout.', '248364913/OLA-STREET-X-Premium-Wearable-Landing-Page'],
    ['deobank', 'Deobank', 'Landing page', 'A landing page that explains decentralized banking, from sending money to opening an account.', '247796347/Mold-Deobank-Landing-Page-Design'],
    ['fitness', 'Fitness App', 'Mobile app', 'A fitness app to pick a workout, train with a timer and track your week.', '248517593/Tech-Mold-Fitness-App'],
    ['barbers', 'Mold Barbers', 'Logo design', 'A logo built on a grid, set as a wordmark and shown on a card and a barber pole.', '255605237/MOLD-BARBERS-Logo-Design-Case-Study'],
    ['techmold', 'Tech Mold', 'Brand identity', 'The identity for this studio: logo build, four logo versions, color and type.', '255223565/Tech-Mold-Brand-Identity-Visual-System'],
  ];
  const plate = ([id, name, kind, about, href]) => {
    const inner = `<span class="shot"><img src="./img/${id}.webp" width="1160" height="800" alt="" loading="lazy"><video data-id="${id}" width="1160" height="800" muted loop playsinline preload="none" disablepictureinpicture aria-hidden="true" tabindex="-1"></video></span><span class="cap2"><b>${name}</b><i>${kind}</i></span><small>${about}</small>`;
    return href
      ? `<a class="plate" href="https://www.behance.net/gallery/${href}" target="_blank" rel="noopener">${inner}</a>`
      : `<div class="plate">${inner}</div>`;
  };
  /* Five on the right, four under the title on the left, so both columns end together. */
  $('colB').innerHTML = [0, 2, 4, 6, 8].map((i) => plate(work[i])).join('');
  $('colA').innerHTML = [1, 3, 5, 7].map((i) => plate(work[i])).join('');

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
  /* Until the film has taken its eight screens, this section sits near the top of the page. Wait for it,
     so no video competes with the opening. Without WebGL there is no film, so start at once. */
  const start = () => videos.forEach((v) => { near.observe(v); view.observe(v); });
  const webgl = !!document.createElement('canvas').getContext('webgl2');
  const from = Date.now();
  const wait = () => (!webgl || $('page').offsetTop > innerHeight * 2 || Date.now() - from > 15000 ? start() : setTimeout(wait, 300));
  wait();
  document.addEventListener('visibilitychange', () => videos.forEach(sync));
  button.addEventListener('click', () => { on = !on; label(); videos.forEach(sync); });
  label();
}

/* ---------- Film and bar: pause the 3D and give the pointer back once the film has passed ---------- */
{
  const film = () => $('page').offsetTop - innerHeight;
  let past = null, gone = null;
  const look = () => {
    const y = scrollY, end = film();
    $('skip').toggleAttribute('data-on', y > innerHeight * 0.35 && y < end - innerHeight * 0.9);
    const p = y > end + 8;
    if (p !== past) {
      past = p;
      if (matchMedia('(pointer: fine)').matches) document.documentElement.classList.toggle('has-cursor', !p);
    }
    const g = y > end + innerHeight * 0.85;
    if (g !== gone) { gone = g; $('bar').toggleAttribute('data-on', g); $('bar').inert = !g; }
    window.techMoldFilm?.(y < end + innerHeight);
  };
  addEventListener('scroll', look, { passive: true });
  addEventListener('resize', look);
  setTimeout(look, 1500);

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

/* ---------- TECHMOLD keys: press them, or type the letters ---------- */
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
