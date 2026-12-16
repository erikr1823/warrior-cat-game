// Menus share one landscape canvas. Scale the two render layers around the
// fingers in viewport space, so the normal bounding-rect hit test stays valid.
// Gameplay always uses independent thumbs, never a zoom gesture.
export class MenuZoom {
  constructor(canvas) {
    this.canvas=canvas;
    this.layers=Array.from(canvas.parentElement.querySelectorAll("canvas"));
    this.scale=1;
    this.x=this.y=0;
    window.addEventListener("resize",()=>this.reset());
  }

  reset(){
    this.pinch=null;
    this.pan=null;
    if(this.scale!==1)this.apply(1,0,0);
  }

  apply(scale,x,y){
    const r=this.canvas.getBoundingClientRect();
    const limit=(v,span)=>Math.max(-span,Math.min(span,v));
    this.x=limit(x,r.width*(scale-1)/this.scale/2);
    this.y=limit(y,r.height*(scale-1)/this.scale/2);
    this.scale=scale;
    for(const layer of this.layers){
      layer.style.translate=scale===1?"":this.x+"px "+this.y+"px";
      layer.style.scale=scale===1?"":String(scale);
    }
  }

  handle(event,input){
    const [a,b]=event.touches;
    if(input.touch.playing)return false;
    if(a && b) {
      if(!this.pinch) {
        input.touch.reset();
        input.pointerHeld=false;
        input.clearClick();
        this.pan=null;
      }
      const x=(a.clientX+b.clientX)/2,y=(a.clientY+b.clientY)/2;
      const d=Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
      const r=this.canvas.getBoundingClientRect();
      const cx=r.left+r.width/2-this.x,cy=r.top+r.height/2-this.y;
      this.pinch??={d,scale:this.scale,x:(x-cx-this.x)/this.scale,y:(y-cy-this.y)/this.scale};
      const scale=Math.max(1,Math.min(2.75,this.pinch.scale*d/this.pinch.d));
      this.apply(scale,x-cx-this.pinch.x*scale,y-cy-this.pinch.y*scale);
      return true;
    }
    if(this.pinch) {
      // Neither finger released after a pinch can select a reward.
      if(!a){
        this.pinch=null;
        if(this.scale<1.08)this.reset();
      }
      return true;
    }
    if(this.scale<=1)return false;
    if(event.type==="touchstart") {
      this.pan={x:a.clientX,y:a.clientY,ox:this.x,oy:this.y};
    } else if(a && this.pan && event.type==="touchmove"){
      const dx=a.clientX-this.pan.x,dy=a.clientY-this.pan.y;
      if(Math.hypot(dx,dy)>10 || this.pan.active){
        this.pan.active=true;
        input.touch.reset();
        input.pointerHeld=false;
        this.apply(this.scale,this.pan.ox+dx,this.pan.oy+dy);
        return true;
      }
    } else if(!a) {
      const active=this.pan?.active;
      this.pan=null;
      return !!active;
    }
    return false;
  }
}
