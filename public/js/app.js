(()=>{
"use strict";
const $=s=>document.querySelector(s);
const MOUNT={lab:mount_lab,bandingkan:mount_bandingkan},done={};
function openTab(n){
  document.querySelectorAll(".tab").forEach(b=>b.setAttribute("aria-selected",b.dataset.tab===n));
  $("#empty").hidden=true;
  for(const k of Object.keys(MOUNT))$("#p-"+k).hidden=n!==k;
  if(!done[n]){
    const r=$("#p-"+n).attachShadow({mode:"open"});
    r.appendChild($("#tpl-"+n).content.cloneNode(true));
    done[n]=1;syncTheme();MOUNT[n](r)}}
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>openTab(b.dataset.tab));
function syncTheme(){const t=document.documentElement.dataset.theme;document.querySelectorAll(".host").forEach(h=>{if(t)h.dataset.theme=t;else delete h.dataset.theme})}
new MutationObserver(syncTheme).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
})();
