'use strict';

const StudioAreaEditor=(()=>{
  function attach({canvas,viewport,getArea,getDocument,getSession,change,message,point,getTool,verify}) {
    const el=id=>document.getElementById(id);
    const node=(tag,properties={})=>Object.assign(document.createElement(tag),properties);
    const idLabel=id=>id.replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
    const controls=el('area-tools');
    let items=new Map(),selection='',multi=new Set(),backdrop,preview=null,source='',pathIndex=0,groundBrush={surface:'grass',w:3,d:2};
    const area=()=>getArea();
    const zone=()=>AreaLayout.zone(area());
    const map=()=>WorldScenes.maps[zone()];
    const snap=n=>el('snap').checked?Math.round(n*2)/2:n;
    const center=item=>[item.x+item.w/2,item.y+item.d/2];
    const selected=()=>items.get(selection);
    let properties;
    const allowed=item=>AreaLayout.permissions(area(),item);
    function modify(label,callback) {
      const document=structuredClone(getDocument());
      callback(document);
      change(document,label);
    }
    function patch(document,id) {
      return document.added.find(entry=>entry.id===id)?.patch??(document.objects[id]??={});
    }
    function resetView() {
      viewport.setView(map().view);
      const rectangle=AreaLayout.bounds(area());
      if(rectangle) {
        const [x,y,w,d]=rectangle;
        viewport.frameRoom(House.roomFrame({x,y,w,d}));
      }
    }
    function rebuild({camera=false}={}) {
      const docs={...getSession().related,[area()]:getDocument()};
      if(zone()==='garden') {
        WorldScenes.applyStudioGarden(docs);
        HouseArt.refreshGardenDepth();
      } else {
        House.applyStudio(docs);
        HouseArt.refreshHouseDepth();
      }
      const newSource=JSON.stringify([zone(),docs.garden?.paths,docs.garden?.ground]);
      if(newSource!==source||!backdrop) { backdrop=HouseArt.backdrop(zone());source=newSource; }
      const portals=zone()==='garden'?WorldScenes.portals.garden.map(item=>({...item,studioPortal:true,w:0,d:0})):[];
      items=new Map([...map().furniture.filter(item=>area()==='house'||AreaLayout.owns(area(),item)),...portals].map(item=>[item.id,item]));
      if(!items.has(selection)||camera) selection='';
      multi=camera?new Set():new Set([...multi].filter(id=>items.has(id)));
      if(camera) resetView();
      el('map-size').textContent=map().width+' × '+map().depth+' tiles · '+AreaLayout.names[area()];
      el('find').replaceChildren(new Option('Choose an object',''),...[...items].map(([id,item])=>new Option(item.label??idLabel(id),id)));
      el('find').value=selection;
      inspector();
      areaControls();
    }
    function choose(id,focus=false,extend=false) {
      if(properties?.pending()) {
        el('find').value=selection;
        message('Apply the Inspector properties or save the draft before continuing.',true);
        return false;
      }
      if(!extend) multi.clear();
      else if(id) {
        if(!multi.size&&selection) multi.add(selection);
        if(multi.has(id)) multi.delete(id);
        else multi.add(id);
      }
      selection=extend&&multi.size?[...multi].at(-1):id;
      if(focus&&items.has(id)) {
        const target=map().project(...center(items.get(id)),18);
        if(area()==='house'||zone()==='garden') viewport.focus(target);
      }
      el('find').value=id;
      inspector();
    }
    async function move(item,at,scale,{fromInspector=false}={}) {
      const document=getDocument(),next=structuredClone(document);
      const critical=item.studioPortal||allowed(item).critical;
      if(critical&&!confirm('Apply this change to '+(item.label??idLabel(item.id))+' in the current draft?')) return false;
      if(item.studioPortal) next.portals[item.id]=at;
      else Object.assign(patch(next,item.id),{at},scale===undefined?{}:{scale});
      if(critical) {
        message('Checking routes before applying this change…');
        const result=await verify(next);
        if(!result.ok) throw Error(result.errors.join(' '));
        if(getDocument()!==document) throw Error('The draft changed during validation. Apply the edit again.');
      }
      change(next,item.studioPortal?'Portal interaction moved.':'Object properties applied.',{fromInspector});
    }
    const sceneScale=item=>getDocument().objects[item.id]?.scale??getDocument().added.find(entry=>entry.id===item.id)?.patch.scale??1;
    function field(form,label,name,value,step) {
      const row=node('label',{className:'stack',textContent:label});
      const input=node('input',{type:'number',name,value,step});
      row.append(input);form.append(row);
      return input;
    }
    function controlButton(root,label,action) {
      const button=node('button',{type:'button',textContent:label});
      button.onclick=async()=>{try {await action();} catch(error) {message(error.message,true);}};
      root.append(button);
      return button;
    }
    function orientation(items) {
      return StudioPanels.orientation(items,reset=>{
        try {
          modify(reset?'Original orientation restored.':'Horizontal orientation updated.',doc=>{
            for(const item of items) {
              const edit=patch(doc,item.id);
              if(reset||item.flipX) delete edit.flipX;
              else edit.flipX=true;
            }
          });
        } catch(error) {message(error.message,true);}
      });
    }
    function inspector() {
      properties=null;
      const pane=el('selection'),item=selected();
      pane.replaceChildren();
      if(multi.size>1) {
        const objects=[...multi].map(id=>items.get(id));
        pane.append(node('h3',{textContent:objects.length+' objects selected'}));
        if(objects.every(item=>allowed(item).flip)) pane.append(orientation(objects));
        else pane.append(node('p',{className:'hint',textContent:'Select compatible objects to flip this group.'}));
        return;
      }
      if(!item) {
        pane.textContent=area()==='house'?'Choose a room to edit furniture. My Home controls apply house-wide.':'Select an object on the map or in the list.';
        return;
      }
      pane.append(node('h3',{textContent:item.label??idLabel(item.id)}),node('p',{className:'asset-id',textContent:item.id}));
      if(item.species==='padauk'||item.asset==='village-final/nature/padauk_bloom') {
        pane.append(node('p',{className:'hint',textContent:'Rocks and ground cover are part of the Padauk PNG.'}),
          node('a',{textContent:'Original transparent PNG',target:'_blank',rel:'noopener',
            href:'/assets/packs/village-final/nature-review/padauk_bloom.png'}));
      }
      const access=allowed(item);
      if(!access.movable&&!item.studioPortal) {
        pane.append(node('p',{className:'hint',textContent:item.type==='plot'?
          'Cultivated plots are controlled by the player’s save.':
          'This object has fixed gameplay or structural anchors.'}));
        return;
      }
      if(access.critical||item.studioPortal) pane.append(node('p',{className:'hint',textContent:'Gameplay object. Changes require confirmation and validation.'}));
      const form=node('form'),grid=node('div',{className:'field-grid'});
      const [x,y]=center(item).map(value=>Math.round(value*1000)/1000);
      const xInput=field(grid,'Center X','x',x,'any'),yInput=field(grid,'Center Y','y',y,'any');
      const scale=access.scale?field(grid,'Uniform scale','scale',sceneScale(item),.01):null;
      if(scale) {scale.min=.25;scale.max=3;}
      form.append(grid,node('button',{className:'primary',type:'submit',textContent:'Apply properties'}));
      const fields=[xInput,yInput,...(scale?[scale]:[])];
      const initial=fields.map(input=>input.value);
      for(const input of fields) input.required=true;
      const pending=()=>fields.some((input,i)=>input.value!==initial[i]);
      const apply=()=>{
        if(!pending()) return;
        if(!form.reportValidity()) throw Error('Correct the highlighted Inspector field and try again.');
        return move(item,[xInput.valueAsNumber,yInput.valueAsNumber],scale?.valueAsNumber,{fromInspector:true});
      };
      properties={pending,apply};
      form.onsubmit=async event=>{
        event.preventDefault();
        try {await apply();} catch(error) {message(error.message,true);}
      };
      pane.append(form);
      const actions=node('div',{className:'visual-actions'});
      if(access.scale) controlButton(actions,'Reset scale',()=>move(item,center(item),1));
      if(access.flip) actions.append(orientation([item]));
      if(access.remove) controlButton(actions,'Remove',remove);
      if(duplicateAsset(item)) controlButton(actions,'Duplicate',duplicate);
      const candidates=zone()==='garden'?AreaLayout.exteriorLibrary().filter(asset=>AreaLayout.artCompatible(area(),item,asset)&&asset!==item.asset&&asset!==item.replacement):[];
      if(candidates.length) {
        const replace=node('select',{ariaLabel:'Replacement asset'});
        replace.append(...candidates.map(id=>new Option(idLabel(id.split('/').at(-1).replaceAll('_','-')),id)));
        actions.append(replace);
        controlButton(actions,'Replace Asset',()=>{
          if(!confirm('Replace '+idLabel(item.id)+' with '+replace.selectedOptions[0].textContent+'?')) return;
          modify('Artwork replaced.',doc=>{patch(doc,item.id).replacement=replace.value;});
        });
      }
      pane.append(actions);
    }
    function areaControls() {
      controls.replaceChildren();
      const lighting=node('div',{className:'field-grid'});
      const intensity=field(lighting,'Lamp intensity','intensity',getDocument().light??1,.05);
      intensity.min=0;intensity.max=1.5;
      intensity.onchange=()=>modify('Lamp intensity saved to draft.',doc=>{doc.light=intensity.valueAsNumber;});
      controls.append(lighting);
      if(zone()!=='garden') return;
      const heading=node('h3',{textContent:'Farmyard paths'});
      const option=node('select',{ariaLabel:'Farmyard path'});
      option.append(...WorldScenes.layout.garden.paths.map((_,i)=>new Option('Path '+(i+1),i)));
      option.value=pathIndex;
      option.onchange=()=>{pathIndex=Number(option.value);areaControls();};
      const [points,width]=WorldScenes.layout.garden.paths[pathIndex];
      const pathWidth=field(controls,'Path width','pathWidth',width,1);
      pathWidth.min=12;pathWidth.max=75;
      pathWidth.onchange=()=>setPath(points,pathWidth.valueAsNumber);
      const data=node('textarea',{rows:3,value:points.map(p=>p.join(', ')).join('\n'),ariaLabel:'Farmyard path control points'});
      const apply=controlButton(controls,'Apply path points',()=>{
        const points=data.value.trim().split(/\n+/).map(line=>line.split(',').map(Number));
        setPath(points,pathWidth.valueAsNumber);
      });
      controls.prepend(heading,option);
      controls.insertBefore(data,apply);
      controls.append(node('p',{className:'hint',textContent:'Path points use logical X, Y pairs.'}));
      controls.append(node('h3',{textContent:'Surface patches'}));
      const surface=node('select',{ariaLabel:'Ground surface'});
      surface.append(new Option('Grass','grass'),new Option('Dirt','dirt'));
      surface.value=groundBrush.surface;
      surface.onchange=()=>{groundBrush.surface=surface.value;};
      controls.append(surface);
      const patchSize=node('div',{className:'field-grid'});
      for(const [key,label] of [['w','Patch width'],['d','Patch depth']]) {
        const input=field(patchSize,label,key,groundBrush[key],.25);
        input.min=.5;input.max=10;
        input.onchange=()=>{groundBrush[key]=input.valueAsNumber;};
      }
      controls.append(patchSize);
      controlButton(controls,'Remove last patch',()=>{
        if(getDocument().ground?.length) modify('Last surface patch removed.',doc=>{doc.ground.pop();});
      });
      controls.append(node('p',{className:'hint',textContent:'Use Terrain and click the map to paint. Visual surfaces preserve crop tiles and collision.'}));
    }
    function setPath(nodes,width) {
      try {modify('Farmyard path updated.',doc=>{doc.paths[pathIndex]={nodes,width};});}
      catch(error) {message(error.message,true);}
    }
    const xy=item=>map().project(...center(item));
    function shape(item) {
      const {x,y,w,d}=item,project=map().project;
      const points=[[x,y],[x+w,y],[x+w,y+d],[x,y+d]].map(point=>project(...point));
      const art=zone()==='garden'&&item.type!=='plot'&&item.type!=='cottage'?VillageArt.paintedBounds(project,item):null;
      if(art) return {x:art.x+44,y:art.y+44,right:art.x+art.width-44,bottom:art.y+art.height-44};
      const origin=xy(item),height=item.studioPortal?26:item.type==='plot'?3:42;
      return {x:Math.min(origin.x-12,...points.map(point=>point.x)),y:origin.y-height,
        right:Math.max(origin.x+12,...points.map(point=>point.x)),bottom:Math.max(origin.y+9,...points.map(point=>point.y))};
    }
    function corners(item) {
      const {x,y,right,bottom}=shape(item);
      return [{x,y},{x:right,y},{x,y:bottom},{x:right,y:bottom}];
    }
    function hit(position) {
      const [x,y]=position;
      const sorted=[...items.values()].sort((a,b)=>xy(b).y-xy(a).y);
      return sorted.find(item=>{
        const box=shape(item);
        return x>=box.x&&x<=box.right&&y>=box.y&&y<=box.bottom;
      });
    }
    function click(where,extend=false) {
      if(getTool()==='place'&&sourceAsset) return place(sourceAsset,where);
      if(getTool()==='terrain'&&zone()==='garden') {
        const {x,y}=map().unproject(...where);
        return modify('Surface patch placed.',doc=>{(doc.ground??=[]).push({...groundBrush,at:[snap(x),snap(y)]});});
      }
      if(getTool()==='select') choose(hit(where)?.id??'',false,extend);
    }
    function drag(event) {
      if(getTool()!=='select') return null;
      const start=point(event),item=selected();
      const resizing=item&&allowed(item).scale&&corners(item).some(corner=>Math.hypot(corner.x-start[0],corner.y-start[1])<11/viewport.scale());
      const target=resizing?item:hit(start);
      if(!target||!target.studioPortal&&!allowed(target).movable) return null;
      const position=xy(target),initial=center(target);
      let result=null;
      return {move(event) {
        if(selection!==target.id) choose(target.id);
        const end=point(event);
        if(resizing) {
          const before=Math.hypot(start[0]-position.x,start[1]-position.y);
          const after=Math.hypot(end[0]-position.x,end[1]-position.y);
          result={at:initial,scale:Math.max(.25,Math.min(3,Math.round(sceneScale(target)*after/Math.max(1,before)*100)/100))};
        } else {
          const current=map().unproject(position.x+end[0]-start[0],position.y+end[1]-start[1]);
          result={at:[current.x,current.y].map(n=>snap(Math.round(n*100)/100))};
        }
        preview={...result,item:target};
      },async finish(cancel) {
        preview=null;
        if(!cancel&&result) {
          try {await move(target,result.at,result.scale);} catch(error) {message(error.message,true);}
        }
      }};
    }
    let sourceAsset=null;
    function selectAsset(asset) {sourceAsset=asset;}
    function place(asset,where,flipX=false) {
      const {x,y}=map().unproject(...where);
      const id='studio-'+crypto.randomUUID();
      modify('Object placed.',doc=>{doc.added.push({id,asset,patch:{at:[snap(x),snap(y)],...(flipX?{flipX}: {})}});});
      choose(id);
    }
    function remove() {
      const item=selected();
      if(!item||!allowed(item).remove) return message('This object is protected.',true);
      modify('Object removed.',doc=>{
        if(doc.added.some(entry=>entry.id===item.id)) doc.added=doc.added.filter(entry=>entry.id!==item.id);
        else patch(doc,item.id).deleted=true;
      });
    }
    const duplicateAsset=item=>item&&allowed(item).remove&&(item.asset??(zone()==='house'&&AreaLayout.asset(area(),item.type)?item.type:null));
    function duplicate() {
      const item=selected(),asset=duplicateAsset(item);
      if(!asset) return message('Select a compatible decorative object to duplicate.',true);
      const point=map().project(item.x+item.w/2+.8,item.y+item.d/2+.8);
      place(asset,[point.x,point.y],item.flipX);
    }
    function draw(ctx,state,frame,now,look,environment,background,forest,anchors) {
      const chapter=zone();
      HouseArt.frameBase(ctx,chapter,frame,backdrop,background,forest,undefined,anchors);
      HouseArt.dynamic(ctx,{...state,worldFrame:frame,lamps:look.lamps>.37,lighting:look,environment,environmentGlobal:true},
        [],null,[],now,chapter,look.lamps,matchMedia('(prefers-reduced-motion: reduce)').matches?0:now);
      if(multi.size>1) {
        ctx.save();
        ctx.strokeStyle='#ffe6a2';
        ctx.lineWidth=2/viewport.scale();
        for(const id of multi) {
          const {x,y,right,bottom}=shape(items.get(id));
          ctx.strokeRect(x,y,right-x,bottom-y);
        }
        ctx.restore();
        return;
      }
      const item=selected();
      if(!item) return;
      const {x,y,right,bottom}=shape(item);
      const origin=xy(item);
      const target=preview?map().project(...preview.at):origin;
      const factor=preview?.scale!=null?preview.scale/sceneScale(item):1;
      ctx.save();
      ctx.translate(target.x,target.y);
      ctx.scale(factor,factor);
      ctx.translate(-origin.x,-origin.y);
      ctx.strokeStyle='#ffe6a2';
      ctx.lineWidth=2/viewport.scale()/factor;
      ctx.strokeRect(x,y,right-x,bottom-y);
      if(allowed(item).scale) {
        ctx.fillStyle='#fff5cf';
        const size=8/viewport.scale()/factor;
        for(const p of corners(item)) ctx.fillRect(p.x-size/2,p.y-size/2,size,size);
      }
      ctx.restore();
    }
    return {rebuild,resetView,choose,click,drag,selectAsset,place,remove,duplicate,draw,properties:()=>properties};
  }
  return {attach};
})();
