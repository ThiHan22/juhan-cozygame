'use strict';

(() => {
  const byId=id=>document.getElementById(id);
  const category=byId('category');
  const status=byId('status');
  const gallery=byId('gallery');
  const template=byId('asset-card');
  const repairTemplate=byId('repair-card');
  const compareButton=byId('compare-repairs');
  let comparing=false;
  byId('layout-reference').href=VillageAssetRepairs.layout;
  const labels={validated:'Validated for staging',quarantined:'Quarantined',reference:'Source reference'};
  const categories=[...new Set(VillageAssetValidation.map(asset=>asset.category))].sort();
  category.add(new Option('All categories','all'));
  for(const name of categories) category.add(new Option(name,name));
  category.value='Buildings V2';
  byId('filters').addEventListener('submit',event=>event.preventDefault());

  function metadata(list,label,value) {
    const term=document.createElement('dt');
    term.textContent=label;
    const detail=document.createElement('dd');
    detail.textContent=value;
    list.append(term,detail);
  }

  function populateSprite(frame,{path,size,anchor,contacts}) {
    const img=frame.querySelector('img');
    const ground=frame.querySelector('.anchor');
    if(!size) { frame.hidden=true;return; }
    const [width,height]=size;
    frame.style.setProperty('--ratio',width+'/'+height);
    frame.style.setProperty('--preview-width',Math.min(225,156*width/height));
    img.width=width;
    img.height=height;
    frame.classList.add('is-pending');
    img.addEventListener('load',()=>{
      img.decode().then(()=>frame.classList.remove('is-pending'),unavailable);
    },{once:true});
    img.addEventListener('error',unavailable,{once:true});
    img.src=path;
    ground.hidden=!anchor;
    if(anchor) placeMarker(ground,anchor);
    for(const [label,point] of Object.entries(contacts??{})) {
      const marker=document.createElement('span');
      marker.className='anchor contact';
      marker.title=label;
      placeMarker(marker,point);
      frame.append(marker);
    }

    function unavailable() {
      frame.closest('.sprite-preview')?.replaceChildren('Preview unavailable');
    }

    function placeMarker(marker,[x,y]) {
      marker.style.setProperty('--anchor-x',x/width*100+'%');
      marker.style.setProperty('--anchor-y',y/height*100+'%');
    }
  }

  function repairCard(repair) {
    const copy=repairTemplate.content.cloneNode(true);
    const article=copy.querySelector('article');
    const staged=repair.status==='validated';
    article.dataset.status=repair.status;
    article.querySelector('h2').textContent=repair.id.split('/').at(-1).replaceAll('_',' ');
    article.querySelector('.asset-id').textContent=repair.id;
    const decision=article.querySelector('.decision');
    decision.textContent=staged?labels.validated:labels.quarantined+' · '+repair.issue;
    const reviewed={...repair.reviewed,path:SweetHomePackData.assets[repair.id]?.path??repair.reviewed.path};

    for(const [label,variant] of [['Previous',repair.previous],['Supplied V3',repair.candidate],
      [staged?'Reviewed V3':'Held V3 recut',reviewed]]) {
      const figure=document.createElement('figure');
      const drawing=template.content.querySelector('.sprite-preview').cloneNode(true);
      populateSprite(drawing.querySelector('.sprite-frame'),variant);
      const caption=document.createElement('figcaption');
      caption.textContent=label+' · '+variant.size.join(' × ')+' px';
      figure.append(drawing,caption);
      article.querySelector('.comparisons').append(figure);
    }
    for(const text of [repair.note,repair.provenance.method,'Ground anchor '+reviewed.anchor.join(', ')+' px',
      ...Object.entries(reviewed.contacts).map(([label,point])=>label+' '+point.join(', ')+' px'),
      repair.provenance.sourceSheet].filter(Boolean)) {
      const note=document.createElement('li');
      note.textContent=text;
      article.querySelector('ul').append(note);
    }
    return copy;
  }

  function card(asset) {
    const copy=template.content.cloneNode(true);
    const article=copy.querySelector('article');
    const frame=article.querySelector('.sprite-frame');
    const registered=SweetHomePackData.assets[asset.id];
    article.dataset.status=asset.status;
    article.querySelector('h2').textContent=asset.name??asset.name_mm??asset.name_my??asset.id.split('/').at(-1).replaceAll('_',' ');
    article.querySelector('.asset-id').textContent=asset.id;
    const dimensions=registered?.size??asset.size;
    const ground=registered?.anchor??asset.anchor;
    populateSprite(frame,{path:registered?.path??asset.source,size:dimensions,anchor:ground});

    const list=article.querySelector('dl');
    metadata(list,'Status',labels[asset.status]);
    metadata(list,'Dimensions',dimensions?dimensions.join(' × ')+' px':'Unavailable');
    metadata(list,'Ground anchor',ground?ground.join(', ')+' px':'None');
    if(asset.decodedBytes) metadata(list,'Decoded RGBA',(asset.decodedBytes/1048576).toFixed(2)+' MiB');
    if(asset.relativeHeight) metadata(list,'Relative height',asset.relativeHeight+'× player');
    const notes=article.querySelector('ul');
    for(const text of [asset.anchorSource,asset.role,asset.source,...asset.notes,
      ...(asset.duplicates??[]).map(path=>'Identical file: '+path),
      ...(asset.pixelMatches??[]).map(path=>'Identical decoded pixels: '+path)].filter(Boolean)) {
      const li=document.createElement('li');
      li.textContent=text;
      notes.append(li);
    }
    if(asset.issues?.length) {
      const issue=article.querySelector('.issue');
      issue.textContent=asset.issues.join(' ');
      issue.hidden=false;
    }
    return copy;
  }

  function render() {
    gallery.classList.toggle('repair-gallery',comparing);
    if(comparing) {
      const repairs=VillageAssetRepairs.items;
      byId('count').textContent=repairs.length+' replacement comparisons';
      gallery.replaceChildren(...repairs.map(repairCard));
      return;
    }
    const assets=VillageAssetValidation.filter(asset=>
      (category.value==='all'||asset.category===category.value)&&(status.value==='all'||asset.status===status.value));
    byId('count').textContent=assets.length===1?'1 asset':assets.length+' assets';
    gallery.replaceChildren(...assets.map(card));
  }

  compareButton.addEventListener('click',()=>{
    comparing=!comparing;
    compareButton.setAttribute('aria-pressed',String(comparing));
    byId('category-filter').hidden=comparing;
    byId('status-filter').hidden=comparing;
    render();
  });
  category.addEventListener('change',render);
  status.addEventListener('change',render);
  byId('background').addEventListener('change',event=>{gallery.dataset.background=event.target.value;});
  byId('anchors').addEventListener('change',event=>{gallery.dataset.anchors=String(event.target.checked);});
  render();
})();
