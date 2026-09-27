import { NeonTheme } from './themes';

export interface BackgroundEngineState {
  frames: number;
  speed: number;
  gameState: 'START' | 'PLAYING' | 'PAUSED' | 'GAMEOVER';
  bgScrollNear: number;
  bgScrollFar: number;
  bgScrollDust: number;
  bgScrollSkylineFar?: number;
  bgScrollSkylineMid?: number;
  bgScrollStreak?: number;
  bgCamY?: number;
  bgBirdScrollX?: number;
  wallOffsetY?: number;
  player?: {
    x: number;
    y: number;
    vx?: number;
    vy: number;
    angle: number;
    shape: TetrominoShape;
    rotation: number;
  };
}

// ----------------------------------------------------------------------------
// TETROMINO DEFINITIONS & COLOR SCHEMES
// ----------------------------------------------------------------------------
type TetrominoShape = 'I' | 'O' | 'T' | 'L' | 'J' | 'S' | 'Z';

interface TetrominoMatrix {
  shape: TetrominoShape;
  cells: Array<[number, number]>;
  color: string;
  glowColor: string;
}

const SHAPES: Record<TetrominoShape, { cells: Array<[number, number]>; color: string; glowColor: string }> = {
  I: {
    cells: [[0, 0], [1, 0], [2, 0], [3, 0]],
    color: '#00f0ff', // Cyan
    glowColor: 'rgba(0, 240, 255, 0.4)',
  },
  O: {
    cells: [[0, 0], [1, 0], [0, 1], [1, 1]],
    color: '#facc15', // Yellow
    glowColor: 'rgba(250, 204, 21, 0.4)',
  },
  T: {
    cells: [[1, 0], [0, 1], [1, 1], [2, 1]],
    color: '#c084fc', // Purple
    glowColor: 'rgba(192, 132, 252, 0.4)',
  },
  L: {
    cells: [[0, 0], [0, 1], [0, 2], [1, 2]],
    color: '#fb923c', // Orange
    glowColor: 'rgba(251, 146, 60, 0.4)',
  },
  J: {
    cells: [[1, 0], [1, 1], [1, 2], [0, 2]],
    color: '#38bdf8', // Blue
    glowColor: 'rgba(56, 189, 248, 0.4)',
  },
  S: {
    cells: [[1, 0], [2, 0], [0, 1], [1, 1]],
    color: '#34d399', // Green
    glowColor: 'rgba(52, 211, 153, 0.4)',
  },
  Z: {
    cells: [[0, 0], [1, 0], [1, 1], [2, 1]],
    color: '#f43f5e', // Red / Rose
    glowColor: 'rgba(244, 63, 94, 0.4)',
  },
};

const SHAPE_KEYS: TetrominoShape[] = ['I', 'O', 'T', 'L', 'J', 'S', 'Z'];

// ----------------------------------------------------------------------------
// PRE-COMPUTED FALLING / DRIFTING BACKGROUND TETROMINOES
// Zero GC allocations during 60 FPS animation loop
// ----------------------------------------------------------------------------
interface FloatingTetromino {
  shape: TetrominoShape;
  baseX: number;
  baseY: number;
  blockSize: number;
  fallSpeed: number;
  driftSpeed: number;
  rotationSpeed: number;
  rotation: number;
  alpha: number;
  pulsePhase: number;
  isFarLayer: boolean;
}

// 22 Pre-calculated floating Tetris pieces distributed across depth
const BACKGROUND_PIECES: FloatingTetromino[] = Array.from({ length: 22 }, (_, i) => {
  const shape = SHAPE_KEYS[i % SHAPE_KEYS.length];
  const isFar = i < 12; // 12 distant small pieces, 10 closer medium pieces
  return {
    shape,
    baseX: (i * 97 + 31) % 400,
    baseY: (i * 61 + 17) % 640,
    blockSize: isFar ? 7 : 11,
    fallSpeed: isFar ? 0.35 + (i % 3) * 0.15 : 0.65 + (i % 3) * 0.2,
    driftSpeed: isFar ? 0.08 : 0.16,
    rotationSpeed: ((i % 2 === 0 ? 1 : -1) * (0.005 + (i % 4) * 0.003)),
    rotation: (i * 0.75),
    alpha: isFar ? 0.10 + (i % 3) * 0.03 : 0.16 + (i % 3) * 0.04,
    pulsePhase: i * 0.6,
    isFarLayer: isFar,
  };
});

// Pre-computed digital matrix stream motes (small falling square pixels)
interface MatrixMote {
  x: number;
  y: number;
  speed: number;
  size: number;
  color: string;
  phase: number;
}

const MATRIX_MOTES: MatrixMote[] = Array.from({ length: 28 }, (_, i) => ({
  x: (i * 29 + 13) % 400,
  y: (i * 47 + 7) % 640,
  speed: 0.8 + (i % 4) * 0.4,
  size: (i % 3 === 0) ? 2.5 : 1.8,
  color: i % 3 === 0 ? '#00f0ff' : i % 3 === 1 ? '#facc15' : '#c084fc',
  phase: i * 0.4,
}));

// Pre-computed stacked Tetris bricks at the bottom (floor skyline)
// Simulates an authentic game well at the bottom
interface StackBrick {
  col: number; // 0 to 19 (each col = 20px)
  row: number; // 0 to 3 from bottom
  shape: TetrominoShape;
  alpha: number;
}

const STACK_BRICKS: StackBrick[] = [
  // Row 0 (bottom-most)
  { col: 0, row: 0, shape: 'I', alpha: 0.22 },
  { col: 1, row: 0, shape: 'I', alpha: 0.22 },
  { col: 2, row: 0, shape: 'I', alpha: 0.22 },
  { col: 3, row: 0, shape: 'I', alpha: 0.22 },
  { col: 4, row: 0, shape: 'O', alpha: 0.24 },
  { col: 5, row: 0, shape: 'O', alpha: 0.24 },
  { col: 6, row: 0, shape: 'T', alpha: 0.20 },
  { col: 7, row: 0, shape: 'T', alpha: 0.20 },
  { col: 8, row: 0, shape: 'T', alpha: 0.20 },
  { col: 9, row: 0, shape: 'Z', alpha: 0.18 },
  { col: 10, row: 0, shape: 'Z', alpha: 0.18 },
  { col: 11, row: 0, shape: 'S', alpha: 0.20 },
  { col: 12, row: 0, shape: 'S', alpha: 0.20 },
  { col: 13, row: 0, shape: 'J', alpha: 0.22 },
  { col: 14, row: 0, shape: 'J', alpha: 0.22 },
  { col: 15, row: 0, shape: 'J', alpha: 0.22 },
  { col: 16, row: 0, shape: 'L', alpha: 0.20 },
  { col: 17, row: 0, shape: 'L', alpha: 0.20 },
  { col: 18, row: 0, shape: 'L', alpha: 0.20 },
  { col: 19, row: 0, shape: 'O', alpha: 0.24 },

  // Row 1
  { col: 1, row: 1, shape: 'O', alpha: 0.18 },
  { col: 2, row: 1, shape: 'O', alpha: 0.18 },
  { col: 4, row: 1, shape: 'O', alpha: 0.22 },
  { col: 5, row: 1, shape: 'O', alpha: 0.22 },
  { col: 7, row: 1, shape: 'T', alpha: 0.19 },
  { col: 10, row: 1, shape: 'Z', alpha: 0.16 },
  { col: 11, row: 1, shape: 'S', alpha: 0.18 },
  { col: 13, row: 1, shape: 'J', alpha: 0.19 },
  { col: 14, row: 1, shape: 'J', alpha: 0.19 },
  { col: 18, row: 1, shape: 'L', alpha: 0.18 },
  { col: 19, row: 1, shape: 'O', alpha: 0.20 },

  // Row 2
  { col: 4, row: 2, shape: 'S', alpha: 0.15 },
  { col: 5, row: 2, shape: 'S', alpha: 0.15 },
  { col: 10, row: 2, shape: 'I', alpha: 0.16 },
  { col: 11, row: 2, shape: 'I', alpha: 0.16 },
  { col: 14, row: 2, shape: 'T', alpha: 0.15 },

  // Row 3
  { col: 5, row: 3, shape: 'S', alpha: 0.12 },
  { col: 11, row: 3, shape: 'I', alpha: 0.13 },
];

/**
 * Draws a single subtle translucent Tetris tetromino with authentic arcade block bevels
 */
function drawTetromino(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  shapeKey: TetrominoShape,
  blockSize: number,
  angle: number,
  baseAlpha: number
) {
  const shapeDef = SHAPES[shapeKey];
  const cells = shapeDef.cells;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Center offset based on shape bounding box
  let minCX = 4, maxCX = 0, minCY = 4, maxCY = 0;
  for (const [cx, cy] of cells) {
    if (cx < minCX) minCX = cx;
    if (cx > maxCX) maxCX = cx;
    if (cy < minCY) minCY = cy;
    if (cy > maxCY) maxCY = cy;
  }
  const offsetX = -((minCX + maxCX + 1) * blockSize) / 2;
  const offsetY = -((minCY + maxCY + 1) * blockSize) / 2;

  ctx.globalAlpha = baseAlpha;

  // Draw each block in the tetromino
  for (const [cx, cy] of cells) {
    const bx = offsetX + cx * blockSize;
    const by = offsetY + cy * blockSize;
    const size = blockSize - 1; // 1px separator grid

    // Block base fill
    ctx.fillStyle = shapeDef.color;
    ctx.fillRect(bx, by, size, size);

    // Subtle 3D arcade bevels
    // Top & left highlight
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = baseAlpha * 0.45;
    ctx.fillRect(bx, by, size, 1.2);
    ctx.fillRect(bx, by, 1.2, size);

    // Bottom & right shadow
    ctx.fillStyle = '#000000';
    ctx.globalAlpha = baseAlpha * 0.55;
    ctx.fillRect(bx, by + size - 1.2, size, 1.2);
    ctx.fillRect(bx + size - 1.2, by, 1.2, size);

    // Reset alpha
    ctx.globalAlpha = baseAlpha;
  }

  // Delicate neon outline
  ctx.strokeStyle = shapeDef.color;
  ctx.lineWidth = 1;
  ctx.globalAlpha = baseAlpha * 0.7;
  for (const [cx, cy] of cells) {
    const bx = offsetX + cx * blockSize;
    const by = offsetY + cy * blockSize;
    ctx.strokeRect(bx, by, blockSize - 1, blockSize - 1);
  }

  ctx.restore();
}

/**
 * PURE TETRIS ARCADE BACKGROUND:
 * 
 * - Deep dark arcade cabinet canvas base
 * - Subtle digital Tetris matrix grid lines (columns & rows)
 * - Faint cascading Matrix-like data pixel motes
 * - Floating and gently falling translucent Tetris tetrominoes (I, O, T, L, J, S, Z)
 * - Dual parallax layers (distant slow pieces vs closer medium pieces)
 * - Bottom silhouette of stacked Tetris blocks with authentic ghost grid styling
 * 
 * 100% focused on Tetris identity, cleanly separated from foreground obstacles!
 */
export function drawCyberpunkBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  _activeTheme: NeonTheme
) {
  const frames = eng.frames;
  const isPlaying = eng.gameState === 'PLAYING';

  // Wall movement tracking values ("background na Tetris at sa baba ay sumusunod sa galaw ng pader na Tetris")
  const wallScrollX = eng.bgScrollNear;
  const wallOffsetY = eng.wallOffsetY ?? 0;

  ctx.save();

  // --------------------------------------------------------------------------
  // 1. BASE: DARK ARCADE BACKGROUND WITH DEEP BLUE/VIOLET UNDERTONES
  // --------------------------------------------------------------------------
  const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
  baseGrad.addColorStop(0, '#03050e');      // Dark midnight top
  baseGrad.addColorStop(0.5, '#050917');    // Deep navy-matrix center
  baseGrad.addColorStop(0.85, '#060a1d');   // Subtle purple-blue horizon
  baseGrad.addColorStop(1, '#020309');      // Pitch black arcade bottom
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient radial glow in the center for depth
  const centerGlow = ctx.createRadialGradient(width / 2, height * 0.45, 40, width / 2, height * 0.45, width * 0.75);
  centerGlow.addColorStop(0, 'rgba(0, 240, 255, 0.045)');
  centerGlow.addColorStop(0.5, 'rgba(192, 132, 252, 0.025)');
  centerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = centerGlow;
  ctx.fillRect(0, 0, width, height);

  // --------------------------------------------------------------------------
  // 2. RETRO ARCADE TETRIS MATRIX GRID (Synchronized with the Tetris Wall movement)
  // --------------------------------------------------------------------------
  ctx.save();
  const cellSize = 20;
  const cols = Math.ceil(width / cellSize) + 1;
  const rows = Math.ceil(height / cellSize) + 1;
  const colOffset = ((wallScrollX) % cellSize + cellSize) % cellSize;
  const rowOffset = ((wallOffsetY) % cellSize + cellSize) % cellSize;

  // Vertical matrix grid lines moving 1:1 with the Tetris walls
  ctx.strokeStyle = '#00f0ff';
  ctx.lineWidth = 0.65;
  ctx.globalAlpha = 0.05;

  ctx.beginPath();
  for (let c = 0; c <= cols; c++) {
    const x = c * cellSize - colOffset;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height - 20);
  }
  ctx.stroke();

  // Horizontal matrix grid lines synced with wall vertical position
  ctx.strokeStyle = '#c084fc';
  ctx.globalAlpha = 0.04;

  ctx.beginPath();
  for (let r = 0; r <= rows; r++) {
    const y = r * cellSize + rowOffset - cellSize;
    if (y >= 0 && y <= height - 20) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
  }
  ctx.stroke();
  ctx.restore();

  // --------------------------------------------------------------------------
  // 3. DIGITAL MATRIX STREAM MOTES (Follows the Tetris Wall movement)
  // --------------------------------------------------------------------------
  ctx.save();
  for (const m of MATRIX_MOTES) {
    const curX = ((m.x - wallScrollX * (0.85 + (m.speed % 0.3))) % width + width) % width;
    const curY = ((m.y + frames * (m.speed * 0.35) + wallOffsetY) % (height - 30) + (height - 30)) % (height - 30) + 12;
    const pulse = 0.16 + 0.12 * Math.sin(frames * 0.05 + m.phase);

    ctx.fillStyle = m.color;
    ctx.globalAlpha = pulse;
    ctx.fillRect(curX, curY, m.size, m.size);

    if (isPlaying) {
      ctx.strokeStyle = m.color;
      ctx.globalAlpha = pulse * 0.4;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(curX + m.size, curY + m.size * 0.5);
      ctx.lineTo(curX + m.size + 5 + eng.speed * 1.8, curY + m.size * 0.5);
      ctx.stroke();
    }
  }
  ctx.restore();

  // --------------------------------------------------------------------------
  // 4. BACKGROUND TETRIS PIECES ("Ang background na Tetris ay sumusunod sa galaw ng pader na Tetris")
  // --------------------------------------------------------------------------
  const spanX = width + 60;
  const spanY = height + 60;
  for (const piece of BACKGROUND_PIECES) {
    // Follows the horizontal movement of the Tetris walls (wallScrollX)
    const wallSpeedFactor = piece.isFarLayer ? 0.88 : 1.0;
    const driftX = ((piece.baseX - wallScrollX * wallSpeedFactor) % spanX + spanX) % spanX - 30;

    // Gentle floating/falling + follows the vertical movement of the Tetris wall (wallOffsetY)
    const fallDist = frames * (piece.fallSpeed * 0.45);
    const curY = ((piece.baseY + fallDist + wallOffsetY * wallSpeedFactor) % spanY + spanY) % spanY - 30;

    // Gentle slow rotation
    const curAngle = piece.rotation + frames * piece.rotationSpeed;

    // Subtle sinusoidal breathing alpha
    const alphaPulse = piece.alpha + 0.04 * Math.sin(frames * 0.03 + piece.pulsePhase);

    // Draw the translucent piece
    drawTetromino(
      ctx,
      driftX,
      curY,
      piece.shape,
      piece.blockSize,
      curAngle,
      Math.max(0.07, alphaPulse)
    );
  }

  // --------------------------------------------------------------------------
  // 5. BOTTOM TETRIS STACK SILHOUETTE ("Ang sa baba sumusunod sa galaw ng pader")
  // --------------------------------------------------------------------------
  ctx.save();
  const stackFloorY = height - 20; // Anchors to the floor collision line
  const brickSize = 20;

  // Ambient gradient glow behind the stacked bottom blocks
  const stackGlow = ctx.createLinearGradient(0, stackFloorY - 85, 0, stackFloorY);
  stackGlow.addColorStop(0, 'rgba(0, 0, 0, 0)');
  stackGlow.addColorStop(0.6, 'rgba(192, 132, 252, 0.07)');
  stackGlow.addColorStop(1, 'rgba(0, 240, 255, 0.12)');
  ctx.fillStyle = stackGlow;
  ctx.fillRect(0, stackFloorY - 85, width, 85);

  // Locked 1:1 horizontally with the Tetris walls (wallScrollX) and subtly synced with wall vertical motion (wallOffsetY)
  const stackScroll = ((wallScrollX) % width + width) % width;
  const verticalWallSync = wallOffsetY * 0.35;

  for (const b of STACK_BRICKS) {
    const baseBx = b.col * brickSize - stackScroll;
    const by = stackFloorY - (b.row + 1) * brickSize + verticalWallSync;
    const shapeDef = SHAPES[b.shape];

    // Render with seamless wrap-around so bricks never pop at left/right screen edges
    for (let wrap = -width; wrap <= width; wrap += width) {
      const bx = baseBx + wrap;
      if (bx + brickSize < 0 || bx > width) continue;

      // Dark brick silhouette with colored neon edge
      ctx.fillStyle = '#060a18';
      ctx.globalAlpha = 0.62;
      ctx.fillRect(bx, by, brickSize - 1, brickSize - 1);

      // Subtle colored neon fill
      ctx.fillStyle = shapeDef.color;
      ctx.globalAlpha = b.alpha * 0.75;
      ctx.fillRect(bx + 1, by + 1, brickSize - 3, brickSize - 3);

      // Top 3D bevel highlight on bottom stack bricks
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = b.alpha * 0.35;
      ctx.fillRect(bx + 1, by + 1, brickSize - 3, 1.5);

      // Subtle inner block highlight
      ctx.strokeStyle = shapeDef.color;
      ctx.lineWidth = 1;
      ctx.globalAlpha = b.alpha * 0.95;
      ctx.strokeRect(bx, by, brickSize - 1, brickSize - 1);
    }
  }

  // Laser baseline separating playfield from floor
  ctx.strokeStyle = '#00f0ff';
  ctx.lineWidth = 1.2;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.moveTo(0, stackFloorY);
  ctx.lineTo(width, stackFloorY);
  ctx.stroke();

  ctx.restore();

  // --------------------------------------------------------------------------
  // 6. RETRO ARCADE VIGNETTE & CRT BORDER CURVATURE
  // --------------------------------------------------------------------------
  ctx.save();
  const vignette = ctx.createRadialGradient(width / 2, height / 2, width * 0.45, width / 2, height / 2, width * 0.9);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(2, 3, 8, 0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  ctx.restore();
}
