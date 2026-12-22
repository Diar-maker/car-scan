// Talks to an ELM327-type OBD2 adapter. No screen code in here.
(function(root){
const hex=s=>s.match(/../g).map(x=>parseInt(x,16));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const ERR=/NO DATA|UNABLE TO CONNECT|ERROR|STOPPED|BUFFER FULL|LV RESET|LP ALERT|ACT ALERT|^\?$/;

// SAFETY: the only commands send() accepts. Adapter settings (AT...), and
// OBD2 modes 01, 02, 03 and 07, which only read. Every write, test or
// programming mode is blocked. Erasing codes (mode 04) has one separate door:
// Car.erase(), which refuses unless the car confirms that the engine is off.
const SAFE=/^(AT(Z|I|E0|L0|S1|H[01]|AT1|SP[0-9]|DPN|RV)|01[0-9A-F]{2}|02[0-9A-F]{2}00|03|07)$/;

// CAN cars: several computers can answer at once, so replies are sorted by sender.
function parseCan(raw,wide){
  const messages=[],open={};let error=null;
  for(let l of raw.toUpperCase().replace(/\0/g,'').split(/[\r\n]+/)){
    l=l.replace(/SEARCHING\.*/,'').trim();if(!l)continue;
    if(ERR.test(l)){error=l;continue}
    const t=l.split(/\s+/),n=wide?4:1,id=t.slice(0,n).join('');
    if(!(wide?/^[0-9A-F]{8}$/:/^[0-9A-F]{3}$/).test(id))continue;
    const b=t.slice(n).map(x=>parseInt(x,16));if(!b.length||b.some(isNaN))continue;
    const kind=b[0]>>4;
    if(kind===0)messages.push(b.slice(1,1+b[0]));
    else if(kind===1)open[id]={need:(b[0]&15)*256+b[1],d:b.slice(2),next:1};
    else if(kind===2&&open[id]){
      const m=open[id];if((b[0]&15)!==m.next){m.bad=true;continue}
      m.next=(m.next+1)&15;m.d.push(...b.slice(1));
      if(m.d.length>=m.need&&!m.bad){messages.push(m.d.slice(0,m.need));delete open[id]}
    }
  }
  if(Object.keys(open).length)error='INCOMPLETE';
  return{messages,error};
}

// Raw adapter text -> {messages:[[bytes]], error}
function parse(raw){
  const messages=[];let error=null,need=0,multi='';
  const flush=()=>{if(multi){messages.push(hex(multi).slice(0,need||undefined));multi='';need=0}};
  for(let l of raw.toUpperCase().replace(/\0/g,'').split(/[\r\n]+/)){
    l=l.replace(/SEARCHING\.*/,'').replace(/BUS INIT: ?\.*(OK)?/,'').trim();
    if(!l)continue;
    if(ERR.test(l)){error=l;continue}
    const c=l.replace(/\s/g,'');
    const seg=c.match(/^([0-9A-F]):((?:[0-9A-F]{2})+)$/);
    if(seg){multi+=seg[2];continue}
    if(/^[0-9A-F]{3}$/.test(c)){flush();need=parseInt(c,16);continue}
    flush();
    if(/^([0-9A-F]{2})+$/.test(c))messages.push(hex(c));
  }
  flush();
  return{messages,error};
}
const dtc=(a,b)=>'PCBU'[a>>6]+((a>>4)&3)+(a&15).toString(16).toUpperCase()+b.toString(16).toUpperCase().padStart(2,'0');
function dtcs(messages,reply){
  const out=[];
  for(const m of messages){
    if(m[0]!==reply)continue;
    let d=m.slice(1);
    if(d.length%2)d=d.slice(1,1+d[0]*2);      // CAN cars put a count first; J1850 cars do not
    for(let i=0;i+1<d.length;i+=2)if(d[i]||d[i+1]){const c=dtc(d[i],d[i+1]);if(!out.includes(c))out.push(c)}
  }
  return out;
}
const pct=a=>(a-128)*100/128;
const PID={
  temp:['05',1,a=>a-40],
  st1:['06',1,pct],lt1:['07',1,pct],st2:['08',1,pct],lt2:['09',1,pct],
  map:['0B',1,a=>a],rpm:['0C',2,(a,b)=>(a*256+b)/4],speed:['0D',1,a=>a],maf:['10',2,(a,b)=>(a*256+b)/100],since:['31',2,(a,b)=>a*256+b],lit:['21',2,(a,b)=>a*256+b]
};

class Car{
  constructor(link){this.link=link;this.buf='';this.queue=Promise.resolve();this.pids=new Set();link.onData=t=>{this.buf+=t;if(this.buf.includes('>')&&this.done)this.done()}}
  // One command at a time: the adapter gets confused by overlapping ones.
  send(cmd,ms=4000){if(!SAFE.test(cmd))return Promise.reject(Error('blocked'));return this._line(cmd,ms)}
  _line(cmd,ms){const p=this.queue.then(()=>this._send(cmd,ms));this.queue=p.catch(()=>{});return p}
  async _send(cmd,ms){
    try{return await this._raw(cmd,ms)}
    catch(e){ // a late answer must not be mistaken for the next command's answer
      if(e.message==='timeout'&&cmd!=='ATI'){await wait(200);try{await this._raw('ATI',1500)}catch(_){}}
      throw e;
    }
  }
  _raw(cmd,ms){
    return new Promise((ok,no)=>{
      const end=()=>{clearTimeout(t);this.done=null};
      const t=setTimeout(()=>{end();no(Error('timeout'))},ms);
      this.buf='';
      this.done=()=>{end();const r=this.buf.slice(0,this.buf.indexOf('>'));this.buf='';ok(r.split(/[\r\n]+/).filter(l=>l.replace(/\s/g,'').toUpperCase()!==cmd).join('\r'))};
      Promise.resolve(this.link.write(cmd+'\r')).catch(e=>{end();no(e)});
    });
  }
  async start(){
    try{await this.send('ATZ',5000)}catch(e){throw Error('adapter')}
    for(const c of['ATE0','ATL0','ATS1','ATH0','ATAT1'])await this.send(c);
    // Automatic first, then every car language by name in case the search misses it.
    for(const p of[0,6,7,8,9,3,5,4,1,2]){
      let r;try{await this.send('ATSP'+p);r=parse(await this.send('0100',p?8000:20000))}catch(e){continue}
      if(!r.messages.some(m=>m[0]===0x41&&m[1]===0))continue;
      const n=+(await this.send('ATDPN')).replace(/[^0-9A-F]/gi,'').slice(-1);
      if(n>=6&&n<=9){await this.send('ATH1');this.can=n%2?'wide':'short';r=this.read(await this.send('0100',8000))}
      this._mask(r,0);
      if(this.pids.has(0x20))try{this._mask(this.read(await this.send('0120')),0x20)}catch(e){}
      return;
    }
    throw Error('car');
  }
  read(raw){return this.can?parseCan(raw,this.can==='wide'):parse(raw)}
  _mask(r,base){for(const m of r.messages)if(m[0]===0x41&&m[1]===base)for(let i=0;i<32;i++)if(m[2+(i>>3)]&(128>>(i&7)))this.pids.add(base+i+1)}
  async get(name){
    const[p,n,f]=PID[name],id=parseInt(p,16);
    if(!this.pids.has(id))return null;
    const m=this.read(await this.send('01'+p)).messages.find(m=>m[0]===0x41&&m[1]===id&&m.length>=2+n);
    return m?f(...m.slice(2)):null;
  }
  async volts(){const m=(await this.send('ATRV')).match(/(\d+\.\d+)/);return m?+m[1]:null}
  async closedLoop(){
    if(!this.pids.has(3))return null;
    const m=this.read(await this.send('0103')).messages.find(m=>m[0]===0x41&&m[1]===3);
    return m?m[2]===2:null;
  }
  async codes(mode){
    const r=this.read(await this.send(mode,8000)),reply=mode==='03'?0x43:0x47;
    if(r.messages.some(m=>m[0]===reply))return{ok:r.error!=='INCOMPLETE',list:dtcs(r.messages,reply)};
    return{ok:r.error==='NO DATA',list:[]};
  }
  async scan(step=()=>{}){
    step('Asking about the engine light');
    const s=this.read(await this.send('0101')).messages.filter(m=>m[0]===0x41&&m[1]===1);
    if(!s.length)throw Error('car');
    const light=s.some(m=>m[2]&128),count=s.reduce((n,m)=>n+(m[2]&127),0);
    // Self-tests the car has not finished yet. Several open ones mean the memory was wiped recently.
    const bits=n=>[...Array(8).keys()].filter(i=>n>>i&1).length;
    const notReady=Math.max(...s.map(m=>m.length<6?0:bits((m[3]&7)&(m[3]>>4&7))+bits(m[4]&m[5])));
    step('Reading saved faults');const a=await this.codes('03');
    step('Reading early warnings');const b=await this.codes('07');
    step('Checking temperature and battery');
    const temp=await this.get('temp'),rpm=await this.get('rpm'),volts=await this.volts(),since=await this.get('since'),lit=await this.get('lit');
    let frame=null;
    if(a.list.length){step('Reading the moment it went wrong');try{frame=await this.frame()}catch(e){}}
    return{light,codes:a.list,pending:b.list.filter(c=>!a.list.includes(c)),pendingKnown:b.ok,
      incomplete:!a.ok||(count>0&&!a.list.length),temp,rpm,volts,frame,notReady,since,lit,erased:notReady>=3||(since!=null&&since<80)};
  }
  // The only thing in this app that changes anything: the standard "erase fault codes" request.
  async erase(){
    if(await this.get('rpm')!==0)throw Error('running');
    return this.read(await this._line('04',10000)).messages.some(m=>m[0]===0x44);
  }
  async frame(){
    const g=async p=>{const m=this.read(await this.send('02'+p+'00')).messages.find(m=>m[0]===0x42&&m[1]===parseInt(p,16));return m?m.slice(3):null};
    const c=await g('02');if(!c||c.length<2||!(c[0]||c[1]))return null;
    const out={code:dtc(c[0],c[1])};
    for(const k of['temp','rpm','speed']){const[p,n,f]=PID[k],d=await g(p);if(d&&d.length>=n)out[k]=f(...d)}
    return out;
  }
}

// Compares fuel correction on petrol and LPG. 10% is the usual workshop rule of thumb.
function compare(p,l){
  const worst=r=>[r.b1,r.b2].filter(x=>x!=null).reduce((a,b)=>Math.abs(b)>Math.abs(a)?b:a,0);
  const a=worst(p),b=worst(l),bad=x=>Math.abs(x)>=10,way=x=>x>0?'too little fuel or too much air':'too much fuel';
  if(!bad(a)&&bad(b))return{who:'lpg',title:'The LPG system is the likely cause',text:`Petrol looks normal, but on LPG the engine sees ${way(b)}.`,todo:['Replace the LPG filters if they are old','Have the LPG pressure and reducer checked','Have the LPG injectors tested, then the LPG map calibrated']};
  if(bad(a)&&bad(b)&&a*b>0)return{who:'both',title:'Look at parts both fuels share',text:`On both fuels the engine sees ${way(a)}.`,todo:a>0?['Look and listen for a split vacuum hose or intake leak','Check for an exhaust leak before the oxygen sensors','Test the MAP and oxygen sensors']:['Check the engine air filter','Test the MAP and oxygen sensors','Check that no fuel is leaking into the engine: a petrol injector, or an LPG injector that does not close']};
  if(bad(a)&&bad(b))return{who:'both',title:'Each fuel has a different problem',text:`On petrol the engine sees ${way(a)}. On LPG it sees ${way(b)}.`,todo:['Fix the petrol side first','Then have the LPG map calibrated','Repeat this test']};
  if(bad(a))return{who:'petrol',title:'The petrol side is the likely cause',text:`LPG looks normal, but on petrol the engine sees ${way(a)}.`,todo:['Check petrol pressure','Check the petrol injectors, which can clog when the car runs mostly on LPG','Fill with fresh petrol if the fuel is old']};
  return{who:'none',title:'The fuel mixture looks fine on both',text:'This test did not find a mixture problem at idle.',todo:['If it still shakes, check spark plugs and coils','Scan again right after the problem happens']};
}

// Bluetooth LE link. Known serial services used by OBD2 adapters.
const SERVICES=[0xfff0,0xffe0,0x18f0,'e7810a71-73ae-499d-8c15-faa9aef0c3f2','6e400001-b5a3-f393-e0a9-e50e24dcca9e'];
async function bluetooth(onLost){
  const dev=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:SERVICES});
  dev.addEventListener('gattserverdisconnected',onLost);
  const gatt=await dev.gatt.connect(),enc=new TextEncoder(),dec=new TextDecoder();
  for(const id of SERVICES){
    let chars;try{chars=await(await gatt.getPrimaryService(id)).getCharacteristics()}catch(e){continue}
    const rx=chars.find(c=>c.properties.notify||c.properties.indicate);
    const can=c=>c.properties.write||c.properties.writeWithoutResponse;
    const tx=chars.find(c=>c!==rx&&can(c))||chars.find(can);
    if(!rx||!tx)continue;
    const link={onData(){},close:()=>gatt.disconnect(),async write(s){
      const b=enc.encode(s);
      for(let i=0;i<b.length;i+=20){const part=b.slice(i,i+20);
        if(tx.properties.write)await(tx.writeValueWithResponse?tx.writeValueWithResponse(part):tx.writeValue(part));
        else await(tx.writeValueWithoutResponse?tx.writeValueWithoutResponse(part):tx.writeValue(part));}
    }};
    try{
      rx.addEventListener('characteristicvaluechanged',e=>link.onData(dec.decode(e.target.value)));
      await rx.startNotifications();
      const probe=new Car(link);await probe.send('ATI',2500);
      return link;
    }catch(e){link.onData=()=>{}}
  }
  gatt.disconnect();throw Error('adapter');
}

// A pretend adapter and car, for the demo and the tests.
function pretend(o={}){
  const s=Object.assign({codes:['0300','0171'],pending:['0302'],fuel:'petrol',running:true,delay:25,trims:{petrol:[4,3],lpg:[19,17]}},o);
  const h=n=>Math.max(0,Math.min(255,Math.round(n))).toString(16).toUpperCase().padStart(2,'0'),j=n=>(Math.random()-.5)*n;
  const list=(r,c)=>{const a=c.slice();while(a.length%3||!a.length)a.push('0000');const out=[];for(let i=0;i<a.length;i+=3)out.push(r+' '+a.slice(i,i+3).map(x=>x.slice(0,2)+' '+x.slice(2)).join(' '));return out.join('\r')};
  const val=p=>{const rpm=s.running?(s.fuel==='lpg'?690+j(170):720+j(30)):0,t=s.trims[s.fuel];
    return{'00':'BE 3F B8 10','01':h((s.codes.length?128:0)+s.codes.length)+(s.wiped?' 07 65 65':' 07 65 00'),'03':'02 02','04':h(70),'05':h(s.temp??129),'06':h(128+(j(3))*1.28),'07':h(128+t[0]*1.28),'08':h(128+j(3)*1.28),'09':h(128+t[1]*1.28),'0B':h(s.running?36+j(4):99),'0C':h(Math.floor(rpm*4/256))+' '+h(Math.floor(rpm*4)%256),'0D':'00'}[p]};
  const reply=c=>{
    if(c==='ATZ')return'ELM327 v1.5';if(c==='ATI')return'ELM327 v1.5';if(c==='ATDPN')return'A2';if(c==='ATRV')return s.running?'14.1V':'12.4V';if(c.startsWith('AT'))return'OK';
    if(c==='04'){if(s.running)return'7F 04 22';s.codes=[];s.pending=[];s.wiped=true;return'44'}if(c==='03')return list('43',s.codes);if(c==='07')return list('47',s.pending);
    const p=c.slice(2,4);
    if(c.startsWith('02')){if(!s.codes.length)return'NO DATA';const v={'02':s.codes[0].slice(0,2)+' '+s.codes[0].slice(2),'05':h(118),'0C':'1C E8','0D':h(42)}[p];return v?`42 ${p} 00 ${v}`:'NO DATA'}
    const v=val(p);return v?(c==='0100'?'SEARCHING...\r':'')+`41 ${p} ${v}`:'NO DATA';
  };
  const link={state:s,onData(){},close(){},write(t){const c=t.trim();s.log?.push(c);const r=(s.override?.(c))??reply(c);if(r!==false)setTimeout(()=>{const x=r+'\r\r>';for(let i=0;i<x.length;i+=20)link.onData(x.slice(i,i+20))},s.delay)}};
  return link;
}
root.OBD={parse,parseCan,SAFE,dtcs,Car,compare,bluetooth,pretend};
if(typeof module!=='undefined')module.exports=root.OBD;
})(globalThis);
