import {
  LevelData,
  LevelTheme,
  PlayerStats,
  Projectile,
  Particle,
  Enemy,
  Trap,
  Rect,
  Platform,
  Difficulty,
} from '../types/game';
import { sounds } from '../audio/soundManager';
import { SKINS } from '../utils/skins';

export interface EngineCallbacks {
  onHealthChange: (hp: number) => void;
  onShurikensChange: (shurikens: number, rechargePct: number) => void;
  onDashCooldownChange: (cooldownPct: number) => void;
  onDisguiseChange: (isDisguised: boolean, durationPct: number) => void;
  onCollect: (coins: number, diamonds: number, scrolls: number) => void;
  onLevelComplete: (stats: { time: number; scrolls: number; kills: number }) => void;
  onGameOver: () => void;
  onBossHpChange?: (hp: number, maxHp: number) => void;
  /** Fired when the player activates a checkpoint so the shell can respawn there on death. */
  onCheckpoint?: (spawn: { x: number; y: number }) => void;
  /** v1.2.0 meta hooks — lifetime stats / achievements. */
  onJump?: () => void;
  onKill?: () => void;
  onDeath?: () => void;
  /**
   * Combat combo: fired whenever the combo changes (hit/kill increments it,
   * taking damage or the 2.5s window expiring resets it to 0). `multiplier`
   * is the coin-bonus multiplier for milestones (x1, x1.5 at 5, x2 at 10, ...).
   */
  onCombo?: (combo: number, multiplier: number) => void;
}

/** Optional engine construction options (settings screen wires these). */
export interface EngineOptions {
  /** Default 'normal' = pre-difficulty behavior exactly. */
  difficulty?: Difficulty;
}

export type { Difficulty };

/** Live-applied presentation switches (settings screen mutates this object). */
export interface VisualSettings {
  /** Screen shake on hurt / boss slams. */
  shake: boolean;
  /** Reduced-particles mode: no ambient weather, fewer combat particles. */
  reducedParticles: boolean;
}

interface AmbientPt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  phaseSpeed: number;
  /** bush theme key */
  kind: 'firefly' | 'dust' | 'snow' | 'ember' | 'petal';
  color: string;
}

interface ThemeConfig {
  /** Sky gradient stops (top -> horizon -> bottom). */
  sky: [string, string, string];
  /** Celestial body: none | moon | bloodMoon | sun | emberSun */
  celestial: 'none' | 'moon' | 'bloodMoon' | 'sun' | 'emberSun';
  /** Far silhouette ridge color (0.2x parallax). */
  ridgeFar: string;
  /** Mid silhouette color (0.4x parallax). */
  ridgeMid: string;
  /** Mid layer shape. */
  mid: 'bamboo' | 'pillars' | 'pagoda' | 'temple' | 'volcano' | 'pines';
  /** Platform palette. */
  plat: { fill: string; rim: string; tuft: string | null };
  /** Ambient weather kinds + colors. */
  ambient: { kind: AmbientPt['kind']; colors: string[] }[];
  /** Ambient light haze tint drawn over the sky base (rgba). */
  haze: string;
}

const THEME_CONFIG: Record<LevelTheme, ThemeConfig> = {
  bamboo: {
    sky: ['#0a1626', '#123049', '#050a12'],
    celestial: 'moon',
    ridgeFar: 'rgba(10, 22, 38, 0.9)',
    ridgeMid: 'rgba(6, 12, 20, 0.96)',
    mid: 'bamboo',
    plat: { fill: '#0a0a0c', rim: '#1c221e', tuft: '#0a0a0c' },
    ambient: [
      { kind: 'firefly', colors: ['#fde68a', '#a3e635'] },
      { kind: 'dust', colors: ['#94a3b8'] },
    ],
    haze: 'rgba(20, 60, 80, 0.10)',
  },
  dungeon: {
    sky: ['#0b0b12', '#141422', '#050508'],
    celestial: 'none',
    ridgeFar: 'rgba(22, 22, 36, 0.9)',
    ridgeMid: 'rgba(10, 10, 16, 0.96)',
    mid: 'pillars',
    plat: { fill: '#0d0d12', rim: '#26262f', tuft: null },
    ambient: [{ kind: 'snow', colors: ['#e2e8f0', '#cbd5e1'] }],
    haze: 'rgba(70, 70, 110, 0.08)',
  },
  citadel: {
    sky: ['#1c0f24', '#3b1227', '#09050d'],
    celestial: 'bloodMoon',
    ridgeFar: 'rgba(18, 10, 24, 0.85)',
    ridgeMid: 'rgba(10, 5, 12, 0.96)',
    mid: 'pagoda',
    plat: { fill: '#0a0a0c', rim: '#1c221e', tuft: '#0a0a0c' },
    ambient: [{ kind: 'ember', colors: ['#fb923c', '#ef4444', '#f59e0b'] }],
    haze: 'rgba(120, 30, 40, 0.10)',
  },
  dawn: {
    sky: ['#2e1b4e', '#b4587a', '#f5b97f'],
    celestial: 'sun',
    ridgeFar: 'rgba(88, 60, 120, 0.55)',
    ridgeMid: 'rgba(58, 38, 84, 0.8)',
    mid: 'temple',
    plat: { fill: '#4a3325', rim: '#c98d52', tuft: '#6b4c33' },
    ambient: [{ kind: 'petal', colors: ['#fbcfe8', '#fda4af', '#fef3c7'] }],
    haze: 'rgba(255, 190, 120, 0.12)',
  },
  volcano: {
    sky: ['#160a10', '#3d1220', '#0d0508'],
    celestial: 'emberSun',
    ridgeFar: 'rgba(46, 18, 24, 0.9)',
    ridgeMid: 'rgba(20, 8, 12, 0.97)',
    mid: 'volcano',
    plat: { fill: '#141014', rim: '#7c2d12', tuft: null },
    ambient: [
      { kind: 'ember', colors: ['#fb923c', '#f97316', '#facc15'] },
      { kind: 'dust', colors: ['#78716c'] },
    ],
    haze: 'rgba(249, 115, 22, 0.13)',
  },
  frost: {
    sky: ['#081426', '#14324e', '#050b16'],
    celestial: 'moon',
    ridgeFar: 'rgba(30, 58, 84, 0.75)',
    ridgeMid: 'rgba(10, 24, 40, 0.96)',
    mid: 'pines',
    plat: { fill: '#101820', rim: '#7dd3fc', tuft: '#dbeafe' },
    ambient: [
      { kind: 'snow', colors: ['#f8fafc', '#bae6fd', '#e2e8f0'] },
      { kind: 'dust', colors: ['#93c5fd'] },
    ],
    haze: 'rgba(125, 211, 252, 0.10)',
  },
};

/** Runtime state for one oscillating platform (authored pos = travel center). */
interface MovingPlatformState {
  plat: Platform;
  baseX: number;
  baseY: number;
}

/** Floating combat text (combo milestones). Small capped pool, world-space. */
interface FloatText {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
}

export class NinjaEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private level: LevelData;
  private stats: PlayerStats;
  private callbacks: EngineCallbacks;

  // Player state
  public player = {
    x: 100,
    y: 650,
    vx: 0,
    vy: 0,
    w: 34,
    h: 58,
    isGrounded: false,
    isWallSliding: false,
    wallDir: 0 as -1 | 0 | 1,
    facing: 1 as 1 | -1,
    jumpCount: 0,
    crouching: false,
    sliding: false,
    slideTimer: 0,
    slashing: false,
    slashTimer: 0,
    slashCombo: 1,
    dashing: false,
    dashTimer: 0,
    dashCooldownTimer: 0,
    disguised: false,
    disguiseTimer: 0,
    disguiseCooldownTimer: 0,
    invulnerableTimer: 0,
    shurikens: 3,
    shurikenRechargeTimer: 0,
    animFrame: 0,
    runCycle: 0,
  };

  // World & Camera
  private camera = { x: 0, y: 0, targetX: 0, targetY: 0, shake: 0 };
  private particles: Particle[] = [];
  private projectiles: Projectile[] = [];
  private enemies: Enemy[] = [];
  private traps: Trap[] = [];
  private isRunning: boolean = false;
  private lastTime: number = 0;
  private levelStartTime: number = 0;
  private killsCount: number = 0;
  private scrollsCollected: number = 0;
  private keys: Record<string, boolean> = {};

  // Optional background image API (unused since v1.2.0 — see constructor note)
  private bgImage: HTMLImageElement | null = null;
  private titleBgImage: HTMLImageElement | null = null;

  // --- v1.2.0: themed presentation + juice ---
  private visual: VisualSettings;
  private theme: LevelTheme = 'bamboo';
  private cfg: ThemeConfig = THEME_CONFIG.bamboo;
  /** Freeze-frame on enemy kills (hit-stop, seconds). */
  private hitStopTimer = 0;
  /** Landing-dust detection. */
  private prevGrounded = false;
  private prevVy = 0;
  /** Throttle for skin trail ghosts. */
  private trailTimer = 0;
  /** Themed ambient weather (fireflies/snow/embers/petals). */
  private ambient: AmbientPt[] = [];
  /** Cached sky gradient (rebuilt on viewport height change / theme switch). */
  private skyGrad: CanvasGradient | null = null;
  private skyGradH = 0;

  /** Optional checkpoint spawn point (set by the shell when the player died). */
  private spawnOverride: { x: number; y: number } | null = null;

  // --- Difficulty (easy x0.7 / normal x1 / hard x1.35) ---
  public readonly difficulty: Difficulty;
  private diffFactor: number;

  // --- Moving platforms ---
  private movingPlatforms: MovingPlatformState[] = [];
  private platformTime = 0;
  /** Platform the player is currently standing on (for carrying), if any. */
  private standingPlatform: Platform | null = null;

  // --- Combat combo ---
  private combo = 0;
  private comboTimer = 0;
  private floatTexts: FloatText[] = [];

  // --- Jump feel: coyote time + input buffering ---
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;

  /** Boss stays dormant until the player comes within detection range (or wounds it). */
  private bossActive = false;
  /** Pre-bound rAF loop (avoids per-frame closure allocation). */
  private boundLoop: (timestamp: number) => void = () => {};

  // HiDPI support: logical viewport size in CSS pixels + device pixel ratio
  private dpr: number = 1;
  private viewW: number = 1280;
  private viewH: number = 720;

  constructor(
    canvas: HTMLCanvasElement,
    level: LevelData,
    stats: PlayerStats,
    callbacks: EngineCallbacks,
    bgImgUrl?: string,
    spawnOverride?: { x: number; y: number },
    visual?: VisualSettings,
    options?: EngineOptions
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.handleResize();
    this.level = JSON.parse(JSON.stringify(level)); // deep clone so restarts work fresh
    this.stats = stats;
    this.callbacks = callbacks;
    this.visual = visual || { shake: true, reducedParticles: false };
    this.theme = level.theme || 'bamboo';
    this.cfg = THEME_CONFIG[this.theme];
    this.skyGrad = null;
    this.spawnOverride = spawnOverride || null;
    this.difficulty = options?.difficulty || 'normal';
    this.diffFactor = this.difficulty === 'easy' ? 0.7 : this.difficulty === 'hard' ? 1.35 : 1;
    // Moving platforms: remember authored positions (travel centers) once;
    // resetLevel() restores them so restarts replay the same phase.
    this.movingPlatforms = this.level.platforms
      .filter((p) => p.move)
      .map((plat) => ({ plat, baseX: plat.x, baseY: plat.y }));
    // NOTE: bgImgUrl is intentionally no longer loaded — every level renders
    // its themed procedural sky + parallax silhouettes (v1.2.0), which is
    // cheaper and more coherent than the old JPEG backdrop.
    // Bind the loop ONCE — binding per frame inside requestAnimationFrame
    // allocated a new closure every frame (GC churn on mobile).
    this.boundLoop = this.loop.bind(this);

    this.resetLevel();
  }

  /**
   * HiDPI-aware resize: sizes the canvas backing store to CSS viewport * dpr
   * (capped at 2 for performance) and updates the logical viewport used by
   * camera math, so rendering stays crisp on phone screens.
   */
  public handleResize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(320, window.innerWidth);
    const cssH = Math.max(240, window.innerHeight);
    this.dpr = dpr;
    this.viewW = cssW;
    this.viewH = cssH;
    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
    // Recenter camera immediately on viewport change (guard: player/level may not be initialized yet)
    if (this.player && this.level) {
      const clampX = Math.max(0, Math.min(this.level.worldWidth - cssW, this.player.x - cssW / 2));
      const clampY = Math.max(0, Math.min(this.level.worldHeight - cssH, this.player.y - cssH / 2));
      this.camera.x = clampX;
      this.camera.y = clampY;
      this.camera.targetX = clampX;
      this.camera.targetY = clampY;
      // Resizing the backing store clears the canvas. While the loop is paused
      // (PAUSED / ROUND_SUMMARY / GAME_OVER) no frame would repaint it, leaving
      // a blank/black screen after a device rotation — draw one frame now.
      if (!this.isRunning) {
        this.render();
      }
    }
  }

  public resetLevel(checkpointSpawn?: { x: number; y: number }) {
    const spawn = checkpointSpawn || this.spawnOverride || this.level.spawnPoint;
    this.player.x = spawn.x;
    this.player.y = spawn.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.isGrounded = false;
    this.player.isWallSliding = false;
    this.player.facing = 1;
    this.player.jumpCount = 0;
    this.player.slashing = false;
    this.player.dashing = false;
    this.player.disguised = false;
    this.player.dashCooldownTimer = 0;
    this.player.disguiseCooldownTimer = 0;
    this.player.invulnerableTimer = 0;
    this.player.shurikens = this.stats.shurikensMax;
    this.player.shurikenRechargeTimer = 0;

    this.enemies = JSON.parse(JSON.stringify(this.level.enemies));
    this.traps = JSON.parse(JSON.stringify(this.level.traps));
    // Difficulty scaling applies to the fresh clones only (never compounds
    // across resets; factor 1 on normal = authored stats exactly). Enemy
    // damage funnels through playerTakeDamage, which applies the same factor.
    if (this.diffFactor !== 1) {
      for (const e of this.enemies) {
        e.hp = Math.max(1, Math.round(e.hp * this.diffFactor));
        e.maxHp = Math.max(1, Math.round(e.maxHp * this.diffFactor));
        e.detectionRange = Math.round(e.detectionRange * this.diffFactor);
      }
      for (const t of this.traps) {
        if (t.type === 'swinging_blade' && t.speed) t.speed *= this.diffFactor;
        if (t.type === 'dart_shooter' && t.cooldown) t.cooldown /= this.diffFactor;
      }
    }
    this.projectiles = [];
    this.particles = [];
    this.floatTexts = [];
    // Moving platforms back to authored centers, phase clock rewound.
    this.platformTime = 0;
    this.standingPlatform = null;
    for (const mp of this.movingPlatforms) {
      mp.plat.x = mp.baseX;
      mp.plat.y = mp.baseY;
    }
    // Combo / jump-feel / boss state
    if (this.combo !== 0) {
      this.combo = 0;
      this.callbacks.onCombo?.(0, 1);
    }
    this.comboTimer = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.bossActive = false;
    this.camera.x = this.player.x - this.viewW / 2;
    this.camera.y = this.player.y - this.viewH / 2;
    this.levelStartTime = performance.now();
    this.killsCount = 0;
    this.scrollsCollected = this.level.collectibles.filter(
      (c) => c.type === 'scroll' && c.collected
    ).length;

    // Spawn themed ambient weather (fireflies / snow / embers / petals)
    this.spawnAmbient();

    this.callbacks.onHealthChange(this.stats.hp);
    this.callbacks.onShurikensChange(this.player.shurikens, 1);
    this.callbacks.onDashCooldownChange(1);
    this.callbacks.onDisguiseChange(false, 1);
    // Any level containing a boss reports its HP up front (not just level 3),
    // so the shell can show the boss bar whenever onBossHpChange fires.
    const boss = this.enemies.find((e) => e.type === 'boss_akumu');
    if (boss) this.callbacks.onBossHpChange?.(boss.hp, boss.maxHp);
  }

  public setInput(key: string, pressed: boolean) {
    this.keys[key.toLowerCase()] = pressed;
  }

  public start() {
    // Guard against double-start: two concurrent rAF chains would run the
    // simulation at 2x speed with duplicated entities.
    if (this.isRunning) return;
    this.isRunning = true;
    this.keys = {}; // drop any input held from a previous session/pause
    this.lastTime = performance.now();
    requestAnimationFrame(this.boundLoop);
  }

  public stop() {
    this.isRunning = false;
    // Release held inputs (keyboard / virtual buttons) so the player doesn't
    // keep auto-running after resume — the matching keyup may be swallowed
    // while paused.
    this.keys = {};
  }

  // Action methods
  public triggerJump() {
    if (this.player.dashing) return;
    if (!this.tryJump()) {
      // Input buffering: remember the press briefly so a jump tapped just
      // before landing still fires on touchdown.
      this.jumpBufferTimer = 0.12;
    }
  }

  /** Attempts a jump now; returns false when no jump is available. */
  private tryJump(): boolean {
    // Wall jump check
    if (this.player.isWallSliding) {
      this.player.vy = -14.5;
      this.player.vx = -this.player.wallDir * 8.5;
      this.player.facing = (-this.player.wallDir) as 1 | -1;
      this.player.jumpCount = 1;
      this.player.isWallSliding = false;
      this.coyoteTimer = 0;
      this.createSparks(this.player.x + (this.player.wallDir === 1 ? this.player.w : 0), this.player.y + 20, 8);
      sounds.playJump();
      this.callbacks.onJump?.();
      return true;
    }

    // Ground jump (coyote time forgives running off a ledge a few frames ago)
    if (this.player.isGrounded || this.coyoteTimer > 0) {
      this.player.vy = -14.2;
      this.player.isGrounded = false;
      this.player.jumpCount = 1;
      this.coyoteTimer = 0;
      this.standingPlatform = null;
      sounds.playJump();
      this.callbacks.onJump?.();
      this.createPuff(this.player.x + this.player.w / 2, this.player.y + this.player.h, 6);
      return true;
    }

    if (this.player.jumpCount === 1) {
      // Double jump flip
      this.player.vy = -13.2;
      this.player.jumpCount = 2;
      sounds.playJump();
      this.callbacks.onJump?.();
      this.createPuff(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, 8, '#ffffff');
      return true;
    }

    if (this.player.jumpCount === 0) {
      // Walked/fell off a ledge and coyote time already expired: spend the
      // air jump as the double jump instead of swallowing the input.
      this.player.vy = -13.2;
      this.player.jumpCount = 2;
      sounds.playJump();
      this.callbacks.onJump?.();
      this.createPuff(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, 8, '#ffffff');
      return true;
    }

    return false;
  }

  public triggerSlash() {
    if (this.player.slashing || this.player.dashing || this.player.disguised) return;
    this.player.slashing = true;
    this.player.slashTimer = 0.22; // ~220ms slash duration
    this.player.slashCombo = (this.player.slashCombo % 2) + 1;
    sounds.playSlash();

    // Katana Slash Hitbox calculation
    const slashRange = 68;
    const slashBox: Rect = {
      x: this.player.facing === 1 ? this.player.x + this.player.w - 10 : this.player.x - slashRange + 10,
      y: this.player.y - 12,
      w: slashRange,
      h: this.player.h + 24,
    };

    // Slash particle wave
    this.particles.push({
      x: this.player.facing === 1 ? this.player.x + this.player.w + 10 : this.player.x - 10,
      y: this.player.y + this.player.h / 2,
      vx: this.player.facing * 4,
      vy: 0,
      size: 28,
      color: '#ffffff',
      alpha: 1.0,
      life: 0.18,
      maxLife: 0.18,
      type: 'slash_wave',
      rotation: this.player.facing === 1 ? 0 : Math.PI,
    });

    // Check hit secret walls
    for (const sw of this.level.secretWalls) {
      if (!sw.broken && this.checkOverlap(slashBox, sw)) {
        sw.hp -= this.stats.katanaDamage;
        this.createSparks(sw.x + sw.w / 2, sw.y + sw.h / 2, 10);
        sounds.playClash();
        if (sw.hp <= 0) {
          sw.broken = true;
          this.createPuff(sw.x + sw.w / 2, sw.y + sw.h / 2, 20, '#64748b');
          sounds.playSecret();
        }
      }
    }

    // Check hit projectiles (deflect arrows!)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!p.fromPlayer && this.checkOverlap(slashBox, { x: p.x - 6, y: p.y - 6, w: 12, h: 12 })) {
        sounds.playClash();
        this.createSparks(p.x, p.y, 8);
        // Deflect back towards enemy!
        p.fromPlayer = true;
        p.vx = -p.vx * 1.5;
        p.damage = this.stats.katanaDamage;
      }
    }

    // Check hit enemies
    let hitAny = false;
    for (const enemy of this.enemies) {
      if (enemy.state !== 'dead' && this.checkOverlap(slashBox, enemy)) {
        hitAny = true;
        enemy.vx = this.player.facing * 5; // knockback
        enemy.vy = -3;
        this.camera.shake = 5;
        this.damageEnemy(enemy, this.stats.katanaDamage, 15);
      }
    }
    if (hitAny) {
      this.camera.shake = 6;
    }
  }

  public triggerShuriken() {
    if (this.player.shurikens <= 0 || this.player.disguised) return;
    this.player.shurikens--;
    this.callbacks.onShurikensChange(
      this.player.shurikens,
      1 - this.player.shurikenRechargeTimer / this.stats.shurikenRechargeTime
    );
    sounds.playShurikenThrow();

    const startX = this.player.facing === 1 ? this.player.x + this.player.w + 5 : this.player.x - 10;
    const startY = this.player.y + this.player.h / 2 - 4;

    this.projectiles.push({
      id: 'sh_' + Math.random(),
      type: 'shuriken',
      x: startX,
      y: startY,
      vx: this.player.facing * 18,
      vy: 0,
      damage: Math.round(this.stats.katanaDamage * 0.75),
      fromPlayer: true,
      life: 2.0,
      maxLife: 2.0,
    });
  }

  public triggerDash() {
    if (this.player.dashCooldownTimer > 0 || this.player.dashing || this.player.disguised) return;
    this.player.dashing = true;
    this.player.dashTimer = 0.22;
    this.player.dashCooldownTimer = this.stats.dashCooldown;
    this.player.invulnerableTimer = 0.35;
    this.player.vx = this.player.facing * 26;
    this.player.vy = 0;
    sounds.playDash();

    // Dash trail effect (tinted with the equipped skin)
    const skinDef = SKINS[this.stats.skin] || SKINS.arashi;
    for (let i = 0; i < 5; i++) {
      this.particles.push({
        x: this.player.x - this.player.facing * (i * 12),
        y: this.player.y,
        vx: -this.player.facing * 1.5,
        vy: 0,
        size: 20,
        color: skinDef.trail,
        alpha: 0.7,
        life: 0.25,
        maxLife: 0.25,
        type: 'smoke',
      });
    }

    // Dash slash damage
    const dashBox: Rect = {
      x: this.player.facing === 1 ? this.player.x : this.player.x - 140,
      y: this.player.y,
      w: 160,
      h: this.player.h,
    };

    for (const enemy of this.enemies) {
      if (enemy.state !== 'dead' && this.checkOverlap(dashBox, enemy)) {
        this.damageEnemy(enemy, Math.round(this.stats.katanaDamage * 1.2), 20);
      }
    }
  }

  public triggerDisguise() {
    if (this.player.disguiseCooldownTimer > 0 || this.player.dashing) return;
    this.player.disguised = !this.player.disguised;
    sounds.playDisguise();
    this.createPuff(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, 25, '#94a3b8');

    if (this.player.disguised) {
      this.player.disguiseTimer = this.stats.disguiseDuration;
      this.player.vx = 0;
    } else {
      this.player.disguiseCooldownTimer = 4.0;
    }
    this.callbacks.onDisguiseChange(this.player.disguised, 1);
  }

  // Main Loop
  private loop(timestamp: number) {
    if (!this.isRunning) return;
    const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05);
    this.lastTime = timestamp;

    this.update(dt);
    this.render();

    requestAnimationFrame(this.boundLoop);
  }

  private update(dt: number) {
    // 0. Hit-stop: freeze the whole simulation briefly after a kill for impact
    //    (render keeps running, so the freeze-frame reads as intentional juice).
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }

    // 0b. Combo window decay + floating text drift
    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.resetCombo();
    }
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const ft = this.floatTexts[i];
      ft.life -= dt;
      ft.y -= 42 * dt;
      if (ft.life <= 0) this.floatTexts.splice(i, 1);
    }
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;

    // 1. Shuriken recharge timer
    if (this.player.shurikens < this.stats.shurikensMax) {
      this.player.shurikenRechargeTimer += dt;
      if (this.player.shurikenRechargeTimer >= this.stats.shurikenRechargeTime) {
        this.player.shurikens++;
        this.player.shurikenRechargeTimer = 0;
      }
      this.callbacks.onShurikensChange(
        this.player.shurikens,
        this.player.shurikenRechargeTimer / this.stats.shurikenRechargeTime
      );
    }

    // 2. Dash cooldown timer
    if (this.player.dashCooldownTimer > 0) {
      this.player.dashCooldownTimer -= dt;
      this.callbacks.onDashCooldownChange(
        1 - Math.max(0, this.player.dashCooldownTimer) / this.stats.dashCooldown
      );
    }

    // 3. Disguise timer
    if (this.player.disguised) {
      this.player.disguiseTimer -= dt;
      this.callbacks.onDisguiseChange(
        true,
        Math.max(0, this.player.disguiseTimer) / this.stats.disguiseDuration
      );
      if (this.player.disguiseTimer <= 0) {
        this.player.disguised = false;
        this.player.disguiseCooldownTimer = 4.0;
        this.createPuff(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, 20, '#94a3b8');
        sounds.playDisguise();
        this.callbacks.onDisguiseChange(false, 0);
      }
    } else if (this.player.disguiseCooldownTimer > 0) {
      this.player.disguiseCooldownTimer -= dt;
      this.callbacks.onDisguiseChange(
        false,
        1 - Math.max(0, this.player.disguiseCooldownTimer) / 4.0
      );
    }

    // 4. Invulnerability timer
    if (this.player.invulnerableTimer > 0) {
      this.player.invulnerableTimer -= dt;
    }

    // 5. Slash timer
    if (this.player.slashing) {
      this.player.slashTimer -= dt;
      if (this.player.slashTimer <= 0) {
        this.player.slashing = false;
      }
    }

    // 6. Dash active timer
    if (this.player.dashing) {
      this.player.dashTimer -= dt;
      if (this.player.dashTimer <= 0) {
        this.player.dashing = false;
        this.player.vx = this.player.facing * 4;
      }
    }

    // 6b. Skin trail ghosts (dash streaks + faint running wisps)
    this.trailTimer -= dt;
    if (this.trailTimer <= 0) {
      if (this.player.dashing) {
        this.trailTimer = 0.028;
        this.spawnDashGhost();
      } else if (this.player.isGrounded && Math.abs(this.player.vx) > 5.5 && !this.player.disguised) {
        this.trailTimer = 0.12;
        this.spawnRunWisp();
      }
    }

    // 7. Player horizontal movement from keys
    if (!this.player.dashing && !this.player.disguised) {
      const left = this.keys['a'] || this.keys['arrowleft'];
      const right = this.keys['d'] || this.keys['arrowright'];
      const crouch = this.keys['s'] || this.keys['arrowdown'];

      this.player.crouching = crouch && this.player.isGrounded;

      const targetSpeed = this.player.crouching ? 2.5 : 7.2;

      if (left && !right) {
        this.player.vx = -targetSpeed;
        this.player.facing = -1;
        this.player.runCycle += dt * 14;
      } else if (right && !left) {
        this.player.vx = targetSpeed;
        this.player.facing = 1;
        this.player.runCycle += dt * 14;
      } else {
        this.player.vx *= 0.78; // friction
        if (Math.abs(this.player.vx) < 0.2) this.player.vx = 0;
      }
    } else if (this.player.disguised) {
      this.player.vx = 0;
    }

    // 8. Gravity and vertical physics
    if (!this.player.dashing) {
      const gravity = this.player.isWallSliding ? 14 : 32;
      this.player.vy += gravity * dt;
      if (this.player.isWallSliding && this.player.vy > 3.5) {
        this.player.vy = 3.5; // slow slide drag
        // Wall sparks
        if (Math.random() < 0.4) {
          this.createSparks(
            this.player.x + (this.player.wallDir === 1 ? this.player.w : 0),
            this.player.y + 25,
            1
          );
        }
      }
    }

    // 8b. Moving platforms oscillate and carry a standing player
    this.updateMovingPlatforms(dt);

    // 9. Integrate Player Position & Collisions
    this.prevGrounded = this.player.isGrounded;
    this.prevVy = this.player.vy;
    this.movePlayerWithCollisions(dt);

    // Coyote time refresh / decay
    if (this.player.isGrounded) {
      this.coyoteTimer = 0.12;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer -= dt;
    }

    // Buffered jump: a press just before landing/wall-touch fires now
    if (this.jumpBufferTimer > 0 && (this.player.isGrounded || this.player.isWallSliding)) {
      this.jumpBufferTimer = 0;
      this.tryJump();
    }

    // Landing dust: noticeable impact after a fall
    if (!this.prevGrounded && this.player.isGrounded && this.prevVy > 6.5) {
      this.createLandingDust();
    }

    // 10. Update Traps
    this.updateTraps(dt);

    // 11. Update Enemies
    this.updateEnemies(dt);

    // 12. Update Projectiles
    this.updateProjectiles(dt);

    // 13. Update Collectibles & Checkpoints
    this.updateCollectibles();

    // 14. Check Exit Portal
    if (this.checkOverlap(this.player, this.level.exitPortal)) {
      this.triggerVictory();
    }

    // 15. Check Void / Pit Fall
    if (this.player.y > this.level.worldHeight + 100) {
      this.playerTakeDamage(999);
    }

    // 16. Update Particles
    this.updateParticles(dt);
    this.updateAmbient(dt);

    // 17. Smooth Camera Lerp
    this.camera.targetX = this.player.x - this.viewW / 2 + (this.player.facing * 120);
    this.camera.targetY = this.player.y - this.viewH / 2;

    // Bounds clamp
    this.camera.targetX = Math.max(0, Math.min(this.level.worldWidth - this.viewW, this.camera.targetX));
    this.camera.targetY = Math.max(0, Math.min(this.level.worldHeight - this.viewH, this.camera.targetY));

    this.camera.x += (this.camera.targetX - this.camera.x) * 0.12;
    this.camera.y += (this.camera.targetY - this.camera.y) * 0.12;

    if (this.camera.shake > 0) {
      this.camera.shake *= 0.88;
      if (this.camera.shake < 0.2) this.camera.shake = 0;
    }
  }

  /**
   * Oscillates moving platforms around their authored centers and carries
   * the player by the platform's frame delta while standing on one. Runs
   * before player integration so the normal collision pass then re-seats
   * the player on the (moved) top surface.
   */
  private updateMovingPlatforms(dt: number) {
    if (this.movingPlatforms.length === 0) return;
    this.platformTime += dt;
    const p = this.player;
    for (const mp of this.movingPlatforms) {
      const move = mp.plat.move!;
      const offset = Math.sin(this.platformTime * move.speed + (move.phase || 0)) * move.range;
      const nx = move.axis === 'x' ? mp.baseX + offset : mp.baseX;
      const ny = move.axis === 'y' ? mp.baseY + offset : mp.baseY;
      const dx = nx - mp.plat.x;
      const dy = ny - mp.plat.y;
      mp.plat.x = nx;
      mp.plat.y = ny;
      if (this.standingPlatform === mp.plat && p.isGrounded) {
        p.x += dx;
        p.y += dy;
      }
    }
  }

  private movePlayerWithCollisions(dt: number) {
    const p = this.player;
    const dx = p.vx * 60 * dt;
    const dy = p.vy * 60 * dt;

    // Move X
    p.x += dx;
    let wallTouchDir: -1 | 0 | 1 = 0;

    for (const plat of this.level.platforms) {
      if (plat.type === 'bamboo') continue; // bamboo is one-way from top only
      if (this.checkOverlap(p, plat)) {
        // Standing on top of a moving platform: never treat it as a wall
        // (the carry step already moved the player with it).
        if (plat.move && p.y + p.h <= plat.y + 12) continue;
        if (p.vx > 0) {
          p.x = plat.x - p.w;
          wallTouchDir = 1;
        } else if (p.vx < 0) {
          p.x = plat.x + plat.w;
          wallTouchDir = -1;
        } else if (plat.move) {
          // A moving platform slid into a stationary player: push out the
          // short way instead of leaving them embedded.
          const pushLeft = p.x + p.w - plat.x;
          const pushRight = plat.x + plat.w - p.x;
          if (pushLeft < pushRight) {
            p.x = plat.x - p.w;
            wallTouchDir = 1;
          } else {
            p.x = plat.x + plat.w;
            wallTouchDir = -1;
          }
        }
        p.vx = 0;
      }
    }

    // Secret unbroken walls collision
    for (const sw of this.level.secretWalls) {
      if (!sw.broken && this.checkOverlap(p, sw)) {
        if (p.vx > 0) p.x = sw.x - p.w;
        else if (p.vx < 0) p.x = sw.x + sw.w;
        p.vx = 0;
      }
    }

    // Move Y
    const prevBottom = p.y + p.h;
    p.y += dy;
    p.isGrounded = false;
    this.standingPlatform = null;

    for (const plat of this.level.platforms) {
      if (plat.type === 'bamboo') {
        // One way: only land if falling through top
        if (p.vy > 0 && prevBottom <= plat.y + 10 && this.checkOverlap(p, plat)) {
          p.y = plat.y - p.h;
          p.vy = 0;
          p.isGrounded = true;
          p.jumpCount = 0;
          this.standingPlatform = plat;
        }
        continue;
      }

      if (this.checkOverlap(p, plat)) {
        if (p.vy > 0) {
          // Moving platforms only catch the player from above (generous
          // tolerance covers the platform rising to meet a fall); a lift
          // descending onto the player's head must not teleport them on top.
          if (plat.move && prevBottom > plat.y + 16) continue;
          p.y = plat.y - p.h;
          p.vy = 0;
          p.isGrounded = true;
          p.jumpCount = 0;
          this.standingPlatform = plat;
        } else if (p.vy < 0) {
          p.y = plat.y + plat.h;
          p.vy = 0;
        }
      }
    }

    // Wall slide detection
    if (!p.isGrounded && wallTouchDir !== 0 && p.vy > 0) {
      p.isWallSliding = true;
      p.wallDir = wallTouchDir;
    } else {
      p.isWallSliding = false;
      p.wallDir = 0;
    }
  }

  private updateTraps(dt: number) {
    for (const trap of this.traps) {
      if (trap.type === 'spikes') {
        // Spikes deal damage if player touches them and isn't invulnerable/disguised
        if (!this.player.disguised && this.checkOverlap(this.player, trap)) {
          this.playerTakeDamage(1);
        }
      } else if (trap.type === 'swinging_blade') {
        // Harmonic motion
        trap.angle = Math.sin(performance.now() * 0.001 * (trap.speed || 2.5)) * 1.2;
        const bladeX = (trap.anchorX || trap.x) + Math.sin(trap.angle) * (trap.length || 180);
        const bladeY = (trap.anchorY || trap.y) + Math.cos(trap.angle) * (trap.length || 180);
        trap.x = bladeX - trap.w / 2;
        trap.y = bladeY - trap.h / 2;

        if (!this.player.disguised && this.checkOverlap(this.player, trap)) {
          this.playerTakeDamage(1);
          sounds.playHit();
        }
      } else if (trap.type === 'dart_shooter') {
        trap.timer = (trap.timer || 0) + dt;
        if (trap.timer >= (trap.cooldown || 2.5)) {
          trap.timer = 0;
          // Shoot poison dart
          this.projectiles.push({
            id: 'dart_' + Math.random(),
            type: 'enemy_arrow',
            x: trap.direction === 'right' ? trap.x + trap.w + 4 : trap.x - 10,
            y: trap.y + trap.h / 2,
            vx: (trap.direction === 'right' ? 1 : -1) * 11,
            vy: 0,
            damage: 1,
            fromPlayer: false,
            life: 3.5,
            maxLife: 3.5,
          });
          sounds.playShurikenThrow();
        }
      }
    }
  }

  private updateEnemies(dt: number) {
    for (const enemy of this.enemies) {
      if (enemy.state === 'dead') continue;

      const distToPlayer = Math.hypot(
        this.player.x + this.player.w / 2 - (enemy.x + enemy.w / 2),
        this.player.y + this.player.h / 2 - (enemy.y + enemy.h / 2)
      );

      // Disguise makes enemies oblivious!
      const playerDetected = !this.player.disguised && distToPlayer < enemy.detectionRange;

      if (enemy.type === 'boss_akumu') {
        this.updateBossAkumu(enemy, dt, distToPlayer);
        continue;
      }

      if (enemy.type === 'archer') {
        // Archer stays in place, aims and fires poison arrows
        if (playerDetected) {
          enemy.direction = this.player.x > enemy.x ? 1 : -1;
          enemy.attackTimer += dt;
          if (enemy.attackTimer >= enemy.attackCooldown) {
            enemy.attackTimer = 0;
            // Fire arrow
            this.projectiles.push({
              id: 'arr_' + Math.random(),
              type: 'enemy_arrow',
              x: enemy.direction === 1 ? enemy.x + enemy.w + 5 : enemy.x - 10,
              y: enemy.y + 20,
              vx: enemy.direction * 10.5,
              vy: -1.2,
              damage: 1,
              fromPlayer: false,
              life: 3.5,
              maxLife: 3.5,
            });
            sounds.playShurikenThrow();
          }
        }
      } else {
        // Patrol / Melee attack
        if (playerDetected) {
          enemy.direction = this.player.x > enemy.x ? 1 : -1;
          const chaseSpeed = enemy.type === 'hound' ? 5.2 : 2.8;
          enemy.vx = enemy.direction * chaseSpeed;

          // Melee attack if close
          if (distToPlayer < 45) {
            enemy.attackTimer += dt;
            if (enemy.attackTimer >= enemy.attackCooldown) {
              enemy.attackTimer = 0;
              this.playerTakeDamage(1);
              sounds.playSlash();
            }
          }
        } else {
          // Normal patrol
          const patrolSpeed = enemy.type === 'hound' ? 3.0 : 1.4;
          enemy.vx = enemy.direction * patrolSpeed;
          if (enemy.x <= enemy.patrolMinX) {
            enemy.direction = 1;
          } else if (enemy.x >= enemy.patrolMaxX) {
            enemy.direction = -1;
          }
        }

        // Apply enemy physics with a LEDGE GUARD: enemies have no gravity, so
        // without this check a chasing enemy would happily walk off a platform
        // and float across spike chasms.
        const nextEnemyX = enemy.x + enemy.vx * 60 * dt;
        const probeX = enemy.vx > 0 ? nextEnemyX + enemy.w : nextEnemyX;
        if (this.hasGroundBelow(probeX, enemy.y + enemy.h)) {
          enemy.x = nextEnemyX;
        } else {
          enemy.vx = 0;
          if (!playerDetected) {
            // Patrol reached a ledge before its bounds — turn around.
            enemy.direction = (enemy.direction * -1) as 1 | -1;
          }
        }
      }
    }
  }

  /** True when there is walkable solid ground within a step below (footY). */
  private hasGroundBelow(cx: number, footY: number): boolean {
    for (const plat of this.level.platforms) {
      if (plat.type !== 'solid') continue;
      if (cx >= plat.x && cx <= plat.x + plat.w && plat.y >= footY - 8 && plat.y <= footY + 48) {
        return true;
      }
    }
    return false;
  }

  private updateBossAkumu(boss: Enemy, dt: number, distToPlayer: number) {
    // Dormant until the player enters detection range (or wounds it from
    // afar) — keeps the boss from sniping/teleporting across the level
    // during the approach, in any level that contains one.
    if (!this.bossActive) {
      if (distToPlayer < boss.detectionRange && !this.player.disguised) {
        this.bossActive = true;
        this.createPuff(boss.x + boss.w / 2, boss.y + boss.h / 2, 30, '#dc2626');
        sounds.playDeath();
        this.camera.shake = 8;
      } else {
        return;
      }
    }
    boss.attackTimer += dt;
    boss.teleportTimer = (boss.teleportTimer || 4.0) - dt;
    boss.direction = this.player.x > boss.x ? 1 : -1;

    // Boss Phase transition at 50% HP
    if (boss.hp < boss.maxHp * 0.5 && boss.bossPhase === 1) {
      boss.bossPhase = 2;
      this.createPuff(boss.x + boss.w / 2, boss.y + boss.h / 2, 35, '#dc2626');
      sounds.playDeath();
    }

    // Teleportation mechanic
    if (boss.teleportTimer <= 0) {
      boss.teleportTimer = boss.bossPhase === 2 ? 3.0 : 4.5;
      this.createPuff(boss.x + boss.w / 2, boss.y + boss.h / 2, 25, '#7f1d1d');
      // Teleport behind or above player, clamped to the boss's authored
      // arena (patrol bounds) rather than any one level's coordinates.
      const targetSide = Math.random() > 0.5 ? 1 : -1;
      boss.x = Math.max(boss.patrolMinX, Math.min(boss.patrolMaxX, this.player.x + targetSide * 160));
      this.createPuff(boss.x + boss.w / 2, boss.y + boss.h / 2, 25, '#7f1d1d');
      sounds.playDash();
      // Slam impact juice
      this.camera.shake = 8;
    }

    // Attacks
    const attackCd = boss.bossPhase === 2 ? 1.4 : 2.0;
    if (boss.attackTimer >= attackCd) {
      boss.attackTimer = 0;
      const attackChoice = Math.random();

      if (attackChoice > 0.4) {
        // Blade wave projectile
        this.projectiles.push({
          id: 'bwave_' + Math.random(),
          type: 'boss_blade_wave',
          x: boss.direction === 1 ? boss.x + boss.w + 10 : boss.x - 20,
          y: boss.y + boss.h / 2 - 10,
          vx: boss.direction * 12,
          vy: 0,
          damage: 1,
          fromPlayer: false,
          life: 3.0,
          maxLife: 3.0,
        });
        sounds.playSlash();
      } else {
        // Melee leap rush
        boss.vx = boss.direction * 9.5;
        sounds.playDash();
        this.camera.shake = 5;
      }
    }

    boss.x += (boss.vx || 0) * 60 * dt;
    boss.vx *= 0.88;

    // Contact damage if close
    if (distToPlayer < 55 && !this.player.disguised) {
      this.playerTakeDamage(1);
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      p.x += p.vx * 60 * dt;
      p.y += p.vy * 60 * dt;

      // Shuriken spin sparks
      if (p.type === 'shuriken') {
        p.vy += 0.08; // slight gravity drop
      }

      // Check hit platforms
      let hitSolid = false;
      for (const plat of this.level.platforms) {
        if (plat.type === 'solid' && this.pointInRect(p.x, p.y, plat)) {
          hitSolid = true;
          this.createSparks(p.x, p.y, 4);
          sounds.playClash();
          break;
        }
      }

      if (hitSolid) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Check hit enemies (if from player)
      if (p.fromPlayer) {
        for (const enemy of this.enemies) {
          if (enemy.state !== 'dead' && this.pointInRect(p.x, p.y, enemy)) {
            this.damageEnemy(enemy, p.damage, 15, p.x, p.y);
            this.projectiles.splice(i, 1);
            break;
          }
        }
      } else {
        // Enemy projectile hits player
        if (!this.player.disguised && this.pointInRect(p.x, p.y, this.player)) {
          this.playerTakeDamage(p.damage);
          this.createBlood(p.x, p.y, 8);
          sounds.playHit();
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private updateCollectibles() {
    for (const c of this.level.collectibles) {
      if (!c.collected && this.checkOverlap(this.player, { x: c.x - 14, y: c.y - 14, w: 28, h: 28 })) {
        c.collected = true;
        if (c.type === 'coin') {
          this.stats.coins += 10;
          sounds.playCoin();
          this.createSparks(c.x, c.y, 6, '#facc15');
        } else if (c.type === 'scroll') {
          this.scrollsCollected++;
          this.stats.diamonds += 1;
          sounds.playSecret();
          this.createSparks(c.x, c.y, 12, '#38bdf8');
        } else if (c.type === 'diamond') {
          this.stats.diamonds += 3;
          sounds.playSecret();
          this.createSparks(c.x, c.y, 15, '#a855f7');
        } else if (c.type === 'health_potion') {
          this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + 2);
          this.callbacks.onHealthChange(this.stats.hp);
          sounds.playCoin();
          this.createPuff(c.x, c.y, 12, '#22c55e');
        }
        this.callbacks.onCollect(this.stats.coins, this.stats.diamonds, this.scrollsCollected);
      }
    }

    // Checkpoints
    for (const chk of this.level.checkpoints) {
      if (!chk.activated && this.checkOverlap(this.player, { x: chk.x - 20, y: chk.y - 30, w: 40, h: 60 })) {
        chk.activated = true;
        sounds.playCheckpoint();
        this.createPuff(chk.x, chk.y, 18, '#38bdf8');
        // Report to the shell so death/respawn can start from here.
        this.callbacks.onCheckpoint?.({ x: chk.x, y: chk.y - 30 });
      }
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        if (pt.type === 'sakura') {
          // Recycle sakura petals across viewport
          pt.life = 100;
          pt.x = this.camera.x + this.viewW + 10;
          pt.y = this.camera.y + Math.random() * this.viewH;
          continue;
        }
        this.particles.splice(i, 1);
        continue;
      }

      pt.x += pt.vx * 60 * dt;
      pt.y += pt.vy * 60 * dt;

      if (pt.rotation !== undefined && pt.vRot !== undefined) {
        pt.rotation += pt.vRot;
      }

      if (pt.type === 'blood') {
        pt.vy += 0.4; // gravity on blood drops
      }
    }
  }

  public playerTakeDamage(amount: number) {
    // Lethal falls (amount >= 999) always land — otherwise spike invulnerability
    // would let the player fall past the void check and die seconds late.
    const lethal = amount >= 999;
    if (!lethal && (this.player.invulnerableTimer > 0 || this.player.dashing || this.player.disguised)) return;

    // Difficulty scales damage taken (easy x0.7 / hard x1.35); hp may become
    // fractional, which the heart HUD renders as a partially-lost heart.
    if (!lethal && this.diffFactor !== 1) {
      amount = Math.round(amount * this.diffFactor * 100) / 100;
    }
    this.stats.hp -= amount;
    this.resetCombo();
    this.player.invulnerableTimer = 1.0;
    this.camera.shake = 7;
    this.createBlood(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, 20);
    sounds.playHit();
    this.callbacks.onHealthChange(Math.max(0, this.stats.hp));

    if (this.stats.hp <= 0) {
      this.triggerGameOver();
    }
  }

  /** Registers kill juice: brief hit-stop + meta hook. */
  private registerKill() {
    this.hitStopTimer = 0.07;
    this.callbacks.onKill?.();
  }

  /**
   * Single funnel for player-inflicted enemy damage (slash / dash /
   * shuriken / deflected arrows): combo, kill rewards, boss HP reporting.
   */
  private damageEnemy(enemy: Enemy, damage: number, coinReward: number, hitX?: number, hitY?: number) {
    const cx = hitX ?? enemy.x + enemy.w / 2;
    const cy = hitY ?? enemy.y + enemy.h / 2;
    enemy.hp -= damage;
    enemy.state = 'hurt';
    this.createBlood(cx, cy, 14);
    sounds.playHit();
    this.registerComboHit(enemy.x + enemy.w / 2, enemy.y);

    if (enemy.type === 'boss_akumu') {
      this.bossActive = true; // wounding the boss wakes it from anywhere
      this.callbacks.onBossHpChange?.(Math.max(0, enemy.hp), enemy.maxHp);
    }

    if (enemy.hp <= 0) {
      enemy.state = 'dead';
      this.killsCount++;
      this.registerKill();
      this.stats.coins += coinReward;
      this.callbacks.onCollect(this.stats.coins, this.stats.diamonds, this.scrollsCollected);
      this.createBlood(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, 25);
      sounds.playHit();
    }
  }

  private comboMultiplier(): number {
    return 1 + Math.floor(this.combo / 5) * 0.5;
  }

  /** Each landed hit/kill extends the combo; every 5th pays bonus coins. */
  private registerComboHit(x: number, y: number) {
    this.combo++;
    this.comboTimer = 2.5;
    const multiplier = this.comboMultiplier();
    this.callbacks.onCombo?.(this.combo, multiplier);
    if (this.combo % 5 === 0) {
      const bonus = Math.round(10 * multiplier);
      this.stats.coins += bonus;
      this.callbacks.onCollect(this.stats.coins, this.stats.diamonds, this.scrollsCollected);
      this.addFloatText(x, y - 18, `${this.combo} COMBO +${bonus}`, '#facc15');
      this.createSparks(x, y, 12, '#facc15');
      sounds.playCoin();
    }
  }

  private resetCombo() {
    if (this.combo === 0) return;
    this.combo = 0;
    this.comboTimer = 0;
    this.callbacks.onCombo?.(0, 1);
  }

  private addFloatText(x: number, y: number, text: string, color: string) {
    if (this.floatTexts.length >= 8) this.floatTexts.shift();
    this.floatTexts.push({ x, y, life: 1.1, maxLife: 1.1, text, color });
  }

  private triggerVictory() {
    this.stop();
    sounds.playVictory();
    const elapsedTime = Math.round((performance.now() - this.levelStartTime) / 1000);
    this.callbacks.onLevelComplete({
      time: elapsedTime,
      scrolls: this.scrollsCollected,
      kills: this.killsCount,
    });
  }

  private triggerGameOver() {
    this.stop();
    sounds.playDeath();
    this.callbacks.onDeath?.();
    this.callbacks.onGameOver();
  }

  // Particle Generators
  /** Scales decorative particle counts down in reduced-particles mode. */
  private pCount(count: number): number {
    return this.visual.reducedParticles ? Math.ceil(count / 3) : count;
  }

  private createBlood(x: number, y: number, count: number) {
    count = this.pCount(count);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 6;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size: 2.5 + Math.random() * 3,
        color: Math.random() > 0.3 ? '#dc2626' : '#991b1b',
        alpha: 0.95,
        life: 0.4 + Math.random() * 0.4,
        maxLife: 0.8,
        type: 'blood',
      });
    }
  }

  private createSparks(x: number, y: number, count: number, color = '#fef08a') {
    count = this.pCount(count);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 7;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 1.5 + Math.random() * 2,
        color,
        alpha: 1.0,
        life: 0.2 + Math.random() * 0.25,
        maxLife: 0.45,
        type: 'spark',
      });
    }
  }

  private createPuff(x: number, y: number, count: number, color = '#94a3b8') {
    count = this.pCount(count);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 4;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1,
        size: 5 + Math.random() * 10,
        color,
        alpha: 0.7,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        type: 'smoke',
      });
    }
  }

  // Collision Helpers
  private checkOverlap(r1: Rect, r2: Rect): boolean {
    return (
      r1.x < r2.x + r2.w &&
      r1.x + r1.w > r2.x &&
      r1.y < r2.y + r2.h &&
      r1.y + r1.h > r2.y
    );
  }

  private pointInRect(px: number, py: number, r: Rect): boolean {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  // ------------------------------------------------------ ambient & juice FX

  /** Themed ambient weather: fireflies/dust, snow, embers or petals (cap ~40). */
  private spawnAmbient() {
    this.ambient.length = 0;
    if (this.visual.reducedParticles) return;

    const smallScreen = this.viewW < 520;
    const cap = smallScreen ? 24 : 40;
    const kinds = this.cfg.ambient;
    if (kinds.length === 0) return;

    for (let i = 0; i < cap; i++) {
      // Spread kinds round-robin (fireflies+dust mix, etc.)
      const spec = kinds[i % kinds.length];
      const colors = spec.colors;
      this.ambient.push(this.makeAmbientPt(spec.kind, colors[i % colors.length], true));
    }
  }

  private makeAmbientPt(kind: AmbientPt['kind'], color: string, anywhere: boolean): AmbientPt {
    const m = 80; // spawn margin outside the viewport
    const cx = this.camera.x;
    const cy = this.camera.y;
    const x = cx + (anywhere ? Math.random() * this.viewW : this.viewW + m);
    const y = cy + (Math.random() * this.viewH - (anywhere ? 0 : m));
    switch (kind) {
      case 'firefly':
        return { x, y, vx: (Math.random() - 0.5) * 0.6, vy: (Math.random() - 0.5) * 0.5, size: 1.6 + Math.random() * 1.6, alpha: 0.55 + Math.random() * 0.45, phase: Math.random() * Math.PI * 2, phaseSpeed: 1.5 + Math.random() * 2.5, kind, color };
      case 'dust':
        return { x, y, vx: -0.25 - Math.random() * 0.5, vy: 0.08 + Math.random() * 0.2, size: 0.9 + Math.random() * 1.4, alpha: 0.16 + Math.random() * 0.25, phase: Math.random() * Math.PI * 2, phaseSpeed: 0.6 + Math.random(), kind, color };
      case 'snow':
        return { x, y, vx: -0.35 - Math.random() * 0.5, vy: 0.55 + Math.random() * 0.9, size: 1.1 + Math.random() * 1.8, alpha: 0.4 + Math.random() * 0.45, phase: Math.random() * Math.PI * 2, phaseSpeed: 0.9 + Math.random() * 1.4, kind, color };
      case 'ember':
        return { x, y, vx: -0.15 + Math.random() * 0.5, vy: -(0.5 + Math.random() * 1.1), size: 1 + Math.random() * 1.8, alpha: 0.5 + Math.random() * 0.5, phase: Math.random() * Math.PI * 2, phaseSpeed: 2 + Math.random() * 3, kind, color };
      case 'petal':
      default:
        return { x, y, vx: -0.6 - Math.random() * 0.9, vy: 0.35 + Math.random() * 0.6, size: 1.8 + Math.random() * 2.4, alpha: 0.4 + Math.random() * 0.4, phase: Math.random() * Math.PI * 2, phaseSpeed: 0.8 + Math.random() * 1.4, kind: 'petal', color };
    }
  }

  /** Cheap wrap-around update — no allocations, no shadows, precomputed colors. */
  private updateAmbient(dt: number) {
    if (this.ambient.length === 0) return;
    const step = 60 * dt;
    const m = 90;
    const left = this.camera.x - m;
    const right = this.camera.x + this.viewW + m;
    const top = this.camera.y - m;
    const bottom = this.camera.y + this.viewH + m;

    for (let i = 0; i < this.ambient.length; i++) {
      const a = this.ambient[i];
      a.phase += a.phaseSpeed * dt;
      // Gentle sway for floaty kinds
      if (a.kind === 'snow' || a.kind === 'petal' || a.kind === 'ember' || a.kind === 'firefly') {
        a.x += (a.vx + Math.sin(a.phase) * 0.35) * step;
      } else {
        a.x += a.vx * step;
      }
      a.y += a.vy * step;

      // Wrap around the camera viewport
      if (a.x < left) a.x = right;
      else if (a.x > right) a.x = left;
      if (a.y < top) a.y = bottom;
      else if (a.y > bottom) a.y = top;
    }
  }

  private renderAmbient(ctx: CanvasRenderingContext2D) {
    if (this.ambient.length === 0) return;
    for (let i = 0; i < this.ambient.length; i++) {
      const a = this.ambient[i];
      // Precomputed color; cheap phase pulse instead of per-particle shadows
      const pulse = a.kind === 'firefly' || a.kind === 'ember' ? 0.55 + 0.45 * Math.sin(a.phase * 2.0) : 1;
      ctx.globalAlpha = a.alpha * pulse;
      ctx.fillStyle = a.color;
      if (a.kind === 'petal') {
        ctx.beginPath();
        ctx.ellipse(a.x, a.y, a.size, a.size * 0.55, a.phase, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Soft dust burst when the player lands hard. */
  private createLandingDust() {
    const x = this.player.x + this.player.w / 2;
    const y = this.player.y + this.player.h;
    const n = this.pCount(9);
    for (let i = 0; i < n; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      this.particles.push({
        x: x + dir * Math.random() * 8,
        y: y - Math.random() * 4,
        vx: dir * (0.8 + Math.random() * 2.2),
        vy: -(0.3 + Math.random() * 1.1),
        size: 2.5 + Math.random() * 4,
        color:
          this.theme === 'dawn'
            ? '#d8b489'
            : this.theme === 'frost'
              ? '#dbeafe'
              : this.theme === 'volcano'
                ? '#78716c'
                : '#5b5b57',
        alpha: 0.6,
        life: 0.3 + Math.random() * 0.25,
        maxLife: 0.55,
        type: 'dust',
      });
    }
  }

  /** After-image of the ninja tinted with the equipped skin (dash streaks). */
  private spawnDashGhost() {
    const skinDef = SKINS[this.stats.skin] || SKINS.arashi;
    this.particles.push({
      x: this.player.x + this.player.w / 2 - this.player.facing * 10,
      y: this.player.y + this.player.h / 2,
      vx: -this.player.facing * 2.2,
      vy: 0,
      size: 16,
      color: skinDef.trail,
      alpha: 0.55,
      life: 0.22,
      maxLife: 0.22,
      type: 'ghost',
    });
  }

  /** Faint wisp trailing the ninja while sprinting. */
  private spawnRunWisp() {
    const skinDef = SKINS[this.stats.skin] || SKINS.arashi;
    this.particles.push({
      x: this.player.x + this.player.w / 2 - this.player.facing * 8,
      y: this.player.y + this.player.h * 0.75,
      vx: -this.player.facing * 0.8,
      vy: -0.2 - Math.random() * 0.4,
      size: 2 + Math.random() * 2.5,
      color: Math.random() > 0.5 ? skinDef.trail : skinDef.trail2,
      alpha: 0.45,
      life: 0.35 + Math.random() * 0.2,
      maxLife: 0.55,
      type: 'spark',
    });
  }

  // RENDERING
  public render() {
    const ctx = this.ctx;
    const w = this.viewW;
    const h = this.viewH;

    // Apply camera shake (0 when the screen-shake setting is off)
    const shakeAmp = this.visual.shake ? this.camera.shake : 0;
    const shakeX = (Math.random() - 0.5) * shakeAmp * 2;
    const shakeY = (Math.random() - 0.5) * shakeAmp * 2;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, w, h);

    // 1. Draw Parallax Background
    this.renderParallaxBackground(ctx, w, h);

    // Translate to camera coordinates
    ctx.translate(-Math.round(this.camera.x + shakeX), -Math.round(this.camera.y + shakeY));

    // 2. Draw Checkpoints
    this.renderCheckpoints(ctx);

    // 3. Draw Platforms & Secret Walls
    this.renderPlatforms(ctx);

    // 4. Draw Traps
    this.renderTraps(ctx);

    // 5. Draw Exit Portal
    this.renderExitPortal(ctx);

    // 6. Draw Collectibles
    this.renderCollectibles(ctx);

    // 7. Draw Enemies
    this.renderEnemies(ctx);

    // 8. Draw Player (Ninja Arashi silhouette)
    this.renderPlayer(ctx);

    // 9. Draw Projectiles
    this.renderProjectiles(ctx);

    // 10. Draw Particles
    this.renderParticles(ctx);

    // 11. Themed ambient weather (fireflies / snow / embers / petals)
    this.renderAmbient(ctx);

    // 12. Floating combat text (combo milestones)
    this.renderFloatTexts(ctx);

    ctx.restore();
  }

  private renderParallaxBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const cfg = this.cfg;
    const cam = this.camera;

    // --- Sky gradient (cached per viewport height) ---
    if (!this.skyGrad || this.skyGradH !== h) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, cfg.sky[0]);
      g.addColorStop(0.55, cfg.sky[1]);
      g.addColorStop(1, cfg.sky[2]);
      this.skyGrad = g;
      this.skyGradH = h;
    }
    ctx.fillStyle = this.skyGrad;
    ctx.fillRect(0, 0, w, h);

    // --- Celestial body ---
    if (cfg.celestial === 'moon') {
      const mx = w * 0.72 - cam.x * 0.05;
      const my = h * 0.26;
      const g = ctx.createRadialGradient(mx, my, 6, mx, my, 78);
      g.addColorStop(0, '#e8f4f8');
      g.addColorStop(0.35, '#9fd8e8');
      g.addColorStop(0.85, 'rgba(80, 140, 160, 0.35)');
      g.addColorStop(1, 'rgba(80, 140, 160, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mx, my, 78, 0, Math.PI * 2);
      ctx.fill();
    } else if (cfg.celestial === 'bloodMoon') {
      const mx = w * 0.72 - cam.x * 0.05;
      const my = h * 0.28;
      const g = ctx.createRadialGradient(mx, my, 10, mx, my, 80);
      g.addColorStop(0, '#fee2e2');
      g.addColorStop(0.3, '#ef4444');
      g.addColorStop(0.8, '#991b1b');
      g.addColorStop(1, 'rgba(153, 27, 27, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mx, my, 80, 0, Math.PI * 2);
      ctx.fill();
    } else if (cfg.celestial === 'emberSun') {
      // Low smoldering disc over the caldera rim
      const sx = w * 0.68 - cam.x * 0.04;
      const sy = h * 0.58;
      const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, 150);
      g.addColorStop(0, '#ffedd5');
      g.addColorStop(0.22, '#fb923c');
      g.addColorStop(0.55, 'rgba(220, 60, 30, 0.45)');
      g.addColorStop(1, 'rgba(180, 40, 20, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 150, 0, Math.PI * 2);
      ctx.fill();
    } else if (cfg.celestial === 'sun') {
      // Rising dawn sun on the horizon
      const sx = w * 0.62 - cam.x * 0.04;
      const sy = h * 0.52;
      const g = ctx.createRadialGradient(sx, sy, 12, sx, sy, 130);
      g.addColorStop(0, '#fff7e0');
      g.addColorStop(0.25, '#ffd98a');
      g.addColorStop(0.6, 'rgba(255, 170, 100, 0.45)');
      g.addColorStop(1, 'rgba(255, 150, 90, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 130, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- Far ridge line (0.2x parallax) ---
    this.drawRidge(ctx, w, h, cam.x * 0.2, h * 0.62, 55, 0.004, cfg.ridgeFar);

    // --- Mid silhouette layer (0.4x parallax) ---
    this.drawMidLayer(ctx, w, h, cam.x * 0.4);

    // --- Light haze band over the base sky ---
    ctx.fillStyle = cfg.haze;
    ctx.fillRect(0, h * 0.45, w, h * 0.55);
  }

  /** Rolling mountain ridge (cheap sin curve, screen-space). */
  private drawRidge(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    offset: number,
    baseY: number,
    amp: number,
    freq: number,
    color: string
  ) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 20; x += 24) {
      const wx = x + offset;
      const y = baseY - (Math.sin(wx * freq) * 0.6 + Math.sin(wx * freq * 2.7 + 1.7) * 0.4) * amp;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w + 20, h);
    ctx.closePath();
    ctx.fill();
  }

  /** Theme mid-ground: bamboo stalks / dungeon pillars / pagodas / temple columns. */
  private drawMidLayer(ctx: CanvasRenderingContext2D, w: number, h: number, offset: number) {
    const cfg = this.cfg;
    const groundY = h * 0.86;

    if (cfg.mid === 'bamboo') {
      // Clusters of tall bamboo stalks on the mid ridge
      ctx.fillStyle = cfg.ridgeMid;
      const spacing = 140;
      const start = -((offset % spacing) + spacing) % spacing - spacing;
      for (let sx = start; sx < w + spacing; sx += spacing) {
        const wx = sx + offset; // world-ish x for deterministic heights
        const stalkH = 130 + ((Math.sin(wx * 0.013) + 1) / 2) * 120;
        const top = groundY - stalkH;
        ctx.fillRect(sx + 10, top, 7, stalkH);
        ctx.fillRect(sx + 46, top + 26, 6, stalkH - 26);
        ctx.fillRect(sx + 88, top + 10, 6, stalkH - 10);
        // Leaf ticks
        ctx.fillRect(sx + 2, top + 18, 24, 3);
        ctx.fillRect(sx + 40, top + 48, 22, 3);
      }
    } else if (cfg.mid === 'pillars') {
      // Dungeon colonnade with hanging chains
      ctx.fillStyle = cfg.ridgeMid;
      const spacing = 190;
      const start = -((offset % spacing) + spacing) % spacing - spacing;
      for (let sx = start; sx < w + spacing; sx += spacing) {
        ctx.fillRect(sx, groundY - 210, 26, 210);
        ctx.fillRect(sx - 6, groundY - 218, 38, 10);
        ctx.fillRect(sx - 6, groundY - 16, 38, 16);
        // Chain
        const wx = sx + offset;
        const chainLen = 60 + ((Math.sin(wx * 0.021) + 1) / 2) * 50;
        ctx.fillRect(sx + 58, groundY - 240, 3, chainLen);
      }
    } else if (cfg.mid === 'pagoda') {
      // Tiered pagoda towers of the blood-moon citadel
      ctx.fillStyle = cfg.ridgeMid;
      const spacing = 260;
      const start = -((offset % spacing) + spacing) % spacing - spacing;
      for (let sx = start; sx < w + spacing; sx += spacing) {
        const wx = sx + offset;
        const towerH = 150 + ((Math.sin(wx * 0.011) + 1) / 2) * 90;
        const base = groundY;
        const top = base - towerH;
        ctx.fillRect(sx + 20, top + 34, 56, towerH - 34);
        // Tiered roofs
        ctx.beginPath();
        ctx.moveTo(sx + 6, top + 40);
        ctx.lineTo(sx + 48, top);
        ctx.lineTo(sx + 90, top + 40);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(sx + 2, top + 78);
        ctx.lineTo(sx + 48, top + 40);
        ctx.lineTo(sx + 94, top + 78);
        ctx.closePath();
        ctx.fill();
      }
    } else if (cfg.mid === 'volcano') {
      // Smoldering cones with glowing lava seams
      const spacing = 340;
      const start = -((offset % spacing) + spacing) % spacing - spacing;
      for (let sx = start; sx < w + spacing; sx += spacing) {
        const wx = sx + offset;
        const coneH = 170 + ((Math.sin(wx * 0.009) + 1) / 2) * 110;
        const top = groundY - coneH;
        ctx.fillStyle = cfg.ridgeMid;
        ctx.beginPath();
        ctx.moveTo(sx - 30, groundY);
        ctx.lineTo(sx + 95, top);
        ctx.lineTo(sx + 125, top);
        ctx.lineTo(sx + 250, groundY);
        ctx.closePath();
        ctx.fill();
        // Lava seams down the flanks + crater glow
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(sx + 108, top + 4);
        ctx.lineTo(sx + 88, top + coneH * 0.45);
        ctx.lineTo(sx + 104, top + coneH * 0.8);
        ctx.moveTo(sx + 114, top + 4);
        ctx.lineTo(sx + 140, top + coneH * 0.5);
        ctx.stroke();
        ctx.fillStyle = 'rgba(251, 146, 60, 0.8)';
        ctx.fillRect(sx + 97, top - 2, 26, 4);
      }
    } else if (cfg.mid === 'pines') {
      // Snow-laden pines under the moon
      const spacing = 150;
      const start = -((offset % spacing) + spacing) % spacing - spacing;
      for (let sx = start; sx < w + spacing; sx += spacing) {
        const wx = sx + offset;
        const treeH = 140 + ((Math.sin(wx * 0.017) + 1) / 2) * 110;
        const top = groundY - treeH;
        ctx.fillStyle = cfg.ridgeMid;
        ctx.fillRect(sx + 28, groundY - 26, 7, 26); // trunk
        // Tiered triangular canopy
        for (let tier = 0; tier < 3; tier++) {
          const ty = top + tier * (treeH * 0.26);
          const halfW = 16 + tier * 13;
          ctx.beginPath();
          ctx.moveTo(sx + 31 - halfW, ty + treeH * 0.34);
          ctx.lineTo(sx + 31, ty);
          ctx.lineTo(sx + 31 + halfW, ty + treeH * 0.34);
          ctx.closePath();
          ctx.fill();
        }
        // Snow cap glint
        ctx.fillStyle = 'rgba(219, 234, 254, 0.5)';
        ctx.beginPath();
        ctx.moveTo(sx + 23, top + 16);
        ctx.lineTo(sx + 31, top);
        ctx.lineTo(sx + 39, top + 16);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Dawn temple: sandstone colonnade + torii finials
      ctx.fillStyle = cfg.ridgeMid;
      const spacing = 170;
      const start = -((offset % spacing) + spacing) % spacing - spacing;
      for (let sx = start; sx < w + spacing; sx += spacing) {
        ctx.fillRect(sx, groundY - 190, 18, 190);
        ctx.fillRect(sx - 5, groundY - 198, 28, 9);
        // Crossbeam
        ctx.fillRect(sx - 14, groundY - 186, 52, 6);
        ctx.fillRect(sx - 8, groundY - 172, 40, 5);
      }
    }
  }

  private renderPlatforms(ctx: CanvasRenderingContext2D) {
    const style = this.cfg.plat;
    for (const plat of this.level.platforms) {
      if (plat.move) {
        this.renderMovingPlatform(ctx, plat);
        continue;
      }
      if (plat.type === 'bamboo') {
        // Bamboo platform (slender wooden bridge with rope ties)
        ctx.fillStyle = this.theme === 'dawn' ? '#5a4632' : '#1e1b18';
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

        // Bamboo nodes
        ctx.strokeStyle = this.theme === 'dawn' ? '#8a6b47' : '#3a332a';
        ctx.lineWidth = 2;
        for (let bx = plat.x + 15; bx < plat.x + plat.w; bx += 22) {
          ctx.beginPath();
          ctx.moveTo(bx, plat.y);
          ctx.lineTo(bx, plat.y + plat.h);
          ctx.stroke();
        }

        // Top moss / highlight line
        ctx.strokeStyle = this.theme === 'dawn' ? '#d9a05f' : '#4a5538';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(plat.x, plat.y + 1);
        ctx.lineTo(plat.x + plat.w, plat.y + 1);
        ctx.stroke();
      } else {
        // Theme-tinted silhouette ground/rock platform
        ctx.fillStyle = style.fill;
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

        // Upper rim outline with theme highlight
        ctx.fillStyle = style.rim;
        ctx.fillRect(plat.x, plat.y, plat.w, 4);

        // Small decorative grass tufts on edges (theme opt-in)
        if (style.tuft) {
          ctx.fillStyle = style.tuft;
          for (let gx = plat.x + 8; gx < plat.x + plat.w - 8; gx += 28) {
            ctx.beginPath();
            ctx.moveTo(gx, plat.y);
            ctx.lineTo(gx + 3, plat.y - 6);
            ctx.lineTo(gx + 6, plat.y);
            ctx.fill();
          }
        }
      }
    }

    this.renderSecretWalls(ctx);
  }

  /** Rune-carved ferry/lift slab: travel guide, hanging chains, glowing sigils. */
  private renderMovingPlatform(ctx: CanvasRenderingContext2D, plat: Platform) {
    const move = plat.move!;
    const accent = this.theme === 'frost' ? '#7dd3fc' : this.theme === 'volcano' ? '#fb923c' : '#facc15';
    const cx = plat.x + plat.w / 2;
    const cy = plat.y + plat.h / 2;

    // Faint dotted travel path between the oscillation extremes
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    if (move.axis === 'x') {
      // Recover travel center from current offset
      const off = Math.sin(this.platformTime * move.speed + (move.phase || 0)) * move.range;
      ctx.moveTo(cx - off - move.range, cy);
      ctx.lineTo(cx - off + move.range, cy);
    } else {
      const off = Math.sin(this.platformTime * move.speed + (move.phase || 0)) * move.range;
      ctx.moveTo(cx, cy - off - move.range);
      ctx.lineTo(cx, cy - off + move.range);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Chains rising from both ends (ferries hang, lifts are hoisted)
    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(plat.x + 8, plat.y);
    ctx.lineTo(plat.x + 8, plat.y - 72);
    ctx.moveTo(plat.x + plat.w - 8, plat.y);
    ctx.lineTo(plat.x + plat.w - 8, plat.y - 72);
    ctx.stroke();
    ctx.setLineDash([]);

    // Stone slab with accent rim
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
    ctx.fillStyle = accent;
    ctx.fillRect(plat.x, plat.y, plat.w, 3);

    // Pulsing rune sigils along the face
    const pulse = 0.55 + 0.45 * Math.sin(performance.now() * 0.006 + plat.x * 0.05);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = accent;
    for (let rx = plat.x + 16; rx < plat.x + plat.w - 8; rx += 26) {
      ctx.beginPath();
      ctx.moveTo(rx, plat.y + 7);
      ctx.lineTo(rx + 4, plat.y + plat.h / 2 + 3);
      ctx.lineTo(rx, plat.y + plat.h - 3);
      ctx.lineTo(rx - 4, plat.y + plat.h / 2 + 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private renderFloatTexts(ctx: CanvasRenderingContext2D) {
    if (this.floatTexts.length === 0) return;
    ctx.save();
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const ft of this.floatTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.shadowColor = ft.color;
      ctx.shadowBlur = 8;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  private renderSecretWalls(ctx: CanvasRenderingContext2D) {
    // Secret Walls (show slight crack fissures until broken)
    for (const sw of this.level.secretWalls) {
      if (!sw.broken) {
        ctx.fillStyle = '#17171d';
        ctx.fillRect(sw.x, sw.y, sw.w, sw.h);
        // Crack lines
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sw.x + 6, sw.y + 10);
        ctx.lineTo(sw.x + 18, sw.y + sw.h * 0.4);
        ctx.lineTo(sw.x + 8, sw.y + sw.h * 0.8);
        ctx.stroke();
      }
    }
  }

  private renderTraps(ctx: CanvasRenderingContext2D) {
    for (const trap of this.traps) {
      if (trap.type === 'spikes') {
        // Deadly sharp spikes
        ctx.fillStyle = '#09090b';
        const numSpikes = Math.floor(trap.w / 14);
        const spikeW = trap.w / numSpikes;
        ctx.beginPath();
        for (let i = 0; i < numSpikes; i++) {
          const sx = trap.x + i * spikeW;
          ctx.moveTo(sx, trap.y + trap.h);
          ctx.lineTo(sx + spikeW / 2, trap.y);
          ctx.lineTo(sx + spikeW, trap.y + trap.h);
        }
        ctx.fill();

        // Blood glint on tips
        ctx.fillStyle = '#991b1b';
        for (let i = 0; i < numSpikes; i++) {
          const sx = trap.x + i * spikeW;
          ctx.fillRect(sx + spikeW / 2 - 1, trap.y, 2, 6);
        }
      } else if (trap.type === 'swinging_blade') {
        // Chain
        ctx.strokeStyle = '#52525b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(trap.anchorX || trap.x, trap.anchorY || trap.y);
        ctx.lineTo(trap.x + trap.w / 2, trap.y + trap.h / 2);
        ctx.stroke();

        // Spiked blade ball
        const bx = trap.x + trap.w / 2;
        const by = trap.y + trap.h / 2;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(performance.now() * 0.005);

        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.arc(0, 0, trap.w / 2, 0, Math.PI * 2);
        ctx.fill();

        // Spikes on ball
        ctx.fillStyle = '#09090b';
        for (let a = 0; a < 8; a++) {
          ctx.rotate(Math.PI / 4);
          ctx.beginPath();
          ctx.moveTo(-6, -trap.w / 2);
          ctx.lineTo(0, -trap.w / 2 - 16);
          ctx.lineTo(6, -trap.w / 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (trap.type === 'dart_shooter') {
        // Gargoyle head on wall
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(trap.x, trap.y, trap.w, trap.h);
        // Glowing red mouth/eye
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(trap.x + 8, trap.y + 12, 12, 6);
      }
    }
  }

  private renderCheckpoints(ctx: CanvasRenderingContext2D) {
    for (const chk of this.level.checkpoints) {
      // Jizo stone lantern
      ctx.fillStyle = '#18181b';
      // Base & Pillar
      ctx.fillRect(chk.x - 14, chk.y + 15, 28, 25);
      // Lantern box
      ctx.fillRect(chk.x - 18, chk.y - 15, 36, 30);
      // Roof pagoda cap
      ctx.beginPath();
      ctx.moveTo(chk.x - 26, chk.y - 15);
      ctx.lineTo(chk.x, chk.y - 32);
      ctx.lineTo(chk.x + 26, chk.y - 15);
      ctx.fill();

      // Flame inside
      if (chk.activated) {
        const flamePulse = Math.sin(performance.now() * 0.008) * 3;
        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(chk.x, chk.y, 8 + flamePulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = '#52525b';
        ctx.fillRect(chk.x - 4, chk.y - 4, 8, 8);
      }
    }
  }

  private renderExitPortal(ctx: CanvasRenderingContext2D) {
    const ep = this.level.exitPortal;
    // Grand Torii Gate
    ctx.fillStyle = '#171717';
    // Left & Right pillars
    ctx.fillRect(ep.x, ep.y - 40, 14, ep.h + 40);
    ctx.fillRect(ep.x + ep.w - 14, ep.y - 40, 14, ep.h + 40);
    // Upper curved lintel
    ctx.fillRect(ep.x - 15, ep.y - 45, ep.w + 30, 16);
    ctx.fillRect(ep.x - 6, ep.y - 25, ep.w + 12, 10);

    // Swirling shadow portal vortex
    const pTime = performance.now() * 0.004;
    ctx.save();
    ctx.translate(ep.x + ep.w / 2, ep.y + ep.h / 2);
    const portalGrad = ctx.createRadialGradient(0, 0, 5, 0, 0, ep.w * 0.6);
    portalGrad.addColorStop(0, '#f43f5e');
    portalGrad.addColorStop(0.6, '#881337');
    portalGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = portalGrad;
    ctx.shadowColor = '#f43f5e';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.ellipse(0, 0, ep.w * 0.45, ep.h * 0.45, pTime * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  private renderCollectibles(ctx: CanvasRenderingContext2D) {
    const time = performance.now() * 0.004;
    for (const c of this.level.collectibles) {
      if (c.collected) continue;
      const floatY = Math.sin(time + c.x * 0.05) * 5;
      const cy = c.y + floatY;

      if (c.type === 'coin') {
        // Gold Coin with square hole (Mon)
        ctx.fillStyle = '#eab308';
        ctx.shadowColor = '#eab308';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(c.x, cy, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#713f12';
        ctx.fillRect(c.x - 3, cy - 3, 6, 6);
      } else if (c.type === 'scroll') {
        // Ancient Ninjutsu Scroll with red ribbon
        ctx.fillStyle = '#fef08a';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 10;
        // Scroll body
        ctx.fillRect(c.x - 12, cy - 8, 24, 16);
        // Red seal
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(c.x - 4, cy - 8, 8, 16);
        ctx.shadowBlur = 0;
      } else if (c.type === 'diamond') {
        // Soul Gem
        ctx.fillStyle = '#c084fc';
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(c.x, cy - 12);
        ctx.lineTo(c.x + 9, cy);
        ctx.lineTo(c.x, cy + 12);
        ctx.lineTo(c.x - 9, cy);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (c.type === 'health_potion') {
        // Gourd bottle
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(c.x, cy + 4, 8, 0, Math.PI * 2);
        ctx.arc(c.x, cy - 4, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.player;

    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + p.h / 2);

    // Flashing if invulnerable
    if (p.invulnerableTimer > 0 && Math.floor(performance.now() / 60) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }

    // IF DISGUISED: Render as ancient stone statue or wooden log
    if (p.disguised) {
      ctx.fillStyle = '#334155';
      // Stone guardian silhouette
      ctx.fillRect(-16, -24, 32, 48);
      // Moss top
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(-14, -28, 28, 6);
      // Sleeping eyes (-)
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-8, -12, 5, 2);
      ctx.fillRect(3, -12, 5, 2);
      ctx.restore();
      return;
    }

    if (p.facing === -1) {
      ctx.scale(-1, 1);
    }

    // Eye / scarf colors according to the equipped skin (central registry)
    const skinDef = SKINS[this.stats.skin] || SKINS.arashi;
    const eyeColor = skinDef.eye;
    const scarfColor = skinDef.scarf;

    // Ninja Silhouette drawing in classic Arashi style
    ctx.fillStyle = '#050505';

    if (p.dashing) {
      // Dashing pose (sleek horizontal slice)
      ctx.fillRect(-22, -10, 44, 20);
      // Katana extended front
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(34, 0);
      ctx.stroke();
    } else if (p.slashing) {
      // Slashing pose
      // Torso & legs lunging
      ctx.fillRect(-12, -22, 24, 44);
      // Glowing katana arc
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 4;
      ctx.shadowColor = eyeColor;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(8, -4, 34, -Math.PI * 0.4, Math.PI * 0.35);
      ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (p.isWallSliding) {
      // Wall slide pose (gripping wall with one hand, legs bent)
      ctx.fillRect(-10, -22, 20, 44);
      // Kunai gripping
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(10, -10, 8, 4);
    } else if (!p.isGrounded) {
      // Airborne somersault flip
      const rot = (performance.now() * 0.015) % (Math.PI * 2);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.crouching) {
      // Crouched pose
      ctx.fillRect(-14, 0, 28, 26);
    } else if (Math.abs(p.vx) > 0.5) {
      // Running animation
      const legOffset = Math.sin(p.runCycle) * 10;
      // Head & Torso leaning forward
      ctx.fillRect(-10, -26, 20, 26);
      // Legs
      ctx.fillRect(-12, 0, 8, 24 + legOffset);
      ctx.fillRect(4, 0, 8, 24 - legOffset);
    } else {
      // Idle breathing pose
      const breath = Math.sin(performance.now() * 0.004) * 1.5;
      // Head
      ctx.beginPath();
      ctx.arc(0, -20 + breath, 9, 0, Math.PI * 2);
      ctx.fill();
      // Torso
      ctx.fillRect(-11, -12 + breath, 22, 22);
      // Legs
      ctx.fillRect(-11, 10, 9, 18);
      ctx.fillRect(2, 10, 9, 18);
    }

    // Glowing Eyes slit
    ctx.fillStyle = eyeColor;
    ctx.shadowColor = eyeColor;
    ctx.shadowBlur = 8;
    ctx.fillRect(3, -22, 7, 3);
    ctx.shadowBlur = 0;

    // Fluttering Scarf trailing behind
    const scarfWave1 = Math.sin(performance.now() * 0.01) * 6;
    const scarfWave2 = Math.cos(performance.now() * 0.012) * 8;
    ctx.strokeStyle = scarfColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-6, -16);
    ctx.quadraticCurveTo(-22, -18 + scarfWave1, -38, -12 + scarfWave2);
    ctx.stroke();

    ctx.restore();
  }

  private renderEnemies(ctx: CanvasRenderingContext2D) {
    for (const enemy of this.enemies) {
      if (enemy.state === 'dead') continue;

      ctx.save();
      ctx.translate(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2);

      if (enemy.direction === -1) {
        ctx.scale(-1, 1);
      }

      if (enemy.state === 'hurt') {
        ctx.fillStyle = '#ef4444'; // Flash red on hurt
      } else {
        ctx.fillStyle = '#09090b'; // Pure black silhouette
      }

      if (enemy.type === 'boss_akumu') {
        // Massive Boss Demon Samurai
        // Demon horns
        ctx.beginPath();
        ctx.moveTo(-16, -34);
        ctx.lineTo(-24, -48);
        ctx.lineTo(-12, -38);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(16, -34);
        ctx.lineTo(24, -48);
        ctx.lineTo(12, -38);
        ctx.fill();

        // Towering Body & Armor
        ctx.fillRect(-22, -30, 44, 65);

        // Burning red aura
        const auraAlpha = 0.25 + Math.sin(performance.now() * 0.008) * 0.15;
        ctx.strokeStyle = `rgba(220, 38, 38, ${auraAlpha})`;
        ctx.lineWidth = 6;
        ctx.strokeRect(-25, -34, 50, 72);

        // Glowing red eyes
        ctx.fillStyle = '#ef4444';
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 12;
        ctx.fillRect(4, -26, 9, 4);
        ctx.shadowBlur = 0;

        // Dual cursed Katanas
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(42, 20);
        ctx.moveTo(-18, 0);
        ctx.lineTo(-38, 20);
        ctx.stroke();
      } else if (enemy.type === 'archer') {
        // Archer with drawn bow
        ctx.fillRect(-10, -22, 20, 44);
        // Wooden bow
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(14, 0, 18, -Math.PI * 0.35, Math.PI * 0.35);
        ctx.stroke();

        // Glowing orange eyes
        ctx.fillStyle = '#f97316';
        ctx.fillRect(2, -18, 6, 2.5);
      } else if (enemy.type === 'hound') {
        // Shadow Wolf Beast
        ctx.fillRect(-20, -10, 40, 20);
        // Head
        ctx.beginPath();
        ctx.moveTo(12, -12);
        ctx.lineTo(26, -2);
        ctx.lineTo(12, 6);
        ctx.fill();
        // Burning red eye
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(16, -6, 4, 3);
      } else {
        // Standard Guard & Spearman
        ctx.fillRect(-12, -22, 24, 44);
        // Weapon
        if (enemy.type === 'spearman') {
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-4, 15);
          ctx.lineTo(34, -20);
          ctx.stroke();
        } else {
          // Curved sword
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(6, 4);
          ctx.lineTo(24, 16);
          ctx.stroke();
        }

        // Glowing orange eyes
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(3, -18, 6, 2.5);
      }

      ctx.restore();
    }
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D) {
    for (const p of this.projectiles) {
      if (p.type === 'shuriken') {
        // Spinning four-pointed silver ninja star
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(performance.now() * 0.035);
        ctx.fillStyle = '#f8fafc';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 6;
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.beginPath();
          ctx.moveTo(-3, 0);
          ctx.lineTo(0, -9);
          ctx.lineTo(3, 0);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
        ctx.restore();
      } else if (p.type === 'enemy_arrow') {
        // Poison arrow
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x - p.vx * 1.5, p.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        // Glowing tip
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      } else if (p.type === 'boss_blade_wave') {
        // Crimson sword energy wave
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 22, -Math.PI * 0.4, Math.PI * 0.4);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D) {
    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.alpha * (pt.life / pt.maxLife));
      ctx.fillStyle = pt.color;

      if (pt.type === 'sakura') {
        // Drifting cherry blossom petal
        ctx.translate(pt.x, pt.y);
        if (pt.rotation) ctx.rotate(pt.rotation);
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size, pt.size * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.type === 'slash_wave') {
        ctx.translate(pt.x, pt.y);
        if (pt.rotation) ctx.rotate(pt.rotation);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, -Math.PI * 0.35, Math.PI * 0.35);
        ctx.stroke();
      } else if (pt.type === 'ghost') {
        // Skin-tinted after-image of the ninja (dash streaks)
        ctx.translate(pt.x, pt.y);
        if (pt.rotation) ctx.rotate(pt.rotation);
        ctx.beginPath();
        ctx.roundRect(-pt.size * 0.7, -pt.size, pt.size * 1.4, pt.size * 2, 6);
        ctx.fill();
      } else if (pt.type === 'dust') {
        // Soft ground dust (flat disc, no shadow cost)
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Blood or spark circle
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }
}
