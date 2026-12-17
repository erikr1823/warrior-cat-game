// Time is measured in hundredths of a second on the simulation clock.
// Profiles store only the fastest clear of each difficulty, never link data.
export const limit = 3500;
export const route = [
  {x:0, y:-1100, seconds:1.6, name:"North Gate"},
  {x:1590, y:-1100, seconds:2, name:"East Road"},
  {x:1590, y:1000, seconds:2.4, name:"South Watch"},
];
export const captureRadius=165;
export const recordKey=nightmare=>nightmare?"nightmare":"normal";
export const asTime=t=>(t/100).toFixed(2)+" s";
export const medal=t=>t<=2100?"Gold":t<=2700?"Silver":"Bronze";

function valid(t) {
  return Number.isSafeInteger(t) && t>=600 && t<=limit ? t : null;
}
export function normalizeBeacons(raw) {
  const normal=valid(raw?.normal), nightmare=valid(raw?.nightmare);
  return {normal,nightmare,trail:!!(normal||nightmare) && raw?.trail!==false};
}

export function readBeaconInvite(search){
  const q=new URLSearchParams(search);
  if(q.get("mode")!=="beacon")return null;
  const beat=q.get("beat");
  return {nightmare:q.get("night")==="1", target:/^\d{3,4}$/.test(beat??"")?valid(Number(beat)):null};
}

export function beaconLink(nightmare,best) {
  const link=new URL(location.pathname,location.origin);
  link.searchParams.set("mode","beacon");
  if(nightmare)link.searchParams.set("night","1");
  if(valid(best))link.searchParams.set("beat",String(best));
  return link.href;
}

// A side objective within an ordinary patrol. Every charge is cumulative.
// The clock pauses with the run, including during reward screens.
export class BeaconRun {
  index=0;
  charge=0;
  result=null;
  entered=false;
  inside=false;
  constructor(target=null) {
    this.target=valid(target);
  }
  update(game,dt) {
    if(this.result)return;
    const t=game.survivalTime;
    const point=route[this.index];
    const {x,y}=game.player.position;
    this.inside=Math.hypot(x-point.x,y-point.y)<=captureRadius;

    if(this.inside && !this.entered){
      this.entered=true;
      // The second and third beacons warn the player before striking the
      // spot where they entered. There is room to dodge inside the circle.
      if(this.index>0)game.hazardSystem.spawnExplosion(x,y,{
        radius:this.index===2 ? 103 : 90,damage:game.nightmare?18:12,warnTime:1.1,color:"#ff5864",
      });
    }
    // Cap the final frame to the time left and carry no overshoot into
    // another capture. Crossing the finish on the last tick still counts.
    const remaining=Math.max(0,limit/100-(t-dt));
    const needed=point.seconds-this.charge;
    if(this.inside && needed<=Math.min(remaining,dt)+1e-7) {
      this.charge=0;
      this.index++;
      this.entered=false;
      this.inside=false;
      game.feedback.spawnBurst(point.x,point.y,"#72ffdc",16);
      game.feedback.audio.play(this.index===route.length?"evolution":"magnetPickup");
      if(this.index===route.length){
        const finish=Math.min(limit,Math.round((t-dt+needed)*100));
        this.finish(game,finish);
        return;
      }
    } else if(this.inside)this.charge+=Math.min(dt,remaining);
    if(t>=limit/100)this.finish(game,null);
  }

  finish(game,finish) {
    if(this.result)return;
    const records=game.saveData.beacons;
    const key=recordKey(game.nightmare);
    const previous=records[key];
    const practice=!!(game.debugRun || game.godMode || game.debugStartSurvivalTime>0 || game.timeScale!==1);
    const best=!!finish && !practice && (!previous || finish<previous);
    const first=best && !records.normal && !records.nightmare;
    this.result={at:game.survivalTime,finish,first,best,practice};
    if(!best)return;
    if(first)records.trail=true;
    records[key]=finish;
    game.saveSystem.save(game.saveData);
  }
}
