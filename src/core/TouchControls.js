import { normalizeVector } from "./MathUtils.js";

// Coordinates are logical canvas pixels. Movement tolerance is measured in
// device-independent screen pixels so a thumb can wobble on a small phone.
const TAP_SLOP=12;
export class TouchControls {
  constructor(width,height) {
    this.enabled=typeof window!=="undefined" && ("ontouchstart" in window || navigator.maxTouchPoints>0);
    this.state="menu";
    this.width=width;
    this.height=height;
    this.stick=null;
    this.pointer=null;
    this.buttons=[
      {x:width-155,y:height-266,r:105,code:"ShiftLeft",title:"Dash"},
      {x:width-375,y:height-155,r:102,code:"KeyE",title:"Skill"},
    ];
  }
  setDefense(enabled){
    if(enabled && this.enabled && this.buttons.length===2){
      this.buttons.push({x:1306,y:this.height-155,r:101,code:"KeyQ",title:"Pulse"});
    } else if(!enabled && this.buttons.at(-1)?.code==="KeyQ") this.buttons.pop();
  }
  get playing(){return this.state==="playing"||this.state==="subBiome";}
  reset(){
    this.stick=null;
    this.pointer=null;
    this.fieldButton=null;
    for(const b of this.buttons)b.id=null;
  }
  setState(state){
    if(this.state===state)return;
    this.reset();
    this.state=state;
  }
  getMovementVector(){
    return this.stick?.vector || {x:0,y:0};
  }
  buttonAt(point){
    return this.buttons.find(b=>Math.hypot(b.x-point.x,b.y-point.y)<=b.r+13);
  }
  start(touch,point,input){
    const id=touch.identifier;
    if(this.playing){
      const button=this.buttonAt(point);
      if(button){
        button.id=id;
        input.justPressedKeys.add(button.code);
        return;
      }
      const b=this.fieldButton;
      const fieldTap=b&&point.x>=b.x&&point.x<=b.x+b.width&&point.y>=b.y&&point.y<=b.y+b.height;
      if(!fieldTap && !this.stick && point.x<this.width*.42 && point.y>this.height*.45){
        this.stick={id,x:point.x,y:point.y,dx:0,dy:0,vector:{x:0,y:0}};
        return;
      }
    }
    // Only the pointer which began this tap can finish it. A joystick or a
    // second thumb must never overwrite the coordinates of a UI selection.
    if(this.pointer)return;
    this.pointer={id,clientX:touch.clientX,clientY:touch.clientY,start:point,lastY:point.y,drag:false};
    input.pointerHeld=true;
    if(!this.playing)input.mousePosition=point;
  }
  move(touch,point,input){
    const s=this.stick;
    if(s && touch.identifier===s.id){
      const dx=point.x-s.x,dy=point.y-s.y;
      const dist=Math.hypot(dx,dy);
      const scale=122/Math.max(122,dist);
      s.dx=dx*scale;s.dy=dy*scale;
      s.vector=dist<13?{x:0,y:0}:normalizeVector({x:dx,y:dy});
      return;
    }
    const p=this.pointer;
    if(!p || touch.identifier!==p.id)return;
    if(Math.hypot(touch.clientX-p.clientX,touch.clientY-p.clientY)>TAP_SLOP)p.drag=true;
    if(!this.playing)input.mousePosition=point;
    if(p.drag && this.state==="warriorsDen" && p.start.x>342 && p.start.y>112){
      input.wheelDeltaY+=(p.lastY-point.y)/.45;
    }
    if(p.drag)p.lastY=point.y;
  }
  end(touch,point,input,cancelled){
    const id=touch.identifier;
    if(this.stick?.id===id)this.stick=null;
    for(const b of this.buttons)if(b.id===id)b.id=null;
    const p=this.pointer;
    if(!p || p.id!==id)return;
    if(!cancelled)this.move(touch,point,input);
    this.pointer=null;
    input.pointerHeld=false;
    if(cancelled || p.drag)return;
    input.mousePosition=point;
    input.registerClick();
  }

  draw(ctx,ui) {
    if(!this.enabled || !this.playing)return;
    ctx.save();
    const circle=(x,y,r,fill,stroke)=>{
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
      ctx.fillStyle=fill;ctx.fill();
      ctx.strokeStyle=stroke;ctx.lineWidth=4;ctx.stroke();
    };
    const s=this.stick || {x:226,y:859,dx:0,dy:0};
    circle(s.x,s.y,132,"#110e2480","#fadca482");
    circle(s.x+s.dx,s.y+s.dy,57,this.stick?"#ae5645e8":"#644858c0","#ffdc99dc");
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    for(const b of this.buttons){
      const dash=b.code==="ShiftLeft",pressed=b.id!=null;
      const pulse=b.code==="KeyQ";
      const cooldown=pulse?ui.pulseTime:ui.skillTime;
      const ready=dash?ui.dash>=1:!cooldown;
      const color=pulse?"#8effef":dash?(ui.dashStyle?.color??"#9cebd7"):"#ffce85";
      circle(b.x,b.y,b.r,pressed?"#964439ed":ready?"#1d1024d9":"#100e1ac2",ready?color:"#968a89");
      if(dash&&!ready){
        ctx.beginPath();ctx.arc(b.x,b.y,b.r,-Math.PI/2,Math.PI*2*ui.dash-Math.PI/2);
        ctx.lineWidth=9;ctx.strokeStyle=color;ctx.stroke();
      }
      ctx.fillStyle=ready?color:"#ddd2cc";ctx.font="bold 42px Georgia";
      ctx.fillText(dash?({dawn:"➶",blade:"☽",ember:"✹",storm:"ϟ"}[ui.dashStyle?.element]??"»"):cooldown?cooldown.toFixed(1):pulse?"◎":"✦",b.x,b.y-30);
      ctx.fillStyle="#fff2d7";ctx.font="bold 33px Georgia";
      ctx.fillText(dash||pulse?b.title:ui.skillName,b.x,b.y+23,166);
    }
    ctx.restore();
  }
}
