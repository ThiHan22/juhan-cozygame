'use strict';

const CropArt = (() => {
  const illustrated=new Set(['tomato','chili','onion','cabbage','mung-bean','chickpea','peanut','sesame','paddy']);
  const stages={seed:'planted',sprout:'sprout',growing:'young',mature:'flower',harvestable:'ripe',harvested:'harvested'};
  function bed(ctx,point,width,crop,phase) {
    if(!illustrated.has(crop)||!stages[phase]) return false;
    const art=VisualPacks.get(`farming/crops/${crop.replaceAll('-','_')}_${stages[phase]}.png`);
    return !!art&&VisualPacks.draw(ctx,art,point.x,point.y,{scale:width/(art.bounds[2]-art.bounds[0])});
  }

  function build({ellipse,trace,bez,context}) {
    const specs={
      tomato:{seed:[2.6,1.15],height:27,spread:10,leaf:[-1,.57,1,.80,-1,1],leafShape:'round'},
      potato:{seed:[2.8,1.8],height:17,spread:13,leaf:[-1,.62,1,.82,-1,.95],leafShape:'round'},
      carrot:{seed:[1.55,.75],height:21,spread:7,leaf:[-1,.82,1,.90,-1,1],leafShape:'frond'},
      cucumber:{seed:[3.4,.95],height:26,spread:13,leaf:[-1,.48,1,.64,-1,.95],leafShape:'heart'},
      chili:{seed:[1.8,1.5],height:25,spread:8,leaf:[-1,.50,1,.77,-1,1],leafShape:'slim'},
      eggplant:{seed:[2,1.16],height:28,spread:12,leaf:[-1,.54,1,.72,-1,1],leafShape:'round'},
    };
    function produce(x,y,id,ripe=true,scale=1) {
      if(illustrated.has(id)&&ProductionArt.draw(context(),id,x,y+4*scale,17*scale)) return;
      if(Farm.special[id]) {
        ProductionArt.draw(context(),id==='paddy'?'paddySheaf':id,x,y+3*scale,17*scale);
        return;
      }
      const color=ripe?Farm.catalog[id].color:'#a4ad73';
      const q=(dx,dy)=>[x+dx*scale,y+dy*scale];
      const paint=(rx,ry,rotation=0)=>ellipse(x,y,rx*scale,ry*scale,color,'#785944',.78,rotation);
      if(id==='tomato') {
        paint(4.2,3.6);
        trace([q(-2.5,-2.7),q(0,-4.35),q(2.6,-2.75)],'#627b50',.92);
        ellipse(...q(-1.6,-.8),.95*scale,.64*scale,'#ffe1aa95',null);
      } else if(id==='potato') {
        paint(4.8,3.4,-.23);
        ellipse(...q(-1.7,-.6),.75*scale,.55*scale,'#8b6d4d',null);
        ellipse(...q(1.8,.8),.65*scale,.48*scale,'#8b6d4d',null);
      } else if(id==='carrot') {
        bez(`M${x-3*scale} ${y-3.2*scale} q${4*scale} ${-3*scale} ${6*scale} 0 q0 ${3*scale} ${-5.8*scale} ${8*scale}Z`,color,'#7f614a',.83);
        trace([q(-.6,-3.6),q(-2,-6.9),q(.4,-4.5),q(2.5,-6.7)],'#62804d',1.2);
        trace([q(-1.9,-.8),q(.6,-.2)],'#a06d51',.72);
      } else if(id==='cucumber') {
        paint(3.35,6.4,.54);
        trace([q(1.4,-4.4),q(-1.9,3.6)],'#bdd095',.76);
      } else if(id==='chili') {
        bez(`M${x-2*scale} ${y-4*scale} q${7*scale} ${1.2*scale} ${2*scale} ${7.2*scale} l${-4*scale} ${1.4*scale} q${3.2*scale} ${-3*scale} ${2*scale} ${-8.6*scale}Z`,color,'#7f5140',.82);
        trace([q(-1.5,-4),q(-.4,-5.8)],'#688052',1);
      } else {
        paint(3.9,5.2,-.28);
        trace([q(-2,-3),q(-.9,-5),q(1.9,-4)],'#718c60',1.05);
      }
    }
    function plant({x,y},id,phase,time,index) {
      const crop=Farm.catalog[id];
      if(Farm.special[id]&&phase!=='seed') {
        const art=id==='paddy'?(phase==='sprout'?'paddySprout':phase==='harvestable'?'paddyRipe':'paddyGrowing'):`${id}Plant`;
        const size={sprout:18,growing:26,mature:35,harvestable:42}[phase];
        ProductionArt.draw(context(),art,x,y,size,size);
        return;
      }
      const {seed,height,spread,leaf,leafShape}=specs[id]??specs.carrot;
      if(phase==='seed') {
        ellipse(x,y,...seed,crop.seed,'#79563e',.66,-.28);
        ellipse(x+3.5,y+1.45,seed[0]*.61,seed[1]*.64,crop.seed,'#8e6c4f',.55,.28);
        return;
      }
      const size=height*({sprout:.39,growing:.68,mature:.88,harvestable:1}[phase]);
      const width=spread*(phase==='sprout'?.62:1);
      const bend=Math.sin(time*.002+index)*1.25;
      bez(`M${x} ${y} Q${x-2} ${y-size*.55} ${x+bend} ${y-size}`,null,'#567145',1.32);
      for(let i=0;i<leaf.length;i+=2) {
        const side=leaf[i];
        const yy=y-size*leaf[i+1];
        const tip=x+width*side;
        const inward=x+side*width*.48;
        const cut=leafShape==='slim'?3:leafShape==='heart'?7:5;
        bez(`M${x} ${yy+2} Q${inward} ${yy-cut} ${tip} ${yy-4} Q${tip+side*1.2} ${yy+4} ${x} ${yy+2}Z`,
          crop.leaf,'#536b47',.77);
        if(leafShape==='frond') {
          trace([[inward,yy-.5],[tip,yy-6],[inward+side*2,yy-1],[tip+side*2,yy]],'#68834d',.8);
        } else if(phase!=='sprout') trace([[x+side*2,yy+1],[tip-side*2,yy-2]],'#bdc495',.63);
      }
      if(phase==='growing') ellipse(x+bend,y-size,2.2,1.4,id==='eggplant'?'#c79dbb':'#e9d59e','#916c55',.54);
      if(phase!=='mature'&&phase!=='harvestable') return;
      const ripe=phase==='harvestable';
      const positions=id==='potato'||id==='carrot'?[[-4,1],[5,2]]:[[-4,size*.37],[5,size*.58],[-5,size*.79]];
      for(const [dx,dy] of positions) produce(x+dx,y-dy,id,ripe,.88);
    }
    return {plant,produce};
  }
  return {build,bed};
})();
