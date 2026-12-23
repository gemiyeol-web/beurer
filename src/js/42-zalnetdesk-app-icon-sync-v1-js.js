
(function(){
  const ICON_SVG="<svg viewBox=\"0 0 44 44\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><rect width=\"44\" height=\"44\" rx=\"7\" fill=\"#EA580C\"/><rect x=\"1.5\" y=\"1.5\" width=\"41\" height=\"41\" rx=\"5.5\" stroke=\"#FFFFFF\" stroke-opacity=\"0.22\"/><rect x=\"7\" y=\"8\" width=\"30\" height=\"28\" rx=\"4\" fill=\"#FFF7ED\" stroke=\"#18181B\" stroke-width=\"1.6\"/><circle cx=\"22\" cy=\"21\" r=\"7.5\" fill=\"#FDBA74\" stroke=\"#18181B\" stroke-width=\"1.5\"/><circle cx=\"22\" cy=\"21\" r=\"3\" fill=\"#EA580C\" stroke=\"#18181B\" stroke-width=\"1.4\"/><path d=\"M22 10.5V12.5M22 29.5V31.5M11.5 21H13.5M30.5 21H32.5M14.6 13.6L16 15M28 27L29.4 28.4M29.4 13.6L28 15M16 27L14.6 28.4\" stroke=\"#18181B\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><rect x=\"13\" y=\"32.5\" width=\"18\" height=\"2.2\" rx=\"1.1\" fill=\"#18181B\" fill-opacity=\"0.75\"/></svg>";
  const ICON_BG="transparent";
  const ICON_BD="none";
  const ICON_PAD="0";
  const ICON_FULLBLEED=true;
  let busy=false;
  function findHeaderRoot(){
    return document.querySelector("#zalnet-fullbleed-header-shell, .zalnet-fullbleed-header-shell, body > header, header");
  }
  function findIconHost(hdr){
    const scope=hdr||document;
    const exact=scope.querySelector(".zalnet-app-icon-squircle, .z-v93-app-icon, .zalnet-series-icon, [data-z-v93-icon]");
    if(exact)return exact;
    const titleAnchor=scope.querySelector(".zalnet-series-title-col, .zalnet-series-name-row, .z-desk-brand-wrap, h1");
    if(titleAnchor){
      let cur=titleAnchor;
      for(let d=0;d<3&&cur&&cur!==scope;d++){
        const prev=cur.previousElementSibling;
        if(prev&&prev.tagName!=="NAV"&&prev.tagName!=="SCRIPT"){
          const r=prev.getBoundingClientRect();
          if(r.width>=24&&r.width<=64&&r.height>=24&&r.height<=64&&(prev.querySelector("svg, img")||String(prev.className||"").toLowerCase().includes("icon")||String(prev.className||"").toLowerCase().includes("logo"))){
            return prev;
          }
        }
        cur=cur.parentElement;
      }
    }
    return null;
  }
  function syncFavicon(){
    try{
      const bgRect=ICON_FULLBLEED?"":`<rect width="44" height="44" rx="11" fill="${ICON_BG}"/>`;
      let favSvg=ICON_SVG;
      if(!ICON_FULLBLEED){
        const inner=ICON_SVG.replace(/^<svg[^>]*>/i,"").replace(/<\/svg>$/i,"");
        const vbM=ICON_SVG.match(/viewBox=["\x27]([^"\x27]+)["\x27]/i);
        const vb=vbM?vbM[1]:"0 0 24 24";
        favSvg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44">${bgRect}<svg x="6" y="6" width="32" height="32" viewBox="${vb}">${inner}</svg></svg>`;
      }else if(!/xmlns=/i.test(favSvg)){
        favSvg=favSvg.replace(/<svg/i,"<svg xmlns=\"http://www.w3.org/2000/svg\"");
      }
      let link=document.querySelector("link[rel*=\"icon\"]");
      if(!link){link=document.createElement("link");link.rel="icon";document.head.appendChild(link);}
      link.type="image/svg+xml";
      link.href="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(favSvg);
    }catch(_){}
  }
  function applyLauncherIcon(){
    if(busy)return;
    busy=true;
    try{
      const hdr=findHeaderRoot();
      const host=findIconHost(hdr);
      if(!host)return;
      if(!host.classList.contains("z-desk-synced-icon"))host.classList.add("z-desk-synced-icon");
      if(host.dataset.zLauncherIconApplied!=="1"||!host.querySelector("svg[data-z-launcher-svg]")){
        host.innerHTML=ICON_SVG;
        const svgEl=host.querySelector("svg");
        if(svgEl)svgEl.setAttribute("data-z-launcher-svg","1");
        host.dataset.zLauncherIconApplied="1";
      }
      const s=host.style;
      s.setProperty("background",ICON_BG,"important");
      s.setProperty("border",ICON_BD,"important");
      s.setProperty("padding",ICON_PAD,"important");
    }finally{busy=false;}
  }
  function boot(){
    syncFavicon();
    applyLauncherIcon();
    window.addEventListener('load',applyLauncherIcon,{once:true});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);
  else boot();
  if(typeof MutationObserver!=="undefined"){
    let tmr=null;
    const obs=new MutationObserver(()=>{if(busy)return;clearTimeout(tmr);tmr=setTimeout(applyLauncherIcon,80);});
    const start=()=>{const h=findHeaderRoot();if(h)obs.observe(h,{childList:true,subtree:true});};
    if(document.body)start();
    else document.addEventListener("DOMContentLoaded",start);
  }
})();
