import { MenuZoom } from "./MenuZoom.js";
import { normalizeVector } from "../core/MathUtils.js";
import { GameConfig } from "../config/GameConfig.js";
import { TouchControls } from "./TouchControls.js";

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.justPressedKeys = new Set();
    this.mousePosition = { x: 0, y: 0 };
    this.mouseClicked = false;
    this.clickFramesRemaining = 0;
    this.wheelDeltaY = 0;
    this.pointerHeld = false;
    this.lastAimDirection = { x: 1, y: 0 };
    this.touch = new TouchControls(GameConfig.resolution.width, GameConfig.resolution.height);

    window.addEventListener("keydown", (event) => {
      if (isGameKey(event.code)) {
        event.preventDefault();
      }

      if (!this.keys.has(event.code)) {
        this.justPressedKeys.add(event.code);
      }

      this.keys.add(event.code);
    });

    window.addEventListener("keyup", (event) => {
      if (isGameKey(event.code)) {
        event.preventDefault();
      }

      this.keys.delete(event.code);
    });

    canvas.addEventListener("mousemove", (event) => {
      this.mousePosition = this.getCanvasPoint(event);
    });

    // Native context menus can swallow the keyup that stops a town walk.
    canvas.addEventListener("contextmenu", event => event.preventDefault());
    canvas.addEventListener("mousedown", (event) => {
      if (event.button !== 0) return;
      this.mousePosition = this.getCanvasPoint(event);
      if (this.touch.enabled && this.touch.playing) {
        const b=this.touch.buttonAt(this.mousePosition);
        if (b) { this.justPressedKeys.add(b.code); return; }
      }
      this.registerClick();
      this.pointerHeld = true;
    });

    canvas.addEventListener(
      "wheel",
      (event) => {
        this.wheelDeltaY += event.deltaY;
        event.preventDefault();
      },
      { passive: false },
    );

    window.addEventListener("mouseup", (event) => {
      if (event.button !== 0) return;
      this.pointerHeld = false;
    });

    if (this.touch.enabled) {
      this.zoom = new MenuZoom(canvas);
      if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
        this.fullscreenButton = {x:32,y:25,width:252,height:86};
      }
    }
    const touchEvent = event => {
      if (!this.touch.enabled) return;
      if (event.cancelable) event.preventDefault();
      if (this.zoom.handle(event,this)) return;
      for (const t of event.changedTouches) {
        const point=this.getCanvasPoint(t);
        if (event.type==="touchstart") this.touch.start(t,point,this);
        else if (event.type==="touchmove") this.touch.move(t,point,this);
        else this.touch.end(t,point,this,event.type==="touchcancel");
      }
      // Fullscreen requires the original user gesture rather than the next render frame.
      if (event.type==="touchend" && this.touch.state==="menu" && this.panel==="main" &&
          this.fullscreenButton && this.consumeUiClick(this.fullscreenButton)) {
        const change=document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
        change.catch(()=>{this.fullscreenButton=null;});
      }
    };
    for (const type of ["touchstart","touchmove","touchend","touchcancel"]) {
      canvas.addEventListener(type,touchEvent,{passive:false});
    }

    const reset = () => {
      this.keys.clear();
      this.justPressedKeys.clear();
      this.mouseClicked = false;
      this.pointerHeld = false;
      this.touch.reset();
      this.zoom?.reset();
      this.wheelDeltaY = 0;
    };
    window.addEventListener("blur", reset);
    document.addEventListener("visibilitychange", () => { if (document.hidden) reset(); });
  }

  syncTouchState(state, panel) {
    if (!this.touch.enabled) return;
    if (this.panel!==panel || this.touch.state!==state) {
      this.zoom.reset();
      this.panel=panel;
    }
    if (this.touch.state===state) return;
    this.touch.setState(state);
    this.pointerHeld=false;
    this.clearClick();
    this.wheelDeltaY=0;
  }

  // A click stays valid for a couple of frames so it is never dropped due to
  // frame-timing (e.g. a state transition on the same frame the click lands).
  registerClick() {
    this.mouseClicked = true;
    this.clickFramesRemaining = 2;
  }

  isTouchEnabled() {
    return this.touch.enabled;
  }

  getMovementVector() {
    const keyboard = this.getKeyboardMovementVector();
    const touch = this.touch.getMovementVector();

    if (keyboard.x !== 0 || keyboard.y !== 0) {
      return keyboard;
    }

    return touch;
  }

  isMouseInCanvas() {
    return (
      this.mousePosition.x >= 0 &&
      this.mousePosition.x <= this.canvas.width &&
      this.mousePosition.y >= 0 &&
      this.mousePosition.y <= this.canvas.height
    );
  }

  /** Screen mouse position → world aim vector from the player (desktop aiming). */
  getWorldAimDirection(playerPosition, camera) {
    if (!this.isMouseInCanvas()) {
      return {
        direction: this.lastAimDirection,
        valid: false,
      };
    }

    const worldPoint = camera.screenToWorld(this.mousePosition);
    const direction = normalizeVector({
      x: worldPoint.x - playerPosition.x,
      y: worldPoint.y - playerPosition.y,
    });

    if (direction.x !== 0 || direction.y !== 0) {
      this.lastAimDirection = direction;
    }

    return {
      direction: this.lastAimDirection,
      valid: true,
    };
  }

  wasDashJustPressed() {
    return (
      this.justPressedKeys.has("ShiftLeft") ||
      this.justPressedKeys.has("ShiftRight") ||
      this.justPressedKeys.has("Space")
    );
  }

  consumeManualShootClick() {
    return this.consumeClick();
  }

  getKeyboardMovementVector() {
    let x = 0;
    let y = 0;

    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) {
      x -= 1;
    }

    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) {
      x += 1;
    }

    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) {
      y -= 1;
    }

    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) {
      y += 1;
    }

    return { x, y };
  }

  isActionPressed() {
    return this.keys.has("Enter") || this.keys.has("Space");
  }

  wasActionJustPressed() {
    return this.justPressedKeys.has("Enter") || this.justPressedKeys.has("Space");
  }

  isRestartPressed() {
    return this.keys.has("KeyR");
  }

  wasPauseJustPressed() {
    return this.justPressedKeys.has("Escape") || this.justPressedKeys.has("KeyP");
  }

  wasDebugBiomeAdvanceJustPressed() {
    return this.justPressedKeys.has("F9");
  }

  wasKeyJustPressed(code) {
    return this.justPressedKeys.has(code);
  }

  getChoicePressed() {
    if (this.justPressedKeys.has("Digit1")) {
      return 0;
    }

    if (this.justPressedKeys.has("Digit2")) {
      return 1;
    }

    if (this.justPressedKeys.has("Digit3")) {
      return 2;
    }

    return -1;
  }

  isMouseOver(rectangle) {
    return (
      this.mousePosition.x >= rectangle.x &&
      this.mousePosition.x <= rectangle.x + rectangle.width &&
      this.mousePosition.y >= rectangle.y &&
      this.mousePosition.y <= rectangle.y + rectangle.height
    );
  }

  isPointerHeld() {
    return this.pointerHeld;
  }

  consumeClick() {
    const wasClicked = this.mouseClicked;

    this.clearClick();
    return wasClicked;
  }

  consumeUiClick(rectangle) {
    if (!this.isMouseOver(rectangle)) {
      return false;
    }

    const wasClicked = this.mouseClicked;
    this.clearClick();
    return wasClicked;
  }

  consumeWheelDelta() {
    const delta = this.wheelDeltaY;
    this.wheelDeltaY = 0;
    return delta;
  }

  clearClick() {
    this.mouseClicked = false;
    this.clickFramesRemaining = 0;
  }

  endFrame() {
    if (this.mouseClicked) {
      this.clickFramesRemaining -= 1;

      if (this.clickFramesRemaining <= 0) {
        this.mouseClicked = false;
      }
    }

    this.justPressedKeys.clear();
  }

  getCanvasPoint(source) {
    const bounds = this.canvas.getBoundingClientRect();
    const clientX = source.clientX ?? 0;
    const clientY = source.clientY ?? 0;

    if (window.matchMedia("(pointer: coarse) and (orientation: portrait)").matches) {
      return {
        x: ((clientY - bounds.top) / bounds.height) * this.canvas.width,
        y: ((bounds.right - clientX) / bounds.width) * this.canvas.height,
      };
    }
    return {
      x: ((clientX - bounds.left) / bounds.width) * this.canvas.width,
      y: ((clientY - bounds.top) / bounds.height) * this.canvas.height,
    };
  }
}

function isGameKey(code) {
  return (
    code === "F3" ||
    code === "KeyA" ||
    code === "KeyD" ||
    code === "KeyW" ||
    code === "KeyS" ||
    code === "ArrowLeft" ||
    code === "ArrowRight" ||
    code === "ArrowUp" ||
    code === "ArrowDown" ||
    code === "Enter" ||
    code === "Space" ||
    code === "ShiftLeft" ||
    code === "ShiftRight" ||
    code === "KeyR" ||
    code === "Escape" ||
    code === "KeyP" ||
    code === "Digit1" ||
    code === "Digit2" ||
    code === "Digit3"
  );
}
