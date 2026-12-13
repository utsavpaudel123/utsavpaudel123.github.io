// Small, silent walkthroughs. Coordinates are in a 600 × 420 illustration.
(() => {
  const tau = Math.PI * 2;
  const {sin, cos, PI} = Math;
  const white='#ffffff', paper='#edf5ff', blue='#154ef9', cyan='#68dcff',
    ink='#0d1e42', indigo='#294481', green='#67f7bc', gold='#ffcb62',
    red='#ff7458', steel='#9ab6e6', soft='#d4e4ff';
  const scenes = [
    ['Voice AI', voice, 'A caller asks for Friday at two.', 'The agent checks the calendar.', 'Friday at 2 PM is booked.'],
    ['Visa Analytics', visa, 'Find the right country’s documents.', 'Read the matching passage.', 'Link the answer to its source.'],
    ['GoLend AI', sql, '“How many deals closed each month?”', 'Group the deals by month in SQL.', 'Plot the results of the query.'],
    ['Lender IQ', graph, 'Start with one borrower.', 'Follow links to related files.', 'Bring the matching records together.'],
    ['LANE', lane, 'Approve a version of the spec.', 'An edit changes its fingerprint.', 'Ask for a fresh review before coding.'],
    ['Unfold', attention, 'Select a word in the sentence.', 'Change the weight of “sat”.', 'Watch attention shift between words.'],
    ['SpotLite', search, 'Search for “snowy peak”.', 'Compare photos, pages and frames.', 'Find the mountain in a photo.'],
    ['cc-explain-this', explain, 'Claude runs a command.', 'Read what the command does.', 'See the lines added and removed.'],
    ['jev-router', route, '“Explain this line of code.”', 'Check task size and context.', 'Route a simple task to Haiku.']
  ];

  let ctx, time, angle, dx, dy;
  const clamp = v=>Math.min(1,Math.max(0,v));
  const mix = (a,b,u)=>a+(b-a)*u;
  function ease(a,b,t=time) {
    const u=clamp((t-a)/(b-a));
    return u*u*(3-2*u);
  }
  function pop(start) {
    const t=clamp((time-start)/.13)-1;
    return (1+2.7*t*t*t+1.7*t*t)*(1-ease(.92,1));
  }
  function group(x,y,rotation,scale,draw) {
    if(scale<=0)return;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(rotation);
    ctx.scale(scale,scale);
    draw();
    ctx.restore();
  }
  function layer(x,y,z,rotation,draw) {
    group(x+dx*z,y+dy*z+sin(angle+z)*6*z,rotation+.025*z*sin(angle),1,draw);
  }
  function paint(fill,stroke,width) {
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
  }
  function rect(x,y,w,h,r,fill,stroke,width=2) {
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    paint(fill,stroke,width);
  }
  function oval(x,y,w,h,fill,stroke,width=2) {
    ctx.beginPath();
    ctx.ellipse(x,y,w,h,0,0,tau);
    paint(fill,stroke,width);
  }
  const dot=(x,y,r,fill,stroke,width)=>oval(x,y,r,r,fill,stroke,width);
  function path(points,fill,stroke,width=2) {
    ctx.beginPath();
    ctx.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    paint(fill,stroke,width);
  }
  const line=(points,color,width=3)=>path(points,null,color,width);
  function label(text,x,y,size,color=ink,weight=600,align='center') {
    ctx.font=weight+' '+size+'px Archivo, sans-serif';
    ctx.fillStyle=color;
    ctx.textAlign=align;
    ctx.textBaseline='middle';
    ctx.fillText(text,x,y);
  }
  function slab(w,h,r,top,side,d=10) {
    const x=-w/2,y=-h/2;
    rect(x+2,y+d+10,w,h,r,'#05163738');
    rect(x,y,w,h+d,r,side);
    rect(x,y,w,h,r,top);
  }
  function rays(x,y,r,start) {
    const t=clamp((time-start)/.19);
    if(!t||t===1)return;
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      group(x,y,a,1,()=>{
        const j=r+(1-(1-t)**3)*(i%2?41:29);
        line([j,0,j+17*sin(PI*t),0],i%2?white:gold,5*(1-t));
      });
    }
  }
  function check(x,y,s,start=.61) {
    rays(x,y,43*s,start);
    group(x,y,0,s*pop(start),()=>{
      dot(0,6,44,'#148b83');dot(0,0,44,green,ink,4);
      line([-19,0,-6,13,19,-14],ink,9);
    });
  }
  function paperSheet(w=190,h=230) {
    slab(w,h,15,white,steel,7);
    rect(-w/2+22,-h/2+23,w*.45,13,6,ink);
    for(let j=0;j<6;j++) rect(-w/2+22,-h/2+59+j*24,w-44-(j%3===2?42:0),9,4,soft);
  }
  function voice() {
    const booked=pop(.60);
    layer(184,199,.65,-.22,()=>{
      slab(200,330,39,ink,'#06122d',13);
      rect(-92,-156,184,312,32,indigo,'#567bd6',2);
      rect(-30,-146,60,12,8,ink);
      label('Voice AI',0,-97,23,white);
      for(let i=-11;i<=11;i++) {
        const h=6+Math.pow(cos(i*.125),2)*(32+sin(angle*6+i*.45)*22+cos(angle*10-i)*12);
        rect(i*7.1-2.4,-17-h,5,h*2,3,i%4===0?white:cyan);
      }
      dot(0,93,33,green);
      group(0,93,-.1,1,()=>{
        ctx.fillStyle=ink;
        ctx.fill(new Path2D('M-19 -16 Q-18 -21 -10 -20 L-5 -9 L-10 -4 Q-6 5 4 9 L9 4 L21 10 Q21 20 15 20 C-3 19 -21 2 -19 -16Z'));
      });
    });
    layer(402,226,1.15,.14,()=>{
      slab(228,202,21,white,steel);
      rect(-114,-101,228,52,[21,21,0,0],red);
      for(const x of [-77,77]) {
        dot(x,-81,10,ink);rect(x-5,-118,10,41,5,ink);
      }
      label('FRIDAY',0,-74,20,ink,740);
      label('2:00',-18,17,58,ink,650);
      label('PM',78,27,21,indigo);
      rect(-83,60,166,10,5,soft);
      rect(-83,60,166*ease(.24,.64)*(1-ease(.93,1)),10,5,'#10b78a');
    });
    layer(400,85,1.65,-.06,()=>{
      slab(195,55,28,ink,indigo,5);
      label(booked>.8?'Booked!':'Friday at two?',0,1,23,white);
    });
    check(515+dx,324+dy,1.05,.6);
  }
  function visa() {
    const scan=ease(.15,.47)*(1-ease(.88,1));
    layer(185,190,.6,-.24,()=>{
      slab(219,286,17,ink,'#08142e');
      rect(-99,-132,198,264,11,null,indigo);
      label('PASSPORT',0,-89,25,gold,650);
      dot(0,1,54,null,gold,4);oval(0,1,24,54,null,gold,3);
      for(let i=-1;i<=1;i++)line([-51+i*i*5,1+i*24,51-i*i*5,1+i*24],gold);
      rect(-25,89,50,24,3,gold);
      dot(0,101,8,ink);
    });
    for(let i=0;i<3;i++)layer(380+i*12,173+i*15,.65+i*.29,.27-i*.1,()=>{
      paperSheet(220,262);
      if(i!==2)return;
      rect(-94,-115,120,28,0,white);
      label('Source',-43,-100,23,ink);
      rect(-90,-24,178*scan,41,6,'#ffc644bc');
      if(scan>.7)line([-80,-5,58,-5],ink,5);
      rect(-86,87,167,21,6,soft);
      label('[1]   Page 4',-24,97,16,indigo);
    });
    const x=296+108*scan, y=133+66*scan;
    layer(x,y,1.6,.1,()=>{
      line([34,42,98,109],ink,26);
      line([46,54,95,104],indigo,10);
      dot(0,5,61,cyan,ink,12);dot(0,0,60,'#f0fbff',ink,8);
      label('§ 4',0,-12,31);
      rect(-31,13,62,11,4,gold);
      line([-30,32,-4,32],steel,5);
    });
    check(281,310,.87);
  }
  function sql() {
    const query='GROUP BY month';
    const reveal=ease(.08,.4)*(1-ease(.93,1));
    layer(170,207,.7,-.07,()=>{
      for(let i=2;i>=0;i--){
        const y=(i-1)*(56+sin(angle*2)*6);
        oval(0,y+49,96,34,steel);
        rect(-96,y,192,49,0,steel);rect(-96,y,43,48,0,'#839fd7');
        oval(0,y,96,35,i===0?white:paper,null);
        dot(48,y+52,6,reveal>i*.24?green:ink);dot(68,y+46,6,ink);
      }
      label('SQL',0,-54,28,indigo,750);
    });
    layer(381,69,.85,-.06,()=>{
      slab(302,74,18,ink,indigo,6);
      label('›',-126,-2,36,green);
      label(query.slice(0,Math.ceil(query.length*reveal))+'_',-102,0,23,white,530,'left');
    });
    layer(404,287,1.3,.025,()=>{
      path([-125,32,67,-9,137,17,-57,64],white);
      path([-125,32,-57,64,-57,76,-125,45],steel);
      path([-57,64,137,17,137,29,-57,76],soft);
      [55,80,102].forEach((h,i)=>{
        const rise=pop(.35+.09*i);
        const x=-76+i*60,y=27-i*13;
        const height=24+h*rise;
        group(x,y,0,1,()=>{
          path([0,0,26,13,26,13-height,0,-height],['#2bb7db','#e28d28','#13b69a'][i]);
          path([26,13,66,4,66,4-height,26,13-height],[cyan,gold,green][i]);
          path([0,-height,40,-height-9,66,4-height,26,13-height],white);
          label(['Jan','Feb','Mar'][i],36,-height-24,20,white);
        });
      });
    });
  }
  function graph() {
    const nodes=[];
    for(let i=0;i<8;i++){
      const a=angle+i*tau/8, z=sin(a);
      nodes.push({x:300+cos(a)*219+dx*z,y:204+z*114+cos(a)*51+dy*z,z,i});
    }
    const chosen=ease(.14,.6)*(1-ease(.9,1));
    for(const n of nodes) {
      const other=nodes[(n.i+1)%8];
      const active=n.i%2===0;
      line([n.x,n.y,other.x,other.y],'#adcaff85',2);
      line([300,204,n.x,n.y],'#afceff8c',3);
      if(active) {
        const progress=clamp(chosen*1.6-n.i*.095);
        const x=mix(300,n.x,progress),y=mix(204,n.y,progress);
        line([300,204,x,y],green,5);dot(x,y,8,white);
      }
    }
    for(const n of nodes.sort((a,b)=>a.z-b.z)){
      const active=n.i%2===0 && chosen*1.6-n.i*.095>=1;
      group(n.x,n.y,.14*cos(angle+n.i),.86+n.z*.16,()=>{
        slab(74,87,10,active?green:paper,active?'#159e8a':steel,6);
        path([9,-43,9,-17,37,-17],active?'#11af90':steel);
        for(let i=0;i<3;i++)line([-21,-6+i*13,i===2?4:20,-6+i*13],indigo,5);
      });
    }
    dot(300,210,68,'#081637');dot(300,204,68,ink,cyan,4);
    dot(300,184,18,white);rect(266,207,68,32,[30,30,9,9],white);
    if(time>.69)check(350,243,.64,.69);
  }
  function lane() {
    const change=ease(.26,.39)*(1-ease(.92,1));
    layer(211,196,.7,-.15,()=>{
      paperSheet(242,284);
      rect(-100,-123,170,32,2,white);
      label('Spec v1',-39,-110,26);
      rect(-101,76,202,45,9,ink);
      label('7ec1a2',-26,100,22,green);
      check(62,-102,.66,.01);
    });
    layer(390+46*(1-change),228,1.3,.13,()=>{
      paperSheet(232,266);
      rect(-97,-116,150,30,2,white);
      label(change>.5?'Spec v2':'Spec v1',-40,-102,25);
      rect(-99,-32,197*change,27,6,'#ff9273ca');
      rect(-99,-1,197*change,27,6,'#5eefbdcf');
      rect(-97,66,194,47,9,ink);
      label(change>.5?'c4f908':'7ec1a2',0,90,23,change>.5?gold:green);
    });
    rays(298,217,54,.57);
    group(298,217,-.07,pop(.57),()=>{
      dot(0,6,55,'#d97727');dot(0,0,55,gold,ink,5);
      rect(-17,-20,12,40,4,ink);rect(5,-20,12,40,4,ink);
    });
  }

  function attention() {
    const u=ease(.28,.66)*(1-ease(.86,1));
    const words=['The','cat','sat'];
    const weights=[.1,.7-.5*u,.2+.5*u];
    const centers=[134,300,466];
    weights.forEach((v,i)=>{
      const x=centers[i];
      const end=280-v*125;
      line([300,83,x,end],i===2?green:cyan,3+v*16);
      const f=(time*3+i*.19)%1;
      dot(mix(300,x,f),mix(83,end,f),5+7*v,white);
      layer(x,end,.55+v,0,()=>{
        slab(129,74,17,i===2?green:white,i===2?'#178f7f':steel,9);
        label(words[i],0,-2,36);
      });
      label(Math.round(v*100)+'%',x,353,28,white);
    });
    layer(300,71,.6,-.04,()=>{
      slab(203,74,21,ink,indigo,8);
      label('Attention',0,0,30,white);
    });
  }
  function search() {
    const u=ease(.23,.60)*(1-ease(.91,1));
    layer(174-u*20,202,.5,-.26,()=>{
      paperSheet(180,230);
      rect(-71,25,90,48,8,red);label('PDF',-26,50,25,ink);
    });
    layer(413+u*24,203,.6,.23,()=>{
      slab(177,218,16,indigo,ink);
      for(let i=-2;i<=2;i++)for(const x of [-77,63])rect(x,i*39-10,14,19,3,steel);
      path([-24,-37,-24,37,35,0],white);
    });
    layer(297,215-28*u,1.4,-.08+.12*u,()=>{
      slab(241,214,11,white,steel);
      rect(-107,-94,214,153,6,cyan);
      dot(53,-55,24,gold);
      path([-107,26,-34,-72,66,59,-107,59],indigo);
      path([-34,-72,-40,-24,-54,-31,-71,-22],white);
      path([-47,59,35,-35,107,39,107,59],blue);
      path([10,-6,35,-35,64,-5,34,-17,23,-6],white);
      label('Annapurna',-15,82,24,ink);
    });
    layer(290+104*u,315-177*u,1.8,.11,()=>{
      line([39,46,86,93],ink,26);
      dot(0,0,62,'#99ebff4d',ink,13);dot(0,0,53,null,white,5);
    });
    check(429,283,.86);
  }
  function explain() {
    const reset=1-ease(.91,1);
    layer(248,160,.75,-.095,()=>{
      slab(387,220,21,ink,'#050d21');
      [red,gold,green].forEach((color,i)=>dot(-158+i*25,-78,7,color));
      label('›',-155,-12,42,green);
      label('git diff'.slice(0,Math.round(ease(.02,.26)*reset*8))+'_',-124,-12,34,white,550,'left');
      rect(-160,28,204*ease(.22,.36)*reset,10,5,red);
      rect(-160,50,273*ease(.3,.45)*reset,10,5,green);
      group(71,-77,0,pop(.6),()=>{
        label('−2',0,0,27,red);
        label('+8',59,0,27,green);
      });
    });
    layer(375,292-26*ease(.38,.55)*reset,1.35,.085,()=>{
      slab(344,139,22,white,steel);
      path([-118,-65,-80,-110,-71,-65],white);
      label('Explain this',-74,-30,28,blue,670);
      label(time<.4||time>.97?'Reading the command…':'Shows unstaged edits',-147,18,24,ink,550,'left');
    });
    check(508,199,.82);
  }
  function route() {
    const active=pop(.49);
    const progress=ease(.07,.67)*(1-ease(.9,1));
    ['Haiku','Sonnet','Opus'].forEach((name,i)=>{
      const y=92+i*112;
      const lit=i===0 && active>.22;
      const points=[195,200,261,200,327,y,379,y];
      line(points,lit?green:'#739ce6',7);
      if(!i||time<.45) {
        const f=i?Math.min(.4,progress):progress;
        const x=mix(197,375,f),height=mix(200,y,ease(.36,.73,f));
        dot(x,height,13,i?gold:green,ink,3);
      }
      layer(456,y,lit?1.3:.55,lit?-.055:0,()=>{
        slab(176,73,18,lit?green:paper,lit?'#148c81':steel);
        label(name,0,0,30,ink);
      });
    });
    layer(137,204,1,-.09,()=>{
      slab(160,146,26,ink,indigo);
      label('</>',0,-15,48,green,650);
      label('Explain',0,37,25,white);
    });
    rays(452,89,73,.48);
  }

  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const compact=matchMedia('(max-width: 900px)');
  const duration=8100;
  const panels=[...document.querySelectorAll('.cases details')];
  const plot=document.querySelector('.plot');
  const work=document.querySelector('.work');
  const video=document.querySelector('.demo video');

  function createPlayer(host,id) {
    const el=document.createElement('figure');
    el.className='walkthrough';
    el.innerHTML=`
      <canvas width="600" height="420" aria-hidden="true"></canvas>
      <figcaption></figcaption>
      <div class="transport">
        <button type="button" class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg></button>
        <input type="range" min="0" max="1000" step="1" value="0">
        <button type="button" class="replay"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </div>`;
    host.prepend(el);
    const canvas=el.querySelector('canvas');
    const context=canvas.getContext('2d');
    const caption=el.querySelector('figcaption');
    const toggle=el.querySelector('.play');
    const seek=el.querySelector('input');
    const replay=el.querySelector('.replay');
    let scene, elapsed, last, frame, phase, visible=false, playing=!reduced.matches;
    let x=0,y=0,tx=0,ty=0;
    function draw(){
      ctx=context;
      const ratio=canvas.width/600;
      ctx.setTransform(ratio,0,0,ratio,0,0);
      ctx.clearRect(0,0,600,420);
      ctx.lineCap=ctx.lineJoin='round';
      time=elapsed/duration;
      angle=time*tau;
      dx=x*10;dy=y*8;
      group(300,210,0,.97,()=>{
        ctx.transform(1,.026*x,-.032*y,1,-300,-210);
        scene[1]();
      });
      const beat=Math.min(2,Math.floor(time*3));
      if(beat!==phase) {
        phase=beat;
        caption.textContent=scene[2+beat];
        seek.setAttribute('aria-valuetext',caption.textContent);
      }
      seek.value=Math.round(time*1000);
    }
    function tick(now) {
      if(last!==undefined && now-last<1000/32-1){
        frame=requestAnimationFrame(tick);
        return;
      }
      if(last!==undefined)elapsed=(elapsed+Math.min(100,now-last))%duration;
      last=now;
      x+=(tx-x)*.17;
      y+=(ty-y)*.17;
      draw();
      frame=requestAnimationFrame(tick);
    }
    function sync(){
      cancelAnimationFrame(frame);
      last=undefined;
      const action=playing?'Pause':'Play';
      toggle.setAttribute('aria-label',action+' '+scene[0]+' preview');
      toggle.title=action;
      toggle.querySelector('path').setAttribute('d',playing?'M5 4H10V20H5ZM14 4H19V20H14Z':'M6 3L21 12L6 21Z');
      if(visible && playing && !document.hidden)frame=requestAnimationFrame(tick);
    }
    function setScene(index){
      scene=scenes[index];
      el.setAttribute('aria-label',scene[0]+' · illustrative preview');
      replay.setAttribute('aria-label','Replay '+scene[0]+' preview');
      replay.title='Replay';
      seek.setAttribute('aria-label',scene[0]+' preview position');
      phase=-1;
      elapsed=playing?0:duration*.81;
      x=y=tx=ty=0;
      draw();
      sync();
    }
    function resize() {
      if(!canvas.clientWidth)return;
      const w=Math.min(1500,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2)));
      if(canvas.width!==w){
        canvas.width=w;
        canvas.height=Math.round(w*.7);
      }
      draw();
    }
    toggle.onclick=()=>{playing=!playing;sync()};
    replay.onclick=()=>{elapsed=0;playing=true;draw();sync()};
    seek.oninput=()=>{
      playing=false;
      elapsed=Number(seek.value)*duration/1000;
      draw();sync();
    };
    canvas.onpointermove=e=>{
      if(reduced.matches||!playing||e.pointerType==='touch')return;
      const bounds=canvas.getBoundingClientRect();
      tx=(e.clientX-bounds.left)/bounds.width*2-1;
      ty=(e.clientY-bounds.top)/bounds.height*2-1;
    };
    canvas.onpointerleave=()=>{tx=ty=0};
    setScene(id);
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(el);
    document.addEventListener('visibilitychange',sync);
    reduced.addEventListener('change',()=>{
      playing=!reduced.matches;
      x=y=tx=ty=0;
      if(!playing)elapsed=.81*duration;
      draw();sync();
    });
    return {el,setScene,resize};
  }

  const main=createPlayer(plot,0);
  let selected=0;
  function place(){
    const host=compact.matches?panels[selected]:work;
    if(plot.parentElement!==host)host.append(plot);
    main.resize();
  }
  compact.addEventListener('change',place);
  place();
  panels.forEach((panel,i)=>panel.addEventListener('toggle',()=>{
    if(!panel.open)return;
    if(selected!==i){
      selected=i;
      main.setScene(i);
      place();
      if(!reduced.matches)main.el.animate([{opacity:.2,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
    }
    const summary=panel.querySelector('summary');
    if(summary.getBoundingClientRect().top<0 || (compact.matches && plot.getBoundingClientRect().bottom>innerHeight)) {
      summary.scrollIntoView({block:'start'});
    }
  }));

  const unfold=createPlayer(video.parentElement,5);
  const movie=document.querySelector('#movie');
  movie.hidden=false;
  function showMovie(show) {
    unfold.el.hidden=show;
    video.hidden=!show;
    movie.textContent=show?'Back to animation':'Watch narrated demo';
    if(!show)video.pause();
  }
  showMovie(false);
  movie.onclick=()=>{
    showMovie(video.hidden);
    if(!video.hidden)video.play().catch(()=>{});
  };
  video.addEventListener('play',()=>showMovie(true));
  document.querySelectorAll('.repos a').forEach((a,i)=>{
    const article=document.createElement('article');
    a.replaceWith(article);
    article.append(a);
    createPlayer(article,6+i);
  });
})();
