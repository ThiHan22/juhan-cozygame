'use strict';

const ConnectedStudio=(()=>{
  function attach({root,getDoc,change,zoom,drawGarden,drawHouse,report,hint,navigation,included,verify,snap}) {
    let panel,view='all',area='',pair='',mode='areas',boundary=null,portal=null,target=null,drag=null,hover=null;
    let checkedBoundary;
    const get=()=>getDoc().connected??VillageDocument.connected();
    const round=n=>Math.round(n*100)/100;
    const tiles=at=>VillageDocument.base.point(at);
    const project=(x,y)=>VillageDocument.project({x,y});
    const element=(tag,attributes={})=>Object.assign(document.createElement(tag),attributes);
    const labels=()=>({road:'Village Road',garden:'Farmyard',house:'My Home',
      ...Object.fromEntries(Object.entries(get().areas).map(([id,value])=>[id,value.name]))});
    function location(id,[x,y],inverse=false) {
      if(id==='garden'||id==='house') {
        const dx=VillageDocument.base.minX-WorldScenes.maps.garden.width-26,dy=15;
        const ox=id==='house'?dx+5:dx,oy=id==='house'?dy+3:dy;
        return inverse?[x-ox,y-oy]:[x+ox,y+oy];
      }
      return [x,y];
    }
    function zones() {
      const home=location('garden',[0,0]);
      return {road:VillageDocument.villageBox(getDoc().edges),garden:[...home,WorldScenes.maps.garden.width,WorldScenes.maps.garden.depth],
        house:[...location('house',[0,0]),House.width,House.depth],
        ...Object.fromEntries(Object.entries(get().areas).map(([id,entry])=>[id,entry.bounds]))};
    }
    const corners=([x,y,w,h])=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
    function extent(points) {
      const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
      const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
      return {x:x+w/2,y:y+h/2,width:w+200,height:h+170};
    }
    function updateView() {
      const shapes=zones();
      zoom(extent((view==='all'?Object.values(shapes):[shapes[view]??shapes.road]).flatMap(box=>corners(box).map(p=>project(...p)))));
    }
    function mutate(edit,name) {
      const next=structuredClone(getDoc());
      next.connected??=VillageDocument.connected();
      edit(next.connected);
      const problems=VillageDocument.schema(next);
      if(problems.length) throw Error(problems.join(' '));
      change(next,name);
    }
    function button(parent,label,run) {
      const node=element('button',{type:'button',textContent:label});
      node.onclick=async()=>{try {await run();} catch(error) {report(error);}};
      parent.append(node);
      return node;
    }
    function input(parent,caption,id,value,options) {
      const label=element('label',{className:'stack',textContent:caption});
      const node=element(options?'select':'input',{id});
      if(options) for(const [key,title] of options) node.add(new Option(title,key));
      node.value=value;
      label.append(node);parent.append(label);
      return node;
    }
    function numbers(value,n) {
      const result=value.trim().split(/[ ,]+/).map(Number);
      if(result.length!==n||!result.every(Number.isFinite)) throw Error('Enter '+n+' valid coordinates.');
      return result;
    }
    const colors=['#e8ca78','#8addd0','#f4a99a','#bfb4f4','#bade89'];
    const color=id=>colors[(Object.keys(zones()).indexOf(id)+colors.length)%colors.length];
    const note=(parent,value,className='hint')=>parent.append(element('p',{className,textContent:value}));
    function actions(parent) {
      const row=element('div',{className:'guided-actions'});
      parent.append(row);
      return row;
    }
    function primary(parent,label,run) {
      const node=button(parent,label,run);
      node.className='primary';
      return node;
    }
    function advanced(parent) {
      const node=element('details');
      node.append(element('summary',{textContent:'Advanced Settings'}));
      parent.append(node);
      return node;
    }
    function cancel(reset=false) {
      if(!boundary&&!portal) return false;
      boundary=portal=target=drag=hover=null;
      if(!reset) render();
      return true;
    }
    function render() {
      panel=root();
      panel.replaceChildren();
      const tabs=actions(panel);
      for(const [id,label] of [['areas','Manage Areas'],['portals','Connect Areas']]) {
        button(tabs,label,()=>{cancel(true);mode=id;render();}).setAttribute('aria-pressed',String(id===mode));
      }
      const names=labels();
      if(view!=='all'&&!zones()[view]) view='all';
      const v=input(panel,'Map view','connected-view',view,[['all','Entire World'],...Object.keys(zones()).map(id=>[id,names[id]])]);
      v.onchange=()=>{view=v.value;updateView();};
      if(mode==='areas') renderAreas();
      else renderPortals();
    }
    const startBoundary=(settings={})=>({name:'',vertices:[],closed:false,method:'pen',past:[],future:[],selected:-1,...settings});
    function updateBoundary(vertices,closed=boundary.closed,selected=-1) {
      boundary.past.push({vertices:boundary.vertices,closed:boundary.closed,selected:boundary.selected});
      boundary.future=[];
      Object.assign(boundary,{vertices,closed,selected});
      hover=null;
      render();
    }
    function history(redo=false) {
      if(!boundary) return false;
      const from=redo?boundary.future:boundary.past,to=redo?boundary.past:boundary.future;
      if(from.length) {
        to.push({vertices:boundary.vertices,closed:boundary.closed,selected:boundary.selected});
        Object.assign(boundary,from.pop());hover=null;render();
      }
      return true;
    }
    function closeBoundary() {
      if(!boundary||boundary.closed||boundary.vertices.length<3) return false;
      if(!VillageDocument.validPolygon(boundary.vertices)) {
        report(Error('Draw a simple boundary with at least three vertices. Avoid crossing edges and make it at least 8 × 8 tiles.'));
        return true;
      }
      updateBoundary(boundary.vertices,true);
      root().querySelector('#connected-area-name')?.focus();
      return true;
    }
    function deleteVertex() {
      if(!boundary||boundary.selected<0) return false;
      if(boundary.closed&&boundary.vertices.length<=3) {
        report(Error('A closed boundary needs at least three vertices.'));
        return true;
      }
      updateBoundary(boundary.vertices.filter((_,i)=>i!==boundary.selected));
      return true;
    }
    const sameTile=(id,point)=>VillageDocument.regionAtTile(get(),{x:point[0],y:point[1]})===id;
    function withBoundary(id,name) {
      const next=structuredClone(getDoc());
      next.connected??=VillageDocument.connected();
      const {vertices,parent}=boundary;
      next.connected.areas[id]={name,bounds:VillageDocument.polygonBounds(vertices),polygon:vertices,...(parent&&{parent})};
      if(parent) for(const pair of next.connected.pairs) {
        for(const side of ['a','b']) {
          const end=pair[side];
          if(end.area!==parent) continue;
          const moves=point=>VillageDocument.insidePolygon(vertices,{x:point[0],y:point[1]});
          if(moves(end.at)!==moves(end.arrival)) throw Error('This boundary separates the entrance and arrival for '+end.label+'. Move the boundary or adjust the portal.');
          if(moves(end.at)) end.area=id;
        }
        if(pair.a.area===pair.b.area) throw Error('This boundary puts both ends of an existing portal in the same area.');
      }
      return next;
    }
    function renderAreas() {
      const world=get(),record=world.areas[area];
      panel.append(element('h3',{textContent:boundary?
        boundary.id?'Edit area boundary':boundary.parent?'Split Area':'Create an area':'Manage Areas'}));
      if(boundary) {
        const label=boundary.closed?'Review boundary':boundary.method==='rectangle'?'Drag a rectangle':'Click to add vertices';
        note(panel,label,'guided-summary');
        hint(boundary.closed?'Drag handles to reshape. Click an edge to insert a point.':
          boundary.method==='rectangle'?'Drag across the map to draw a rectangle.':
          'Click to add points. Click the first point or press Enter to close the boundary.');
        const name=input(panel,'Area name','connected-area-name',boundary.name);
        name.maxLength=72;
        name.oninput=()=>{boundary.name=name.value;check();};
        const tools=actions(panel);
        for(const [method,caption] of [['pen','Pen Tool'],['rectangle','Rectangle']]) {
          const control=button(tools,caption,()=>{boundary.method=method;render();});
          control.setAttribute('aria-pressed',String(boundary.method===method));
          control.disabled=boundary.closed;
        }
        if(boundary.closed) {
          const objects=included(boundary.vertices),count=objects.length;
          note(panel,count+' '+(count===1?'item':'items')+' in the boundary','guided-summary');
          if(count) {
            const details=element('details',{open:true});
            details.append(element('summary',{textContent:'Review affected content'}));
            const list=element('ul');
            list.append(...objects.slice(0,12).map(textContent=>element('li',{textContent})));
            if(count>12) list.append(element('li',{textContent:'And '+(count-12)+' more'}));
            details.append(list);panel.append(details);
          }
          note(panel,boundary.parent?'The new area takes this territory. Objects retain their positions.':'Object positions stay fixed.');
        }
        const vertices=input(advanced(panel),'Boundary vertices (tile coordinates)','connected-area-vertices',JSON.stringify(boundary.vertices));
        vertices.onchange=()=>{
          try {
            const points=JSON.parse(vertices.value);
            if(!VillageDocument.validPolygon(points)) throw Error('Enter a valid, non-crossing polygon.');
            updateBoundary(points,true);
          } catch(error) {report(error);}
        };
        const invalid=boundaryProblems(boundary.vertices,boundary.closed);
        if(invalid.vertices.length||invalid.edges.length) note(panel,'Adjust the red vertices or edges on the map.','error');
        const warning=element('p',{className:'error'});
        warning.setAttribute('role','status');panel.append(warning);
        const row=actions(panel);
        if(!boundary.closed) primary(row,'Close Boundary',closeBoundary).disabled=boundary.vertices.length<3;
        const confirm=primary(row,boundary.id?'Apply boundary':boundary.parent?'Confirm Split':'Confirm Area',async()=>{
          const id=boundary.id||'area-'+crypto.randomUUID().slice(0,12);
          const next=withBoundary(id,name.value.trim()),snapshot=getDoc(),drawing=boundary;
          const problems=VillageDocument.schema(next);
          if(problems.length) throw Error(problems[0]);
          if(boundary.parent) {
            confirm.disabled=true;
            warning.textContent='Checking walkable ground and the remaining area…';
            try {
              const result=await verify(next);
              if(getDoc()!==snapshot||boundary!==drawing) return;
              const failures=result.errors.filter(error=>error!==name.value.trim()+' has no connection to Village Road.');
              if(failures.length) {warning.textContent=failures.slice(0,3).join(' ');return;}
            } finally {confirm.disabled=false;}
          }
          change(next,boundary.parent?'Area split saved. Connect the new area with a portal.':'Area boundary saved in the draft.');
          area=id;cancel();
        });
        confirm.hidden=!boundary.closed;
        function check() {
          if(!boundary.closed) return;
          try {warning.textContent=VillageDocument.schema(withBoundary(boundary.id||'area-preview',name.value.trim()||'New area'))[0]??'';}
          catch(error) {warning.textContent=error.message;}
          confirm.disabled=!name.value.trim()||!!warning.textContent;
        }
        check();
        if(boundary.closed) button(row,'Delete vertex',deleteVertex).disabled=boundary.selected<0||boundary.vertices.length<=3;
        button(row,'Undo point',()=>history()).disabled=!boundary.past.length;
        button(row,'Redo point',()=>history(true)).disabled=!boundary.future.length;
        if(boundary.closed) button(row,'Redraw',()=>updateBoundary([],false));
        button(row,'Cancel',()=>cancel());
        return;
      }
      hint('Select an area to focus it, or create one by drawing on the map.');
      primary(panel,'Create Area',()=>{boundary=startBoundary();view='all';updateView();render();});
      if(area==='road'||record) primary(panel,'Split Area',()=>{
        boundary=startBoundary({parent:area});view=area;updateView();render();
      });
      const list=element('ul',{className:'guided-list'});
      for(const [id,label] of Object.entries(labels()).filter(([id])=>id!=='house')) {
        const row=element('li');
        const node=button(row,label,()=>{area=id;view=id;updateView();render();});
        node.style.setProperty('--area-color',color(id));
        node.setAttribute('aria-pressed',String(id===area));
        list.append(row);
      }
      panel.append(list);
      if(!record) return;
      const row=actions(panel);
      const edit=()=>{boundary=startBoundary({id:area,name:record.name,parent:record.parent,
        vertices:structuredClone(VillageDocument.areaPolygon(record)),closed:true});render();};
      button(row,'Rename',()=>{edit();panel.querySelector('#connected-area-name').focus();});
      button(row,'Edit boundary',edit);
      button(row,'Delete area',()=>{
        if(VillageDocument.childrenOf(world,area).length||world.pairs.some(p=>[p.a.area,p.b.area].includes(area))||Object.values(world.assignments).includes(area)||
          getDoc().added.some(item=>VillageDocument.regionAt(getDoc(),item.patch.at)===area)||
          Object.values(getDoc().roads).concat(Object.values(getDoc().waterBodies??{})).some(feature=>VillageDocument.regionAt(getDoc(),feature.nodes[0])===area)) {
          throw Error('Remove links and move authored content before deleting an area.');
        }
        mutate(next=>{delete next.areas[area];},'Empty area deleted.');
        area='';view='all';render();updateView();
      }).className='danger';
      const assignment=advanced(panel);
      button(assignment,'Assign selected item',()=>{
        const key=document.querySelector('#find').value.replace(/^(npc|animal):/,'');
        if(!key||key.includes(':')) throw Error('Select a resident, animal, building or prop in Find a placed object.');
        mutate(next=>{next.assignments[key]=area;},'Area assignment saved. The object position stayed fixed.');
      });
      button(assignment,'Clear item assignment',()=>{
        const key=document.querySelector('#find').value.replace(/^(npc|animal):/,'');
        if(!key) throw Error('Select an object first.');
        mutate(next=>{delete next.assignments[key];},'Explicit assignment cleared.');
      });
    }
    function endpointProblem(end) {
      if(!end.at||!end.arrival) return 'Pick an entrance on the map.';
      const shape=zones()[end.area];
      const inside=([x,y])=>{
        if(!shape||!VillageDocument.containsTile(shape,{x,y},.01)) return false;
        if(end.area==='garden'||end.area==='house') return true;
        const [u,v]=location(end.area,[x,y],true);
        return sameTile(end.area,[u,v]);
      };
      const nav=navigation(end.area);
      if(!inside(location(end.area,end.at))||!inside(location(end.area,end.arrival))||
        !nav?.canStand(...end.at)||!nav.canStand(...end.arrival)||
        !nav.canInteract({x:end.arrival[0],y:end.arrival[1]},{x:end.at[0],y:end.at[1],reach:end.reach})) {
        return 'Choose clear ground within the area, with the arrival close to its entrance.';
      }
      if(!end.label.trim()||end.label.length>72) return 'Enter a button label of 1 to 72 characters in Advanced Settings.';
      if(!Number.isFinite(end.reach)||end.reach<.45||end.reach>3) return 'Set activation distance between 0.45 and 3 tiles.';
      const origin=end.area==='road'?WorldScenes.arrival('road','farmGate',null,nav):
        end.area==='garden'?WorldScenes.arrival('garden','roadGate',null,nav):
        end.area==='house'?WorldScenes.arrival('house','entry',null,nav):null;
      return origin&&nav.findPath(origin,{x:end.at[0],y:end.at[1]},null,{x:end.at[0],y:end.at[1],reach:end.reach})===null?
        'This entrance cannot be reached from the existing area entrance.':'';
    }
    function renderPortals() {
      const names=labels(),world=get();
      panel.append(element('h3',{textContent:'Connect Areas'}));
      if(!portal) {
        hint('Create a portal to join two entrances, one in each area.');
        primary(panel,'New Portal',()=>{
          const end=area=>({area,label:'',at:null,arrival:null,reach:1.15,facing:'se'});
          portal={step:0,a:end('road'),b:end('')};render();
        });
        const list=element('ul',{className:'guided-list'});
        for(const entry of world.pairs) {
          const row=element('li');
          button(row,names[entry.a.area]+' ↔ '+names[entry.b.area],()=>{
            portal={...structuredClone(entry),step:3};pair=entry.id;render();
          }).title=entry.a.label+' ↔ '+entry.b.label;
          list.append(row);
        }
        panel.append(list);
        return;
      }
      const steps=['Choose areas','Place source entrance','Place destination entrance','Review portal'];
      note(panel,'Step '+(portal.step+1)+' of 4 · '+steps[portal.step],'guided-summary');
      target=null;
      if(portal.step===0) {
        for(const [side,label] of [['a','Source area'],['b','Destination area']]) {
          const field=input(panel,label,'connected-'+side+'-area',portal[side].area,
            [['','Select an area'],...Object.entries(names)]);
          field.onchange=()=>{
            portal[side]={...portal[side],area:field.value,at:null,arrival:null};
            portal.a.label=names[portal.b.area]?('Go to '+names[portal.b.area]).slice(0,72):'';
            portal.b.label=names[portal.a.area]?('Go to '+names[portal.a.area]).slice(0,72):'';
            render();
          };
        }
        note(panel,'Choose two different areas for the two-way connection.');
        hint('Choose the source and destination areas in the Inspector.');
      } else if(portal.step<3) {
        const side=portal.step===1?'a':'b',end=portal[side];
        target={side,key:'at'};
        hint('Click walkable ground in '+names[end.area]+' to place its entrance.');
        note(panel,end.at?'Entrance placed. Click again to move it.':'Click the map to place the entrance in '+names[end.area]+'.');
        note(panel,end.at?endpointProblem(end)||'Arrival suggested on nearby walkable ground.':'A safe nearby arrival is suggested automatically.');
      } else {
        hint('Review both entrances and their arrivals on the map.');
        note(panel,names[portal.a.area]+' ↔ '+names[portal.b.area],'guided-summary');
        note(panel,'Circles mark entrances. Smaller green circles mark where players arrive.');
        for(const side of ['a','b']) {
          const end=portal[side],problem=endpointProblem(end);
          if(problem) note(panel,names[end.area]+' · '+problem,'error');
        }
      }
      if(portal.step>0) {
        const settings=advanced(panel);
        for(const side of portal.step===3?['a','b']:[portal.step===1?'a':'b']) {
          const end=portal[side],id='connected-'+side+'-';
          settings.append(element('h4',{textContent:names[end.area]}));
          for(const [label,key] of [['Button label','label'],['Entrance x, y (tiles)','at'],['Arrival x, y (tiles)','arrival'],['Activation distance (tiles)','reach'],['Arrival facing','facing']]) {
            const field=input(settings,label,id+key,Array.isArray(end[key])?end[key].join(', '):end[key]??'',
              key==='facing'?['ne','nw','se','sw'].map(value=>[value,value.toUpperCase()]):undefined);
            field.onchange=()=>{try {
              end[key]=key==='at'||key==='arrival'?numbers(field.value,2):key==='reach'?Number(field.value):field.value;
              render();panel.querySelector('details').open=true;
            } catch(error) {report(error);}};
          }
          button(settings,'Pick arrival on map',()=>{
            target={side,key:'arrival'};focus(end.area);hint('Click clear ground near the entrance in '+names[end.area]+'.');
          });
        }
      }
      const row=actions(panel);
      if(portal.step) button(row,'Back',()=>{portal.step--;if(portal.step) focus(portal[portal.step===1?'a':'b'].area);render();});
      if(portal.step<3) {
        primary(row,portal.step===2?'Preview':'Next',()=>{
          portal.step++;
          focus(portal.step===3?'all':portal[portal.step===1?'a':'b'].area);
          render();
        }).disabled=portal.step===0?!portal.a.area||!portal.b.area||portal.a.area===portal.b.area:
          !!endpointProblem(portal[portal.step===1?'a':'b']);
      } else {
        primary(row,portal.id?'Update Portal':'Create Portal',()=>{
          const {a,b,id=crypto.randomUUID()}=portal;
          mutate(next=>{
            const index=next.pairs.findIndex(entry=>entry.id===id);
            if(index<0) next.pairs.push({id,a,b});
            else next.pairs[index]={id,a,b};
          },'Two-way portal saved in the draft.');
          pair=id;cancel();
        }).disabled=!!(endpointProblem(portal.a)||endpointProblem(portal.b));
        if(portal.id) button(row,'Delete portal',()=>{
          mutate(next=>{next.pairs=next.pairs.filter(entry=>entry.id!==portal.id);},'Portal removed.');
          pair='';cancel();
        }).className='danger';
      }
      button(row,'Cancel',()=>cancel());
    }
    function focus(id) {
      view=id;
      updateView();
    }
    function boundaryProblems(vertices,closed) {
      const doc=getDoc();
      if(checkedBoundary?.doc===doc&&checkedBoundary.boundary===boundary&&
        checkedBoundary.vertices===vertices&&checkedBoundary.closed===closed) return checkedBoundary.result;
      const result=VillageDocument.boundaryIssues(doc,{id:boundary.id,parent:boundary.parent,vertices,closed});
      checkedBoundary={doc,boundary,vertices,closed,result};
      return result;
    }
    const tileAt=at=>{
      const source=get().areas[boundary?.parent];
      const edges=source?VillageDocument.areaPolygon(source):
        boundary?.parent==='road'?corners(VillageDocument.villageBox(getDoc().edges)):[];
      let distance=7/zoom.scale(),hit;
      for(let i=0;i<edges.length;i++) {
        const a=edges[i],b=edges[(i+1)%edges.length];
        const [x,y]=project(...a),[u,v]=project(...b),dx=u-x,dy=v-y;
        const t=Math.max(0,Math.min(1,((at[0]-x)*dx+(at[1]-y)*dy)/(dx*dx+dy*dy)));
        const gap=Math.hypot(at[0]-x-t*dx,at[1]-y-t*dy);
        if(gap<distance) {distance=gap;hit=a.map((value,j)=>value+(b[j]-value)*t);}
      }
      if(hit) return hit;
      const {x,y}=tiles(at);
      const precision=snap()?2:100;
      return [x,y].map(n=>Math.round(n*precision)/precision);
    };
    const vertexAt=at=>boundary.vertices.findIndex(([x,y])=>
      Math.hypot(...project(x,y).map((value,i)=>value-at[i]))<13/zoom.scale());
    function clickBoundary(at) {
      const index=vertexAt(at);
      if(!boundary.closed) {
        if(boundary.method!=='pen') return;
        if(index===0&&boundary.vertices.length>=3) closeBoundary();
        else {
          const point=tileAt(at);
          const previous=boundary.vertices.at(-1);
          if((!previous||Math.hypot(previous[0]-point[0],previous[1]-point[1])>=.1)&&boundary.vertices.length<64) {
            updateBoundary([...boundary.vertices,point],false);
          }
        }
        return;
      }
      if(index>=0) {boundary.selected=index;render();return;}
      const nodes=boundary.vertices.map(point=>project(...point));
      let closest=null;
      for(let i=0;i<nodes.length;i++) {
        const [x,y]=nodes[i],[u,v]=nodes[(i+1)%nodes.length],dx=u-x,dy=v-y;
        const t=((at[0]-x)*dx+(at[1]-y)*dy)/(dx*dx+dy*dy);
        if(t<=0||t>=1) continue;
        const point=[x+t*dx,y+t*dy],distance=Math.hypot(at[0]-point[0],at[1]-point[1]);
        if(distance<12/zoom.scale()&&(!closest||distance<closest.distance)) closest={i,point,distance};
      }
      if(closest&&nodes.length<64) {
        const next=[...boundary.vertices];
        next.splice(closest.i+1,0,tileAt(closest.point));
        updateBoundary(next,true,closest.i+1);
      }
    }
    function move(at) {
      hover=boundary&&!boundary.closed&&boundary.method==='pen'?at:null;
    }
    function click(at) {
      if(boundary) return clickBoundary(at);
      if(!target) return;
      const {side,key}=target,end=portal[side],point=tiles(at);
      const chosen=location(end.area,[point.x,point.y],true).map(round);
      const nav=navigation(end.area);
      const shape=zones()[end.area];
      if(!shape||!VillageDocument.containsTile(shape,point,.01)||!nav?.canStand(...chosen)) {
        report(Error('Choose walkable ground inside '+labels()[end.area]+'.'));
        hint('That spot is blocked or outside the area. Choose clear ground inside '+labels()[end.area]+'.');
        return;
      }
      const next={...end,[key]:chosen};
      if(key==='at') {
        const spot=[[.65,0],[-.65,0],[0,.65],[0,-.65],[0,0]].map(([x,y])=>[round(chosen[0]+x),round(chosen[1]+y)])
          .find(arrival=>!endpointProblem({...next,arrival}));
        next.arrival=spot??chosen;
      }
      const problem=endpointProblem(next);
      if(problem) {report(Error(problem));hint(problem);return;}
      portal[side]=next;render();
    }
    function pointer(start) {
      if(!boundary) return null;
      const {closed,vertices,method}=boundary;
      const index=closed?vertexAt(start):-1;
      if(index<0&&(closed||method!=='rectangle')) return null;
      const base=tileAt(start);
      return {move(at){
        const end=tileAt(at);
        if(index>=0) drag=vertices.map((point,i)=>i===index?end:point);
        else {
          const x=Math.min(base[0],end[0]),y=Math.min(base[1],end[1]);
          drag=corners([x,y,Math.abs(end[0]-base[0]),Math.abs(end[1]-base[1])]);
        }
      },finish(cancel){
        const next=drag;drag=null;
        if(cancel||!next||!boundary) return;
        updateBoundary(next,true,index);
        if(!boundary.name) panel.querySelector('#connected-area-name').focus();
      }};
    }
    function draw(ctx,frame,outline,mark) {
      const world=get(),names=labels(),visible=zones();
      if(view==='all'||view==='garden') {
        const garden=WorldScenes.maps.garden;
        const [x,y]=project(...location('garden',[0,0]));
        const dx=x-garden.view.x,dy=y-garden.view.y;
        const points=corners(visible.garden).map(p=>project(...p));
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(...points[0]);
        for(const point of points.slice(1)) ctx.lineTo(...point);
        ctx.closePath();
        ctx.clip();
        ctx.translate(dx,dy);
        drawGarden(ctx,{...frame,x:frame.x-dx,y:frame.y-dy});
        ctx.restore();
      }
      if(view==='house') {
        const [x,y]=project(...location('house',[0,0]));
        const dx=x-House.view.x,dy=y-House.view.y;
        ctx.save();ctx.translate(dx,dy);
        drawHouse(ctx,{...frame,x:frame.x-dx,y:frame.y-dy});
        ctx.restore();
      }
      for(const [id,bounds] of Object.entries(visible)) {
        if(id==='house'&&view==='all') continue;
        if(view!=='all'&&id!==view) continue;
        const vertices=world.areas[id]?VillageDocument.areaPolygon(world.areas[id]):corners(bounds);
        const points=vertices.map(point=>project(...point));
        outline([...points,points[0]],color(id),null,2);
        ctx.save();ctx.beginPath();
        for(const ring of [vertices,...VillageDocument.childrenOf(world,id).map(([,child])=>VillageDocument.areaPolygon(child))]) {
          const points=ring.map(p=>project(...p));ctx.moveTo(...points[0]);
          for(const point of points.slice(1)) ctx.lineTo(...point);
          ctx.closePath();
        }
        ctx.fillStyle=color(id)+(id===area?'34':'1b');ctx.fill('evenodd');ctx.restore();
        const [x,y]=project(bounds[0]+bounds[2]/2,bounds[1]+bounds[3]/2);
        ctx.save();
        ctx.font=(13/zoom.scale())+'px system-ui';
        ctx.textAlign='center';
        ctx.fillStyle='#fff6d0';
        ctx.strokeStyle='#385442';
        ctx.lineWidth=4/zoom.scale();
        ctx.strokeText(names[id],x,y);ctx.fillText(names[id],x,y);
        ctx.restore();

      }
      for(const entry of [...world.pairs,...(portal?.a.at&&portal?.b.at?[portal]:[])]) {
        const [a,b]=[entry.a,entry.b].map(end=>project(...location(end.area,end.at)));
        if(view==='all') outline([a,b],entry===portal||pair===entry.id?'#ffe89b':'#79d3ec',null,2);
        for(const [index,end] of [entry.a,entry.b].entries()) if(view==='all'||view===end.area) {
          const point=index===0?a:b,shade=index===0?'#76e9eb':'#f4ae85';
          mark(point,shade,6);
          mark(project(...location(end.area,end.arrival)),'#a8f19e',4);
          ctx.save();
          ctx.font=(12/zoom.scale())+'px system-ui';
          ctx.fillStyle='#fff5d7';ctx.strokeStyle='#263e33';ctx.lineWidth=4/zoom.scale();
          ctx.strokeText(end.label,point[0]+9/zoom.scale(),point[1]);
          ctx.fillText(end.label,point[0]+9/zoom.scale(),point[1]);
          ctx.restore();
        }
      }
      if(portal&&!(portal.a.at&&portal.b.at)) {
        const end=portal.a.at?portal.a:portal.b;
        if(end.at&&(view==='all'||view===end.area)) {
          mark(project(...location(end.area,end.at)),'#76e9eb',6);
          mark(project(...location(end.area,end.arrival)),'#a8f19e',4);
        }
      }
      const proposed=drag??boundary?.vertices;
      if(proposed?.length) {
        const points=proposed.map(point=>project(...point)),closed=!!drag||boundary.closed;
        outline(closed?[...points,points[0]]:hover?[...points,hover]:points,'#ffec95',
          points.length>=3?'#fff3a43a':null,2);
        const issues=boundaryProblems(proposed,closed);
        for(const i of issues.edges) outline([points[i],points[(i+1)%points.length]],'#b61e25',null,4);
        points.forEach((point,i)=>mark(point,issues.vertices.includes(i)||issues.edges.includes(i)||
          issues.edges.includes(i===0&&closed?points.length-1:i-1)?'#ff615c':
          i===boundary.selected?'#ffa36e':'#ffe093',i===0?7:5));
      }
    }
    return {render,draw,pointer,click,move,updateView,cancel,history,closeBoundary,deleteVertex};
  }
  return {attach};
})();
