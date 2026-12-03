'use strict';

const Onboarding = (() => {
  const {rentDay}=Economy.config;
  const steps=[
    {id:'switch',title:'Meet your household',text:'Choose Juju or Thihan by tapping them or their portrait. You can also press Q.',target:'.character-picker'},
    {id:'move',title:'Make yourself at home',text:'Tap or click an open spot on the floor to walk there. On a keyboard, use WASD or the arrow keys.',target:'#house'},
    {id:'interact',title:'Try an interaction',text:'Tap an object or its floating marker to walk up and use it. On a keyboard, press E when nearby.',marker:'dust'},
    {id:'tool',title:'Follow the broom icon',text:'Choose Juju and select the broom marker. She’ll equip it and walk to the dust.',marker:'dust'},
    {id:'clean',title:'Sweep the living room',text:'Select a dust marker and let your character finish sweeping.',marker:'dust'},
    {id:'energy',title:'Check your energy',text:'Chores spend energy. Juju and Thihan each have their own meter.',button:'Check the meters',target:'.character-picker'},
    {id:'rest',title:'Take a short rest',text:'With some energy spent, use the daybed, stool, or bed nap. It takes 30 seconds to recover.',marker:'sit'},
    {id:'rest-switch',title:'Take turns',text:'Switch to the other character while someone is still recovering.',target:'.character-picker'},
    {id:'yard',title:'Explore the farmyard',text:'Use the Farmyard marker at the house entrance.',marker:'garden-door'},
    {id:'rent',title:'Save for rent',text:'Rent is 700 kyat on Day 7. Sell produce, fish and homemade meals at the merchant cart from Day 2.',button:'Got it',target:'.money'},
  ];
  const initial=()=>({done:[],skipped:false});
  function restore(raw,legacy=false) {
    if(legacy) return {...initial(),skipped:true};
    const done=Array.isArray(raw?.done)?raw.done:[];
    return {done:steps.map(step=>step.id).filter(id=>done.includes(id)),skipped:raw?.skipped===true};
  }
  const current=state=>state.skipped?null:steps.find(step=>!state.done.includes(step.id));
  function record(state,id) {
    if(state.skipped||state.done.includes(id)||!steps.some(step=>step.id===id)) return false;
    state.done.push(id);
    return true;
  }
  return {rentDay,initial,restore,current,record};
})();
