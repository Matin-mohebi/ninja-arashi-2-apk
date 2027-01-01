/**
 * Gamepad polling (standard mapping). Safe when no gamepad is connected:
 * poll() simply reports nothing held/pressed. Edge detection lives here so
 * callers get one-shot "pressed" events for buttons and held state for
 * movement, mirroring keyboard keydown/keyup semantics.
 *
 * Standard mapping indices:
 *   0 A/Cross, 1 B/Circle, 2 X/Square, 3 Y/Triangle,
 *   4 LB, 5 RB, 6 LT, 7 RT, 9 Start, 12-15 D-pad up/down/left/right.
 * Axes: 0 = left stick X, 1 = left stick Y (deadzone applied).
 */
export interface PadState {
  connected: boolean;
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  /** One-shot edges (true only on the poll where the button went down). */
  pressed: {
    jump: boolean; // A
    attack: boolean; // X or B
    shuriken: boolean; // Y
    dash: boolean; // LB/RB/LT/RT
    pause: boolean; // Start
    up: boolean;
    down: boolean;
    left: boolean;
    right: boolean;
  };
}

const DEADZONE = 0.35;

const EMPTY: PadState = {
  connected: false,
  left: false,
  right: false,
  up: false,
  down: false,
  pressed: {
    jump: false, attack: false, shuriken: false, dash: false, pause: false,
    up: false, down: false, left: false, right: false,
  },
};

export class GamepadPoller {
  private prev = new Set<string>();

  poll(): PadState {
    let pad: Gamepad | null = null;
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const p of pads) {
        if (p && p.connected) { pad = p; break; }
      }
    } catch {
      pad = null;
    }
    if (!pad) {
      this.prev.clear();
      return EMPTY;
    }
    const btn = (i: number) => {
      const b = pad!.buttons[i];
      return !!b && (b.pressed || b.value > 0.4);
    };
    const ax = pad.axes[0] || 0;
    const ay = pad.axes[1] || 0;
    const held: Record<string, boolean> = {
      left: btn(14) || ax < -DEADZONE,
      right: btn(15) || ax > DEADZONE,
      up: btn(12) || ay < -DEADZONE,
      down: btn(13) || ay > DEADZONE,
      jump: btn(0),
      attack: btn(2) || btn(1),
      shuriken: btn(3),
      dash: btn(4) || btn(5) || btn(6) || btn(7),
      pause: btn(9),
    };
    const edge = (k: string) => held[k] && !this.prev.has(k);
    const state: PadState = {
      connected: true,
      left: held.left,
      right: held.right,
      up: held.up,
      down: held.down,
      pressed: {
        jump: edge('jump'),
        attack: edge('attack'),
        shuriken: edge('shuriken'),
        dash: edge('dash'),
        pause: edge('pause'),
        up: edge('up'),
        down: edge('down'),
        left: edge('left'),
        right: edge('right'),
      },
    };
    this.prev = new Set(Object.keys(held).filter((k) => held[k]));
    return state;
  }

  reset() {
    this.prev.clear();
  }
}
