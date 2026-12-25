import {createWorld,REQ,OPEN} from './world.js';
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)],cv=$('#world'),q=new URLSearchParams(location.search);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const TXT=[
 ['The street light outside our gate has been off since Monday.','Electricity'],['No water on our lane for three days.','Water'],['An auto tipped over at the pothole near the school.','Roads'],["My father's pension papers went in two months ago.",'Office PA'],
 ['Muddy water is coming from the hand pump.','Water'],['The whole lane is dark after the storm.','Electricity'],['The drain cover is broken and children walk here.','Roads'],['My scholarship form came back with no reason.','Office PA']];
const NAMES=['Sunita Devi','Ramesh Kumar','Farida Begum','Arvind Singh','Lakshmi N.','Gurpreet Kaur','Joseph D.','Meena Patil','Imran Ali','Kavita Joshi'],PAST=['Ration card correction, resolved','Water connection, resolved','Pension papers, waiting on department','Road repair request, in progress','School admission letter, resolved','Street light, resolved'];
if(cv&&q.has('still'))window.W=createWorld(cv,{still:true,offset:!q.has('plain')});
else if(cv)start();

function start(){
  let W;try{W=createWorld(cv,{offset:!cv.dataset.center})}catch(e){document.documentElement.classList.add('no3d');return}
  window.W=W;const view=cv.parentElement,mini=cv.dataset.view;
  if(calm)W.paused=true;
  const draw=()=>{if(calm||document.hidden)W.frame(.8,true)};
  const io=new IntersectionObserver(e=>{if(!document.body.classList.contains('mode'))W.visible(e[0].isIntersecting)},{rootMargin:'60px'});
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse')W.parallax(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1)},{passive:true});
  if(mini){if(['volunteers','analytics','citizens'].includes(mini))W.allLit(true);W.view(mini,mini,0,true);io.observe(view);W.run();show();return}
  function show(){requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.add('w3d')))}

  // ---- scroll story
  const chs=$$('.ch'),names=chs.map(c=>c.dataset.v),stage=$('.stage');let hold=0,mode='';
  function scroll(snap){if(mode||hold)return;const nar=innerWidth<=760,m=innerHeight*(nar?.64:.5),c=chs.map(e=>{const r=e.firstElementChild.firstElementChild.getBoundingClientRect();return r.top+r.height/2});let i=0;while(i<c.length-1&&c[i+1]<m)i++;const f=i<c.length-1?Math.min(1,Math.max(0,(m-c[i])/(c[i+1]-c[i]))):0;
    const g=Math.min(1,Math.max(0,(f-.22)/.56));W.view(names[i],names[i+1]||names[i],g,snap);const cur=g<.5?i:Math.min(i+1,c.length-1);W.allLit(cur>=3);
    stage.style.setProperty('--sc',cur===c.length-1?0:cur===c.length-2?.8:1);stage.classList.toggle('past',cur>0&&cur<c.length-1);if(scroll.c!==cur){scroll.c=cur;tip()}if(calm)draw()}
  addEventListener('scroll',()=>scroll(),{passive:true});addEventListener('resize',()=>scroll());

  // ---- information card
  const tipEl=$('#tip');function tip(h,x,y){if(!h){tipEl.hidden=true;return}tipEl.innerHTML=h;tipEl.hidden=false;if(innerWidth>760&&x!==undefined){tipEl.style.left=Math.min(innerWidth-310,x+16)+'px';tipEl.style.top=Math.max(80,Math.min(innerHeight-210,y-60))+'px'}else tipEl.style.left=tipEl.style.top=''}
  const wardCard=i=>`<b>Ward ${i+1}</b><p>${OPEN[i]} open requests. ${OPEN[i]>20?'This ward needs attention today.':OPEN[i]>10?'Work is moving, with a few late cases.':'Nearly clear.'}</p><small>Sample data</small>`;
  let dn=null;const act=new Map();let pinch=0;
  cv.addEventListener('pointerdown',e=>{dn={x:e.clientX,y:e.clientY,m:0};act.set(e.pointerId,e);if(mode)cv.setPointerCapture(e.pointerId)});
  cv.addEventListener('pointermove',e=>{if(!dn||!act.has(e.pointerId))return;const p=act.get(e.pointerId);dn.m=Math.max(dn.m,Math.hypot(e.clientX-dn.x,e.clientY-dn.y));if(mode){act.set(e.pointerId,e);if(act.size===2){const[a,b]=[...act.values()],d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(pinch)W.zoom(pinch/d);pinch=d}else W.drag(e.clientX-p.clientX,e.clientY-p.clientY);draw()}});
  const up=e=>{act.delete(e.pointerId);pinch=0;if(e.type==='pointerup'&&dn&&dn.m<8)tap(e.clientX,e.clientY);if(!act.size)dn=null};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{if(mode){e.preventDefault();W.zoom(1+e.deltaY*.001);draw()}},{passive:false});
  function tap(x,y){const h=W.hit(x,y);if(!h)return tip();if(mode==='game'){if(h.type==='pin')pickCard(h.i);return}
    if(h.type==='pin')tip(`<b>Ward ${REQ[h.i].w+1}</b><p>“${TXT[h.i][0]}”</p><small>Goes to: ${TXT[h.i][1]}. Sample request</small>`,x,y);
    else if(h.type==='home'){const n=h.i;tip(`<b>${NAMES[n%10]}</b><p>Ward ${h.w+1}, house ${n+11}</p><ul><li>${PAST[n%6]}</li><li>${PAST[(n+2+n%3)%6===n%6?(n+1)%6:(n+2+n%3)%6]}</li></ul><small>Sample record</small>`,x,y)}
    else if(h.type==='ward'){W.select(h.i);tip(W.current==='msg'?`<b>Ward ${h.i+1} selected</b><p>Only people in this ward would get the message.</p>`:wardCard(h.i),x,y)}else{tip();W.select(-1)}draw()}

  // ---- name on the signboard
  const say=n=>{W.nm=n;W.setName(n);const c=$('#c');if(c&&n)c.value=n;$$('.nm').forEach(i=>i.value=n)};
  $$('.nameform').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();say($('.nm',f).value.trim());$('.nm',f).blur();if(f.dataset.fly){clearTimeout(hold);W.view('office','office',0,calm);document.body.classList.add('fly');hold=setTimeout(()=>{hold=0;document.body.classList.remove('fly');scroll(calm)},5200)}draw()}));

  // ---- resolve one street light
  const rb=$('#fix'),rs=$$('#steps li'),rl=$('#fixsay');let st=0;W.pin(0,0);
  rb.addEventListener('click',()=>{st=(st+1)%4;if(st===0){W.resetPins(false);REQ.forEach((_,i)=>W.pin(i,0,undefined))}
    if(st===1)W.pin(0,1);if(st===2)W.pin(0,2);rs.forEach((l,i)=>l.classList.toggle('on',i<=st&&st<4));
    rb.textContent=['Assign to the ward lead','Mark as repaired','Tell the citizen','Start again'][st];rl.textContent=['','Assigned. Due in two days.','Repaired. Look at Ward 4.','Message sent: “Your street light in Ward 4 is working again.”'][st];draw()});
  // ---- message one ward
  $$('#wards button').forEach(b=>b.addEventListener('click',()=>{$$('#wards button').forEach(x=>x.setAttribute('aria-pressed',x===b));W.select(+b.dataset.w);draw()}));

  scroll(true);io.observe(stage);W.run();show();
  // ---- explore and game modes
  const ex=$('#explore'),gm=$('#game');let back=null;
  const LENS={requests:['Requests','Every bubble is a citizen waiting. Tap one to read it.','req'],citizens:['Citizens','Tap any building to see its sample record.','cit'],volunteers:['Volunteers','Volunteers move through the wards they are assigned to.','vol'],analytics:['Ward report','Taller and redder means more open requests. Tap a ward.','bar'],messages:['Messages','Tap a ward to see a message reach only that ward.','msg'],presence:['Public website','The hoarding shows a leader’s website. Add your name to it from the start of the page.','']};
  const inert=b=>{$$('header,.chs,main>*:not(.story),footer').forEach(e=>e.inert=b)};
  function open(m,btn){mode=m;back=btn;clearTimeout(hold);hold=0;document.body.classList.add('mode','m-'+m);document.body.classList.remove('fly');inert(true);tip();W.visible(true);W.size();(m==='explore'?ex:gm).hidden=false;
    if(m==='explore'){lens('requests');$('button',ex).focus()}else{W.free(true,'requests');W.time(.02);W.lens('');intro();draw()}}
  function close(){const m=mode;mode='';stop();document.body.classList.remove('mode','m-'+m);inert(false);ex.hidden=gm.hidden=true;tip();W.free(false);W.resetPins(false);REQ.forEach((_,i)=>W.pin(i,0,undefined));W.size();scroll(calm);const r=stage.getBoundingClientRect();W.visible(r.bottom>0&&r.top<innerHeight);if(back)back.focus({preventScroll:true})}
  function lens(n){W.allLit(n!=='requests');W.free(true,n);W.lens(LENS[n][2]);$('#lensay').textContent=LENS[n][1];$$('#dock button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===n));$('#tod').value=W.VIEWS[n].time*100;tip();draw()}
  $$('[data-open]').forEach(b=>b.addEventListener('click',()=>open(b.dataset.open,b)));$$('[data-close]').forEach(b=>b.addEventListener('click',close));
  addEventListener('keydown',e=>{if(!mode)return;if(e.key==='Escape')close();if(e.target.matches('input'))return;const k={ArrowLeft:[-26,0],ArrowRight:[26,0],ArrowUp:[0,18],ArrowDown:[0,-18]}[e.key];if(k){e.preventDefault();W.drag(...k);draw()}});
  $$('#dock button').forEach(b=>b.addEventListener('click',()=>lens(b.dataset.l)));$('#tod').addEventListener('input',e=>{W.time(e.target.value/100);draw()});

  // game: send each request to the right desk before patience runs out
  let tick,G,cur=-1;const LIFE=17,box=$('#cards'),stat=$('#gstat'),body=$('#gbody'),desks=$('#desks');
  function stop(){clearInterval(tick);tick=0}
  function intro(){stop();box.innerHTML='';desks.hidden=true;stat.textContent='';body.hidden=false;W.resetPins(true);W.allLit(false);body.innerHTML='<h2>Run the office for a morning</h2><p>Eight citizens will write to you. Send each request to the right desk before they give up. Every one you solve lights up the constituency.</p><button class="btn" id="go">Start the morning</button>';$('#go').onclick=play;$('#go').focus()}
  function play(){W.resetPins(true);W.allLit(false);G={t:0,n:0,open:[],ok:0,bad:0,miss:0,order:[0,1,2,3,4,5,6,7].sort(()=>Math.random()-.5)};body.hidden=true;desks.hidden=false;cur=-1;stop();tick=setInterval(beat,200);spawn()}
  function spawn(){const i=G.order[G.n++];G.open.push({i,l:LIFE});W.pin(i,0,true);const b=document.createElement('button');b.className='card';b.dataset.i=i;b.innerHTML=`<b>Ward ${REQ[i].w+1}</b><span>${TXT[i][0]}</span><i></i>`;b.onclick=()=>pickCard(i);box.append(b);if(cur<0)pickCard(i)}
  function pickCard(i){if(!G||!G.open.some(o=>o.i===i))return;if(cur>=0&&G.open.some(o=>o.i===cur))W.pin(cur,0);cur=i;W.pin(i,1);$$('.card',box).forEach(c=>{const s=+c.dataset.i===i;c.setAttribute('aria-pressed',s);if(s)c.scrollIntoView({block:'nearest',inline:'center',behavior:calm?'auto':'smooth'})})}
  function drop(i,ok){G.open=G.open.filter(o=>o.i!==i);$(`.card[data-i="${i}"]`,box)?.remove();if(ok){G.ok++;W.pin(i,2)}else{G.miss++;W.pin(i,0,false)}if(cur===i){cur=-1;if(G.open[0])pickCard(G.open[0].i)}}
  function beat(){if(document.hidden)return;G.t+=.2;if(G.n<8&&(G.t>=G.n*4.6||!G.open.length))spawn();[...G.open].forEach(o=>{o.l-=.2;const c=$(`.card[data-i="${o.i}"] i`,box);if(c)c.style.transform=`scaleX(${Math.max(0,o.l/LIFE)})`;if(o.l<=0)drop(o.i,false)});stat.textContent=`${G.ok} solved, ${G.miss} gave up, ${8-G.ok-G.miss} to go`;draw();if(G.ok+G.miss===8)end()}
  desks.addEventListener('click',e=>{const d=e.target.dataset.d;if(!d||cur<0)return;const i=cur;if(TXT[i][1]===d){desks.dataset.say='';drop(i,true)}else{G.bad++;const o=G.open.find(o=>o.i===i);o.l-=5;const c=$(`.card[data-i="${i}"]`,box);c.classList.remove('no');void c.offsetWidth;c.classList.add('no')}});
  function end(){stop();desks.hidden=true;body.hidden=false;const p=G.ok===8;W.allLit(p);W.time(p?1:.35);body.innerHTML=`<h2>${p?'Every citizen got an answer':G.ok>4?'A good morning, with '+G.miss+' left waiting':'The morning got away from you'}</h2><p>You solved ${G.ok} of 8${G.bad?`, and ${G.bad} went to the wrong desk first`:''}. A real office does this every day, across phone calls, visits and dozens of chats. IndianPol keeps the list, the owner and the deadline for you.</p><div class="acts"><button class="btn" id="ag">Play again</button><button class="btn alt" id="bk">Book a demo</button></div>`;$('#ag').onclick=play;$('#bk').onclick=()=>{back=null;close();location.hash='contact'};$('#ag').focus()}
  if(location.hash==='#explore')open('explore',null);
}
