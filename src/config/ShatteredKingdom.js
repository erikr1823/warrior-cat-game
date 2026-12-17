import { guardians } from "./BiomeBosses.js";

// Map positions are in the painting's original 1536 × 1024 coordinate space.
// Enemy indices are grouped by pursuit, ranged and heavy roles.
const route=[
  ["Crown Gate",207,888,"defend","Light the gatehouse","The king’s bell rang once and broke into ten notes. Behind the gate, Ironmane still fights an army that left years ago.","The first bell wakes the town. A root curls through the gate, carrying a second note.",[0,0,1]],
  ["Summer Hollow",733,847,"rescue","Free the forester","A forester heard the roots singing. Briarhart sealed her inside a tree before she could follow the sound.","The forester brings a seed home. Moonlight pours from its cracked shell.",[2,2,3]],
  ["Moonwell",1334,827,"hunt","Break the night watch","Vesper’s scouts steal every sound that crosses the grove. Follow their silver tracks to the moonwell.","The stolen voices return. One whispers the name of a buried king.",[4,5,4]],
  ["Jackal’s Rest",1337,524,"relay","Wake the burial lamps","Akhru kept the royal dead asleep for a thousand years. Something has been knocking from the other side.","The tomb opens from within. A trail of blue paw prints leads into the mist.",[6,7,7]],
  ["Veil Chapel",889,478,"rescue","Find the lost sexton","The sexton can name every soul in the graveyard except the one wearing the king’s crown.","The sexton remembers a dragon at the forge, begging to be rid of its crown.",[8,9,6]],
  ["Emberfall",211,423,"defend","Temper the iron seal","Caldera guards the last fire hot enough to reshape the bell. Keep the forge burning through the siege.","In the cooling iron, a royal inscription appears. Its final line has been scratched out.",[10,10,11]],
  ["Gilded Archive",207,199,"hunt","Defeat the oathkeepers","The missing verse survives in Lexara’s archive. The lion sentinels have orders to burn anyone who reads it.","The verse binds ten guardians to one dragon. Each bell you recover loosens the spell.",[12,4,12]],
  ["Sporelight Vault",538,210,"rescue","Rescue the apothecary","Blighttail feeds the curse with spores. A trapped apothecary has a cure, if you can bring him out.","The antidote clears the pass. A bell rings deep inside the glacier.",[13,9,13]],
  ["Frostwatch",1350,177,"relay","Rekindle the ice beacons","The last watchtower still faces the castle. Rimehide froze its beacons to keep the dragon from finding us.","The ice melts. Across the bridge, Ossaryn lowers his head and waits for the final note.",[6,5,14]],
  ["The Hollow Crown",956,181,"final","Unbind the crown","Ossaryn shattered the bell to stop the crown from commanding his army. Carry the nine notes into the Bone Crypt and set him free.","The tenth note rings. Ossaryn sheds his chains and the dead lie still. At dawn, the gates open from inside. For the first time in years, the bell calls everyone home.",[15,9,7]]
];
export const chapters=route.map(([name,x,y,mode,task,story,ending,foes],index)=>({
  sites:2+Math.floor(index/2),hold:9+index*2,
  echoes:index>=7?[2,4]:index>=2?[2]:[],
  name,x,y,mode,task,story,ending,foes,index,boss:guardians[index],world:guardians[index].world,
  color:guardians[index].color,reward:25+index*5+(index===9?80:0)
}));
export function normalizeJourney(raw){
  const cleared=Number.isInteger(raw?.cleared)?Math.max(0,Math.min(chapters.length,raw.cleared)):0;
  const rescues=chapters.filter(c=>c.index<cleared&&c.mode==="rescue").length;
  const best=chapters.map((c,i)=>i<cleared&&Number.isFinite(raw?.best?.[i])&&raw.best[i]>0?raw.best[i]:null);
  return {cleared,rescues,best};
}

const companies=[
  "Badger guards and iron boars", "Fox scouts and antler knights",
  "Masked cat ninjas and night owls", "Bone wolves and jackal knights",
  "Hollow stags, ravens and bone wolves", "Ember newts and ash rams",
  "Lion sentinels and masked cat ninjas", "Plague rats and ravens",
  "Bone wolves, owls and frost bears", "Dragon knights, ravens and jackals"
];
export const companyByWorld=new Map(chapters.map(c=>[c.world,companies[c.index]]));
