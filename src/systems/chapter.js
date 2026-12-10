'use strict';

const ChapterStory = (() => {
  const config={number:1,title:'A New Beginning',landlordAt:600,landlordUntil:1200,graceDays:3,celebrationAt:1140};
  const landlord={id:'landlord',kind:'landlord',label:'Talk to Mr. Oliver',symbol:'house',x:9.1,y:17.88,bubble:58};
  const days=[
    ['Our New Home',[
      ['juju','Five hundred kyat and a little place to call ours.'],
      ['thithi','Let’s tidy up, see what’s outside, and start saving for the 700 kyat due on Day 7.'],
    ],['home','switch','move','interact','clean','garden','weeds','seeds','rod','rest','night']],
    ['Planting Hope',[
      ['thithi','There’s room for a garden here. Let’s plant a few seeds and water them.'],
      ['juju','And I’ll make a start on the washing. Uncle Ben should be on the road at eleven.'],
    ],['till','plant','waterFill','water','laundryStart','laundry','merchant']],
    ['Our First Business',[
      ['juju','What if we sell some of the food we make?'],
      ['thithi','Our own little business? Let’s try it!'],
    ],['cook','sale','storage','plant','routine']],
    ['A Lucky Encounter',[
      ['juju','The little doghouse looks like it needs a bit of care.'],
      ['thithi','We can fix it when we have the wood and nails.'],
    ],['doghouse','rescue','lucky']],
    ['Growing Together',[
      ['thithi','The garden is starting to look really good.'],
      ['juju','And we’re finally cooking with our own vegetables!'],
    ],['harvest','stockProduce','cook','sale','petCare','rentSaved']],
    ['Almost There',[
      ['juju','The rent is due tomorrow. We still need to save a little more.'],
      ['thithi','We’ll do our best together.'],
    ],['rentSaved','routine']],
    ['A Dream Worth Building',[
      ['juju','Mr. Oliver is coming by the porch today.'],
      ['thithi','Once the rent is paid, let’s sit outside together this evening.'],
    ],['landlord','rent','ending']],
  ];
  const rentReady=[
    ['thithi','Look! We’ve saved enough for the rent.'],
    ['juju','We really did it together.'],
  ];
  const ending=[
    ['juju','It’s only been a week, but this place already feels like home.'],
    ['thithi','We’ve done so much together.'],
    ['juju','And now we have Lucky too.'],
    ['thithi','You know, what if we could buy this house someday?'],
    ['juju','Our own home?'],
    ['thithi','We could grow our business, sell more food and save enough money.'],
    ['juju','Then let’s make it our next dream.'],
  ];
  const objectives={
    home:'Explore the house',switch:'Select the other character',move:'Walk around your new home',
    interact:'Use a world interaction',clean:'Clean the moving-in mess',garden:'Explore the farmyard',
    weeds:'Clear both weed patches',seeds:'Discover the first seeds',rod:'Find the fishing rod',
    rest:'Recover energy at a rest spot',night:'Get ready for the first night',till:'Till a garden plot',
    plant:'Plant seeds',waterFill:'Collect water from the pond',water:'Water a crop',
    laundryStart:'Start washing an outfit',laundry:'Wash and hang the laundry',merchant:'Meet Uncle Ben',
    cook:'Cook a homemade meal',sale:'Make a sale and earn kyat',storage:'Transfer an item into home storage',
    routine:'Share lunch and dinner',doghouse:'Repair the doghouse',rescue:'Help the terrier at the gate',
    lucky:'Adopt Lucky',harvest:'Harvest a ripe crop',stockProduce:'Deposit vegetables in Main Storage',
    petCare:'Feed or play with Lucky',rentSaved:'Save 700 kyat for rent',landlord:'Meet Mr. Oliver',
    rent:'Pay 700 kyat rent',ending:'Watch the evening celebration',
  };
  const events=[
    ...days.map(([title,dialogue,goals],i)=>({
      id:`day-${i+1}`,chapter:config.number,day:i+1,at:i===0?480:360,title,dialogue,goals,
      people:['juju','thithi'],location:'anywhere',mode:'dialogue',conditions:()=>true,unlocks:[],
    })),
    {id:'merchant-intro',chapter:config.number,day:2,at:Economy.config.opens,title:'Meet Uncle Ben',dialogue:MerchantNPC.intro,
      goals:['merchant'],people:['uncle-ben','juju','thithi'],location:'road',mode:'existing',unlocks:['trade']},
    {id:'lucky-rescue',chapter:config.number,title:'A bark at the gate',dialogue:Lucky.rescue,
      goals:['rescue','lucky'],people:['lucky','juju','thithi'],location:'garden',mode:'existing',unlocks:['petCare']},
    {id:'landlord',chapter:config.number,day:7,at:config.landlordAt,title:'Mr. Oliver visits',dialogue:[],
      goals:['landlord','rent'],people:['mr-oliver','juju','thithi'],location:'garden',mode:'visit',conditions:fact=>!fact.paid,unlocks:['ending']},
    {id:'ending',chapter:config.number,day:7,at:config.celebrationAt,title:'An evening at home',dialogue:ending,
      goals:['ending'],people:['juju','thithi','lucky'],location:'garden',mode:'dialogue',conditions:fact=>fact.paid,unlocks:['life']},
  ];
  const states=['locked','available','queued','in progress','completed'];
  const byId=Object.fromEntries(events.map(event=>[event.id,event]));
  const initial=()=>({events:{},goals:{},landlord:{met:false,paidDay:null},talks:{},together:null,complete:false,report:null});
  const reached=(day,at,minutes)=>minutes>=(day-1)*1440+at;

  function restore(raw,day,paid=false,legacy=false) {
    const state=initial();
    for(const event of events) {
      const entry=raw?.events?.[event.id];
      if(states.includes(entry?.state)) {
        state.events[event.id]={state:entry.state,line:Number.isSafeInteger(entry.line)?Math.max(0,Math.min(event.dialogue.length-1,entry.line)):0,
          variant:entry.variant==='ready'?'ready':'default'};
      } else if(legacy&&event.id.startsWith('day-')&&event.day<day) state.events[event.id]={state:'completed',line:0};
    }
    for(const id of Object.keys(objectives)) if(raw?.goals?.[id]===true) state.goals[id]=true;
    state.landlord.met=raw?.landlord?.met===true;
    if(paid&&Number.isSafeInteger(raw?.landlord?.paidDay)) state.landlord.paidDay=Math.min(day,Math.max(7,raw.landlord.paidDay));
    if(paid) state.events.landlord={state:'completed',line:0};
    state.complete=paid&&state.events.ending?.state==='completed';
    if(state.complete&&raw?.report) {
      state.report={paid:true,adopted:raw.report.adopted===true,legacy:raw.report.legacy===true};
      for(const id of ['day','income','harvested','fish','cooked','tasks','facilities']) {
        state.report[id]=Number.isSafeInteger(raw.report[id])?Math.max(0,raw.report[id]):0;
      }
    }
    for(const id of Object.keys(conversations)) if(Number.isSafeInteger(raw?.talks?.[id])) state.talks[id]=Math.max(1,Math.min(day,raw.talks[id]));
    const pair=raw?.together;
    if(['hug','hands','sit','relax','pet','tea'].includes(pair?.kind)&&['gather','perform'].includes(pair.phase)&&
      ['juju','thithi'].includes(pair.owner)&&['house','garden','road'].includes(pair.zone)&&
      Number.isFinite(pair.remaining)&&pair.remaining>0) {
      state.together={kind:pair.kind,phase:pair.phase,owner:pair.owner,zone:pair.zone,remaining:Math.min(30,pair.remaining)};
      if(pair.kind==='tea') {
        if(pair.zone!=='house') state.together=null;
        else Object.assign(state.together,{shared:pair.shared===true,snack:pair.snack===true});
      }
      if(state.together&&pair.goal&&Number.isFinite(pair.goal.x)&&Number.isFinite(pair.goal.y)) state.together.goal={x:pair.goal.x,y:pair.goal.y};
    }
    return state;
  }

  function record(state,id) {
    if(!Object.hasOwn(objectives,id)||state.goals[id]) return false;
    state.goals[id]=true;
    return true;
  }

  function cross(state,day,minutes,facts) {
    let changed=false;
    for(const event of events) {
      if(event.mode==='existing') {
        const phase=event.id==='merchant-intro'?(facts.introStep>=Economy.speakers.length?'completed':
          facts.introStep>0?'in progress':reached(event.day,event.at,minutes)?'available':'locked'):
          ({waiting:'locked',queued:'queued',adopted:'completed'})[facts.luckyStage]??(facts.luckyStage?'in progress':'locked');
        if(phase!=='locked'&&state.events[event.id]?.state!==phase) {
          state.events[event.id]={state:phase,line:0};
          changed=true;
        }
        continue;
      }
      if(event.id==='landlord'&&facts.paid) {
        if(state.events.landlord?.state!=='completed') {
          state.events.landlord={state:'completed',line:0};
          changed=true;
        }
        continue;
      }
      if(state.events[event.id]||!reached(event.day,event.at,minutes)||!event.conditions(facts)) continue;
      if(event.id.startsWith('day-')&&event.day!==day) continue;
      const at=minutes-(day-1)*1440;
      if(event.id==='ending'&&at<config.celebrationAt) continue;
      state.events[event.id]={state:event.id==='landlord'?'available':'queued',line:0,
        variant:event.id==='day-6'&&facts.money>=Economy.config.rent?'ready':'default'};
      changed=true;
    }
    return changed;
  }

  function begin(state,id) {
    const entry=state.events[id];
    if(!entry||!['queued','in progress'].includes(entry.state)) return false;
    entry.state='in progress';
    return true;
  }

  function lines(state,id,adopted) {
    if(id==='day-6'&&state.events[id]?.variant==='ready') return rentReady;
    if(id==='ending'&&!adopted) return ending.map((line,index)=>index===2?['juju','There’s room here for whatever comes next.']:line);
    return byId[id].dialogue;
  }

  function advance(state,id,adopted) {
    const entry=state.events[id];
    if(entry?.state!=='in progress') return false;
    if(entry.line+1<lines(state,id,adopted).length) entry.line++;
    else {
      entry.state='completed';
      if(id==='ending') {
        state.complete=true;
        record(state,'ending');
      }
    }
    return true;
  }

  function landlordHere(day,minutes,paid) {
    const at=minutes-(day-1)*1440;
    return !paid&&day>=Economy.config.rentDay&&at>=config.landlordAt&&at<config.landlordUntil;
  }

  const conversations={
    tired:['juju','You look tired. Why don’t you rest for a little while?','worried','Thanks. I think I will.'],
    harvest:['thithi','Look what we grew today!','excited','Let’s save some for dinner.'],
    clean:['juju','Our home looks so much better now.','happy','It feels good to see it coming together.'],
    dinner:['thithi','I’m glad we get to eat together.','happy','Me too. It’s my favorite part of the day.'],
    rent:['juju','I’m proud of what we’ve achieved together.','happy','Every little bit we did helped.'],
    garden:['thithi','It’s nice to hear the breeze out here.','neutral','Let’s stay a little longer.'],
    home:['juju','I missed you while I was busy today.','happy','I’m right here.'],
    quiet:['thithi','It feels good to take a little break with you.','neutral','I like these quiet moments.'],
  };
  function dialogue(state,day,facts) {
    const candidates=[facts.tired?'tired':null,facts.harvest?'harvest':null,facts.clean?'clean':null,
      facts.dinner?'dinner':null,facts.rent?'rent':null,facts.garden?'garden':'home'];
    const key=candidates.find(id=>id&&state.talks[id]!==day)??(state.talks.quiet!==day?'quiet':null);
    if(!key) return null;
    state.talks[key]=day;
    const [sender,text,mood,reply]=conversations[key];
    return [[sender,text,mood],[sender==='juju'?'thithi':'juju',reply,'happy']];
  }

  function report({day,story,economy,farm,fishing,kitchen,outdoors,done,housekeeping,plates,clothing}) {
    const chores=Housekeeping.work.filter(item=>!['cook','dishes','laundry'].includes(item.id)&&done.has(item.id));
    const disposed=Housekeeping.completed(done,housekeeping).has(Housekeeping.bin.id);
    const washed=clothing.items.length-Laundry.dirty(clothing).length;
    return {day,paid:story.rentPaid,income:economy.lifetimeIncome,harvested:farm.totalHarvested,
      fish:fishing.totalCaught,cooked:kitchen.cooked,tasks:chores.length+Number(disposed)+plates.washed+washed,
      facilities:Object.values(outdoors.repaired).filter(Boolean).length,adopted:story.luckyAdopted,legacy:story.statsPartial};
  }

  const summary=(fact)=>[
    ['Rent paid',fact.paid?`${Economy.config.rent} kyat`:'Pending'],
    ['Days played',String(fact.day)],
    ['Total money earned',`${fact.legacy?'At least ':''}${fact.income} kyat`],
    ['Total vegetables harvested',`${fact.legacy?'At least ':''}${fact.harvested}`],
    ['Total fish caught',String(fact.fish)],
    ['Total meals cooked',`${fact.legacy?'At least ':''}${fact.cooked}`],
    ['Total household tasks completed',String(fact.tasks)],
    ['Facilities repaired',`${fact.facilities} / 3`],
    ['Lucky adopted',fact.adopted?'Yes':'Still available'],
  ];

  return {config,landlord,days,events,byId,objectives,initial,restore,record,cross,begin,lines,advance,landlordHere,dialogue,report,summary};
})();
