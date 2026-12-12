(() => {
  const $ = selector => document.querySelector(selector);
  const scene = $('.scene');
  const canvas = $('#cloud');
  const view = canvas.getContext('2d', {alpha:false});
  const photos = [...document.querySelectorAll('.photos img')];
  const status = $('.drag');
  const depth = $('#depth');
  const flat = $('#flat');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const loaded = new Map();
  window.scans = {};
  let current = 0, enabled = false, revision = 0, frame = 0;
  let yaw = 0, pitch = 0, points, buffer, pixels;

  // Each local file pairs a sampled colour image with its estimated relative depth.
  function readScan(name) {
    if (loaded.has(name)) return loaded.get(name);
    const result = new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = 'assets/' + (name === 'utsav' ? 'depth' : name + '-depth') + '.js';
      script.onerror = reject;
      script.onload = () => {
        const scan = window.scans[name];
        const photo = new Image();
        photo.onload = () => {
          const tmp = document.createElement('canvas');
          tmp.width = photo.width;
          tmp.height = photo.height;
          const sample = tmp.getContext('2d');
          sample.drawImage(photo,0,0);
          resolve({
            color:sample.getImageData(0,0,photo.width,photo.height).data,
            z:Uint8Array.from(atob(scan.depth),c => c.charCodeAt(0)),
            w:photo.width,h:photo.height
          });
          delete window.scans[name];
        };
        photo.onerror = reject;
        photo.src = scan.photo;
      };
      document.head.append(script);
    });
    loaded.set(name,result);
    return result;
  }

  function build(scan,img) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const scale = Math.min(2.25,1950/Math.max(w,h));
    canvas.width = Math.round(w*scale);
    canvas.height = Math.round(h*scale);
    buffer = view.createImageData(canvas.width,canvas.height);
    pixels = new Uint32Array(buffer.data.buffer);

    // Map the cover crop back into the original photograph, including the portrait zoom.
    const style = getComputedStyle(img);
    const [ox,oy] = style.objectPosition.split(' ').map(v => parseFloat(v)/100);
    const [tx,ty] = style.transformOrigin.split(' ').map(parseFloat);
    const zoom = style.transform === 'none' ? 1 : new DOMMatrixReadOnly(style.transform).a;
    // The depth sample may arrive before the full-size gallery photo.
    const width = img.naturalWidth || Number(img.getAttribute('width'));
    const height = img.naturalHeight || Number(img.getAttribute('height'));
    const fit = Math.max(w/width,h/height);
    const fw = fit*width, fh = fit*height;
    const startX = ((w-fw)*ox*zoom + tx*(1-zoom))*scale;
    const startY = ((h-fh)*oy*zoom + ty*(1-zoom))*scale;
    const fullW = fw*zoom*scale, fullH = fh*zoom*scale;
    const gap = Math.max(3.3,Math.sqrt(canvas.width*canvas.height/162000));
    const cols = Math.ceil(canvas.width*1.15/gap);
    const rows = Math.ceil(canvas.height*1.12/gap);
    const xyz = new Float32Array(rows*cols*3), rgb = new Uint32Array(rows*cols);
    let n = 0, seed = 112;
    const jitter = () => ((seed = seed*16807 % 2147483647)/2147483647-.5)*gap*.55;
    for (let j=0;j<rows;j++) {
      for (let i=0;i<cols;i++) {
        const x = (i-cols*.5)*gap+jitter(), y = (j-rows*.5)*gap+jitter();
        const u = (x+canvas.width/2-startX)/fullW;
        const v = (y+canvas.height/2-startY)/fullH;
        if (u<0 || v<0 || u>=1 || v>=1) continue;
        const sample = (Math.floor(u*scan.w)+Math.floor(v*scan.h)*scan.w)*4;
        const d = scan.z[Math.floor(u*320)+Math.floor(v*400)*320]/255;
        const luma = (scan.color[sample]*.23+scan.color[sample+1]*.64+scan.color[sample+2]*.13)/255;
        if (d<.026 && (i%3 || j%3)) continue;
        const z = Math.sqrt(d);
        const size = Math.min(canvas.width,canvas.height);
        xyz[3*n] = x;
        xyz[3*n+1] = y;
        xyz[3*n+2] = size*(z-.42)*.74;
        const r = Math.min(255,Math.round(12+luma*(206-z*86)));
        const g = Math.min(255,Math.round(36+luma*188+z*84));
        const b = Math.min(255,Math.round(72+luma*173+z*164));
        rgb[n++] = (255<<24)|(b<<16)|(g<<8)|r;
      }
    }
    points = {xyz,rgb,n,radius:gap>=4.3?3:2};
  }

  function render() {
    if (!enabled || !points) return;
    const w = canvas.width, h = canvas.height;
    const {xyz,rgb,n,radius} = points;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cx = Math.cos(pitch), sx = Math.sin(pitch);
    pixels.fill(0xff1f130c);
    for(let i=0;i<n;i++) {
      const x = xyz[i*3], y = xyz[i*3+1], z = xyz[i*3+2];
      const u = Math.round(w*.5+x*cy+z*sy);
      const v = Math.round(h*.5+y*cx-(z*cy-x*sy)*sx);
      if(u<0 || v<0 || u>=w-radius || v>=h-radius) continue;
      const a = u+v*w, c = rgb[i];
      pixels[a] = pixels[a+1] = pixels[a+w] = pixels[a+w+1] = c;
      if(radius===3) pixels[a+2] = pixels[a+w+2] = pixels[a+2*w] = pixels[a+2*w+1] = pixels[a+2*w+2] = c;
    }
    view.putImageData(buffer,0,0);
  }

  function pose(x,y) {
    cancelAnimationFrame(frame);
    yaw = Math.min(.58,Math.max(-.58,x));
    pitch = Math.min(.32,Math.max(-.32,y));
    frame = requestAnimationFrame(render);
  }
  function changeView(active) {
    enabled = active;
    $(".mast").classList.toggle("alt",current !== 0 && !active);
    const id = ++revision;
    cancelAnimationFrame(frame);
    depth.setAttribute('aria-pressed',String(active));
    flat.setAttribute('aria-pressed',String(!active));
    canvas.tabIndex = active ? 0 : -1;
    canvas.setAttribute('aria-hidden',String(!active));
    if (!active) {
      scene.classList.remove('in-depth');
      status.textContent = '';
      return;
    }
    const img = photos[current];
    status.textContent = 'Loading point cloud…';
    readScan(img.dataset.photo).then(scan => {
      if (id !== revision) return;
      build(scan,img);
      scene.classList.add('in-depth');
      status.textContent = 'Drag to rotate';
      yaw = pitch = 0;
      render();
      if (reduced.matches) return;
      const start = performance.now();
      function demo(now) {
        const t = Math.min(1,(now-start)/2100);
        yaw = Math.sin(t*Math.PI*2)*.15*Math.sin(Math.PI*t);
        render();
        if(t<1 && !reduced.matches) frame = requestAnimationFrame(demo);
      }
      frame = requestAnimationFrame(demo);
    }).catch(() => {
      if (id !== revision) return;
      loaded.delete(img.dataset.photo);
      changeView(false);
      status.textContent = 'Couldn’t load depth. Try again.';
    });
  }
  function select(index) {
    current = (index+photos.length)%photos.length;
    photos[current].loading = 'eager';
    $(".mast").classList.toggle("alt",current !== 0 && !enabled);
    photos.forEach((photo,i) => {
      photo.classList.toggle('active',i===current);
      photo.setAttribute('aria-hidden',String(i!==current));
    });
    $('#caption').textContent = photos[current].dataset.place;
    if (enabled) changeView(true);
  }
  $('#prev').onclick = () => select(current-1);
  $('#next').onclick = () => select(current+1);
  depth.onclick = () => changeView(true);
  flat.onclick = () => changeView(false);
  $('#try-depth').onclick = () => {select(0);changeView(true)};
  let drag;
  canvas.addEventListener('pointerdown',e => {
    if (!enabled) return;
    cancelAnimationFrame(frame);
    canvas.setPointerCapture(e.pointerId);
    drag = {x:e.clientX,y:e.clientY,yaw,pitch};
  });
  canvas.addEventListener('pointermove',e => {
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    pose(drag.yaw+(e.clientX-drag.x)*1.5/canvas.clientWidth,drag.pitch-(e.clientY-drag.y)/canvas.clientHeight);
  });
  canvas.onlostpointercapture = () => {drag = null};
  canvas.addEventListener('keydown', e => {
    const rotations = {ArrowLeft:[yaw-.09,pitch],ArrowRight:[yaw+.09,pitch],
      ArrowUp:[yaw,pitch+.06],ArrowDown:[yaw,pitch-.06],Home:[0,0]};
    if (Object.hasOwn(rotations,e.key)) {
      e.preventDefault();
      pose(...rotations[e.key]);
    }
    if (e.key === 'Escape') {changeView(false);flat.focus()}
  });
  let resize;
  new ResizeObserver(() => {
    clearTimeout(resize);
    resize = setTimeout(() => {if(enabled) changeView(true)},180);
  }).observe(canvas);
})();
