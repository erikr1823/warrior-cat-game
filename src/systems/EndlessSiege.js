// One bounded set of packs per wave. Bosses travel through the north gate.
// Rotate the weak lane and the side the second group flanks from each wave.
export function assault(wave,nightmare) {
  const chapter = Math.floor(wave/3);
  const kind = wave%3;
  const count = Math.min(12,5+wave);
  const packs = [];
  for (let i=0;i<count;i++) {
    const boss = kind===2 && i===Math.floor(count*.42);
    const lead = (chapter+wave+3*i)%4;
    const rush = (i+1)%3===0;
    const size = Math.min(8,3+Number(rush)+Number(nightmare)+Math.min(3,Math.floor((wave+1)/3)));
    const group = [];
    for (let j=0;j<size;j++) {
      const gate = (lead+[0,2,1,3][j%4])%4;
      const armor = j===0 ? i%2===1 || wave>1 : (j===2 && wave>=4 && i%2===0) || (j===5 && wave>=8);
      group.push({gate,kind:armor?"shell":"fox",offset:0});
    }
    if (boss) {
      const n = group.findIndex(a=>a.gate===0);
      group.splice(Math.max(0,n),1);
      group.unshift({gate:0,kind:"lion",offset:0});
    }
    for (let gate=0;gate<4;gate++) {
      const lane = group.filter(a=>a.gate===gate);
      if (lane.length===2) {lane[0].offset=-78;lane[1].offset=78;}
      else if (lane.length) lane[0].offset=((wave+i+gate)%3-1)*50;
    }
    packs.push(group);
  }
  const names = ["Stampede","Emberfall","Ashmane"];
  return {
    packs, name:names[kind], kind,
    hint:["Foxes rush in from opposite gates","Dodge the falling embers","Ashmane leads the assault"][kind],
    gap:Math.max(1.45,2.48-wave*.105-(nightmare ? .22 : 0)),
    hp:(1.04+wave*.108+Math.max(0,wave-5)*.095)*(nightmare?1.23:1),
    speed:(1.04+Math.min(.33,wave*.035))*(nightmare?1.12:1),
  };
}

// A checkpoint replaces this run's previous entry, including the final defeat.
// Only the base character is recorded so a custom pet name stays private.
export const siegeKey = nightmare => nightmare ? "nightmare" : "normal";
const compare = (a,b)=>b.cleared-a.cleared || b.kills-a.kills || b.combos-a.combos;
function entries(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(r=>r && ["Bruce","Odin"].includes(r.hero) && r.kills>0 &&
    [r.cleared,r.kills,r.combos].every(n=>Number.isSafeInteger(n)&&n>=0))
    .map(({hero,cleared,kills,combos})=>({hero,cleared,kills,combos})).sort(compare).slice(0,5);
}

export const normalizeSiege = data=>({normal:entries(data?.normal),nightmare:entries(data?.nightmare)});

export function checkpoint(game,d) {
  const key=siegeKey(game.nightmare);
  const practice=game.debugRun || game.godMode || game.timeScale!==1 || game.debugStartSurvivalTime>0;
  if (practice || d.practice || !game.killCount) {
    d.practice=!!(practice || d.practice);
    return;
  }
  const entry = {
    hero:game.saveData.selectedCharacter==="odin" ? "Odin" : "Bruce",
    cleared:d.cleared,kills:game.killCount,combos:d.fort.total.combos,
  };
  const rankings=[entry,...d.previous].sort(compare).slice(0,5);
  d.rank=rankings.indexOf(entry)+1;
  game.saveData.siege[key]=rankings;
  try {
    game.saveSystem.save(game.saveData);
    d.unsaved=false;
  } catch {
    d.unsaved=true;
  }
}
