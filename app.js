const root=document.getElementById('app'), params=new URLSearchParams(location.search), roomId=params.get('r'), joining=params.get('join')==='1';
const questionDefault='Какой главный приём, эмоцию или открытие я забираю с педсовета в 2027 год?';
const svgTree='<svg viewBox="0 0 100 110" aria-hidden="true"><path fill="#d9b670" d="M50 0l3.8 10.2 10.8.4-8.5 6.7 3 10.3L50 21.3l-9.1 6.3 3-10.3-8.5-6.7 10.8-.4z"/><path fill="#75a98b" d="M50 22L72 53H62L84 77H73L97 100H3L27 77H16L38 53H28Z"/><path fill="#d9b670" d="M45 99h10v10H45z"/></svg>';
const brand='<div class="brand"><img class="school-emblem" src="emblem.webp" alt="Эмблема школы № 42" onerror="this.hidden=true"><span>ГУО «Средняя школа № 42 г. Могилева»<br><small>Территория педагогического поиска и открытий</small></span></div>';
const title='<h1>Ёлка педагогических открытий <em>2027</em></h1>';
let state=null, owner=null, timer=null, busy=false, loading=false, prev='', sharedUrl='', lastLayoutCount=0;
const $=s=>document.querySelector(s), get=(k)=>{try{return localStorage.getItem(k);}catch{return null;}}, put=(k,v)=>{try{localStorage.setItem(k,v);}catch{}};
const api=(path,body)=>window.elkaApi(path,body);
const notify=s=>{let t=document.createElement('div');t.className='toast';t.textContent=s;document.body.append(t);setTimeout(()=>t.remove(),2800);};
const copy=async(s)=>{try{await navigator.clipboard.writeText(s);notify('Скопировано');}catch{prompt('Скопируйте ссылку или код:',s);}};
const participant=()=>{let p=get('elka-participant');if(!p){p=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');put('elka-participant',p);}return p;};
const star=(c,x,y,r)=>{c.beginPath();for(let i=0;i<10;i++){let a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.43:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}c.closePath();};
const treePath=()=>{let p=new Path2D();p.moveTo(500,168);p.bezierCurveTo(470,265,402,340,355,405);p.bezierCurveTo(265,565,180,725,56,985);p.quadraticCurveTo(500,1050,944,985);p.bezierCurveTo(820,725,735,565,645,405);p.bezierCurveTo(598,340,530,265,500,168);p.closePath();return p;};
const treePhoto=new Image();let treeReady=false,lastDraws=new Map();treePhoto.onload=()=>{treeReady=true;for(const [canvas,args] of lastDraws)if(canvas.isConnected)draw(canvas,...args);};treePhoto.src='tree.png';
const colors=['#fff2d5','#efd18d','#c3e9c5','#f3e7ae','#e9a5a0','#ffffff','#a6dbc0'];
function draw(canvas,words,finished=false){
  lastDraws.set(canvas,[words,finished]);const c=canvas.getContext('2d');canvas.width=1000;canvas.height=1080;c.clearRect(0,0,1000,1080);const path=treePath();
  if(treeReady){c.drawImage(treePhoto,0,0,1000,1080);}else{let g=c.createLinearGradient(0,140,0,1080);g.addColorStop(0,'#1c5f38');g.addColorStop(1,'#0e3827');c.fillStyle=g;c.fill(path);star(c,500,80,54);c.fillStyle='#f3cb78';c.fill();}
  c.save();c.clip(path);c.fillStyle='#071c1750';c.fillRect(0,0,1000,1080);c.restore();
  if(!words.length)return 0;
  const ordered=words.slice().sort((a,b)=>b.count-a.count||a.word.localeCompare(b.word,'ru')), n=ordered.length, max=Math.max(...ordered.map(w=>Number(w.count)));
  const base=Math.min(62,280/Math.sqrt(n+4));
  const gapBase=n>=40?3:n>=20?4:6;
  // Cross-sections of the fir, queried once so that each packing pass is quick.
  const bounds=[];
  for(let y=167;y<=1021;y++){
    if(!c.isPointInPath(path,500,y)){bounds[y]=null;continue;}
    let l=0,r=500;for(let i=0;i<11;i++){let m=(l+r)/2;if(c.isPointInPath(path,m,y))r=m;else l=m;}
    bounds[y]=[r+3,1000-r-3];
  }
  function span(top,bottom){let a=0,d=1000;
    for(const y of [Math.floor(top),Math.ceil(bottom),Math.round((top+bottom)/2)]){const v=bounds[y];if(!v)return null;a=Math.max(a,v[0]);d=Math.min(d,v[1]);}return [a,d];
  }
  const textWidth=(str)=>c.measureText(str).width;
  function wrap(text,target){const parts=text.split(' ');if(parts.length<2||textWidth(text)<=target)return [text];
    let choice=[text],best=Infinity;
    for(let i=1;i<parts.length;i++){const a=parts.slice(0,i).join(' '),b=parts.slice(i).join(' '),wa=textWidth(a),wb=textWidth(b);const diff=Math.max(wa,wb)+.15*Math.abs(wa-wb);if(diff<best){best=diff;choice=[a,b];}}
    return choice;
  }
  function pack(factor){
    const pad=factor<.56?Math.max(1.5,gapBase-1.5):gapBase;
    const items=ordered.map((w,i)=>{const weight=Number(w.count), scale=max>1?.78+.62*Math.sqrt(weight/max):1;
      const seed=Array.from(w.word).reduce((v,ch)=>(v*31+ch.codePointAt(0))>>>0,2166136261);
      let font=Math.max(n>=50?9:10,Math.round(base*scale*factor));c.font=(weight>1?'700':'600')+' '+font+'px Arial, sans-serif';
      const lines=wrap(w.word,n>=40?220:n>=20?275:430),width=Math.max(...lines.map(textWidth))+2*pad,height=font*1.12*lines.length+2*pad;
      return {word:w.word,weight,seed,i,font,lines,width,height};});
    // Pack large rectangles first, then use the remaining gaps for smaller words.
    items.sort((a,b)=>b.width*b.height-a.width*a.height||b.weight-a.weight||a.i-b.i);
    const used=[];
    for(const item of items){const {width,height,seed}=item;let best=null;
      const targetY=n<7?650:565+(seed%331)-165,targetX=n<7?500:500+((seed>>>10)%241)-120;
      // A dense set of candidate rows, including edges of words already placed.
      const rows=[];for(let y=180+height/2;y<=1015-height/2;y+=5)rows.push(y);
      for(const u of used){rows.push(u.b-height/2,u.e+height/2);}
      for(const y of rows){const b=y-height/2,e=y+height/2,limits=span(b,e);if(!limits||limits[1]-limits[0]<width)continue;
        let free=[limits];for(const u of used){if(b>=u.e||e<=u.b)continue;const next=[];for(const [l,r] of free){if(u.a>=r||u.d<=l){next.push([l,r]);continue;}if(u.a-l>=width)next.push([l,u.a]);if(r-u.d>=width)next.push([u.d,r]);}free=next;if(!free.length)break;}
        for(const [l,r] of free){if(r-l<width)continue;const left=l+width/2,right=r-width/2,near=Math.max(left,Math.min(right,targetX));const candidates=n<7?[near]:[left,right,near];
          for(const x of candidates){const a=x-width/2,d=x+width/2;
            const gap=Math.min(x-left,right-x),score=Math.abs(y-targetY)*.38+Math.abs(x-targetX)*.27+(r-l-width)*.12+(n>=7?gap*.55:0);
            if(!best||score<best.score)best={...item,x,y,a,b,d,e,score};}
        }
      }
      if(best)used.push(best);
    }
    return used;
  }
  // Shrink the whole cloud gradually, not just the last answers. This keeps equal
  // answers similar in size and keeps the larger, repeated answers prominent.
  let placed=[];for(let factor=1;factor>=.27;factor*=.89){const next=pack(factor);if(next.length>placed.length)placed=next;if(next.length===n){placed=next;break;}}
  c.textAlign='center';c.textBaseline='middle';
  for(const w of placed){c.font=(w.weight>1?'700 ':'600 ')+w.font+'px Arial, sans-serif';c.fillStyle=colors[(w.seed+w.i)%colors.length];c.lineJoin='round';c.lineWidth=Math.max(1.25,w.font*.059);c.strokeStyle='#07271e';c.shadowColor='#000d';c.shadowBlur=Math.min(4,w.font*.18);
    for(let i=0;i<w.lines.length;i++){const y=w.y+(i-(w.lines.length-1)/2)*w.font*1.12;c.strokeText(w.lines[i],w.x,y);c.fillText(w.lines[i],w.x,y);}c.shadowBlur=0;
  }
  return placed.length;
}
function qr(container,url){try{let m=qrMatrix(url), n=m.length+8, parts=[];for(let y=0;y<m.length;y++)for(let x=0;x<m.length;x++)if(m[y][x])parts.push('M'+(x+4)+' '+(y+4)+'h1v1h-1z');container.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+n+' '+n+'" shape-rendering="crispEdges" role="img" aria-label="QR-код для ответа"><rect width="100%" height="100%" fill="white"/><path d="'+parts.join('')+'" fill="#082522"/></svg>';}catch(e){container.textContent='QR-код недоступен. Скопируйте ссылку.';}}
const demoWords=[['Вдохновение',4],['Сотрудничество',3],['Творчество',3],['Открытия',3],['Команда',2],['Наставничество',2],['Идеи',2],['Развитие',2],['Поддержка',1],['Диалог',1],['Опыт',1],['Поиск',1],['Радость',1],['Успех',1],['Интерес',1],['Рост',1],['Доверие',1],['Мастерство',1]].map(([word,count])=>({word,count}));
function setup(){
  const last=get('elka-last');root.innerHTML='<header class="top">'+brand+'</header><main class="stage"><div class="heading">'+title+'<p>Живая рефлексия к завершению декады педагогического мастерства</p></div><div class="setup"><div><div class="tree-wrap"><canvas id="demo" aria-label="Пример ёлки из слов"></canvas></div><div class="demo">Демонстрационный пример</div></div><section class="panel"><h2>Создадим нашу ёлку!</h2><p>Педагоги добавят свои открытия со смартфонов, а на экране появится общее облако слов.</p><form id="create"><label class="field-label" for="question">Вопрос для рефлексии</label><textarea class="field" id="question" rows="3" required maxlength="180"></textarea><button class="primary wide" type="submit">Создать живую ёлку</button><div class="error" id="error" role="alert"></div></form>'+(last?'<button class="secondary wide" id="resume">Открыть предыдущую ёлку</button>':'')+'</section></div></main>';
  $('#question').value=questionDefault;draw($('#demo'),demoWords);if(last)$('#resume').onclick=()=>location.href='?r='+encodeURIComponent(last);
  $('#create').onsubmit=async e=>{e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;button.textContent='Создаём…';$('#error').textContent='';try{let data=await api('rooms',{question:$('#question').value});put('elka-owner-'+data.id,data.owner);put('elka-last',data.id);location.href='?r='+data.id;}catch(err){$('#error').textContent=err.message;button.disabled=false;button.textContent='Создать живую ёлку';}};
}
function host(){
  owner=get('elka-owner-'+roomId);sharedUrl=location.origin+location.pathname+'?r='+roomId+'&join=1';root.innerHTML='<header class="top">'+brand+'<div class="actions"><button class="secondary" id="settings">Управление</button><button class="secondary" id="fullscreen">На весь экран</button></div></header><main class="stage"><div class="heading">'+title+'<p id="question-display"></p></div><div class="main"><div class="tree-wrap"><canvas id="tree" aria-label="Живое облако слов в виде новогодней ёлки"></canvas><div class="empty" id="empty">Станьте первым, кто украсит нашу ёлку!</div></div><aside class="side"><h2>Добавьте своё открытие</h2><p>Наведите камеру телефона на QR-код</p><div class="qr" id="qr"></div><span class="status" id="status">Подключаемся…</span><div class="count"><strong id="count">0</strong><span id="count-label">ответов</span></div><div class="small-actions"><button class="secondary" id="test">Открыть форму</button><button class="secondary" id="save">Сохранить PNG</button></div><button class="secondary copy" id="copy">Скопировать ссылку</button><div class="error" id="host-error" role="status"></div></aside></div><div class="footer" id="footer">Пусть каждое открытие станет началом нового успеха!</div></main><button class="secondary exit" id="exit">Выйти из полноэкранного режима</button><dialog class="admin-drawer" id="dialog"><div id="admin"></div><button class="secondary wide" id="close-dialog">Закрыть</button></dialog>';
  $('#question-display').textContent=questionDefault;draw($('#tree'),[]);qr($('#qr'),sharedUrl);$('#copy').onclick=()=>copy(sharedUrl);$('#test').onclick=()=>window.open(sharedUrl,'_blank','noopener');$('#save').onclick=saveImage;$('#settings').onclick=()=>{admin();$('#dialog').showModal();};$('#close-dialog').onclick=()=>$('#dialog').close();$('#fullscreen').onclick=async()=>{document.body.classList.add('fullscreen');try{await document.documentElement.requestFullscreen();}catch{}};$('#exit').onclick=async()=>{document.body.classList.remove('fullscreen');if(document.fullscreenElement)try{await document.exitFullscreen();}catch{}};document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)document.body.classList.remove('fullscreen');});
  poll();timer=setInterval(poll,1500);
}
function saveImage(){if(!state){notify('Дождитесь загрузки ответов');return;}const canvas=document.createElement('canvas');canvas.width=1400;canvas.height=1500;const c=canvas.getContext('2d'),g=c.createRadialGradient(700,600,0,700,600,800);g.addColorStop(0,'#245d49');g.addColorStop(1,'#082b28');c.fillStyle=g;c.fillRect(0,0,1400,1500);c.textAlign='center';c.fillStyle='#fff4db';c.font='46px Georgia';c.fillText('Ёлка педагогических открытий — 2027',700,88);c.font='22px Arial';c.fillStyle='#d5dfcc';c.fillText('ГУО «Средняя школа № 42 г. Могилева»',700,126);c.drawImage($('#tree'),155,165,1090,1177);c.font='25px Georgia';c.fillStyle='#e7c37a';c.fillText('Пусть каждое открытие станет началом нового успеха!',700,1410);c.font='18px Arial';c.fillStyle='#e0e9d8';c.fillText('Ответов: '+state.total,700,1450);const a=document.createElement('a');a.download='Ёлка педагогических открытий — 2027.png';a.href=canvas.toDataURL('image/png');a.click();}
async function poll(){if(loading)return;loading=true;try{const next=await api('rooms/'+roomId);const was=state?.open;state=next;owner=state.isOwner?true:null;$('#host-error').textContent='' ;$('#question-display').textContent=state.question;$('#count').textContent=state.total;const n=state.total;$('#count-label').textContent=n%100>=11&&n%100<=14?'ответов':n%10===1?'ответ':n%10>=2&&n%10<=4?'ответа':'ответов';$('#status').textContent=state.open?'Ответы поступают':'Приём ответов завершён';$('#status').classList.toggle('closed',!state.open);$('#empty').hidden=state.words.length!==0||!state.open;const sign=JSON.stringify([state.words,state.open]);if(sign!==prev){prev=sign;lastLayoutCount=draw($('#tree'),state.words,!state.open);if($('#dialog').open&&owner)admin();}$('#host-error').textContent=lastLayoutCount<state.words.length?'На ёлке '+lastLayoutCount+' из '+state.words.length+' уникальных ответов. Все ответы доступны в управлении.':'';$('#footer').textContent=state.open?'Пусть каждое открытие станет началом нового успеха!':'Пусть 2027 год будет годом новых педагогических открытий!';$('#footer').classList.toggle('celebrate',!state.open);if(was===true&&!state.open)confetti();}catch(e){$('#host-error').textContent=e.message;$('#status').textContent='Связь потеряна — повторяем';}finally{loading=false;}}
function confetti(){let c=document.createElement('div');c.className='confetti';for(let i=0;i<55;i++){let el=document.createElement('i');el.style.left=Math.random()*100+'%';el.style.background=colors[i%colors.length];el.style.animationDelay=Math.random()*1.1+'s';el.style.setProperty('--drift',(Math.random()*180-90)+'px');c.append(el);}document.body.append(c);setTimeout(()=>c.remove(),4500);}
async function control(action,extra={}){if(busy)return;busy=true;try{await api('rooms/'+roomId+'/'+action,{owner,...extra});await poll();admin();notify('Готово');}catch(e){notify(e.message);}finally{busy=false;}}
function admin(){const target=$('#admin');if(!owner){target.innerHTML='<h2>Управление ведущего</h2><p>Откройте сеанс в исходном браузере, в котором он был создан. Только ведущий может управлять ответами.</p>';return;}
  target.innerHTML='<h2>Управление ёлкой</h2><div class="small-actions"><button class="primary" id="toggle">'+(state?.open?'Завершить ответы':'Возобновить ответы')+'</button><button class="secondary danger" id="reset">Начать новый сбор</button></div><p class="field-label" style="margin-top:18px">Управление защищено. Не очищайте данные браузера ведущего до конца мероприятия.</p><p class="field-label" style="margin-top:18px">Ответы участников</p><div class="list" id="words"></div>';
  $('#toggle').onclick=()=>control('toggle',{open:!state?.open});$('#reset').onclick=()=>{if(confirm('Начать новый сбор? Текущие ответы исчезнут с ёлки, но сохранятся в базе.'))control('reset');};const list=$('#words');if(!state?.words.length)list.textContent='Пока нет ответов.';for(const w of state?.words||[]){let item=document.createElement('div'), label=document.createElement('span'),del=document.createElement('button');item.className='item';label.textContent=w.word+' × '+w.count;del.className='secondary danger';del.textContent='Удалить';del.onclick=()=>control('remove',{normalized:w.normalized});item.append(label,del);list.append(item);}
}
async function guest(){root.innerHTML='<main class="guest">'+brand+'<section class="panel"><div class="tiny-tree" style="margin:0 auto 10px">'+svgTree+'</div><h1>Ёлка педагогических <em>открытий</em></h1><p class="question" id="guest-question">'+questionDefault+'</p><div id="guest-body" class="loading">Подключаемся…</div></section></main>';await guestPoll(true);timer=setInterval(()=>guestPoll(false),2500);}
function guestForm(){const b=$('#guest-body');b.className='';b.innerHTML='<form id="answer-form"><label for="answer" class="field-label" style="text-align:left">Ваше слово или короткое словосочетание</label><input id="answer" class="field" maxlength="48" placeholder="Например, вдохновение" autocomplete="off" required><div class="char"><span>До 5 слов</span><span id="chars">0 / 48</span></div><button class="primary wide" type="submit">Добавить на ёлку</button><div class="error" id="answer-error" role="alert"></div></form><p class="privacy">Ответ анонимный. Один ответ с браузера.</p>';
  $('#answer').oninput=e=>$('#chars').textContent=e.target.value.length+' / 48';$('#answer-form').onsubmit=async e=>{e.preventDefault();if(busy)return;const button=e.target.querySelector('button'), word=$('#answer').value;busy=true;button.disabled=true;button.textContent='Добавляем…';$('#answer-error').textContent='';try{let r=await api('rooms/'+roomId+'/answer',{participant:participant(),word,generation:state.generation});put('elka-answer-'+roomId,JSON.stringify({generation:state.generation,word:r.word}));thanks(r.word);}catch(err){$('#answer-error').textContent=err.message;button.disabled=false;button.textContent='Добавить на ёлку';}finally{busy=false;}};
}
function thanks(word){const b=$('#guest-body');b.className='';b.innerHTML='<div class="checkmark">✓</div><div class="thanks">Спасибо за ваше открытие!</div><p>Ваш ответ добавлен на общую ёлку.</p><div class="word" id="sent-word"></div><p class="privacy">С наступающим Новым 2027 годом!</p>';$('#sent-word').textContent=word;}
async function guestPoll(first){if(loading||busy)return;loading=true;try{let next=await api('rooms/'+roomId), changed=!state||next.generation!==state.generation||next.open!==state.open;state=next;$('#guest-question').textContent=state.question;if(first||changed){let answer;try{answer=JSON.parse(get('elka-answer-'+roomId)||'null');}catch{}if(answer?.generation===state.generation)thanks(answer.word);else if(!state.open){$('#guest-body').className='';$('#guest-body').innerHTML='<div class="thanks">Приём ответов завершён</div><p>Спасибо за участие в нашей декаде. С наступающим Новым годом!</p>';}else guestForm();}}catch(e){if(first||!state){$('#guest-body').className='';$('#guest-body').textContent=e.message;}}finally{loading=false;}}
function snowfall(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const snow=document.getElementById('snow');for(let i=0;i<50;i++){let f=document.createElement('span');f.textContent=i%5===0?'❄':'•';f.style.setProperty('--x',((i*37.77)%100)+'vw');f.style.setProperty('--size',(i%5===0?16+(i%4)*4:5+(i%7))+'px');f.style.setProperty('--duration',(12+(i%9)*2)+'s');f.style.setProperty('--delay',(-i*.94)+'s');f.style.setProperty('--drift',((i%2?1:-1)*(20+i%30))+'px');snow.append(f);}}snowfall();if(roomId&&joining)guest();else if(roomId)host();else setup();

