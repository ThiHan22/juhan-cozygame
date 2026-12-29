'use strict';

const VillageNPCs = (() => {
  // Screen-space feet in the approved Village Road projection. IDs match NPC_V2.
  const roster=[
    ['ma_myat','မမြတ်','Mohinga seller',[674,862],61,'east-mohinga',
      ['The broth has been warming since dawn. The scent usually finds my neighbors before I do.','My favorite part of the morning is hearing the first bowls set down on the counter.']],
    ['ko_phone','ကိုဖုန်း','Carpenter',[569,955],64,'carpenter-workshop',
      ['Come have a look at the workshop. I can take an order for your farm and deliver it in the morning.','This timber has dried nicely. It should make a good, sturdy frame.']],
    ['u_zin_paing','ဦးဇင်းပိုင်','Monk',[2821,795],65,null,
      ['You’re welcome to rest in the courtyard. It’s quiet here after the morning bells.','The shade reaches the steps around this hour. It’s a pleasant place to sit for a while.']],
    ['gyi_gyi_moe','ကြီးကြီးမို့','Grocer',[797,828],60,'east-grocery',
      ['I’m sorting the jars so the little ones can see what’s on the lower shelves.','If you’re heading home by the pond, take the shady path. It stays cool longer.']],
    ['ko_ye','ကိုရဲ','Tea shop owner',[581,1100],64,'tea-shop',
      ['The kettle’s on. Would you like to see what tea we have today?','The bench fills up once everyone has finished their chores. There’s room now if you want a cup.']],
    ['la_pyae','လပြည့်','Schoolboy',[574,764],48,null,
      ['I remembered my sums today. Now I’m helping Yadana water the pots.','I took the pond path to school. There were three dragonflies by the reeds.']],
    ['u_pyaw','ဥပျော့','Playful child',[1268,1409],44,null,
      ['I found a pebble shaped like a mango. I’m keeping it in my pocket.','I’m counting the little gates on this lane. I always lose count by the banana leaves.']],
    ['phoe_pyae','ဖိုးပြည့်','Farm worker',[1692,1549],60,null,
      ['The young rice is coming along. I’ll check the field edges before I head home.','There’s a breeze down here when the rest of the village feels warm.']],
    ['yadana','ရတနာ','Schoolgirl',[542,774],47,null,
      ['I drew the school garden in my notebook. I still need to color the flowers.','Teacher Thiri says the small tree by the gate is growing as fast as we are.']],
    ['daw_than','ဒေါ်သန်း','Grandmother',[1511,1129],59,null,
      ['I like this spot. I can sit in the shade and still hear everyone coming home.','After the last rain, the jasmine opened all at once. Did you smell it on the lane?']],
    ['u_boe_aung','ဦးဘိုးအောင်','Fisherman',[1008,1173],61,null,
      ['The pond is quiet today. If you brought your rod, there’s a good place to cast at the river dock.','I watch the ripples before I choose a spot. The water usually tells me more than the wind does.']],
    ['u_myint','ဦးမြင့်','Farmer',[2242,1473],56,null,
      ['The rice is taking on a little color. I’ll give it another look before the weekend.','I cleared the irrigation edge this morning. The seedlings can have their share now.']],
    ['daw_khin','ဒေါ်ခင်','Vegetable seller',[471,1040],60,'village-market',
      ['Look how green these leaves are. I picked them while the ground was still cool.','The vegetables came in early today. The baskets are still cool from the shade.'],137],
    ['ma_nwe','မနွယ်','Rice restaurant owner',[438,859],61,'east-restaurant',
      ['Fresh rice is my favorite smell in the kitchen. It’s just about time to lift the lid.','When my neighbors finish in the fields, I set out the bigger bowls.']],
    ['ma_cho','မချို','Snack seller',[768,1210],60,'east-snacks',
      ['I wrapped these snacks in banana leaves this morning. They make the whole counter smell sweet.','On a slow afternoon I try a new filling. Today the coconut won.']],
    ['teacher_thiri','ဆရာမသီရိ','Teacher',[599,771],64,null,
      ['The children are looking after the school garden this week. They’ve been very proud of it.','If you stop by the forecourt, look for the pictures the class made of the village.']],
    ['ko_naing','ကိုနိုင်','Construction worker',[2895,1118],66,null,
      ['I’m checking which fence posts need mending. The lanes get a lot of use this time of year.','A well-set post saves work later. I’m taking my time with this one.']],
    ['u_hla','ဦးလှ','Boatman',[1837,1580],56,null,
      ['I’ve tied the boat up for the day. You’re welcome to fish from the dock if you have your rod.','I keep an eye on the river height from these steps. It can rise quickly after rain.'],210],
  ].map(([id,name,role,at,height,service,lines,footX])=>({
    id,name,role,at,height,service,lines,footX,asset:'village-final/npc/'+id,
  }));

  const byId=Object.fromEntries(roster.map(npc=>[npc.id,npc]));
  const line=(npc,day)=>npc.lines[(Math.max(1,day??1)-1)%npc.lines.length];
  const serviceActions={
    'carpenter-workshop':'Browse equipment',
    'tea-shop':'See the tea menu',
    'village-market':'Trade at the vegetable market',
  };

  function place(project,placement={},worldScale,cast) {
    return (cast?roster.filter(actor=>cast.includes(actor.id)):roster).map(original=>{
      const npc={...original,...placement[original.id]};
      if(worldScale||npc.scale!==undefined) npc.height*=VillageDocument.factor(worldScale,VillageDocument.residentGroup(npc.id),npc.scale);
      const {x,y}=project(npc.at);
      const service=project(npc.interaction??npc.at);
      const art=SweetHomePackData.assets[npc.asset];
      const [left,top,right,bottom]=art.bounds;
      const scale=npc.height/(bottom-top);
      const anchor=[npc.footX??art.anchor[0],art.anchor[1]];
      const item={id:'npc-'+npc.id,kind:'resident',resident:npc.id,x:service.x,y:service.y,reach:1.15,label:npc.name,
        bubble:npc.height+7,symbol:'speech',
        screenHit:{x:npc.at[0]+(left-anchor[0])*scale,y:npc.at[1]+(top-anchor[1])*scale,
          width:(right-left)*scale,height:(bottom-top)*scale}};
      const artItem={id:'resident-'+npc.id,type:'village-decor',art:'resident',asset:npc.asset,anchor,at:npc.at,
        x:x-.13,y:y-.13,w:.26,d:.26,size:(right-left)*scale,blocks:()=>false};
      if(npc.motion?.mode==='animated'&&ResidentMotion.complete(npc.motion)) {
        artItem.npcDynamic=true;
        item.servicePoint={...item};
      }
      return {item,artItem,npc,screenHit:item.screenHit};
    });
  }

  const canUseService=(map,person,site,resident)=>!!site&&map.canInteract(person,site)||!!resident&&(map.canInteract(person,resident)||!!resident.servicePoint&&map.canInteract(person,resident.servicePoint));

  return {roster,byId,line,place,serviceActions,canUseService};
})();
