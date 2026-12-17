import { Player } from "../entities/Player.js";
import { createDefaultRunModifiers } from "./RunModifierSync.js";
import { applyCharacterToRun } from "./CharacterBonusSystem.js";
import { Awakening } from "./Awakening.js";
import { fittedPose } from "./Armory.js";
import { petPose,baseSheet } from "../assets/patrol/PetSkins.js";
import { drawLegend, painting } from "./Legend.js";
import { text } from "./DenHall.js";

// Practice uses the actual ultimate and damage resolver in an isolated combat
// context. No saves, drops, leaderboard, meta boosts or live patrol state.
export class TrainingYard {
  constructor(game,info,trial,solo=false){
    this.training=true;
    this.trial=trial;
    this.info=info;
    this.player=new Player(740,762,info.base);
    this.player.aimDirection={x:1,y:0};
    this.worldMap={activeWorldId:"training"};
    this.input={getMovementVector:()=>({x:info.role===1?1:0,y:0})};
    this.camera={worldToScreen:p=>p,zoom:1};
    this.runTracker={damageDealt:0};
    this.runModifiers=createDefaultRunModifiers();
    this.saveData={armory:game.saveData.armory,selectedCharacter:info.base};
    this.damageNumbers=[];
    this.floatingLabels=[];
    this.feedback={audio:game.feedback.audio,spawnBurst(){},onEnemyHit(){}};
    this.hits=0;
    this.time=0;
    this.remainder=0;
    this.enemies=(solo?[[954,720]]:[[954,720],[1146,706],[1310,775]]).map(([x,y])=>{
      const dummy={position:{x,y},maxHealth:1e8,health:1e8,collisionRadius:50,renderSize:172,flash:0};
      dummy.takeDamage=n=>{dummy.health-=n;dummy.flash=.15;this.hits++;dummy.last=n;};
      return dummy;
    });
    applyCharacterToRun(this);
    this.awakening=new Awakening(this,info);
    this.awakening.legendary=trial;
  }
  cast(){
    this.awakening.charge=100;
    this.awakening.cast(this);
    if(this.info.role===0)this.awakening.chargeLeft=85;
  }
  update(dt){
    const a=this.awakening;
    // Practice timing is independent of the phone's refresh rate.
    this.remainder+=Math.min(dt,.1);
    const step=1/60;
    while(this.remainder>=step){
      if(a.active>0||a.dragons?.length)this.time+=Math.min(step,a.active||step);
      a.update(this,step);
      this.remainder-=step;
    }
    this.finished=this.time>0&&!a.active&&!a.dragons?.length;
    this.damageNumbers.length=0;
    this.floatingLabels.length=0;
    for(const d of this.enemies)d.flash=Math.max(0,d.flash-dt);
  }
  draw(ctx){
    const a=this.awakening,p=this.player,{base,skin}=this.info;
    ctx.save();ctx.imageSmoothingEnabled=true;
    for(const d of this.enemies){
      const {x,y}=d.position;
      ctx.save();ctx.translate(x,y);
      ctx.fillStyle="#290f1766";ctx.beginPath();ctx.ellipse(0,3,66,15,0,0,Math.PI*2);ctx.fill();
      ctx.rotate(d.flash*.53);
      painting(ctx,"regalia",0,-104,-207,208,217);
      ctx.restore();
      if(d.last){
        ctx.lineWidth=6;ctx.strokeStyle="#160f1b";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 38px Georgia";
        ctx.strokeText(d.last,x,y-204-d.flash*100);
        text(ctx,d.last,x,y-204-d.flash*100,38,"#fff2b0","center",true);
      }
    }
    const img=skin?.skin??baseSheet(base);
    if(img.width){
      const pose=fittedPose(petPose(img,base,"right",1),p.legend?.costume??a.p,base,"right",1);
      const {x,y}=p.position;
      if(p.legend)drawLegend(ctx,p.legend,x,y,184,pose);
      ctx.drawImage(pose,x-119.6,y-184,239.2,184);
    }
    a.draw(ctx,this);
    ctx.restore();
  }
}
