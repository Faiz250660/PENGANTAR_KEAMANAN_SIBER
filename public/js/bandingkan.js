function mount_bandingkan(ROOT){
"use strict";
const $=s=>ROOT.querySelector(s);
const fmt=(v,d=2)=>v.toLocaleString("id-ID",{minimumFractionDigits:d,maximumFractionDigits:d});
const mk=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c};
const tick=()=>new Promise(r=>setTimeout(r,0));
function put(frame,canvas){frame.className="frame";frame.replaceChildren(canvas)}
function reset(frame,t){frame.className="frame empty";frame.innerHTML='<span class="ph">'+t+"</span>"}
async function decode(f){try{return await createImageBitmap(f,{colorSpaceConversion:"none"})}catch{return await createImageBitmap(f)}}
async function loadCanvas(f,max){const b=await decode(f),s=Math.min(1,max/Math.max(b.width,b.height)),c=mk(Math.round(b.width*s),Math.round(b.height*s));
  const x=c.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(b,0,0,c.width,c.height);return{c,scaled:s<1,ow:b.width,oh:b.height}}
function sampleScene(seed){const S=720,H=520,c=mk(S,H),x=c.getContext("2d"),r=(a,b)=>a+((Math.sin(seed*91.7+a*13+b*7)+1)/2)*(b-a);
  const g=x.createLinearGradient(0,0,S,H);g.addColorStop(0,"#d9c9a8");g.addColorStop(1,"#8f7a5a");x.fillStyle=g;x.fillRect(0,0,S,H);
  x.fillStyle="#b9a782";x.fillRect(0,H*.62,S,H*.38);
  x.fillStyle="#f4efe6";x.beginPath();x.ellipse(250,300,92,128,-.35,0,7);x.fill();x.fillRect(215,130,60,70);
  x.strokeStyle="#c79a3a";x.lineWidth=8;x.beginPath();x.ellipse(250,300,92,128,-.35,0,7);x.stroke();
  x.fillStyle="#2c4a35";x.beginPath();x.ellipse(520,200,48,120,.1,0,7);x.fill();
  x.fillStyle="#7a2530";x.beginPath();x.arc(430,430,46,0,7);x.fill();x.fillStyle="#e7c46a";x.fillRect(560,380,110,60);
  for(let i=0;i<3500;i++){x.fillStyle=`rgba(${i%2?255:0},${i%2?255:0},${i%2?255:0},.035)`;x.fillRect(Math.random()*S,Math.random()*H,2,2)}return c}
function jitter(c){const o=mk(c.width,c.height),x=o.getContext("2d");x.drawImage(c,0,0);return o}

/* ---------- Tab ---------- */
function setTab(n){const one=n===1;$("#p1").style.display=one?"flex":"none";$("#p2").style.display=one?"none":"flex";
  for(const [id,on] of [["#tab1",one],["#tab2",!one]]){$(id).classList.toggle("on",on);$(id).setAttribute("aria-selected",on)}}
$("#tab1").onclick=()=>setTab(1);$("#tab2").onclick=()=>setTab(2);

/* ================= MODE 1 ================= */
let A=null,B=null,swipeBuilt=false;
function setName(lbl,nm,t){$(nm).textContent=t;$(lbl).classList.toggle("has",!!t&&t!=="Belum dipilih")}
function upd1(){$("#cmp").disabled=!(A&&B);
  $("#st1").textContent=A&&B?"Dua foto siap. Tekan Bandingkan.":A?"Foto asli siap. Pilih foto yang dicurigai.":B?"Pilih foto asli.":"Pilih dua foto, lalu tekan Bandingkan."}
async function pick1(which,f){if(!f)return;try{const r=await loadCanvas(f,1200);
  if(which==="A"){A=r;setName("#lbA","#nmA",f.name);put($("#r1"),jitter(r.c))}else{B=r;setName("#lbB","#nmB",f.name)}upd1()}
  catch{$("#st1").textContent="File tidak dapat dibaca sebagai gambar. Coba JPG atau PNG."}}
$("#fA").onchange=e=>{pick1("A",e.target.files[0]);e.target.value=""};
$("#fB").onchange=e=>{pick1("B",e.target.files[0]);e.target.value=""};
$("#thr").oninput=e=>$("#thrv").textContent=e.target.value;
$("#sample1").onclick=()=>{const a=sampleScene(1),b=jitter(a),x=b.getContext("2d");
  x.fillStyle="rgba(240,240,240,.95)";x.beginPath();x.arc(620,120,34,0,7);x.fill();
  x.fillStyle="#e0312d";x.beginPath();x.moveTo(110,330);x.lineTo(170,330);x.lineTo(150,420);x.lineTo(130,420);x.closePath();x.fill();
  x.fillStyle="#f2c230";x.beginPath();x.arc(142,326,16,0,7);x.fill();
  A={c:a};B={c:b};setName("#lbA","#nmA","contoh-asli.png");setName("#lbB","#nmB","contoh-edit.png");put($("#r1"),jitter(a));upd1()};
$("#rst1").onclick=()=>{A=B=null;setName("#lbA","#nmA","Belum dipilih");setName("#lbB","#nmB","Belum dipilih");
  reset($("#r1"),"Foto asli akan tampil di sini");reset($("#r2"),"Muncul setelah kamu menekan Bandingkan");reset($("#r3"),"Muncul setelah kamu menekan Bandingkan");
  $("#res1").innerHTML='<div class="empty-res">Belum ada hasil.</div>';$("#swipeCard").hidden=true;upd1()};

function boxBlur(src,w,h,r){const tmp=new Float32Array(w*h),out=new Float32Array(w*h),n=2*r+1;
  for(let y=0;y<h;y++){let s=0;const o=y*w;for(let x=-r;x<=r;x++)s+=src[o+Math.min(w-1,Math.max(0,x))];
    for(let x=0;x<w;x++){tmp[o+x]=s/n;s+=src[o+Math.min(w-1,x+r+1)]-src[o+Math.max(0,x-r)]}}
  for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=tmp[Math.min(h-1,Math.max(0,y))*w+x];
    for(let y=0;y<h;y++){out[y*w+x]=s/n;s+=tmp[Math.min(h-1,y+r+1)*w+x]-tmp[Math.max(0,y-r)*w+x]}}return out}
function components(mask,w,h,minArea){const lab=new Uint8Array(w*h),stack=new Int32Array(w*h),regs=[];
  for(let i=0;i<w*h;i++){if(!mask[i]||lab[i])continue;let sp=0,area=0,x0=w,y0=h,x1=0,y1=0;const idx=[];stack[sp++]=i;lab[i]=1;
    while(sp){const p=stack[--sp],px=p%w,py=(p/w)|0;area++;idx.push(p);if(px<x0)x0=px;if(px>x1)x1=px;if(py<y0)y0=py;if(py>y1)y1=py;
      if(px>0&&mask[p-1]&&!lab[p-1]){lab[p-1]=1;stack[sp++]=p-1}if(px<w-1&&mask[p+1]&&!lab[p+1]){lab[p+1]=1;stack[sp++]=p+1}
      if(py>0&&mask[p-w]&&!lab[p-w]){lab[p-w]=1;stack[sp++]=p-w}if(py<h-1&&mask[p+w]&&!lab[p+w]){lab[p+w]=1;stack[sp++]=p+w}}
    if(area>=minArea)regs.push({area,x0,y0,x1,y1,idx})}
  return regs.sort((a,b)=>b.area-a.area)}
function drawBoxes(ctx,regs,lw){ctx.lineWidth=lw;ctx.strokeStyle="#ff2d2d";ctx.font=`700 ${Math.max(13,lw*5)}px Inter,Arial,sans-serif`;ctx.textBaseline="top";
  regs.forEach((r,i)=>{const pad=lw*2;ctx.strokeRect(r.x0-pad,r.y0-pad,r.x1-r.x0+pad*2,r.y1-r.y0+pad*2);
    const t=String(i+1),tw=ctx.measureText(t).width+10,ty=Math.max(0,r.y0-pad-lw*6);ctx.fillStyle="#ff2d2d";ctx.fillRect(Math.max(0,r.x0-pad),ty,tw,lw*6);ctx.fillStyle="#fff";ctx.fillText(t,Math.max(0,r.x0-pad)+5,ty+2)})}

$("#cmp").onclick=async()=>{
  if(!(A&&B))return;$("#cmp").disabled=true;$("#st1").textContent="Membandingkan…";await tick();
  const w=A.c.width,h=A.c.height,ca=A.c,cb=mk(w,h),bx=cb.getContext("2d");bx.imageSmoothingQuality="high";bx.drawImage(B.c,0,0,w,h);
  const da=ca.getContext("2d").getImageData(0,0,w,h).data,db=bx.getImageData(0,0,w,h).data,n=w*h;
  const la=new Float32Array(n),lb=new Float32Array(n);let off=0;
  for(let i=0;i<n;i++){la[i]=.299*da[i*4]+.587*da[i*4+1]+.114*da[i*4+2];lb[i]=.299*db[i*4]+.587*db[i*4+1]+.114*db[i*4+2];off+=lb[i]-la[i]}
  off/=n;const norm=$("#norm").checked,d=new Float32Array(n);let mean=0;
  for(let i=0;i<n;i++){let v;if(norm)v=Math.abs(lb[i]-la[i]-off);else v=Math.max(Math.abs(da[i*4]-db[i*4]),Math.abs(da[i*4+1]-db[i*4+1]),Math.abs(da[i*4+2]-db[i*4+2]));d[i]=v;mean+=v}
  mean/=n;const T=+$("#thr").value,r=Math.max(2,Math.round(Math.max(w,h)/300)),bl=boxBlur(d,w,h,r),m0=new Float32Array(n);let over=0;
  for(let i=0;i<n;i++)if(bl[i]>T){m0[i]=1;over++}
  const dl=boxBlur(m0,w,h,r+2),m1=new Uint8Array(n);for(let i=0;i<n;i++)m1[i]=dl[i]>.04?1:0;
  const regs=components(m1,w,h,Math.max(150,Math.round(n*.0004))).slice(0,10),keep=new Uint8Array(n);let kept=0;
  for(const g of regs)for(const p of g.idx){if(m0[p]||m1[p]){keep[p]=1}}for(let i=0;i<n;i++)if(keep[i])kept++;
  // tampilan: dicurigai + merah
  const ov=mk(w,h),ox=ov.getContext("2d");ox.drawImage(cb,0,0);const od=ox.getImageData(0,0,w,h);
  for(let i=0;i<n;i++)if(keep[i]){od.data[i*4]=od.data[i*4]*.55+255*.45;od.data[i*4+1]*=.55;od.data[i*4+2]*=.55}
  ox.putImageData(od,0,0);drawBoxes(ox,regs,Math.max(2,Math.round(Math.max(w,h)/320)));
  const mp=mk(w,h),mx=mp.getContext("2d"),md=mx.createImageData(w,h);for(let i=0;i<n;i++){const v=keep[i]?0:255;md.data[i*4]=v;md.data[i*4+1]=v;md.data[i*4+2]=v;md.data[i*4+3]=255}mx.putImageData(md,0,0);
  put($("#r1"),jitter(ca));put($("#r2"),ov);put($("#r3"),mp);
  const frac=kept/n*100,glob=over/n*100,sizeNote=(B.c.width!==w||B.c.height!==h)?` Ukuran foto dicurigai (${B.c.width}×${B.c.height}) disesuaikan ke ${w}×${h}.`:"";
  const arA=w/h,arB=B.c.width/B.c.height,arWarn=Math.abs(arA-arB)/arA>.02;
  const cards=[["Area berubah",fmt(frac)+"%"],["Jumlah area",String(regs.length)],["Selisih rata-rata",fmt(mean,1)+" / 255"],["Ukuran dibandingkan",w+"×"+h]];
  let v;if(glob>55)v=["note","Hampir seluruh foto berbeda. Kemungkinan warna, kompresi, ukuran, atau posisi foto berbeda, jadi lokasi edit tidak bisa ditunjuk. Coba naikkan ambang atau pakai foto yang sejajar."];
  else if(regs.length)v=["bad",`Foto yang dicurigai terindikasi DIEDIT di ${regs.length} area (${fmt(frac)}% dari foto). Lihat kotak merah pada gambar tengah.`];
  else v=["good","Tidak ditemukan edit lokal: kedua foto sama pada ambang ini."];
  $("#res1").innerHTML='<div class="cards">'+cards.map(c=>`<div class="stat"><small>${c[0]}</small><strong>${c[1]}</strong></div>`).join("")+`</div><p class="verdict ${v[0]}">${v[1]}</p>`+
    (regs.length&&glob<=55?'<p class="hint">'+regs.map((g,i)=>`Area ${i+1}: ${g.x1-g.x0+1}×${g.y1-g.y0+1} piksel di (${g.x0}, ${g.y0})`).join(" · ")+".</p>":"")+
    (sizeNote||arWarn?`<p class="hint">${sizeNote}${arWarn?" Rasio foto berbeda, hasil kurang akurat.":""}</p>`:"");
  // penggeser
  const top=$("#swTop");top.replaceChildren(cb);const base=$("#swipe").querySelector("canvas.base");if(base)base.remove();
  const bc=jitter(ca);bc.className="base";$("#swipe").insertBefore(bc,top);$("#swipeCard").hidden=false;$("#swr").value=50;setSwipe(50);
  $("#st1").textContent="Selesai.";$("#cmp").disabled=false};
function setSwipe(p){$("#swTop").style.clipPath=`inset(0 0 0 ${p}%)`;$("#swBar").style.left=p+"%"}
$("#swr").oninput=e=>setSwipe(+e.target.value);

/* ================= MODE 2 ================= */
let SRC=null,PAT=null,W2=null,BASE=null,W_=0,H_=0,painting=false,last=null;
function upd2(){$("#emb").disabled=!SRC}
$("#fC").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;
  try{const r=await loadCanvas(f,1000);SRC=r.c;setName("#lbC","#nmC",f.name);put($("#w1"),jitter(SRC));$("#st2").textContent="Foto siap. Tekan Sisipkan watermark.";upd2()}
  catch{$("#st2").textContent="File tidak dapat dibaca sebagai gambar."}};
$("#sample2").onclick=()=>{SRC=sampleScene(2);setName("#lbC","#nmC","contoh.png");put($("#w1"),jitter(SRC));$("#st2").textContent="Foto contoh siap. Tekan Sisipkan watermark.";upd2()};
function makePattern(text,w,h){const c=mk(w,h),x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,h);x.fillStyle="#000";
  const fs=Math.max(14,Math.round(w/34));x.font=`700 ${fs}px Inter,Arial,sans-serif`;x.textBaseline="top";const tw=Math.ceil(x.measureText(text).width)+Math.round(fs*.8),lh=Math.round(fs*1.5);
  for(let y=0,row=0;y<h;y+=lh,row++)for(let xx=-(row%2?tw/2:0);xx<w;xx+=tw)x.fillText(text,xx,y);
  const d=x.getImageData(0,0,w,h).data,bits=new Uint8Array(w*h);for(let i=0;i<w*h;i++)bits[i]=d[i*4]>128?1:0;return bits}
function bitsCanvas(bits,w,h){const c=mk(w,h),x=c.getContext("2d"),d=x.createImageData(w,h);for(let i=0;i<w*h;i++){const v=bits[i]?255:0;d.data[i*4]=v;d.data[i*4+1]=v;d.data[i*4+2]=v;d.data[i*4+3]=255}x.putImageData(d,0,0);return c}
$("#emb").onclick=async()=>{
  if(!SRC)return;$("#emb").disabled=true;$("#st2").textContent="Menyisipkan…";await tick();
  const w=SRC.width,h=SRC.height;W_=w;H_=h;PAT=makePattern($("#ptxt").value||"ASLI",w,h);
  const x=SRC.getContext("2d"),im=x.getImageData(0,0,w,h),d=im.data;for(let i=0;i<w*h;i++){const b=PAT[i];d[i*4]=(d[i*4]&254)|b;d[i*4+1]=(d[i*4+1]&254)|b;d[i*4+2]=(d[i*4+2]&254)|b}
  BASE=im;W2=mk(w,h);W2.getContext("2d").putImageData(im,0,0);W2.className="paint";
  put($("#w1"),jitter(SRC));put($("#w2"),jitter(W2));put($("#w3"),bitsCanvas(PAT,w,h));
  const f=$("#edFrame");f.className="frame";f.style.maxWidth="640px";f.replaceChildren(W2);attachPaint();
  ["#stamp","#chk","#undo"].forEach(s=>$(s).disabled=false);$("#fD").disabled=false;
  for(const s of ["#x1","#x2","#x3"])reset($(s),"Muncul setelah Periksa keaslian");$("#res2").innerHTML='<div class="empty-res">Belum ada hasil.</div>';
  $("#st2").textContent=`Watermark tersisip (${w}×${h}). Sekarang edit foto di langkah 2, lalu tekan Periksa keaslian.`;$("#emb").disabled=false};
$("#bsz").oninput=e=>$("#bszv").textContent=e.target.value;
function pos(e){const r=W2.getBoundingClientRect();return[(e.clientX-r.left)*W2.width/r.width,(e.clientY-r.top)*W2.height/r.height]}
function attachPaint(){const x=W2.getContext("2d");
  W2.onpointerdown=e=>{painting=true;last=pos(e);W2.setPointerCapture(e.pointerId);dot(x,last)};
  W2.onpointermove=e=>{if(!painting)return;const p=pos(e);x.strokeStyle=$("#bcol").value;x.lineWidth=+$("#bsz").value*W2.width/640;x.lineCap="round";x.beginPath();x.moveTo(last[0],last[1]);x.lineTo(p[0],p[1]);x.stroke();last=p};
  W2.onpointerup=W2.onpointercancel=()=>{painting=false}}
function dot(x,p){x.fillStyle=$("#bcol").value;x.beginPath();x.arc(p[0],p[1],+$("#bsz").value*W2.width/640/2,0,7);x.fill()}
$("#undo").onclick=()=>{if(!BASE)return;W2.getContext("2d").putImageData(BASE,0,0);$("#st2").textContent="Foto dikembalikan ke versi ber-watermark."};
$("#stamp").onclick=()=>{if(!W2)return;const x=W2.getContext("2d"),w=W2.width,h=W2.height,s=Math.min(w,h)/520;
  x.save();x.translate(w*.2,h*.52);x.scale(s,s);x.fillStyle="#e0312d";x.beginPath();x.moveTo(-40,-10);x.lineTo(40,-10);x.lineTo(14,90);x.lineTo(-14,90);x.closePath();x.fill();
  x.fillStyle="#7fd1c8";x.fillRect(-6,90,12,26);x.fillRect(-34,114,68,10);x.fillStyle="#f2c230";x.beginPath();x.arc(36,-14,24,0,7);x.fill();x.restore();$("#st2").textContent="Contoh edit ditempel. Tekan Periksa keaslian."};
$("#fD").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f||!W2)return;
  try{const b=await decode(f),x=W2.getContext("2d");x.imageSmoothingEnabled=false;x.clearRect(0,0,W2.width,W2.height);x.drawImage(b,0,0,W2.width,W2.height);setName("#lbD","#nmD",f.name);
    $("#st2").textContent=(b.width!==W2.width||b.height!==W2.height)?`Ukuran file (${b.width}×${b.height}) berbeda dari foto ber-watermark (${W2.width}×${W2.height}), jadi pola ikut rusak.`:"Versi edit dimuat. Tekan Periksa keaslian."}
  catch{$("#st2").textContent="File tidak dapat dibaca sebagai gambar."}};
$("#chk").onclick=async()=>{
  if(!W2)return;$("#chk").disabled=true;$("#st2").textContent="Memeriksa…";await tick();
  const w=W2.width,h=W2.height,x=W2.getContext("2d"),d=x.getImageData(0,0,w,h).data,n=w*h,bad=new Uint8Array(n),rd=new Uint8Array(n);let badPx=0;
  for(let i=0;i<n;i++){const a=d[i*4]&1,b=d[i*4+1]&1,c=d[i*4+2]&1,p=PAT[i];rd[i]=b;const mm=(a!==p)+(b!==p)+(c!==p);if(mm>=1){bad[i]=1;badPx++}}
  const bw=Math.ceil(w/8),bh=Math.ceil(h/8),bm=new Uint8Array(bw*bh);let badBlk=0;
  for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++){let c=0,t=0;for(let y=by*8;y<Math.min(h,by*8+8);y++)for(let xx=bx*8;xx<Math.min(w,bx*8+8);xx++){t++;if(bad[y*w+xx])c++}if(c/t>.1){bm[by*bw+bx]=1;badBlk++}}
  const bd=new Uint8Array(bw*bh);for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++){if(!bm[by*bw+bx])continue;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const yy=by+dy,xx=bx+dx;if(yy>=0&&yy<bh&&xx>=0&&xx<bw)bd[yy*bw+xx]=1}}
  const regs=components(bd,bw,bh,3).map(g=>({...g,x0:g.x0*8,y0:g.y0*8,x1:g.x1*8+7,y1:g.y1*8+7})).slice(0,10);
  const ov=mk(w,h),ox=ov.getContext("2d");ox.drawImage(W2,0,0);const od=ox.getImageData(0,0,w,h);
  for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++)if(bm[by*bw+bx])for(let y=by*8;y<Math.min(h,by*8+8);y++)for(let xx=bx*8;xx<Math.min(w,bx*8+8);xx++){const p=(y*w+xx)*4;od.data[p]=od.data[p]*.6+255*.4;od.data[p+1]*=.6;od.data[p+2]*=.6}
  ox.putImageData(od,0,0);drawBoxes(ox,regs,Math.max(2,Math.round(w/320)));
  const map=mk(w,h),mx=map.getContext("2d"),md=mx.createImageData(w,h);
  for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++){const v=bm[by*bw+bx]?0:255;for(let y=by*8;y<Math.min(h,by*8+8);y++)for(let xx=bx*8;xx<Math.min(w,bx*8+8);xx++){const p=(y*w+xx)*4;md.data[p]=v;md.data[p+1]=v;md.data[p+2]=v;md.data[p+3]=255}}
  mx.putImageData(md,0,0);put($("#x1"),ov);put($("#x2"),bitsCanvas(rd,w,h));put($("#x3"),map);
  const frac=badBlk/bm.length*100,cards=[["Blok rusak",`${badBlk} / ${bm.length}`],["Blok rusak (%)",fmt(frac)+"%"],["Piksel tidak cocok",fmt(badPx/n*100)+"%"],["Area terdeteksi",String(regs.length)]];
  let v;if(badBlk===0)v=["good","Watermark utuh: tidak ada bagian yang diubah, foto ini asli."];
  else if(frac>80)v=["note","Seluruh pola hancur. Foto kemungkinan disimpan ulang sebagai JPEG, diubah ukurannya, atau diproses filter, sehingga lokasi edit tidak bisa ditunjuk."];
  else v=["bad",`Foto telah DIEDIT: pola rusak di ${regs.length} area (${fmt(frac)}% blok). Kotak merah menunjukkan lokasinya.`];
  $("#res2").innerHTML='<div class="cards">'+cards.map(c=>`<div class="stat"><small>${c[0]}</small><strong>${c[1]}</strong></div>`).join("")+`</div><p class="verdict ${v[0]}">${v[1]}</p>`;
  $("#st2").textContent="Selesai.";$("#chk").disabled=false};
window.__t={components,boxBlur};
}
