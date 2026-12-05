'use strict';

const Repair = (() => {
  const tool='Hammer';
  const supplyPrices={wood:10,nails:2,hammer:30};
  const starterNails=2;
  const facilities={
    fence:{id:'repair-fence',name:'Fence section',target:'broken-rail',materials:{wood:2,nails:2},energy:10,seconds:6,day:1,bubble:35},
    shed:{id:'repair-shed',name:'Storage shed',target:'tool-rack',materials:{wood:5,nails:4},energy:15,seconds:8,day:1,bubble:37},
    doghouse:{id:'repair-doghouse',name:'Doghouse',target:'doghouse',materials:{wood:4,nails:4},energy:15,seconds:15,day:1,bubble:53},
  };
  const tasks=Object.entries(facilities).map(([repair,{id,name,target,bubble,day}])=>({
    id,target,bubble,day,label:`Inspect ${name.toLowerCase()} repair`,room:'Farmyard',kind:'repair',repair,
  }));

  function gate(state,id) {
    if(id!=='doghouse'||state.repaired.doghouse) return '';
    if(!state.repaired.fence||WorldScenes.debris.some(item=>item.type==='weeds'&&!state.cleared.includes(item.id))) {
      return 'Clear the two weed patches and mend the fence first.';
    }
    return '';
  }

  function inspect(state,id,person,stock=OutdoorProgress.materials(state)) {
    const site=facilities[id];
    const job=state.repairs[id];
    const condition=state.repaired[id]?'Repaired':job?'Repair in progress':'Damaged';
    const reason=state.repaired[id]?'This repair is complete.':
      job?'Someone is already repairing this.':
      gate(state,id)||(!state.hammer?'Collect the free hammer from the storage shed.':
        Object.entries(site.materials).some(([item,count])=>stock[item]<count)?'Gather the missing materials or buy them from Uncle Ben.':
        !CharacterEnergy.canSpend(person,site.energy)?'Rest to recover enough energy.':'');
    return {site,stock,job,condition,reason};
  }

  function start(state,pantry,id,person,inventory=null) {
    if(!ContextActions.allowed(person.id,'repair')) return {ok:false,message:ContextActions.hint('repair','repair this structure')};
    const sources=inventory?.context&&Kitchen.connectedSources(inventory.context);
    const stock=inventory?.context&&Object.fromEntries(Object.keys(facilities[id].materials).map(material=>[material,
      Kitchen.recipeStock(inventory.kitchen,inventory.context,material)]));
    const {site,reason}=inspect(state,id,person,stock||undefined);
    if(reason) return {ok:false,message:reason};
    if(jobFor(state,person.id)) return {ok:false,message:'Finish the current repair first.'};
    if(inventory?.context) {
      const {kitchen,context}=inventory;
      const entries=Production.allocate(site.materials,()=>sources,(place,material)=>Kitchen.amount(kitchen,context,place,material));
      for(const entry of entries) Kitchen.withdraw(kitchen,context,entry.place,entry.id,entry.count);
    } else OutdoorProgress.reserveMaterials(state,pantry,site.materials);
    state.repairs[id]={owner:person.id,duration:site.seconds,remaining:site.seconds,reserved:{...site.materials}};
    return {ok:true,energy:site.energy};
  }

  function jobFor(state,owner) {
    return Object.entries(state.repairs).find(([,job])=>job.owner===owner)??null;
  }

  function tick(state,seconds) {
    const completed=[];
    for(const [id,job] of Object.entries(state.repairs)) {
      job.remaining=Math.max(0,job.remaining-seconds);
      if(job.remaining>0) continue;
      OutdoorProgress.finishMaterials(state,job.reserved);
      delete state.repairs[id];
      state.repaired[id]=true;
      completed.push({id,owner:job.owner});
    }
    return completed;
  }

  function restoreJobs(raw,state) {
    const jobs={};
    const used=new Set();
    for(const [id,site] of Object.entries(facilities)) {
      const job=raw?.[id];
      if(state.repaired[id]||!['juju','thithi'].includes(job?.owner)||used.has(job.owner)||
        !Number.isFinite(job.remaining)||job.remaining<0) continue;
      const reserved={};
      for(const item of Object.keys(site.materials)) {
        const amount=job.reserved?.[item];
        if(Number.isSafeInteger(amount)&&amount>0&&amount<=9999) reserved[item]=amount;
      }
      if(Object.keys(reserved).length!==Object.keys(site.materials).length) continue;
      const duration=Number.isFinite(job.duration)&&job.duration>0?Math.min(60,job.duration):site.seconds;
      jobs[id]={owner:job.owner,duration,remaining:Math.min(job.remaining,duration),reserved};
      used.add(job.owner);
    }
    return jobs;
  }

  const doghouseReady=state=>state.repaired.doghouse;
  return {tool,supplyPrices,starterNails,facilities,tasks,gate,inspect,start,tick,jobFor,restoreJobs,doghouseReady};
})();
