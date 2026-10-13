export type TetrominoType = 'I' | 'O' | 'T' | 'L' | 'J' | 'S' | 'Z';

export interface Point {
  x: number;
  y: number;
}

export interface TetrominoDef {
  type: TetrominoType;
  name: string;
  color: string;
  glowColor: string;
  darkColor: string;
  rotations: [Point[], Point[], Point[], Point[]];
}

export const CELL_SIZE = 18; // Sleeker zoom-out (18px) for wider reaction view and better mobile screen clearance

export const TETROMINOES: Record<TetrominoType, TetrominoDef> = {
  I: {
    type: 'I',
    name: 'I-Block',
    color: '#00f0ff',
    glowColor: 'rgba(0, 240, 255, 0.8)',
    darkColor: '#006d75',
    rotations: [
      // 0: Horizontal
      [{ x: -1.5, y: 0 }, { x: -0.5, y: 0 }, { x: 0.5, y: 0 }, { x: 1.5, y: 0 }],
      // 1: Vertical
      [{ x: 0, y: -1.5 }, { x: 0, y: -0.5 }, { x: 0, y: 0.5 }, { x: 0, y: 1.5 }],
      // 2: Horizontal
      [{ x: -1.5, y: 0 }, { x: -0.5, y: 0 }, { x: 0.5, y: 0 }, { x: 1.5, y: 0 }],
      // 3: Vertical
      [{ x: 0, y: -1.5 }, { x: 0, y: -0.5 }, { x: 0, y: 0.5 }, { x: 0, y: 1.5 }],
    ],
  },
  O: {
    type: 'O',
    name: 'Square',
    color: '#ffd700',
    glowColor: 'rgba(255, 215, 0, 0.8)',
    darkColor: '#8c7500',
    rotations: [
      [{ x: -0.5, y: -0.5 }, { x: 0.5, y: -0.5 }, { x: -0.5, y: 0.5 }, { x: 0.5, y: 0.5 }],
      [{ x: -0.5, y: -0.5 }, { x: 0.5, y: -0.5 }, { x: -0.5, y: 0.5 }, { x: 0.5, y: 0.5 }],
      [{ x: -0.5, y: -0.5 }, { x: 0.5, y: -0.5 }, { x: -0.5, y: 0.5 }, { x: 0.5, y: 0.5 }],
      [{ x: -0.5, y: -0.5 }, { x: 0.5, y: -0.5 }, { x: -0.5, y: 0.5 }, { x: 0.5, y: 0.5 }],
    ],
  },
  T: {
    type: 'T',
    name: 'T-Block',
    color: '#c026d3',
    glowColor: 'rgba(192, 38, 211, 0.8)',
    darkColor: '#581c87',
    rotations: [
      // 0: pointing UP
      [{ x: 0, y: -1 }, { x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }],
      // 1: pointing RIGHT
      [{ x: 1, y: 0 }, { x: 0, y: -1 }, { x: 0, y: 0 }, { x: 0, y: 1 }],
      // 2: pointing DOWN
      [{ x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }],
      // 3: pointing LEFT
      [{ x: -1, y: 0 }, { x: 0, y: -1 }, { x: 0, y: 0 }, { x: 0, y: 1 }],
    ],
  },
  L: {
    type: 'L',
    name: 'L-Block',
    color: '#ff8800',
    glowColor: 'rgba(255, 136, 0, 0.8)',
    darkColor: '#7c3300',
    rotations: [
      [{ x: 1, y: -1 }, { x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }],
      [{ x: 1, y: 1 }, { x: 0, y: -1 }, { x: 0, y: 0 }, { x: 0, y: 1 }],
      [{ x: -1, y: 1 }, { x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }],
      [{ x: -1, y: -1 }, { x: 0, y: -1 }, { x: 0, y: 0 }, { x: 0, y: 1 }],
    ],
  },
  J: {
    type: 'J',
    name: 'J-Block',
    color: '#3b82f6',
    glowColor: 'rgba(59, 130, 246, 0.8)',
    darkColor: '#1e3a8a',
    rotations: [
      [{ x: -1, y: -1 }, { x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }],
      [{ x: 1, y: -1 }, { x: 0, y: -1 }, { x: 0, y: 0 }, { x: 0, y: 1 }],
      [{ x: 1, y: 1 }, { x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }],
      [{ x: -1, y: 1 }, { x: 0, y: -1 }, { x: 0, y: 0 }, { x: 0, y: 1 }],
    ],
  },
  S: {
    type: 'S',
    name: 'S-Block',
    color: '#10b981',
    glowColor: 'rgba(16, 185, 129, 0.8)',
    darkColor: '#064e3b',
    rotations: [
      [{ x: 0, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 0 }, { x: 0, y: 0 }],
      [{ x: 0, y: -1 }, { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }],
      [{ x: 0, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 0 }, { x: 0, y: 0 }],
      [{ x: 0, y: -1 }, { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }],
    ],
  },
  Z: {
    type: 'Z',
    name: 'Z-Block',
    color: '#f43f5e',
    glowColor: 'rgba(244, 63, 94, 0.8)',
    darkColor: '#881337',
    rotations: [
      [{ x: -1, y: -1 }, { x: 0, y: -1 }, { x: 0, y: 0 }, { x: 1, y: 0 }],
      [{ x: 1, y: -1 }, { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
      [{ x: -1, y: -1 }, { x: 0, y: -1 }, { x: 0, y: 0 }, { x: 1, y: 0 }],
      [{ x: 1, y: -1 }, { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
    ],
  },
};

export const SHAPE_KEYS: TetrominoType[] = ['I', 'O', 'T', 'L', 'J', 'S', 'Z'];

/**
 * Checks if the player's rotation matches the obstacle cutout rotation
 */
export function isRotationMatching(shape: TetrominoType, playerRot: number, targetRot: number): boolean {
  if (shape === 'O') return true; // Square is always symmetric
  if (shape === 'I' || shape === 'S' || shape === 'Z') {
    return (playerRot % 2) === (targetRot % 2);
  }
  return (playerRot % 4) === (targetRot % 4);
}

/**
 * Helper to pick next random shape that is different from current
 */
export function getNextShape(current: TetrominoType): TetrominoType {
  const choices = SHAPE_KEYS.filter((k) => k !== current);
  return choices[Math.floor(Math.random() * choices.length)];
}

export function getRandomRotation(shape: TetrominoType): number {
  if (shape === 'O') return 0;
  if (shape === 'I' || shape === 'S' || shape === 'Z') {
    return Math.random() < 0.5 ? 0 : 1;
  }
  return Math.floor(Math.random() * 4);
}
