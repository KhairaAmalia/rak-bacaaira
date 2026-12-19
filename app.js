'use strict';
const KEY='rakbacaku',ST={ingin:'Belum dibaca',baca:'Sedang dibaca',selesai:'Selesai'},
PAL=['#1b2a49','#7a2e2e','#2f5d50','#b84a34','#3b4a6b','#7d6318','#4a2f5a','#1f6f78'],
CATS=['Klasik','Misteri','Fiksi ilmiah','Filsafat','Sejarah','Sains','Teknologi','Anak','Indonesia','Seni'],
SITES=[['Project Gutenberg','https://www.gutenberg.org'],['Internet Archive','https://archive.org'],['Open Library','https://openlibrary.org'],['Standard Ebooks','https://standardebooks.org'],['Wikisource','https://wikisource.org'],['iPusnas','https://ipusnas.id'],['OAPEN','https://www.oapen.org'],['DOAJ','https://doaj.org']],
MAIN=['#1b2a49','#1f4d3f','#6b2737','#3f2b6b','#22272e','#5a3b26','#0f5c63'],ACC=['#e8b02f','#f2905f','#7fd1a0','#7cc4f5','#c7a6f2','#f59ab8'],MILE=[1,3,7,14,30,50,75,100];
const DEF=()=>({v:3,books:[],shelves:[],log:[],days:{},top:{},topCats:[],plan:{},sites:[],set:{name:'',main:'#1b2a49',accent:'#e8b02f',fs:100,snd:{flip:true,type:'Halaman novel',vol:.5,star:true},amb:{vol:.5},rbg:'putih',rmode:'buku',fit:'halaman',pdfz:1,tap:true,swipe:true,autoHand:false,wake:false,hl:{c:'#ffe066',w:14},pen:{c:'#d62828',w:3},txt:{c:'#101827',s:18,f:'sans-serif'},gPages:10,gBooks:2,topN:5}});
const merge=(a,b)=>{for(const k in b){if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object')merge(a[k],b[k]);else a[k]=b[k]}return a};
let db=DEF();
try{const r=JSON.parse(localStorage.getItem(KEY)||'null');if(r){if(r.name&&!r.set)r.set={name:r.name};db=merge(DEF(),r);if(typeof db.set.fs==='string')db.set.fs={s:90,m:100,l:115}[db.set.fs]||100}}catch(e){}
let tab='beranda',filter='semua',mode='rak',q='',cat='',sortBy='terbaru',onlyFav=false,rFilter='semua',editId=null,pickSlot=0,calM=new Date(),selDay=null,topCat='u';
const $=s=>document.querySelector(s),view=$('#view'),dlg=id=>$('#'+id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0'),key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),todayKey=()=>key(new Date());
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const bk=id=>db.books.find(b=>b.id===id),col=b=>PAL[[...b.id].reduce((a,c)=>a+c.charCodeAt(0),0)%PAL.length];
const pct=b=>b.total?Math.min(100,Math.round(b.page/b.total*100)):0;
const day=k=>db.days[k]||{pages:0,secs:0,b:{}};
const active=k=>{const d=day(k);return d.pages>0||d.secs>=60};
const getp=(o,p)=>p.split('.').reduce((a,k)=>a?.[k],o);
function setp(o,p,v){const ks=p.split('.'),l=ks.pop();ks.reduce((a,k)=>a[k],o)[l]=v}
const monthName=d=>d.toLocaleDateString('id-ID',{month:'long',year:'numeric'});
function save(){try{localStorage.setItem(KEY,JSON.stringify(db));return true}catch(e){toast('Data gagal disimpan. Penyimpanan HP penuh atau diblokir browser.');return false}}
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,4000)}
function addDay(p,s=0,id){const k=todayKey(),d=db.days[k]||(db.days[k]={pages:0,secs:0,b:{}});d.b=d.b||{};d.pages+=p;d.secs+=Math.round(s);if(id&&(p>0||s>=60))d.b[id]=(d.b[id]||0)+p}
function streak(){const d=new Date();if(!active(key(d)))d.setDate(d.getDate()-1);let n=0;while(active(key(d))){n++;d.setDate(d.getDate()-1)}return n}
function log(b,text){db.log.unshift({title:b.title,text,at:Date.now()});db.log.length=Math.min(db.log.length,300)}
function afterProgress(b){const was=b.status;if(b.total&&b.page>=b.total){b.status='selesai';b.doneAt=b.doneAt||Date.now();if(was!=='selesai')log(b,'Selesai dibaca')}else if(b.status==='ingin'&&b.page>0)b.status='baca'}

/* ---------- IndexedDB: berkas PDF dan coretan ---------- */
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('rak',1);r.onupgradeneeded=()=>r.result.createObjectStore('pdf');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const idbDo=async(m,fn)=>{const d=await idb();return new Promise((ok,no)=>{const t=d.transaction('pdf',m),q=fn(t.objectStore('pdf'));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})};
const putPdf=(id,b)=>idbDo('readwrite',s=>s.put(b,id)),getPdf=id=>idbDo('readonly',s=>s.get(id)),delPdf=id=>idbDo('readwrite',s=>s.delete(id)),clrPdf=()=>idbDo('readwrite',s=>s.clear());
let pdfReady;
const tryLoad=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no()};document.head.appendChild(s)});
function loadPdfjs(){return pdfReady||(pdfReady=(async()=>{if(!window.pdfjsLib){const cdn='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/';
try{await tryLoad('pdf.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc='pdf.worker.min.js'}catch(e){await tryLoad(cdn+'pdf.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc=cdn+'pdf.worker.min.js'}}})().catch(e=>{pdfReady=null;throw e}))}

/* ---------- komponen kecil ---------- */
const cover=(b,z)=>`<div class="cover ${z}" style="--c:${col(b)}">${b.cover?`<img src="${esc(b.cover)}" alt="Sampul ${esc(b.title)}">`:z==='x'?'':`<b>${esc(b.title)}</b><i>${esc(b.author)}</i>`}</div>`;
const rowb=(b,a='det')=>`<button class="rowb" data-act="${a}" data-id="${esc(b.id)}">${cover(b,'s')}<div class="grow"><div class="t">${esc(b.title)}</div><div class="mut">${esc(b.author)||'Penulis belum diisi'}${b.genre?', '+esc(b.genre):''}</div><span class="tag ${b.status}">${ST[b.status]}${+b.rating?', '+b.rating+' bintang':''}${b.fav?', favorit':''}</span>${b.total&&b.status!=='ingin'?`<div class="meter" role="img" aria-label="${pct(b)} persen"><i style="width:${pct(b)}%"></i></div>`:''}</div></button>`;
const list=(a,t)=>a.length?a.map(b=>rowb(b)).join(''):`<div class="empty">${t}</div>`;
const wave='<svg class="wave" viewBox="0 0 70 10" aria-hidden="true"><path d="M2 5c4-5 8-5 11 0s7 5 11 0 8-5 11 0 7 5 11 0 8-5 11 0 7 5 9 2" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
const title=t=>`<h1>${t}</h1>${wave}`;
const flame=on=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 01-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-4-1-6 1-9.5z" fill="${on?'#e8932f':'none'}" stroke="${on?'#b84a34':'#8e9aa6'}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
function plant(p){let l='';for(let i=0;i<Math.min(p,6);i++){const y=38-5*(i+1),x=i%2?1:-1;l+=`<ellipse cx="${24+x*5}" cy="${y}" rx="5" ry="2.6" transform="rotate(${x*-25} ${24+x*5} ${y})" fill="#2f8f5b"/>`}
return `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 38h20l-2 8H16z" fill="#8a6a47"/>${p?`<path d="M24 38V${38-Math.min(p,6)*5-2}" stroke="#2f8f5b" stroke-width="2.5" stroke-linecap="round"/>${l}`:''}${p>=7?`<circle cx="24" cy="6" r="4.5" fill="#b84a34"/>`:''}</svg>`}
const ic={beranda:'<path d="M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>',lemari:'<path d="M5 3h4v18H5zM10 6h4v15h-4zM15.5 4.5l3.8 1-3.6 14.8-3.8-1z"/>',cari:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',riwayat:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',pengaturan:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'};
const mpages=(mk,id)=>Object.entries(db.days).filter(([k])=>k.startsWith(mk)).reduce((a,[,d])=>a+(id?(d.b?.[id]||0):d.pages),0);

/* ---------- Beranda ---------- */
function scene(){const h=new Date().getHours(),t=h>=5&&h<10?'pagi':h>=10&&h<15?'siang':h>=15&&h<18?'sore':'malam',s=db.set;
const P={pagi:{sky:'#ffe3a8',st:'#101827',orb:'#f4a62a',h1:'#9bd39a',h2:'#6fb87b'},siang:{sky:'#a9dcf5',st:'#101827',orb:'#ffd54a',h1:'#8fcf8f',h2:'#5fae6a'},sore:{sky:'#f29b6b',st:'#101827',orb:'#fff1c2',h1:'#6a4c7d',h2:'#4a3560'},malam:{sky:'#1f2a5c',st:'#ffffff',orb:'#f1f0d8',h1:'#2b3a78',h2:'#1a2352'}}[t],d=new Date();
const stars=t==='malam'?[[30,28],[120,60],[210,24],[290,80],[60,110],[250,130],[170,40]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.6" fill="#fff"/>`).join(''):'';
return `<section class="scene" style="--sky:${P.sky};--st:${P.st}" aria-label="Sambutan"><svg viewBox="0 0 400 62" preserveAspectRatio="none" style="height:62px;top:auto" aria-hidden="true"><path d="M0 30c60-26 120-26 190-4s130 10 210-12v48H0z" fill="${P.h1}"/><path d="M0 46c80-20 150-16 230-2s120 6 170-8v26H0z" fill="${P.h2}"/></svg>
<svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMin slice" style="inset:0;height:100%" aria-hidden="true">${stars}<circle cx="344" cy="46" r="22" fill="${P.orb}"/></svg>
<div class="tx"><h2>Selamat ${t}${s.name?', '+esc(s.name):''}</h2><div class="clock" id="clk">${pad(d.getHours())}:${pad(d.getMinutes())}<small>:${pad(d.getSeconds())}</small></div><p>${d.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p></div></section>`}
function calendar(){const y=calM.getFullYear(),m=calM.getMonth(),first=(new Date(y,m,1).getDay()+6)%7,n=new Date(y,m+1,0).getDate(),sel=selDay||todayKey();let days=0,pages=0,c='';
for(let i=0;i<first;i++)c+='<span></span>';
for(let d=1;d<=n;d++){const k=y+'-'+pad(m+1)+'-'+pad(d),a=active(k),dd=day(k),bid=Object.keys(dd.b||{})[0],b=bid&&bk(bid);if(a){days++;pages+=dd.pages}
c+=`<button class="${a?'on':''} ${k===sel?'sel':''}" data-act="selday" data-v="${k}" aria-label="${d} ${monthName(calM)}${a?', '+dd.pages+' halaman':''}">${d}${a&&dd.pages>=db.set.gPages?' <span class="st" aria-hidden="true">&#9733;</span>':''}${b?`<span class="cv" style="--c:${col(b)}">${b.cover?`<img src="${esc(b.cover)}" alt="">`:''}</span>`:''}</button>`}
return `<div class="calh"><button data-act="calp" aria-label="Bulan sebelumnya">&#8249;</button><b>${monthName(calM)}</b><button data-act="caln" aria-label="Bulan berikutnya">&#8250;</button></div><p class="mut" style="text-align:center;margin-bottom:10px">${days} hari baca, ${pages} halaman${days?`, rata-rata ${Math.round(pages/days)} per hari`:''}</p><div class="cal">${['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(x=>`<span class="h">${x}</span>`).join('')}${c}</div>`}
function dayDetail(){const k=selDay||todayKey(),d=day(k),dt=new Date(k+'T12:00:00'),pv=new Date(dt);pv.setDate(pv.getDate()-1);const prev=day(key(pv)).pages,diff=d.pages-prev,ids=Object.keys(d.b||{}).filter(bk);
return `<div class="dd"><h3 style="font:700 17px var(--serif)">${dt.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}${k===todayKey()?'<span class="badge">Hari ini</span>':''}</h3>
<p class="big">${d.pages} <small>halaman, ${ids.length} buku, ${Math.round(d.secs/60)} menit</small></p>
<div class="chips" style="margin:6px 0 10px"><span class="chip">Target ${d.pages} dari ${db.set.gPages} hal.</span><span class="chip">${diff===0?'Sama dengan hari sebelumnya':diff>0?diff+' hal. lebih banyak dari hari sebelumnya':-diff+' hal. lebih sedikit dari hari sebelumnya'}</span></div>
${ids.length?ids.map(id=>{const b=bk(id);return `<button class="rowb" data-act="det" data-id="${esc(id)}">${cover(b,'x')}<div class="grow"><div class="t" style="font-size:15px">${esc(b.title)}</div><div class="meter"><i style="width:${pct(b)}%"></i></div></div><b>${d.b[id]} hal.</b></button>`}).join(''):'<p class="mut">Belum ada bacaan tercatat di tanggal ini.</p>'}</div>`}
function topSection(){const s=db.set,mk=todayKey().slice(0,7),N=s.topN,k=mk+'|'+topCat,tp=db.top[k]||[],cats=[{id:'u',name:'Utama'},...db.topCats],cn=(cats.find(c=>c.id===topCat)||cats[0]).name;
return `<section class="sec"><div class="sech"><h2 class="hd">Top ${N} buku ${monthName(new Date()).split(' ')[0]}${s.name?' by '+esc(s.name):''}</h2></div><div class="fb"><button class="pill" data-act="pickNext">Pilih</button><button class="pill acc" data-act="shareTop">Bagikan</button></div>
<div class="chips" role="group" aria-label="Jumlah dan kategori"><button class="chip ${N===3?'on':''}" aria-pressed="${N===3}" data-act="topn" data-v="3">Top 3</button><button class="chip ${N===5?'on':''}" aria-pressed="${N===5}" data-act="topn" data-v="5">Top 5</button>${cats.map(c=>`<button class="chip ${topCat===c.id?'on':''}" aria-pressed="${topCat===c.id}" data-act="tcat" data-v="${c.id}">${esc(c.name)}</button>`).join('')}<button class="chip add" data-act="newcat">+ Kategori</button></div>
${topCat!=='u'?`<button class="mut" data-act="delcat" style="text-decoration:underline">Hapus kategori ${esc(cn)}</button>`:''}
<ol class="top">${Array.from({length:N},(_,i)=>{const b=bk(tp[i]);return `<li><button data-act="pick" data-slot="${i}" aria-label="Urutan ${i+1}: ${b?esc(b.title):'kosong, pilih buku'}"><span class="rk">${i+1}</span>${b?cover(b,'x'):''}<span class="tt ${b?'':'none'}">${b?esc(b.title):'Pilih buku'}</span>${b?`<span class="pg">${mpages(mk,b.id)} hal.</span>`:''}</button></li>`}).join('')}</ol></section>`}
const pages={
beranda(){const s=db.set,t=day(todayKey()),st=streak(),p=st?((st-1)%7)+1:0,mk=todayKey().slice(0,7);
const rd=db.books.filter(b=>b.status==='baca').sort((a,b)=>(b.last||0)-(a.last||0)),nw=[...db.books].sort((a,b)=>(b.addedAt||0)-(a.addedAt||0)).slice(0,12);
const doneM=db.books.filter(b=>b.status==='selesai'&&b.doneAt&&key(new Date(b.doneAt)).slice(0,7)===mk).length,mDays=Object.entries(db.days).filter(([k])=>k.startsWith(mk)),readM=new Set(mDays.flatMap(([,d])=>Object.keys(d.b||{}))).size,
mp=mpages(mk),gp=Math.min(100,Math.round(t.pages/(s.gPages||1)*100)),gb=Math.min(100,Math.round(doneM/(s.gBooks||1)*100)),plan=(db.plan[mk]||[]).map(bk).filter(Boolean),nxt=MILE.find(m=>m>st);
const N=x=>db.books.filter(b=>b.status===x).length;
return `${title('Beranda')}${scene()}
<section class="sec"><div class="sech"><h2 class="hd">Lanjut membaca</h2></div>${rd.length?`<div class="car">${rd.map(b=>`<button data-act="det" data-id="${esc(b.id)}">${cover(b,'l')}<div class="t">${esc(b.title)}</div><div class="meter" role="img" aria-label="${pct(b)} persen"><i style="width:${pct(b)}%"></i></div></button>`).join('')}</div>`:`<div class="empty">Belum ada buku yang sedang dibaca.<br><button data-act="addmenu">Tambah buku</button></div>`}</section>
<section class="sec"><h2 class="hd">Kebiasaan membaca</h2><div class="two"><div class="box">${flame(st>0)}<div class="n">${st} hari</div><div class="mut">${st?'Api menyala. Baca setiap hari agar tidak padam.':'Api padam. Baca hari ini untuk menyalakannya.'}</div></div>
<div class="box">${plant(p)}<div class="n">${p} dari 7 hari</div><div class="mut">${p>=7?'Tanamanmu siap dipanen.':'Tanaman tumbuh satu tahap tiap hari baca berturut-turut.'}</div></div></div>
<div class="miles" aria-label="Tonggak api">${MILE.map(m=>`<span class="${st>=m?'got':''}">${m} hari</span>`).join('')}</div>${nxt?`<p class="mut" style="margin-top:6px">Tonggak berikutnya: ${nxt} hari.</p>`:''}</section>
<section class="sec"><div class="sech"><h2 class="hd">Bulan ${monthName(new Date()).split(' ')[0]}</h2><button class="pill" data-act="target">Atur target</button></div>
<div class="tiles"><div class="tile" style="background:var(--p1)"><b>${doneM}</b><span>Buku selesai</span></div><div class="tile" style="background:var(--p2)"><b>${readM}</b><span>Buku dibaca</span></div><div class="tile" style="background:var(--p3)"><b>${mp}</b><span>Halaman</span></div></div>
<div class="goal"><div class="r"><span>Target buku</span><span>${doneM} dari ${s.gBooks} buku</span></div><div class="meter"><i style="width:${gb}%"></i></div></div>
<div class="goal"><div class="r"><span>Target hari ini</span><span>${t.pages} dari ${s.gPages} halaman</span></div><div class="meter"><i style="width:${gp}%"></i></div></div>
${plan.length?`<p class="mut" style="margin:12px 0 6px">Rencana buku bulan ini</p>${plan.map(b=>rowb(b)).join('')}`:'<p class="mut" style="margin-top:12px">Belum ada rencana buku. Ketuk "Atur target" untuk memilih.</p>'}</section>
${topSection()}
<section class="sec"><h2 class="hd">Kalender membaca</h2>${calendar()}${dayDetail()}</section>
<section class="drop" id="drop"><h2>Tambah buku</h2><p>Pilih atau seret berkas PDF ke sini, boleh banyak sekaligus. Sampul diambil otomatis dari halaman pertama.</p><div class="fb"><label class="btn pri" style="color:var(--onm)">Pilih PDF<input id="pdfIn2" type="file" accept="application/pdf,.pdf" multiple class="sr"></label><button data-act="manual">Isi manual</button></div></section>
<div class="tiles" style="margin-bottom:14px"><div class="tile" style="background:var(--p1)"><b>${db.books.length}</b><span>Total buku</span></div><div class="tile" style="background:var(--p2)"><b>${N('baca')}</b><span>Sedang dibaca</span></div><div class="tile" style="background:var(--p3)"><b>${N('selesai')}</b><span>Selesai</span></div><div class="tile" style="background:var(--p4)"><b>${N('ingin')}</b><span>Belum dibaca</span></div></div>
${nw.length?`<section class="sec"><h2 class="hd">Baru ditambahkan</h2><div class="car">${nw.map(b=>`<button data-act="det" data-id="${esc(b.id)}">${cover(b,'l')}<div class="t">${esc(b.title)}</div></button>`).join('')}</div></section>`:''}`},
lemari(){let a=db.books.filter(b=>(filter==='semua'||b.status===filter)&&(!onlyFav||b.fav)&&(!q||(b.title+' '+b.author+' '+b.genre).toLowerCase().includes(q.toLowerCase())));
const cmp={judul:(x,y)=>x.title.localeCompare(y.title,'id'),penulis:(x,y)=>(x.author||'~').localeCompare(y.author||'~','id'),genre:(x,y)=>(x.genre||'~').localeCompare(y.genre||'~','id'),terbaru:(x,y)=>(y.addedAt||0)-(x.addedAt||0)};a.sort(cmp[sortBy]);
const N=s=>s==='semua'?db.books.length:db.books.filter(b=>b.status===s).length;
let body;if(!db.books.length)body=`<div class="empty">Lemari masih kosong. Tekan <b>+ Buku</b> untuk menambah PDF atau mengisi manual.</div>`;
else if(!a.length)body=`<div class="empty">Tidak ada buku yang cocok dengan penyaring ini.</div>`;
else if(mode==='daftar')body=a.map(b=>rowb(b)).join('');
else{const grp=[...db.shelves.map(s=>({s,b:a.filter(x=>x.shelf===s.id)})),{s:null,b:a.filter(x=>!x.shelf||!db.shelves.some(s=>s.id===x.shelf))}].filter(g=>g.b.length||(g.s&&!q&&filter==='semua'&&!onlyFav));
body=grp.map(g=>`${db.shelves.length?`<div class="sh"><h3>${g.s?esc(g.s.name):'Tanpa rak'}</h3>${g.s?`<button data-act="shelfedit" data-id="${g.s.id}">Ubah nama</button>`:''}</div>`:''}${g.b.length?shelves(g.b):'<p class="mut">Rak ini masih kosong. Pindahkan buku lewat menu Ubah.</p>'}`).join('')}
return `<div class="head"><div>${title('Lemari')}</div><div class="seg" role="group" aria-label="Tampilan" style="margin-bottom:18px"><button data-act="mode" data-v="rak" aria-pressed="${mode==='rak'}" class="${mode==='rak'?'on':''}">Rak</button><button data-act="mode" data-v="daftar" aria-pressed="${mode==='daftar'}" class="${mode==='daftar'?'on':''}">Daftar</button></div></div>
<label class="sr" for="lq">Cari di lemari</label><input id="lq" type="search" placeholder="Cari judul, penulis, atau genre" value="${esc(q)}" style="margin-top:0">
<div class="chips" role="group" aria-label="Status">${[['semua','Semua'],...Object.entries(ST)].map(([k,v])=>`<button class="chip ${filter===k?'on':''}" aria-pressed="${filter===k}" data-act="f" data-v="${k}">${v} ${N(k)}</button>`).join('')}</div>
<div class="tools"><button class="chip ${onlyFav?'on':''}" aria-pressed="${onlyFav}" data-act="fav">Favorit</button><label class="sr" for="so">Urutkan</label><select id="so">${[['terbaru','Terbaru'],['judul','Judul A-Z'],['penulis','Penulis'],['genre','Genre']].map(([k,v])=>`<option value="${k}" ${sortBy===k?'selected':''}>${v}</option>`).join('')}</select><button class="chip" data-act="rand">Acak</button><button class="chip" data-act="newshelf">+ Rak</button></div>${body}`},
cari(){const hit=db.books.filter(b=>(!q||(b.title+' '+b.author+' '+b.genre+' '+b.note).toLowerCase().includes(q.toLowerCase()))&&(!cat||(b.genre||'').toLowerCase()===cat.toLowerCase()));
const term=[q,cat].filter(Boolean).join(' '),sites=[...SITES,...db.sites];
return `${title('Cari')}<label class="sr" for="cq">Kata kunci</label><input id="cq" type="search" placeholder="Judul, penulis, atau topik" value="${esc(q)}">
<div class="chips" role="group" aria-label="Kategori">${CATS.map(c=>`<button class="chip ${cat===c?'on':''}" aria-pressed="${cat===c}" data-act="cat" data-v="${c}">${c}</button>`).join('')}</div>
<div>${q||cat?`${list(hit,'Tidak ada buku di lemarimu yang cocok.')}<p style="margin:12px 0"><a href="https://openlibrary.org/search?q=${encodeURIComponent(term)}" target="_blank" rel="noopener" style="color:var(--navy);font-weight:600">Cari "${esc(term)}" di Open Library</a></p>`:'<div class="empty">Ketik kata kunci atau pilih kategori untuk mencari di lemarimu.</div>'}</div>
<section class="sec" style="margin-top:20px"><h2 class="hd">Web pilihanku</h2><ul class="links">${sites.map((s,i)=>`<li><a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}<small>${esc(s[1].replace(/^https?:\/\//,''))}</small></a>${i>=SITES.length?`<button data-act="delsite" data-i="${i-SITES.length}" aria-label="Hapus ${esc(s[0])}" class="chip">Hapus</button>`:''}</li>`).join('')}</ul>
<form id="siteF" class="card"><label>Nama situs<input name="n" required></label><label>Alamat (diawali https://)<input name="u" type="url" required placeholder="https://contoh.com"></label><button class="solid" style="margin:0">Simpan situs</button></form></section>`},
riwayat(){const N=s=>s==='semua'?db.books.length:db.books.filter(b=>b.status===s).length;const a=db.books.filter(b=>rFilter==='semua'||b.status===rFilter).sort((x,y)=>(y.last||y.addedAt||0)-(x.last||x.addedAt||0));
return `${title('Riwayat')}<div class="chips" role="group" aria-label="Status">${[['semua','Semua'],...Object.entries(ST)].map(([k,v])=>`<button class="chip ${rFilter===k?'on':''}" aria-pressed="${rFilter===k}" data-act="rf" data-v="${k}">${v} ${N(k)}</button>`).join('')}</div>${list(a,'Belum ada buku di kategori ini.')}
<h2 style="margin:24px 0 12px">Aktivitas</h2>${db.log.length?db.log.slice(0,60).map(l=>`<div class="sec" style="padding:12px 16px;margin-bottom:8px"><b>${esc(l.title)}</b><div>${esc(l.text)}</div><div class="mut">${new Date(l.at).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'})}</div></div>`).join(''):'<div class="empty">Belum ada aktivitas. Buka buku atau catat halaman untuk mengisinya.</div>'}`},
pengaturan(){const s=db.set,sel=(p,o)=>o.map(([v,l])=>`<option value="${v}" ${String(getp(s,p))===String(v)?'selected':''}>${l}</option>`).join('');
const sw=(p,l,d='')=>`<div class="opt"><div><b>${l}</b>${d?`<span class="mut">${d}</span>`:''}</div><input type="checkbox" role="switch" aria-label="${l}" data-set="${p}" ${getp(s,p)?'checked':''}></div>`;
const rng=(p,l,min,max,step)=>`<div class="opt"><label for="g_${p}" style="color:var(--ink)"><b>${l}</b></label><div class="r"><input id="g_${p}" type="range" min="${min}" max="${max}" step="${step}" value="${getp(s,p)}" data-set="${p}"></div></div>`;
const colors=(p,arr)=>`<div class="dots" role="group" aria-label="Warna">${arr.map(c=>`<button class="dot2" style="--c:${c};width:44px;height:44px;border-radius:50%" data-act="setcol" data-p="${p}" data-v="${c}" aria-pressed="${getp(s,p)===c}" aria-label="Warna ${c}"></button>`).join('')}</div>`;
const amb=Snd.active();
return `${title('Pengaturan')}
<section class="sec"><h2 class="hd">Profil</h2><p class="mut" style="margin-bottom:8px">Namamu tampil di sambutan Beranda dan judul Top bulanan.</p><label class="sr" for="nm">Nama</label><input id="nm" value="${esc(s.name)}" placeholder="Nama kamu"><div class="fb"><button class="pri" data-act="savename">Simpan nama</button><button data-act="clearname">Hapus</button></div></section>
<section class="sec"><h2 class="hd">Tampilan</h2><div id="swm">Warna utama</div><div class="sw" role="group" aria-labelledby="swm">${MAIN.map((c,i)=>`<button style="--c:${c}" data-act="col" data-k="main" data-v="${c}" aria-pressed="${s.main===c}" aria-label="Warna utama ${i+1}"></button>`).join('')}<input type="color" data-set="main" value="${esc(s.main)}" aria-label="Pilih warna utama sendiri"></div>
<div id="swl">Warna aksen</div><div class="sw" role="group" aria-labelledby="swl">${ACC.map((c,i)=>`<button style="--c:${c}" data-act="col" data-k="accent" data-v="${c}" aria-pressed="${s.accent===c}" aria-label="Warna aksen ${i+1}"></button>`).join('')}<input type="color" data-set="accent" value="${esc(s.accent)}" aria-label="Pilih warna aksen sendiri"></div>
<div class="opt"><div><b>Ukuran teks aplikasi</b><span class="mut">${s.fs}%</span></div><div class="fb"><button data-act="fsm" aria-label="Kecilkan teks">A-</button><button data-act="fsp" aria-label="Besarkan teks">A+</button><button data-act="fsr">Reset</button></div></div></section>
<section class="sec"><h2 class="hd">Suara</h2>${sw('snd.flip','Suara balik halaman','Efek saat berpindah halaman')}<div class="opt"><label for="sty" style="color:var(--ink)"><b>Jenis suara</b></label><select id="sty" data-set="snd.type">${sel('snd.type',[['Halaman novel','Halaman novel'],['Kertas tipis','Kertas tipis'],['Buku tebal','Buku tebal']])}</select></div>${rng('snd.vol','Volume efek',0,1,.05)}<div class="opt"><div><b>Coba suara</b></div><button class="pill" data-act="testsnd">Putar</button></div>${sw('snd.star','Efek bintang rating','Bunyi saat memberi rating baru')}</section>
<section class="sec"><h2 class="hd">Suasana</h2><div class="amb">${Snd.names.map(n=>`<button data-act="amb" data-v="${n}" aria-pressed="${amb.includes(n)}">${n}</button>`).join('')}</div><p class="mut">Pilih satu atau lebih suara. Boleh dicampur, misalnya hujan dan kafe. Suara dibuat langsung di HP, jadi tidak butuh internet.</p>${rng('amb.vol','Volume suasana',0,1,.05)}<div class="fb" style="margin-top:8px"><button data-act="ambOff">Matikan semua suara</button></div></section>
<section class="sec"><h2 class="hd">Membaca</h2><div id="rbl">Warna layar baca</div><div class="sw" role="group" aria-labelledby="rbl">${Object.entries(RBG).map(([k,v])=>`<button style="--c:${v[2]}" data-act="rbg" data-v="${k}" aria-pressed="${s.rbg===k}" aria-label="Layar ${k}"></button>`).join('')}</div>
<div class="opt"><label for="rm" style="color:var(--ink)"><b>Mode baca</b></label><select id="rm" data-set="rmode">${sel('rmode',[['buku','Mode buku'],['gulir','Mode gulir']])}</select></div>
<div class="opt"><label for="rf" style="color:var(--ink)"><b>Pas layar PDF</b></label><select id="rf" data-set="fit">${sel('fit',[['halaman','Satu halaman'],['lebar','Lebar halaman']])}</select></div>${rng('pdfz','Ukuran tulisan PDF',.8,1.6,.1)}
${sw('tap','Ketuk tepi untuk balik halaman','Ketuk sisi kiri atau kanan halaman')}${sw('swipe','Geser untuk balik halaman','Geser ke kiri atau kanan')}${sw('autoHand','Alat otomatis selesai','Kembali ke mode baca setelah satu coretan')}${sw('wake','Layar tetap menyala','Cegah layar mati saat membaca')}</section>
<section class="sec"><h2 class="hd">Alat tulis bawaan</h2><div>Warna stabilo</div>${colors('hl.c',HLC)}${rng('hl.w','Ukuran stabilo',6,30,1)}${rng('pen.w','Ukuran spidol',1,10,1)}${rng('txt.s','Ukuran teks',10,40,1)}<div class="opt"><label for="fn" style="color:var(--ink)"><b>Font teks</b></label><select id="fn" data-set="txt.f">${sel('txt.f',FONTS)}</select></div></section>
<section class="sec"><h2 class="hd">Simpan buku</h2><p id="usage" class="mut">${db.books.length} buku. Menghitung ruang yang dipakai...</p><p class="mut" style="margin:8px 0">Cadangan berisi daftar buku, riwayat, target, dan pengaturan. Berkas PDF dan coretan tersimpan di browser HP ini dan tidak ikut. Simpan tiap PDF lewat tombol di detail buku.</p><div class="fb"><button class="pri" data-act="exp">Simpan data ke file</button><label class="btn">Pulihkan dari file<input id="imp" type="file" accept=".json" class="sr"></label></div></section>
<section class="sec"><h2 class="hd">Data dan penyimpanan</h2><div class="opt"><b>Hapus semua coretan</b><button class="pill" data-act="wipeann">Hapus</button></div><div class="opt"><b>Atur ulang pengaturan</b><button class="pill" data-act="resetset">Reset</button></div><div class="opt"><b>Hapus semua buku dan data</b><button class="pill" style="color:var(--brick)" data-act="wipe">Hapus</button></div></section>`}};
function shelves(a){let o='';for(let i=0;i<a.length;i+=7)o+=`<div class="shelf">${a.slice(i,i+7).map(b=>{const t=+b.total||250,k=Math.min(t,600)/600;return `<button class="spine ${b.status}" data-act="det" data-id="${esc(b.id)}" aria-label="${esc(b.title)}, ${ST[b.status]}" style="--c:${col(b)};--h:${Math.round(105+k*60)}px;--w:${Math.max(44,Math.round(34+k*16))}px"><span>${esc(b.title)}</span></button>`}).join('')}</div>`;return o}
function render(){const nv=$('#nav');nv.innerHTML=[['beranda','Beranda'],['lemari','Lemari'],['cari','Cari'],['riwayat','Riwayat'],['pengaturan','Atur']].map(([k,v])=>`<button data-act="tab" data-v="${k}" ${tab===k?'aria-current="page"':''} class="${tab===k?'on':''}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic[k==='atur'?'pengaturan':k]}</svg>${v}</button>`).join('');
view.innerHTML=pages[tab]();$('#add').hidden=!(tab==='beranda'||tab==='lemari');applyTheme();bindDrop();
if(tab==='pengaturan'&&navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(e=>{const u=$('#usage');if(u)u.textContent=`${db.books.length} buku, ruang terpakai sekitar ${(e.usage/1048576).toFixed(1)} MB dari ${Math.round(e.quota/1048576)} MB.`}).catch(()=>{})}
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const mixc=(h,t,w)=>'#'+[1,3,5].map(i=>Math.round(parseInt(h.slice(i,i+2),16)*(1-w)+parseInt(t.slice(i,i+2),16)*w).toString(16).padStart(2,'0')).join('');
const onc=h=>lum(h)>.35?'#101827':'#ffffff';
function applyTheme(){const s=db.set,r=document.documentElement.style,m=/^#[0-9a-f]{6}$/i.test(s.main)?s.main:'#1b2a49',c=/^#[0-9a-f]{6}$/i.test(s.accent)?s.accent:ACC[0];
r.setProperty('--navy',m);r.setProperty('--onm',onc(m));r.setProperty('--acc',c);r.setProperty('--onacc',onc(c));r.setProperty('--paper',mixc(m,'#ffffff',.92));r.setProperty('--line',mixc(m,'#ffffff',.8));r.fontSize=(16*(s.fs||100)/100)+'px';
const t=document.querySelector('meta[name=theme-color]');if(t)t.content=m}

/* ---------- form, detail, pilih ---------- */
function openForm(b){editId=b?b.id:null;const f=$('#form');f.reset();$('#ft').textContent=b?'Ubah buku':'Tambah buku';$('#del').hidden=!b;
$('#gl').innerHTML=CATS.map(c=>`<option value="${c}">`).join('');f.elements.shelf.innerHTML='<option value="">Tanpa rak</option>'+db.shelves.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('');
if(b)for(const k of ['title','author','genre','shelf','status','page','total','rating','note'])f.elements[k].value=b[k]??'';dlg('dForm').showModal()}
function openDet(id){const b=bk(id);if(!b)return;
$('#detBody').innerHTML=`<div class="det">${cover(b,'m')}<div style="min-width:0;overflow-wrap:anywhere"><h2 id="dt">${esc(b.title)}</h2><div class="mut">${esc(b.author)||'Penulis belum diisi'}</div><div class="mut">${esc(b.genre)}</div><span class="tag ${b.status}">${ST[b.status]}</span><p style="margin-top:8px">${b.total?`Halaman ${+b.page} dari ${+b.total} (${pct(b)}%)`:`Halaman ${+b.page}`}</p>${b.note?`<p class="mut" style="margin-top:6px">${esc(b.note)}</p>`:''}</div></div>
<div class="fb">${b.pdf?`<button class="pri" data-act="read" data-id="${esc(b.id)}">${b.page?'Lanjut baca':'Mulai baca'}</button>`:`<button class="pri" data-act="plus" data-id="${esc(b.id)}">+10 halaman</button><button data-act="setpage" data-id="${esc(b.id)}">Catat halaman</button>`}<button data-act="favt" data-id="${esc(b.id)}" aria-pressed="${!!b.fav}">${b.fav?'Hapus dari favorit':'Tandai favorit'}</button><button data-act="edit" data-id="${esc(b.id)}">Ubah</button>${b.pdf?`<button data-act="dlpdf" data-id="${esc(b.id)}">Simpan PDF ke HP</button>`:''}<button data-act="close">Tutup</button></div>`;
if(!dlg('dDet').open)dlg('dDet').showModal()}
const shrink=f=>new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(f);i.onload=()=>{const c=document.createElement('canvas'),s=Math.min(1,300/i.width);c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.78))};i.onerror=no;i.src=u});
$('#form').onsubmit=async e=>{e.preventDefault();const f=e.target.elements,old=bk(editId),b={...old,id:editId||uid(),title:f.title.value.trim(),author:f.author.value.trim(),genre:f.genre.value.trim(),shelf:f.shelf.value,status:f.status.value,page:+f.page.value||0,total:+f.total.value||0,rating:+f.rating.value,note:f.note.value,addedAt:old?.addedAt||Date.now()};if(!b.title)return;
if(f.file.files[0])try{b.cover=await shrink(f.file.files[0])}catch(x){toast('Foto sampul tidak bisa dibaca.')}
if(b.total)b.page=Math.min(b.page,b.total);if(b.status==='selesai'){if(b.total)b.page=b.total;b.doneAt=b.doneAt||Date.now()}else delete b.doneAt;
const before=JSON.stringify(db);if(old){if(old.status!==b.status)log(b,'Status berubah: '+ST[b.status]);db.books[db.books.indexOf(old)]=b}else{db.books.unshift(b);log(b,'Ditambahkan ke lemari')}
if(save()){if(b.rating>(old?.rating||0)&&db.set.snd.star)Snd.star(db.set.snd.vol);dlg('dForm').close()}else db=JSON.parse(before);render()};
function setProgress(b,n){n=Math.max(0,b.total?Math.min(n,b.total):n);const d=n-b.page;if(d>0)addDay(d,0,b.id);b.page=n;b.last=Date.now();if(d>0)log(b,`Membaca sampai halaman ${n}`);afterProgress(b);save();render()}

/* ---------- impor PDF ---------- */
async function importPdfs(files){const fl=[...files].filter(f=>/pdf$/i.test(f.type)||/\.pdf$/i.test(f.name));if(!fl.length){toast('Pilih berkas dengan format PDF.');return}
try{await loadPdfjs()}catch(e){toast('Pustaka PDF gagal dimuat. Pastikan file pdf.min.js dan pdf.worker.min.js ikut diunggah ke GitHub, atau sambungkan internet lalu coba lagi.');return}
let ok=0;const bad=[];for(const [i,f] of fl.entries()){toast(`Mengimpor ${i+1} dari ${fl.length}: ${f.name}`);
try{const doc=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise,p1=await doc.getPage(1),v=p1.getViewport({scale:1}),vp=p1.getViewport({scale:240/v.width}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);await p1.render({canvasContext:g,viewport:vp}).promise;
let ttl=f.name.replace(/\.pdf$/i,'').replace(/[_]+/g,' '),author='';try{const m=(await doc.getMetadata()).info||{};if(m.Title&&m.Title.trim().length>1)ttl=m.Title.trim();if(m.Author)author=String(m.Author).trim()}catch(e){}
const id=uid();await putPdf(id,f);const b={id,title:ttl,author,genre:'',shelf:'',status:'ingin',page:0,pos:1,total:doc.numPages,rating:0,note:'',cover:c.toDataURL('image/jpeg',.72),pdf:true,addedAt:Date.now()};db.books.unshift(b);log(b,'PDF ditambahkan ke lemari');doc.destroy();ok++}catch(e){bad.push(f.name)}}
save();render();toast(`${ok} buku ditambahkan.${bad.length?' Gagal dibuka: '+bad.join(', ')+'. Berkas mungkin rusak atau dikunci sandi.':''}`)}
$('#pdfIn').onchange=e=>{dlg('dAdd').close();importPdfs(e.target.files);e.target.value=''};
function bindDrop(){const d=$('#drop');if(!d)return;['dragenter','dragover'].forEach(t=>d.addEventListener(t,e=>{e.preventDefault();d.classList.add('over')}));['dragleave','drop'].forEach(t=>d.addEventListener(t,e=>{e.preventDefault();d.classList.remove('over')}));d.addEventListener('drop',e=>importPdfs(e.dataTransfer.files))}

/* ---------- bagikan Top ---------- */
async function shareTop(){const mk=todayKey().slice(0,7),N=db.set.topN,ids=(db.top[mk+'|'+topCat]||[]).slice(0,N).map(bk).filter(Boolean);if(!ids.length){toast('Pilih minimal satu buku untuk dibagikan.');return}
const cn=topCat==='u'?'':(db.topCats.find(c=>c.id===topCat)||{}).name,ttl=`Top ${N} buku ${monthName(new Date()).split(' ')[0]}${cn?' ('+cn+')':''}${db.set.name?' by '+db.set.name:''}`;
const W=1080,H=260+ids.length*210,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),m=db.set.main;
g.fillStyle=m;g.fillRect(0,0,W,H);g.fillStyle=onc(m);g.font='700 60px Georgia,serif';g.fillText(ttl,60,120,W-120);g.fillStyle=db.set.accent;g.fillRect(60,150,140,8);
const load=s=>new Promise(r=>{if(!s)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=s});
for(const [i,b] of ids.entries()){const y=220+i*210;g.fillStyle='rgba(255,255,255,.12)';g.beginPath();g.roundRect(60,y,W-120,180,28);g.fill();
g.fillStyle=db.set.accent;g.beginPath();g.arc(130,y+90,38,0,7);g.fill();g.fillStyle=onc(db.set.accent);g.font='700 44px sans-serif';g.textAlign='center';g.fillText(String(i+1),130,y+106);g.textAlign='left';
const im=await load(b.cover);g.fillStyle=col(b);g.fillRect(200,y+15,100,150);if(im)g.drawImage(im,200,y+15,100,150);
g.fillStyle=onc(m);g.font='700 44px Georgia,serif';g.fillText(b.title,330,y+90,560);g.font='36px sans-serif';g.fillText(mpages(mk,b.id)+' hal. bulan ini',330,y+140)}
const blob=await new Promise(r=>c.toBlob(r,'image/png')),file=new File([blob],'top-buku.png',{type:'image/png'});
try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:ttl});return}}catch(e){if(e.name==='AbortError')return}
const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='top-buku.png';a.click();toast('Gambar Top disimpan ke HP.')}

/* ---------- aksi ---------- */
const act={
tab(v){tab=v;q='';cat='';render();scrollTo(0,0)},
close(el){el.closest('dialog').close()},
addmenu(){dlg('dAdd').showModal()},
manual(){dlg('dAdd').close();openForm()},
det(_,id){openDet(id)},edit(_,id){dlg('dDet').close();openForm(bk(id))},
del(){if(confirm('Hapus buku ini dari lemari?')){delPdf(editId).catch(()=>{});delPdf('ann:'+editId).catch(()=>{});db.books=db.books.filter(b=>b.id!==editId);Object.keys(db.top).forEach(k=>db.top[k]=db.top[k].map(x=>x===editId?null:x));Object.keys(db.plan).forEach(k=>db.plan[k]=db.plan[k].filter(x=>x!==editId));save();dlg('dForm').close();render()}},
read(_,id){openReader(id)},rclose(){closeReader()},
prev(){R&&R.mode==='buku'&&show(R.pg-1)},next(){R&&R.mode==='buku'&&show(R.pg+1)},
zin(){if(R){R.zoom=Math.min(2.2,+(R.zoom+.1).toFixed(2));db.set.pdfz=R.zoom;save();relayout()}},zout(){if(R){R.zoom=Math.max(.6,+(R.zoom-.1).toFixed(2));db.set.pdfz=R.zoom;save();relayout()}},
rset(){$('#rsetBody').innerHTML=rsetHtml();dlg('dRset').showModal()},
tool(v){if(!R)return;if(v==='undo'){undo();return}R.tool=v;toolsBar();updatePg()},
tcol(v){const t=R.tool;(t==='txt'?db.set.txt:db.set[t]).c=v;save();toolsBar()},
rbg(v){db.set.rbg=v;save();if(R)applyRbg();if(dlg('dRset').open)$('#rsetBody').innerHTML=rsetHtml();else render()},
plus(_,id){const b=bk(id);setProgress(b,b.page+10);if(dlg('dDet').open)openDet(id)},
setpage(_,id){const b=bk(id),v=prompt('Sampai halaman berapa kamu membaca?',b.page);if(v!==null&&v.trim()!==''&&!isNaN(+v)){setProgress(b,+v);if(dlg('dDet').open)openDet(id)}},
favt(_,id){const b=bk(id);b.fav=!b.fav;save();render();openDet(id)},
async dlpdf(_,id){const b=bk(id);try{const blob=await getPdf(id);if(!blob)throw 0;const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=b.title.replace(/[^\p{L}\p{N} ._-]/gu,'')+'.pdf';a.click()}catch(e){toast('Berkas PDF tidak ditemukan di HP ini.')}},
mode(v){mode=v;render()},f(v){filter=v;render()},rf(v){rFilter=v;render()},fav(){onlyFav=!onlyFav;render()},cat(v){cat=cat===v?'':v;render()},
rand(){let a=db.books.filter(b=>b.status==='ingin');if(!a.length)a=db.books;if(!a.length){toast('Lemari masih kosong.');return}openDet(a[Math.floor(Math.random()*a.length)].id)},
newshelf(){const n=(prompt('Nama rak baru')||'').trim();if(n){db.shelves.push({id:uid(),name:n});save();render()}},
shelfedit(_,id){const s=db.shelves.find(x=>x.id===id),n=prompt('Nama rak. Kosongkan untuk menghapus rak (bukunya tetap ada).',s.name);if(n===null)return;if(n.trim())s.name=n.trim();else db.shelves=db.shelves.filter(x=>x.id!==id);save();render()},
calp(){calM=new Date(calM.getFullYear(),calM.getMonth()-1,1);render()},caln(){calM=new Date(calM.getFullYear(),calM.getMonth()+1,1);render()},selday(v){selDay=v;render()},
target(){const f=$('#tform').elements,mk=todayKey().slice(0,7);f.gPages.value=db.set.gPages;f.gBooks.value=db.set.gBooks;const pl=db.plan[mk]||[];
$('#planList').innerHTML=db.books.length?`<p class="mut" style="margin-bottom:8px">Pilih buku yang ingin kamu selesaikan bulan ini</p>`+db.books.filter(b=>b.status!=='selesai').map(b=>`<div class="pk"><label><input type="checkbox" name="plan" value="${esc(b.id)}" ${pl.includes(b.id)?'checked':''}>${esc(b.title)}</label></div>`).join(''):'<p class="mut">Tambahkan buku dulu untuk menyusun rencana.</p>';dlg('dTarget').showModal()},
topn(v){db.set.topN=+v;save();render()},tcat(v){topCat=v;render()},
newcat(){const n=(prompt('Nama kategori Top, misalnya Fiksi')||'').trim();if(n){const c={id:uid(),name:n};db.topCats.push(c);topCat=c.id;save();render()}},
delcat(){if(confirm('Hapus kategori ini beserta daftar Top-nya?')){db.topCats=db.topCats.filter(c=>c.id!==topCat);Object.keys(db.top).filter(k=>k.endsWith('|'+topCat)).forEach(k=>delete db.top[k]);topCat='u';save();render()}},
pickNext(){const mk=todayKey().slice(0,7),tp=db.top[mk+'|'+topCat]||[];let i=0;while(i<db.set.topN&&tp[i])i++;act.pick(null,null,{dataset:{slot:Math.min(i,db.set.topN-1)}})},
pick(_,__,el){pickSlot=+el.dataset.slot;$('#pt').textContent='Pilih buku untuk urutan '+(pickSlot+1);$('#pickBody').innerHTML=db.books.length?db.books.map(b=>rowb(b,'settop')).join(''):'<div class="empty">Belum ada buku. Tambahkan buku dulu.</div>';dlg('dPick').showModal()},
settop(_,id){const k=todayKey().slice(0,7)+'|'+topCat,a=db.top[k]||(db.top[k]=[]);for(let i=0;i<a.length;i++)if(a[i]===id)a[i]=null;a[pickSlot]=id;save();dlg('dPick').close();render()},
clearTop(){const a=db.top[todayKey().slice(0,7)+'|'+topCat];if(a)a[pickSlot]=null;save();dlg('dPick').close();render()},
shareTop(){shareTop()},
delsite(_,__,el){db.sites.splice(+el.dataset.i,1);save();render()},
col(v,_,el){db.set[el.dataset.k]=v;save();render()},
setcol(_,__,el){setp(db.set,el.dataset.p,el.dataset.v);save();render()},
fsm(){db.set.fs=Math.max(80,db.set.fs-10);save();render()},fsp(){db.set.fs=Math.min(140,db.set.fs+10);save();render()},fsr(){db.set.fs=100;save();render()},
savename(){db.set.name=$('#nm').value.trim();save();toast('Nama disimpan.');render()},clearname(){db.set.name='';save();render()},
testsnd(){Snd.flip(db.set.snd.type,db.set.snd.vol)},
amb(v){const on=!Snd.active().includes(v);Snd.amb(v,on,db.set.amb.vol);render()},ambOff(){Snd.stopAll();render()},
resetset(){if(confirm('Kembalikan semua pengaturan ke bawaan?')){db.set=DEF().set;save();render()}},
wipeann(){if(confirm('Hapus semua coretan di semua buku?')){db.books.forEach(b=>delPdf('ann:'+b.id).catch(()=>{}));toast('Semua coretan dihapus.')}},
wipe(){if(confirm('Hapus semua buku, PDF, coretan, riwayat, dan pengaturan? Tindakan ini tidak bisa dibatalkan.')){clrPdf().catch(()=>{});Snd.stopAll();db=DEF();save();tab='beranda';render()}},
exp(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='cadangan-rak-bacaku.json';a.click()}};
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el)return;const f=act[el.dataset.act];if(f)f(el.dataset.v??el,el.dataset.id,el)});
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close()}));
$('#tform').onsubmit=e=>{e.preventDefault();const f=e.target.elements,mk=todayKey().slice(0,7);db.set.gPages=Math.max(1,+f.gPages.value||1);db.set.gBooks=Math.max(1,+f.gBooks.value||1);db.plan[mk]=[...e.target.querySelectorAll('input[name=plan]:checked')].map(i=>i.value);save();dlg('dTarget').close();render()};
document.addEventListener('input',e=>{const t=e.target;
if(t.id==='lq'){q=t.value;const p=t.selectionStart;render();const n=$('#lq');n.focus();n.setSelectionRange(p,p);return}
if(t.id==='cq'){q=t.value;const p=t.selectionStart;render();const n=$('#cq');n.focus();n.setSelectionRange(p,p);return}
const k=t.dataset.set;if(!k)return;let v=t.type==='checkbox'?t.checked:t.type==='range'||t.type==='number'?+t.value:t.value;setp(db.set,k,v);save();
if(k==='main'||k==='accent')applyTheme();if(k==='amb.vol')Snd.vol(v)});
document.addEventListener('change',e=>{const t=e.target,k=t.dataset.set;
if(t.id==='so'){sortBy=t.value;render()}
if(t.id==='pdfIn2'){importPdfs(t.files);t.value=''}
if(t.id==='imp'&&t.files[0])t.files[0].text().then(x=>{try{const d=JSON.parse(x);if(!Array.isArray(d.books))throw 0;if(confirm('Ganti semua data dengan isi cadangan ini? PDF yang sudah ada di HP tetap tersimpan.')){db=merge(DEF(),d);save();render()}}catch(err){toast('Berkas cadangan tidak valid.')}});
if(k==='main'||k==='accent'||k==='fs'||k==='topN'||k==='rmode'||k==='fit'||k==='rbg')render();
if(k==='rmode'||k==='fit'){if(R){R.mode=db.set.rmode;relayout()}}});
document.addEventListener('submit',e=>{if(e.target.id==='siteF'){e.preventDefault();const f=e.target.elements,u=f.u.value.trim();if(!/^https:\/\//i.test(u)){toast('Alamat harus diawali https://');return}db.sites.push([f.n.value.trim(),u]);save();render()}});
function init(){render();setInterval(()=>{const c=$('#clk');if(c){const d=new Date();c.innerHTML=`${pad(d.getHours())}:${pad(d.getMinutes())}<small>:${pad(d.getSeconds())}</small>`}},1000);
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js')}
