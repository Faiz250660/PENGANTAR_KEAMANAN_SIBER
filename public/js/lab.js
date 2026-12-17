function mount_lab(ROOT){
"use strict";
const $=s=>ROOT.querySelector(s);
const NB=64, SZ=512;
const KEY=crypto.getRandomValues(new Uint8Array(32));

/* ---------- SHA-256 + HMAC ---------- */
const K=[],H0=[];
(()=>{let n=2,c=0;while(c<64){let p=true;for(let d=2;d*d<=n;d++)if(n%d===0){p=false;break}
  if(p){K.push(Math.floor((Math.cbrt(n)%1)*4294967296));if(c<8)H0.push(Math.floor((Math.sqrt(n)%1)*4294967296));c++}n++}})();
const rotr=(x,n)=>(x>>>n)|(x<<(32-n));
function sha256(m){
  const l=m.length,pl=((l+9+63)>>6)<<6,b=new Uint8Array(pl);b.set(m);b[l]=0x80;
  const dv=new DataView(b.buffer);dv.setUint32(pl-4,(l*8)>>>0);dv.setUint32(pl-8,Math.floor(l*8/4294967296));
  const h=Uint32Array.from(H0),w=new Uint32Array(64);
  for(let o=0;o<pl;o+=64){
    for(let i=0;i<16;i++)w[i]=dv.getUint32(o+i*4);
    for(let i=16;i<64;i++){const a=w[i-15],c=w[i-2];
      w[i]=(w[i-16]+(rotr(a,7)^rotr(a,18)^(a>>>3))+w[i-7]+(rotr(c,17)^rotr(c,19)^(c>>>10)))>>>0}
    let a=h[0],b2=h[1],c=h[2],d=h[3],e=h[4],f=h[5],g=h[6],hh=h[7];
    for(let i=0;i<64;i++){
      const t1=(hh+(rotr(e,6)^rotr(e,11)^rotr(e,25))+((e&f)^(~e&g))+K[i]+w[i])>>>0;
      const t2=((rotr(a,2)^rotr(a,13)^rotr(a,22))+((a&b2)^(a&c)^(b2&c)))>>>0;
      hh=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b2;b2=a;a=(t1+t2)>>>0}
    h[0]+=a;h[1]+=b2;h[2]+=c;h[3]+=d;h[4]+=e;h[5]+=f;h[6]+=g;h[7]+=hh}
  const out=new Uint8Array(32),ov=new DataView(out.buffer);for(let i=0;i<8;i++)ov.setUint32(i*4,h[i]);return out}
function hmac(key,msg){
  const ip=new Uint8Array(64+msg.length),op=new Uint8Array(96);
  for(let i=0;i<64;i++){const k=i<key.length?key[i]:0;ip[i]=k^0x36;op[i]=k^0x5c}
  ip.set(msg,64);op.set(sha256(ip),64);return sha256(op)}

/* ---------- Gambar abu-abu ---------- */
let S={base:null,w:0,h:0,W:null,payload:null,applied:null,sel:{vis:false,fra:false,rob:false},att:null,attId:null,map:"pix"};
function toCanvas(g,w,h){const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d"),im=x.createImageData(w,h);
  for(let i=0;i<w*h;i++){const v=g[i];im.data[i*4]=v;im.data[i*4+1]=v;im.data[i*4+2]=v;im.data[i*4+3]=255}x.putImageData(im,0,0);return c}
function fromCanvas(c){const w=c.width,h=c.height,d=c.getContext("2d").getImageData(0,0,w,h).data,g=new Uint8ClampedArray(w*h);
  for(let i=0;i<w*h;i++)g[i]=Math.round(.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2]);return g}
function show(frame,g,w,h){frame.className="frame";frame.replaceChildren(toCanvas(g,w,h))}

/* ---------- DCT 8x8 ---------- */
const C=new Float64Array(64);for(let u=0;u<8;u++)for(let x=0;x<8;x++)C[u*8+x]=(u?Math.sqrt(2/8):Math.sqrt(1/8))*Math.cos((2*x+1)*u*Math.PI/16);
const T1=new Float64Array(64);
function dct(b){for(let u=0;u<8;u++)for(let y=0;y<8;y++){let s=0;for(let x=0;x<8;x++)s+=C[u*8+x]*b[y*8+x];T1[y*8+u]=s}
  const o=new Float64Array(64);for(let v=0;v<8;v++)for(let u=0;u<8;u++){let s=0;for(let y=0;y<8;y++)s+=C[v*8+y]*T1[y*8+u];o[v*8+u]=s}return o}
function idct(b){for(let y=0;y<8;y++)for(let u=0;u<8;u++){let s=0;for(let v=0;v<8;v++)s+=C[v*8+y]*b[v*8+u];T1[y*8+u]=s}
  const o=new Float64Array(64);for(let y=0;y<8;y++)for(let x=0;x<8;x++){let s=0;for(let u=0;u<8;u++)s+=C[u*8+x]*T1[y*8+u];o[y*8+x]=s}return o}
const iA=2*8+2,iB=1*8+3;
function getBlk(g,w,r,c){const b=new Float64Array(64);for(let y=0;y<8;y++)for(let x=0;x<8;x++)b[y*8+x]=g[(r+y)*w+c+x];return b}

/* ---------- Lapis robust (DCT) ---------- */
function perm(nb){const k=hmac(KEY,new TextEncoder().encode("perm"+nb));let s=((k[0]<<24)|(k[1]<<16)|(k[2]<<8)|k[3])>>>0;
  const rnd=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
  const p=Uint32Array.from({length:nb},(_,i)=>i);for(let i=nb-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[p[i],p[j]]=[p[j],p[i]]}return p}
function makeBits(text,year){const bits=new Uint8Array(NB);const t=text.padEnd(6,"\0");
  for(let i=0;i<6;i++){const c=t.charCodeAt(i)&255;for(let j=0;j<8;j++)bits[i*8+j]=(c>>(7-j))&1}
  for(let j=0;j<16;j++)bits[48+j]=(year>>(15-j))&1;return bits}
function readBits(bits){let s="";for(let i=0;i<6;i++){let c=0;for(let j=0;j<8;j++)c=c<<1|bits[i*8+j];if(c>=32&&c<127)s+=String.fromCharCode(c);else if(c)s+="?"}
  let y=0;for(let j=0;j<16;j++)y=y<<1|bits[48+j];return{text:s,year:y}}
function embedRobust(g,w,h,bits,alpha){
  const wb=w/8,nb=wb*(h/8),n=Math.floor(nb/NB)*NB,P=perm(nb),out=Float32Array.from(g);
  for(let k=0;k<n;k++){const r=Math.floor(P[k]/wb)*8,c=(P[k]%wb)*8,b=bits[k%NB];
    const blk=dct(getBlk(out,w,r,c));const d=blk[iA]-blk[iB],t=b?alpha:-alpha;
    if((b&&d<t)||(!b&&d>t)){const a=(t-d)/2;blk[iA]+=a;blk[iB]-=a}
    const rb=idct(blk);for(let y=0;y<8;y++)for(let x=0;x<8;x++)out[(r+y)*w+c+x]=rb[y*8+x]}
  const o=new Uint8ClampedArray(w*h);for(let i=0;i<o.length;i++)o[i]=Math.round(out[i]);return o}
function extractRobust(g,w,h){
  const wb=w/8,nb=wb*(h/8),n=Math.floor(nb/NB)*NB,P=perm(nb),acc=new Float64Array(NB);
  for(let k=0;k<n;k++){const r=Math.floor(P[k]/wb)*8,c=(P[k]%wb)*8,blk=dct(getBlk(g,w,r,c));acc[k%NB]+=blk[iA]-blk[iB]}
  return{acc,bits:Uint8Array.from(acc,v=>v>0?1:0)}}

/* ---------- Lapis fragile (LSB ber-HMAC) ---------- */
function blockTag(g,w,r,c,i){const m=new Uint8Array(69);m[0]=97;m[1]=i>>>24;m[2]=i>>>16;m[3]=i>>>8;m[4]=i;
  for(let y=0;y<8;y++)for(let x=0;x<8;x++)m[5+y*8+x]=g[(r+y)*w+c+x]>>1;return hmac(KEY,m)}
function embedAuth(g,w,h){const o=Uint8ClampedArray.from(g),wb=w/8;
  for(let br=0;br<h/8;br++)for(let bc=0;bc<wb;bc++){const t=blockTag(g,w,br*8,bc*8,br*wb+bc);
    for(let j=0;j<64;j++){const bit=(t[j>>3]>>(7-(j&7)))&1,p=(br*8+(j>>3))*w+bc*8+(j&7);o[p]=(o[p]&254)|bit}}return o}
function checkAuth(g,w,h){const wb=w/8,bad=new Uint8Array(wb*(h/8));let n=0;
  for(let br=0;br<h/8;br++)for(let bc=0;bc<wb;bc++){const t=blockTag(g,w,br*8,bc*8,br*wb+bc);let mm=0;
    for(let j=0;j<64;j++){const bit=(t[j>>3]>>(7-(j&7)))&1;if((g[(br*8+(j>>3))*w+bc*8+(j&7)]&1)!==bit)mm++}
    if(mm/64>0.2){bad[br*wb+bc]=1;n++}}return{bad,n}}

/* ---------- Visible ---------- */
function embedVisible(g,w,h,text){const c=toCanvas(g,w,h),x=c.getContext("2d");
  x.save();x.rotate(-Math.PI/6);x.font="700 30px Inter,Arial,sans-serif";x.textAlign="center";x.textBaseline="middle";
  const lab=text||"WM";for(let yy=-w;yy<h+w;yy+=92)for(let xx=-w,k=0;xx<w*2;xx+=170,k++){const px=xx+(Math.round(yy/92)%2?85:0);
    x.lineWidth=2;x.strokeStyle="rgba(0,0,0,.10)";x.strokeText(lab,px,yy);x.fillStyle="rgba(255,255,255,.14)";x.fillText(lab,px,yy)}
  x.restore();return fromCanvas(c)}

/* ---------- Serangan ---------- */
const gauss=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(2*Math.PI*Math.random());
const clamp=v=>v<0?0:v>255?255:v;
async function jpeg(g,w,h,q){const c=toCanvas(g,w,h);const blob=await new Promise(r=>c.toBlob(r,"image/jpeg",q/100));
  const bmp=await createImageBitmap(blob),c2=document.createElement("canvas");c2.width=w;c2.height=h;c2.getContext("2d").drawImage(bmp,0,0);return fromCanvas(c2)}
function noise(g,s){const o=new Uint8ClampedArray(g.length);for(let i=0;i<g.length;i++)o[i]=clamp(Math.round(g[i]+gauss()*s));return o}
function resize(g,w,h,f){const c=toCanvas(g,w,h),sw=Math.max(8,Math.round(w*f)),sh=Math.max(8,Math.round(h*f)),s=document.createElement("canvas");s.width=sw;s.height=sh;
  const sx=s.getContext("2d");sx.imageSmoothingQuality="high";sx.drawImage(c,0,0,sw,sh);
  const b=document.createElement("canvas");b.width=w;b.height=h;const bx=b.getContext("2d");bx.imageSmoothingQuality="high";bx.drawImage(s,0,0,w,h);return fromCanvas(b)}
function crop(g,w,h,p){const cw=Math.floor(w*(1-p)/8)*8,ch=Math.floor(h*(1-p)/8)*8,o=new Uint8ClampedArray(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)o[y*w+x]=g[Math.min(y,ch-1)*w+Math.min(x,cw-1)];return o}
function bright(g){const o=new Uint8ClampedArray(g.length);for(let i=0;i<g.length;i++)o[i]=clamp(Math.round((g[i]-128)*1.3+128+30));return o}
function clone(g,w,h){const o=Uint8ClampedArray.from(g),pw=Math.floor(w*.26),ph=Math.floor(h*.26),dx=Math.floor(w*.56),dy=Math.floor(h*.50),sx=Math.floor(w*.08),sy=Math.floor(h*.64);
  for(let y=0;y<ph;y++)for(let x=0;x<pw;x++)o[(dy+y)*w+dx+x]=g[(sy+y)*w+sx+x];return o}
function insertOther(g,w,h){const c=toCanvas(g,w,h),x=c.getContext("2d"),rx=Math.floor(w*.14),ry=Math.floor(h*.60),rw=Math.floor(w*.36),rh=Math.floor(h*.16);
  const gr=x.createLinearGradient(rx,ry,rx+rw,ry);gr.addColorStop(0,"#3a3a3a");gr.addColorStop(1,"#c8c8c8");x.fillStyle=gr;x.fillRect(rx,ry,rw,rh);
  x.fillStyle="#fff";x.font="700 "+Math.floor(rh*.6)+"px Inter,Arial,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText("PALSU",rx+rw/2,ry+rh/2);return fromCanvas(c)}
const ATTACKS=[
 ["none","Tanpa serangan",(g,w,h)=>g],["j70","JPEG 70",(g,w,h)=>jpeg(g,w,h,70)],["j50","JPEG 50",(g,w,h)=>jpeg(g,w,h,50)],["j30","JPEG 30",(g,w,h)=>jpeg(g,w,h,30)],
 ["n10","Noise 10",(g)=>noise(g,10)],["n20","Noise 20",(g)=>noise(g,20)],["r50","Resize 50%",(g,w,h)=>resize(g,w,h,.5)],["r25","Resize 25%",(g,w,h)=>resize(g,w,h,.25)],
 ["c25","Crop 25%",(g,w,h)=>crop(g,w,h,.25)],["c50","Crop 50%",(g,w,h)=>crop(g,w,h,.5)],["br","Terang dan kontras",(g)=>bright(g)],
 ["cl","Hapus area (clone)",clone],["ins","Sisipkan area lain",insertOther]];

/* ---------- Pengukuran ---------- */
const fmt=(v,d=2)=>v.toLocaleString("id-ID",{minimumFractionDigits:d,maximumFractionDigits:d});
function psnr(a,b){let s=0;for(let i=0;i<a.length;i++){const d=a[i]-b[i];s+=d*d}const m=s/a.length;return m===0?Infinity:10*Math.log10(255*255/m)}

/* ---------- UI ---------- */
const st=$("#status");
function setStatus(t){st.textContent=t}
function loadGray(canvasSrc,iw,ih){const sc=SZ/Math.max(iw,ih),w=Math.floor(iw*sc/8)*8,h=Math.floor(ih*sc/8)*8,c=document.createElement("canvas");c.width=w;c.height=h;
  const x=c.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(canvasSrc,0,0,w,h);return{g:fromCanvas(c),w,h}}
function setBase(g,w,h,label){S.base=g;S.w=w;S.h=h;S.W=null;S.applied=null;S.att=null;S.attId=null;
  show($("#f1"),g,w,h);$("#cap1").textContent="Citra asli";clearAttackView();$("#apply").disabled=false;refreshAttacks();
  setStatus(label+" ("+w+"×"+h+", "+(w/8)*(h/8)+" blok). Pilih jenis watermark, lalu tekan Terapkan.")}
function clearAttackView(){
  for(const id of ["f2","f3"]){const f=$("#"+id);f.className="frame empty";f.innerHTML='<span class="ph">Muncul setelah kamu memilih serangan</span>'}
  $("#res").innerHTML='<div class="empty-res">Belum ada hasil. Terapkan watermark, lalu pilih satu serangan.</div>';
  ROOT.querySelectorAll("#attacks button").forEach(b=>b.classList.remove("on"))}
function refreshAttacks(){const ok=!!S.W;ROOT.querySelectorAll("#attacks button").forEach(b=>b.disabled=!ok);
  $("#atkhint").textContent=ok?"Pilih satu serangan. Hasilnya muncul di bawah setelah tombol ditekan.":"Tombol serangan aktif setelah watermark diterapkan."}
$("#attacks").replaceChildren(...ATTACKS.map(([id,label])=>{const b=document.createElement("button");b.type="button";b.dataset.id=id;b.textContent=label;b.disabled=true;b.onclick=()=>runAttack(id,b);return b}));

$("#file").onchange=async e=>{const f=e.target.files[0];if(!f)return;
  try{const bmp=await createImageBitmap(f),r=loadGray(bmp,bmp.width,bmp.height);setBase(r.g,r.w,r.h,"Gambar dimuat")}
  catch{setStatus("File tidak dapat dibaca sebagai gambar. Coba format JPG atau PNG.")}e.target.value=""};
$("#sample").onclick=()=>{const c=document.createElement("canvas");c.width=c.height=SZ;const x=c.getContext("2d");
  const lg=x.createLinearGradient(0,0,SZ,SZ);lg.addColorStop(0,"#404040");lg.addColorStop(.55,"#bcbcbc");lg.addColorStop(1,"#777");x.fillStyle=lg;x.fillRect(0,0,SZ,SZ);
  x.fillStyle="#f0f0f0";x.beginPath();x.arc(150,215,95,0,7);x.fill();x.fillStyle="#1f1f1f";x.beginPath();x.arc(375,335,118,0,7);x.fill();
  x.fillStyle="#6a6a6a";x.fillRect(35,375,150,100);x.fillStyle="#fff";x.font="600 52px 'Source Serif 4',Georgia,serif";x.fillText("Sampel",320,70);
  x.strokeStyle="rgba(255,255,255,.35)";for(let i=0;i<40;i++){const y=Math.random()*SZ,xx=Math.random()*SZ;x.beginPath();x.moveTo(xx,y);x.lineTo(xx+20+Math.random()*30,y);x.stroke()}
  const r=loadGray(c,SZ,SZ);setBase(r.g,r.w,r.h,"Gambar sampel dimuat")};

const TG={vis:"#tVis",fra:"#tFra",rob:"#tRob"};
for(const k in TG){$(TG[k]).onclick=()=>{S.sel[k]=!S.sel[k];$(TG[k]).classList.toggle("on",S.sel[k]);$(TG[k]).setAttribute("aria-pressed",S.sel[k]);
  if(S.W)setStatus("Pilihan berubah. Tekan Terapkan watermark untuk memakainya.")}}
$("#str").oninput=e=>{$("#strv").textContent=e.target.value;if(S.W)setStatus("Pengaturan berubah. Tekan Terapkan watermark untuk memakainya.")};

$("#apply").onclick=()=>{
  if(!S.base){setStatus("Pilih gambar atau gunakan gambar sampel dulu.");return}
  const {vis,fra,rob}=S.sel;if(!vis&&!fra&&!rob){setStatus("Pilih minimal satu jenis watermark: Visible, Fragile, atau Robust.");return}
  const text=$("#txt").value.slice(0,6)||"UPGRIS",year=Math.max(0,Math.min(65535,parseInt($("#yr").value)||2026)),alpha=+$("#str").value;
  $("#apply").classList.add("busy");setStatus("Menyisipkan watermark…");
  setTimeout(()=>{try{
    let g=S.base;if(vis)g=embedVisible(g,S.w,S.h,text);
    S.payload=null;if(rob){S.payload=makeBits(text,year);g=embedRobust(g,S.w,S.h,S.payload,alpha)}
    if(fra)g=embedAuth(g,S.w,S.h);
    S.W=g;S.applied={vis,fra,rob,text,year,alpha};S.att=null;clearAttackView();refreshAttacks();
    const names=[vis&&"Visible",fra&&"Fragile",rob&&"Robust"].filter(Boolean).join(", ");
    setStatus("Watermark aktif: "+names+". PSNR citra ber-watermark terhadap asli: "+(()=>{const p=psnr(S.base,g);return p===Infinity?"∞":fmt(p)})()+" dB. Sekarang pilih serangan.");
  }finally{$("#apply").classList.remove("busy")}},30)};

$("#reset").onclick=()=>{S={base:null,w:0,h:0,W:null,payload:null,applied:null,sel:{vis:false,fra:false,rob:false},att:null,attId:null,map:"pix"};
  for(const k in TG){$(TG[k]).classList.remove("on");$(TG[k]).setAttribute("aria-pressed","false")}
  const f=$("#f1");f.className="frame empty";f.innerHTML='<span class="ph">Belum ada gambar</span>';clearAttackView();$("#apply").disabled=true;refreshAttacks();
  setStatus("Belum ada gambar. Pilih gambar atau gunakan gambar sampel.")};

async function runAttack(id,btn){
  if(!S.W)return;const def=ATTACKS.find(a=>a[0]===id);
  ROOT.querySelectorAll("#attacks button").forEach(b=>b.classList.remove("on"));btn.classList.add("on");
  const att=await def[2](S.W,S.w,S.h);S.att=att;S.attId=id;S.attLabel=def[1];render()}

function render(){
  const {w,h,W,att,applied:A}=S;if(!att)return;
  show($("#f2"),att,w,h);
  let chg=0;const pix=new Uint8ClampedArray(w*h);for(let i=0;i<pix.length;i++){if(att[i]!==W[i]){pix[i]=0;chg++}else pix[i]=255}
  let au=null;if(A.fra)au=checkAuth(att,w,h);
  let blk=null;if(au){blk=new Uint8ClampedArray(w*h).fill(255);const wb=w/8;for(let b=0;b<au.bad.length;b++)if(au.bad[b]){const r=Math.floor(b/wb)*8,c=(b%wb)*8;for(let y=0;y<8;y++)for(let x=0;x<8;x++)blk[(r+y)*w+c+x]=0}}
  $("#mBlk").disabled=!au;if(!au)S.map="pix";
  $("#mPix").classList.toggle("on",S.map==="pix");$("#mBlk").classList.toggle("on",S.map==="blk");
  S.maps={pix,blk};show($("#f3"),S.map==="blk"&&blk?blk:pix,w,h);
  const p=psnr(S.base,att),cards=[],verd=[];
  cards.push(["PSNR vs asli",(p===Infinity?"∞":fmt(p))+" dB"]);
  cards.push(["Piksel tidak cocok",fmt(chg/(w*h)*100)+"%"]);
  cards.push(["Blok mencurigakan",au?au.n+" / "+au.bad.length:"tidak aktif"]);
  if(A.fra){verd.push(au.n>0?["bad","Citra telah dimodifikasi: bagian hitam pada peta menunjukkan lokasinya."]:["good","Lapisan fragile utuh: tidak ada blok yang berubah, citra masih asli."])}
  else verd.push(["note","Fragile tidak aktif, jadi lokasi perubahan tidak bisa dibuktikan dari blok."]);
  if(A.rob){const ex=extractRobust(att,w,h),orig=S.payload;let err=0,dot=0,na=0,nb=0;
    for(let j=0;j<NB;j++){if(ex.bits[j]!==orig[j])err++;const b=orig[j]?1:-1;dot+=ex.acc[j]*b;na+=ex.acc[j]**2;nb+=1}
    const ber=err/NB,ncc=na?dot/Math.sqrt(na*nb):0,rd=readBits(ex.bits),found=ncc>0.6&&ber<0.25;
    cards.push(["BER",fmt(ber,3)]);cards.push(["NCC",fmt(ncc,3)]);cards.push(["Teks terbaca",rd.text?rd.text+" · "+rd.year:"(kosong)"]);
    verd.push(found?["good","Watermark robust masih terbaca: pemilik “"+rd.text+"”, tahun "+rd.year+"."]:["bad","Watermark robust tidak terdeteksi setelah serangan ini."])}
  else verd.push(["note","Robust tidak aktif, jadi kepemilikan tidak bisa dibuktikan setelah serangan."]);
  $("#res").innerHTML='<div class="cards">'+cards.map(c=>'<div class="card"><small>'+c[0]+'</small><strong>'+c[1]+'</strong></div>').join("")+'</div><div class="verdicts">'+
    '<div class="v note">Serangan: '+S.attLabel+'</div>'+verd.map(v=>'<div class="v '+v[0]+'">'+v[1]+'</div>').join("")+'</div>';
}
$("#mPix").onclick=()=>{S.map="pix";if(S.att)render()};
$("#mBlk").onclick=()=>{S.map="blk";if(S.att)render()};
window.__lab={sha256,hmac};
}
