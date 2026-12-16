// The order matches the two transparent portrait sheets. Stable ids also
// identify defeated guardians in each pet's mastery record.
const roster = [
  ["castleCourtyard","ironmane","Ironmane","Gatebreaker","#ffac52",450,147,15,226],
  ["summerForest","briarhart","Briarhart","Root snare","#a3ef69",700,156,15,244],
  ["moonlitForest","vesper","Vesper","Moon feathers","#c7a3ff",1020,169,16,230],
  ["ancientCrypt","akhru","Akhru","Seal of silence","#41ebde",1260,147,17,236],
  ["graveyard","mourningWing","Mourning Wing","Ghost flock","#6df3c2",1590,171,16,244],
  ["cursedRuins","caldera","Caldera","Lava fault","#ff6945",2030,129,20,252],
  ["royalArchive","lexara","Lexara","Crossed scripts","#ffcd62",2370,155,18,240],
  ["plagueVault","blighttail","Blighttail","Spore bloom","#aeff45",2630,182,18,232],
  ["frostBarrow","rimehide","Rimehide","Ice prison","#62dfff",3010,140,21,258],
  ["boneCrypt","ossaryn","Ossaryn","Dragon spiral","#ff698a",3620,159,22,265],
];

export const guardians = roster.map(([world,id,name,move,color,maxHealth,speed,damage,renderSize],index)=>({
  world,id,name,move,color,maxHealth,speed,damage,renderSize,index,
  collisionRadius: Math.round(renderSize*.235),visualType:"slime",isBoss:true,
}));
export const guardianById=Object.fromEntries(guardians.map(b=>[b.id,b]));
export const guardianByWorld=Object.fromEntries(guardians.map(b=>[b.world,b]));

// The ten-minute loop revisits earlier biomes. Keep those familiar silhouettes
// while increasing the challenge independently of the number of previous kills.
export function guardianHealth(definition, floor) {
  if (floor<=10) return definition.maxHealth;
  const cycle=floor-11;
  return Math.round((4140+Math.min(cycle,14)*540+Math.max(0,cycle-14)*310)*
    (0.97+definition.index*.015));
}
