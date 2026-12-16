// A separate, opaque world layer keeps the HUD and pointer at full logical
// resolution. Only the physical size of the battlefield can change. Counts,
// camera, collisions, timers and effect lifetimes never depend on this scale.
const widths = [768, 960, 1152, 1280, 1440, 1600, 1920];

export class PatrolSurface {
  constructor(hud) {
    this.hud = hud;
    this.canvas = document.createElement("canvas");
    this.canvas.setAttribute("aria-hidden","true");
    this.canvas.style.cssText = "grid-area:1 / 1;pointer-events:none";
    hud.style.gridArea = "1 / 1";
    hud.style.background = "transparent";
    hud.style.imageRendering = "auto";
    hud.before(this.canvas);
    this.context = this.canvas.getContext("2d",{alpha:false});
    this.visible = true;
    this.show(false);
    this.refreshSize();
    window.addEventListener("resize", () => this.refreshSize());
  }

  refreshSize() {
    const dpr = window.devicePixelRatio || 1;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const width = this.hud.clientWidth * (touch ? Math.min(1.5, dpr) : dpr);
    this.limit = widths.findIndex(w => w >= width);
    if (this.limit < 0) this.limit = widths.length-1;
    this.setLevel(this.limit);
  }

  setLevel(level) {
    this.level = level;
    const width = widths[level];
    if (width !== this.canvas.width) {
      this.canvas.width = width;
      this.canvas.height = width*9/16;
      const scale = width / this.hud.width;
      this.context.setTransform(scale,0,0,scale,0,0);
    }
    this.misses = this.steady = 0;
    this.grace = 3;
  }

  show(enabled) {
    if (this.visible === enabled) return;
    this.visible = enabled;
    this.canvas.hidden = !enabled;
    this.grace = 4;
  }

  // Ignore loading, tab changes and choice screens. Respond to repeated
  // missed refreshes, then wait for sustained headroom before going up.
  sample(ms, playing) {
    if (!playing || !this.visible || document.hidden || ms > 120) {
      this.steady = this.misses = 0;
      return;
    }
    if (this.grace > 0) { this.grace--; return; }
    if (ms > 21) {
      this.misses += 1;
      this.steady = 0;
      if (this.misses >= 2 && this.level > 0) {
        this.setLevel(this.level - 1);
      }
    } else {
      this.misses = Math.max(0, this.misses - .045);
      this.steady++;
      // Avoid repeatedly probing a higher resolution in sustained combat.
      if (this.steady > 900 && this.level < this.limit) this.setLevel(this.level+1);
    }
  }
}
