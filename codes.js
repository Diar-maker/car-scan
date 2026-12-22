// Fault codes in plain words. level: 3 = fix first, 2 = fix soon, 1 = can wait.
(function(root){
const C={};
const add=(ids,title,level,means,checks,lpg)=>ids.split(' ').forEach(id=>C[id]={title,level,means,checks,lpg});
const spark=['Take out the spark plugs and look for wear, cracks or a wide gap','Swap the coil with one from another cylinder, then see if the fault moves','Look for damaged wires or loose plugs at the coils','If plugs and coils are good, test the injectors and engine compression'];
const lpgSpark='LPG needs a stronger spark than petrol, so tired plugs and coils often show up on LPG first.';
add('P0300','Several cylinders are misfiring',3,'The fuel in more than one cylinder is not burning properly. This makes the engine shake and lose power.',spark,lpgSpark);
for(let i=1;i<13;i++){const n=String(i).padStart(2,'0');
  add('P03'+n,`Cylinder ${i} is misfiring`,3,`Cylinder ${i} is not burning its fuel properly.`,spark,lpgSpark);
  add('P02'+n,`Fuel injector ${i} has an electrical fault`,3,`The engine computer cannot control fuel injector ${i} correctly.`,[`Check the plug and wires at injector ${i}`,'LPG:Check where the LPG kit is joined into the injector wires','Measure the injector and compare it with a good one'],'The LPG kit is wired into the petrol injectors. A bad joint there is a common cause.');
  add('P03'+(50+i),`Ignition coil ${i} has an electrical fault`,3,`The engine computer sees a problem in the circuit of coil ${i}.`,[`Check the plug and wires at coil ${i}`,'Swap the coil with another one and see if the fault moves','Replace the coil if the fault moves with it']);
}
const lean=['Look and listen for a split vacuum hose or intake leak','Check for an exhaust leak before the oxygen sensors','Check the fuel pressure','LPG:Check the LPG pressure and filters','LPG:Run the fuel test in this app'];
const rich=['Check the engine air filter','Check that no fuel injector is stuck open','Test the MAP sensor and oxygen sensors','LPG:Run the fuel test in this app'];
const lpgMix='A badly set LPG map, a clogged LPG filter or a weak reducer can cause this.';
add('P0171','Too little fuel or too much air, side 1',2,'The engine computer is adding extra fuel to keep side 1 running well, and has reached its limit.',lean,lpgMix);
add('P0174','Too little fuel or too much air, side 2',2,'The engine computer is adding extra fuel to keep side 2 running well, and has reached its limit.',lean,lpgMix);
add('P0172','Too much fuel, side 1',2,'Side 1 of the engine is getting more fuel than it can burn cleanly.',rich,lpgMix);
add('P0175','Too much fuel, side 2',2,'Side 2 of the engine is getting more fuel than it can burn cleanly.',rich,lpgMix);
add('P0335 P0339','Crankshaft sensor problem',3,'This sensor tells the computer that the engine is turning. If it drops out, the engine can stall or not start.',['Check the sensor plug for oil, dirt or damage','Check the wires near hot parts','Replace the sensor if the wiring is good']);
add('P0340 P0344','Camshaft sensor problem',3,'This sensor helps time the spark and fuel. A fault can cause stalling or long starting.',['Check the sensor plug and wires','Replace the sensor if the wiring is good','If it comes back, have the timing belt or chain checked']);
add('P0016','Crankshaft and camshaft do not line up',3,'The engine timing may be off. This can come from a stretched or slipped timing belt or chain, or a bad sensor.',['Do not keep driving until the timing is checked','Have a mechanic check the timing marks','Then check both sensors']);
add('P0420','Catalytic converter not cleaning well, side 1',2,'The exhaust cleaner on side 1 is weak, or something else is upsetting its readings.',['Fix any misfire or fuel mixture fault first','Check for exhaust leaks','Have the converter tested before you buy a new one'],'A poor LPG setup or misfires can overheat and damage the converter.');
C.P0430={...C.P0420,title:'Catalytic converter not cleaning well, side 2',means:'The exhaust cleaner on side 2 is weak, or something else is upsetting its readings.'};
const o2=['Check the sensor plug and wires for burns or damage','Check for exhaust leaks near the sensor','Replace that sensor if the wiring is good'];
for(const[ids,where]of[['P0130 P0131 P0132 P0133 P0134','side 1, before the converter'],['P0136 P0137 P0138 P0139 P0140','side 1, after the converter'],['P0150 P0151 P0152 P0153 P0154','side 2, before the converter'],['P0156 P0157 P0158 P0159 P0160','side 2, after the converter']])
  add(ids,`Oxygen sensor problem, ${where}`,2,'This sensor measures the exhaust so the computer can set the fuel. Its reading looks wrong.',o2);
for(const[ids,where]of[['P0030 P0031 P0032 P0135','side 1, before the converter'],['P0036 P0037 P0038 P0141','side 1, after the converter'],['P0050 P0051 P0052 P0155','side 2, before the converter'],['P0056 P0057 P0058 P0161','side 2, after the converter']])
  add(ids,`Oxygen sensor heater fault, ${where}`,2,'The small heater inside this sensor is not working correctly.',['Check the fuse for the sensor heaters','Check the sensor plug and wires','Replace that sensor if power is present']);
add('P0106 P0107 P0108','Intake pressure (MAP) sensor problem',3,'The computer uses this sensor to work out how much fuel to give. A bad reading can cause shaking, stalling and weak power.',['Check the sensor plug and wires','Check for vacuum leaks around the intake','Test or replace the MAP sensor'],'Many LPG kits also use intake pressure. Check any LPG hose or wire joined near this sensor.');
add('P0111 P0112 P0113','Intake air temperature sensor problem',1,'The reading for the air entering the engine looks wrong.',['Check the sensor plug and wires','Replace the sensor if the wiring is good']);
add('P0116 P0117 P0118','Engine temperature sensor problem',2,'The engine computer cannot trust the temperature reading. The car may be hard to start.',['Check the coolant level when the engine is cold','Check the sensor plug and wires','Replace the sensor if the wiring is good'],'LPG kits wait for a warm engine before switching over, so temperature faults can affect the switch.');
add('P0125 P0128','Engine warms up too slowly',2,'The engine is staying cooler than it should. The thermostat is often stuck open.',['Check the coolant level when the engine is cold','Replace the thermostat if warm-up is slow'],'The LPG reducer needs warm coolant. A cold engine can make it run badly.');
add('P0121 P0122 P0123 P0221 P0222 P0223','Throttle position sensor problem',3,'The computer cannot read the throttle correctly. The car may hesitate or lose power.',['Check the throttle plug and wires','Clean the throttle body','Test the throttle position sensor']);
add('P0325 P0330','Knock sensor problem',2,'The computer cannot listen properly for engine knock, so it may reduce power.',['Check the sensor plug and wires','Test the sensor before replacing it']);
add('P0401 P0403 P0404 P0405 P0406','Exhaust recirculation (EGR) valve problem',2,'This valve sends a little exhaust back to the engine. If it sticks open, the engine can shake or stall at idle.',['Check the valve plug and wires','Remove the valve and clean off carbon','Replace it if it sticks']);
add('P0440 P0441 P0442 P0443 P0455 P0456 P0457','Petrol vapour system fault',1,'The system that traps petrol vapour has a leak or a bad valve. It rarely causes shaking.',['Tighten the petrol cap and check its rubber seal','Look for cracked vapour hoses','Check the purge valve'],'This is about the petrol tank, not the LPG tank. If you smell gas, have the car checked before driving.');
add('P0500 P0501','Vehicle speed sensor problem',2,'The computer is not getting a good speed reading.',['Check the sensor plug and wires','Check whether the speedometer works','Have the speed sensor tested']);
add('P0505 P0506 P0507 P0508 P0509','Idle speed is not under control',2,'The engine cannot hold a steady speed when stopped. This can cause stalling.',['Clean the throttle body and idle air passage','Look for vacuum leaks','Check the idle air control valve'],'A badly set LPG map can also make the idle rough. Compare it with petrol.');
add('P0562','Battery voltage is low',2,'The car is not getting enough electrical power. This can cause hard starting and strange faults.',['Clean and tighten the battery terminals','Test the battery','Test the alternator']);
add('P0563','Battery voltage is too high',3,'Too much voltage can damage the car’s electronics.',['Test the alternator output','Check the battery terminals','Have the charging control checked']);
add('P0601 P0604 P0605 P0606','Engine computer internal fault',3,'The engine computer reports a problem inside itself.',['Check battery voltage and ground wires first','Clear the code and see if it returns','Have a specialist confirm it before replacing the computer']);
add('P0622','Alternator control circuit fault',2,'The computer cannot control battery charging correctly.',['Check the alternator plug and wires','Test the alternator','Check the battery']);
add('P0700','The gearbox has saved a fault',2,'This only says that the gearbox computer has its own code. The real reason is stored there.',['Check the gearbox fluid level the correct way','Have the gearbox computer scanned for its own code']);
add('P0730 P0731 P0732 P0733 P0734 P0740 P0741','Gearbox is slipping or not locking correctly',3,'The gearbox speed does not match what the computer expects.',['Check the gearbox fluid level and condition','Avoid hard driving','Have a gearbox specialist test it']);

add('P0100 P0101 P0102 P0103','Air flow (MAF) sensor problem',2,'The computer cannot trust the reading of air entering the engine. Power and idle can suffer.',['Check the air filter and air hoses','Check the sensor plug and wires','Clean the sensor with proper MAF cleaner, or replace it']);
add('P0087 P0088 P0190 P0191 P0192 P0193','Fuel pressure problem',3,'The fuel pressure, or the sensor that reads it, is outside its normal range. The engine can lose power or stop.',['Replace the fuel filter if it is old','Check for fuel leaks, without opening high-pressure pipes','Have the fuel pressure tested by a mechanic']);
add('P0299','Turbo pressure is too low',2,'The turbo is not giving enough air, so the car feels weak.',['Look for split or loose turbo hoses','Check the air filter','Have the turbo control valve and turbo tested']);
add('P0234','Turbo pressure is too high',3,'Too much turbo pressure can damage the engine.',['Avoid hard acceleration','Check the turbo control hoses and valve','Have the turbo tested']);
add('P0380 P0670 P0671 P0672 P0673 P0674 P0675 P0676','Glow plug problem',2,'Glow plugs warm a diesel engine for starting. A fault makes cold starts hard.',['Test the glow plugs','Check the glow plug relay and fuse','Check the wires']);
add('P2002 P2452 P2453 P2463','Diesel soot filter (DPF) problem',2,'The filter that catches soot is blocked or its sensor is faulty.',['Check the DPF pressure sensor and its hoses','Fix engine faults before cleaning the filter','Ask a mechanic whether a cleaning cycle is safe']);

const diesel=['Check the fuel filter and look for air in the fuel lines','Have the injectors tested','Check engine compression'];
function explain(code,fuel='petrol'){
  if(C[code]){
    const c={code,known:true,...C[code]};
    if(fuel==='diesel'&&/^P03(0\d|1[0-2])$/.test(code))c.checks=diesel;
    c.checks=c.checks.filter(x=>fuel==='lpg'||!x.startsWith('LPG:')).map(x=>x.replace('LPG:',''));
    if(fuel!=='lpg')delete c.lpg;
    return c;
  }
  const area={P:'engine or gearbox',C:'brakes, steering or suspension',B:'body electronics',U:'communication between the car’s computers'}[code[0]];
  const maker=code[1]==='1'||(code[0]==='P'&&code[1]==='3');
  return{code,known:false,title:`Fault in the ${area}`,level:2,means:`This app does not have a full explanation for ${code}.${maker?' It may be a code used only by your car’s maker.':''}`,checks:[`Search for “${code}” with your car’s make, model and year`,'Show the exact code to a mechanic']};
}
// What to do first when several codes belong together.
function advice(list,fuel='petrol'){
  const has=r=>list.some(c=>r.test(c)),mis=has(/^P03(0\d|1[0-2])$/),lean=has(/^P017[14]$/),rich=has(/^P017[25]$/),timing=has(/^P0(335|339|340|344)$/);
  if(has(/^P0016$/))return'Have the timing belt or chain checked before anything else.';
  if(timing)return'Start with the crankshaft or camshaft sensor. It can cause stalling and hard starting.';
  if(has(/^P02(0[1-9]|1[0-2])$/))return'Start with the injector wires, especially at the plugs.';
  if(mis&&lean)return'Look for an air leak or weak fuel supply first. Too little fuel can cause the misfire too. Then check plugs and coils.';
  if(mis&&rich)return'Find out why the engine gets too much fuel first. Then check plugs and coils.';
  if(mis&&fuel==='diesel')return'Start with the fuel filter, then have the injectors tested.';
  if(mis)return'Start with the spark plugs, then the coils. They are the easiest parts to check for a misfire.';
  if(list.includes('P0171')&&list.includes('P0174'))return'Both sides lack fuel, so look for one shared cause: an air leak or weak fuel pressure.';
  if(!list.length)return'';
  const top=list.map(c=>explain(c,fuel)).sort((a,b)=>b.level-a.level)[0];
  return top.checks[0]+'.';
}
root.CODES={explain,advice,all:C};
if(typeof module!=='undefined')module.exports=root.CODES;
})(globalThis);
