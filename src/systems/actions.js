'use strict';

const ContextActions = (() => {
  const roles={juju:'Juju',thithi:'Thihan'};
  const permissions={
    clean:['juju'], plates:['juju'], laundry:['juju'], organize:['juju'], cook:['juju'],
    till:['thithi'], plant:['thithi'], harvest:['thithi'], water:['juju','thithi'],
    fish:['thithi'], repair:['thithi'], clear:['thithi'], woodcut:['thithi'],
  };
  const allowed=(actor,ability)=>!permissions[ability]||permissions[ability].includes(actor);
  const toolAbilities={broom:'clean',mop:'clean',cloth:'clean',sponge:'plates',soap:'laundry',hoe:'till',seed:'plant',rod:'fish'};
  const canEquip=(owner,tool,dynamic=false)=>dynamic&&['hoe','seed'].includes(tool)||allowed(owner,toolAbilities[tool]);
  const required=ability=>permissions[ability]?.length===1?permissions[ability][0]:null;
  const hint=(ability,label)=>`Switch to ${roles[required(ability)]} to ${label.toLowerCase()}.`;
  const plateAction=item=>item.id==='dishes'||['meal-dishes','clean-rack','plate-cupboard'].includes(item.kind);
  function abilityFor(item,tool) {
    if(item.pondAction==='fish') return 'fish';
    if(item.kind==='repair') return 'repair';
    if(item.kind==='debris'||item.kind==='seed-discovery') return 'clear';
    if(plateAction(item)) return 'plates';
    if(item.id==='cook'||item.kind==='bring-meal') return 'cook';
    if(['laundry','fold'].includes(item.id)||['wardrobe','clothesline'].includes(item.kind)) return 'laundry';
    if(item.category==='organize') return 'organize';
    if(['broom','mop','cloth'].includes(tool)) return 'clean';
    return null;
  }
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
    const dynamic=!!farm.terrain;
    const plot=Farm.plotAt(farm,dynamic?item.id:Farm.indexOf(item.id));
    if(!plot) return null;
    if(item.inspectPlot) return {id:'inspect-plot',icon:'inspect',label:'Inspect plot',tool:'inspect',category:'farm'};
    const step=Farm.plotAction(plot);
    const crop=plot.crop?Farm.catalog[plot.crop].name.toLowerCase():'';
    const labels={till:'Till the soil',plant:'Plant a seed',water:`Water ${crop}`,harvest:`Harvest ${crop}`};
    const icons={till:'hoe',plant:'seed',water:'water',harvest:'basket'};
    if(!step) return null;
    return {id:step.id,icon:icons[step.id],label:labels[step.id],tool:step.tool,ability:dynamic?null:step.id,role:dynamic?null:required(step.id),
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
    const ability=farm?.terrain&&['seed-discovery','debris'].includes(item.kind)?null:abilityFor(item,tool);
    const role=required(ability);
    const icon=itemIcons[item.id]??item.symbol??debrisIcons[item.type]??kindIcons[item.kind]??tool??item.pose??'hands';
    const category=item.category==='trash'||item.kind==='dispose'?'trash':
      item.kind==='rest'||item.kind==='night'?'rest':
      item.kind==='meal-table'?'together':
      ['chest','fridge','wardrobe','plate-cupboard','storage'].includes(item.kind)?'storage':
      ['dishes','laundry'].includes(item.id)||['pond','bathroom','drink','brushing'].includes(item.kind)?'water':
      ['debris','supplies','seed-discovery','plant-resource','terrain-obstacle'].includes(item.kind)?'farm':'activity';
    const label={water:'Collect water',fish:'Go fishing'}[item.pondAction]??item.label;
    return {...base,id:item.pondAction??item.id,icon,label,tool,ability,role,category};
  }

  const owns=(tool,{tools,rod,hammer})=>tools.some(item=>item.id===tool)&&(tool!=='rod'||rod)&&(tool!=='hammer'||hammer);
  function blocked(action,{person,tools,rod,hammer,farm,hasSeeds=()=>stockedSeeds(farm).length>0}) {
    if(!action) return '';
    if(!allowed(person.id,action.ability)) return hint(action.ability,action.label);
    const {tool}=action;
    if(tool&&!owns(tool,{tools,rod,hammer})) {
      if(tool==='hammer') return 'Find the free hammer in the storage shed.';
      if(tool==='rod') return 'You need a fishing rod. Try looking inside the storage shed.';
      const name={broom:'a broom',mop:'a mop',sponge:'a sponge',soap:'laundry soap',cloth:'a cleaning cloth',
        hoe:'a hoe',seed:'seeds',water:'a watering can'}[tool]??'the right tool';
      return `You need ${name} for this action.`;
    }
    if(action.id==='plant'&&!hasSeeds()) return 'You’re out of seeds. Look for the seed pouch or visit the storage shed.';
    if(action.id==='water'&&action.position.kind==='plot'&&!farm.water) return 'The watering can is empty. Refill it at the pond.';
    return '';
  }
  return {resolve,owns,blocked,stockedSeeds,allowed,canEquip,hint,plateAction};
})();
