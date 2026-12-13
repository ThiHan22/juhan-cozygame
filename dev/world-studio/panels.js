'use strict';

const StudioPanels = (() => {
  const key='sweet-home-studio-panels-v1';
  function attach() {
    const panels=['library','inspector'].map(id=>({
      id,panel:document.getElementById(id+'-panel'),toggle:document.getElementById('toggle-'+id),
    }));
    const workspace=document.querySelector('.workspace');
    const expand=document.getElementById('expand-canvas');
    let open={library:true,inspector:true},expanded=false;
    try {
      const preferences=JSON.parse(localStorage.getItem(key));
      for(const {id} of panels) if(typeof preferences?.[id]==='boolean') open[id]=preferences[id];
    } catch { /* The controls still work when browser storage is unavailable. */ }
    function update() {
      for(const {id,panel,toggle} of panels) {
        const shown=open[id]&&!expanded;
        panel.hidden=!shown;
        workspace.classList.toggle('hide-'+id,!shown);
        toggle.setAttribute('aria-expanded',String(shown));
      }
      expand.setAttribute('aria-pressed',String(expanded));
      expand.textContent=expanded?'Exit expanded canvas':'Expand canvas';
    }
    function toggleExpanded() {expanded=!expanded;update();}
    for(const {id,toggle} of panels) toggle.addEventListener('click',()=>{
      if(expanded) {expanded=false;open[id]=true;}
      else open[id]=!open[id];
      try {localStorage.setItem(key,JSON.stringify(open));} catch { /* Use this tab's layout. */ }
      update();
    });
    expand.addEventListener('click',toggleExpanded);
    update();
    return {toggleExpanded,expanded:()=>expanded};
  }
  function orientation(items,apply) {
    const row=document.createElement('div');
    row.className='visual-actions';
    const mirrored=items.every(item=>item.flipX);
    for(const [label,reset] of [['Flip Horizontal',false],['Reset orientation',true]]) {
      const button=document.createElement('button');
      button.type='button';
      button.textContent=label;
      if(reset) button.disabled=!items.some(item=>item.flipX);
      else button.setAttribute('aria-pressed',String(mirrored));
      button.onclick=()=>apply(reset);
      row.append(button);
    }
    return row;
  }
  return {attach,orientation};
})();
