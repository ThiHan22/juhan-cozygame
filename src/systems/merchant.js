'use strict';

const MerchantNPC = (() => {
  const name='Uncle Ben';
  const intro=[
    [name,'Hello there! Are you the new couple living in this little house?'],
    ['Thihan','Yes, we just moved here.'],
    [name,'Welcome to our town! I come along this road every day.'],
    ['Juju','That’s wonderful. We’ve started growing some vegetables.'],
    [name,'Bring me anything you grow or cook. I’d be happy to buy it.'],
  ];
  const greetings=[
    'Good morning! What can I get for you?',
    'How’s your little garden doing?',
    'Fresh supplies today!',
    'Have you grown anything nice?',
  ];
  const talk=[
    'Watered plots and a little patience make a good harvest. Bring me anything you have spare.',
    'Save a little for meals together. There will always be another market day.',
    'I keep wood and nails in the cart if you’re fixing up the yard.',
  ];
  function trail(points) {
    const legs=points.slice(1).map((to,i)=>({from:points[i],to,length:Math.hypot(to.x-points[i].x,to.y-points[i].y)}));
    const length=legs.reduce((sum,leg)=>sum+leg.length,0);
    return progress=>{
      let distance=Math.max(0,Math.min(length,length*progress));
      for(const {from,to,length:span} of legs) {
        if(distance<=span) {
          const t=distance/span;
          return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};
        }
        distance-=span;
      }
      return points.at(-1);
    };
  }
  let paths;
  function visit(day,minutes) {
    const time=Economy.market(day,minutes);
    if(!time) return null;
    const route=WorldScenes.cartRoute;
    paths??={arriving:trail([...route.arrival,route.bay]),leaving:trail([route.bay,...route.departure])};
    const moving=time.phase!=='open';
    const cart=moving?paths[time.phase](time.progress):route.bay;
    const beside=time.phase==='arriving'?Math.min(1,(1-time.progress)*6):0;
    return {
      phase:time.phase,cart,person:{x:cart.x-.32+beside*.76,y:cart.y+.68-beside*1.13},
      activity:moving?'push':minutes-(day-1)*1440>=Economy.config.warns?'prepare':'idle',
      facing:time.phase==='arriving'?'left':time.phase==='leaving'?'right':'front',
      opacity:moving?Math.min(1,(time.phase==='leaving'?1-time.progress:time.progress)*5):1,
      step:moving?Math.sin(time.progress*54):0,
    };
  }
  const greeting=(day,minute)=>minute<720?greetings[0]:greetings[1+(day-2)%3];
  const sales=['These vegetables look wonderful!','Keep up the good work!'];
  return {name,intro,greeting,talk,sales,visit};
})();
