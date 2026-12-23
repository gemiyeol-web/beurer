(() => {
  const root=document.documentElement;
  const $=s=>document.querySelector(s);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const icons={
    sync:'<rect x="2" y="3" width="20" height="14" rx="2.7"/><path d="M12 17v4m-4 0h8"/>',
    light:'<circle cx="12" cy="12" r="4.2"/><path d="M12 1.5v2M12 20.5v2M1.5 12h2m17 0h2M4.5 4.5l1.4 1.4m12.2 12.2 1.4 1.4m0-15-1.4 1.4M5.9 18.1l-1.4 1.4"/>',
    dark:'<path d="M20.8 14.2A9.5 9.5 0 0 1 9.7 3a9.2 9.2 0 1 0 11.1 11.2Z"/>'
  };
  const labels={sync:'런처 또는 시스템 테마 연동',light:'라이트 모드',dark:'다크 모드'};
  function mountTheme(sales) {
    const host=sales?$('#zalnet-theme-switch'):document.createElement('div');
    if(!sales){
      host.id='bd-theme-switch';
      $('#z-lg-rail-foot').append(host);
    }
    host.setAttribute('role','group');
    host.setAttribute('aria-label','화면 모드');
    host.classList.add('ld-theme');
    host.removeAttribute('title');
    for (const pref of Object.keys(icons)){
      const b=sales?host.querySelector('[data-theme-pref='+pref+']'):document.createElement('button');
      if(!sales){
        b.type='button';
        b.className='zalnet-theme-opt';
        b.dataset.themePref=pref;
        b.addEventListener('click',()=>window.setZalnetAppThemePref(pref));
        host.append(b);
      }
      b.title=labels[pref];
      b.setAttribute('aria-label',b.title);
      b.innerHTML='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[pref]+'</svg>';
    }
    const sync=()=>{
      const pref=root.dataset.zalnetPref || 'sync';
      for (const b of host.querySelectorAll('button')) {
        const selected=b.dataset.themePref===pref;
        b.classList.toggle('is-active',selected);
        b.setAttribute('aria-pressed',String(selected));
      }
    };
    new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-zalnet-pref']});
    sync();
    host.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();
      const keys=Array.from(host.querySelectorAll('button'));
      const k=(keys.indexOf(document.activeElement)+(/Left|Up/.test(e.key)?2:1))%3;
      keys[k].focus();keys[k].click();
    });
    return host;
  }
  // Keep the same lens across updates so CSS can retarget its current position.
  const tracks=new Map();
  const resize=new ResizeObserver(entries=>{
    for(const {target} of entries) tracks.get(target)?.schedule();
  });
  function bind(node,key,selector,kind,selected) {
    if(!node || tracks.has(node)) return;
    node.dataset.lens=kind;
    let frame=0;
    let last='';
    const align=()=>{
      frame=0;
      if(!node.isConnected || !node.offsetWidth) return;
      const target=[...node.children].find(el=>el.matches(selector)&&el.offsetWidth&&!el.disabled&&selected(el));
      if(!target){
        node.removeAttribute('data-shine');
        return;
      }
      const values=[target.offsetLeft,target.offsetTop,target.offsetWidth,target.offsetHeight];
      const signature=values.join();
      node.setAttribute('data-shine','');
      if(last===signature) return;
      last=signature;
      ['x','y','w','h'].forEach((axis,i)=>node.style.setProperty('--lens-'+axis,values[i]+'px'));
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(align)};
    tracks.set(node,{align:schedule,schedule});
    node.addEventListener('click',schedule);
    resize.observe(node);
    align();
  }
  function start(){
    const sales=!!$('#sales-navigation');
    if(!sales&&!$('#z-lg-rail-foot'))return;
    const toggle=mountTheme(sales);
    const pressed=b=>b.getAttribute('aria-pressed')==='true';
    bind(toggle,'theme','button','theme',pressed);
    const never=()=>false;
    const on=b=>b.matches('.bg-blue-600,.bg-indigo-600,.btn-primary');
    function update(){
      for(const [n,t] of tracks){
        if(!n.isConnected){resize.unobserve(n);tracks.delete(n);continue}
        t.align();
      }
      if(!sales)return;
      const attach=(selector,key,kind,isActive=never)=>{
        const parents=new Set([...document.querySelectorAll(selector)].map(b=>b.parentElement));
        let i=0;for(const n of parents)bind(n,key+(i++),selector,kind,isActive);
      };
      attach('.carryover-mode-btn','carry','over',b=>b.dataset.cmode===STATE.carryoverMode);
      attach('.gran-mode-btn','gran','segment',on);
      attach('.abc-filter-btn','abc','segment',on);
      attach('#btnTrendModeNet,#btnTrendModeAll,#btnTrendModeRet','trend','segment',on);
      attach('.goal-unit-btn','unit','segment',on);
      attach('.goal-grp-btn:not(.gc-mini)','group','segment',on);
      attach('.gc-mini','gauge','card',pressed);
      attach('.goal-strap-seg','period','card',b=>b.classList.contains('ring-2'));
      attach('#groupSummaryBar>.group-filter-card','category','card',b=>b.getAttribute('data-group')===STATE.selectedGroup);
    }
    let pending=0;
    const refresh=()=>{if(!pending)pending=requestAnimationFrame(()=>{pending=0;update()})};
    const obs=new MutationObserver(refresh);
    if(sales){
      for(const el of document.querySelectorAll('main,body>header,#productDetailModal,#chartExpandModal')){
        obs.observe(el,{childList:true,subtree:true});
      }
    }
    obs.observe(root,{attributes:true,attributeFilter:['class','data-zalnet-pref']});
    window.addEventListener('click',refresh,true);
    document.fonts.ready.then(refresh);
    update();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>requestAnimationFrame(start),{once:true});
  else requestAnimationFrame(start);
})();

