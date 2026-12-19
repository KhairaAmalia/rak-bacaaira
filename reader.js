'use strict';
/* Pembaca PDF: mode buku, mode gulir, dan anotasi (stabilo, pena, teks, penghapus). */
let R=null;
const RBG={putih:['#d8dde2','none','#ffffff'],krem:['#e3d9c4','sepia(.25) brightness(.98)','#f3ead6'],cokelat:['#cdb79a','sepia(.6) brightness(.92)','#cdb79a'],hijau:['#c9dccb','sepia(.25) hue-rotate(60deg) saturate(.75)','#cfe3d0'],gelap:['#0d0f12','invert(1) hue-rotate(180deg)','#1b1d21']};
const TOOLS=[['hand','Tangan'],['hl','Stabilo'],['pen','Pena'],['txt','Teks'],['era','Hapus'],['undo','Urungkan']];
const HLC=['#ffe066','#ffadc8','#8ce99a','#74c0fc','#d0a5ff','#ffc078'],PENC=['#d62828','#1b2a49','#2b8a3e','#f08c00','#7048e8','#101827'];
const FONTS=[['sans-serif','Sans'],['serif','Serif'],['monospace','Monospace'],['cursive','Tulisan tangan']];
const toolIc={hand:'<path d="M8 12V5a1.5 1.5 0 013 0v6m0-1V4a1.5 1.5 0 013 0v7m0-5a1.5 1.5 0 013 0v8c0 4-2.500 6-6 6s-5-2-6-4l-2-4a1.500 1.500 0 012.500-1.500L8 14"/>',hl:'<path d="M4 20h7M14 4l6 6-8 8-6-6zM8.500 15.500L12 12"/>',pen:'<path d="M4 20l1-4L17 4l3 3L8 19z"/>',txt:'<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',era:'<path d="M7 20h12M5 14l8-8 6 6-6 6H9z"/>',undo:'<path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3"/>'};

function applyRbg(){const m=RBG[db.set.rbg]||RBG.putih;$('#rc').style.background=m[0];document.querySelectorAll('#pgs canvas.pdf').forEach(c=>c.style.filter=m[1])}
function toolsBar(){const t=R?R.tool:'hand';$('#tools').innerHTML=TOOLS.map(([k,l])=>`<button data-act="tool" data-v="${k}" aria-pressed="${t===k}" class="${t===k?'on':''}"><svg viewBox="0 0 24 24" aria-hidden="true">${toolIc[k]}</svg>${l}</button>`).join('');
const o=$('#topts'),s=db.set;
if(t==='hl'||t==='pen'){const cs=t==='hl'?HLC:PENC,cur=s[t];o.hidden=false;o.innerHTML=cs.map(c=>`<button class="dot" style="--c:${c}" data-act="tcol" data-v="${c}" aria-pressed="${cur.c===c}" aria-label="Warna ${c}"></button>`).join('')+`<label class="sr" for="tw">Ukuran</label><input id="tw" type="range" min="${t==='hl'?6:1}" max="${t==='hl'?30:10}" value="${cur.w}" data-set="${t}.w">`}
else if(t==='txt'){o.hidden=false;o.innerHTML=PENC.map(c=>`<button class="dot" style="--c:${c}" data-act="tcol" data-v="${c}" aria-pressed="${s.txt.c===c}" aria-label="Warna ${c}"></button>`).join('')+`<label class="sr" for="tw">Ukuran teks</label><input id="tw" type="range" min="10" max="40" value="${s.txt.s}" data-set="txt.s">`}
else o.hidden=true;
$('#rc').classList.toggle('drawing',t!=='hand');}
function pageW(){const box=$('#rc'),cw=box.clientWidth-16,ch=box.clientHeight-16;let w=cw;if(R.mode==='buku'&&db.set.fit==='halaman')w=Math.min(cw,ch/(R.ratio||1.41));return Math.max(120,w*R.zoom)}
function mkWrap(n){const w=document.createElement('div');w.className='pgw';w.dataset.n=n;const W=pageW();w.style.width=W+'px';w.style.height=W*(R.ratios[n]||R.ratio)+'px';
w.innerHTML='<canvas class="pdf"></canvas><canvas class="an"></canvas>';$('#pgs').appendChild(w);R.wraps[n]=w;bindDraw(w);return w}
async function renderWrap(w){const n=+w.dataset.n,tk=(w._tk=(w._tk||0)+1);const pg=await R.doc.getPage(n);if(!R||tk!==w._tk)return;
const v1=pg.getViewport({scale:1}),ratio=v1.height/v1.width;R.ratios[n]=ratio;const W=pageW(),H=W*ratio;w.style.width=W+'px';w.style.height=H+'px';
const dpr=Math.min(devicePixelRatio||1,2.5),vp=pg.getViewport({scale:W/v1.width*dpr}),cv=w.querySelector('.pdf');if(w._task){try{w._task.cancel()}catch(e){}}
cv.width=vp.width;cv.height=vp.height;cv.style.width=W+'px';cv.style.height=H+'px';cv.style.filter=(RBG[db.set.rbg]||RBG.putih)[1];w._on=true;
w._task=pg.render({canvasContext:cv.getContext('2d'),viewport:vp});try{await w._task.promise}catch(e){return}drawAnn(w)}
function unrender(w){if(!w._on)return;w._tk=(w._tk||0)+1;if(w._task){try{w._task.cancel()}catch(e){}}const c=w.querySelector('.pdf'),a=w.querySelector('.an');c.width=c.height=a.width=a.height=1;w._on=false}
function drawAnn(w){const n=+w.dataset.n,cv=w.querySelector('.an'),W=w.clientWidth,H=w.clientHeight,dpr=Math.min(devicePixelRatio||1,2.5);cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';
const g=cv.getContext('2d');g.scale(dpr,dpr);for(const it of R.ann[n]||[]){if(it.t==='txt'){g.globalAlpha=1;g.fillStyle=it.c;g.font=`${it.s*W}px ${it.f}`;g.textBaseline='top';g.fillText(it.x,it.p[0][0]*W,it.p[0][1]*W);continue}
g.globalAlpha=it.t==='hl'?.38:1;g.strokeStyle=it.c;g.lineWidth=it.w*W;g.lineCap=g.lineJoin='round';g.beginPath();it.p.forEach((p,i)=>i?g.lineTo(p[0]*W,p[1]*W):g.moveTo(p[0]*W,p[1]*W));if(it.p.length===1)g.lineTo(it.p[0][0]*W+.1,it.p[0][1]*W);g.stroke()}}
let annT;function saveAnn(now){clearTimeout(annT);const go=()=>R&&putPdf('ann:'+R.b.id,R.ann).catch(()=>{});if(now)go();else annT=setTimeout(go,400)}
function bindDraw(w){const cv=w.querySelector('.an');let cur=null,down=false;const n=+w.dataset.n;
const pt=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.width]};
cv.addEventListener('pointerdown',e=>{if(!R||R.tool==='hand')return;e.preventDefault();const t=R.tool,s=db.set,p=pt(e),list=R.ann[n]||(R.ann[n]=[]);
if(t==='txt'){const x=prompt('Tulis catatan');if(x&&x.trim()){const it={t:'txt',c:s.txt.c,s:s.txt.s/400,f:s.txt.f,x:x.trim(),p:[p]};list.push(it);R.hist.push([n,it]);drawAnn(w);saveAnn();afterTool()}return}
down=true;cv.setPointerCapture(e.pointerId);
if(t==='era'){erase(w,p)}else{cur={t,c:s[t].c,w:s[t].w/400,p:[p]};list.push(cur);R.hist.push([n,cur]);drawAnn(w)}});
cv.addEventListener('pointermove',e=>{if(!down||!R)return;const p=pt(e);if(R.tool==='era')erase(w,p);else if(cur){cur.p.push(p);drawAnn(w)}});
const up=()=>{if(!down)return;down=false;if(cur){cur=null;afterTool()}saveAnn()};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up)}
function erase(w,p){const n=+w.dataset.n,l=R.ann[n]||[],r=.035,k=l.filter(it=>!it.p.some((q,i)=>Math.hypot(q[0]-p[0],q[1]-p[1])<r||(i&&Math.hypot((q[0]+it.p[i-1][0])/2-p[0],(q[1]+it.p[i-1][1])/2-p[1])<r)));if(k.length!==l.length){R.ann[n]=k;drawAnn(w)}}
function afterTool(){if(db.set.autoHand){R.tool='hand';toolsBar()}}
function undo(){while(R.hist.length){const[n,it]=R.hist.pop(),l=R.ann[n]||[],i=l.indexOf(it);if(i>=0){l.splice(i,1);const w=R.wraps[n];if(w)drawAnn(w);saveAnn();return}}toast('Tidak ada coretan yang bisa diurungkan.')}

async function openReader(id){const b=bk(id);if(!b)return;let blob;try{blob=await getPdf(id)}catch(e){}
if(!blob){toast('Berkas PDF tidak ada di HP ini. Hapus bukunya lalu impor ulang.');return}
try{await loadPdfjs();const doc=await pdfjsLib.getDocument({data:await blob.arrayBuffer()}).promise;let ann={};try{ann=(await getPdf('ann:'+id))||{}}catch(e){}
R={b,doc,pg:Math.min(b.pos||1,doc.numPages),zoom:db.set.pdfz||1,mode:db.set.rmode,tool:'hand',ann,hist:[],wraps:{},ratios:{},start:Date.now(),read:0,tk:0};
if(dlg('dDet').open)dlg('dDet').close();$('#rd').hidden=false;document.body.style.overflow='hidden';$('#rt').textContent=b.title;$('#rp').max=doc.numPages;$('#rn').textContent='dari '+doc.numPages;
if(db.set.wake&&navigator.wakeLock){try{R.wl=await navigator.wakeLock.request('screen')}catch(e){}}
toolsBar();applyRbg();await buildPages(true);$('#rc').focus()}catch(e){R=null;toast('PDF tidak bisa dibuka. Berkasnya mungkin rusak atau dikunci sandi.')}}
async function buildPages(first){const box=$('#pgs');if(R.obs)R.obs.disconnect();box.innerHTML='';R.wraps={};const p1=await R.doc.getPage(1),v=p1.getViewport({scale:1});R.ratio=R.ratio||v.height/v.width;
$('#rc').classList.toggle('scroll',R.mode==='gulir');
if(R.mode==='buku'){await show(R.pg,true)}else{for(let i=1;i<=R.doc.numPages;i++)mkWrap(i);
R.obs=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting)renderWrap(en.target);else unrender(en.target)}),{root:$('#rc'),rootMargin:'900px 0px'});Object.values(R.wraps).forEach(w=>R.obs.observe(w));
const w=R.wraps[R.pg];if(w)$('#rc').scrollTop=w.offsetTop-8;track(R.pg,true)}
updatePg()}
function updatePg(){$('#rp').value=R.pg;$('.tz.l').hidden=$('.tz.r').hidden=!(R.mode==='buku'&&R.tool==='hand'&&db.set.tap&&R.zoom<=1.05)}
function track(n,first){const b=R.b;R.pg=n;b.pos=n;if(n>b.page){const g=n-b.page<=3?n-b.page:0;if(g){addDay(g,0,b.id);R.read+=g}b.page=n;b.last=Date.now();afterProgress(b)}updatePg();save()}
async function show(n,first){if(!R||R.mode!=='buku'&&!first&&0)return;n=Math.max(1,Math.min(R.doc.numPages,n));
if(R.mode==='gulir'){const w=R.wraps[n];if(w)$('#rc').scrollTo({top:w.offsetTop-8});return}
const prev=R.pg;if(!first&&n!==prev&&db.set.snd.flip)Snd.flip(db.set.snd.type,db.set.snd.vol);track(n,first);
const box=$('#pgs');box.innerHTML='';R.wraps={};const w=mkWrap(n);$('#rc').scrollTop=0;await renderWrap(w)}
let scT;$('#rc').addEventListener('scroll',()=>{if(!R||R.mode!=='gulir')return;cancelAnimationFrame(scT);scT=requestAnimationFrame(()=>{const box=$('#rc'),mid=box.scrollTop+box.clientHeight/2;let best=R.pg,d=1e9;for(const[n,w]of Object.entries(R.wraps)){const c=Math.abs(w.offsetTop+w.offsetHeight/2-mid);if(c<d){d=c;best=+n}}if(best!==R.pg)track(best)})});
function closeReader(){if(!R)return;saveAnn(true);const s=Math.min((Date.now()-R.start)/1000,7200);addDay(0,s,R.b.id);if(R.read>0||s>=60)log(R.b,`Membaca ${R.read} halaman selama ${Math.max(1,Math.round(s/60))} menit`);
if(R.obs)R.obs.disconnect();try{R.doc.destroy()}catch(e){}try{R.wl&&R.wl.release()}catch(e){}R=null;$('#rd').hidden=true;document.body.style.overflow='';save();render()}
async function relayout(){if(!R)return;const keep=R.pg;R.ratio=0;await buildPages();R.pg=keep}
function rsetHtml(){const s=db.set,sel=(k,o)=>o.map(([v,l])=>`<option value="${v}" ${String(s[k])===String(v)?'selected':''}>${l}</option>`).join('');
return `<label for="r1">Mode baca</label><select id="r1" data-set="rmode" data-r="1">${sel('rmode',[['buku','Mode buku, satu halaman'],['gulir','Mode gulir']])}</select><label for="r2">Pas layar PDF</label><select id="r2" data-set="fit" data-r="1">${sel('fit',[['halaman','Satu halaman utuh'],['lebar','Lebar halaman']])}</select><div id="rb">Warna layar baca</div><div class="sw" role="group" aria-labelledby="rb">${Object.entries(RBG).map(([k,v])=>`<button style="--c:${v[2]}" data-act="rbg" data-v="${k}" aria-pressed="${s.rbg===k}" aria-label="Layar ${k}"></button>`).join('')}</div>`}
$('#rp').onchange=e=>{if(!R)return;const n=Math.max(1,Math.min(R.doc.numPages,+e.target.value||1));R.mode==='gulir'?show(n):show(n)};
document.addEventListener('keydown',e=>{if(!R||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;if(e.key==='ArrowRight'||e.key==='PageDown')R.mode==='buku'&&show(R.pg+1);if(e.key==='ArrowLeft'||e.key==='PageUp')R.mode==='buku'&&show(R.pg-1);if(e.key==='Escape')closeReader()});
let tx=0,ty=0;$('#rc').addEventListener('touchstart',e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
$('#rc').addEventListener('touchend',e=>{if(!R||R.mode!=='buku'||R.tool!=='hand'||!db.set.swipe||R.zoom>1.05)return;const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;if(Math.abs(dx)>70&&Math.abs(dy)<45)show(R.pg+(dx<0?1:-1))},{passive:true});
