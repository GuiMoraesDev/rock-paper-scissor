export type SoundNote = [
  wave: OscillatorType | "noise",
  startPitch: number,
  endPitch: number,
  delay: number,
  length: number,
  volume: number,
];

export const SOUND_EFFECTS = {
  tap: [["square", 520, 700, 0, 0.05, 0.3]],
  back: [["square", 520, 340, 0, 0.06, 0.3]],
  type: [["square", 880, 880, 0, 0.025, 0.2]],
  error: [
    ["square", 190, 150, 0, 0.1, 0.4],
    ["square", 150, 110, 0.11, 0.16, 0.4],
  ],
  deal: [
    ["noise", 2600, 900, 0, 0.07, 0.5],
    ["noise", 2800, 900, 0.09, 0.07, 0.5],
    ["noise", 3000, 900, 0.18, 0.07, 0.5],
  ],
  flip: [
    ["noise", 1200, 4200, 0, 0.09, 0.6],
    ["square", 330, 660, 0.02, 0.06, 0.2],
  ],
  pick: [
    ["noise", 900, 3400, 0, 0.14, 0.4],
    ["square", 392, 392, 0, 0.07, 0.3],
    ["square", 587, 587, 0.07, 0.12, 0.3],
  ],
  join: [
    ["square", 523, 523, 0, 0.08, 0.35],
    ["square", 659, 659, 0.08, 0.08, 0.35],
    ["square", 784, 784, 0.16, 0.2, 0.35],
    ["triangle", 262, 262, 0, 0.3, 0.5],
  ],
  tick: [["square", 1500, 1200, 0, 0.025, 0.3]],
  hurry: [
    ["square", 2000, 1500, 0, 0.03, 0.45],
    ["square", 1000, 900, 0.04, 0.03, 0.3],
  ],
  ring: [0, 0.06, 0.12, 0.18, 0.24, 0.3].map<SoundNote>((at, index) => [
    "square",
    index % 2 ? 1760 : 2093,
    index % 2 ? 1760 : 2093,
    at,
    0.055,
    0.35,
  ]),
  poke: [
    ["triangle", 300, 760, 0, 0.09, 0.7],
    ["triangle", 760, 420, 0.09, 0.08, 0.6],
  ],
  stomp: [
    ["triangle", 190, 45, 0, 0.26, 1],
    ["noise", 700, 120, 0, 0.2, 0.9],
  ],
  jump: [["square", 240, 900, 0, 0.24, 0.3]],
  land: [
    ["triangle", 170, 60, 0, 0.13, 0.9],
    ["noise", 500, 160, 0, 0.1, 0.5],
  ],
  dash: [["noise", 600, 5200, 0, 0.2, 0.7]],
  bonk: [
    ["triangle", 420, 110, 0, 0.13, 1],
    ["noise", 1600, 400, 0, 0.06, 0.8],
  ],
  slap: [
    ["noise", 3200, 1300, 0, 0.07, 1],
    ["triangle", 520, 260, 0, 0.05, 0.5],
  ],
  clink: [
    ["square", 2637, 2637, 0, 0.12, 0.25],
    ["square", 3520, 3480, 0.02, 0.2, 0.2],
  ],
  splat: [
    ["noise", 900, 110, 0, 0.3, 1],
    ["triangle", 260, 40, 0, 0.28, 1],
  ],
  clonk: [
    ["square", 230, 190, 0, 0.12, 0.4],
    ["triangle", 460, 90, 0, 0.22, 1],
    ["noise", 1100, 200, 0, 0.12, 0.8],
  ],
  roast: [
    ["noise", 300, 1500, 0, 0.2, 0.8],
    ["noise", 1500, 180, 0.2, 0.4, 0.9],
    ["triangle", 110, 45, 0, 0.4, 0.8],
  ],
  clang: [
    ["square", 311, 305, 0, 0.34, 0.25],
    ["square", 466, 455, 0, 0.3, 0.2],
    ["square", 1245, 1230, 0, 0.16, 0.18],
    ["noise", 2600, 700, 0, 0.08, 0.8],
  ],
  snip: [
    ["noise", 3000, 6000, 0, 0.06, 0.8],
    ["square", 1800, 2600, 0.03, 0.05, 0.25],
    ["noise", 5200, 2400, 0.1, 0.08, 0.9],
  ],
  slash: [
    ["noise", 1200, 6500, 0, 0.13, 1],
    ["square", 2400, 900, 0.05, 0.14, 0.18],
  ],
  zap: [0, 0.05, 0.1, 0.15, 0.2].map<SoundNote>((at, index) => [
    "sawtooth",
    index % 2 ? 260 : 1500,
    index % 2 ? 1300 : 180,
    at,
    0.05,
    0.35,
  ]),
  slice: [
    ["noise", 2000, 7000, 0, 0.1, 0.9],
    ["square", 1568, 2093, 0.06, 0.16, 0.22],
  ],
  wrap: [
    ["noise", 700, 2600, 0, 0.16, 0.6],
    ["triangle", 260, 620, 0.02, 0.12, 0.7],
    ["triangle", 620, 330, 0.15, 0.16, 0.7],
  ],
  ribbit: [
    ["sawtooth", 130, 230, 0, 0.09, 0.5],
    ["sawtooth", 160, 330, 0.13, 0.16, 0.5],
  ],
  splosh: [
    ["noise", 1800, 260, 0, 0.34, 0.9],
    ["triangle", 220, 700, 0.08, 0.09, 0.6],
    ["triangle", 260, 880, 0.2, 0.09, 0.5],
  ],
  folded: [
    ["noise", 3600, 1800, 0, 0.06, 0.8],
    ["noise", 3000, 1500, 0.1, 0.06, 0.8],
    ["square", 880, 1175, 0.19, 0.12, 0.28],
  ],
  pew: [
    ["square", 1700, 220, 0, 0.13, 0.32],
    ["square", 1500, 200, 0.15, 0.13, 0.32],
  ],
  win: [
    ...[
      [523, 0],
      [659, 0.09],
      [784, 0.18],
      [1047, 0.27],
    ].map<SoundNote>(([pitch, at]) => [
      "square",
      pitch,
      pitch,
      at,
      at > 0.2 ? 0.28 : 0.09,
      0.34,
    ]),
    ["triangle", 262, 262, 0, 0.26, 0.6],
    ["triangle", 392, 392, 0.27, 0.28, 0.6],
  ],
  lose: [
    [392, 0],
    [370, 0.14],
    [349, 0.28],
    [262, 0.42],
  ].map<SoundNote>(([pitch, at]) => [
    "square",
    pitch,
    pitch * (at > 0.4 ? 0.85 : 1),
    at,
    at > 0.4 ? 0.36 : 0.13,
    0.3,
  ]),
  draw: [
    ["square", 440, 440, 0, 0.1, 0.3],
    ["square", 440, 440, 0.14, 0.1, 0.3],
    ["square", 415, 415, 0.28, 0.2, 0.3],
  ],
  victory: [
    ...[
      [523, 0],
      [523, 0.1],
      [523, 0.2],
      [698, 0.3],
      [880, 0.46],
      [784, 0.62],
      [1047, 0.74],
    ].map<SoundNote>(([pitch, at]) => [
      "square",
      pitch,
      pitch,
      at,
      at > 0.7 ? 0.5 : 0.1,
      0.34,
    ]),
    ["triangle", 175, 175, 0.3, 0.3, 0.7],
    ["triangle", 196, 196, 0.62, 0.12, 0.7],
    ["triangle", 262, 262, 0.74, 0.5, 0.7],
  ],
  pop: [
    ["noise", 500, 5000, 0, 0.06, 1],
    ["triangle", 900, 120, 0, 0.16, 1],
  ],
  secret: [659, 784, 988, 1319, 1568].map<SoundNote>((pitch, index) => [
    "square",
    pitch,
    pitch,
    index * 0.08,
    index === 4 ? 0.4 : 0.08,
    0.28,
  ]),
} satisfies Record<string, SoundNote[]>;

export type SoundName = keyof typeof SOUND_EFFECTS;

export type SoundCue = readonly [at: number, name: SoundName];
