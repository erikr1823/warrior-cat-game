export class FloatingLabel {
  constructor(x, y, text, options = {}) {
    this.position = { x, y };
    this.text = text;
    this.life = options.life ?? 1.1;
    this.maxLife = this.life;
    this.velocityY = options.velocityY ?? -72;
    this.color = options.color ?? "#9ad8ff";
    this.outline = options.outline ?? "#102030";
    this.scale = options.scale ?? 1;
    this.isDead = false;
  }

  update(deltaTime) {
    this.life -= deltaTime;
    this.position.y += this.velocityY * deltaTime;
    this.velocityY *= 0.985;

    if (this.life <= 0) {
      this.isDead = true;
    }
  }

  getAlpha() {
    const fadeIn = Math.min(1, (this.maxLife - this.life) / 0.12);
    const fadeOut = Math.min(1, this.life / 0.35);
    return fadeIn * fadeOut;
  }
}
