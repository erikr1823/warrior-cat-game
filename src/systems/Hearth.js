// One open order per save. The next board is deterministic, so reloading
// never rerolls a contract or permits a second payout.
export const orders=[
  ["Clear the bridge","Defeat 60 enemies","enemy",60,4],
  ["Marked for the hunt","Defeat 4 elites","elite",4,7],
  ["Ring the bell","Defeat a guardian","guardian",1,10],
  ["Hold the road","Defeat 120 enemies","enemy",120,6],
  ["Show of strength","Cast 3 ultimates","cast",3,7],
  ["Steel at midnight","Defeat 80 in Nightmare","nightmare",80,10]
];
export const board=h=>[0,1,2].map(i=>i+3*(h.seals%2));
const count=n=>Number.isSafeInteger(n)&&n>=0?Math.min(99999999,n):0;
export function normalizeHearth(raw){
  const h={seals:count(raw?.seals),order:-1,progress:0,visits:count(raw?.visits),
    stories:count(raw?.stories),last:null};
  if(board(h).includes(raw?.order)){
    h.order=raw.order;
    h.progress=Math.min(orders[h.order][3],count(raw.progress));
  }
  const last=raw?.last;
  if(last&&["home","win","loss"].includes(last.result)){
    h.last={result:last.result,kills:count(last.kills),role:Math.min(3,count(last.role)),
      chapter:Number.isInteger(last.chapter)&&last.chapter>=0&&last.chapter<10?last.chapter:-1,
      boss:Number.isInteger(last.boss)&&last.boss>=0&&last.boss<10?last.boss:-1};
  }
  return h;
}

export const ready=h=>h.order>=0&&h.progress>=orders[h.order][3];
export const realRun=g=>g.awakening&&!g.training&&!g.debugRun&&!g.godMode&&!(g.debugStartSurvivalTime>0);
export function advanceOrder(g,event){
  if(!realRun(g))return;
  const h=g.saveData.hearth;
  if(!h||h.order<0||ready(h)||orders[h.order][2]!==event)return;
  h.progress++;
  if(ready(h)){
    g.awakening.loot="Contract complete   ·   Visit the Tavern";
    g.awakening.lootTime=4;
    g.saveSystem.save(g.saveData);
  }
}

export function finishVisit(g){
  if(!realRun(g))return;
  const h=g.saveData.hearth;
  h.visits++;
  h.stories=11*(1+Math.floor(h.stories/11));
  h.last={result:g.campaign?.won?"win":g.player.isDead?"loss":"home",
    chapter:g.campaign?.index??-1,kills:g.killCount,role:g.awakening.role,boss:g.awakening.lastGuardian??-1};
}

export function sign(g,i){
  const h=g.saveData.hearth;
  if(!board(h).includes(i))return;
  if(h.order<0)h.order=i;
  else if(h.order!==i)return;
  else if(ready(h)){
    g.saveData.armory.ore+=orders[i][4];
    h.seals++;h.order=-1;h.progress=0;
    g.feedback.audio.play("sanctuaryBell");
  }else return;
  g.saveSystem.save(g.saveData);
}
