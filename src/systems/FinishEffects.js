import { regionalEnemy } from "../assets/patrol/KingdomArt.js";
import { enemyArt } from "../assets/patrol/PatrolArt.js";
const accents = {
  dawn:"#ffca52", blade:"#53ffd3", ember:"#ff6a32", storm:"#8bc8ff",
};
const tau=Math.PI*2;
const windowSeconds=2;

// Copy only impact coordinates and direction. The pool never retains corpses.
export class FinishEffects {
  constructor() {
    this.slots=Array.from({length:40},()=>({life:0}));
    this.souls=Array.from({length:6},()=>({life:0}));
    this.clear();
  }

  clear() {
    for (const slot of this.slots) slot.life=0;
    for(const s of this.souls){s.life=0;s.sprite=null;}
    this.soulCursor=0;
    this.cursor=this.chain=this.timer=this.noteDelay=this.chimeDelay=0;
  }

  update(dt) {
    for(const s of this.souls)if(s.life>0)s.life-=dt;
    this.timer=Math.max(0,this.timer-dt);
    this.noteDelay=Math.max(0,this.noteDelay-dt);
    this.chimeDelay=Math.max(0,this.chimeDelay-dt);
    for (const slot of this.slots) if (slot.life>0) slot.life-=dt;
  }

  trigger(enemy,hit,audio) {
    const {direction,isCrit,impact}=hit;
    this.chain=this.timer>0?this.chain+1:1;
    this.timer=windowSeconds;
    const heavy=enemy.isBoss||enemy.isElite||enemy.isEliteModified;
    const slot=this.slots[this.cursor];
    this.cursor=(this.cursor+1)%this.slots.length;
    slot.x=enemy.position.x;
    slot.y=enemy.position.y-Math.min(55,(enemy.renderSize||70)*.24);
    slot.angle=direction?Math.atan2(direction.y,direction.x):0;
    slot.kind=impact;
    slot.color=accents[impact]??"#ffe093";
    slot.radius=enemy.isBoss?178:heavy?99:isCrit?71:52;
    slot.heavy=heavy;
    slot.crit=isCrit;
    slot.duration=slot.life=enemy.isBoss ? .48 : heavy ? .34 : .23;
    if(heavy&&!enemy.isBoss){
      const soul=this.souls[this.soulCursor++%this.souls.length];
      soul.x=slot.x;soul.y=slot.y;
      soul.life=.94;
      soul.size=Math.max(94,Math.min(182,enemy.renderSize||128));
      soul.color=enemy.modifierColor||slot.color;
      soul.sprite=(enemy.defenseArt??regionalEnemy(enemy)??enemyArt(enemy.type))?.sprite;
      soul.flip=enemy.velocity?.x>0;
    }
    const milestone=this.chain===10||this.chain%25===0;
    if (milestone&&!this.chimeDelay) {
      this.chimeDelay=1.1;
      audio.play("streak");
    }
    if (heavy||!this.noteDelay) {
      audio.play("enemyDeath",{impact,heavy,chain:this.chain,isCrit});
      this.noteDelay=.076;
    }
    return accents[impact];
  }

  draw(ctx,camera) {
    ctx.save();
    ctx.globalCompositeOperation="lighter";
    for(const s of this.souls){
      if(s.life<=0)continue;
      const x=(s.x-camera.position.x)*camera.zoom,y=(s.y-camera.position.y)*camera.zoom;
      if(x< -240||x>camera.width+240||y< -180||y>camera.height+380)continue;
      const t=1-s.life/.94,fade=1-t,r=s.size*camera.zoom;
      ctx.save();ctx.translate(x,y);
      ctx.strokeStyle=ctx.fillStyle=s.color;
      // An ascending spirit and a broken coronet follow the normal impact.
      if(s.sprite){
        ctx.save();
        ctx.globalAlpha=Math.min(.65,t*5,fade*1.2);
        ctx.translate(0,-r*(.25+t*1.4));
        if(s.flip)ctx.scale(-1,1);
        ctx.beginPath();ctx.rect(-r/2,-r/2,r,r*(1-t*t));ctx.clip();
        ctx.drawImage(s.sprite,-r/2,-r/2,r,r);
        ctx.restore();
      }
      ctx.globalAlpha=fade;
      ctx.lineWidth=3;
      for(let i=0;i<9;i++){
        const a=i*tau/9+t*.6,dist=r*(.25+.72*(1-fade**3));
        ctx.beginPath();ctx.ellipse(0,r*.27,dist,dist*.4,0,a,a+.44);ctx.stroke();
        const dx=Math.cos(a)*dist,dy=Math.sin(a)*dist*.38-r*t*t*(1+i%3*.53);
        const w=(4+i%4)*fade;
        ctx.beginPath();ctx.moveTo(dx,dy-3*w);ctx.lineTo(dx+w,dy);
        ctx.lineTo(dx,dy+2*w);ctx.lineTo(dx-w,dy);ctx.fill();
      }
      ctx.strokeStyle="#fff1ae";ctx.lineWidth=5;
      ctx.translate(0,-r*(.54+t*1.48));
      for(const sign of [-1,1]){
        const split=sign*r*Math.max(0,t-.46)*.8;
        ctx.beginPath();ctx.moveTo(split,0);ctx.lineTo(split+sign*28,0);
        ctx.lineTo(split+sign*36,-29);ctx.lineTo(split+sign*14,-16);ctx.lineTo(split,-38);ctx.stroke();
      }
      ctx.restore();
    }
    for (const s of this.slots) {
      if (s.life<=0) continue;
      const x=(s.x-camera.position.x)*camera.zoom,y=(s.y-camera.position.y)*camera.zoom;
      if (x < -170||x>camera.width+170||y< -170||y>camera.height+170) continue;
      const fade=s.life/s.duration, travel=1-fade*fade;
      const r=s.radius*camera.zoom;
      ctx.save();
      ctx.translate(x,y);
      ctx.globalAlpha=Math.min(1,fade*1.6);
      ctx.strokeStyle=s.color;ctx.fillStyle=s.color;
      if (s.kind==="storm") {
        ctx.lineWidth=4*fade;
        for (const side of [-1,1]) {
          ctx.beginPath();ctx.moveTo(0,0);
          ctx.lineTo(side*r*.38,-r*.31);
          ctx.lineTo(side*r*.23,-r*.36);
          ctx.lineTo(side*r*.65,-r*(.64+travel*.5));ctx.stroke();
        }
      }
      if (s.kind==="ember"||s.heavy) {
        ctx.lineWidth=6*fade;
        ctx.beginPath();ctx.ellipse(0,0,r*travel,r*travel*.74,0,0,tau);ctx.stroke();
      }
      ctx.rotate(s.angle);
      if (s.kind==="blade") {
        const a=r*(travel-.35);
        ctx.beginPath();ctx.moveTo(a-r*.67,-r);
        ctx.quadraticCurveTo(a+r*.72,0,a-r*.67,r);
        ctx.quadraticCurveTo(a+r*(.72-.55*fade),0,a-r*.67,-r);ctx.fill();
      }
      const count=s.heavy ? 12 : s.crit ? 8 : 5;
      ctx.beginPath();
      for(let i=0;i<count;i++) {
        const theta=tau*i/count, dx=Math.cos(theta),dy=Math.sin(theta);
        const d=r*travel*(i%2 ? .8 : 1.15), w=3.2*fade;
        const tail=d-r*.42*fade;
        ctx.moveTo(dx*d,dy*d);
        ctx.lineTo(dx*tail-dy*w,dy*tail+dx*w);
        ctx.lineTo(dx*tail+dy*w,dy*tail-dx*w);ctx.closePath();
      }
      ctx.fill();
      ctx.fillStyle="#fff5d7";
      const tip=r*fade*fade*(s.crit ? .9 : .58);
      ctx.beginPath();ctx.moveTo(-tip,0);ctx.lineTo(-4,-4);ctx.lineTo(0,-tip*.53);
      ctx.lineTo(4,-4);ctx.lineTo(tip,0);ctx.lineTo(4,4);
      ctx.lineTo(0,tip*.53);ctx.lineTo(-4,4);ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  drawChain(ctx) {
    if (this.chain<5||!this.timer) return;
    ctx.save();
    ctx.translate(44,264);
    ctx.globalAlpha=Math.min(1,this.timer*3);
    ctx.textAlign="left";ctx.textBaseline="middle";
    ctx.lineWidth=6;ctx.strokeStyle="#1a0b13";
    ctx.fillStyle=this.chain>=25?"#ffba4e":"#ffe4a5";
    ctx.font="bold italic 33px Georgia";
    const title=this.chain+"  streak";
    ctx.strokeText(title,0,0);ctx.fillText(title,0,0);
    ctx.fillRect(0,25,152*this.timer/windowSeconds,3);
    ctx.restore();
  }
}
