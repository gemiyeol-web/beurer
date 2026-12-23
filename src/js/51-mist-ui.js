if(window.parent!==window&&window.__ZALNET_INITIAL_THEME__)document.documentElement.classList.add("desk-hosted");(() => {
'use strict';
const by=id=>document.getElementById(id);
const el=(tag,cls,html)=>{const n=document.createElement(tag);n.className=cls;n.innerHTML=html;return n};
function setup() {
 const stage=by('z-lg-stage'), rail=by('z-lg-rail');
 if(!stage||!by('z-lg-nav-sales')) return;
 if(by('mist-heading'))return;
 const heading=el('div','mist-heading',
  '<div class="mist-arrows" role="group" aria-label="방문한 메뉴"><button type="button" title="뒤로 가기" aria-label="뒤로 가기"><svg class="desk-chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" title="앞으로 가기" aria-label="앞으로 가기"><svg class="desk-chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button></div>'+
  '<h1 id="mist-heading" aria-live="polite"></h1>'+
  '<button class="mist-quick" title="빠른 이동 (Ctrl+K)" aria-label="빠른 이동" aria-keyshortcuts="Control+k"><i class="fa-solid fa-magnifying-glass"></i></button>'+
  '<button class="mist-summary" title="요약 카드 표시 또는 숨기기" aria-label="요약 카드"><i class="fa-solid fa-chart-simple"></i><span>요약 카드</span></button>');
 stage.prepend(heading);
 const [back,next,quick,summary]=heading.querySelectorAll('button');
 quick.onclick=()=>by('quick-nav-open').click();
 summary.onclick=()=>by('z-lg-summary-toggle').click();

 const sync=()=>summary.setAttribute('aria-pressed',!document.documentElement.classList.contains('z-lg-summary-hidden'));
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['class']});sync();
 const titles={'tab-btn-viewer':'상품 뷰어','tab-btn-manager':'상품 관리','tab-btn-compare':'제품 비교','tab-btn-ndelivery':'N배송 관리','z-lg-nav-sales':'매출 분석','tab-btn-po':'공급 발주서 작성','z-lg-nav-buy-po':'매입 발주서 작성'};
 const fallback='data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2280%22%20height%3D%2280%22%20viewBox%3D%220%200%2080%2080%22%3E%3Cpath%20fill%3D%22%238594a0%22%20d%3D%22M22%2032l18-10%2018%2010v19L40%2061%2022%2051z%22%2F%3E%3Cpath%20fill%3D%22%23b2c0cb%22%20d%3D%22M22%2032l18-10%2018%2010-18%2010z%22%2F%3E%3Cpath%20fill%3D%22%236b7b8a%22%20d%3D%22M40%2042l18-10v19L40%2061z%22%2F%3E%3Cpath%20fill%3D%22%23e7eef4%22%20d%3D%22M30%2027l4-2%2018%2010v8l-4%202v-8z%22%2F%3E%3C%2Fsvg%3E';
 const replaceImage=img=>{
   if(img.matches?.('img[data-beurer-thumb]')&&img.src!==fallback)img.src=fallback;
 };
 document.addEventListener('error',e=>replaceImage(e.target),true);
 document.querySelectorAll('img[data-beurer-thumb]').forEach(n=>{if(n.complete&&!n.naturalWidth)replaceImage(n)});
 const nav=by('z-lg-rail-nav');
 const menuPaths = {
   'tab-btn-viewer':'M2 12Q12 -3 22 12Q12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
   'tab-btn-compare':'M3 4h18v16H3z M12 4v16',
   'tab-btn-ndelivery':'M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5 M12 12v10 M7.5 4.5l9 5',
   'z-lg-nav-sales':'M3 3v17h18 M6 15l5-6 4 3 6-7',
   'tab-btn-po':'M5 2h9l5 5v15H5z M14 2v6h5 M9 12h6 M9 16h5',
   'z-lg-nav-buy-po':'M2 5h13v12H8 M15 9h4l3 4v4h-2 M15 17h1 M2 9h7 M2 13h4 M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M20 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
   'tab-btn-manager':'M4 5h16 M4 12h16 M4 19h16 M8 3v4 M16 10v4 M10 17v4'
 };
 for(const [id,path] of Object.entries(menuPaths)){
   const icon=by(id)?.querySelector('i');
   if(icon) icon.outerHTML=`<svg class="desk-menu-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
 }
 const lens=el('div','flow-lens','<span></span>');
 lens.setAttribute('aria-hidden','true');
 rail.append(lens);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const root=document.documentElement;
 let selected,flight,glint,layout;
 const translate=(x,y,sx=1,sy=1)=>'translate3d('+x+'px,'+y+'px,0) scale('+sx+','+sy+')';
 function positionLens(animate=false){
   const target=by(selected);
   if(!target||!target.offsetWidth)return;
   const area=rail.getBoundingClientRect(), r=target.getBoundingClientRect(), box=nav.getBoundingClientRect();
   const clipped=nav.contains(target)&&getComputedStyle(nav).overflowY!=='visible'&&(r.top<box.top-1||r.bottom>box.bottom+1);
   const prior=lens.getBoundingClientRect();
   const travel=animate&&prior.width&&!lens.hidden&&!reduce.matches&&lens.animate;
   lens.hidden=clipped;
   const x=r.left-area.left-rail.clientLeft+rail.scrollLeft,
         y=r.top-area.top-rail.clientTop+rail.scrollTop;
   const dx=prior.left-r.left+(prior.width-r.width)/2;
   const dy=prior.top-r.top+(prior.height-r.height)/2;
   const end=translate(x,y);
   flight?.cancel(); glint?.cancel();
   if(lens.style.width!==r.width+'px')lens.style.width=r.width+'px';
   if(lens.style.height!==r.height+'px')lens.style.height=r.height+'px';
   if(lens.style.transform!==end)lens.style.transform=end;
   if(!travel||clipped||Math.abs(dy)<1)return;
   const duration=420;
   const frame=(offsetY,sx,sy,offset)=>({
     transform:translate(x,y+offsetY,sx,sy),offset,easing:'cubic-bezier(.29,.14,.22,1)'
   });
   flight=lens.animate([
     frame(dy,1,1,0),
     frame(dy*.4,.96,1.19,.38),
     frame(-Math.sign(dy)*Math.min(Math.abs(dy)*.07,5),1.018,.94,.72),
     frame(0,1,1,1)
   ],{duration});
   glint=lens.firstChild.animate([{transform:'translateX(-110%)',opacity:0},{opacity:.95,offset:.46},{transform:'translateX(105%)',opacity:0}],{duration:duration+70,easing:'ease-out'});
 }
 function fit(){
   cancelAnimationFrame(layout);
   layout=requestAnimationFrame(()=>positionLens());
 }
 // ResizeObserver already runs after layout. Do not flush another layout in the following animation frame.
 const sizeWatch=new ResizeObserver(()=>{if(!flight||flight.playState!=='running')positionLens()});
 [rail,nav,by('z-lg-rail-head'),by('z-lg-rail-foot'),...Object.keys(titles).map(by)].filter(Boolean).forEach(n=>sizeWatch.observe(n));
 nav.addEventListener('scroll',fit,{passive:true});
 window.addEventListener('resize',fit,{passive:true});
 rail.addEventListener('transitionend',e=>{if(e.target===rail&&e.propertyName==='width')fit()});
 document.fonts.ready.then(fit);
 const theme=by('z-lg-theme-btn');
 if(theme){
   const knob=el('span','flow-theme','<span class="flow-orb"><i class="fa-solid fa-sun"></i><i class="fa-solid fa-moon"></i></span>');
   knob.setAttribute('aria-hidden','true');
   theme.append(knob);
   const reflect=()=>{
     const dark=root.classList.contains('dark')||root.classList.contains('theme-dark');
     theme.setAttribute('aria-label',dark?'라이트 모드로 전환':'다크 모드로 전환');
     theme.title=theme.getAttribute('aria-label');
   };
   new MutationObserver(reflect).observe(root,{attributes:true,attributeFilter:['class']});
   reflect();
 }
 // Record the resolved destination of each navigation, including drill-downs.
 // A single sidebar click can synchronously activate two nested screens.
 const pages={viewer:'tab-btn-viewer',compare:'tab-btn-compare',manager:'tab-btn-manager',supply:'tab-btn-po',purchase:'z-lg-nav-buy-po',stock:'tab-btn-ndelivery',delivery:'tab-btn-ndelivery',product:'z-lg-nav-sales',records:'z-lg-nav-sales',monthly:'z-lg-nav-sales',daily:'z-lg-nav-sales'};
 function readPage(){
   if(currentTab==='po')return activePoSubTab;
   if(currentTab!=='ndelivery')return currentTab;
   if(activeNDeliverySubTab!=='sales')return activeNDeliverySubTab;
   return salesCurrentView==='trend'?salesTrendGrouping:salesCurrentView;
 }
 const history=[];
 let index=-1,queued=0,restoring=false;
 function scrollMenu(){
   const item=by(selected);
   if(!item||!nav.contains(item)||nav.scrollHeight<=nav.clientHeight)return;
   const n=nav.getBoundingClientRect(),b=item.getBoundingClientRect();
   if(b.top<n.top)nav.scrollTop+=b.top-n.top-2;
   else if(b.bottom>n.bottom)nav.scrollTop+=b.bottom-n.bottom+2;
 }
 function paint(page){
   const key=pages[page];
   back.disabled=index<1;next.disabled=index>=history.length-1;
   const name=by('mist-heading');
   if(name.textContent!==titles[key])name.textContent=titles[key];
   for(const id of Object.keys(titles)){
     const btn=by(id); if(!btn)continue;
     btn.toggleAttribute('data-mist-current',id===key);
     if(id===key)btn.setAttribute('aria-current','page');
     else btn.removeAttribute('aria-current');
   }
   window.__LG_V33_SYNC_ACTIVE__?.();
   if(selected!==key){
     const move=!!selected;
     if(move&&window.scrollY)window.scrollTo({top:0,behavior:"instant"});
     selected=key;
     scrollMenu();
     cancelAnimationFrame(layout);
     positionLens(move);
   }
 }
 function commit(){
   clearTimeout(queued);queued=0;
   const page=readPage();
   if(!pages[page])return;
   if(history[index]!==page){
     history.splice(++index);
     history.push(page);
     if(history.length>120){history.shift();index--}
   }
   paint(page);
 }
 window.mistRouteChanged=()=>{
   if(!restoring&&!queued)queued=setTimeout(commit,0);
 };
 document.addEventListener('pointerdown',()=>{if(queued)commit()},true);
 // Restore the actual panel directly so that a synthetic sidebar click
 // cannot select the default subtab or discard the forward branch.
 function go(step){
   if(queued)commit();
   const page=history[index+step];
   if(!page)return;
   restoring=true;
   try{
     if(page==='purchase'||page==='supply'){
       switchTab('po',page);
     }else if(page==='stock'||page==='delivery'){
       openNDeliveryWithSubTab(page);
     }else if(pages[page]==='z-lg-nav-sales'){
       openNDeliveryWithSubTab('sales');
       if(page==='monthly'||page==='daily'){
         switchSalesView('trend');
         setSalesTrendGrouping(page);
       }else switchSalesView(page);
     }else switchTab(page);
     if(readPage()===page)index+=step;
     paint(readPage());
   }finally{restoring=false}
 }
 back.addEventListener('click',()=>go(-1));
 next.addEventListener('click',()=>go(1));
 commit();
 updatePoBadge();


 by('z-lg-rail-top-slot').append(el('div','mist-section','워크스페이스'));
 const status=rail.querySelector('.z-rw-hdr span');if(status)status.textContent='업무 현황';
 const labels=['등록 상품','N배송 상품','N배송 재고','발주 · 입고 필요','총매출 (VAT 포함)'];
 document.querySelectorAll('[data-z-lg-kpi-card]').forEach((card,k)=>{
   const cap=card.querySelector('p');if(!cap)return;
   card.title=cap.textContent.trim();cap.textContent=labels[k]||card.title;
   card.tabIndex=0;card.setAttribute('role','button');
   card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click()}};
 });
 by('viewer-search-input').setAttribute('aria-label','상품명, 서브타이틀, 품목코드, BOM코드, 바코드 검색');
 by('viewer-search-input').placeholder='상품명, 품목코드, 바코드 검색';
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',setup);else setup();
window.addEventListener('load',setup);setTimeout(setup,500);
})();


