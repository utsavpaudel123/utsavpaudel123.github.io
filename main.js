(() => {
  const $ = selector => document.querySelector(selector);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 900px)');
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  const themeToggle = $('#theme-toggle');
  const themeKey = 'portfolio-theme';
  let savedTheme;
  try { savedTheme = localStorage.getItem(themeKey); } catch {}

  function applyTheme() {
    const theme = ['dark','light'].includes(savedTheme)
      ? savedTheme : systemTheme.matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    themeToggle.setAttribute('aria-pressed',String(theme === 'dark'));
    themeToggle.title = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    $('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
    drawEdge();
  }
  themeToggle.onclick = () => {
    savedTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(themeKey,savedTheme); } catch {}
    applyTheme();
  };
  window.addEventListener('storage', e => {
    if (e.key !== themeKey && e.key !== null) return;
    savedTheme = e.newValue;
    applyTheme();
  });
  systemTheme.addEventListener('change',applyTheme);
  const menu = $('#menu');
  const toggle = $('#menu-toggle');
  function showMenu(open) {
    menu.classList.toggle('visible',open);
    toggle.setAttribute('aria-expanded',String(open));
  }
  toggle.onclick = () => showMenu(!menu.classList.contains('visible'));
  document.addEventListener('click',e => {
    if (!toggle.contains(e.target)) showMenu(false);
  });
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && menu.classList.contains('visible')) {
      showMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('focusin',e => {
    if (!e.target.closest('.mast')) showMenu(false);
  });
  const local = new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kathmandu',hour:'numeric',minute:'2-digit'});
  function tick() {
    $('#now').textContent = local.format(new Date());
  }
  tick();
  setInterval(tick,15000);
  document.body.classList.add('ready');

  // The halftone follows the seam, and moves below the photograph on a phone.
  function drawEdge() {
    const canvas = $('#edge');
    const horizontal = narrow.matches;
    const ratio = Math.min(2, devicePixelRatio);
    const w = horizontal ? canvas.clientHeight : canvas.clientWidth;
    const h = horizontal ? canvas.clientWidth : canvas.clientHeight;
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    const ctx = canvas.getContext('2d');
    ctx.scale(ratio,ratio);
    if (horizontal) {
      ctx.translate(0,w);
      ctx.rotate(-Math.PI/2);
    }
    const d = horizontal ? 3.8 : Math.max(4,Math.min(6.8,w/51));
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--paper');
    ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation = 'destination-out';
    let seed = 1259;
    const random = () => ((seed = seed*16807 % 2147483647) / 2147483647);
    for (let y=0;y<h+d;y+=d) {
      const ridge = Math.sin(y/h*6.5+.2)*.085 + Math.sin(y/h*16)*.026;
      for (let x=0;x<w+d;x+=d) {
        const mix = Math.min(1,Math.max(0,(x/w-.12+ridge)/.77));
        const step = mix * mix * (3-2*mix);
        const radius = d * (.78*step+(random()-.48)*step*(1-step)*1.13);
        if (radius < .28) continue;
        if (radius > d*.70) ctx.fillRect(x-d*.6,y-d*.6,d*1.2,d*1.2);
        else {
          ctx.beginPath();
          ctx.arc(x,y,radius,0,Math.PI*2);
          ctx.fill();
        }
      }
    }
  }
  applyTheme();
  new ResizeObserver(drawEdge).observe($('#edge'));

  const scenery = $('.scenery');
  const about = $('#about');
  const historyObserver = new IntersectionObserver(([entry]) => {
    scenery.classList.toggle('late',entry.isIntersecting || entry.boundingClientRect.top < 0);
  },{rootMargin:'-35% 0px -35% 0px'});
  historyObserver.observe(about);

  if (!reduced.matches) {
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        reveal.unobserve(entry.target);
        if (reduced.matches) continue;
        entry.target.style.setProperty("--delay", (Array.from(entry.target.parentNode.children).indexOf(entry.target)%4)*60+"ms");
        entry.target.classList.add("arrive");
      }
    });
    document.querySelectorAll('.introduction > *, .cases > *, .feature > *, .repos a, .career > *, .about > *, .goodbye, .email').forEach(el => reveal.observe(el));
  }
})();
