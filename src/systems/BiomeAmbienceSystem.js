import { GameConfig } from "../config/GameConfig.js";

const STYLES = {
  fireflies: { color: "rgba(255,240,120,", max: 28, size: [1.5, 3], drift: 18, vyBias: -4 },
  pollen: { color: "rgba(255,230,160,", max: 24, size: [1, 2.5], drift: 12, vyBias: -3 },
  mist: { color: "rgba(200,220,255,", max: 20, size: [8, 18], drift: 6, vyBias: -2 },
  dust: { color: "rgba(220,200,160,", max: 18, size: [1, 2], drift: 10, vyBias: -5 },
  ash: { color: "rgba(180,120,100,", max: 22, size: [1.5, 3], drift: 14, vyBias: -6 },
  embers: { color: "rgba(255,180,90,", max: 16, size: [1, 2.5], drift: 16, vyBias: -8 },
  courtyardDrift: { color: "rgba(196, 164, 112,", max: 28, size: [1.4, 3], drift: 26, vyBias: 8, leaf: true },
  moonlitFog: { color: "rgba(100,160,180,", max: 26, size: [2, 5], drift: 10, vyBias: -5 },
  graveAtmosphere: { color: "rgba(180,190,210,", max: 22, size: [2, 14], drift: 5, vyBias: -3, dualTone: true },
  archiveDust: { color: "rgba(255,200,140,", max: 20, size: [1, 2.5], drift: 8, vyBias: -6 },
  frostSnow: { color: "rgba(220,240,255,", max: 24, size: [1.5, 4], drift: 8, vyBias: 10 },
  starClan: { color: "rgba(180,220,255,", max: 32, size: [1.5, 4.5], drift: 12, vyBias: -7, dualTone: true },
};

export class BiomeAmbienceSystem {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.particles = [];
    this.style = null;
    this.styleKey = null;
  }

  setWorld(world) {
    const nextStyle = world?.ambience ?? null;

    if (this.styleKey === nextStyle) {
      return;
    }

    this.styleKey = nextStyle;
    this.style = STYLES[nextStyle] ?? null;
    this.particles = [];
  }

  update(deltaTime, camera, world) {
    this.setWorld(world);

    if (!this.style) {
      return;
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const particle = this.particles[i];
      particle.life -= deltaTime;
      particle.x += particle.vx * deltaTime;
      particle.y += particle.vy * deltaTime;

      if (particle.life <= 0) {
        const lastIndex = this.particles.length - 1;

        if (i !== lastIndex) {
          this.particles[i] = this.particles[lastIndex];
        }

        this.particles.pop();
      }
    }

    const qualityScale = GameConfig.world.graphicsQuality === "low" ? 0.45 : 1;
    const particleCap = Math.round(this.style.max * qualityScale);

    while (this.particles.length < particleCap) {
      if (Math.random() > deltaTime * 8) {
        break;
      }

      this.particles.push(this.createParticle(camera));
    }
  }

  createParticle(camera) {
    const style = this.style;
    const size = style.size[0] + Math.random() * (style.size[1] - style.size[0]);
    const vyBias = style.vyBias ?? -4;
    const isMist = (style.dualTone && Math.random() < 0.55) || (style.leaf && Math.random() < 0.18);
    const isLeaf = style.leaf && !isMist && Math.random() < 0.55;

    return {
      x: camera.position.x + Math.random() * camera.viewWidth,
      y: camera.position.y + Math.random() * camera.viewHeight,
      vx: (Math.random() - 0.5) * style.drift,
      vy: (Math.random() - 0.5) * style.drift + vyBias,
      size: isMist ? size * 2.4 : size,
      alpha: isMist ? 0.08 + Math.random() * 0.1 : 0.25 + Math.random() * 0.45,
      life: 1.8 + Math.random() * 2.4,
      tone: isMist ? "mist" : isLeaf ? "leaf" : "mote",
    };
  }

  draw(ctx, camera) {
    if (!this.style || this.particles.length === 0) {
      return;
    }

    ctx.save();

    for (const particle of this.particles) {
      const screenPosition = camera.worldToScreen(particle);
      const screenX = screenPosition.x;
      const screenY = screenPosition.y;

      if (screenX < -40 || screenY < -40 || screenX > this.width + 40 || screenY > this.height + 40) {
        continue;
      }

      if (particle.size > 7 && (particle.tone === "mist" || this.style === STYLES.mist)) {
        const r=particle.size*5;
        if (!this.haze) {
          this.haze=document.createElement("canvas");
          this.haze.width=this.haze.height=128;
          const brush=this.haze.getContext("2d");
          const haze=brush.createRadialGradient(64,64,0,64,64,64);
          haze.addColorStop(0,"#c2cae0");
          haze.addColorStop(1,"#b3c0d900");
          brush.fillStyle=haze;brush.fillRect(0,0,128,128);
        }
        ctx.globalAlpha=particle.alpha*.29;
        ctx.drawImage(this.haze,screenX-r,screenY-r,2*r,2*r);
        ctx.globalAlpha=1;
        continue;
      }
      let color = this.style.color;

      if (this.style.dualTone && particle.tone === "mist") {
        color = "rgba(80,90,110,";
      } else if (this.style.dualTone) {
        color = "rgba(210,220,235,";
      }

      if (particle.tone === "leaf") {
        ctx.save();
        ctx.translate(screenX, screenY);
        ctx.rotate(particle.life * 2);
        ctx.fillStyle = `rgba(122, 74, 42, ${particle.alpha})`;
        ctx.fillRect(-particle.size, -particle.size * 0.4, particle.size * 2, particle.size * 0.8);
        ctx.restore();
        continue;
      }

      if (particle.tone === "mist" && this.style.leaf) {
        color = "rgba(168, 176, 196,";
      }

      ctx.fillStyle = `${color}${particle.alpha})`;
      ctx.beginPath();
      ctx.arc(screenX, screenY, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
