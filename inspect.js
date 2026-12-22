// Things a car's computer cannot see. bad: what "Needs work" means. big: can cost more than the car is worth fixing.
(function(root){
const ITEMS=[
 {id:'recall',pac:1,t:'Stalling recall',how:'The maker recalled some 2005 and 2006 Pacificas because the engine can stall (US recall 06V432). Give a Chrysler dealer your VIN and ask if this repair was done.',bad:'Ask the dealer to do the stalling recall repair'},
 {id:'belt',t:'Timing belt',how:'Ask for a receipt that shows when it was changed. No receipt means “Needs work”. Some engines have a chain instead: ask a mechanic.',pacHow:'The 3.5 engine has a timing belt. If it breaks, it can ruin the engine. Ask for a receipt that shows when it was changed. No receipt means “Needs work”.',bad:'Have the timing belt inspected or replaced, and ask about the water pump at the same time'},
 {id:'rust',big:1,t:'Rust underneath',how:'Ask a garage to lift the car and look at the frame. Never go under a car that is only on a jack.',pacHow:'Ask a garage to lift the car and check the engine cradle, the frame that holds the engine. Owners report serious rust there. Never go under a car that is only on a jack.',bad:'Get the rust checked by a garage before driving far'},
 {id:'gear',big:1,t:'Gearbox',how:'On a short drive it should change gear smoothly, without slipping, banging or long delays.',bad:'Have the gearbox and its fluid tested'},
 {id:'heat',big:1,t:'Overheating and coolant',how:'With the engine cold, check that the coolant is at the mark. The temperature needle should stay steady on a drive.',bad:'Find the coolant leak or overheating cause before driving far'},
 {id:'smoke',big:1,t:'Exhaust smoke',how:'Look at the exhaust with a warm engine. Steady blue, black or thick white smoke is bad. A little white steam when cold is normal.',bad:'Have engine compression and the cause of the smoke tested'},
 {id:'oil',t:'Engine oil',how:'With the engine off, check the level on the dipstick. Look for leaks on the ground and listen for ticking or knocking.',bad:'Change the oil and filter, and have leaks or engine noise checked'},
 {id:'lpgtank',lpg:1,t:'LPG tank and papers',how:'Check the tank date and the approval papers. Any gas smell means “Needs work”: do not drive, and call an LPG workshop.',bad:'Have a licensed LPG workshop check the tank, pipes and papers'},
 {id:'lpgserv',lpg:1,t:'LPG service',how:'Look for proof that the LPG filters were changed and the system was calibrated.',bad:'Replace the LPG filters and have the system calibrated'},
 {id:'brakes',safety:1,t:'Brakes',how:'The pedal should feel firm. Listen for grinding and feel for pulling or shaking when you brake.',bad:'Have the brakes repaired before you drive again'},
 {id:'tyres',safety:1,t:'Tyres',how:'Look for low tread, cracks, bulges and uneven wear.',bad:'Replace worn or damaged tyres and check wheel alignment'},
 {id:'steer',safety:1,t:'Steering and suspension',how:'Drive slowly over bumps. Knocks, looseness or pulling to one side are bad.',bad:'Have the steering and suspension checked'},
 {id:'lamps',safety:1,t:'ABS and airbag lights',how:'They should turn on with the key, then go off. This app cannot read those systems.',bad:'Have the ABS or airbag system scanned at a workshop'}];
const items=s=>ITEMS.filter(i=>(!i.pac||s.model==='pacifica')&&(!i.lpg||s.fuel==='lpg')).map(i=>({...i,how:s.model==='pacifica'&&i.pacHow||i.how}));
function verdict(s,answers,scan){
  const all=items(s),bad=all.filter(i=>answers[i.id]==='bad'),open=all.filter(i=>!answers[i.id]);
  const codes=scan?[...scan.codes,...scan.pending]:[];
  const todo=bad.slice().sort((a,b)=>(!!b.safety-!!a.safety)||(!!b.big-!!a.big));
  const r={todo,open,codes,noScan:!scan};
  if(bad.some(i=>i.safety||i.id==='lpgtank'))return{...r,level:3,title:'Make it safe first',text:'Something you marked can be dangerous. Fix that before anything else.'};
  if(bad.some(i=>i.big))return{...r,level:3,title:'Get a repair price first',text:'You marked a problem that can be expensive. Get a written price before you spend money on smaller things.'};
  if(!scan||open.length>2)return{...r,level:1,title:'Not enough is known yet',text:'Finish the car check and the list below to get an answer.'};
  if(bad.length||codes.length||scan.incomplete||scan.erased)return{...r,level:2,title:'It may be worth fixing',text:'No big problem was marked, but some work or checks are left. Compare the total repair price with the value of the car.'};
  return{...r,level:0,title:'Good, from what was checked',text:'No fault codes and nothing marked bad. Keep up the regular service.'};
}
root.INSPECT={items,verdict};
if(typeof module!=='undefined')module.exports=root.INSPECT;
})(globalThis);
