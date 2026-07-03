export class ParticleSystem {
  constructor(maxParticles = 220) {
    this.maxParticles = maxParticles;
    this.particles = [];
    this.pool = [];
    this.screenScratch = { x: 0, y: 0 };

    for (let i = 0; i < maxParticles; i += 1) {
      this.pool.push(this.createParticle());
    }
  }

  createParticle() {
    return {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0,
      size: 0,
      color: "#fff",
      gravity: 220,
      drag: 0.92,
      active: false,
    };
  }

  acquireParticle() {
    for (const particle of this.pool) {
      if (!particle.active) {
        return particle;
      }
    }

    if (this.pool.length < this.maxParticles) {
      const particle = this.createParticle();
      this.pool.push(particle);
      return particle;
    }

    return this.pool[0];
  }

  clear() {
    for (const particle of this.pool) {
      particle.active = false;
    }

    this.particles.length = 0;
  }

  emitBurst(x, y, color, count = 8, options = {}) {
    const speed = options.speed ?? 140;
    const size = options.size ?? 5;
    const life = options.life ?? 0.45;

    for (let i = 0; i < count; i += 1) {
      const particle = this.acquireParticle();
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const velocity = speed * (0.55 + Math.random() * 0.65);

      particle.x = x;
      particle.y = y;
      particle.vx = Math.cos(angle) * velocity;
      particle.vy = Math.sin(angle) * velocity;
      particle.life = life;
      particle.maxLife = life;
      particle.size = size * (0.7 + Math.random() * 0.6);
      particle.color = color;
      particle.gravity = options.gravity ?? 220;
      particle.drag = options.drag ?? 0.92;
      particle.active = true;
      this.particles.push(particle);
    }

    this.trimParticles();
  }

  emitSparkles(x, y, color, count = 6) {
    for (let i = 0; i < count; i += 1) {
      const particle = this.acquireParticle();
      const angle = Math.random() * Math.PI * 2;
      const velocity = 60 + Math.random() * 90;

      particle.x = x;
      particle.y = y;
      particle.vx = Math.cos(angle) * velocity;
      particle.vy = Math.sin(angle) * velocity - 40;
      particle.life = 0.35 + Math.random() * 0.2;
      particle.maxLife = 0.55;
      particle.size = 3 + Math.random() * 3;
      particle.color = color;
      particle.gravity = 120;
      particle.drag = 0.9;
      particle.active = true;
      this.particles.push(particle);
    }

    this.trimParticles();
  }

  trimParticles() {
    if (this.particles.length <= this.maxParticles) {
      return;
    }

    this.particles.splice(0, this.particles.length - this.maxParticles);
  }

  update(deltaTime) {
    let writeIndex = 0;

    for (const particle of this.particles) {
      particle.life -= deltaTime;

      if (particle.life <= 0) {
        particle.active = false;
        continue;
      }

      particle.vx *= particle.drag;
      particle.vy *= particle.drag;
      particle.vy += particle.gravity * deltaTime;
      particle.x += particle.vx * deltaTime;
      particle.y += particle.vy * deltaTime;
      this.particles[writeIndex] = particle;
      writeIndex += 1;
    }

    this.particles.length = writeIndex;
  }

  draw(ctx, camera) {
    const screen = this.screenScratch;

    ctx.save();

    for (const particle of this.particles) {
      const alpha = Math.max(0, particle.life / particle.maxLife);
      const screenPosition = camera.worldToScreen(particle);
      screen.x = screenPosition.x;
      screen.y = screenPosition.y;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, particle.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
