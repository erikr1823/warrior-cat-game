// The stored book contains only rune IDs. Balance values always come from this build.
export const runeRows=[
  [
    ["ember","Fire","#ff9962","Burn the ground for two more hits."],
    ["ice","Frost","#91edff","Slow ordinary foes by 65% for 2s."],
    ["storm","Storm","#9fbeff","Arc to a nearby foe for half damage."],
    ["shade","Shadow","#d3a4ff","Double damage below 35% health."]
  ],
  [
    ["hit","On hit","#ffd485","When you hit a foe",6,1],
    ["dash","On dash","#78ebdb","When your dash ends",4.5,1.1],
    ["kill","On kill","#ff9496","When you defeat a foe",5,1.15],
    ["skill","Hero skill","#ffe29d","With your hero skill",4,1.85]
  ],
  [
    ["fork","Split","#8ec8ff","Fork lightning to two more foes."],
    ["echo","Echo","#ffdd87","Repeat at 60% power after 0.5s."],
    ["pull","Vortex","#86f6cf","Pull nearby foes into the blast."],
    ["meteor","Meteor","#ff927a","A slower, wider hit for 40% more."]
  ]
].map((row,i)=>row.map(([id,name,color,detail,cooldown,scale],j)=>({
  id,name,color,detail,cooldown,scale,index:i*4+j
})));

const samples=[["ember","hit","fork"],["ice","dash","pull"],["storm","kill","echo"]];
export function spellBook(raw){
  const slot=[0,1,2].includes(raw?.slot)?raw.slot:0;
  const pages=samples.map((defaults,n)=>defaults.map((fallback,i)=>{
    const id=raw?.pages?.[n]?.[i];
    return runeRows[i].some(r=>r.id===id)?id:fallback;
  }));
  return {slot,pages};
}

const spells=[
  ["Cinderfork","Twin Embers","Firewhirl","Sunfall"],
  ["Frostfang","Winter Echo","Glacier Well","Hailstone"],
  ["Tempest","Rolling Thunder","Eye of the Storm","Skybreaker"],
  ["Nightfang","Hollow Echo","Black Star","Eclipse"]
];

const forms=[
  ["Azure Wyrm","#66dcff","Blue fire sweeps through the back line."],
  ["Icebound","#9cfcff","Ice spires burst after 0.8s, slowing foes."],
  ["Skyfall Choir","#ffd276","A storm hunts foes with three bolts."],
  ["Shadow Twin","#d79eff","A copy of your pet fires two more shots."]
];
export function weave(ids,evolved=false){
  const [element,trigger,modifier]=runeRows.map((row,i)=>row.find(r=>r.id===ids[i]));
  const name=spells[element.index][modifier.index-8];
  const powerAt=level=>(12+Math.min(34,level)*1.5)*trigger.scale*(modifier.id==="meteor"?1.4:1);
  const form=forms[element.index];
  return {element,trigger,modifier,ids:ids.slice(),evolved,base:name,name:evolved?form[0]:name,
    color:evolved?form[1]:element.color,detail:form[2],cooldown:trigger.cooldown,powerAt};
}
