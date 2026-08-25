(function inputModule() {
  "use strict";

  const KEY_ACTIONS = new Map([
    ["ArrowUp", "thrust"],
    ["KeyW", "thrust"],
    ["ArrowDown", "reverse"],
    ["KeyS", "reverse"],
    ["ArrowLeft", "left"],
    ["KeyA", "left"],
    ["ArrowRight", "right"],
    ["KeyD", "right"],
    ["Space", "fire"],
    ["KeyB", "bomb"],
    ["KeyV", "superBomb"],
    ["KeyM", "mute"],
    ["Escape", "pause"],
  ]);

  class InputController {
    constructor(target = window) {
      this.target = target;
      this.down = new Set();
      this.pressed = new Set();

      this.handleKeyDown = this.handleKeyDown.bind(this);
      this.handleKeyUp = this.handleKeyUp.bind(this);
      this.handleBlur = this.handleBlur.bind(this);

      this.target.addEventListener("keydown", this.handleKeyDown, { passive: false });
      this.target.addEventListener("keyup", this.handleKeyUp, { passive: false });
      this.target.addEventListener("blur", this.handleBlur);
    }

    handleKeyDown(event) {
      const action = KEY_ACTIONS.get(event.code);
      if (!action) return;

      event.preventDefault();
      if (!event.repeat && !this.down.has(action)) {
        this.pressed.add(action);
      }
      this.down.add(action);
    }

    handleKeyUp(event) {
      const action = KEY_ACTIONS.get(event.code);
      if (!action) return;

      event.preventDefault();
      this.down.delete(action);
    }

    handleBlur() {
      this.down.clear();
      this.pressed.clear();
    }

    isDown(action) {
      return this.down.has(action);
    }

    consumePressed(action) {
      if (!this.pressed.has(action)) return false;
      this.pressed.delete(action);
      return true;
    }

    clearPressed() {
      this.pressed.clear();
    }

    destroy() {
      this.target.removeEventListener("keydown", this.handleKeyDown);
      this.target.removeEventListener("keyup", this.handleKeyUp);
      this.target.removeEventListener("blur", this.handleBlur);
      this.handleBlur();
    }
  }

  window.SpacewarInput = Object.freeze({ InputController });
})();
