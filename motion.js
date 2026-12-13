(() => {
  const $ = selector => document.querySelector(selector);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const scene = $('.scene'), photos = $('.photos'), canvas = $('#shimmer');
  const compact = matchMedia('(max-width: 900px)');
  const about = $('#about'), scenery = $('.scenery'), trail = $('.trail');
  const plot = $('.plot'), foot = $('footer'), figure = $('.mini-fig');
  const clamp = x => Math.max(0, Math.min(1, x));
  const view = canvas.getContext('2d');
  const dots = document.createElement('canvas');
  const texture = dots.getContext('2d', {willReadFrequently:true});
  let photo, intro, frame, scrollFrame, visible = false, fade = 0;
  let x = 0, y = 0, targetX = 0, targetY = 0, lastMove = -Infinity;
  let exit = 0, first = true;

  // Sample the same crop as the gallery, once per photo or resize.
  function sample(img) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || !img.naturalWidth) return false;
    const gap = Math.max(4, Math.sqrt(w*h/27000));
    const cols = Math.ceil(w/gap), rows = Math.ceil(h/gap);
    const style = getComputedStyle(img);
    const [px,py] = style.objectPosition.split(' ').map(n => parseFloat(n)/100);
    const [ox,oy] = style.transformOrigin.split(' ').map(parseFloat);
    const zoom = style.transform === 'none' ? 1 : new DOMMatrixReadOnly(style.transform).a;
    const scale = Math.max(w/img.naturalWidth,h/img.naturalHeight);
    const fw = img.naturalWidth*scale, fh = img.naturalHeight*scale;
    dots.width = cols;
    dots.height = rows;
    texture.drawImage(img,((w-fw)*px*zoom+ox*(1-zoom))/gap,
      ((h-fh)*py*zoom+oy*(1-zoom))/gap,fw*zoom/gap,fh*zoom/gap);
    let pixels;
    try {
      pixels = texture.getImageData(0,0,cols,rows).data;
    } catch {
      return false; // File previews may block reading sibling images.
    }
    const ratio = Math.min(1.6,devicePixelRatio,1650/Math.max(w,h));
    canvas.width = dots.width = Math.round(w*ratio);
    canvas.height = dots.height = Math.round(h*ratio);
    texture.scale(ratio,ratio);
    texture.fillStyle = '#0c214a';
    texture.fillRect(0,0,w,h);
    const colors = ['#173968','#1d51a9','#226de5','#389bfd','#65cbff','#98e2ff','#d4f4ff','#ffffff'];
    for (let j=0; j<rows; j++) {
      for (let i=0; i<cols; i++) {
        const n = 4*(j*cols+i);
        const light = (pixels[n]*.24+pixels[n+1]*.64+pixels[n+2]*.12)/256;
        const r = gap*(.15+.34*light);
        texture.fillStyle = colors[Math.floor(light*8)];
        texture.beginPath();
        texture.arc((i+.5)*gap,(j+.5)*gap,r,0,2*Math.PI);
        texture.fill();
      }
    }
    photo = img;
    return true;
  }
  function paint(now) {
    frame = 0;
    if (!visible || reduced.matches || scene.classList.contains('in-depth')) return;
    const img = $('.photos .active');
    if (img !== photo && !sample(img)) return;
    const w = canvas.width, h = canvas.height;
    const scanning = intro && now-intro<1400;
    const hovering = now-lastMove<310;
    fade += ((hovering?1:0)-fade)*.14;
    x += (targetX-x)*.23;
    y += (targetY-y)*.23;
    view.clearRect(0,0,w,h);
    if (!scanning && !exit && !hovering && fade<=.008) return;
    if (scanning || exit>0) {
      const extent = Math.hypot(w,h);
      const progress = scanning ? clamp((now-intro)/1400) : 1;
      const offset = Math.min(1.02-(1-progress)**2*1.28,1-exit);
      const edge = extent*(offset+.24);
      const vx = w/extent, vy = h/extent;
      const band = view.createLinearGradient(vx*(edge-.23*extent),vy*(edge-.23*extent),vx*edge,vy*edge);
      band.addColorStop(0,'transparent');
      band.addColorStop(.6,'rgba(0,0,0,.65)');
      band.addColorStop(1,'#000');
      view.fillStyle = band;
      view.fillRect(0,0,w,h);
    }
    if (fade>.008) {
      const r = Math.min(w,h)*(.13+.16*fade);
      const lens = view.createRadialGradient(x*w,y*h,0,x*w,y*h,r);
      lens.addColorStop(0,'rgba(0,0,0,'+.9*fade+')');
      lens.addColorStop(.4,'rgba(0,0,0,'+.68*fade+')');
      lens.addColorStop(1,'transparent');
      view.fillStyle = lens;
      view.fillRect(x*w-r,y*h-r,r*2,r*2);
    }
    view.globalCompositeOperation = 'source-in';
    view.drawImage(dots,0,0);
    view.globalCompositeOperation = 'source-over';
    if (scanning || hovering || fade>.008) requestPaint();
  }
  function requestPaint() {
    if (visible && !frame && !reduced.matches) frame = requestAnimationFrame(paint);
  }
  function enter() {
    if (reduced.matches || !visible || scene.classList.contains('in-depth')) return;
    if (!$('.photos .active').naturalWidth) return;
    if (first && scrollY<20) intro = performance.now();
    first = false;
    requestPaint();
  }
  photos.addEventListener('load',enter,true);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) enter();
    else { fade = 0; intro = 0; }
  }).observe(scene);
  new MutationObserver(() => {
    intro = 0;
    fade = 0;
    lastMove = -Infinity;
    view.clearRect(0,0,canvas.width,canvas.height);
    enter();
  }).observe(scene,{subtree:true,attributes:true,attributeFilter:['class']});
  function brush(e) {
    if (reduced.matches || scene.classList.contains('in-depth')) return;
    const box = canvas.getBoundingClientRect();
    targetX = (e.clientX-box.left)/box.width;
    targetY = (e.clientY-box.top)/box.height;
    if (fade<.01) { x = targetX; y = targetY; }
    lastMove = performance.now() + (e.pointerType==='touch' ? 320 : 0);
    requestPaint();
  }
  photos.addEventListener('pointermove',e=>{ if (e.pointerType!=='touch') brush(e); });
  photos.addEventListener('pointerdown',brush);
  photos.addEventListener('pointerleave',e=>{ if (e.pointerType!=='touch') lastMove = -Infinity; });

  // Scroll normally. Each layer uses its own section's position.
  function scroll() {
    scrollFrame = 0;
    if (reduced.matches) return;
    const vh = innerHeight;
    const top = scene.getBoundingClientRect(), work = plot.getBoundingClientRect();
    const valley = scenery.getBoundingClientRect(), dusk = about.getBoundingClientRect();
    const sky = trail.getBoundingClientRect(), end = foot.getBoundingClientRect();
    const progress = rect => clamp((vh-rect.top)/(vh+rect.height));
    const out = clamp(-top.top/top.height);
    const next = out*.88;
    if (next!==exit) { exit=next; requestPaint(); }
    photos.style.transform = 'translateY('+out*9+'%) scale('+(1+out*.19)+')';
    plot.style.setProperty('--landing',clamp(work.top/vh));
    scenery.style.setProperty('--travel',progress(valley));
    const sunset = compact.matches ? (vh*.62-valley.top)/(vh*.58) : (vh*.86-dusk.top)/(vh*.6);
    scenery.style.setProperty('--dusk',clamp(sunset));
    trail.style.setProperty('--climb',1-progress(sky)*2);
    foot.style.setProperty('--approach',clamp(end.top/vh));
  }
  function queueScroll() {
    if (!scrollFrame && !reduced.matches) scrollFrame = requestAnimationFrame(scroll);
  }
  window.addEventListener('scroll',queueScroll,{passive:true});
  window.addEventListener('resize',()=>{photo=null;requestPaint();queueScroll()});
  new ResizeObserver(queueScroll).observe(document.body);
  let wave;
  reduced.addEventListener('change',()=>{
    if (reduced.matches) {
      wave?.cancel();
      photos.style.removeProperty('transform');
      view.clearRect(0,0,canvas.width,canvas.height);
      intro=fade=0;
    } else { queueScroll(); requestPaint(); }
  });
  queueScroll();

  const reveal = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      reveal.unobserve(el);
      if (reduced.matches) continue;
      if (el===figure) {
        wave = $('.arm').animate([{transform:'rotate(0deg)'},{transform:'rotate(-125deg)'},
          {transform:'rotate(-92deg)'},{transform:'rotate(-127deg)'},{transform:'rotate(0deg)'}],
          {duration:1350,easing:'ease-in-out'});
      } else {
        const idx = [...el.parentNode.children].indexOf(el);
        el.style.setProperty('--delay',(idx%3)*65+'ms');
        el.classList.add('arrive');
      }
    }
  },{rootMargin:'0px 0px -6% 0px',threshold:.12});
  document.querySelectorAll('.cases > *, .feature > *, .repos article, .career > *, .about > *, .mini-fig, .chat-head, .goodbye, .email, .end').forEach(el=>reveal.observe(el));
})();
