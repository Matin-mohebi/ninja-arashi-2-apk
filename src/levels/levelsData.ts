import { Collectible, Enemy, EnemyType, LevelData } from '../types/game';

// --- Factories for levels 5-8 (same shapes as the hand-written levels 1-4) ---
const FOE_DEFAULTS: Record<EnemyType, { w: number; h: number; cd: number; det: number }> = {
  guard: { w: 36, h: 55, cd: 1.3, det: 210 },
  archer: { w: 36, h: 55, cd: 2.0, det: 380 },
  spearman: { w: 36, h: 55, cd: 1.5, det: 230 },
  hound: { w: 48, h: 40, cd: 1.0, det: 260 },
  boss_akumu: { w: 55, h: 80, cd: 1.5, det: 650 },
};

/** Enemy standing on `surfaceY` (platform top), patrolling [minX, maxX]. */
function foe(
  id: string,
  type: EnemyType,
  x: number,
  surfaceY: number,
  patrolMinX: number,
  patrolMaxX: number,
  hp: number,
  direction: 1 | -1 = -1
): Enemy {
  const d = FOE_DEFAULTS[type];
  return {
    id,
    type,
    x,
    y: surfaceY - d.h + 5,
    vx: 0,
    vy: 0,
    w: d.w,
    h: d.h,
    hp,
    maxHp: hp,
    direction,
    patrolMinX,
    patrolMaxX,
    state: 'patrol',
    attackTimer: 0,
    attackCooldown: d.cd,
    detectionRange: d.det,
    isGrounded: true,
    ...(type === 'boss_akumu' ? { bossPhase: 1, teleportTimer: 4.0 } : {}),
  };
}

function loot(id: string, type: Collectible['type'], x: number, y: number): Collectible {
  return { id, type, x, y, collected: false };
}

export const LEVELS: LevelData[] = [
  // LEVEL 1: The Whispering Bamboo Forest
  {
    id: 1,
    titleFa: 'جنگل نیستان تاریک',
    titleEn: 'The Whispering Bamboo Forest',
    subtitleFa: 'فصل اول: راه شینوبی',
    subtitleEn: 'Act I: The Shinobi Path',
    theme: 'bamboo',
    worldWidth: 3200,
    worldHeight: 900,
    spawnPoint: { x: 100, y: 650 },
    exitPortal: { x: 3000, y: 640, w: 70, h: 100 },
    platforms: [
      // Ground sections with gaps
      { x: 0, y: 740, w: 600, h: 160, type: 'solid' },
      // Spike gap at 600-740
      { x: 740, y: 740, w: 700, h: 160, type: 'solid' },
      // Spike gap at 1440-1580
      { x: 1580, y: 740, w: 800, h: 160, type: 'solid' },
      // Chasm to end
      { x: 2500, y: 740, w: 700, h: 160, type: 'solid' },

      // Elevated platforms & bamboo bridges
      { x: 320, y: 600, w: 140, h: 22, type: 'bamboo' },
      { x: 480, y: 480, w: 160, h: 22, type: 'bamboo' },
      { x: 780, y: 580, w: 180, h: 22, type: 'bamboo' },

      // Wall-jump shaft at 1050
      { x: 1050, y: 380, w: 40, h: 360, type: 'solid' },
      { x: 1180, y: 380, w: 40, h: 360, type: 'solid' },
      { x: 1050, y: 380, w: 170, h: 30, type: 'solid' },

      // High vantage pagoda ledge
      { x: 1300, y: 440, w: 220, h: 24, type: 'bamboo' },

      // Secret cave ceiling & floor at 1700-1950
      { x: 1700, y: 550, w: 250, h: 25, type: 'solid' },
      { x: 2050, y: 600, w: 160, h: 22, type: 'bamboo' },
      { x: 2280, y: 480, w: 180, h: 22, type: 'bamboo' },
      { x: 2520, y: 580, w: 160, h: 22, type: 'bamboo' },
    ],
    traps: [
      // Floor spikes
      { id: 'sp1', type: 'spikes', x: 600, y: 770, w: 140, h: 40 },
      { id: 'sp2', type: 'spikes', x: 1440, y: 770, w: 140, h: 40 },
      { id: 'sp3', type: 'spikes', x: 2380, y: 770, w: 120, h: 40 },

      // Swinging razor blade pendulum
      {
        id: 'sw1',
        type: 'swinging_blade',
        x: 880,
        y: 450,
        w: 50,
        h: 50,
        anchorX: 880,
        anchorY: 300,
        length: 160,
        angle: 0,
        speed: 2.2,
      },
      {
        id: 'sw2',
        type: 'swinging_blade',
        x: 2150,
        y: 420,
        w: 50,
        h: 50,
        anchorX: 2150,
        anchorY: 280,
        length: 170,
        angle: 1,
        speed: 2.5,
      },

      // Dart shooters on wall
      {
        id: 'dt1',
        type: 'dart_shooter',
        x: 1090,
        y: 500,
        w: 30,
        h: 30,
        direction: 'right',
        cooldown: 2.5,
        timer: 1.0,
      },
    ],
    enemies: [
      {
        id: 'e1',
        type: 'guard',
        x: 400,
        y: 690,
        vx: 0,
        vy: 0,
        w: 36,
        h: 55,
        hp: 25,
        maxHp: 25,
        direction: -1,
        patrolMinX: 250,
        patrolMaxX: 550,
        state: 'patrol',
        attackTimer: 0,
        attackCooldown: 1.4,
        detectionRange: 180,
        isGrounded: true,
      },
      {
        id: 'e2',
        type: 'archer',
        x: 1360,
        y: 390,
        vx: 0,
        vy: 0,
        w: 36,
        h: 55,
        hp: 20,
        maxHp: 20,
        direction: -1,
        patrolMinX: 1320,
        patrolMaxX: 1480,
        state: 'patrol',
        attackTimer: 0,
        attackCooldown: 2.2,
        detectionRange: 350,
        isGrounded: true,
      },
      {
        id: 'e3',
        type: 'hound',
        x: 1750,
        y: 695,
        vx: 0,
        vy: 0,
        w: 48,
        h: 40,
        hp: 18,
        maxHp: 18,
        direction: 1,
        patrolMinX: 1620,
        patrolMaxX: 2000,
        state: 'patrol',
        attackTimer: 0,
        attackCooldown: 1.2,
        detectionRange: 240,
        isGrounded: true,
      },
      {
        id: 'e4',
        type: 'guard',
        x: 2700,
        y: 690,
        vx: 0,
        vy: 0,
        w: 36,
        h: 55,
        hp: 30,
        maxHp: 30,
        direction: -1,
        patrolMinX: 2580,
        patrolMaxX: 2880,
        state: 'patrol',
        attackTimer: 0,
        attackCooldown: 1.3,
        detectionRange: 200,
        isGrounded: true,
      },
    ],
    collectibles: [
      // Coins along the path
      { id: 'c1', type: 'coin', x: 200, y: 700, collected: false },
      { id: 'c2', type: 'coin', x: 380, y: 555, collected: false },
      { id: 'c3', type: 'coin', x: 530, y: 440, collected: false },
      { id: 'c4', type: 'coin', x: 860, y: 535, collected: false },
      { id: 'c5', type: 'coin', x: 1115, y: 340, collected: false },
      { id: 'c6', type: 'coin', x: 1750, y: 510, collected: false },
      { id: 'c7', type: 'coin', x: 2330, y: 440, collected: false },
      { id: 'c8', type: 'coin', x: 2800, y: 700, collected: false },

      // 3 Ancient Scrolls (Essential for 3 stars)
      { id: 'sc1', type: 'scroll', x: 510, y: 430, collected: false },
      // Inside the secret alcove (below the ceiling slab at y=550, behind the
      // breakable wall at x=1700) — was floating above the ceiling where the
      // secret wall guarded an empty room.
      { id: 'sc2', type: 'scroll', x: 1850, y: 690, collected: false },
      { id: 'sc3', type: 'scroll', x: 2350, y: 430, collected: false },

      // Diamond & Health
      { id: 'd1', type: 'diamond', x: 1115, y: 310, collected: false },
      { id: 'hp1', type: 'health_potion', x: 1650, y: 700, collected: false },
    ],
    checkpoints: [
      { id: 'chk1', x: 1240, y: 690, activated: false },
      { id: 'chk2', x: 2200, y: 690, activated: false },
    ],
    secretWalls: [
      // Secret wall hiding scroll 2
      { id: 'swall1', x: 1700, y: 575, w: 30, h: 165, hp: 20, broken: false },
    ],
  },

  // LEVEL 2: The Dungeon of Blades
  {
    id: 2,
    titleFa: 'دژ سیاه‌چال و تله‌های مرگ',
    titleEn: 'The Dungeon of Blades',
    subtitleFa: 'فصل دوم: آزمون فولاد',
    subtitleEn: 'Act II: Trial of Steel',
    theme: 'dungeon',
    worldWidth: 3600,
    worldHeight: 950,
    spawnPoint: { x: 120, y: 700 },
    exitPortal: { x: 3450, y: 690, w: 70, h: 100 },
    platforms: [
      { x: 0, y: 790, w: 500, h: 160, type: 'solid' },
      { x: 620, y: 790, w: 600, h: 160, type: 'solid' },
      { x: 1350, y: 790, w: 850, h: 160, type: 'solid' },
      { x: 2350, y: 790, w: 500, h: 160, type: 'solid' },
      { x: 3000, y: 790, w: 600, h: 160, type: 'solid' },

      // Stepping stones above acid / spikes
      { x: 280, y: 650, w: 120, h: 22, type: 'bamboo' },
      { x: 440, y: 520, w: 130, h: 22, type: 'bamboo' },

      // High dungeon pillars & walkways
      { x: 700, y: 620, w: 150, h: 22, type: 'solid' },
      { x: 920, y: 500, w: 160, h: 22, type: 'solid' },

      // Double wall jump corridor
      { x: 1200, y: 350, w: 40, h: 440, type: 'solid' },
      { x: 1340, y: 350, w: 40, h: 440, type: 'solid' },
      { x: 1200, y: 350, w: 180, h: 30, type: 'solid' },

      // Mid-level hanging walkways
      { x: 1500, y: 640, w: 180, h: 24, type: 'solid' },
      { x: 1750, y: 520, w: 200, h: 24, type: 'solid' },
      { x: 2000, y: 640, w: 170, h: 24, type: 'solid' },

      // Secret upper dungeon vault
      { x: 2500, y: 480, w: 280, h: 24, type: 'solid' },
      { x: 2850, y: 560, w: 130, h: 22, type: 'bamboo' },
    ],
    traps: [
      { id: 'sp2_1', type: 'spikes', x: 500, y: 820, w: 120, h: 40 },
      { id: 'sp2_2', type: 'spikes', x: 1220, y: 820, w: 130, h: 40 },
      { id: 'sp2_3', type: 'spikes', x: 2200, y: 820, w: 150, h: 40 },
      { id: 'sp2_4', type: 'spikes', x: 2850, y: 820, w: 150, h: 40 },

      // Triple pendulum blades
      {
        id: 'sw2_1',
        type: 'swinging_blade',
        x: 800,
        y: 480,
        w: 55,
        h: 55,
        anchorX: 800,
        anchorY: 260,
        length: 200,
        angle: 0.8,
        speed: 2.8,
      },
      {
        id: 'sw2_2',
        type: 'swinging_blade',
        x: 1650,
        y: 460,
        w: 55,
        h: 55,
        anchorX: 1650,
        anchorY: 250,
        length: 190,
        angle: -0.6,
        speed: 3.0,
      },
      {
        id: 'sw2_3',
        type: 'swinging_blade',
        x: 2450,
        y: 440,
        w: 55,
        h: 55,
        anchorX: 2450,
        anchorY: 230,
        length: 200,
        angle: 0.5,
        speed: 2.9,
      },

      // Dart shooters
      {
        id: 'dt2_1',
        type: 'dart_shooter',
        x: 1240,
        y: 530,
        w: 30,
        h: 30,
        direction: 'right',
        cooldown: 2.0,
        timer: 0.5,
      },
      {
        id: 'dt2_2',
        type: 'dart_shooter',
        x: 2350,
        y: 720,
        w: 30,
        h: 30,
        direction: 'left',
        cooldown: 2.4,
        timer: 1.2,
      },
    ],
    enemies: [
      {
        id: 'e2_1',
        type: 'spearman',
        x: 750,
        y: 735,
        vx: 0,
        vy: 0,
        w: 36,
        h: 55,
        hp: 35,
        maxHp: 35,
        direction: -1,
        patrolMinX: 650,
        patrolMaxX: 1100,
        state: 'patrol',
        attackTimer: 0,
        attackCooldown: 1.6,
        detectionRange: 220,
        isGrounded: true,
      },
      {
        id: 'e2_2',
        type: 'archer',
        x: 980,
        y: 445,
        vx: 0,
        vy: 0,
        w: 36,
        h: 55,
        hp: 25,
        maxHp: 25,
        direction: -1,
        patrolMinX: 930,
        patrolMaxX: 1040,
        state: 'patrol',
        attackTimer: 0,
        attackCooldown: 2.0,
        detectionRange: 380,
        isGrounded: true,
      },
      {
        id: 'e2_3',
        type: 'hound',
        x: 1450,
        y: 745,
        vx: 0,
        vy: 0,
        w: 48,
        h: 40,
        hp: 22,
        maxHp: 22,
        direction: 1,
        patrolMinX: 1380,
        patrolMaxX: 1700,
        state: 'patrol',
        attackTimer: 0,
        attackCooldown: 1.0,
        detectionRange: 260,
        isGrounded: true,
      },
      {
        id: 'e2_4',
        type: 'guard',
        x: 1850,
        y: 465,
        vx: 0,
        vy: 0,
        w: 36,
        h: 55,
        hp: 35,
        maxHp: 35,
        direction: -1,
        patrolMinX: 1760,
        patrolMaxX: 1920,
        state: 'patrol',
        attackTimer: 0,
        attackCooldown: 1.3,
        detectionRange: 200,
        isGrounded: true,
      },
      {
        id: 'e2_5',
        type: 'spearman',
        x: 3200,
        y: 735,
        vx: 0,
        vy: 0,
        w: 36,
        h: 55,
        hp: 40,
        maxHp: 40,
        direction: -1,
        patrolMinX: 3050,
        patrolMaxX: 3380,
        state: 'patrol',
        attackTimer: 0,
        attackCooldown: 1.5,
        detectionRange: 220,
        isGrounded: true,
      },
    ],
    collectibles: [
      { id: 'c2_1', type: 'coin', x: 320, y: 610, collected: false },
      { id: 'c2_2', type: 'coin', x: 480, y: 480, collected: false },
      { id: 'c2_3', type: 'coin', x: 740, y: 580, collected: false },
      { id: 'c2_4', type: 'coin', x: 1270, y: 310, collected: false },
      { id: 'c2_5', type: 'coin', x: 1820, y: 480, collected: false },
      { id: 'c2_6', type: 'coin', x: 2600, y: 440, collected: false },
      { id: 'c2_7', type: 'coin', x: 3150, y: 750, collected: false },

      // 3 Ancient Scrolls
      { id: 'sc2_1', type: 'scroll', x: 460, y: 470, collected: false },
      { id: 'sc2_2', type: 'scroll', x: 1270, y: 290, collected: false },
      { id: 'sc2_3', type: 'scroll', x: 2700, y: 430, collected: false }, // Secret upper vault

      // Diamonds & Potions
      { id: 'd2_1', type: 'diamond', x: 2750, y: 430, collected: false },
      { id: 'hp2_1', type: 'health_potion', x: 2050, y: 600, collected: false },
    ],
    checkpoints: [
      { id: 'chk2_1', x: 1400, y: 740, activated: false },
      { id: 'chk2_2', x: 2400, y: 740, activated: false },
    ],
    secretWalls: [
      { id: 'swall2_1', x: 2480, y: 480, w: 25, h: 120, hp: 25, broken: false },
    ],
  },

  // LEVEL 3: The Blood Moon Citadel & Boss Akumu
  {
    id: 3,
    titleFa: 'قلعه ماه خونین و نبرد آکومو',
    titleEn: 'Blood Moon Citadel & Akumu',
    subtitleFa: 'فصل سوم: نبرد سرنوشت',
    subtitleEn: 'Act III: Battle of Destiny',
    theme: 'citadel',
    worldWidth: 3200,
    worldHeight: 900,
    spawnPoint: { x: 100, y: 650 },
    exitPortal: { x: 3050, y: 640, w: 70, h: 100 },
    platforms: [
      // Approach path
      { x: 0, y: 740, w: 500, h: 160, type: 'solid' },
      { x: 620, y: 740, w: 450, h: 160, type: 'solid' },
      { x: 1200, y: 740, w: 400, h: 160, type: 'solid' },

      // Pagoda roof climbs
      { x: 350, y: 580, w: 150, h: 22, type: 'bamboo' },
      { x: 520, y: 450, w: 180, h: 24, type: 'bamboo' },
      { x: 780, y: 550, w: 160, h: 22, type: 'bamboo' },
      { x: 980, y: 420, w: 180, h: 24, type: 'bamboo' },

      // Citadel Gate Bridge
      { x: 1350, y: 580, w: 200, h: 22, type: 'bamboo' },

      // Grand Boss Arena (Floor from 1750 to 3150)
      { x: 1700, y: 740, w: 1500, h: 160, type: 'solid' },
      // Boss arena elevated combat ledges
      { x: 1880, y: 580, w: 180, h: 22, type: 'bamboo' },
      { x: 2200, y: 460, w: 240, h: 24, type: 'solid' },
      { x: 2580, y: 580, w: 180, h: 22, type: 'bamboo' },
      // Boundary wall for boss arena — MUST NOT reach the ground (y+h = 740),
      // otherwise the ground gate into the arena is sealed and the level is
      // unfinishable. h=260 leaves a 180px walk-in passage above the floor.
      { x: 1690, y: 300, w: 30, h: 260, type: 'solid' },
    ],
    traps: [
      { id: 'sp3_1', type: 'spikes', x: 500, y: 770, w: 120, h: 40 },
      { id: 'sp3_2', type: 'spikes', x: 1070, y: 770, w: 130, h: 40 },
      { id: 'sp3_3', type: 'spikes', x: 1600, y: 770, w: 100, h: 40 },
      {
        id: 'sw3_1',
        type: 'swinging_blade',
        x: 880,
        y: 400,
        w: 55,
        h: 55,
        anchorX: 880,
        anchorY: 220,
        length: 190,
        angle: 0.7,
        speed: 3.2,
      },
    ],
    enemies: [
      {
        id: 'e3_guard1',
        type: 'guard',
        x: 380,
        y: 690,
        vx: 0,
        vy: 0,
        w: 36,
        h: 55,
        hp: 35,
        maxHp: 35,
        direction: -1,
        patrolMinX: 200,
        patrolMaxX: 480,
        state: 'patrol',
        attackTimer: 0,
        attackCooldown: 1.2,
        detectionRange: 200,
        isGrounded: true,
      },
      {
        id: 'e3_archer1',
        type: 'archer',
        x: 1040,
        y: 365,
        vx: 0,
        vy: 0,
        w: 36,
        h: 55,
        hp: 30,
        maxHp: 30,
        direction: -1,
        patrolMinX: 1000,
        patrolMaxX: 1120,
        state: 'patrol',
        attackTimer: 0,
        attackCooldown: 1.8,
        detectionRange: 400,
        isGrounded: true,
      },
      // THE BOSS: AKUMU
      {
        id: 'boss_akumu_main',
        type: 'boss_akumu',
        x: 2350,
        y: 660,
        vx: 0,
        vy: 0,
        w: 55,
        h: 80,
        hp: 200,
        maxHp: 200,
        direction: -1,
        patrolMinX: 1800,
        patrolMaxX: 2900,
        state: 'patrol',
        attackTimer: 0,
        attackCooldown: 1.5,
        detectionRange: 600,
        isGrounded: true,
        bossPhase: 1,
        teleportTimer: 4.0,
      },
    ],
    collectibles: [
      { id: 'c3_1', type: 'coin', x: 260, y: 700, collected: false },
      { id: 'c3_2', type: 'coin', x: 420, y: 535, collected: false },
      { id: 'c3_3', type: 'coin', x: 600, y: 405, collected: false },
      { id: 'c3_4', type: 'coin', x: 1050, y: 375, collected: false },
      { id: 'c3_5', type: 'coin', x: 1450, y: 535, collected: false },
      { id: 'c3_6', type: 'coin', x: 1950, y: 535, collected: false },
      { id: 'c3_7', type: 'coin', x: 2300, y: 415, collected: false },
      { id: 'c3_8', type: 'coin', x: 2650, y: 535, collected: false },

      // 3 Scrolls
      { id: 'sc3_1', type: 'scroll', x: 610, y: 395, collected: false },
      { id: 'sc3_2', type: 'scroll', x: 1470, y: 520, collected: false },
      { id: 'sc3_3', type: 'scroll', x: 2310, y: 400, collected: false }, // Over boss arena

      // Rare Soul Diamonds
      { id: 'd3_1', type: 'diamond', x: 1070, y: 360, collected: false },
      { id: 'd3_2', type: 'diamond', x: 2330, y: 370, collected: false },

      { id: 'hp3_1', type: 'health_potion', x: 1300, y: 700, collected: false },
    ],
    checkpoints: [
      { id: 'chk3_1', x: 1250, y: 690, activated: false },
      { id: 'chk3_boss', x: 1750, y: 690, activated: false },
    ],
    secretWalls: [],
  },

  // LEVEL 4: The Dawn Temple (v1.2.0) — non-boss gauntlet with a scroll-shrine finale
  // Three sections: ascending spike-pit stairs -> void jump gauntlet -> guarded treasure hall.
  {
    id: 4,
    titleFa: 'معبد سپیده',
    titleEn: 'The Dawn Temple',
    subtitleFa: 'فصل چهارم: طلوع سایه‌ها',
    subtitleEn: 'Act IV: Dawn of Shadows',
    theme: 'dawn',
    worldWidth: 3400,
    worldHeight: 900,
    spawnPoint: { x: 100, y: 650 },
    exitPortal: { x: 3300, y: 640, w: 70, h: 100 },
    platforms: [
      // --- Section A: ascending stairs with spike pits (0-1340) ---
      { x: 0, y: 740, w: 320, h: 160, type: 'solid' }, // ground A
      { x: 440, y: 660, w: 220, h: 160, type: 'solid' }, // step B (pit 320-440)
      { x: 780, y: 580, w: 200, h: 160, type: 'solid' }, // step C (pit 660-780)
      { x: 1100, y: 470, w: 240, h: 180, type: 'solid' }, // terrace D (gap 980-1100 = void)

      // Small ledge above terrace D (scroll vantage)
      { x: 1180, y: 320, w: 130, h: 20, type: 'bamboo' },

      // --- Section B: floating-platform gauntlet over the void (1340-2400) ---
      { x: 1400, y: 470, w: 110, h: 20, type: 'solid' },
      { x: 1660, y: 430, w: 100, h: 20, type: 'solid' },
      { x: 1900, y: 480, w: 100, h: 20, type: 'solid' },
      { x: 2140, y: 400, w: 110, h: 20, type: 'solid' },
      { x: 2290, y: 460, w: 110, h: 20, type: 'solid' },

      // --- Section C: treasure hall (2400-3400) ---
      { x: 2400, y: 740, w: 1000, h: 160, type: 'solid' }, // grand floor
      // Sandstone pillars (wall-jumpable, hide the dart shooter)
      { x: 2560, y: 480, w: 40, h: 260, type: 'solid' },
      { x: 2820, y: 480, w: 40, h: 260, type: 'solid' },
      // Treasure dais under the exit shrine
      { x: 3140, y: 660, w: 180, h: 80, type: 'solid' },
    ],
    traps: [
      // Spike pits inside the stair section
      { id: 'sp4_1', type: 'spikes', x: 320, y: 770, w: 120, h: 40 },
      { id: 'sp4_2', type: 'spikes', x: 660, y: 770, w: 120, h: 40 },
      { id: 'sp4_3', type: 'spikes', x: 2660, y: 770, w: 130, h: 40 }, // hall floor trap between pillars
      { id: 'sp4_4', type: 'spikes', x: 2920, y: 770, w: 100, h: 40 },

      // Pendulum blades sweeping the void gauntlet
      {
        id: 'sw4_1',
        type: 'swinging_blade',
        x: 1780,
        y: 410,
        w: 55,
        h: 55,
        anchorX: 1780,
        anchorY: 240,
        length: 170,
        angle: 0.6,
        speed: 2.6,
      },
      {
        id: 'sw4_2',
        type: 'swinging_blade',
        x: 2190,
        y: 330,
        w: 55,
        h: 55,
        anchorX: 2190,
        anchorY: 170,
        length: 160,
        angle: -0.4,
        speed: 2.9,
      },

      // Dart shooter embedded in the first treasure-hall pillar
      {
        id: 'dt4_1',
        type: 'dart_shooter',
        x: 2570,
        y: 540,
        w: 30,
        h: 30,
        direction: 'right',
        cooldown: 2.2,
        timer: 1.0,
      },
    ],
    enemies: [
      {
        id: 'e4_1',
        type: 'guard',
        x: 820,
        y: 530,
        vx: 0,
        vy: 0,
        w: 36,
        h: 55,
        hp: 30,
        maxHp: 30,
        direction: -1,
        patrolMinX: 790,
        patrolMaxX: 960,
        state: 'patrol',
        attackTimer: 0,
        attackCooldown: 1.3,
        detectionRange: 200,
        isGrounded: true,
      },
      {
        id: 'e4_2',
        type: 'archer',
        x: 1200,
        y: 420,
        vx: 0,
        vy: 0,
        w: 36,
        h: 55,
        hp: 28,
        maxHp: 28,
        direction: 1,
        patrolMinX: 1150,
        patrolMaxX: 1300,
        state: 'patrol',
        attackTimer: 0,
        attackCooldown: 2.0,
        detectionRange: 360,
        isGrounded: true,
      },
      {
        id: 'e4_3',
        type: 'hound',
        x: 2520,
        y: 695,
        vx: 0,
        vy: 0,
        w: 48,
        h: 40,
        hp: 24,
        maxHp: 24,
        direction: 1,
        patrolMinX: 2430,
        patrolMaxX: 2640,
        state: 'patrol',
        attackTimer: 0,
        attackCooldown: 1.0,
        detectionRange: 260,
        isGrounded: true,
      },
      {
        id: 'e4_4',
        type: 'guard',
        x: 2880,
        y: 690,
        vx: 0,
        vy: 0,
        w: 36,
        h: 55,
        hp: 38,
        maxHp: 38,
        direction: -1,
        patrolMinX: 2740,
        patrolMaxX: 2980,
        state: 'patrol',
        attackTimer: 0,
        attackCooldown: 1.2,
        detectionRange: 210,
        isGrounded: true,
      },
      {
        id: 'e4_5',
        type: 'spearman',
        x: 3180,
        y: 690,
        vx: 0,
        vy: 0,
        w: 36,
        h: 55,
        hp: 45,
        maxHp: 45,
        direction: -1,
        patrolMinX: 3050,
        patrolMaxX: 3300,
        state: 'patrol',
        attackTimer: 0,
        attackCooldown: 1.5,
        detectionRange: 230,
        isGrounded: true,
      },
    ],
    collectibles: [
      // Coins along the climb
      { id: 'c4_1', type: 'coin', x: 180, y: 700, collected: false },
      { id: 'c4_2', type: 'coin', x: 520, y: 620, collected: false },
      { id: 'c4_3', type: 'coin', x: 860, y: 540, collected: false },
      { id: 'c4_4', type: 'coin', x: 1180, y: 430, collected: false },
      { id: 'c4_5', type: 'coin', x: 1450, y: 430, collected: false },
      { id: 'c4_6', type: 'coin', x: 1940, y: 440, collected: false },
      { id: 'c4_7', type: 'coin', x: 2480, y: 700, collected: false },
      { id: 'c4_8', type: 'coin', x: 2760, y: 700, collected: false },
      { id: 'c4_9', type: 'coin', x: 3180, y: 620, collected: false },

      // 3 Ancient Scrolls (stairs vantage / void gauntlet / secret shrine)
      { id: 'sc4_1', type: 'scroll', x: 1240, y: 280, collected: false },
      { id: 'sc4_2', type: 'scroll', x: 2185, y: 350, collected: false },
      { id: 'sc4_3', type: 'scroll', x: 3090, y: 690, collected: false }, // behind the secret wall

      // Diamond + health
      { id: 'd4_1', type: 'diamond', x: 2225, y: 340, collected: false },
      { id: 'hp4_1', type: 'health_potion', x: 2450, y: 700, collected: false },
    ],
    checkpoints: [
      { id: 'chk4_1', x: 1220, y: 420, activated: false }, // top of the stairs
      { id: 'chk4_2', x: 2440, y: 690, activated: false }, // treasure hall entrance
    ],
    secretWalls: [
      // Sandstone slab hiding the final scroll shrine
      { id: 'swall4_1', x: 3000, y: 590, w: 30, h: 150, hp: 25, broken: false },
    ],
  },

  // LEVEL 5: The Ashen Caldera (volcano) — introduces moving platforms:
  // a horizontal ferry over a lava-spike chasm, then a vertical lift.
  {
    id: 5,
    titleFa: 'دهانهٔ خاکسترین',
    titleEn: 'The Ashen Caldera',
    subtitleFa: 'فصل پنجم: راه گدازه',
    subtitleEn: 'Act V: Path of Embers',
    theme: 'volcano',
    worldWidth: 3800,
    worldHeight: 900,
    spawnPoint: { x: 100, y: 650 },
    exitPortal: { x: 3680, y: 640, w: 70, h: 100 },
    platforms: [
      { x: 0, y: 740, w: 560, h: 160, type: 'solid' },
      { x: 300, y: 600, w: 140, h: 22, type: 'bamboo' },
      // spike gap 560-720
      { x: 720, y: 740, w: 760, h: 160, type: 'solid' },
      { x: 840, y: 590, w: 160, h: 22, type: 'bamboo' },
      { x: 1060, y: 470, w: 160, h: 22, type: 'bamboo' }, // archer perch + scroll 1
      // Ferry over the chasm 1480-1900 (travels x 1410 <-> 1710)
      { x: 1560, y: 640, w: 130, h: 22, type: 'solid', move: { axis: 'x', range: 150, speed: 0.9, phase: -1 } },
      { x: 1900, y: 740, w: 700, h: 160, type: 'solid' },
      { x: 2540, y: 640, w: 40, h: 100, type: 'solid' }, // dart pillar
      // Lift over the pit 2600-3060 (travels y 460 <-> 740), ledge at the top
      { x: 2680, y: 600, w: 120, h: 22, type: 'solid', move: { axis: 'y', range: 140, speed: 1.0, phase: 1 } },
      { x: 2860, y: 470, w: 200, h: 22, type: 'bamboo' }, // scroll 2
      { x: 3060, y: 740, w: 740, h: 160, type: 'solid' },
      // Secret alcove: break the wall or double-jump over the slab
      { x: 3250, y: 560, w: 260, h: 25, type: 'solid' },
      { x: 3350, y: 430, w: 160, h: 22, type: 'bamboo' }, // archer perch + diamond
    ],
    traps: [
      { id: 'sp5_1', type: 'spikes', x: 560, y: 770, w: 160, h: 40 },
      { id: 'sp5_2', type: 'spikes', x: 1480, y: 770, w: 420, h: 40 },
      { id: 'sp5_3', type: 'spikes', x: 2600, y: 770, w: 460, h: 40 },
      { id: 'sw5_1', type: 'swinging_blade', x: 1150, y: 475, w: 55, h: 55, anchorX: 1150, anchorY: 475, length: 200, angle: 0, speed: 2.6 },
      { id: 'sw5_2', type: 'swinging_blade', x: 3580, y: 475, w: 55, h: 55, anchorX: 3580, anchorY: 475, length: 200, angle: 0.5, speed: 2.9 },
      { id: 'dt5_1', type: 'dart_shooter', x: 2508, y: 665, w: 30, h: 30, direction: 'left', cooldown: 2.2, timer: 1.0 },
    ],
    enemies: [
      foe('e5_1', 'guard', 420, 740, 180, 520, 35),
      foe('e5_2', 'hound', 980, 740, 760, 1400, 24, 1),
      foe('e5_3', 'archer', 1130, 470, 1070, 1200, 28),
      foe('e5_4', 'spearman', 2250, 740, 1980, 2480, 42),
      foe('e5_5', 'archer', 3420, 430, 3360, 3490, 30),
      foe('e5_6', 'guard', 3560, 740, 3480, 3640, 40),
    ],
    collectibles: [
      loot('c5_1', 'coin', 200, 700),
      loot('c5_2', 'coin', 370, 555),
      loot('c5_3', 'coin', 920, 545),
      loot('c5_4', 'coin', 1700, 585), // over the ferry path
      loot('c5_5', 'coin', 2150, 700),
      loot('c5_6', 'coin', 2740, 400), // top of the lift ride
      loot('c5_7', 'coin', 2900, 425),
      loot('c5_8', 'coin', 3400, 385),
      loot('c5_9', 'coin', 3600, 700),
      loot('sc5_1', 'scroll', 1140, 425),
      loot('sc5_2', 'scroll', 2960, 420),
      loot('sc5_3', 'scroll', 3400, 690), // secret alcove
      loot('d5_1', 'diamond', 3470, 385),
      loot('hp5_1', 'health_potion', 2050, 700),
      loot('hp5_2', 'health_potion', 3180, 700),
    ],
    checkpoints: [
      { id: 'chk5_1', x: 1960, y: 690, activated: false },
      { id: 'chk5_2', x: 3120, y: 690, activated: false },
    ],
    secretWalls: [{ id: 'swall5_1', x: 3250, y: 585, w: 30, h: 155, hp: 30, broken: false }],
  },

  // LEVEL 6: The Moonlit Frost Pass (frost) — wall-jump shaft to an ice
  // bridge, ferry chasm, secret shrine under a snow slab.
  {
    id: 6,
    titleFa: 'گذرگاه برف مهتاب',
    titleEn: 'The Moonlit Frost Pass',
    subtitleFa: 'فصل ششم: زمستان خاموش',
    subtitleEn: 'Act VI: The Silent Winter',
    theme: 'frost',
    worldWidth: 4000,
    worldHeight: 900,
    spawnPoint: { x: 100, y: 650 },
    exitPortal: { x: 3880, y: 640, w: 70, h: 100 },
    platforms: [
      { x: 0, y: 740, w: 620, h: 160, type: 'solid' },
      { x: 260, y: 600, w: 140, h: 22, type: 'bamboo' },
      { x: 460, y: 480, w: 140, h: 22, type: 'bamboo' }, // scroll 1
      // spike gap 620-780
      { x: 780, y: 740, w: 520, h: 160, type: 'solid' },
      { x: 900, y: 600, w: 150, h: 22, type: 'bamboo' },
      // Wall-jump shaft: slip under the left wall (bottom 640), climb between
      // the walls, exit over the right wall onto the ice bridge.
      { x: 1180, y: 420, w: 40, h: 220, type: 'solid' },
      { x: 1310, y: 420, w: 40, h: 320, type: 'solid' },
      { x: 1350, y: 420, w: 300, h: 22, type: 'bamboo' }, // ice bridge, archer + scroll 2
      { x: 1750, y: 740, w: 650, h: 160, type: 'solid' },
      { x: 1900, y: 590, w: 150, h: 22, type: 'bamboo' },
      // Ferry over the chasm 2400-2900 (travels x 2350 <-> 2690)
      { x: 2520, y: 620, w: 130, h: 22, type: 'solid', move: { axis: 'x', range: 170, speed: 1.05, phase: -1 } },
      { x: 2900, y: 740, w: 1100, h: 160, type: 'solid' },
      // Secret shrine under the snow slab
      { x: 3200, y: 560, w: 280, h: 25, type: 'solid' },
      { x: 3550, y: 520, w: 160, h: 22, type: 'bamboo' }, // archer perch
      { x: 3740, y: 400, w: 140, h: 22, type: 'bamboo' }, // diamond
    ],
    traps: [
      { id: 'sp6_1', type: 'spikes', x: 620, y: 770, w: 160, h: 40 },
      { id: 'sp6_2', type: 'spikes', x: 1350, y: 770, w: 400, h: 40 }, // under the ice bridge
      { id: 'sp6_3', type: 'spikes', x: 2400, y: 770, w: 500, h: 40 },
      { id: 'sw6_1', type: 'swinging_blade', x: 1980, y: 475, w: 55, h: 55, anchorX: 1980, anchorY: 475, length: 190, angle: 0.4, speed: 2.8 },
      { id: 'sw6_2', type: 'swinging_blade', x: 3680, y: 475, w: 55, h: 55, anchorX: 3680, anchorY: 475, length: 190, angle: -0.3, speed: 2.9 },
      // Dart shooter set into the shaft's right wall, firing across the climb
      { id: 'dt6_1', type: 'dart_shooter', x: 1278, y: 520, w: 30, h: 30, direction: 'left', cooldown: 2.4, timer: 0.8 },
    ],
    enemies: [
      foe('e6_1', 'guard', 430, 740, 200, 580, 38),
      foe('e6_2', 'hound', 1000, 740, 820, 1150, 26, 1),
      foe('e6_3', 'archer', 1500, 420, 1380, 1610, 32),
      foe('e6_4', 'spearman', 2050, 740, 1850, 2250, 45),
      foe('e6_5', 'guard', 2300, 740, 2150, 2370, 40),
      foe('e6_6', 'hound', 3120, 740, 2950, 3180, 28, 1),
      foe('e6_7', 'archer', 3620, 520, 3560, 3690, 32),
      foe('e6_8', 'guard', 3780, 740, 3720, 3840, 44),
    ],
    collectibles: [
      loot('c6_1', 'coin', 180, 700),
      loot('c6_2', 'coin', 330, 555),
      loot('c6_3', 'coin', 975, 555),
      loot('c6_4', 'coin', 1450, 375),
      loot('c6_5', 'coin', 1975, 545),
      loot('c6_6', 'coin', 2200, 700),
      loot('c6_7', 'coin', 2650, 565), // over the ferry path
      loot('c6_8', 'coin', 3050, 700),
      loot('c6_9', 'coin', 3440, 700), // secret shrine
      loot('c6_10', 'coin', 3630, 475),
      loot('sc6_1', 'scroll', 530, 435),
      loot('sc6_2', 'scroll', 1600, 375),
      loot('sc6_3', 'scroll', 3360, 690), // secret shrine
      loot('d6_1', 'diamond', 3810, 355),
      loot('hp6_1', 'health_potion', 1880, 700),
      loot('hp6_2', 'health_potion', 3520, 700),
    ],
    checkpoints: [
      { id: 'chk6_1', x: 1820, y: 690, activated: false },
      { id: 'chk6_2', x: 2980, y: 690, activated: false },
    ],
    secretWalls: [{ id: 'swall6_1', x: 3200, y: 585, w: 30, h: 155, hp: 30, broken: false }],
  },

  // LEVEL 7: Heart of the Ember Deep (volcano) — twin ferries with a mid
  // island, faster traps, lift to an archer ledge.
  {
    id: 7,
    titleFa: 'قلب ژرفای گدازه',
    titleEn: 'Heart of the Ember Deep',
    subtitleFa: 'فصل هفتم: آتش زیر خاکستر',
    subtitleEn: 'Act VII: Fire Beneath Ash',
    theme: 'volcano',
    worldWidth: 4200,
    worldHeight: 900,
    spawnPoint: { x: 100, y: 650 },
    exitPortal: { x: 4080, y: 640, w: 70, h: 100 },
    platforms: [
      { x: 0, y: 740, w: 540, h: 160, type: 'solid' },
      { x: 280, y: 600, w: 140, h: 22, type: 'bamboo' },
      // spike gap 540-720
      { x: 720, y: 740, w: 780, h: 160, type: 'solid' },
      { x: 860, y: 590, w: 150, h: 22, type: 'bamboo' },
      { x: 1080, y: 470, w: 160, h: 22, type: 'bamboo' }, // archer perch + scroll 1
      { x: 1420, y: 640, w: 40, h: 100, type: 'solid' }, // dart pillar
      // Twin ferries over the chasm 1500-2380 with a mid island (scroll 2)
      { x: 1580, y: 640, w: 120, h: 22, type: 'solid', move: { axis: 'x', range: 140, speed: 1.2, phase: -1 } },
      { x: 1880, y: 560, w: 110, h: 22, type: 'solid' },
      { x: 2050, y: 640, w: 120, h: 22, type: 'solid', move: { axis: 'x', range: 140, speed: 1.3, phase: 2 } },
      { x: 2380, y: 740, w: 720, h: 160, type: 'solid' },
      { x: 2580, y: 580, w: 150, h: 22, type: 'bamboo' },
      { x: 2820, y: 460, w: 160, h: 22, type: 'bamboo' }, // diamond
      { x: 3030, y: 640, w: 40, h: 100, type: 'solid' }, // dart pillar
      // Lift over the pit 3100-3600 (travels y 460 <-> 760) to the archer ledge
      { x: 3180, y: 610, w: 120, h: 22, type: 'solid', move: { axis: 'y', range: 150, speed: 1.15, phase: 1 } },
      { x: 3380, y: 470, w: 220, h: 22, type: 'bamboo' },
      { x: 3600, y: 740, w: 600, h: 160, type: 'solid' },
      // Secret alcove before the portal guard
      { x: 3780, y: 560, w: 240, h: 25, type: 'solid' },
    ],
    traps: [
      { id: 'sp7_1', type: 'spikes', x: 540, y: 770, w: 180, h: 40 },
      { id: 'sp7_2', type: 'spikes', x: 1500, y: 770, w: 880, h: 40 },
      { id: 'sp7_3', type: 'spikes', x: 3100, y: 770, w: 500, h: 40 },
      { id: 'sw7_1', type: 'swinging_blade', x: 1280, y: 475, w: 55, h: 55, anchorX: 1280, anchorY: 475, length: 190, angle: 0.2, speed: 3.0 },
      { id: 'sw7_2', type: 'swinging_blade', x: 2750, y: 475, w: 55, h: 55, anchorX: 2750, anchorY: 475, length: 200, angle: -0.5, speed: 3.2 },
      { id: 'dt7_1', type: 'dart_shooter', x: 1388, y: 665, w: 30, h: 30, direction: 'left', cooldown: 2.0, timer: 0.6 },
      { id: 'dt7_2', type: 'dart_shooter', x: 2998, y: 665, w: 30, h: 30, direction: 'left', cooldown: 1.9, timer: 1.1 },
    ],
    enemies: [
      foe('e7_1', 'guard', 400, 740, 180, 500, 42),
      foe('e7_2', 'hound', 950, 740, 760, 1150, 28, 1),
      foe('e7_3', 'archer', 1130, 470, 1090, 1210, 34),
      foe('e7_4', 'spearman', 1300, 740, 1180, 1400, 48),
      foe('e7_5', 'guard', 2650, 740, 2500, 2850, 46),
      foe('e7_6', 'hound', 2920, 740, 2820, 3000, 30, 1),
      foe('e7_7', 'archer', 3480, 470, 3400, 3570, 36),
      foe('e7_8', 'spearman', 4020, 740, 3980, 4060, 52),
    ],
    collectibles: [
      loot('c7_1', 'coin', 200, 700),
      loot('c7_2', 'coin', 350, 555),
      loot('c7_3', 'coin', 935, 545),
      loot('c7_4', 'coin', 1650, 585), // ferry A path
      loot('c7_5', 'coin', 1900, 515), // mid island
      loot('c7_6', 'coin', 2120, 585), // ferry B path
      loot('c7_7', 'coin', 2655, 535),
      loot('c7_8', 'coin', 2860, 415),
      loot('c7_9', 'coin', 3490, 425),
      loot('c7_10', 'coin', 3980, 700), // secret alcove
      loot('sc7_1', 'scroll', 1160, 425),
      loot('sc7_2', 'scroll', 1960, 515), // mid island
      loot('sc7_3', 'scroll', 3920, 690), // secret alcove
      loot('d7_1', 'diamond', 2920, 415),
      loot('hp7_1', 'health_potion', 2520, 700),
      loot('hp7_2', 'health_potion', 3720, 700),
    ],
    checkpoints: [
      { id: 'chk7_1', x: 2450, y: 690, activated: false },
      { id: 'chk7_2', x: 3660, y: 690, activated: false },
    ],
    secretWalls: [{ id: 'swall7_1', x: 3780, y: 585, w: 30, h: 155, hp: 35, broken: false }],
  },

  // LEVEL 8: Throne of the Frozen Moon (frost) — gauntlet into the boss
  // arena; Akumu returns with 340 HP. Engine boss logic is level-agnostic.
  {
    id: 8,
    titleFa: 'تخت ماه یخ‌زده',
    titleEn: 'Throne of the Frozen Moon',
    subtitleFa: 'فصل هشتم: نبرد پایانی',
    subtitleEn: 'Act VIII: The Final Battle',
    theme: 'frost',
    worldWidth: 4400,
    worldHeight: 900,
    spawnPoint: { x: 100, y: 650 },
    exitPortal: { x: 4250, y: 640, w: 70, h: 100 },
    platforms: [
      { x: 0, y: 740, w: 600, h: 160, type: 'solid' },
      { x: 300, y: 600, w: 140, h: 22, type: 'bamboo' },
      // spike gap 600-780
      { x: 780, y: 740, w: 820, h: 160, type: 'solid' },
      { x: 900, y: 590, w: 150, h: 22, type: 'bamboo' },
      { x: 1120, y: 470, w: 160, h: 22, type: 'bamboo' }, // archer perch + scroll 1
      // Ferry over the chasm 1600-2050 (travels x 1530 <-> 1830)
      { x: 1680, y: 630, w: 130, h: 22, type: 'solid', move: { axis: 'x', range: 150, speed: 1.25, phase: -1 } },
      { x: 2050, y: 740, w: 700, h: 160, type: 'solid' },
      // Secret shrine (scroll 2)
      { x: 2350, y: 560, w: 260, h: 25, type: 'solid' },
      { x: 2520, y: 430, w: 160, h: 22, type: 'bamboo' }, // diamond
      { x: 2700, y: 640, w: 40, h: 100, type: 'solid' }, // dart pillar
      // spike gap 2750-2950, then the boss arena
      { x: 2950, y: 740, w: 1450, h: 160, type: 'solid' },
      // Arena gate wall — bottom at 560 leaves a walk-in passage (as level 3)
      { x: 2940, y: 300, w: 30, h: 260, type: 'solid' },
      // Arena combat ledges
      { x: 3200, y: 580, w: 180, h: 22, type: 'bamboo' },
      { x: 3520, y: 460, w: 240, h: 24, type: 'solid' }, // scroll 3 over the arena
      { x: 3880, y: 580, w: 180, h: 22, type: 'bamboo' }, // health ledge
    ],
    traps: [
      { id: 'sp8_1', type: 'spikes', x: 600, y: 770, w: 180, h: 40 },
      { id: 'sp8_2', type: 'spikes', x: 1600, y: 770, w: 450, h: 40 },
      { id: 'sp8_3', type: 'spikes', x: 2750, y: 770, w: 200, h: 40 },
      { id: 'sw8_1', type: 'swinging_blade', x: 1350, y: 475, w: 55, h: 55, anchorX: 1350, anchorY: 475, length: 200, angle: 0.3, speed: 3.1 },
      // Arena pendulum sweeping the ledge route
      { id: 'sw8_2', type: 'swinging_blade', x: 3400, y: 300, w: 55, h: 55, anchorX: 3400, anchorY: 300, length: 180, angle: -0.4, speed: 2.8 },
      { id: 'dt8_1', type: 'dart_shooter', x: 2668, y: 665, w: 30, h: 30, direction: 'left', cooldown: 1.9, timer: 0.9 },
    ],
    enemies: [
      foe('e8_1', 'spearman', 420, 740, 220, 560, 50),
      foe('e8_2', 'guard', 1000, 740, 820, 1180, 46),
      foe('e8_3', 'hound', 1380, 740, 1220, 1550, 32, 1),
      foe('e8_4', 'archer', 1170, 470, 1130, 1250, 36),
      foe('e8_5', 'spearman', 2250, 740, 2140, 2320, 54),
      foe('e8_6', 'hound', 2650, 740, 2620, 2680, 34, 1),
      // AKUMU RETURNS — arena bounds double as the teleport clamp
      foe('boss_akumu_final', 'boss_akumu', 3650, 740, 3100, 4150, 340),
    ],
    collectibles: [
      loot('c8_1', 'coin', 180, 700),
      loot('c8_2', 'coin', 370, 555),
      loot('c8_3', 'coin', 975, 545),
      loot('c8_4', 'coin', 1500, 700),
      loot('c8_5', 'coin', 1750, 575), // ferry path
      loot('c8_6', 'coin', 2430, 700), // secret shrine
      loot('c8_7', 'coin', 2560, 385),
      loot('c8_8', 'coin', 3150, 700),
      loot('c8_9', 'coin', 3290, 535),
      loot('c8_10', 'coin', 3580, 415),
      loot('c8_11', 'coin', 3920, 535),
      loot('c8_12', 'coin', 4100, 700),
      loot('sc8_1', 'scroll', 1200, 425),
      loot('sc8_2', 'scroll', 2500, 690), // secret shrine
      loot('sc8_3', 'scroll', 3640, 415), // over the boss arena
      loot('d8_1', 'diamond', 2620, 385),
      loot('hp8_1', 'health_potion', 2180, 700),
      loot('hp8_2', 'health_potion', 3970, 535), // arena health ledge
    ],
    checkpoints: [
      { id: 'chk8_1', x: 2120, y: 690, activated: false },
      { id: 'chk8_2', x: 3020, y: 690, activated: false }, // arena entrance
    ],
    secretWalls: [{ id: 'swall8_1', x: 2350, y: 585, w: 30, h: 155, hp: 35, broken: false }],
  },
];
