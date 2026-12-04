'use strict';

const DailyTasks = (() => {
  function build({icon,onSelect}) {
    const dialog=document.getElementById('task-drawer');
    const trigger=document.getElementById('tasks-button');
    const scroller=document.getElementById('checklist');
    const entries=[];
    const groups=[
      {id:'house',label:'House',tasks:Housekeeping.tasks,tools:House.tools},
      {id:'garden',label:'Garden',tasks:[...Farm.chores,...Repair.tasks],tools:Farm.tools},
    ];
    for(const group of groups) {
      group.jump=document.querySelector(`[data-task-zone="${group.id}"]`);
      const section=document.createElement('section');
      section.className='task-group';
      section.setAttribute('aria-label',group.label);
      group.heading=document.createElement('h3');
      group.heading.textContent=group.label;
      const list=document.createElement('ul');
      section.append(group.heading,list);
      scroller.append(section);
      group.jump.addEventListener('click',()=>focus(group.id));
      for(const task of group.tasks) {
        const li=document.createElement('li');
        const button=document.createElement('button');
        button.className='chore';
        button.type='button';
        button.innerHTML=`<span class="checkbox" aria-hidden="true"></span><span><span class="chore-label">${task.label}</span><span class="chore-room">${task.room}</span></span><span class="chore-symbol" aria-hidden="true"></span>`;
        button.addEventListener('click',()=>{
          if(button.getAttribute('aria-disabled')==='true') return;
          dialog.close();
          onSelect(group.id,task);
        });
        li.append(button);
        list.append(li);
        entries.push({task,group,li,button,tool:group.tools.find(entry=>entry.id===task.tool)});
      }
    }

    function update(zone,done,milestones,outdoors,day,character) {
      const completed={house:done,garden:new Set([...milestones,...Repair.tasks.filter(task=>outdoors.repaired[task.repair]).map(task=>task.id)])};
      for(const {task,group,li,button,tool} of entries) {
        const finished=completed[group.id].has(task.id);
        li.hidden=task.day>day&&!finished;
        const locked=task.kind==='repair'?Repair.gate(outdoors,task.repair,day,true):task.id==='fold'&&!done.has('laundry')?'Wash the clothes first':'';
        const plateRole=ContextActions.plateAction(task)&&!Plates.canHandle(character);
        const state=finished?'done':plateRole?'role':locked?'locked':group.id===zone?'here':'away';
        if(button.dataset.state===state) continue;
        button.dataset.state=state;
        // Keep the just-completed row focusable until the player moves away.
        button.setAttribute('aria-disabled',String(finished||plateRole));
        button.setAttribute('aria-label',`${task.label}, ${task.room}${finished?', complete':plateRole?', Juju handles plates':locked?`, ${locked}`:''}`);
        button.querySelector('.checkbox').innerHTML=finished?icon('check'):'';
        button.querySelector('.chore-symbol').innerHTML=finished||plateRole?'':icon(locked?'lock':task.kind==='repair'?'hammer':task.tool??'sit');
        button.title=finished?'Complete':plateRole?'Switch to Juju to handle plates':locked|| (task.kind==='repair'?'Inspect repair requirements':
          group.id===zone?`Use ${(tool?.label??'a rest spot').toLowerCase()}`:`Go to the ${group.label.toLowerCase()}`);
      }
      for(const group of groups) {
        const count=completed[group.id].size;
        const total=entries.filter(entry=>entry.group===group&&!entry.li.hidden).length;
        group.jump.querySelector('span').textContent=`${count}/${total}`;
        group.jump.classList.toggle('is-local',group.id===zone);
      }
      const count=done.size+completed.garden.size;
      const total=entries.filter(entry=>!entry.li.hidden).length;
      const label=`${count} / ${total}`;
      document.getElementById('chore-count').textContent=label;
      document.getElementById('task-summary').textContent=label;
      const progress=document.getElementById('chore-progress');
      progress.max=total;
      progress.value=count;
    }

    function focus(zone) {
      const inGroup=entries.filter(entry=>entry.group.id===zone&&!entry.li.hidden);
      const target=inGroup.find(entry=>entry.button.getAttribute('aria-disabled')==='false')??inGroup[0];
      if(!target) return;
      target.button.focus({preventScroll:true});
      scroller.scrollTop+=target.button.getBoundingClientRect().top-scroller.getBoundingClientRect().top-28;
    }

    dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>{
      if(!dialog.open) trigger.setAttribute('aria-expanded','false');
    });
    dialog.addEventListener('click',event=>{
      if(event.target!==dialog) return;
      const bounds=dialog.getBoundingClientRect();
      if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom) dialog.close();
    });
    function open(zone) {
      if(dialog.open) return;
      trigger.setAttribute('aria-expanded','true');
      dialog.showModal();
      focus(zone==='road'?'garden':zone);
    }
    return {update,open,dialog};
  }
  return {build};
})();
