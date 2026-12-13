'use strict';
const $ = s=>document.querySelector(s);
const $$ = s=>Array.from(document.querySelectorAll(s));
const esc = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icon = name=>`<svg viewBox="0 0 24 24" aria-hidden="true">${iconos[name]}</svg>`;
const img = (name,alt='',lazy=true)=>`<img src="assets/${name}.webp" alt="${esc(alt)}" ${lazy?'loading="lazy"':''}>`;
const fecha = s=>new Date(s+'T12:00:00').toLocaleDateString('es-ES',{day:'2-digit',month:'short',year:'numeric'}).replaceAll(' de ',' ');
const dialog=$('dialog'), inside=$('#inside');
$$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));

function menu(state){
 $('#links').classList.toggle('open',state);
 $('.burger').setAttribute('aria-expanded',state);
 $('.burger').innerHTML=icon(state?'X':'Menu');
}
$('.burger').onclick=()=>menu(!$('#links').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.composedPath().includes($('.burger'))&&$('#links').classList.contains('open'))menu(false)});
const nav=$$('nav a');
const sections=nav.map(a=>$(a.hash));
function scrollNav(){
 let index=sections.findLastIndex(s=>s.getBoundingClientRect().top<=115);
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-5)index=sections.length-1;
 nav.forEach((el,k)=>k===index?el.setAttribute('aria-current','location'):el.removeAttribute('aria-current'));
}
window.addEventListener('scroll',scrollNav,{passive:true});
const slides=[
 ['portada','En desarrollo','Below Zero Sky',$('.lead').textContent,$('.actions').innerHTML],
 ['cabana','El valle','Entre tormentas','La cabaña del pescador, el puente y el campamento guardan pistas de lo que ocurrió antes de que el cielo cambiara.',`<a class="btn primary" href="#galeria">Ver galería ${icon('ArrowDown')}</a>`],
 ['refugio','Construcción','Bajo tierra','Dos pisos, cuatro generadores y un huerto. Descubre cómo pusimos a prueba la autonomía del refugio.',`<a class="btn primary" href="#entrada/refugio">Leer el diario ${icon('ArrowRight')}</a>`]
];
let current=0;
function slide(delta){
 current=(current+delta+slides.length)%slides.length;
 let [file,label,title,desc,buttons]=slides[current];
 let photo=$('.landscape img:nth-child('+(current+1)+')');
 if(!photo){
   for(let i=$$('.landscape img').length;i<=current;i++)$('.landscape').insertAdjacentHTML('beforeend',img(slides[i][0],slides[i][2],false));
 }
 $$('.landscape img').forEach((el,i)=>{el.classList.toggle('show',i===current);el.setAttribute('aria-hidden',i!==current)});
 $('.hero').classList.toggle('alt',current!==0);
 $('#kicker').textContent=label;$('h1').textContent=title;$('.lead').textContent=desc;
 $('.actions').innerHTML=buttons;$('#num').textContent=String(current+1).padStart(2,'0');
 $('.progress div').style.width=100*(current+1)/slides.length+'%';
}
$$('[data-slide]').forEach(b=>b.onclick=()=>slide(Number(b.dataset.slide)));
function swipe(el,change){
 let start;
 el.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
 el.addEventListener('touchend',e=>{
  if(!start||e.target.closest('video,audio'))return;
  let x=start.clientX-e.changedTouches[0].clientX,y=start.clientY-e.changedTouches[0].clientY;
  if(Math.abs(x)>55&&Math.abs(y)<Math.abs(x)*.55)change(Math.sign(x));
  start=null;
 },{passive:true});
}
swipe($('.stage'),slide);

// El ambiente se sintetiza localmente, sólo al pedirlo. Se suspende durante el vídeo.
let ctx,master,sound=false;
function ambience(){
 ctx=new AudioContext();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
 const noise=ctx.createBuffer(1,ctx.sampleRate*9,ctx.sampleRate);
 const data=noise.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1;
 for(let i=0;i<2;i++){
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
  src.buffer=noise;src.loop=true;filter.type='lowpass';filter.frequency.value=i?550:230;
  const lfo=ctx.createOscillator(),amp=ctx.createGain();amp.gain.value=i?220:100;lfo.frequency.value=i ? .102 : .071;
  gain.gain.value=i ? .087 : .31;
  lfo.connect(amp).connect(filter.frequency);src.connect(filter).connect(gain).connect(master);src.start(0,i*3);lfo.start();
 }
 for(const f of [73.42,110,146.93,220.3]){
  const src=ctx.createOscillator(),gain=ctx.createGain();src.frequency.value=f;gain.gain.value=.009;
  src.connect(gain).connect(master);src.start();
 }
}
function syncSound(){
 if(!ctx)return;
 const audible=sound&&!document.hidden&&!dialog.open;
 if(audible)ctx.resume();
 master.gain.setTargetAtTime(audible ? .72 : 0,ctx.currentTime,.18);
}
let timer;
function notice(s){$('#notice').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',2300)}
$('.audio').onclick=async e=>{
 const b=e.currentTarget;
 try{
  if(!ctx)ambience();
  if(!sound)await ctx.resume();
  sound=!sound;syncSound();b.innerHTML=icon(sound?'Volume2':'VolumeX');
  b.setAttribute('aria-pressed',String(sound));b.title=(sound?'Silenciar':'Activar')+' sonido ambiente';
  notice('Sonido ambiente '+(sound?'activado':'silenciado'));
 }catch{notice('Tu navegador no admite el sonido ambiente.')}
};
document.addEventListener('visibilitychange',syncSound);

let full=false;
const small=matchMedia('(max-width:620px)');
function moreLabel(){
 $('#more').innerHTML=(full?'Ver menos':small.matches?'Ver todas':'Ver todas las entradas')+icon(full?'ArrowUp':'ArrowRight');
 $('#more').setAttribute('aria-expanded',full);
 $('#more').hidden=entradas.length<=3;
}
function posts(){
 $('#posts').innerHTML=entradas.slice(0,full?entradas.length:3).map(p=>`
  <a class="post" href="#entrada/${p.id}">
    <div class="cover">${img(p.foto)}<span class="tag">${esc(p.tipo)}</span></div>
    <div class="post-in"><time class="meta" datetime="${p.fecha}">${fecha(p.fecha)}</time><h3>${esc(p.titulo)}</h3>
    <p>${esc(p.resumen)}</p><span class="more">Leer entrada ${icon('ArrowUpRight')}</span></div>
  </a>`).join('');
 moreLabel();
}
$('#more').onclick=()=>{full=!full;posts()};
small.addEventListener('change',moreLabel);
posts();
const detail=([title,desc],ic='')=>`<details><summary>${ic?icon(ic):''}${esc(title)}${icon('ChevronDown')}</summary><p>${esc(desc)}</p></details>`;
$('#version').textContent='Versión '+version;
const fechaAvance=entradas.map(p=>p.fecha).sort().at(-1);
if(fechaAvance){
 const sello=$('#ruta time');
 sello.dateTime=fechaAvance.slice(0,7);
 sello.textContent=new Date(fechaAvance+'T12:00:00').toLocaleDateString('es-ES',{month:'short',year:'numeric'}).replace(' de ',' ');
}
const temas = [
 ['valle','El valle','Compass','cabana','Explora el pueblo y la ribera.','Calcula el tiempo que te queda para volver antes de la tormenta.'],
 ['base','El búnker','Pickaxe','huerto','Construye bajo tierra.','Mantén el aire limpio y el huerto en marcha con la energía que consigas.'],
 ['helios','HELIOS‑7','Zap','molinos','Tres torres, dos en marcha.','Devuelve la luz a la estación y sigue la pista de la red de emergencia.'],
 ['coop','Cooperativo','Radio','puesto','Sobrevivir en pareja.','Probamos cómo compartir el valle con otra persona en una red local.']
];
const objetivos=etapas.flatMap(([estado,ic,items],i)=>items.map(([titulo,info,tema])=>({estado,ic,titulo,info,tema,i})));
$('#legend').innerHTML=etapas.map(([nombre,ic],i)=>`<span class="phase-${i}">${icon(ic)}${esc(nombre)}</span>`).join('');
$('#plan').innerHTML=temas.map(([id,titulo,ic,foto,clave,desc])=>{
 const tareas=objetivos.filter(t=>t.tema===id);
 return `<section class="step">
  <h3>${icon(ic)}${esc(titulo)}</h3>${img(foto)}
  <p class="hook"><strong>${esc(clave)}</strong> ${esc(desc)}</p>
  <div>${tareas.map(t=>`<details class="phase-${t.i}">
   <summary>${icon(t.ic)}<span><span class="sr">${esc(t.estado)}. </span>${esc(t.titulo)}</span>${icon('ChevronDown')}</summary>
   <p><b>${esc(t.estado)}</b> ${esc(t.info)}</p>
  </details>`).join('')}</div>
 </section>`;
}).join('');

const chapters=$$('.chapters button');
function readChapter(index){
 chapters.forEach((button,i)=>{
  button.setAttribute('aria-pressed',i===index);
  document.getElementById(button.getAttribute('aria-controls')).hidden=i!==index;
 });
}
chapters.forEach((button,i)=>button.onclick=()=>readChapter(i));
$$('[data-next]').forEach(button=>button.onclick=()=>{
 const index=Number(button.dataset.next);
 readChapter(index);
 chapters[index].focus({preventScroll:true});
 $('.chapters').scrollIntoView({block:'nearest'});
});
$('#guide').innerHTML=guia.map(([ic,...d])=>detail(d,ic)).join('');

const tags=['Todo',...new Set(medios.map(m=>m[2]))];
let filter=0,openGallery=false,items=[],photoIndex=0;
$('#filters').innerHTML=tags.map((s,i)=>`<button data-filter="${i}">${s}</button>`).join('');
function gallery(){
 items=medios.filter(m=>!filter||m[2]===tags[filter]);
 $$('[data-filter]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===filter)));
 $('#gallery').innerHTML=items.slice(0,openGallery?items.length:6).map(([file,title,,vid],i)=>`<button data-photo="${i}" class="tile">${img(file)}${vid?'<i class="movie">'+icon('Play')+'</i>':''}<span>${esc(title)}${icon('Maximize2')}</span></button>`).join('');
 $('#expand').hidden=items.length<=6;
 $('#expand').setAttribute('aria-expanded',openGallery);
 $('#expand').innerHTML=(openGallery?'Mostrar menos':'Mostrar más ('+(items.length-6)+')')+icon(openGallery?'Minus':'Plus');
}
$('#filters').onclick=e=>{let b=e.target.closest('button');if(b){filter=Number(b.dataset.filter);openGallery=false;gallery()}};
$('#expand').onclick=()=>{openGallery=!openGallery;gallery();if(!openGallery)$('#galeria').scrollIntoView()};
gallery();

const video=(file,play)=>`<video controls playsinline poster="assets/${file==='accidente'?'vuelo':'poster-'+file}.webp" preload="metadata" ${play?'autoplay':''} ${['lobos','martillo'].includes(file)?'loop':''} aria-label="${esc(file)}" src="assets/${file}.mp4">Tu navegador no puede reproducir este vídeo.</video>`;
function modal(cls,html){
 inside.innerHTML=html;dialog.className=cls;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;syncSound();
 inside.querySelectorAll('audio,video').forEach(m=>m.onplay=()=>inside.querySelectorAll('audio,video').forEach(o=>{if(o!==m)o.pause()}));
}
function showPhoto(n){
 photoIndex=(n+items.length)%items.length;
 const [f,title,,v]=items[photoIndex];
 const focus=document.activeElement?.dataset.shift;
 modal('viewer',`<figure>${v?video(v,true):img(f,title,false)}<figcaption class="modalbar"><b>${photoIndex+1} / ${items.length}</b><h3 id="modalTitle">${esc(title)}</h3>
 <button class="icon square" aria-label="Anterior" data-shift="-1">${icon('ChevronLeft')}</button><button class="icon square" aria-label="Siguiente" data-shift="1">${icon('ChevronRight')}</button></figcaption></figure>`);
 if(focus)inside.querySelector('[data-shift="'+focus+'"]')?.focus({preventScroll:true});
}
swipe(inside,d=>{if(dialog.classList.contains('viewer')&&inside.querySelector('[data-shift]'))showPhoto(photoIndex+d)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')menu(false);
 if(!['ArrowRight','ArrowLeft'].includes(e.key)||e.target.closest('video,audio'))return;
 let d=e.key==='ArrowRight'?1:-1;
 if(dialog.open){if(inside.querySelector('[data-shift]'))showPhoto(photoIndex+d)}
 else if(e.target.closest('.stage'))slide(d);
});
function article(){
 const entry=entradas.find(p=>location.hash==='#entrada/'+p.id);
 if(!entry){if(dialog.open)dialog.close();return}
 const p=entry;
 modal('reading',`<article class="article">${p.video?video(p.video,false):img(p.foto,p.titulo,false)}
 <div class="inner"><div class="meta"><b>${esc(p.tipo)}</b> · ${fecha(p.fecha)}</div>
 <h3 id="modalTitle">${esc(p.titulo)}</h3>${p.texto.map(t=>'<p>'+esc(t)+'</p>').join('')}
 ${p.audio?`<div class="sound">${icon('Headphones')}${esc(p.sonido)}</div><audio controls preload="none" src="assets/${p.audio}.mp3"></audio>`:''}
 <div class="photos">${(p.fotos||[]).map(f=>img(f,medios.find(m=>m[0]===f)?.[1]||'',false)).join('')}</div>
 <div class="article-foot"><button data-close class="more">${icon('ArrowLeft')}Volver al diario</button>
 <button class="share" data-action="compartir" aria-label="Compartir entrada">${icon('Share2')}<span>Compartir</span></button></div></div></article>`);
}
let cameFrom='';
function closeModal(){
 if(dialog.classList.contains('share-dialog')&&location.hash.startsWith('#entrada/')){article();return}
 if(dialog.classList.contains('reading')){
  if(cameFrom){history.replaceState(null,'',cameFrom);cameFrom='';}
  else{history.replaceState(null,'','#diario');$('#diario').scrollIntoView()}
 }
 dialog.close();
}
dialog.addEventListener('cancel',e=>{e.preventDefault();closeModal()});
dialog.addEventListener('click',e=>{
 if(e.target!==dialog)return;
 const r=dialog.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();
});
dialog.onclose=()=>{if(!dialog.open){inside.replaceChildren();syncSound()}};
window.addEventListener('hashchange',article);
article();scrollNav();
function share(){
 const p=entradas.find(x=>location.hash==='#entrada/'+x.id);
 const pub=/^https?:$/.test(location.protocol)&&!/^localhost$|^127\.|^0\.|^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\.|^\[::1\]$|\.local$/i.test(location.hostname);
 const section=$('nav a[aria-current]')?.hash;
 const topic=section==='#ruta'?['roadmap','Descubre qué funciona ya en el valle, qué estamos probando y qué planeamos para el búnker, HELIOS‑7 y el cooperativo.']:
  section==='#historia'?['historia','El vuelo 72 se parte sobre el valle. Entre los restos del avión y la próxima tormenta, una señal de radio te pone sobre la pista de HELIOS‑7. Lee la historia y mira el prólogo.']:null;
 const url=p||!topic?location.href:location.href.split('#')[0]+section;
 const msg=p?'BELOW ZERO SKY — '+p.titulo+'\n\n'+p.resumen:topic?'BELOW ZERO SKY — '+(section==='#ruta'?'Roadmap':'La historia')+'\n\n'+topic[1]:'BELOW ZERO SKY\n\nEl vuelo 72 cayó en el valle. ¿Qué construirías antes de la primera tormenta? Descubre el mundo, el refugio y los avances de este juego de supervivencia en desarrollo.\n\n#BelowZeroSky #DesarrolloIndie';
 modal('share-dialog',`<section class="sharebox"><h3 id="modalTitle">Compartir ${p?'entrada':topic?.[0]||'proyecto'}</h3><p>${pub?'Copia el texto y el enlace para compartirlos.':'Copia el texto para tus redes. Esta vista local no tiene un enlace público.'}</p><textarea id="message" aria-label="Texto para compartir" rows="6">${esc(msg+(pub?'\n\n'+url:''))}</textarea><button class="btn primary" data-action="copiar">${icon('Copy')}Copiar texto</button></section>`);
}
document.addEventListener('click',async e=>{
 const t=e.target.closest('a,button');if(!t)return;
 if(t.matches('a[href^="#entrada/"]'))cameFrom=location.href;
 if(t.hasAttribute('data-close'))return closeModal();
 if(t.dataset.photo!=null)return showPhoto(Number(t.dataset.photo));
 if(t.dataset.shift)return showPhoto(photoIndex+Number(t.dataset.shift));
 if(t.dataset.action==='cine')modal('viewer',`${video('accidente',true)}<div class="modalbar"><h3 id="modalTitle">El accidente · Cinemática de introducción</h3><b>00:22</b></div>`);
 if(t.dataset.action==='compartir')share();
 if(t.dataset.action==='copiar'){
  const area=$('#message');area.focus();area.select();
  try{await navigator.clipboard.writeText(area.value)}
  catch{if(!document.execCommand('copy')){t.textContent='Selecciona y copia el texto';return}}
  t.innerHTML=icon('Check')+'Texto copiado';setTimeout(()=>t.innerHTML=icon('Copy')+'Copiar texto',1800);
 }
});

const coopToggle=$('#coop-toggle'), coopGuide=$('#coop-guide');
function mostrarGuiaCoop(abierta){
 coopToggle.setAttribute('aria-expanded',String(abierta));
 coopGuide.hidden=!abierta;
}
coopToggle.addEventListener('click',()=>mostrarGuiaCoop(coopGuide.hidden));
if(location.hash==='#coop') mostrarGuiaCoop(true);
window.addEventListener('hashchange',()=>{if(location.hash==='#coop') mostrarGuiaCoop(true)});
