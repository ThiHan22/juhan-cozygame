'use strict';

const ContextActions = (() => {
  const roles={juju:'Juju',thithi:'Thihan'};
  const houseCleaning=['broom','mop','cloth'];
  const itemIcons={bedmake:'bed',cook:'pot',fold:'folded',pillows:'folded','collect-clean-plates':'plates'};
  const kindIcons={
    pickup:'basket',storage:'basket',chest:'chest',fridge:'chest',wardrobe:'folded','plate-cupboard':'chest',
    'meal-table':'heart','meal-dishes':'plates',dispose:'bin',supplies:'seed',repair:'hammer',clothesline:'cloth',
    'seed-discovery':'seed',merchant:'cart','road-note':'lock',pet:'paw',landlord:'house',couple:'heart',
  };
  const debrisIcons={weeds:'seed',branch:'branch',stones:'stone'};
  const miniGames={dishes:'sink',laundry:'laundry',cook:'cook'};
  const stockedSeeds=farm=>Farm.seedOptions(farm).filter(([id])=>farm.seeds[id]>0);

  function forPlot(item,farm) {
    const plot=farm.plots[Farm.indexOf(item.id)];
    if(item.inspectPlot) return {id:'inspect-plot',icon:'inspect',label:'Inspect plot',tool:'inspect',category:'farm'};
    const step=Farm.plotAction(plot);
    const crop=plot.crop?Farm.catalog[plot.crop].name.toLowerCase():'';
    const labels={till:'Till the soil',plant:'Plant a seed',water:`Water ${crop}`,harvest:`Harvest ${crop}`};
    const icons={till:'hoe',plant:'seed',water:'water',harvest:'basket'};
    if(!step) return null;
    return {id:step.id,icon:icons[step.id],label:labels[step.id],tool:step.tool,role:'thithi',
      category:step.id==='water'?'water':'farm',pose:step.id,duration:620};
  }

  function resolve(item,farm) {
    const base={target:item.target??item.id,position:item,pose:item.pose,duration:item.ms,miniGame:miniGames[item.id]};
    if(item.kind==='plot') {
      const action=forPlot(item,farm);
      return action?{...base,...action}:null;
    }
    const pondTool={water:'water',fish:'rod'}[item.pondAction];
    const tool=pondTool??item.tool??(item.kind==='debris'?'hands':null);
    const role=item.kind==='seed-discovery'||item.pondAction==='fish'?'thithi':houseCleaning.includes(tool)?'juju':null;
    const icon=itemIcons[item.id]??item.symbol??debrisIcons[item.type]??kindIcons[item.kind]??tool??item.pose??'hands';
    const category=item.category==='trash'||item.kind==='dispose'?'trash':
      item.kind==='rest'||item.kind==='night'?'rest':
      item.kind==='meal-table'?'together':
      ['chest','fridge','wardrobe','plate-cupboard','storage'].includes(item.kind)?'storage':
      ['dishes','laundry'].includes(item.id)||item.kind==='pond'?'water':
      ['debris','supplies','seed-discovery'].includes(item.kind)?'farm':'activity';
    const label={water:'Collect water',fish:'Go fishing'}[item.pondAction]??item.label;
    return {...base,id:item.pondAction??item.id,icon,label,tool,role,category};
  }

  const owns=(tool,{tools,rod})=>tools.some(item=>item.id===tool)&&(tool!=='rod'||rod);
  function blocked(action,{person,tools,rod,farm}) {
    if(!action) return '';
    if(action.role&&action.role!==person.id) return `Switch to ${roles[action.role]} to ${action.label.toLowerCase()}.`;
    const {tool}=action;
    if(tool&&!owns(tool,{tools,rod})) {
      if(tool==='rod') return 'You need a fishing rod. Try looking inside the storage shed.';
      const name={broom:'a broom',mop:'a mop',sponge:'a sponge',soap:'laundry soap',cloth:'a cleaning cloth',
        hoe:'a hoe',seed:'seeds',water:'a watering can'}[tool]??'the right tool';
      return `You need ${name} for this action.`;
    }
    if(action.id==='plant'&&!stockedSeeds(farm).length) return 'You’re out of seeds. Look for the seed pouch or visit the storage shed.';
    if(action.id==='water'&&action.position.kind==='plot'&&!farm.water) return 'The watering can is empty. Refill it at the pond.';
    return '';
  }
  return {resolve,owns,blocked,stockedSeeds};
})();
