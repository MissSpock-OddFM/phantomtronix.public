/* Conveyor Club S09.9 — portable, deterministic human NPC careers and schedules.
 * Separate from player finance/employment, rendering, dialogue, and world geometry.
 * Dependencies are small read-only population and business service contracts.
 * Browser global: ConveyorHumanLifeCore; Node: require('./human-life-core.js').
 */
(function(root,factory) {
  'use strict';
  var api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.ConveyorHumanLifeCore=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  var API_MAJOR=1,KEY='ccv-human-careers-v1',SCHEMA=1,COUNT=78;
  var has=function(o,k){return Object.prototype.hasOwnProperty.call(o,k);};
  var ROLE={
    bar:['Bartender','Barback'],restaurant:['Cook','Server'],
    diner:['Cook','Server'],postal:['Postal Clerk','Mail Sorter'],
    bank:['Bank Teller','Account Manager'],clinic:['Nurse','Receptionist'],
    dental:['Dental Assistant','Receptionist'],grocery:['Stock Clerk','Cashier'],
    pharmacy:['Pharmacy Assistant','Store Clerk'],hotel:['Desk Clerk','Housekeeper'],
    library:['Librarian','Library Assistant'],cafe:['Barista','Counter Clerk'],
    bakery:['Baker','Counter Clerk'],municipal:['City Clerk','Records Assistant'],
    insurance:['Insurance Agent','Office Assistant'],legal:['Legal Assistant','Office Clerk'],
    accounting:['Bookkeeper','Office Assistant'],hardware:['Sales Clerk','Stock Clerk'],
    arcade:['Arcade Attendant','Arcade Technician'],bookstore:['Bookseller','Stock Clerk'],
    convenience:['Cashier','Stock Clerk'],laundry:['Laundry Attendant','Counter Clerk'],
    'dry-cleaner':['Cleaner','Counter Clerk'],automotive:['Auto Mechanic','Service Clerk'],
    'bicycle-repair':['Bike Mechanic','Service Clerk'],repair:['Repair Technician','Counter Clerk'],
    locksmith:['Locksmith','Counter Clerk'],veterinary:['Vet Assistant','Receptionist'],
    pet:['Pet Store Clerk','Stock Clerk'],florist:['Florist','Delivery Assistant'],
    produce:['Produce Seller','Stock Clerk'],seafood:['Fishmonger','Counter Clerk'],
    barber:['Barber','Receptionist'],tailor:['Tailor','Counter Clerk'],
    donuts:['Baker','Counter Clerk'],toys:['Sales Clerk','Stock Clerk'],
    pawn:['Pawn Clerk','Counter Clerk'],'record-shop':['Record Clerk','Stock Clerk'],
    'bail-bonds':['Office Clerk','Records Assistant']
  };
  var DAYTIME={bank:1,insurance:1,clinic:1,dental:1,postal:1,library:1,municipal:1,legal:1,accounting:1};
  var EARLY={bakery:1,donuts:1,diner:1,produce:1,seafood:1};
  var LATE={bar:1,hotel:1,arcade:1};
  var NEED_TWO={bar:50,clinic:49,postal:48,restaurant:47,diner:46,grocery:45,
    pharmacy:44,hotel:43,bank:42,dental:41,library:40,cafe:39,bakery:38,hardware:37};
  function validHour(h){if(typeof h!=='number'||!Number.isFinite(h)||h<0||h>=24)throw Error('Game hour must be 0..24 exclusive');return h;}
  function validDay(d){if(!Number.isInteger(d)||d<0||d>100000000)throw Error('Game day must be a nonnegative integer');return d;}
  function number3(n){return String(n).padStart(3,'0');}
  function roles(category){return has(ROLE,category)?ROLE[category]:['Store Clerk','Assistant'];}
  function hours(category,tier){
    if(category==='bar')return tier?[19,8]:[18,8]; // 19–03 or 18–02
    if(category==='hotel')return tier?[15,8]:[7,8];
    if(category==='arcade')return tier?[15,8]:[11,8];
    if(has(EARLY,category))return tier?[12,8]:[6,8];
    if(has(DAYTIME,category))return tier?[11,8]:[8,8];
    return tier?[13,8]:[9,8];
  }
  function workDays(category,tier){
    if(has(DAYTIME,category))return tier?[1,2,3,4,5]:[0,1,2,3,4];
    if(has(LATE,category))return tier?[1,2,3,4,5]:[2,3,4,5,6];
    return tier?[2,3,4,5,6]:[0,1,2,3,4];
  }
  function create(opts){
    opts=opts||{};
    var population=opts.population,businesses=opts.businesses,store=opts.storage||null;
    if(!population||typeof population.list!=='function'||typeof population.homeFor!=='function'||
       typeof population.housing!=='function'||!businesses||typeof businesses.list!=='function'||
       typeof businesses.summary!=='function')throw Error('Human life requires population + business services');
    var records=Object.create(null),staff=Object.create(null),status='UNBOUND',fingerprint=null;
    function identitySources(){
      var hs=population.housing(), bs=businesses.summary();
      if(hs.assigned!==COUNT || hs.addressCount!==24 || !bs.ok || bs.commercial!==44)return null;
      var humans=population.list('human'),venues=businesses.list(),byVenue=Object.create(null);
      if(humans.length!==COUNT||venues.length!==44)return null;
      var seen=Object.create(null),houses=[];
      for(var i=0;i<humans.length;i++){
        var h=humans[i],home=population.homeFor(h.id);
        if(h.id!=='human-'+number3(i+1)||!home||!home.address||!Array.isArray(home.door)||
           home.door.length!==2||seen[h.id])return null;
        seen[h.id]=true;
        houses.push({id:h.id,home:home.address,door:home.door.slice()});
      }
      for(var j=0;j<venues.length;j++){
        var v=venues[j];
        if(!v||!v.id||!v.address||typeof v.category!=='string'||!Array.isArray(v.door)||
           v.door.length!==2||has(byVenue,v.address))return null;
        byVenue[v.address]=v;
      }
      venues.sort(function(a,b){return a.address.localeCompare(b.address);});
      var sig=JSON.stringify({homes:houses.map(function(h){return [h.id,h.home];}),
        businesses:venues.map(function(b){return [b.id,b.address,b.name,b.category];})});
      return {humans:houses,venues:venues,byVenue:byVenue,signature:sig};
    }
    function shift(v,tier){
      var ts=hours(v.category,tier);
      return {role:roles(v.category)[tier],start:ts[0],duration:ts[1],
        days:workDays(v.category,tier)};
    }
    function generate(src){
      // Every business receives one person, then 34 two-person sites chosen
      // by category demand, not random NPC creation. 44+34=78 assignments.
      var priority=src.venues.slice().sort(function(a,b){
        var da=has(NEED_TWO,a.category)?NEED_TWO[a.category]:0;
        var db=has(NEED_TWO,b.category)?NEED_TWO[b.category]:0;
        return db-da||a.address.localeCompare(b.address);
      });
      var slots=src.venues.map(function(b){return {venue:b,tier:0};});
      priority.slice(0,COUNT-src.venues.length).forEach(function(b){slots.push({venue:b,tier:1});});
      if(slots.length!==COUNT)throw Error('Job slot coverage invariant failed');
      var available=src.humans.slice(),assigned=Object.create(null);
      slots.forEach(function(slot){
        var b=slot.venue,choice=-1,best=Infinity;
        for(var k=0;k<available.length;k++){
          var home=available[k];
          // Simple Manhattan proximity heuristic for workplace selection,
          // NOT a street-route/ETA/pathfinding claim.
          var d=Math.abs(home.door[0]-b.door[0])+Math.abs(home.door[1]-b.door[1]);
          if(d<best-1e-9 || (d===best && home.id<available[choice].id)){
            best=d;choice=k;
          }
        }
        if(choice<0)throw Error('Not enough residents for every workplace');
        var picked=available.splice(choice,1)[0],t=shift(b,slot.tier);
        assigned[picked.id]={residentId:picked.id,homeAddress:picked.home,
          employerId:b.id,workAddress:b.address,role:t.role,shiftStart:t.start,
          shiftHours:t.duration,workDays:t.days.slice(),staffTier:slot.tier};
      });
      if(available.length!==0)throw Error('Unassigned human residents');
      return assigned;
    }
    function validateSaved(save,src){
      if(!save || save.schema!==SCHEMA || save.signature!==src.signature ||
         !save.assignments || typeof save.assignments!=='object' || Array.isArray(save.assignments))return false;
      var keys=Object.keys(save.assignments),counts=Object.create(null);
      if(keys.length!==COUNT)return false;
      for(var i=0;i<src.humans.length;i++){
        var h=src.humans[i],p=save.assignments[h.id];
        if(!p||p.residentId!==h.id||p.homeAddress!==h.home||
           typeof p.workAddress!=='string'||!has(src.byVenue,p.workAddress)||
           p.employerId!==src.byVenue[p.workAddress].id||
           typeof p.role!=='string'||!p.role||p.role.length>60||
           !Number.isInteger(p.staffTier)||(p.staffTier!==0&&p.staffTier!==1)||
           !Number.isInteger(p.shiftStart)||p.shiftStart<0||p.shiftStart>=24||
           !Number.isInteger(p.shiftHours)||p.shiftHours<4||p.shiftHours>12||
           !Array.isArray(p.workDays)||p.workDays.length!==5 ||
           p.workDays.some(function(d,j){return !Number.isInteger(d)||d<0||d>6||(j&&d<=p.workDays[j-1]);}))return false;
        counts[p.workAddress]=(counts[p.workAddress]||0)+1;
      }
      return src.venues.every(function(v){return counts[v.address]>=1&&counts[v.address]<=2;}) &&
        src.venues.filter(function(v){return counts[v.address]===2;}).length===34;
    }
    function bind(){
      // Never expose old employment if a later catalog rebind fails validation.
      records=Object.create(null);staff=Object.create(null);
      fingerprint=null;status='UNBOUND';
      var src=identitySources();
      if(!src){status='DEPENDENCIES_UNBOUND';return {ok:false,status:status};}
      var next,raw=null,readError=false;
      if(store && typeof store.getItem==='function')try{raw=store.getItem(KEY);}
      catch(ignored){readError=true;}
      if(raw!==null&&raw!==undefined&&raw!==''){
        var decoded;
        try{decoded=JSON.parse(raw);}
        catch(ignored){status='CORRUPT_LIFE_SAVE';return {ok:false,status:status};}
        if(!validateSaved(decoded,src)){status='LIFE_MIGRATION_REQUIRED';return {ok:false,status:status};}
        next=decoded.assignments;status='RESTORED';
      }else{
        next=generate(src);
        if(!validateSaved({schema:SCHEMA,signature:src.signature,assignments:next},src))
          throw Error('Generated employment failed validation');
        status=readError?'ASSIGNED_STORAGE_UNAVAILABLE':'ASSIGNED_EPHEMERAL';
        if(!readError&&store&&typeof store.setItem==='function'){
          try{store.setItem(KEY,JSON.stringify({schema:SCHEMA,signature:src.signature,
            assignments:next}));status='ASSIGNED_AND_SAVED';}
          catch(ignored){status='ASSIGNED_STORAGE_UNAVAILABLE';}
        }
      }
      records=Object.create(null);staff=Object.create(null);
      src.venues.forEach(function(v){staff[v.address]=[];});
      src.humans.forEach(function(h){
        var r=next[h.id];
        records[h.id]={residentId:h.id,homeAddress:r.homeAddress,
          employerId:r.employerId,workAddress:r.workAddress,role:r.role,
          shiftStart:r.shiftStart,shiftHours:r.shiftHours,
          workDays:r.workDays.slice(),staffTier:r.staffTier};
        staff[r.workAddress].push(h.id);
      });
      Object.keys(staff).forEach(function(k){staff[k].sort();});
      fingerprint=src.signature;
      return summary();
    }
    function get(id){
      if(typeof id!=='string'||!has(records,id))return null;
      var r=records[id];return Object.assign({},r,{workDays:r.workDays.slice()});
    }
    function list(){return Object.keys(records).sort().map(get);}
    function staffAt(address){return has(staff,address)?staff[address].slice():[];}
    function summary(){
      var list0=list(),atWorkplaces=Object.keys(staff).filter(function(k){return staff[k].length>0;});
      return {ok:!!fingerprint,status:status,humansAssigned:list0.length,
        businessesStaffed:atWorkplaces.length,soloStaffed:atWorkplaces.filter(function(k){return staff[k].length===1;}).length,
        doubleStaffed:atWorkplaces.filter(function(k){return staff[k].length===2;}).length,
        sourceCatalogFingerprint:!!fingerprint,
        playerEmploymentTouched:false,worldMovementImplemented:false};
    }
    function at(id,h,day){
      var r=get(id);if(!r)return null;
      h=validHour(h);day=validDay(day===undefined?0:day);
      var home=population.homeFor(id),biz=businesses.at(r.workAddress);
      if(!home||!biz)return null;
      var pos=day*24+h,active=null,duration=r.shiftHours,commute=0.5;
      // Include previous day's overnight shift and commutes after midnight.
      for(var offset=-1;offset<=0;offset++){
        var workday=day+offset,weekday=((workday%7)+7)%7;
        if(r.workDays.indexOf(weekday)<0)continue;
        var start=workday*24+r.shiftStart,end=start+duration;
        if(pos>=start-commute&&pos<start){active='commute-to-work';break;}
        if(pos>=start&&pos<end){active='work';break;}
        if(pos>=end&&pos<end+commute){active='commute-home';break;}
      }
      if(!active){
        var late=r.shiftStart>=18||r.shiftStart===15&&r.shiftHours>=8;
        var sleepStart=late?3:23,sleepEnd=late?10:6;
        if(sleepStart<sleepEnd ? h>=sleepStart&&h<sleepEnd : h>=sleepStart||h<sleepEnd)
          active='sleep';
        else if(h>=11+(parseInt(id.slice(-3),10)%3)&&h<13+(parseInt(id.slice(-3),10)%3))
          active='errands';
        else if(h>=17&&h<21)active='social';
        else active='home';
      }
      var dest=active==='work'||active==='commute-to-work'?biz.door:home.door;
      if(active==='errands'||active==='social')dest=null;
      return {residentId:id,dayIndex:day,weekday:day%7,hour:h,activity:active,
        homeAddress:r.homeAddress,workAddress:r.workAddress,employerId:r.employerId,
        role:r.role,onDuty:active==='work',onStreet:active==='commute-to-work'||
        active==='commute-home'||active==='errands'||active==='social',
        targetAddress:dest?(active==='work'||active==='commute-to-work'?r.workAddress:r.homeAddress):null,
        targetDoor:dest?dest.slice():null};
    }
    function street(h,day,capacity){
      validHour(h);validDay(day);
      if(!Number.isInteger(capacity)||capacity<0||capacity>COUNT)throw Error('Street capacity must be 0..78');
      var candidates=Object.keys(records).sort().filter(function(id){return at(id,h,day).onStreet;});
      if(!candidates.length||!capacity)return [];
      var start=(Math.floor(h)+day)%candidates.length,result=[];
      for(var i=0;i<Math.min(capacity,candidates.length);i++)result.push(at(candidates[(start+i)%candidates.length],h,day));
      return result;
    }
    function dayPlan(id,day){
      validDay(day);if(!get(id))return null;
      var entries=[],prev=null;
      for(var h=0;h<24;h+=0.5){
        var v=at(id,h,day);
        if(v.activity!==prev){entries.push({hour:h,activity:v.activity,targetAddress:v.targetAddress});prev=v.activity;}
      }
      return {residentId:id,dayIndex:day,events:entries};
    }
    return Object.freeze({API_MAJOR:API_MAJOR,key:KEY,bind:bind,get:get,list:list,
      staffAt:staffAt,summary:summary,at:at,street:street,dayPlan:dayPlan});
  }
  // Pure clock adapter: owns ONLY the NPC calendar and its independent save key.
  // The game's existing sky/hour controls remain authoritative for time of day.
  function createClock(opts){
    opts=opts||{};
    var store=opts.storage||null,KEY='ccv-human-calendar-v1',day=0;
    var lastHour=validHour(opts.initialHour===undefined?18:opts.initialHour);
    try {
      if(store&&typeof store.getItem==='function'){
        var saved=JSON.parse(store.getItem(KEY)||'null');
        if(saved&&saved.schema===1&&Number.isInteger(saved.dayIndex)&&saved.dayIndex>=0&&saved.dayIndex<=100000000)
          day=saved.dayIndex;
      }
    }catch(ignored){/* unavailable or corrupt calendar: safe new game-day fallback */}
    function observe(hour,auto){
      hour=validHour(hour);
      if(auto!==false && lastHour>=20 && hour<4){
        day++;
        try{if(store&&typeof store.setItem==='function')
          store.setItem(KEY,JSON.stringify({schema:1,dayIndex:day}));}
        catch(ignored){/* no browser persistence available */}
      }
      lastHour=hour;
      return day;
    }
    function setHour(hour){lastHour=validHour(hour);}
    return Object.freeze({day:function(){return day;},observe:observe,setHour:setHour,key:KEY});
  }
  return Object.freeze({API_MAJOR:API_MAJOR,create:create,createClock:createClock});
});
