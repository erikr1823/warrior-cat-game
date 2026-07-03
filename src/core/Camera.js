import { GameConfig } from "../config/GameConfig.js";

export class Camera {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.position = { x: 0, y: 0 };
    this.zoom = GameConfig.feel?.cameraZoom ?? 0.87;
  }

  get viewWidth() {
    return this.width / this.zoom;
  }

  get viewHeight() {
    return this.height / this.zoom;
  }

  follow(targetPosition, deltaTime = 1 / 60) {
    const targetX = targetPosition.x - this.viewWidth / 2;
    const targetY = targetPosition.y - this.viewHeight / 2;
    const smoothing = GameConfig.feel?.cameraSmoothing ?? 0.11;
    const frameRateScale = Math.min(deltaTime * 60, 2);
    const blend = 1 - (1 - smoothing) ** frameRateScale;

    this.position.x += (targetX - this.position.x) * blend;
    this.position.y += (targetY - this.position.y) * blend;
  }

  snapTo(targetPosition) {
    this.position.x = targetPosition.x - this.viewWidth / 2;
    this.position.y = targetPosition.y - this.viewHeight / 2;
  }

  screenToWorld(screenPosition) {
    return {
      x: screenPosition.x / this.zoom + this.position.x,
      y: screenPosition.y / this.zoom + this.position.y,
    };
  }

  worldToScreen(position) {
    return {
      x: (position.x - this.position.x) * this.zoom,
      y: (position.y - this.position.y) * this.zoom,
    };
  }
}
