import { frame, rect, text } from "./DenHall.js";
import { button } from "./MenuPanels.js";
import { glow } from "./LegendaryArt.js";

const name="Queen Reese’s";
const plaque=rect(381,854,276,85);
const monument=[rect(451,516,134,223),rect(406,739,220,115),plaque];
const back=rect(40,36,284,114);
const picture=rect(1016,256,464,580), full=rect(552,30,816,1020);
const touchFrame=rect(982,222,590,656);
const still=matchMedia("(prefers-reduced-motion: reduce)");
const gold="#ffdc91";

function load(file){
  const img=new Image();
  img.decoding="async";
  img.src=new URL("../assets/patrol/"+file,import.meta.url).href;
  return img;
}

function glint(ctx,x,y,r){
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle="#fff6c9";ctx.beginPath();
  for(let i=0;i<4;i++){
    ctx.lineTo(r,0);ctx.lineTo(.18*r,.18*r);ctx.rotate(Math.PI/2);
  }
  ctx.fill();ctx.restore();
}

// Keep the engraved name and candlelight on the same points of the plinth at both scales.
function statue(ctx,img,x,base,h,t){
  if(!img?.naturalWidth)return;
  const w=h*img.naturalWidth/img.naturalHeight;
  ctx.save();ctx.translate(x,base-h);
  ctx.fillStyle="#17091299";ctx.beginPath();ctx.ellipse(0,h*.939,w*.49,h*.063,0,0,Math.PI*2);ctx.fill();
  glow(ctx,0,h*.4,w*.6,"#ffbd56",.28);
  ctx.drawImage(img,-w/2,0,w,h);
  text(ctx,h>400?name:"Reese’s",0,h*.874,h*.038,gold,"center",true,w*.325);
  for(const [dx,dy] of [[-.29,.61],[.254,.616],[.32,.689],[-.33,.66]]){
    glow(ctx,dx*w,h*dy,h*.078,"#ffac37",.33+.07*Math.sin(t*5+dx*24));
  }
  if(t)for(const [i,dx,dy] of [[0,.045,.03],[1,.01,.398],[2,-.28,.82],[3,.146,.056]]){
    const flash=Math.sin(t*1.7+i*1.58);
    if(flash>.8)glint(ctx,w*dx,h*dy,h*(flash-.8)*.11);
  }
  ctx.restore();
}

function portrait(ctx,img,b,hot){
  const {x,y,width:w,height:h}=b;
  const rim=ctx.createLinearGradient(x,y,x+w,y+h);
  ["#774423","#ffe39c","#b56b32","#ffe3a3","#794022","#eaba6c"].forEach((color,i)=>rim.addColorStop(i/5,color));
  frame(ctx,rect(x-26,y-21,w+52,h+56),"#09030e98","#10091444",28);
  frame(ctx,rect(x-23,y-23,w+46,h+46),"#351420",hot?"#fff7d6":"#f8c573",19);
  frame(ctx,rect(x-17,y-17,w+34,h+34),rim,"#5b331c",13);
  frame(ctx,rect(x-9,y-9,w+18,h+18),"#22121c","#5e3020",6);
  ctx.strokeStyle="#ffe5a5";ctx.lineWidth=3;ctx.strokeRect(x-2,y-2,w+4,h+4);
  if(img.naturalWidth)ctx.drawImage(img,x,y,w,h);
  else text(ctx,img.complete?"Portrait unavailable":"Opening portrait…",x+w/2,y+h/2,30,gold,"center",true,w-32);
  for(const a of [0,1])for(const b of [0,1]){
    glint(ctx,x-12+a*(w+24),y-12+b*(h+24),hot?15:11);
  }
}

// The family photograph is a private, optional asset on the local machine.
const localGallery=["localhost","127.0.0.1","[::1]"].includes(location.hostname);
const votive=rect(1006,807,484,123);
const crest=rect(1006,258,484,470);

function remembrance(ctx,input,t,lit){
  ctx.save();ctx.translate(1248,405);
  const metal=ctx.createLinearGradient(0,-130,0,140);
  ["#fff4ba","#e49b40","#ffdf8c","#bd641f","#ffcb73"].forEach((color,i)=>metal.addColorStop(i/4,color));
  glow(ctx,0,5,289,"#ffaf42",lit?.42:.18);
  ctx.lineWidth=4;
  // Two laurel branches encircle a gilded paw.
  for(const side of [-1,1]){
    ctx.save();ctx.scale(side,1);ctx.strokeStyle=metal;
    ctx.beginPath();ctx.moveTo(-24,136);ctx.bezierCurveTo(98,136,193,38,132,-80);ctx.stroke();
    for(let i=0;i<11;i++){
      const a=.14+i*.187;
      ctx.save();ctx.translate(151*Math.sin(a),132*Math.cos(a));ctx.rotate(-a);
      for(const dir of [-1,1]){
        ctx.save();ctx.rotate(dir*.6);
        ctx.fillStyle=metal;ctx.beginPath();ctx.moveTo(0,0);
        ctx.quadraticCurveTo(19,-13,44,0);ctx.quadraticCurveTo(15,10,0,0);ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.strokeStyle="#542516";ctx.lineWidth=5;ctx.fillStyle=metal;
  for(const [dx,dy,tilt] of [[-80,-23,-.46],[-31,-62,-.17],[31,-62,.17],[80,-23,.46]]){
    ctx.beginPath();ctx.ellipse(dx,dy,24,36,tilt,0,Math.PI*2);ctx.stroke();ctx.fill();
  }
  ctx.beginPath();ctx.moveTo(0,-18);
  ctx.bezierCurveTo(39,-18,88,51,66,77);ctx.bezierCurveTo(49,98,20,80,0,80);
  ctx.bezierCurveTo(-20,80,-49,98,-66,77);ctx.bezierCurveTo(-88,51,-39,-18,0,-18);
  ctx.stroke();ctx.fill();
  ctx.fillStyle="#992442";ctx.beginPath();ctx.moveTo(0,63);
  ctx.bezierCurveTo(-56,24,-19,6,0,27);ctx.bezierCurveTo(19,6,56,24,0,63);ctx.fill();
  glint(ctx,0,-135,16);glint(ctx,-52,-118,6);glint(ctx,52,-118,6);
  glint(ctx,0,134,14);
  ctx.restore();
  text(ctx,name,1248,633,76,"#ffe3a1","center",true,800);
  ctx.font="italic 48px Georgia";ctx.fillStyle="#ffecdd";ctx.fillText("Forever our queen.",1248,720);
  if(!lit){
    button(ctx,input,votive,"Light a candle",true,43);
    return;
  }
  for(const side of [-1,1,0]){
    const x=1248+side*77,top=side?892:850;
    glow(ctx,x,970,155,"#ff9d3e",.25);
    const wax=ctx.createLinearGradient(x-31,0,x+31,0);
    wax.addColorStop(0,"#ac5624");wax.addColorStop(.3,"#ffe7ad");wax.addColorStop(.65,"#ffc663");wax.addColorStop(1,"#a35021");
    ctx.fillStyle=wax;ctx.beginPath();ctx.roundRect(x-31,top,62,965-top,9);ctx.fill();
    ctx.fillStyle="#ffeab4";ctx.beginPath();ctx.ellipse(x,top,30,7,0,0,Math.PI*2);ctx.fill();
    const f=Math.sin(6*t+side*2);
    glow(ctx,x,top-30,125+6*f,"#ff912a",.8);
    ctx.fillStyle="#ffb22b";ctx.beginPath();ctx.moveTo(x+f*6,top-71);
    ctx.bezierCurveTo(x+8,top-45,x+38,top-7,x,top-7);
    ctx.bezierCurveTo(x-27,top-7,x-12,top-46,x+f*6,top-71);ctx.fill();
    ctx.fillStyle="#fffcd4";ctx.beginPath();ctx.ellipse(x,top-22,8,18,f*.14,0,Math.PI*2);ctx.fill();
  }
}

// This tribute is open on the first visit. It never reads or changes progress.
export class PawOfFame {
  visible=false;
  prepare(){
    this.visible=false;
    this.statue ||= load("queen-statue.webp");
  }
  selected(input){
    return input.wasKeyJustPressed("KeyR") || monument.some(b=>input.consumeUiClick(b));
  }
  open(input){
    input.clearClick();
    this.visible=true;
    this.zoom=false;
    this.time=0;
    this.wall ||= load("paw-wall.webp");
    if(localGallery && !this.photo && !this.missingPhoto){
      this.photo=load("queen-reeses.jpg");
      this.photo.onerror=()=>{this.missingPhoto=true;this.photo=null;this.zoom=false;};
    }
  }
  update(input,dt){
    this.time+=dt;
    if(input.wasPauseJustPressed() || input.consumeUiClick(back)){
      if(this.zoom)this.zoom=false;
      else this.visible=false;
    }else if(!this.photo){
      if(input.wasActionJustPressed() || input.consumeUiClick(votive) || input.consumeUiClick(crest))this.lit=true;
    }else if(input.wasActionJustPressed() || (this.zoom?input.consumeClick():input.consumeUiClick(touchFrame))){
      this.zoom=!this.zoom;
    }
    input.clearClick();
  }
  drawTown(ctx,input,t){
    const hot=monument.some(b=>input.isMouseOver(b));
    ctx.save();ctx.imageSmoothingEnabled=true;
    statue(ctx,this.statue,519,861,342,still.matches?0:t);
    frame(ctx,plaque,hot?"#81334a":"#391729f5",hot?"#fff0b7":"#dba565",14);
    text(ctx,"Paw of Fame",519,897,32,hot?"#fff5ce":gold,"center",true,228);
    glint(ctx,396,897,6);glint(ctx,642,897,6);
    ctx.restore();
  }
  draw(ctx,input,animated,fromTavern){
    ctx.save();ctx.imageSmoothingEnabled=true;
    const t=animated&&!still.matches?this.time:0;
    ctx.fillStyle="#241323";ctx.fillRect(0,0,1920,1080);
    if(this.wall.naturalWidth)ctx.drawImage(this.wall,0,0,1920,1080);
    if(this.zoom){
      ctx.fillStyle="#130b19d9";ctx.fillRect(0,0,1920,1080);
      portrait(ctx,this.photo,full,false);
    }else{
      glow(ctx,411,658,362,"#ffb557",.22);
      statue(ctx,this.statue,459,981,809,t);
      if(t)for(let i=0;i<22;i++){
        const f=(t*.085+i*.618)%1;
        const x=194+(i*157)%515+18*Math.sin(4*f+i);
        ctx.globalAlpha=Math.sin(f*Math.PI)*.72;
        glint(ctx,x,885-f*668,2+i%5);
      }
      ctx.globalAlpha=1;
      glow(ctx,1248,507,556,"#e46940",.115);
      text(ctx,"Paw of Fame",1248,188,65,gold,"center",true);
      if(!this.photo)remembrance(ctx,input,t,this.lit);
      else{
        portrait(ctx,this.photo,picture,input.isMouseOver(touchFrame));
        text(ctx,name,1248,916,61,"#ffe3a1","center",true);
        ctx.font="italic 42px Georgia";ctx.fillStyle="#ffecdd";
        ctx.fillText("Forever our queen.",1248,989);
        glint(ctx,1044,989,8);glint(ctx,1452,989,8);
        // An expand mark on the frame, outside the original picture.
        frame(ctx,rect(1487,790,71,71),"#281124","#e4b670",15);
        ctx.strokeStyle=gold;ctx.lineWidth=4;
        ctx.beginPath();ctx.moveTo(1507,841);ctx.lineTo(1538,810);
        ctx.moveTo(1520,810);ctx.lineTo(1538,810);ctx.lineTo(1538,828);
        ctx.moveTo(1525,841);ctx.lineTo(1507,841);ctx.lineTo(1507,823);ctx.stroke();
      }
    }
    button(ctx,input,back,this.zoom?"‹  Back":fromTavern?"‹  Memorial":"‹  Town",false,39);
    ctx.restore();
  }
}
