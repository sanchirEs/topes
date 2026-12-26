{
const $=i=>document.getElementById(i), clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), seg=(p,a,b)=>clamp((p-a)/(b-a));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`), money=n=>n.toLocaleString('en-US')+'₮';

/* ---- the signal: one conduit per scene, exits where the next one enters ---- */
const phone=()=>innerWidth<=800;
const ROUTES={
 s0:()=>phone()?[[50,55],[96,55],[96,100]]:[[78,46],[95,46],[95,94],[71,94],[71,100]],
 s1:()=>phone()?[[96,0],[96,9],[50,9],[50,42],[96,42],[96,100]]:[[71,0],[71,100]],
 s2:()=>phone()?[[96,0],[96,20],[50,20],[50,47],[96,47],[96,100]]:[[71,0],[71,11],[9,11],[9,39],[90,39],[90,100]],
 s3:()=>phone()?[[96,0],[96,11],[34,11],[34,24]]:[[90,0],[90,11],[24,11],[24,30]], // ends in the siren: from here the signal is sound
 s4:()=>phone()?[[50,0],[50,12]]:[[50,0],[50,8]],
 s5:()=>{const b=$('exit').getBoundingClientRect(),x=(b.left+b.width/2)/innerWidth*100,y=(b.top-$('s5').querySelector('.pin').getBoundingClientRect().top+20)/innerHeight*100;return[[50,0],[50,11],[x,11],[x,y]]}
};
function drawWires(){for(const id in ROUTES){const svg=$(id).querySelector('.wire'),w=svg.clientWidth,h=svg.clientHeight,pts=ROUTES[id]().map(([x,y])=>[x*w/100,y*h/100]);
 let d=`M${pts[0]}`;pts.slice(1).forEach((q,i)=>{const n=pts[i+2],o=pts[i];if(!n){d+=`L${q}`;return}
  const r=Math.min(28,Math.hypot(q[0]-o[0],q[1]-o[1])/2,Math.hypot(n[0]-q[0],n[1]-q[1])/2),to=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[a[0]+(b[0]-a[0])/l*r,a[1]+(b[1]-a[1])/l*r]};d+=`L${to(q,o)}Q${q} ${to(q,n)}`});
 svg.innerHTML=`<path class="bg" d="${d}"/><path d="${d}"/>`;const p=svg.lastChild;p.L=p.getTotalLength();p.style.strokeDasharray=p.L+1;svg.p=p}}
const wire=(id,v)=>{const p=$(id).querySelector('.wire').p;if(p)p.style.strokeDashoffset=(p.L+1)*(1-v)};

const waves=document.querySelector('.waves');
waves.innerHTML=Array.from({length:7},()=>'<circle pathLength="360" stroke-dasharray="46 74"/>').join('');

/* ---- scenes: each receives its own progress 0..1 ---- */
/* the visitor starts everything: pressing the call point, or just scrolling on, raises the alarm */
let on=false,touched=false,sig=0;
$('s0').querySelector('.rays').innerHTML=Array.from({length:5},(_,i)=>`<circle r="470" pathLength="360" stroke-dasharray="46 74" style="--n:${i}"/>`).join('');
function fire(v){on=v;$('s0').classList.toggle('on',v);$('fire').setAttribute('aria-pressed',v);$('firesay').textContent=v?'Дохио явлаа. Доош гүйлгэнэ үү.':'Гал гарлаа гэж бодъё. Дарна уу.'}
$('fire').onclick=()=>{touched=true;fire(!on);if(on)navigator.vibrate?.(60)};
let shake; // the siren only shakes while you scroll
const set=(id,o)=>{const s=$(id).style;for(const k in o)s.setProperty('--'+k,o[k].toFixed(4))};
const SCENES={
 s0(p){if(p>.3&&!touched&&!on)fire(true)},
 s1(p){set('s1',{p:clamp(p*1.6),a:seg(p,0,.6),b:seg(p,0,.16)});$('s1').classList.toggle('fire',p>.3);$('s1').querySelector('.copy').inert=p<.04;wire('s1',seg(p,0,.95))},
 s2(p){wire('s2',seg(p,.02,.95));const at=phone()?[.12,.18,.3,.42,.5]:[.36,.45,.54,.63,.72];document.querySelectorAll('.panels img').forEach((e,i)=>e.style.setProperty('--on',seg(p,at[i],at[i]+.1)))},
 s3(p){wire('s3',seg(p,0,.3));set('s3',{p:seg(p,0,.35)});$('s3').classList.add('go');clearTimeout(shake);shake=setTimeout(()=>$('s3').classList.remove('go'),220);[...waves.children].forEach((c,i)=>{const r=(i/7+p*1.6)%1;c.setAttribute('r',60+r*430);c.setAttribute('stroke-width',4+r*26);c.setAttribute('opacity',(1-r)*.9);c.setAttribute('transform',`rotate(${i*24+p*60})`)})},
 s4(p){wire('s4',seg(p,0,.18));set('s4',{a:seg(p,.24,.75),b:seg(p,.78,1)})},
 s5(p){wire('s5',seg(p,0,.3));set('s5',{a:seg(p,.42,.95)})}
};
const ids=Object.keys(SCENES),cur={};let last=0;
$('rail').innerHTML=ids.slice(1).map(()=>'<i></i>').join('');
function frame(t){
 let step=-1;ids.forEach((id,i)=>{const r=$(id).getBoundingClientRect();const goal=calm?(id=='s0'?0:id=='s5'?.3:.6):clamp(-r.top/(r.height-innerHeight));
  if(r.top<innerHeight*.5)step=i;
  if(r.bottom<-200||r.top>innerHeight+200){if(cur[id]===goal)return}
  let v=cur[id]??goal;v+=(goal-v)*.16;if(Math.abs(goal-v)<.0005)v=goal;if(v!==cur[id]){cur[id]=v;SCENES[id](v)}});
 [...$('rail').children].forEach((e,i)=>e.classList.toggle('on',i<step));
 $('rail').style.opacity=step<1||$('room').getBoundingClientRect().top<innerHeight*.6?0:1;
 const g=+on;if(sig!==g){sig=calm?g:clamp(sig+(g?1:-3)*Math.min(t-last,50)/900);wire('s0',sig)}last=t;$('s0').classList.toggle('away',$('s0').getBoundingClientRect().bottom<0);
 if(!calm)$('s1').style.setProperty('--t',(t/90%360).toFixed(1));
 requestAnimationFrame(frame)}
const lit=document.querySelector('.lit');
$('s1').addEventListener('pointermove',e=>{const r=lit.getBoundingClientRect();lit.style.setProperty('--mx',clamp((e.clientX-r.left)/r.width,.08,.95)*100+'%');lit.style.setProperty('--my',clamp((e.clientY-r.top)/r.height,.05,.9)*100+'%')});
$('exit').onclick=()=>{const s=$('s5');scrollTo({top:s.offsetTop+s.offsetHeight-innerHeight,behavior:calm?'auto':'smooth'})};
$('sound').onclick=()=>{try{const c=new(window.AudioContext||webkitAudioContext)(),o=c.createOscillator(),g=c.createGain(),n=c.currentTime;o.type='sawtooth';for(let i=0;i<4;i++){o.frequency.setValueAtTime(620,n+i*.4);o.frequency.linearRampToValueAtTime(1050,n+i*.4+.38)}g.gain.setValueAtTime(.05,n);g.gain.linearRampToValueAtTime(0,n+1.6);o.connect(g).connect(c.destination);o.start();o.stop(n+1.6);o.onended=()=>c.close()}catch{}};

/* ---- catalog and quote list ---- */
const STEPS=[['','Бүгд'],['detect','Мэдрэгч'],['control','Удирдлага'],['alarm','Дуут дохио'],['kill','Галын хор'],['exit','Домофон, цоож, гарц'],['power','Тэжээл, кабель']];
let st={step:'',q:'',n:20,list:{}};
try{st.list=JSON.parse(localStorage.getItem('topes-list'))||{}}catch{}
// products.webp is a 12 x 12 sheet of photos in PRODUCTS order
const spot=new Map(PRODUCTS.map((p,i)=>[p[0],`${i%12/11*100}% ${Math.floor(i/12)/11*100}%`]));
const thumb=i=>`<i class="th" style="background-position:${spot.get(i)}"></i>`;
const num=new Map(PRODUCTS.map((p,i)=>[p[0],i+1]));
const by=new Map(PRODUCTS.map(p=>[p[0],p]));
// Latin letters that look like Cyrillic ones match either way (C2000 = С2000)
const norm=s=>s.toLowerCase().replace(/[aceopxkmtbh]/g,c=>'асеорхкмтвн'['aceopxkmtbh'.indexOf(c)]).replace(/[\s\-–./]/g,'');
function draw(){
 $('chips').innerHTML=STEPS.map(([k,l])=>`<button data-step="${k}" aria-pressed="${k===st.step}">${l} ${k?PRODUCTS.filter(p=>p[3]===k).length:PRODUCTS.length}</button>`).join('');
 const q=norm(st.q),r=PRODUCTS.filter(p=>(!st.step||p[3]===st.step)&&norm(p[1]).includes(q));
 const live=!!(st.step||q),hit=new Set(live?r.map(p=>p[0]):[]);[...$('board').children].forEach((e,i)=>e.classList.toggle('lit1',hit.has(PRODUCTS[i][0])));
 $('found').textContent=r.length?`${r.length} бүтээгдэхүүн`:'Олдсонгүй. Өөр нэр бичнэ үү.';
 $('grid').innerHTML=r.slice(0,st.n).map(p=>`<article class="${live&&r.length<=cols()?'wired':''}">${thumb(p[0])}<h3><small>${num.get(p[0])}</small> ${esc(p[1])}</h3><b>${money(p[2])}</b><button data-add="${p[0]}" class="${st.list[p[0]]?'in':''}">${st.list[p[0]]?'Жагсаалтад '+st.list[p[0]]:'Жагсаалтад нэмэх'}</button></article>`).join('');
 $('more').hidden=r.length<=st.n;$('more').style.display=r.length<=st.n?'none':'';links(live?r:[]);bag()}
const cols=()=>Math.max(1,getComputedStyle($('grid')).gridTemplateColumns.split(' ').length);
/* when the matches fit one row, a wire runs from each lamp to its product */
let shown=[];
function links(r=shown){shown=r;const s=$('links'),b=$('board').getBoundingClientRect(),o=s.getBoundingClientRect(),n=r.length;s.innerHTML='';if(!n||n>cols())return;
 const cards=[...$('grid').children],lane=Math.min(9,38/n);
 s.innerHTML=r.map((p,i)=>{const l=$('board').children[num.get(p[0])-1].getBoundingClientRect(),c=cards[i].getBoundingClientRect(),x=l.left+l.width/2-o.left,to=c.left+c.width/2-o.left;return[x,to,l.bottom-o.top]}).map(([x,to,y],i)=>{const m=b.bottom-o.top+9+(to<x?i:n-1-i)*lane;return`<path pathLength="1" d="M${x} ${y}V${m}H${to}V${o.height}"/>`}).join('')}
function bag(){const e=Object.entries(st.list).filter(([i])=>by.has(+i));$('count').textContent=e.reduce((a,[,n])=>a+n,0);
 $('items').innerHTML=e.length?e.map(([i,n])=>{const p=by.get(+i);return`<div class="it">${thumb(+i)}<div>${esc(p[1])}<small>${money(p[2])}</small></div><div class="qty"><button data-q="${i},-1" aria-label="Хасах">−</button><span>${n}</span><button data-q="${i},1" aria-label="Нэмэх">+</button></div></div>`}).join(''):'<p class="empty">Жагсаалт хоосон байна. Каталогоос бүтээгдэхүүн нэмнэ үү.</p>';
 $('total').textContent='Нийт '+money(e.reduce((a,[i,n])=>a+n*by.get(+i)[2],0));$('copy').disabled=!e.length;
 try{localStorage.setItem('topes-list',JSON.stringify(st.list))}catch{}}
const add=(i,d)=>{st.list[i]=(st.list[i]||0)+d;if(st.list[i]<1)delete st.list[i];draw()};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if('step'in d){st.step=d.step;st.n=20;draw();$('chips').querySelector('[aria-pressed=true]').focus()}
 else if(d.go){st.step=d.go;st.q=$('q').value='';st.n=20;draw();$('catalog').scrollIntoView()}
 else if(d.add){add(d.add,1);$('grid').querySelector(`[data-add="${d.add}"]`)?.focus({preventScroll:true})}
 else if(d.q){const[i,n]=d.q.split(',');add(i,+n)}});
$('q').oninput=e=>{st.q=e.target.value;st.n=20;draw()};$('more').onclick=()=>{st.n+=40;draw()};
$('openlist').onclick=()=>{$('say').textContent='';$('list').showModal()};$('closelist').onclick=()=>$('list').close();$('list').onclick=e=>{if(e.target===$('list'))$('list').close()};
$('copy').onclick=async()=>{const t='Топ Электро Сигнал, үнийн санал\n'+Object.entries(st.list).map(([i,n])=>`${by.get(+i)[1]} x ${n}: ${money(by.get(+i)[2]*n)}`).join('\n')+'\n'+$('total').textContent;
 try{await navigator.clipboard.writeText(t);$('say').textContent='Хуулагдлаа. Мессежээр явуулна уу.'}catch{$('say').textContent='Хуулж чадсангүй. 7717 4532 дугаарт залгана уу.'}};
/* ---- the lamp board: pointing at a lamp reads it out, clicking finds it ---- */
$('board').innerHTML=PRODUCTS.map((p,i)=>`<i>${i+1}</i>`).join('');
const lampAt=e=>{const l=e.target.closest('#board i');return l&&PRODUCTS[+l.textContent-1]};
$('board').addEventListener('pointerover',e=>{const p=e.pointerType==='mouse'&&lampAt(e);if(!p)return;$('peek').textContent=`${num.get(p[0])} ${p[1]}`;$('lcd').classList.add('peeking')});
$('board').addEventListener('pointerleave',()=>$('lcd').classList.remove('peeking'));
$('board').addEventListener('click',e=>{const p=lampAt(e);if(!p||e.pointerType&&e.pointerType!=='mouse')return;st.step='';st.q=$('q').value=p[1];draw();$('lcd').classList.remove('peeking')});

/* ---- the room: every place gets its kit. EXAMPLE KITS, to be replaced by the real ones ----
   at: [x%, y%, width%] on the photo, one entry for each piece. dry: not on the signal wire */
const KITS={
 shop:{tab:'Дэлгүүр',ask:'Танай дэлгүүрт юу хэрэгтэй вэ?',kit:[{id:649,at:[[42,49,8]]},{id:628,at:[[42,14,8]],up:1},{id:628,at:[[57,10,10]],up:1},{id:645,at:[[56,42,7]]},{id:642,at:[[65.5,58,3.6]]},{id:592,at:[[74.4,33.5,10]]}]},
 office:{tab:'Оффис',ask:'Танай оффист юу хэрэгтэй вэ?',kit:[{id:650,at:[[42,46,8]]},{id:628,at:[[36,16,7]],up:1},{id:628,at:[[50,8,11]],up:1},{id:628,at:[[65,16,7]],up:1},{id:645,at:[[56,42,7]]},{id:642,at:[[65.5,58,3.6]]},{id:592,at:[[74.4,33.5,10]]}]},
 home:{tab:'Орон сууц',ask:'Танай гэрт юу хэрэгтэй вэ?',kit:[{id:629,at:[[44,13,7]],up:1,dry:1},{id:629,at:[[62,13,7]],up:1,dry:1},{id:634,at:[[43,44,4]],dry:1},{id:581,at:[[61,50,9]]},{id:580,at:[[83.5,54,2.3]]}]},
 store:{tab:'Агуулах',ask:'Танай агуулахад юу хэрэгтэй вэ?',kit:[{id:597,at:[[46,48,7.5]]},{id:628,at:[[35,17,6.5]],up:1},{id:628,at:[[52,17,6.5]],up:1},{id:628,at:[[69,17,6.5]],up:1},{id:694,at:[[43.5,14,9]]},{id:694,at:[[60.5,14,9]]},{id:645,at:[[57,43,7]]},{id:642,at:[[65.5,58,3.6]]},{id:593,at:[[74.4,33.5,11]]}]}
};
const PIC={650:649};let place='shop',ticks=[];
const kitOf=()=>{const m=new Map();KITS[place].kit.forEach(k=>m.set(k.id,(m.get(k.id)||0)+k.at.length));return[...m]};
function room(play){ticks.forEach(clearTimeout);ticks=[];const K=KITS[place],kit=kitOf(),all=kit.reduce((a,[i,n])=>a+n*by.get(i)[2],0),wet=K.kit.filter(k=>!k.dry),X=wet.map(k=>k.at[0][0]*16),ty=262;
 $('places').innerHTML=Object.entries(KITS).map(([k,v])=>`<button data-place="${k}" aria-pressed="${k===place}">${v.tab}</button>`).join('');
 $('ask').textContent=K.ask;
 $('photo').className='photo'+(play?' play':'');
 $('photo').innerHTML=`<img class="bg" src="r-${place}.webp" alt="${K.tab}"><svg viewBox="0 0 1600 900" aria-hidden="true"><path pathLength="1" d="M${Math.min(...X)} ${ty}H${Math.max(...X)}"/>${wet.map(k=>`<path pathLength="1" d="M${k.at[0][0]*16} ${ty}V${k.at[0][1]*9}"/>`).join('')}</svg>`+K.kit.map((k,i)=>k.at.map(([x,y,w])=>`<img class="dev${k.up?' up':''}" data-k="${k.id}" src="c/${PIC[k.id]||k.id}.webp" alt="" style="left:${x}%;top:${y}%;width:${w}%;--n:${i}">`).join('')).join('');
 $('kit').innerHTML=kit.map(([i,n])=>{const p=by.get(i);return`<li data-k="${i}">${thumb(i)}<span>${esc(p[1])}<small>${n} x ${money(p[2])}</small></span></li>`}).join('');
 $('kitn').textContent=`${kit.reduce((a,[,n])=>a+n,0)} төхөөрөмж`;$('kitlive').textContent=play===undefined?'':`Нийт ${money(all)}`;
 const s=$('kitsum');if(!play||calm){s.textContent=money(all);return}
 s.textContent=money(0);let run=0;K.kit.forEach((k,i)=>{run+=by.get(k.id)[2]*k.at.length;const v=run;ticks.push(setTimeout(()=>s.textContent=money(v),420+i*170))})}
$('places').onclick=e=>{const b=e.target.closest('button');if(!b)return;place=b.dataset.place;room(true);$('places').querySelector('[aria-pressed=true]').focus()};
$('addkit').onclick=()=>{kitOf().forEach(([i,n])=>st.list[i]=Math.max(st.list[i]||0,n));draw();$('say').textContent='';$('list').showModal()};
$('room').addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const k=e.target.closest('[data-k]')?.dataset.k;$('room').querySelectorAll('[data-k]').forEach(x=>x.classList.toggle('hot',x.dataset.k===k))});
room();if(!calm){$('photo').classList.add('wait');new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){o.disconnect();room(true)}},{threshold:.45}).observe($('photo').parentNode)}

const start=d=>{if(d?.st){st=d.st;$('q').value=st.q}draw();drawWires();requestAnimationFrame(frame)};
document.fonts?.ready.then(()=>links());
window.claude?.hot?.snapshot?.(()=>({st}));
if(window.claude?.hot?.ready)window.claude.hot.ready(start);else start(window.claude?.hot?.data);
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{drawWires();draw();for(const k in cur)delete cur[k]},120)});
}
