'use strict';

const LuckyUI = (() => {
  const {node,button}=HouseholdUI;
  let frame;
  function tick(time) {
    if(!frame?.canvas.isConnected) {frame=null;return;}
    LuckyArt.story(frame.canvas,frame.line,time?time-frame.start+1:0,frame.welcome);
  }

  function dialogue(household,state,day,advance) {
    const welcome=state.stage==='welcome';
    const lines=welcome?Lucky.welcome:Lucky.rescue;
    const [speaker,line,caption]=lines[state.line];
    const content=node('div','','lucky-dialogue');
    const picture=node('canvas','','lucky-story');
    picture.width=480;
    picture.height=220;
    picture.setAttribute('aria-hidden','true');
    frame={canvas:picture,line:state.line,welcome,start:performance.now()};
    LuckyArt.story(picture,state.line,0,welcome);
    content.append(picture);
    if(caption) content.append(node('p',caption,'lucky-caption'));
    const quote=node('blockquote',line,'market-quote');
    quote.prepend(node('strong',speaker));
    const status=node('p','','lucky-message');
    status.setAttribute('role','status');
    const final=state.line===lines.length-1;
    const controls=node('div','','lucky-story-actions');
    const go=skip=>{
      const error=advance(skip);
      if(error) status.textContent=error;
    };
    controls.append(button(final?'Welcome home, Lucky!':'Continue',()=>go(false),{primary:true}),
      button('Skip story',()=>go(true)));
    content.append(quote,controls,status);
    household.render('lucky-story',welcome?'A little family':'A bark at the gate',`Day ${day}`,content);
  }

  function menu(household,{state,food,water,ready,run},last='') {
    const adopted=state.stage==='adopted';
    const content=node('div','','lucky-panel');
    const profile=node('div','','lucky-profile');
    const icon=node('canvas');
    icon.width=110;
    icon.height=94;
    icon.setAttribute('aria-hidden','true');
    icon.className='lucky-portrait';
    LuckyArt.portrait(icon,state);
    const details=node('div');
    if(adopted) details.append(node('strong','White Terrier','lucky-breed'),node('small',Lucky.mood(state),'lucky-mood'));
    details.append(node('small',Lucky.activities[state.activity],'lucky-activity'));
    if(adopted) {
      const level=Lucky.friendshipLevel(state);
      const hearts=node('span','','lucky-hearts');
      hearts.setAttribute('aria-hidden','true');
      for(let index=0;index<Lucky.config.hearts;index++) hearts.append(node('span',index<level?'♥':'♡'));
      const meter=node('progress');
      meter.max=Lucky.friendshipMax();
      meter.value=state.friendship;
      meter.setAttribute('aria-label','Friendship progress');
      details.append(hearts,node('small',`Friendship · ${level} of ${Lucky.config.hearts} hearts`),meter);
      details.append(node('small',state.indoor?'Living room':ready?'Repaired doghouse':'Safe spot by the porch'));
      if(state.stay) details.append(node('small','Staying here'));
      if(state.follow) details.append(node('small',`Following ${state.follow==='juju'?'Juju':'Thihan'} in the farmyard`));
    } else details.append(node('p','Offer food, water, and a gentle pet so he feels safe.'));
    profile.append(icon,details);
    content.append(profile);
    const actions=node('div','','lucky-actions');
    const add=(label,action,disabled,primary=false)=>actions.append(button(label,()=>run(action),{disabled,primary}));
    if(adopted) {
      const timed=(label,command,selected=null)=>{
        const control=button(label,()=>run(command,selected?.value),{primary:command==='pet'});
        control.dataset.luckyCommand=command;
        return control;
      };
      actions.append(timed('Pet','pet'),timed('Play','play'));
      if(state.indoor) {
        add('Sit nearby','stay',false);
        add('Rest here','indoor-rest',!!state.action);
        add('Go outside','outside',!!state.action);
      } else {
        add('Come inside','inside',!!state.action);
        add('Follow me','follow',false);
        add('Stay','stay',false);
        add('Go Home','home',false);
        add('Give water','water',!water||state.bowls.water);
        const picker=node('select');
        picker.setAttribute('aria-label','Food for Lucky');
        for(const item of food) picker.append(new Option(item.label,item.id));
        const serving=node('div','','lucky-food');
        if(food.length) serving.append(picker);
        const feed=timed('Feed','feed',picker);
        feed.dataset.food=String(food.length>0);
        serving.append(feed);
        actions.append(serving);
        if(!food.length) content.append(node('p','Bring dog food or a fish to feed Lucky.'));
      }
    } else {
      add(state.care.pet?'Comforted':'Pet','pet',state.care.pet);
      add(state.care.food?'Fed':'Offer starter food','feed',state.care.food);
      add(state.care.water?'Water given':'Give water','water',state.care.water);
      add('Lead him home','lead',!Lucky.careDone(state),true);
    }
    const status=node('p',last,'lucky-message');
    status.setAttribute('role','status');
    content.append(actions,status);
    household.render('lucky-care',adopted?'Lucky':'The little terrier',state.indoor?'Living room':'Farmyard',content);
    refresh(household,state);
  }
  function refresh(household,state) {
    if(!household.dialog.open||household.dialog.dataset.mode!=='lucky-care'||state.stage!=='adopted') return;
    for(const button of household.dialog.querySelectorAll('[data-lucky-command]')) {
      const {luckyCommand,food}=button.dataset;
      const spec=Lucky.careActions[luckyCommand];
      const reason=Lucky.careProblem(state,luckyCommand);
      const label=luckyCommand[0].toUpperCase()+luckyCommand.slice(1);
      const text=state.action?.command===luckyCommand?`${label} · ${Math.ceil(state.action.remaining)}s left`:
        state.cooldowns[luckyCommand]>0?`${label} · ready in ${Math.ceil(state.cooldowns[luckyCommand])}s`:`${label} · ${spec.seconds}s`;
      if(button.textContent!==text) button.textContent=text;
      button.disabled=!!reason||food==='false';
      button.title=reason||(food==='false'?'Bring a portion of dog food or fish.':'');
    }
    const portrait=household.dialog.querySelector('.lucky-portrait');
    const level=Lucky.friendshipLevel(state);
    if(LuckyArt.portraitReady()&&portrait.dataset.level!==String(level)) {
      LuckyArt.portrait(portrait,state);
      portrait.dataset.level=level;
    }
    const activity=household.dialog.querySelector('.lucky-activity');
    const mood=household.dialog.querySelector('.lucky-mood');
    const pose=Lucky.activities[state.activity];
    if(activity.textContent!==pose) activity.textContent=pose;
    if(mood.textContent!==Lucky.mood(state)) mood.textContent=Lucky.mood(state);
    const progress=household.dialog.querySelector('progress');
    if(!progress||progress.value===state.friendship) return;
    progress.value=state.friendship;
    const hearts=household.dialog.querySelector('.lucky-hearts');
    for(const [index,heart] of [...hearts.children].entries()) heart.textContent=index<level?'♥':'♡';
    hearts.nextElementSibling.textContent=`Friendship · ${level} of ${Lucky.config.hearts} hearts`;
  }

  return {dialogue,menu,tick,refresh};
})();
