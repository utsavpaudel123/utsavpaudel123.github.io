(() => {
  const mini = document.querySelector('#mini');
  const $ = selector => mini.querySelector(selector);
  const stage = $('.trail'), figure = $('.mini-fig'), gear = $('.gear');
  const form = $('.ask'), input = $('#query'), choices = $('.choices');
  const link = $('#destination'), note = $('.chat-foot span');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const online = location.hostname === 'utsavpaudel.me' || location.hostname === 'www.utsavpaudel.me';
  let nepali = false, turns = [], pending, topic, joke = 0, waves = 0;
  const tr = (en, ne) => nepali ? ne : en;

  const prompts = {
    build:['What do you build?', 'के बनाउनुहुन्छ?'],
    quiz:['Quiz me on AI','एआई क्विज'],
    trek:['Why the mountains?', 'हिमाल किन?'],
    joke:['Tell me an ML joke','जोक सुनाउनुहोस्'],
    stack:['Your stack?', 'कुन प्रविधि?'],
    rag:['Explain RAG','RAG के हो?'],
    voice:['Voice AI','भ्वाइस एआई'],
    visa:['Visa Analytics','भिसा एनालिटिक्स'],
    golend:['GoLend AI','GoLend AI'],
    graph:['Lender IQ','Lender IQ'],
    lane:['LANE','LANE'],
    open:['Open source','ओपन सोर्स'],
    hire:['Can we work together?', 'सँगै काम गरौँ?'],
    cv:['Your CV','सीभी'],
    where:['Where are you based?', 'कहाँ बस्नुहुन्छ?'],
    career:['Your experience','अनुभव'],
    about:['About you','परिचय'],
    depth:['How does the 3D work?', 'थ्रीडी कसरी बन्यो?']
  };
  const home = ['build','trek','quiz','joke'];
  // Local replies also work in the downloadable, offline portfolio.
  const pages = {
    intro:['Namaste! I’m Utsav, scaled down to fit your screen. Ask me what happens when you interrupt a voice agent. Or tap my beanie.','नमस्ते! म उत्सवको सानो रूप हुँ। एआईसँग कुरा गर्दागर्दै बीचमै बोल्दा के हुन्छ, सोध्नुस् न। वा मेरो टोपी छुनुस्।'],
    build:['I build voice agents that take calls and search tools that show their sources. Pick a project and I’ll show you the part I worked on.','म फोन उठाउने भ्वाइस एजेन्ट र स्रोतसहित जवाफ दिने खोज प्रणाली बनाउँछु। एउटा प्रोजेक्ट छान्नुस्, मेरो काम देखाउँछु।','work',['voice','visa','golend','graph','lane']],
    voice:['Say you call a clinic and change the date halfway through a sentence. The agent has to keep listening. I built the stream manager between Twilio and Amazon Nova Sonic.','क्लिनिकमा फोन गर्दा बोल्दै गर्दा मिति फेर्नुभयो भने पनि एजेन्टले सुनिरहनुपर्छ। मैले Twilio र Amazon Nova Sonic जोड्ने स्ट्रिम म्यानेजर बनाएँ।','voice',['stack','rag','build']],
    visa:['A visa rule is only useful if you can check it. My search system filters by country and gets each link straight from the source document.','भिसाको नियम कहाँ लेखिएको छ भनेर जाँच्न मिल्नुपर्छ। मेरो प्रणालीले देशअनुसार कागजात छानेर त्यसैबाट लिङ्क लिन्छ।','visa',['rag','graph','build']],
    golend:['I used Amazon Nova Pro to turn everyday questions into read-only SQL. For deal descriptions, I paired keyword search with pgvector so different wording still works.','GoLend मा मैले सामान्य प्रश्नलाई SQL मा बदल्न Nova Pro प्रयोग गरेँ। फरक शब्दले पनि खोज्न मिलोस् भनेर pgvector थपेँ।','golend',['graph','stack','build']],
    graph:['The same borrower can show up in dozens of files. I connected those records in Neo4j. We cut retrieval time in half across more than 10,000 documents.','एउटै ऋणी धेरै फाइलमा भेटिन्छ। मैले Neo4j मा ती विवरण जोडेँ। १० हजारभन्दा बढी कागजातमा खोज्ने समय आधा भयो।','graph',['rag','golend','build']],
    lane:['If you approve a spec and someone edits it, did you approve the new version? LANE checks the document hash and asks for another review when it changes.','तपाईंले स्वीकृत गरेको विवरण पछि फेरियो भने के गर्ने? मैले बनाएको LANE ले ह्यास जाँच्छ र फेरिएको विवरणको समीक्षा फेरि माग्छ।','lane',['open','stack','build']],
    stack:['For a phone call, Twilio and Nova Sonic. For search, Python, FastAPI and Bedrock. For the part where I need to see the tensors, PyTorch.','फोनका लागि Twilio र Nova Sonic। खोजका लागि Python, FastAPI र Bedrock। टेन्सर हेर्नुपरे PyTorch।','tools',['voice','open','cv']],
    rag:['Think open-book exam. First find the right page, then answer with that page in front of you. That’s retrieval-augmented generation, or RAG.','किताब हेरेर दिने परीक्षा सम्झनुस्। पहिले सही पाना खोज्ने, अनि त्यही हेरेर उत्तर दिने। यही हो RAG।','visa',['graph','quiz','build']],
    open:['I wanted to see how changing one number changes what a transformer pays attention to. So I made Unfold. Try changing the values for “sat” in the demo.','एउटा अङ्क फेर्दा ट्रान्सफर्मरको ध्यान कता जान्छ भनेर देखाउन मैले Unfold बनाएँ। डेमोमा “sat” को मान फेरेर हेर्नुस्।','open-source',['stack','lane','quiz']],
    trek:['I live in Kathmandu. When I close the laptop, I like heading for the mountains. I came back from Annapurna with enough photos to turn one into a 3D experiment.','म काठमाडौंमा बस्छु। ल्यापटप बन्द गरेपछि हिमालतिर जान मन लाग्छ। अन्नपूर्णबाट ल्याएको फोटोमा थ्रीडी प्रयोग पनि गरेँ।','depth',['depth','where','joke']],
    depth:['Depth Anything estimates how far each pixel is from the camera. I turn those pixels into dots. Drag the photo and watch the jacket move against the peaks.','Depth Anything ले हरेक पिक्सेलको दूरी अनुमान गर्छ। म तिनलाई बिन्दुमा बदल्छु। फोटो तानेर हिमाल र ज्याकेट कसरी सर्छन् हेर्नुस्।','depth',['trek','stack','quiz']],
    where:['Kathmandu, Nepal. The mountains are in the photos. The momos are here with me.','काठमाडौं, नेपाल। हिमाल फोटोमा छ। मःमः चाहिँ यतै छ।','about',['trek','career','joke']],
    about:['I’m Utsav Paudel, an ML engineer in Kathmandu. My college project detected face masks. These days I build AI that handles phone calls and searches documents.','म उत्सव पौडेल, काठमाडौंमा काम गर्ने एमएल इन्जिनियर। कलेजमा मास्क पत्ता लगाउने मोडेल बनाएँ। अहिले फोन उठाउने र कागजात खोज्ने एआई बनाउँछु।','about',['career','trek','build']],
    career:['I started at E.K. Solutions, worked on document AI at Fusemachines, and joined Leapfrog Technology in May 2025. I also help teach engineers to build with AI.','E.K. Solutions बाट सुरु गरेँ। Fusemachines मा कागजातसम्बन्धी एआईमा काम गरेँ। मे २०२५ देखि Leapfrog Technology मा छु।','career',['stack','cv','hire']],
    hire:['Tell me what you’re trying to build and where you’re stuck. The full-size Utsav handles availability and project conversations by email.','के बनाउन खोज्नुभएको हो र कहाँ अड्किनुभयो भनेर इमेल गर्नुस्। समय र कामबारे उत्सव आफैँले जवाफ दिन्छन्।','contact',['cv','build','career']],
    cv:['My CV has the project details, tools and dates in one place.','मेरो सीभीमा प्रोजेक्ट, प्रविधि र अनुभवको विवरण छ।','cv',['career','hire','build']],
    unknown:['I don’t have a reliable answer for that here. Try one of these topics or ask Utsav directly.','यसको भरपर्दो जवाफ मसँग छैन। यीमध्ये एउटा विषय छान्नुस् वा उत्सवलाई इमेल गर्नुस्।','contact',['build','stack','career','trek']]
  };
  const destinations = {
    work:['Selected work','मेरो काम'],career:['Experience','अनुभव'],about:['About me','मेरो परिचय'],
    contact:['Get in touch','सम्पर्क'],tools:['See my toolkit','प्रविधि हेर्नुहोस्'],
    'open-source':['Watch Unfold','Unfold हेर्नुहोस्'],depth:['Try the point cloud','थ्रीडी हेर्नुहोस्'],
    cv:['Download CV','सीभी डाउनलोड']
  };
  const projects = ['voice','visa','golend','graph','lane'];
  function destination(id) {
    link.hidden = !id;
    if (!id) return;
    const project = projects.indexOf(id);
    link.textContent = project >= 0 ? tr('See ','हेर्नुहोस् · ') + tr(...prompts[id]) : tr(...destinations[id]);
    link.removeAttribute('download');
    link.onclick = null;
    if (id === 'cv') {
      const cv = document.querySelector('.introduction .download');
      link.href = cv.href;
      link.download = cv.download;
    } else {
      link.href = '#' + (project >= 0 ? 'work' : id==='tools' ? 'toolkit' : id==='depth' ? 'top' : id);
      if (project >= 0) link.onclick = () => {document.querySelectorAll('.cases details')[project].open=true};
      if (id==='tools') link.onclick = () => {document.querySelector('#toolkit').open=true};
      if (id==='depth') link.onclick = e => {e.preventDefault();document.querySelector('#try-depth').click()};
    }
  }
  function react(name, ms) {
    stage.classList.remove(name);
    void stage.offsetWidth;
    stage.classList.add(name);
    clearTimeout(timers[name]);
    timers[name] = setTimeout(()=>stage.classList.remove(name),ms);
  }
  const timers = {};
  function show(text, heading='', target, suggestions=home) {
    $('#question').textContent = heading;
    $('#reply').textContent = text;
    destination(target);
    const fromChoice = choices.contains(document.activeElement);
    choices.replaceChildren();
    for (const id of suggestions) {
      const btn = document.createElement('button');
      btn.type='button';
      btn.textContent=tr(...prompts[id]);
      btn.onclick=()=>choose(id);
      choices.append(btn);
    }
    if (fromChoice) $('.dialogue').focus({preventScroll:true});
    react('talking',Math.min(2300,350+text.length*13));
  }

  const jokes = [
    ['I asked my model for the shortest route to Annapurna. It said “Take a shortcut.” Perfect accuracy on the training trail.','अन्नपूर्ण जाने छोटो बाटो सोधेँ। मोडेलले भन्यो, “सर्टकट लिनुस्।” तालिमको बाटोमा त शतप्रतिशत मिल्थ्यो!'],
    ['I asked my RAG bot for a good momo place in Kathmandu. It cited my grocery list. Technically grounded. Still hungry.','मःमः कहाँ खाने भनेर मेरो बटलाई सोधेँ। उसले किनमेलको सूची देखायो। स्रोत त ठीक हो, भोक चाहिँ मेटिएन।'],
    ['My model got 100% on the test. Then I noticed the test was in the training set. Shortest celebration of my career.','मोडेलले जाँचमा सय पायो। पछि थाहा भयो, तालिममै प्रश्नपत्र दिइएछ। खुसी दुई सेकेन्ड टिक्यो।']
  ];
  const quiz = [
    [['My visa bot has to cite a rule that changed yesterday. What should it do first?', 'भिसाको नियम हिजो फेरियो। मेरो बटले सुरुमा के गर्नुपर्छ?'],
     [['Find the latest source','नयाँ स्रोत खोज्ने'],['Guess from memory','अनुमान गर्ने']],0,
     ['RAG retrieves the current document before answering.','RAG ले जवाफ दिनुअघि सान्दर्भिक कागजात खोज्छ।']],
    [['One borrower appears in 50 files. What would you use to trace the connections?', 'एक ऋणीको विवरण ५० फाइलमा छ। सम्बन्ध हेर्न के प्रयोग गर्ने?'],
     [['A tokenizer','टोकनाइजर'],['A graph','ग्राफ']],1,
     ['A graph records relationships. I used Neo4j for this in Lender IQ.','ग्राफले सम्बन्ध देखाउँछ। Lender IQ मा मैले Neo4j प्रयोग गरेँ।']],
    [['Can my 3D portrait show exactly what’s behind my jacket?', 'के मेरो थ्रीडी फोटोले ज्याकेट पछाडिको दृश्य ठ्याक्कै देखाउन सक्छ?'],
     [['Yes','सक्छ'],['No','सक्दैन']],1,
     ['One photo has no pixels for the hidden view. That’s why the dots spread apart when you turn it.','एउटा फोटोमा लुकेको भागका पिक्सेल हुँदैनन्। त्यसैले घुमाउँदा बिन्दुबीच खाली ठाउँ देखिन्छ।']]
  ];
  let step=0, score=0;
  function button(label,fn) {
    const b=document.createElement('button');
    b.type='button';
    b.textContent=label;
    b.onclick=fn;
    choices.append(b);
  }
  function askQuiz() {
    const [q,answers,right,reason]=quiz[step];
    show(tr(...q),tr('Question ','प्रश्न ')+(step+1)+' / '+quiz.length,null,[]);
    answers.forEach((a,i)=>button(tr(...a),()=>{
      const win=i===right;
      if(win) {score++;react('jumping',610)}
      step++;
      const done = step===quiz.length;
      const result = win ? tr('Exactly! ','मिल्यो! ') : tr('Almost. ','मिलेन। ');
      show(result+tr(...reason),tr('Score ','अङ्क ')+score+' / '+step,done?'depth':null,done?['quiz','build']:[]);
      if(!done) button(tr('Next question','अर्को प्रश्न'),askQuiz);
    }));
  }
  function stop() {
    pending?.abort();
    pending=null;
    form.removeAttribute('aria-busy');
    $('.ask button').disabled=false;
    note.textContent=online?tr('Custom questions go to Gemini','आफ्नो प्रश्न Gemini मा जान्छ'):tr('Offline answers','अफलाइन जवाफ');
  }
  function remember(q,a) {
    turns=turns.slice(-2);
    turns.push({role:'user',text:q},{role:'model',text:a});
  }
  function local(id,q='') {
    topic=id;
    const [en,ne,target,suggestions] = id==='joke' ? jokes[joke++%jokes.length] : pages[id];
    const answer=tr(en,ne);
    show(answer,q,target,suggestions);
    if (q && id!=='unknown') remember(q,answer);
  }
  function choose(id) {
    stop();
    if(id==='quiz') {topic='quiz';score=step=0;askQuiz();return}
    local(id,tr(...prompts[id]));
  }

  function match(q) {
    const s=q.toLowerCase();
    if(/quiz|क्विज/.test(s))return 'quiz';
    if(/joke|funny|जोक|चुट्किला/.test(s))return 'joke';
    if(/\bcv\b|resum[eé]|सीभी/.test(s))return 'cv';
    if(/hire|contact|email|collaborat|job offer|available|सम्पर्क|इमेल/.test(s))return 'hire';
    if(/3d|point cloud|depth|थ्रीडी/.test(s))return 'depth';
    if(/annapurna|trek|hike|hiking|mountain|photo|hobb|momo|हिमाल|पदयात्रा/.test(s))return 'trek';
    if(/where.*(based|live|from)|location|कहाँ बस/.test(s))return 'where';
    if(/voice|twilio|sonic|call|interrupt|भ्वाइस|फोन/.test(s))return 'voice';
    if(/visa|भिसा/.test(s))return 'visa';
    if(/golend|sql|pgvector/.test(s))return 'golend';
    if(/lender|graph|neo4j/.test(s))return 'graph';
    if(/\blane\b|specification/.test(s))return 'lane';
    if(/open.source|github|unfold|spotlite|attention|ओपन सोर्स/.test(s))return 'open';
    if(/rag\b|retrieval/.test(s))return 'rag';
    if(/stack|language|skills|framework|python|tool|प्रविधि/.test(s))return 'stack';
    if(/experience|career|company|leapfrog|fusemachines|where.*work|अनुभव/.test(s))return 'career';
    if(/project|build|what.*do|काम|बनाउ/.test(s))return 'build';
    if(/who|yourself|about you|college|stud|education|उत्सव|परिचय/.test(s))return 'about';
    return 'unknown';
  }
  const quick = new Map(Object.entries(prompts).flatMap(([id,pair])=>pair.map(label=>[label.toLowerCase().replace(/[?।]/g,''),id])));
  Object.entries({about:['who are you','hi','hello','namaste','नमस्ते'],build:['projects','what do you do'],rag:['what is rag'],where:['where are you based'],stack:['what is your tech stack'],joke:['tell me a joke'],quiz:['quiz','quiz me'],cv:['cv','resume'],hire:['contact','email']})
    .forEach(([id,list])=>list.forEach(q=>quick.set(q,id)));

  async function ask(q) {
    stop();
    if(!nepali && /[\u0900-\u097f]/.test(q)) {
      nepali=true;
      translate();
    }
    const instant=quick.get(q.toLowerCase().replace(/[?!.।]+$/g,'').trim());
    if(instant) return choose(instant);
    const hint=match(q);
    if(hint==='quiz')return choose(hint);
    if(!online || !navigator.onLine) {
      local(hint,q);
      note.textContent=tr('Offline answer','अफलाइन जवाफ');
      return;
    }
    const language = tr('English','Nepali');
    const complete = text=>{
      const id=hint==='unknown'?match(text):hint;
      const entry=pages[id] || pages[topic];
      show(text,q,entry?.[2],entry?.[3]);
      remember(q,text);
      topic=id;
      note.textContent=tr('Gemini · May make mistakes','Gemini · गल्ती हुन सक्छ');
    };
    if(turns.length && turns.at(-2).text===q) {
      const entry=pages[topic];
      show(turns.at(-1).text,q,entry?.[2],entry?.[3]);
      note.textContent=tr('Previous answer','अघिल्लो जवाफ');
      return;
    }
    const request=new AbortController();
    pending=request;
    form.setAttribute('aria-busy','true');
    $('.ask button').disabled=true;
    const preview=pages[hint];
    if (preview && hint!=='unknown') {
      show(tr(preview[0],preview[1]),q,preview[2],preview[3]);
      note.textContent=tr('Portfolio preview · Asking Gemini…','मेरो कामबाट · Gemini लाई सोध्दै…');
    } else {
      show(tr('Thinking…','सोच्दै छु…'),q,null,[]);
      note.textContent=tr('Asking Gemini…','Gemini लाई सोध्दै…');
    }
    const timer=setTimeout(()=>request.abort(),8100);
    try {
      const res=await fetch('/api/mini-me',{
        method:'POST',credentials:'omit',signal:request.signal,
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({question:'Answer in '+language+', in 1–2 short sentences. '+q,history:turns})
      });
      if (!res.ok) throw Error();
      const data=await res.json();
      if (request!==pending)return;
      if(!data.ok || !data.answer?.trim())throw Error();
      const text=data.answer.trim();
      complete(text);
    } catch {
      if(request!==pending)return;
      local(hint,q);
      note.textContent=tr('Gemini unavailable · Local answer','Gemini चलेन · स्थानीय जवाफ');
    } finally {
      clearTimeout(timer);
      if (request===pending) {
        pending=null;
        form.removeAttribute('aria-busy');
        $('.ask button').disabled=false;
      }
    }
  }
  form.onsubmit=e=>{
    e.preventDefault();
    const q=input.value.trim();
    if(!q || pending)return;
    input.value='';
    input.blur();
    ask(q);
    if (window.innerWidth<=900) $('.conversation').scrollIntoView({block:'nearest'});
  };

  const accessories = {
    shades:[['Now I match the photo at the top. Same shades, slightly smaller face.','अब माथिको फोटोसँग मिल्यो। उही चस्मा, अलि सानो अनुहार।'],['Back to reading logs.','अब फेरि लग पढ्ने बेला।']],
    snow:[['Fresh snow! Good thing I packed a second jacket.','हिउँ पर्‍यो! धन्न अर्को ज्याकेट पनि ल्याएँ।'],['Clear skies. Time for the summit photo.','आकाश खुल्यो। फोटो खिच्ने बेला भयो।']],
    jacket:[['The blue shell from my Annapurna photos. You can spot me from the next ridge.','अन्नपूर्णको फोटोमा लगाएको नीलो ज्याकेट। टाढैबाट चिन्न सकिन्छ।'],['Black jacket, blue beanie. Just like the sunrise shot.','कालो ज्याकेट, नीलो टोपी। बिहानको फोटोजस्तै।']]
  };
  for (let i=0;i<54;i++) {
    const flake=document.createElement('i'), size=2+Math.random()*5;
    flake.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;width:'+size+'px;height:'+size+'px;animation-duration:'+(18-size*1.5)+'s;animation-delay:-'+Math.random()*18+'s';
    $('.flakes').append(flake);
  }
  function aside(line) {
    if (pending || topic==='quiz')return;
    show(tr(...line));
  }
  for (const b of gear.querySelectorAll('button')) {
    b.onclick=()=>{
      const id=b.dataset.act, on=stage.classList.toggle(id);
      b.setAttribute('aria-pressed',on);
      if (id==='jacket')react('jumping',610);
      aside(accessories[id][on?0:1]);
    };
  }
  const greetings=[
    ['Namaste from Kathmandu! Tap my beanie to get me ready for the snow.','काठमाडौंबाट नमस्ते! मेरो टोपी छोएर हेर्नुस्।'],
    ['You found the wave button. I trained it on exactly one hand.','हात हल्लाउन एउटा हातकै डाटा काफी भयो।'],
    ['Three high fives. That counts as a small dataset, right?','तीनपटक हात मिलाइसक्यौँ। सानो डेटासेट त बन्यो नि?']
  ];
  figure.onclick=e=>{
    if(e.target.closest('.beanie,.glasses'))return $('[data-act="shades"]').click();
    react('waving',1500);
    aside(greetings[waves++%greetings.length]);
  };
  mini.addEventListener('pointermove',e=>{
    if(reduced.matches || e.pointerType==='touch')return;
    const rect=figure.getBoundingClientRect();
    const clamp=x=>Math.max(-1,Math.min(1,x));
    const x=clamp((e.clientX-rect.left-rect.width*.5)/240);
    const y=clamp((e.clientY-rect.top-rect.height*.36)/225);
    figure.style.setProperty('--mx',x*4+'px');
    figure.style.setProperty('--my',y*3+'px');
    figure.style.setProperty('--turn',x*5+'deg');
  });
  mini.onpointerleave=()=>figure.removeAttribute('style');
  function reset() {
    stop();
    turns=[];
    input.value='';
    local('intro');
  }
  function translate() {
    mini.lang=nepali?'ne':'en';
    $('#language').textContent=tr('नेपाली','English');
    $('#language').lang=nepali?'en':'ne';
    $('#mini-title').firstChild.nodeValue=tr('Ask Mini-Me','मलाई सोध्नुस्');
    $('#restart').textContent=tr('Start over','फेरि सुरु');
    figure.setAttribute('aria-label',tr('Wave at Mini-Me','हात हल्लाउनुहोस्'));
    input.placeholder=tr('Ask about my work…','मेरो कामबारे सोध्नुस्…');
    input.setAttribute('aria-label',input.placeholder);
    $('.ask button').setAttribute('aria-label',tr('Ask','सोध्नुस्'));
    $('[data-act="shades"] span').textContent=tr('Shades','चस्मा');
    $('[data-act="jacket"] span').textContent=tr('Jacket','ज्याकेट');
    $('[data-act="snow"] span').textContent=tr('Snow','हिउँ');
    reset();
  }
  $('#language').onclick=()=>{nepali=!nepali;translate()};
  $('#restart').onclick=reset;
  $('.dialogue').tabIndex=-1;
  translate();
  mini.hidden=false;
  document.querySelector('#meet').hidden=false;
  const hello=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)){react('waving',1500);hello.disconnect()}
  },{threshold:.45});
  hello.observe(figure);
})();
