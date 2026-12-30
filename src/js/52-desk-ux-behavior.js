
(()=>{
'use strict';
const $=id=>document.getElementById(id), root=document.documentElement;
const make=(tag,c='',h='')=>{const n=document.createElement(tag);n.className=c;if(h)n.innerHTML=h;return n};
const icon=id=>'<i aria-hidden="true" class="fa-solid fa-'+id+'"></i>';
const hint=(el,text)=>{if(el){el.title=text;el.setAttribute('aria-label',text)}};
const write=(el,v)=>{if(el&&el.textContent!==v)el.textContent=v};
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
function orderReset(){
 const btn=$('ux-reset-order');
 if(!btn)return;
 const box=make('dialog','ux-reset-box',
 '<div class="ux-reset-icon">'+icon('arrow-rotate-left')+'</div>'+
 '<h2 id="ux-reset-title">발주서를 초기화할까요?</h2>'+
 '<p id="ux-reset-info"></p><label><input type="checkbox">검색 조건과 매입가 기준도 초기화</label>'+
 '<div class="ux-reset-end"><button type="button">취소</button><button data-desk-reset="data" type="button">데이터 초기화</button></div>');
 box.setAttribute('aria-labelledby','ux-reset-title');box.setAttribute('aria-describedby','ux-reset-info');
 const check=box.querySelector('input'),[cancel,ok]=box.querySelectorAll('button');
 document.body.append(box);
 btn.setAttribute('aria-haspopup','dialog');
 btn.addEventListener('click',()=>{
  const count=supplyCartItems().length;
  check.checked=count===0;
  write($('ux-reset-info'),count?'담은 상품 '+count+'종과 직접 입력한 수량·단가를 지웁니다. 선택한 거래처는 유지됩니다.':'검색 조건과 매입가 기준을 기본값으로 되돌립니다. 선택한 거래처는 유지됩니다.');
  check.closest('label').hidden=!count;
  box.showModal();cancel.focus({preventScroll:true});
 });
 cancel.onclick=()=>box.close();
 ok.onclick=()=>{box.close();confirmResetAction(check.checked?'supplyPoAll':'supplyPoSelectedOnly')};
 box.addEventListener('click',e=>{
  if(e.target!==box)return;const r=box.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close()
 });
}
function categoryMotion(){
 const bar=$('viewer-category-bar');
 if(!bar)return;
 const drop=make('div','ux-drop','<b></b>');
 drop.setAttribute('aria-hidden','true');
 const target=()=>bar.querySelector('button[aria-pressed="true"],button[data-v3-cat-active="1"]');
 let frame,move,flash,queued,previous,focusNext=false;
 const capture=()=>{
  if(!drop.isConnected||!drop.offsetWidth)return null;
  const d=drop.getBoundingClientRect(),r=bar.getBoundingClientRect();
  return {left:d.left-r.left+bar.scrollLeft,top:d.top-r.top+bar.scrollTop,w:d.width,h:d.height,choice:previous}
 };
 function layout(){
  frame=0;
  const btn=target();
  if(!btn||!btn.offsetWidth){queued=null;return}
  const start=queued;queued=null;
  if(!drop.isConnected)bar.append(drop);
  const b=bar.getBoundingClientRect(),r=btn.getBoundingClientRect();
  const x=r.left-b.left+bar.scrollLeft,y=r.top-b.top+bar.scrollTop;
  const name=btn.getAttribute('onclick');
  const trans=(tx,ty,sx=1,sy=1)=>'translate3d('+tx+'px,'+ty+'px,0) scale('+sx+','+sy+')';
  move?.cancel();flash?.cancel();
  const end=trans(x,y);
  Object.assign(drop.style,{width:r.width+'px',height:r.height+'px',transform:end});
  bar.classList.add('ux-fluid');
  if(start&&start.choice!==name&&!reduced.matches&&drop.animate){
   const dx=start.left-x+(start.w-r.width)/2,dy=start.top-y+(start.h-r.height)/2;
   const s=Math.sign(dx),duration=Math.min(540,382+Math.hypot(dx,dy)*.35);
   move=drop.animate([
    {transform:trans(x+dx,y+dy,start.w/r.width,start.h/r.height),easing:'cubic-bezier(.36,.02,.55,.49)'},
    {offset:.33,transform:trans(x+dx*.61,y+dy*.61,Math.min(1.86,(start.w/r.width+1)/2+.31+Math.abs(dx)*.00065),.85),easing:'cubic-bezier(.14,.65,.36,1)'},
    {offset:.72,transform:trans(x-4*s,y,.95,1.07),easing:'ease-out'},
    {offset:.88,transform:trans(x+s,y,1.026,.99)},
    {transform:end}],{duration});
   flash=drop.firstChild.animate([{transform:'translateX(-98%)',opacity:0},{opacity:.92,offset:.38},{transform:'translateX(98%)',opacity:0}],{duration:duration+90});
  }
  previous=name;
  if(focusNext){btn.focus({preventScroll:true});focusNext=false}
 }
 const render=(old,focus)=>{
  if(old)queued=old;
  if(focus)focusNext=true;
  if(!frame)frame=requestAnimationFrame(layout)
 };
 window.beurerCatMotion={capture,render};
 bar.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  const items=[...bar.querySelectorAll('button')],i=items.indexOf(e.target);
  if(i<0||!items.length)return;
  e.preventDefault();
  const j=e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowLeft'?-1:1)+items.length)%items.length;
  focusNext=true;items[j].click()
 });
 bar.setAttribute('role','group');bar.setAttribute('aria-label','상품 카테고리');
 const active=viewerCategory==='ALL'?0:categories.indexOf(viewerCategory)+1;
 bar.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)));
 const res=new ResizeObserver(()=>{if(!move||move.playState!=='running'||queued)render()});
 res.observe(bar);document.fonts.ready.then(()=>render());
 window.addEventListener('resize',()=>render(),{passive:true});render()
}
function compareTools(){
 const body=$('view-compare');
 const matrix=$('compare-matrix-container');
 const highlight=$('toggle-diff-highlight')?.closest('label');
 const all=body.querySelector('button[onclick*="selectAllProductsToCompare"]');
 const clear=body.querySelector('button[onclick*="confirmResetAction"]');
 const download=body.querySelector('button[onclick*="exportCompareMatrix"]');
 if(!highlight||!matrix||!clear||!all||!download||!all.closest('.v37-unified-actions'))return;
 const header=all.closest('.v37-unified-actions');
 const chipLine=$('compare-selector-chips').parentElement;
 const chips=$('compare-selector-chips');
 const panel=make('div','ux-matrix-bar','<h2>'+icon('table-columns')+' 비교표 <span id="ux-compare-n"></span></h2>');
 panel.append(highlight,download);
 matrix.before(panel);
 header.classList.add('ux-add');
 all.innerHTML=icon('plus')+' 전체 상품 추가';
 hint(all,'필터와 관계없이 등록된 모든 상품 추가');
 chipLine.classList.add('ux-chips');
 chipLine.append(clear);
 hint(clear,'비교함 초기화 · 모든 상품 제외');
 hint(download,'현재 비교표 엑셀 다운로드');
 download.innerHTML=icon('file-excel')+' 엑셀 다운로드';
 $('compare-search-input').placeholder='비교할 상품 검색';
 $('compare-search-input').setAttribute('aria-label','비교할 상품 검색');
 const update=()=>{
  const n=products.filter(p=>compareIds.has(p.id)).length;
  write($('ux-compare-n'),n+'종');
  clear.disabled=download.disabled=n===0;
  all.disabled=!products.length||n===products.length;
  chips.querySelectorAll('button').forEach(b=>hint(b,'비교에서 제외 · '+b.parentElement.textContent.trim()));
 };
 window.uxCompareCount=update;update();
}
function stockTools(){
 const row=document.querySelector('.v41-nd-stock-slot .v37-unified-actions');
 if(!row)return;
 const upload=$('stock-excel-input')?.closest('label');
 const save=row.querySelector('button[onclick*="exportAllStockToExcel"]');
 if(!upload||!save)return;
 const docs=make('div','ux-stock-files');
 docs.setAttribute('role','group');docs.setAttribute('aria-label','재고 엑셀 파일');
 docs.append(upload,save);row.append(docs);row.classList.add('ux-stock');
 hint(upload,'재고 업로드 · 기준일과 입고 수량을 확인하고 주간 판매량 추정');
 hint(save,'재고 현황 엑셀 다운로드');
 upload.tabIndex=0;upload.setAttribute('role','button');
 upload.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();$('stock-excel-input').click()}});
 $('stock-search-input').placeholder='상품명, 바코드, 품목 코드 검색';
 hint($('stock-ndelivery-only'),'N배송 운영 상품만 보기');
 hint($('stock-alert-days'),'재고 경고 기준 일수');
}


function preferences(){
 const backdrop=$('z-lg-settings-backdrop'),modal=$('z-lg-settings-modal');
 if(!modal||!$('z-set-reset-sales'))return;
 const body=modal.querySelector('.z-set-body');
 const tabs=make('div','ux-tabs');
 tabs.setAttribute('role','tablist');tabs.setAttribute('aria-orientation','vertical');tabs.setAttribute('aria-label','설정 항목');
 const sections=make('div','ux-sections');
 const hidden=make('div','ux-old');hidden.hidden=true;
 const pages=[],buttons=[];
 function page(id,name,glyph){
  const tab=make('button','ux-tab',icon(glyph)+'<span>'+name+'</span>');
  tab.type='button';tab.id='ux-tab-'+id;tab.setAttribute('role','tab');
  tab.setAttribute('aria-controls','ux-page-'+id);
  tab.onclick=()=>select(id);
  const section=make('section','ux-pref-page');
  section.id='ux-page-'+id;section.dataset.page=id;
  section.setAttribute('aria-labelledby',tab.id);section.setAttribute('role','tabpanel');
  sections.append(section);pages.push(section);tabs.append(tab);buttons.push(tab);
  return section
 }
 function select(id){
  pages.forEach((section,k)=>{
   const on=section.dataset.page===id;
   section.hidden=!on;buttons[k].tabIndex=on?0:-1;buttons[k].setAttribute('aria-selected',on);
  });
  sections.scrollTop=0
 }
 tabs.onkeydown=e=>{
  const i=buttons.indexOf(e.target);
  if(i<0||!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
  e.preventDefault();const j=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowUp'?-1:1)+buttons.length)%buttons.length;
  buttons[j].focus();buttons[j].click()
 };
 function group(panel,name,cls=''){
  const card=make('div','ux-pref-group '+cls,'<h3>'+name+'</h3>');
  panel.append(card);return card
 }
 function row(parent,label,...nodes){
  const box=make('div','ux-pref-row','<span>'+label+'</span>');
  const opts=make('div','ux-pref-opts');opts.append(...nodes.filter(Boolean));
  box.append(opts);parent.append(box);return box
 }
 function action(parent,id,name,glyph){
  const b=$(id);
  if(b){b.classList.add('ux-pref-link');b.innerHTML=icon(glyph)+'<span>'+name+'</span>'+icon('chevron-right');parent.append(b)}
  return b
 }
 const screen=page('display','화면 설정','desktop');
 const products=page('products','상품 및 재고','box-open');
 const files=page('files','엑셀 및 발주','file-excel');
 const backup=page('backup','백업 및 초기화','shield-halved');
 const themes=group(screen,'화면 모드');
 const sync=modal.querySelector('[data-theme-pref="sync"]')||make('button');
 if(!sync.hasAttribute('data-theme-pref'))sync.onclick=()=>window.setZalnetAppThemePref('sync');
 const light=$('z-set-th-light'),dark=$('z-set-th-dark');
 for(const [btn,tip,symbol] of [[sync,'런처 또는 시스템 테마 따르기','link'],[light,'라이트 모드','sun'],[dark,'다크 모드','moon']]){
  btn.innerHTML=icon(symbol);hint(btn,tip);btn.classList.add('ux-mode')
 }
 row(themes,'테마',sync,light,dark).classList.add('ux-segment');
 const compact=$('z-set-den-comp'),standard=$('z-set-den-norm'),summary=$('z-set-sum-btn');
 row(themes,'표 간격',standard,compact).classList.add('ux-segment');
 summary.setAttribute('role','switch');summary.setAttribute('aria-label','상단 요약 카드 표시');
 summary.innerHTML='<span></span>';row(themes,'상단 요약 카드',summary);
 const brand=group(screen,'기본 정보');
 const date=$('header-last-updated-input');hint(date,'최종 작성일');row(brand,'최종 작성일',date);
 const catalog=group(products,'상품 정보');
 action(catalog,'z-set-open-vendor-dir','거래처 및 채널 관리','store');
 action(catalog,'z-set-open-cat-modal','카테고리 및 색상','palette');
 action(catalog,'z-set-open-spec-tpl','상품 등록 양식','clipboard-list');
 const stock=group(products,'재고 기준');
 const days=$('z-set-alert-days');hint(days,'재고 경고 기준 일수');
 row(stock,'재고 경고',days,make('span','','일 이하'));
 const data=group(files,'상품 및 발주 내역');
 action(data,'z-set-import-excel','상품 마스터 엑셀 업로드','file-arrow-up');
 action(data,'z-set-spec-excel','상품 제원 엑셀 다운로드','file-arrow-down');
 action(data,'z-set-po-history','발주 이력','clock-rotate-left');
 const examples=group(files,'엑셀 양식 다운로드');
 action(examples,'z-set-dl-stock-tpl','N배송 재고 양식','download');
 action(examples,'z-set-dl-buypo-tpl','매입 주문서 양식','download');
 const copies=group(backup,'데이터 백업');
 action(copies,'z-set-backup-save','백업 파일 저장','cloud-arrow-down');
 action(copies,'z-set-backup-load','백업 파일 불러오기','folder-open');
 const clear=group(backup,'데이터 초기화','ux-caution');
 for(const [id,scope] of [['open-reset-center','초기화 범위'],['reset-stock','재고 기본값'],['reset-sales','매출 자료']]){
  const reset=$('z-set-'+id);
  if(!reset)continue;
  const row=make('div','desk-reset-row','<span>'+scope+'</span>');
  row.append(reset);clear.append(row);
 }
 const oldCards=[...body.children];
 hidden.append(...oldCards);body.append(tabs,sections,hidden);
 modal.querySelector('.z-set-hdr h2').innerHTML=icon('sliders')+' 설정';
 const close=$('z-set-close');close.innerHTML=icon('xmark');hint(close,'설정 닫기');
 const reflect=()=>{
  const pref=root.dataset.zalnetPref||'sync';
  for(const [n,on] of [[sync,pref==='sync'],[light,pref==='light'],[dark,pref==='dark'],[standard,!root.classList.contains('z-lg-compact')],[compact,root.classList.contains('z-lg-compact')]]){
   n.setAttribute('aria-pressed',on)
  }
  summary.setAttribute('aria-checked',!root.classList.contains('z-lg-summary-hidden'));
  const isDark=root.classList.contains('theme-dark')||root.classList.contains('dark');
  const toggle=$('z-lg-theme-btn');
  toggle.setAttribute('aria-checked',isDark);toggle.setAttribute('role','switch');
  hint(toggle,isDark?'라이트 모드로 전환':'다크 모드로 전환')
 };
 select('display');reflect();
 new MutationObserver(reflect).observe(root,{attributes:true,attributeFilter:['class','data-zalnet-pref']});
 modal.addEventListener('click',()=>requestAnimationFrame(reflect));
 const tools=$('z-lg-tools-btn');
 tools.setAttribute('aria-haspopup','dialog');
 tools.addEventListener('click',()=>{
  reflect();const tab=tabs.querySelector('[aria-selected=true]');tab?.focus({preventScroll:true});
 });
 modal.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  const controls=[...modal.querySelectorAll('button:not(:disabled),input,select,[tabindex="0"]')].filter(n=>n.tabIndex>=0&&n.offsetWidth);
  if(!controls.length)return;
  if(e.shiftKey&&e.target===controls[0]){e.preventDefault();controls.at(-1).focus()}
  if(!e.shiftKey&&e.target===controls.at(-1)){e.preventDefault();controls[0].focus()}
 });
 close.addEventListener('click',()=>tools.focus({preventScroll:true}));
}
function deliveryPicker(){
 const panel=$('ndelivery-step1-panel');
 const hook=$('btn-toggle-ndelivery-step1');
 if(!panel||!hook)return;
 const button=make('button','ux-nd-pick');
 button.type='button';
 button.id='ux-pick-nd';
 button.setAttribute('aria-controls',panel.id);
 hook.after(button);
 function flip(show){
  isNDeliveryStep1Hidden=!show;
  panel.classList.toggle('hidden',!show);
  button.setAttribute('aria-expanded',String(show));
  button.innerHTML=show?icon('chevron-up')+' 선택창 닫기':icon('plus')+' 상품 선택';
 }
 button.addEventListener('click',()=>flip(panel.classList.contains('hidden')));
 window.uxDeliveryPicker=flip;
 flip(false);
}


function init(){
 if(root.hasAttribute('data-beurer-ux'))return;
 if(!$('mist-heading')||!$('z-set-reset-sales')||!$('ndelivery-unified-top-card')||!$('compare-search-input')?.closest('.v37-compare-search-left'))return;
 root.setAttribute('data-beurer-ux','pc');
 for(const build of [orderReset,categoryMotion,compareTools,stockTools,deliveryPicker,preferences])build();
 const q=document.querySelector('.mist-quick');q?.setAttribute('aria-haspopup','dialog');
 hint($('tab-btn-ndelivery'),'N배송 관리');
 hint($('tab-btn-compare'),'제품 비교');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.addEventListener('load',init);
for(const t of [80,350,850,1600])setTimeout(init,t);
})();



