const $ = (id) => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Work ---------- */
{
  const work = [
    ['kova', 'KOVA', 'Brand identity', 'A fintech brand identity, followed from the logo reveal to cards and the mobile app.', '254981705/KOVA-Fintech-Brand-Identity', 1],
    ['finova', 'Finova', 'Mobile app', 'A fintech app for checking balances, managing cards and sending money.', '251156521/Finova-Fintech-Mobile-App-UIUX-Design', 0],
    ['ola', 'OLA Street X', 'Landing page', 'A landing page that takes visitors from the watch to its features to checkout.', '248364913/OLA-STREET-X-Premium-Wearable-Landing-Page', 0],
    ['deobank', 'Deobank', 'Landing page', 'A landing page that explains decentralized banking, from sending money to opening an account.', '247796347/Mold-Deobank-Landing-Page-Design', 0],
    ['fitness', 'Fitness App', 'Mobile app', 'A fitness app to pick a workout, train with a timer and track your week.', '248517593/Tech-Mold-Fitness-App', 0],
    ['barbers', 'Mold Barbers', 'Logo design', 'A logo built on a grid, set as a wordmark and shown on a card and a barber pole.', '255605237/MOLD-BARBERS-Logo-Design-Case-Study', 1],
    ['techmold', 'Tech Mold', 'Brand identity', 'The identity for this studio: logo build, four logo versions, color and type.', '255223565/Tech-Mold-Brand-Identity-Visual-System', 0],
  ];
  const img = (id, n) => `<img src="./img/${id}-${n}.webp" width="1160" height="800" alt="" loading="lazy">`;
  const plate = ([id, name, kind, about, href, first]) =>
    `<a class="plate" href="https://www.behance.net/gallery/${href}" target="_blank" rel="noopener"><span class="shot">${img(id, first)}${img(id, 1 - first)}</span><span class="cap2"><b>${name}</b><i>${kind}</i></span><small>${about}</small></a>`;
  /* Four on the right, three under the title on the left, so both columns end together. */
  $('colB').innerHTML = [0, 2, 4, 6].map((i) => plate(work[i])).join('');
  $('colA').innerHTML = [1, 3, 5].map((i) => plate(work[i])).join('');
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
