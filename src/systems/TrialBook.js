import { guardians,guardianById } from "../config/BiomeBosses.js";

// Only permanent discoveries and cosmetics go on disk. Active wagers, timers,
// temporary spells and training scores are deliberately absent.
export const curses=[
  {id:"ash",name:"Ashfall",prize:"Phoenix",color:"#ffad65",cloth:"#9b282e",
    detail:"Fire follows your footsteps in pairs.",tip:"Keep moving until both blasts land."},
  {id:"moon",name:"Hollow Moon",prize:"Moonfang",color:"#c5abff",cloth:"#583693",
    detail:"A hungry shade hunts you on the road.",tip:"Dash through it to banish it for 5 seconds."},
  {id:"thorn",name:"Thornbound",prize:"Wild Rose",color:"#91edca",cloth:"#126459",
    detail:"Thorns close around you from four sides.",tip:"Slip through a diagonal gap before they bloom."}
];
export function trialBook(raw){
  const seen=guardians.map(b=>b.id).filter(id=>Array.isArray(raw?.seen)&&raw.seen.includes(id));
  const banners=curses.map(o=>o.id).filter(id=>Array.isArray(raw?.banners)&&raw.banners.includes(id));
  return {seen,last:seen.includes(raw?.last)?raw.last:null,banners,wear:banners.includes(raw?.wear)?raw.wear:null};
}
export function unlocked(save,id){
  return id==="ironmane"||save.trials?.seen.includes(id)||save.kingdom.restored.includes(id)||
    Object.values(save.heroMastery).some(record=>record.seals.includes(id))||
    guardianById[id].index<save.journey.cleared;
}
export function meetGuardian(g,def){
  if(!g.combat||g.rematch||g.debugRun||g.debugStartSurvivalTime>0||g.godMode)return;
  const book=g.saveData.trials??=trialBook();
  if(book.last===def.id)return;
  if(!book.seen.includes(def.id))book.seen.push(def.id);
  book.last=def.id;
  g.saveSystem.save(g.saveData);
}
export function awardBanner(g,o){
  if(g.rematch||g.debugRun||g.godMode||g.debugStartSurvivalTime>0||g.player.isDead)return false;
  const book=g.saveData.trials??=trialBook();
  if(book.banners.includes(o.id))return false;
  book.banners.push(o.id);
  book.wear=o.id;
  g.saveSystem.save(g.saveData);
  return true;
}
