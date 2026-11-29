/* SPACE EXPLORER / S10.2.0: original, replaceable scenario content.
 * Prototype fiction, not an adaptation of the 80 supplied TV plot summaries.
 * CommonJS + browser UMD. No game state, DOM, world geometry or copyrights.
 */
(function(root,factory){'use strict';var api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.ConveyorSpaceExplorerStories=api;
})(typeof globalThis==='object'?globalThis:this,function(){'use strict';
 var STORY={
  id:'se-silent-tide-001',version:'0.1.0',title:'SILENT TIDE',
  status:'ORIGINAL_PROTOTYPE_UNAPPROVED',
  source_references:[],
  premise:'Along the Sable Crossing, cargo pilots report that the old navigation lanterns are drifting out of alignment. Your survey ship reaches the crossing just as the last lantern begins answering something in the dark.',
  crew:[
   {id:'navigator',name:'MIRA',role:'NAVIGATION',station:'HELM'},
   {id:'scientist',name:'ILEX',role:'SCIENCE',station:'SURVEY'},
   {id:'liaison',name:'VALE',role:'COMMUNICATIONS',station:'SIGNAL'}
  ],
  stages:[
   {id:'navigation',station:'HELM',speaker:'MIRA',
    situation:'The navigation lantern is moving against the current. A convoy approaches the crossing. We can chart a slow, clear arc or follow the lantern to learn why it moved.',
    choices:[
     {id:'wide-arc',label:'PLOT SAFE ARC',summary:'Mira plots a broad detour. The ship stays clear of the drifting light, but the convoy loses time.',effects:{safety:2,knowledge:0,habitat:0}},
     {id:'trace-lantern',label:'TRACE DRIFT',summary:'Mira follows the lantern into the channel. Our sensors record a faint rhythmic signal, but we enter a narrow passage.',effects:{safety:0,knowledge:2,habitat:0}}
    ]},
   {id:'science',station:'SURVEY',speaker:'ILEX',
    situation:'The lanterns are being carried by a slow cloud of living glasslike motes. Their pulse is how they navigate. Ilex recommends observation without disrupting the migration.',
    choices:[
     {id:'dark-observation',label:'LISTEN IN DARK',summary:'Ilex dims the survey beams. The motes weave around the ship and map their route in patient pulses.',effects:{safety:0,knowledge:1,habitat:2}},
     {id:'active-echo',label:'SEND ECHO PULSE',summary:'A sharp echo returns a precise chart, but the nearest motes scatter before gradually gathering again.',effects:{safety:1,knowledge:2,habitat:-1}}
    ]},
   {id:'communications',station:'SIGNAL',speaker:'VALE',
    situation:'The convoy calls for instructions. Vale can broadcast a wide detour or ask the pilots to wait while we adjust a dim, temporary guide for the motes.',
    choices:[
     {id:'convoy-detour',label:'BROADCAST DETOUR',summary:'Vale broadcasts a safe alternate corridor. The convoy turns away from the living migration.',effects:{safety:2,knowledge:0,habitat:1}},
     {id:'gentle-guide',label:'DIM GUIDE LIGHT',summary:'Vale asks the convoy to hold. A muted guide light gives the motes a way through while ships pass one at a time.',effects:{safety:0,knowledge:1,habitat:2}}
    ]}
  ],
  outcomes:{
   quiet:{id:'quiet-passage',title:'QUIET PASSAGE',text:'Your crew leaves a dim, temporary wayfinder. The migrating motes pass undisturbed, and the convoy resumes after a long, astonishing silence.'},
   safe:{id:'safe-crossing',title:'SAFE CROSSING',text:'The convoy takes the long route. Every vessel arrives intact, and the drifting lantern is marked for future study.'},
   uncertain:{id:'unfinished-map',title:'THE UNFINISHED MAP',text:'Your charts are better, but the crossing remains unsettled. The crew transmits its findings and recommends a cautious return survey.'}
  }
 };
 function copy(x){return JSON.parse(JSON.stringify(x));}
 function list(){return [{id:STORY.id,title:STORY.title,status:STORY.status,stages:STORY.stages.length}];}
 function get(id){return id===STORY.id?copy(STORY):null;}
 return Object.freeze({API_MAJOR:1,list:list,get:get,defaultId:STORY.id});
});
