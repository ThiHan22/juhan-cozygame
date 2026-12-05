'use strict';

const FarmTerrain = (() => {
  const step=1.5;
  const limits={potato:8,carrot:8,tomato:8,cucumber:8,chili:8,paddy:8,peanut:8,chickpea:8,sesame:8};
  const obstacles={
    weeds:{name:'Weeds',tool:'sickle',icon:'sickle',energy:3,ms:840,material:'grass',count:1},
    grass:{name:'Tall grass',tool:'sickle',icon:'sickle',energy:3,ms:720,material:'grass',count:2},
    branch:{name:'Fallen branch',tool:'hands',icon:'branch',energy:2,ms:660,material:'wood',count:1},
    stones:{name:'Small rocks',tool:'hammer',icon:'hammer',energy:4,ms:990,material:'stone',count:2},
    stump:{name:'Tree stump',tool:'axe',icon:'axe',energy:6,ms:1190,material:'wood',count:3},
  };
  const cells={};
  let active;
  const hash=(x,y)=>((Math.imul(x+71,73856093)^Math.imul(y+49,19349663))>>>0)%101;
  const idAt=(x,y)=>`field-${Math.floor(x/step)}-${Math.floor(y/step)}`;
  const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.d&&a.y+a.d>b.y;
  const contains=(a,b)=>b.x>=a.x&&b.y>=a.y&&b.x+b.w<=a.x+a.w&&b.y+b.d<=a.y+a.d;

  function configure(zones,furniture,paths,project) {
    const blocked=furniture.map(o=>({x:o.x-.16,y:o.y-.16,w:o.w+.32,d:o.d+.32}));
    const trails=paths.flatMap(([points,width])=>points.slice(1).map(([x,y],i)=>{
      const a=project(...points[i]),b=project(x,y);
      return {a,dx:b.x-a.x,dy:b.y-a.y,radius:width/2+7};
    }));
    for(const zone of zones) {
      for(let row=Math.floor(zone.y/step);row<(zone.y+zone.d)/step;row++) {
        for(let col=Math.floor(zone.x/step);col<(zone.x+zone.w)/step;col++) {
          const bounds={x:col*step,y:row*step,w:step,d:step};
          if(!contains(zone,bounds)||blocked.some(box=>overlaps(box,bounds))) continue;
          const center={x:bounds.x+step/2,y:bounds.y+step/2};
          const corners=[[.13,.13],[1.37,.13],[.13,1.37],[1.37,1.37],[.75,.75]]
            .map(([dx,dy])=>project(bounds.x+dx,bounds.y+dy));
          if(trails.some(({a,dx,dy,radius})=>corners.some(point=>{
            const t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/(dx*dx+dy*dy)));
            return Math.hypot(point.x-a.x-dx*t,point.y-a.y-dy*t)<radius;
          }))) continue;
          const id=idAt(center.x,center.y);
          const value=hash(col,row);
          const cover=value<31?Object.keys(obstacles)[value%5]:null;
          const obstacle=cover?{
            id:`clear-${id}`,target:`ground-cover-${id}`,kind:'terrain-obstacle',tile:id,...center,reach:.98,bubble:31,
            touch:[{x:center.x-.38,y:center.y-.38,w:.76,d:.76,z:12}],label:`Clear ${obstacles[cover].name.toLowerCase()}`,
            symbol:obstacles[cover].icon,tool:obstacles[cover].tool,energy:obstacles[cover].energy,ms:obstacles[cover].ms,pose:'clear',
          }:null;
          const touch=[{x:bounds.x+.08,y:bounds.y+.08,w:step-.16,d:step-.16,z:0}];
          cells[id]={id,...bounds,center,zone:zone.id,cover,obstacle,
            target:{id,kind:'plot',...center,reach:1,bubble:26,touch,label:'Farm tile'}};
        }
      }
    }
    return Object.values(cells).filter(cell=>cell.obstacle).map(({id,center})=>({
      id:`ground-cover-${id}`,x:center.x-.24,y:center.y-.21,w:.48,d:.42,
      blocks:()=>!active?.[id]?.cleared,
    }));
  }

  const open=(terrain,id)=>Object.hasOwn(cells,id)&&(!cells[id].cover||terrain?.[id]?.cleared===true);
  const record=(terrain,id)=>Object.hasOwn(cells,id)?terrain?.[id]:undefined;
  const target=id=>cells[id]?.target;
  const targetAt=(x,y)=>cells[idAt(x,y)]??null;
  const entries=terrain=>Object.entries(terrain).filter(([,tile])=>tile.plot).map(([id,tile])=>[id,tile.plot]);
  const label=id=>id.split('-').slice(1).join(', ');

  function restore(raw,legacyPlots=[],version) {
    const terrain={};
    if(raw&&typeof raw==='object') {
      for(const [id,tile] of Object.entries(raw)) {
        if(!Object.hasOwn(cells,id)||!tile||typeof tile!=='object') continue;
        if(tile.plot?.soil==='tilled'&&(!cells[id].cover||tile.cleared===true)) {
          terrain[id]={cleared:tile.cleared===true,plot:Farm.restorePlot(tile.plot,version)};
          if(!terrain[id].plot.crop&&tile.plot.harvested===true) terrain[id].plot.harvested=true;
        } else if(tile.cleared===true) terrain[id]={cleared:true};
      }
      return terrain;
    }
    for(const [index,plot] of legacyPlots.entries()) {
      if(plot.soil!=='tilled') continue;
      const old=Farm.beds[index];
      const x=old.x+old.w/2,y=old.y+old.d/2;
      let closest=null,best=Infinity;
      for(const cell of Object.values(cells)) {
        if(terrain[cell.id]) continue;
        const distance=Math.hypot(cell.center.x-x,cell.center.y-y);
        if(distance>=best) continue;
        closest=cell;
        best=distance;
      }
      if(closest) terrain[closest.id]={cleared:true,plot:{...plot}};
    }
    return terrain;
  }

  function clear(terrain,id,tool,energy,deposit,reduction=0,fullMessage='Make space in the basket first.') {
    const cell=cells[id];
    if(!cell?.obstacle||terrain[id]?.cleared) return {ok:false,message:'This tile is already clear.'};
    const obstacle=obstacles[cell.cover];
    if(tool!==obstacle.tool) return {ok:false,message:'Equip the right tool for this obstacle.'};
    const cost=CharacterEnergy.farmCost(obstacle.energy,reduction);
    if(energy<cost) return {ok:false,message:'Rest before clearing this tile.'};
    if(!deposit(obstacle.material,obstacle.count)) return {ok:false,message:fullMessage};
    terrain[id]={cleared:true};
    return {ok:true,energy:cost,material:obstacle.material,count:obstacle.count};
  }

  function till(terrain,id,plot) {
    if(!open(terrain,id)||terrain[id]?.plot) return false;
    terrain[id]={...terrain[id],plot};
    return true;
  }

  function remove(terrain,id) {
    if(!open(terrain,id)||!terrain[id]?.plot||terrain[id].plot.crop) return false;
    terrain[id]={cleared:true};
    return true;
  }

  const use=terrain=>{active=terrain;};
  return {cells,limits,obstacles,configure,restore,open,record,target,targetAt,entries,label,clear,till,remove,use};
})();
