import { NeonTheme } from './themes';

export type BackgroundThemeId =
  | 'floating_tetris_3d'
  | 'cyber_matrix'
  | 'tech_blueprint'
  | 'sunset_80s'
  | 'deep_cosmos'
  | 'cyber_city'
  | 'cyber_tunnel_3d'
  | 'neon_highway_3d'
  | 'classic'
  | 'wall3d'
  | 'matrix3d'
  | 'glass3d'
  | 'minimal'
  | 'arcade'
  | 'glass'
  | 'flappy3d';

export interface BackgroundThemeOption {
  id: BackgroundThemeId;
  nameKey:
    | 'bgFloatingTetris3D'
    | 'bgCyberMatrix'
    | 'bgTechBlueprint'
    | 'bgSunset80s'
    | 'bgDeepCosmos'
    | 'bgCyberCity'
    | 'bgCyberTunnel3D'
    | 'bgNeonHighway3D'
    | 'bgClassicGrid';
  badge: string;
  icon: string;
  desc: string;
  previewGradient: string;
}

export const BACKGROUND_THEME_OPTIONS: BackgroundThemeOption[] = [
  {
    id: 'floating_tetris_3d',
    nameKey: 'bgFloatingTetris3D',
    badge: '3D TETRIS',
    icon: '🧊',
    desc: 'Solid 3D floating Tetris blocks in deep space (No neon lines)',
    previewGradient: 'from-[#0c1326] via-[#080d1c] to-[#04060e]',
  },
  {
    id: 'cyber_matrix',
    nameKey: 'bgCyberMatrix',
    badge: 'MATRIX',
    icon: '⚡',
    desc: 'Neon cyber matrix with floating wireframes & sparkles',
    previewGradient: 'from-[#0a1128] via-[#040817] to-black',
  },
  {
    id: 'tech_blueprint',
    nameKey: 'bgTechBlueprint',
    badge: 'CAD LAB',
    icon: '📐',
    desc: 'Architectural CAD blueprint with millimeter ticks & clean white lines',
    previewGradient: 'from-[#0b2559] via-[#07173b] to-[#040d21]',
  },
  {
    id: 'sunset_80s',
    nameKey: 'bgSunset80s',
    badge: 'SYNTHWAVE',
    icon: '🔥',
    desc: 'Striped retro neon sun in the distance & twilight horizon glow',
    previewGradient: 'from-[#2e0854] via-[#7b1856] to-[#ff5e36]',
  },
  {
    id: 'deep_cosmos',
    nameKey: 'bgDeepCosmos',
    badge: 'NO BLOCKS',
    icon: '🌌',
    desc: 'Deep cosmic starlight & glowing nebula clouds (Clean backdrop)',
    previewGradient: 'from-[#0a0724] via-[#160c38] to-[#040212]',
  },
  {
    id: 'cyber_city',
    nameKey: 'bgCyberCity',
    badge: 'NO BLOCKS',
    icon: '🌃',
    desc: 'Layered cyberpunk skyline & radio beacon towers (Clean backdrop)',
    previewGradient: 'from-[#081024] via-[#0b1735] to-[#040814]',
  },
  {
    id: 'cyber_tunnel_3d',
    nameKey: 'bgCyberTunnel3D',
    badge: '3D TUNNEL',
    icon: '🌀',
    desc: 'Infinite 3D wireframe cyber tunnel corridor (No floating blocks)',
    previewGradient: 'from-[#031525] via-[#052b48] to-[#010912]',
  },
  {
    id: 'neon_highway_3d',
    nameKey: 'bgNeonHighway3D',
    badge: '3D HIGHWAY',
    icon: '🌐',
    desc: '3D perspective neon highway grid & mountain terrain (No floating blocks)',
    previewGradient: 'from-[#1a052e] via-[#350a5c] to-[#0d0118]',
  },
];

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
  bgTunnelOffsetY?: number;
}

type TetrominoShape = 'I' | 'O' | 'T' | 'L' | 'J' | 'S' | 'Z';

const SHAPES: Record<TetrominoShape, { cells: Array<[number, number]>; color: string; glow: string }> = {
  I: {
    cells: [[0, 0], [1, 0], [2, 0], [3, 0]],
    color: '#00f0ff',
    glow: 'rgba(0, 240, 255, 0.65)',
  },
  O: {
    cells: [[0, 0], [1, 0], [0, 1], [1, 1]],
    color: '#facc15',
    glow: 'rgba(250, 204, 21, 0.65)',
  },
  T: {
    cells: [[1, 0], [0, 1], [1, 1], [2, 1]],
    color: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.65)',
  },
  L: {
    cells: [[0, 0], [0, 1], [0, 2], [1, 2]],
    color: '#fb923c',
    glow: 'rgba(251, 146, 60, 0.65)',
  },
  J: {
    cells: [[1, 0], [1, 1], [1, 2], [0, 2]],
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.65)',
  },
  S: {
    cells: [[1, 0], [2, 0], [0, 1], [1, 1]],
    color: '#34d399',
    glow: 'rgba(52, 211, 153, 0.65)',
  },
  Z: {
    cells: [[0, 0], [1, 0], [1, 1], [2, 1]],
    color: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.65)',
  },
};

// ============================================================================
// COMMON DRAW HELPERS FOR STATIC 3D RENDERING
// ============================================================================

/**
 * Draws a single 3D-beveled solid Tetris brick matching the obstacle wall style
 */
function draw3DBeveledBrick(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  bevel: number,
  baseColor: string,
  topHighlight: string,
  leftHighlight: string,
  shadowColor: string,
  innerFaceColor?: string
) {
  // 1. Base rectangle
  ctx.fillStyle = baseColor;
  ctx.fillRect(x, y, w, h);

  // 2. Top bevel
  ctx.fillStyle = topHighlight;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - bevel, y + bevel);
  ctx.lineTo(x + bevel, y + bevel);
  ctx.closePath();
  ctx.fill();

  // 3. Left bevel
  ctx.fillStyle = leftHighlight;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + bevel, y + bevel);
  ctx.lineTo(x + bevel, y + h - bevel);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();

  // 4. Bottom shadow bevel
  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + bevel, y + h - bevel);
  ctx.lineTo(x + w - bevel, y + h - bevel);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();

  // 5. Right shadow bevel
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w - bevel, y + h - bevel);
  ctx.lineTo(x + w - bevel, y + bevel);
  ctx.closePath();
  ctx.fill();

  // 6. Center recessed face
  if (innerFaceColor && w > bevel * 2 && h > bevel * 2) {
    ctx.fillStyle = innerFaceColor;
    ctx.fillRect(x + bevel, y + bevel, w - bevel * 2, h - bevel * 2);
  }
}

/**
 * Draws a static hollow wireframe Tetris block with glowing borders
 */
function drawStaticHollowTetromino(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  shapeKey: TetrominoShape,
  cellSize: number,
  color: string,
  angleRad = 0,
  glowAlpha = 0.55
) {
  const shape = SHAPES[shapeKey];
  ctx.save();
  ctx.translate(cx, cy);
  if (angleRad !== 0) ctx.rotate(angleRad);

  let minX = 4, maxX = 0, minY = 4, maxY = 0;
  for (const [x, y] of shape.cells) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const ox = -((minX + maxX + 1) * cellSize) / 2;
  const oy = -((minY + maxY + 1) * cellSize) / 2;

  ctx.fillStyle = color;
  ctx.globalAlpha = 0.04;
  for (const [x, y] of shape.cells) {
    ctx.fillRect(ox + x * cellSize, oy + y * cellSize, cellSize - 1, cellSize - 1);
  }

  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.3;
  ctx.globalAlpha = glowAlpha;
  for (const [x, y] of shape.cells) {
    ctx.strokeRect(ox + x * cellSize, oy + y * cellSize, cellSize - 1, cellSize - 1);
  }

  ctx.restore();
}

/**
 * Draws a technical CAD blueprint wireframe Tetris block
 * Features clean white/cyan outlines, cell corner ticks, center crosshairs,
 * and technical blueprint dimension tags.
 */
function drawTechnicalCADTetromino(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  shapeKey: TetrominoShape,
  cellSize: number,
  color: string,
  angleRad = 0,
  tag = ''
) {
  const shape = SHAPES[shapeKey];
  ctx.save();
  ctx.translate(cx, cy);
  if (angleRad !== 0) ctx.rotate(angleRad);

  let minX = 4, maxX = 0, minY = 4, maxY = 0;
  for (const [x, y] of shape.cells) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const ox = -((minX + maxX + 1) * cellSize) / 2;
  const oy = -((minY + maxY + 1) * cellSize) / 2;

  // Faint blueprint cell fill
  ctx.fillStyle = 'rgba(224, 242, 254, 0.05)';
  for (const [x, y] of shape.cells) {
    ctx.fillRect(ox + x * cellSize, oy + y * cellSize, cellSize - 1, cellSize - 1);
  }

  // Crisp white/cyan CAD outlines
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.0;
  ctx.globalAlpha = 0.8;
  for (const [x, y] of shape.cells) {
    const bx = ox + x * cellSize;
    const by = oy + y * cellSize;
    ctx.strokeRect(bx, by, cellSize - 1, cellSize - 1);

    // Subtle center crosshair (+) in each cell
    ctx.beginPath();
    ctx.moveTo(bx + cellSize * 0.35, by + cellSize * 0.5);
    ctx.lineTo(bx + cellSize * 0.65, by + cellSize * 0.5);
    ctx.moveTo(bx + cellSize * 0.5, by + cellSize * 0.35);
    ctx.lineTo(bx + cellSize * 0.5, by + cellSize * 0.65);
    ctx.stroke();
  }

  // Technical blueprint dimension / identification tag
  if (tag) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.font = '6px monospace';
    ctx.fillText(tag, ox, oy - 3);
  }

  ctx.restore();
}

/**
 * Draws a static 3D translucent glass Tetris prism matching the Glass 3D reference
 */
function drawStaticGlassTetromino(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  shapeKey: TetrominoShape,
  cellSize: number,
  angleRad: number,
  depth = 6
) {
  const shape = SHAPES[shapeKey];
  const color = shape.color;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);

  let minX = 4, maxX = 0, minY = 4, maxY = 0;
  for (const [x, y] of shape.cells) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const ox = -((minX + maxX + 1) * cellSize) / 2;
  const oy = -((minY + maxY + 1) * cellSize) / 2;

  // Extrusion Back & Side faces
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.14;
  for (const [x, y] of shape.cells) {
    const bx = ox + x * cellSize;
    const by = oy + y * cellSize;
    const sz = cellSize - 1;

    ctx.beginPath();
    ctx.moveTo(bx + sz, by);
    ctx.lineTo(bx + sz + depth, by - depth);
    ctx.lineTo(bx + sz + depth, by + sz - depth);
    ctx.lineTo(bx + sz, by + sz);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + depth, by - depth);
    ctx.lineTo(bx + sz + depth, by - depth);
    ctx.lineTo(bx + sz, by);
    ctx.closePath();
    ctx.fill();
  }

  // Front Face
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.22;
  for (const [x, y] of shape.cells) {
    const bx = ox + x * cellSize;
    const by = oy + y * cellSize;
    ctx.fillRect(bx, by, cellSize - 1, cellSize - 1);
  }

  // Frosted Glass Sheen
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.12;
  for (const [x, y] of shape.cells) {
    const bx = ox + x * cellSize;
    const by = oy + y * cellSize;
    ctx.fillRect(bx + 1, by + 1, cellSize - 3, cellSize - 3);
  }

  // Glowing Edge Bevels
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.globalAlpha = 0.85;
  for (const [x, y] of shape.cells) {
    const bx = ox + x * cellSize;
    const by = oy + y * cellSize;
    ctx.strokeRect(bx, by, cellSize - 1, cellSize - 1);
  }

  // Specular White Highlights
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.65;
  for (const [x, y] of shape.cells) {
    const bx = ox + x * cellSize;
    const by = oy + y * cellSize;
    const sz = cellSize - 1;
    ctx.fillRect(bx, by, sz, 1.2);
    ctx.fillRect(bx, by, 1.2, sz);
  }

  // Diagonal Specular Reflection
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 0.9;
  ctx.globalAlpha = 0.4;
  for (const [x, y] of shape.cells) {
    const bx = ox + x * cellSize;
    const by = oy + y * cellSize;
    const sz = cellSize - 1;
    ctx.beginPath();
    ctx.moveTo(bx + 2, by + sz - 2);
    ctx.lineTo(bx + sz - 2, by + 2);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws a glowing ring/donut tetromino block
 */
function drawStaticGlassDonut(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerRadius: number,
  color: string,
  angleRad = 0
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);

  const innerRadius = outerRadius * 0.45;

  ctx.beginPath();
  ctx.ellipse(3, -3, outerRadius, outerRadius * 0.85, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.18;
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(0, 0, outerRadius, outerRadius * 0.85, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.22;
  ctx.fill();

  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.ellipse(0, 0, innerRadius, innerRadius * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.shadowColor = color;
  ctx.shadowBlur = 10;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(0, 0, outerRadius, outerRadius * 0.85, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, innerRadius, innerRadius * 0.85, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, outerRadius - 1, (outerRadius - 1) * 0.85, 0, -Math.PI * 0.75, -Math.PI * 0.15);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws a 3D isometric extruded Tetris tetromino with 3D depth faces,
 * specular highlights, edge bevels, and glowing neon wireframe contours.
 * Completely focuses on 3D Tetris architecture.
 */
function draw3DIsometricTetromino(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  shapeKey: TetrominoShape,
  cellSize: number,
  depth: number,
  rotation: number,
  alpha = 0.85
) {
  const shape = SHAPES[shapeKey];
  if (!shape) return;

  const color = shape.color;

  let minX = 4, maxX = 0, minY = 4, maxY = 0;
  for (const [x, y] of shape.cells) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const ox = -((minX + maxX + 1) * cellSize) / 2;
  const oy = -((minY + maxY + 1) * cellSize) / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.globalAlpha = alpha;

  const dx = depth * 0.55;
  const dy = -depth * 0.55;
  const sz = cellSize - 1.2;

  // 1. Draw 3D Extruded Top & Right Faces for all cubes
  for (const [x, y] of shape.cells) {
    const bx = ox + x * cellSize;
    const by = oy + y * cellSize;

    // Top face (specular light from above)
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = alpha * 0.28;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + dx, by + dy);
    ctx.lineTo(bx + sz + dx, by + dy);
    ctx.lineTo(bx + sz, by);
    ctx.closePath();
    ctx.fill();

    // Right depth extrusion face (shaded 3D perspective)
    ctx.fillStyle = '#010408';
    ctx.globalAlpha = alpha * 0.52;
    ctx.beginPath();
    ctx.moveTo(bx + sz, by);
    ctx.lineTo(bx + sz + dx, by + dy);
    ctx.lineTo(bx + sz + dx, by + sz + dy);
    ctx.lineTo(bx + sz, by + sz);
    ctx.closePath();
    ctx.fill();

    // Extrusion outer wireframe
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.8;
    ctx.globalAlpha = alpha * 0.6;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + dx, by + dy);
    ctx.lineTo(bx + sz + dx, by + dy);
    ctx.lineTo(bx + sz + dx, by + sz + dy);
    ctx.lineTo(bx + sz, by + sz);
    ctx.stroke();
  }

  // 2. Draw Front Faces with Bevels
  for (const [x, y] of shape.cells) {
    const bx = ox + x * cellSize;
    const by = oy + y * cellSize;
    const bevel = 2.2;

    // Base front color
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha * 0.88;
    ctx.fillRect(bx, by, sz, sz);

    // Front top bevel highlight
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = alpha * 0.45;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + sz, by);
    ctx.lineTo(bx + sz - bevel, by + bevel);
    ctx.lineTo(bx + bevel, by + bevel);
    ctx.closePath();
    ctx.fill();

    // Front left bevel highlight
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = alpha * 0.3;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + bevel, by + bevel);
    ctx.lineTo(bx + bevel, by + sz - bevel);
    ctx.lineTo(bx, by + sz);
    ctx.closePath();
    ctx.fill();

    // Front bottom shadow
    ctx.fillStyle = '#02050b';
    ctx.globalAlpha = alpha * 0.55;
    ctx.beginPath();
    ctx.moveTo(bx, by + sz);
    ctx.lineTo(bx + bevel, by + sz - bevel);
    ctx.lineTo(bx + sz - bevel, by + sz - bevel);
    ctx.lineTo(bx + sz, by + sz);
    ctx.closePath();
    ctx.fill();

    // Glowing front wireframe
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.globalAlpha = alpha * 0.9;
    ctx.strokeRect(bx, by, sz, sz);
  }

  ctx.restore();
}

// ============================================================================
// CONTINUOUS FALLING NEON PARTICLES ENGINE
// Pre-allocated streak pool for 60fps/120fps smooth flight speed performance
// Zero garbage collection allocation during game loop
// ============================================================================

interface CyberSpeedStreak {
  x: number;
  y: number;
  length: number;
  speed: number;
  alpha: number;
  color: string;
}

const STREAK_COUNT = 36;
let speedStreakPool: CyberSpeedStreak[] | null = null;

function initSpeedStreakPool(width: number, height: number, activeTheme: NeonTheme) {
  speedStreakPool = [];
  const palette = [
    activeTheme.primaryGlow || '#00f0ff',
    activeTheme.secondaryGlow || '#38bdf8',
    '#ffffff',
    '#34d399',
    '#c084fc',
    '#facc15',
  ];
  for (let i = 0; i < STREAK_COUNT; i++) {
    speedStreakPool.push({
      x: Math.random() * (width + 100),
      y: 22 + Math.random() * (height - 48),
      length: 16 + Math.random() * 30,
      speed: 1.8 + Math.random() * 3.2,
      alpha: 0.25 + Math.random() * 0.45,
      color: palette[i % palette.length],
    });
  }
}

/**
 * Ambient Bokeh Sparkles
 * Gentle diamond and square micro-particles that drift at parallax speed with the Tetris wall flow.
 * (Replaces rushing wind streaks with authentic screenshot sparkles)
 */
export function renderHorizontalFlightSpeedlines(
  _ctx: CanvasRenderingContext2D,
  _width: number,
  _height: number,
  _eng: BackgroundEngineState,
  _activeTheme: NeonTheme
) {
  // Rushing speedlines disabled to ensure background does NOT look like it's following the flying bird
}

/**
 * Backwards compatibility alias for any existing caller
 */
export const renderFallingParticles = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  activeTheme: NeonTheme,
  _verticalOffset: number
) => {
  renderHorizontalFlightSpeedlines(ctx, width, height, eng, activeTheme);
};

/**
 * Renders the authentic floating wireframe Tetris blocks, glowing diamond/square
 * bokeh sparkles, and distant stepped Tetris brick skyline matching the user's screenshot!
 * Strictly follows the Tetris obstacle wall horizontal movement (eng.bgScrollFar).
 * Absolutely NO pipes, collars, or tubes ("Alisin ang tubo").
 */
export function renderScreenshotFloatingTetrisBlocks(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  activeTheme: NeonTheme,
  verticalOffset = 0,
  _themeStyle?: string
) {
  const frames = eng.frames || 0;
  // Parallax horizontal flow synced strictly with Tetris wall progression
  const wallScroll = (eng.bgScrollFar || 0) * 0.38;

  // 1. Distant Stepped Tetris Brick Wall Silhouettes (NO PIPES! Solid 3D Tetris Brick Towers)
  ctx.save();
  ctx.translate(0, verticalOffset * 0.15);
  const skyPeriod = 360;
  const skyShift = (wallScroll * 0.5 % skyPeriod + skyPeriod) % skyPeriod;

  for (let cycle = -1; cycle <= 2; cycle++) {
    const baseX = cycle * skyPeriod - skyShift;
    const towers = [
      { x: baseX + 15, w: 48, h: 160, col: 'rgba(9, 21, 38, 0.40)' },
      { x: baseX + 80, w: 40, h: 220, col: 'rgba(12, 26, 48, 0.45)' },
      { x: baseX + 135, w: 60, h: 140, col: 'rgba(9, 21, 38, 0.35)' },
      { x: baseX + 215, w: 45, h: 250, col: 'rgba(14, 30, 56, 0.50)' },
      { x: baseX + 280, w: 52, h: 190, col: 'rgba(9, 21, 38, 0.40)' },
    ];
    for (const tw of towers) {
      if (tw.x + tw.w < -20 || tw.x > width + 20) continue;
      ctx.fillStyle = tw.col;
      ctx.fillRect(tw.x, height - tw.h - 20, tw.w, tw.h);
      ctx.strokeStyle = activeTheme.primaryGlow || '#00f0ff';
      ctx.lineWidth = 0.8;
      ctx.globalAlpha = 0.12;
      ctx.strokeRect(tw.x, height - tw.h - 20, tw.w, tw.h);

      // Micro Tetris brick divisions on the distant towers
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.05;
      for (let wx = tw.x + 6; wx < tw.x + tw.w - 6; wx += 10) {
        for (let wy = height - tw.h + 8; wy < height - 25; wy += 14) {
          if ((wx + wy) % 5 === 0) ctx.fillRect(wx, wy, 4, 6);
        }
      }
    }
  }
  ctx.restore();

  // 2. Floating Wireframe Tetrominoes (Authentic to the user's screenshot!)
  // Placed at distinct depths and positions, scrolling from right to left with the Tetris wall flow
  const loopWidth = 460;
  const wireframes: Array<{
    shape: TetrominoShape;
    color: string;
    baseX: number;
    baseY: number;
    size: number;
    rot: number;
    glow: number;
  }> = [
    // Top right blue L-shape (from screenshot)
    { shape: 'L', color: '#38bdf8', baseX: 335, baseY: 170, size: 13, rot: -0.15, glow: 0.70 },
    // Upper-mid left cyan O-shape (from screenshot)
    { shape: 'O', color: '#00f0ff', baseX: 110, baseY: 220, size: 14, rot: 0.1, glow: 0.60 },
    // Mid-right green S-shape (from screenshot)
    { shape: 'S', color: '#34d399', baseX: 310, baseY: 390, size: 13, rot: -0.2, glow: 0.70 },
    // Lower-left red Z-shape (from screenshot)
    { shape: 'Z', color: '#f43f5e', baseX: 55, baseY: 520, size: 13, rot: 0.15, glow: 0.65 },
    // Lower-right purple T-shape (from screenshot)
    { shape: 'T', color: '#c084fc', baseX: 285, baseY: 560, size: 13, rot: 0.1, glow: 0.60 },
    // Mid-lower right purple O-shape (from screenshot)
    { shape: 'O', color: '#a855f7', baseX: 305, baseY: 265, size: 14, rot: 0, glow: 0.55 },
    // Lower-mid blue I-shape (from screenshot)
    { shape: 'I', color: '#38bdf8', baseX: 295, baseY: 680, size: 12, rot: 0.25, glow: 0.55 },
    // Upper-left amber/yellow T-shape
    { shape: 'T', color: '#facc15', baseX: 60, baseY: 110, size: 13, rot: -0.1, glow: 0.55 },
    // Mid-left cyan J-shape
    { shape: 'J', color: '#00f0ff', baseX: 45, baseY: 330, size: 13, rot: 0.05, glow: 0.50 },
    // Upper-center blue square O-shape
    { shape: 'O', color: '#38bdf8', baseX: 230, baseY: 80, size: 12, rot: 0, glow: 0.50 },
  ];

  ctx.save();
  for (let i = 0; i < wireframes.length; i++) {
    const wf = wireframes[i];
    // Scroll horizontally with Tetris obstacle wall movement
    const x = ((wf.baseX - wallScroll) % loopWidth + loopWidth) % loopWidth - 30;
    // Gentle floating bobbing synchronized with oncoming Tetris wall gap elevation
    const y = wf.baseY + Math.sin(frames * 0.025 + i * 1.3) * 5 + verticalOffset * 0.25;

    if (x > -40 && x < width + 40 && y > -40 && y < height + 40) {
      drawStaticHollowTetromino(ctx, x, y, wf.shape, wf.size, wf.color, wf.rot, wf.glow);
    }
  }
  ctx.restore();

  // 3. Floating Sparkling Diamond & Square Bokeh Particles (from screenshot)
  const sparkles: Array<{
    baseX: number;
    baseY: number;
    size: number;
    color: string;
    type: 'diamond' | 'square' | 'dot';
    speed: number;
  }> = [
    { baseX: 285, baseY: 75, size: 4.5, color: '#34d399', type: 'diamond', speed: 0.35 },
    { baseX: 375, baseY: 110, size: 3.5, color: '#38bdf8', type: 'square', speed: 0.40 },
    { baseX: 85, baseY: 250, size: 3.0, color: '#facc15', type: 'dot', speed: 0.30 },
    { baseX: 345, baseY: 380, size: 4.0, color: '#facc15', type: 'dot', speed: 0.38 },
    { baseX: 160, baseY: 480, size: 3.5, color: '#ffffff', type: 'square', speed: 0.32 },
    { baseX: 380, baseY: 630, size: 4.5, color: '#c084fc', type: 'dot', speed: 0.42 },
    { baseX: 45, baseY: 615, size: 3.5, color: '#f43f5e', type: 'square', speed: 0.35 },
    { baseX: 215, baseY: 140, size: 3.0, color: '#00f0ff', type: 'diamond', speed: 0.38 },
    { baseX: 125, baseY: 370, size: 4.0, color: '#34d399', type: 'diamond', speed: 0.35 },
  ];

  ctx.save();
  for (let i = 0; i < sparkles.length; i++) {
    const sp = sparkles[i];
    const x = ((sp.baseX - wallScroll * (sp.speed / 0.40)) % loopWidth + loopWidth) % loopWidth - 20;
    const y = sp.baseY + Math.sin(frames * 0.03 + i) * 4 + verticalOffset * 0.20;

    if (x >= -10 && x <= width + 10 && y >= -10 && y <= height + 10) {
      const pulse = 0.5 + 0.35 * Math.sin(frames * 0.05 + i);
      ctx.fillStyle = sp.color;
      ctx.shadowColor = sp.color;
      ctx.shadowBlur = 6;
      ctx.globalAlpha = pulse;

      if (sp.type === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(x, y - sp.size);
        ctx.lineTo(x + sp.size * 0.7, y);
        ctx.lineTo(x, y + sp.size);
        ctx.lineTo(x - sp.size * 0.7, y);
        ctx.closePath();
        ctx.fill();
      } else if (sp.type === 'square') {
        ctx.fillRect(x - sp.size / 2, y - sp.size / 2, sp.size, sp.size);
      } else {
        ctx.beginPath();
        ctx.arc(x, y, sp.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();

  // 4. Scrolling Conveyor Bricks on Floor (Grounds the gameplay)
  ctx.save();
  const nearScroll = (eng.bgScrollNear || 0) % 20;
  const brickSz = 20;
  const numBricks = Math.ceil(width / brickSz) + 2;

  // Floor Bricks (y: height - 20 to height) - Matching the emerald green bricks in screenshot
  for (let i = -1; i <= numBricks; i++) {
    const bx = i * brickSz - nearScroll;
    draw3DBeveledBrick(
      ctx,
      bx,
      height - 20,
      brickSz,
      20,
      2.5,
      '#061b16',
      'rgba(52, 211, 153, 0.65)',
      'rgba(52, 211, 153, 0.35)',
      '#010604',
      '#0a2820'
    );
  }
  // Glowing emerald ground aura along the bottom (from screenshot)
  const groundMist = ctx.createLinearGradient(0, height - 32, 0, height - 16);
  groundMist.addColorStop(0, 'rgba(52, 211, 153, 0)');
  groundMist.addColorStop(1, 'rgba(52, 211, 153, 0.28)');
  ctx.fillStyle = groundMist;
  ctx.fillRect(0, height - 32, width, 16);
  ctx.restore();
}

/**
 * Parallax Background Tetris Walls (NO TUBES!)
 * Backwards compatibility alias ensuring all callers get the pipe-free screenshot style
 */
export const renderParallaxTetrisPipesAndWalls = renderScreenshotFloatingTetrisBlocks;

// ============================================================================
// CONTINUOUS PROCEDURAL NEON GRID ENGINE
// Smooth continuous looping grid lines with subtle perspective, scanning pulses,
// and glowing intersection nodes.
// ============================================================================

function renderProceduralNeonGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  activeTheme: NeonTheme,
  _verticalOffset: number,
  alphaMultiplier = 1
) {
  const frames = eng.frames || 0;
  const cellSize = 30;
  const cols = Math.ceil(width / cellSize) + 2;
  const rows = Math.ceil(height / cellSize) + 2;

  // Parallax horizontal drift strictly synchronized with Tetris wall progression
  const gridFlowX = ((eng.bgScrollFar || 0) * 0.35) % cellSize;

  ctx.save();
  ctx.translate(-gridFlowX, 0);

  // 1. Primary Grid Lines (Subtle cyan / theme glow from screenshot)
  ctx.strokeStyle = activeTheme.primaryGlow || '#00f0ff';
  ctx.lineWidth = 0.8;
  ctx.globalAlpha = 0.08 * alphaMultiplier;
  ctx.beginPath();
  // Vertical lines (scroll horizontally with walls)
  for (let c = -1; c <= cols; c++) {
    const x = c * cellSize;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  // Horizontal lines (STABLE, FIXED IN Y - does NOT follow bird jumping/falling!)
  for (let r = 0; r <= rows; r++) {
    const y = r * cellSize;
    ctx.moveTo(-30, y);
    ctx.lineTo(width + 40, y);
  }
  ctx.stroke();

  // 2. Accent Grid Lines with slightly higher luminance every 4 cells
  ctx.strokeStyle = activeTheme.secondaryGlow || '#38bdf8';
  ctx.lineWidth = 1.0;
  ctx.globalAlpha = 0.12 * alphaMultiplier;
  ctx.beginPath();
  for (let c = -1; c <= cols; c += 4) {
    const x = c * cellSize;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let r = 0; r <= rows; r += 4) {
    const y = r * cellSize;
    ctx.moveTo(-30, y);
    ctx.lineTo(width + 40, y);
  }
  ctx.stroke();

  // 3. Glowing Neon Grid Intersection Nodes (pulsing smoothly, matching screenshot)
  ctx.fillStyle = '#ffffff';
  for (let c = -1; c <= cols; c += 2) {
    for (let r = 0; r <= rows; r += 2) {
      const x = c * cellSize;
      const y = r * cellSize;
      if (y >= 0 && y <= height - 20) {
        const pulse = 0.12 + 0.14 * Math.sin(frames * 0.035 + c * 0.6 + r * 0.4);
        ctx.globalAlpha = pulse * alphaMultiplier;
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    }
  }

  ctx.restore();
}

// ============================================================================
// 1. THEME: CLASSIC GRID (The Original Dark Retro Grid)
// Smooth continuous looping procedural neon grid with falling particles
// ============================================================================
function renderClassicGridBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  activeTheme: NeonTheme,
  verticalOffset: number,
  hasImage = false
) {
  // Base linear atmospheric gradient (if not rendering over preloaded image)
  if (!hasImage) {
    const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
    baseGrad.addColorStop(0, '#040714');
    baseGrad.addColorStop(0.5, '#02040b');
    baseGrad.addColorStop(0.85, '#030510');
    baseGrad.addColorStop(1, '#010206');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // Moving ambient center radial glow
  ctx.save();
  const centerGlow = ctx.createRadialGradient(
    width / 2,
    height * 0.45 + verticalOffset * 0.3,
    25,
    width / 2,
    height * 0.45 + verticalOffset * 0.3,
    width * 0.85
  );
  centerGlow.addColorStop(0, `${activeTheme.primaryGlow}18`);
  centerGlow.addColorStop(0.5, `${activeTheme.secondaryGlow}0c`);
  centerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = centerGlow;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // Full-screen continuous looping procedural neon grid
  renderProceduralNeonGrid(ctx, width, height, eng, activeTheme, verticalOffset, 1.25);

  // Parallax Tetris pipes & stepped walls moving horizontally with forward flight
  renderParallaxTetrisPipesAndWalls(ctx, width, height, eng, activeTheme, verticalOffset, 'retro');

  // Aerodynamic horizontal flight speedlines
  renderHorizontalFlightSpeedlines(ctx, width, height, eng, activeTheme);

  // Soft vignette overlay
  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    width * 0.45,
    width / 2,
    height / 2,
    width * 0.95
  );
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(1, 2, 6, 0.65)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

// Backwards compatibility and thematic alias for Cyber Matrix
export const renderCyberMatrixBackground = renderClassicGridBackground;

// ============================================================================
// THEME: TECH BLUEPRINT (Laboratory CAD Grid)
// Appearance: Architectural CAD blueprint with precision millimeter tick marks,
// tiny grid marks (+), faint wireframe outlines, and deep blueprint royal blue.
// Strictly follows Tetris wall obstacles horizontally; zero tracking of bird flaps.
// ============================================================================
function renderTechBlueprintBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  _activeTheme: NeonTheme,
  verticalOffset: number,
  _hasImage = false
) {
  const frames = eng.frames || 0;

  // 1. Deep blueprint royal blue atmospheric gradient
  const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
  baseGrad.addColorStop(0, '#06173a');
  baseGrad.addColorStop(0.4, '#0a2355');
  baseGrad.addColorStop(0.8, '#081c44');
  baseGrad.addColorStop(1, '#040f26');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // Soft blueprint radial ambient glow centered on drafting plane
  ctx.save();
  const bpGlow = ctx.createRadialGradient(
    width / 2,
    height * 0.45,
    30,
    width / 2,
    height * 0.45,
    width * 0.85
  );
  bpGlow.addColorStop(0, 'rgba(56, 189, 248, 0.12)');
  bpGlow.addColorStop(0.6, 'rgba(30, 58, 138, 0.08)');
  bpGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = bpGlow;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // 2. Blueprint CAD Drafting Grid
  // Horizontal scroll strictly locked to Tetris obstacle progression (wallScroll)
  const minorCell = 20; // 20px minor grid
  const majorCell = 80; // 80px major grid (every 4 cells)
  const wallScroll = (eng.bgScrollFar || 0) * 0.35;
  const minorFlowX = (wallScroll % minorCell + minorCell) % minorCell;
  const majorFlowX = (wallScroll % majorCell + majorCell) % majorCell;

  ctx.save();
  // Minor grid lines (fine, crisp white/cyan)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  const minorCols = Math.ceil(width / minorCell) + 2;
  for (let c = -1; c <= minorCols; c++) {
    const x = c * minorCell - minorFlowX;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height - 20);
  }
  const minorRows = Math.ceil((height - 20) / minorCell) + 1;
  for (let r = 0; r <= minorRows; r++) {
    const y = r * minorCell;
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  // Major CAD grid lines (higher opacity blueprint white)
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.18)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  const majorCols = Math.ceil(width / majorCell) + 2;
  for (let c = -1; c <= majorCols; c++) {
    const x = c * majorCell - majorFlowX;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height - 20);
  }
  const majorRows = Math.ceil((height - 20) / majorCell) + 1;
  for (let r = 0; r <= majorRows; r++) {
    const y = r * majorCell;
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  // Precision Crosshairs (+) at major grid intersections
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  for (let c = -1; c <= majorCols; c++) {
    const cx = c * majorCell - majorFlowX;
    for (let r = 0; r <= majorRows; r++) {
      const cy = r * majorCell;
      if (cy >= 0 && cy <= height - 20) {
        // Horizontal bar of +
        ctx.moveTo(cx - 3.5, cy);
        ctx.lineTo(cx + 3.5, cy);
        // Vertical bar of +
        ctx.moveTo(cx, cy - 3.5);
        ctx.lineTo(cx, cy + 3.5);
      }
    }
  }
  ctx.stroke();
  ctx.restore();

  // 3. Millimeter Ticks & Drafting Ruler Scale on Margins
  ctx.save();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.40)';
  ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 0.8;
  ctx.font = '7px monospace';

  // Left vertical ruler
  const rulerX = 14;
  ctx.beginPath();
  ctx.moveTo(rulerX, 10);
  ctx.lineTo(rulerX, height - 24);
  ctx.stroke();

  for (let y = 14; y < height - 24; y += 5) {
    const isMajor = (y - 14) % 25 === 0;
    const tickLen = isMajor ? 7 : 3;
    ctx.beginPath();
    ctx.moveTo(rulerX, y);
    ctx.lineTo(rulerX + tickLen, y);
    ctx.stroke();
    if (isMajor && y > 25 && y < height - 40) {
      ctx.fillText(`${y}`, rulerX + 9, y + 2.5);
    }
  }

  // Top horizontal ruler
  const rulerY = 14;
  ctx.beginPath();
  ctx.moveTo(14, rulerY);
  ctx.lineTo(width - 14, rulerY);
  ctx.stroke();

  for (let x = 14; x < width - 14; x += 5) {
    const isMajor = (x - 14) % 25 === 0;
    const tickLen = isMajor ? 7 : 3;
    ctx.beginPath();
    ctx.moveTo(x, rulerY);
    ctx.lineTo(x, rulerY + tickLen);
    ctx.stroke();
  }

  // CAD Technical Stamp in upper corner
  ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
  ctx.font = '8px monospace';
  ctx.fillText('CAD // LAB-GRID SCALE 1:1', width - 150, 26);
  ctx.fillText('REF: BLPRNT-SYS // 60FPS', width - 150, 36);
  ctx.restore();

  // 4. Clean CAD Wireframe Tetris Outlines (Laboratory drafting styling)
  // Drifts with Tetris wall flow (not player flaps)
  const loopWidth = 460;
  const bpWireframes: Array<{
    shape: TetrominoShape;
    color: string;
    baseX: number;
    baseY: number;
    size: number;
    rot: number;
    tag: string;
  }> = [
    { shape: 'L', color: '#e0f2fe', baseX: 330, baseY: 175, size: 13, rot: 0, tag: 'T-L' },
    { shape: 'O', color: '#7dd3fc', baseX: 110, baseY: 220, size: 14, rot: 0, tag: 'B-O' },
    { shape: 'S', color: '#bae6fd', baseX: 310, baseY: 390, size: 13, rot: 0, tag: 'M-S' },
    { shape: 'Z', color: '#e0f2fe', baseX: 60, baseY: 520, size: 13, rot: 0, tag: 'L-Z' },
    { shape: 'T', color: '#7dd3fc', baseX: 285, baseY: 560, size: 13, rot: 0, tag: 'D-T' },
    { shape: 'I', color: '#bae6fd', baseX: 295, baseY: 680, size: 12, rot: 0, tag: 'V-I' },
  ];

  ctx.save();
  for (let i = 0; i < bpWireframes.length; i++) {
    const wf = bpWireframes[i];
    const x = ((wf.baseX - wallScroll) % loopWidth + loopWidth) % loopWidth - 30;
    const y = wf.baseY + Math.sin(frames * 0.02 + i * 1.5) * 4 + verticalOffset * 0.22;

    if (x > -40 && x < width + 40 && y > -40 && y < height + 40) {
      drawTechnicalCADTetromino(ctx, x, y, wf.shape, wf.size, wf.color, wf.rot, wf.tag);
    }
  }
  ctx.restore();

  // 5. Technical Alignment Nodes & Small Diamond Sparkles
  const bpNodes = [
    { baseX: 180, baseY: 120, col: '#ffffff' },
    { baseX: 370, baseY: 280, col: '#7dd3fc' },
    { baseX: 90, baseY: 420, col: '#ffffff' },
    { baseX: 340, baseY: 500, col: '#bae6fd' },
    { baseX: 160, baseY: 640, col: '#ffffff' },
  ];
  ctx.save();
  for (let i = 0; i < bpNodes.length; i++) {
    const nd = bpNodes[i];
    const x = ((nd.baseX - wallScroll * 0.9) % loopWidth + loopWidth) % loopWidth - 20;
    const y = nd.baseY + Math.sin(frames * 0.03 + i) * 3 + verticalOffset * 0.15;
    if (x >= -10 && x <= width + 10 && y >= 0 && y <= height - 20) {
      ctx.strokeStyle = nd.col;
      ctx.lineWidth = 0.8;
      ctx.globalAlpha = 0.45 + 0.3 * Math.sin(frames * 0.04 + i);
      // Precision cross tick
      ctx.beginPath();
      ctx.moveTo(x - 3, y);
      ctx.lineTo(x + 3, y);
      ctx.moveTo(x, y - 3);
      ctx.lineTo(x, y + 3);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 6. Solid Blueprint Ground Bricks
  ctx.save();
  const nearScroll = (eng.bgScrollNear || 0) % 20;
  const brickSz = 20;
  const numBricks = Math.ceil(width / brickSz) + 2;
  for (let i = -1; i <= numBricks; i++) {
    const bx = i * brickSz - nearScroll;
    draw3DBeveledBrick(
      ctx,
      bx,
      height - 20,
      brickSz,
      20,
      2.5,
      '#081d45',
      'rgba(255, 255, 255, 0.65)',
      'rgba(186, 230, 253, 0.45)',
      '#030918',
      '#0c2b64'
    );
  }
  // Drafting baseline line above floor
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, height - 20);
  ctx.lineTo(width, height - 20);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// THEME: SUNSET 80s (Retro Synthwave)
// Appearance: Fixed striped retro neon sun in the distance with warm atmospheric
// gradient glow behind obstacles; deep twilight violet, amber orange, and neon pink.
// Vanishing 3D synthwave perspective grid scrolling forward with walls.
// Strictly follows Tetris wall flow; zero tracking of bird flaps.
// ============================================================================
function renderSunset80sBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  _activeTheme: NeonTheme,
  verticalOffset: number,
  _hasImage = false
) {
  const frames = eng.frames || 0;

  // 1. Deep twilight violet & sunset dusk atmospheric sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, '#15032a');    // Deep twilight violet
  skyGrad.addColorStop(0.35, '#2e074d'); // Cosmic purple
  skyGrad.addColorStop(0.60, '#5f1155'); // Magenta violet
  skyGrad.addColorStop(0.78, '#93184a'); // Deep amber rose
  skyGrad.addColorStop(1, '#0e0216');    // Ground dusk shadow
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Fixed Striped Retro Neon Sun in the Far Distance
  // Centered in upper background, completely stationary and unaffected by player jumping/flapping!
  const sunX = width / 2;
  const sunY = height * 0.35;
  const sunRadius = Math.min(width, height) * 0.165; // ~52px to 62px

  // Warm atmospheric gradient halo behind the Tetris walls
  ctx.save();
  const sunHalo = ctx.createRadialGradient(
    sunX,
    sunY,
    sunRadius * 0.3,
    sunX,
    sunY,
    sunRadius * 2.8
  );
  sunHalo.addColorStop(0, 'rgba(255, 126, 29, 0.40)');  // Warm amber orange
  sunHalo.addColorStop(0.35, 'rgba(244, 63, 94, 0.25)'); // Neon pink
  sunHalo.addColorStop(0.7, 'rgba(192, 132, 252, 0.10)'); // Twilight purple
  sunHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sunHalo;
  ctx.fillRect(0, 0, width, height);

  // Clip and draw the Retro Neon Sun with signature horizontal laser stripes
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
  ctx.clip();

  // Vibrant vertical sun gradient: Bright golden yellow -> Amber orange -> Hot neon pink
  const sunDiskGrad = ctx.createLinearGradient(sunX, sunY - sunRadius, sunX, sunY + sunRadius);
  sunDiskGrad.addColorStop(0, '#fef08a');   // Bright golden sun top
  sunDiskGrad.addColorStop(0.35, '#ff8c26'); // Amber orange
  sunDiskGrad.addColorStop(0.75, '#f43f5e'); // Neon pink
  sunDiskGrad.addColorStop(1, '#be185d');    // Deep magenta base
  ctx.fillStyle = sunDiskGrad;
  ctx.fillRect(sunX - sunRadius, sunY - sunRadius, sunRadius * 2, sunRadius * 2);

  // Cut horizontal transparent synthwave stripes across lower half of the sun
  // Stripes get progressively thicker toward the bottom (authentic 80s Outrun look)
  const numStripes = 6;
  ctx.fillStyle = '#22063b'; // Twilight sky color matching the backdrop behind the sun
  for (let s = 0; s < numStripes; s++) {
    const stripeH = 2.4 + s * 1.3;
    const stripeY = sunY - 2 + (s / (numStripes - 1)) * (sunRadius * 0.94);
    ctx.fillRect(sunX - sunRadius - 10, stripeY, sunRadius * 2 + 20, stripeH);
  }
  ctx.restore();

  // 3. Distant Wireframe Synthwave Mountain Horizon (slow horizontal parallax)
  const horizonY = height * 0.64;
  const mountScroll = (eng.bgScrollFar || 0) * 0.12;
  const mountPeriod = 320;
  const mountShift = (mountScroll % mountPeriod + mountPeriod) % mountPeriod;

  ctx.save();
  ctx.fillStyle = 'rgba(22, 4, 38, 0.85)';
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
  ctx.lineWidth = 1.0;
  for (let cycle = -1; cycle <= 2; cycle++) {
    const baseX = cycle * mountPeriod - mountShift;
    ctx.beginPath();
    ctx.moveTo(baseX - 20, horizonY);
    ctx.lineTo(baseX + 60, horizonY - 45);
    ctx.lineTo(baseX + 110, horizonY - 20);
    ctx.lineTo(baseX + 170, horizonY - 60);
    ctx.lineTo(baseX + 230, horizonY - 15);
    ctx.lineTo(baseX + 280, horizonY - 50);
    ctx.lineTo(baseX + 340, horizonY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Glowing horizon laser line
  ctx.strokeStyle = '#f43f5e';
  ctx.shadowColor = '#ff2a85';
  ctx.shadowBlur = 10;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(width, horizonY);
  ctx.stroke();
  ctx.restore();

  // 4. Lower 3D Perspective Synthwave Grid Floor
  // Perspective lines converge toward center horizon; horizontal lines scroll forward with walls
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, horizonY, width, height - horizonY - 20);
  ctx.clip();

  // Vanishing perspective rays radiating from center horizon
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.25)';
  ctx.lineWidth = 1.0;
  const numRays = 16;
  for (let r = 0; r <= numRays; r++) {
    const targetX = (width / numRays) * r;
    ctx.beginPath();
    ctx.moveTo(width / 2, horizonY);
    ctx.lineTo(targetX + (targetX - width / 2) * 2.2, height);
    ctx.stroke();
  }

  // Forward scrolling horizontal grid rungs
  const gridSpeed = (eng.bgScrollNear || 0) * 0.70;
  const rungs = 12;
  ctx.strokeStyle = 'rgba(251, 146, 60, 0.28)';
  for (let i = 0; i < rungs; i++) {
    const t = ((i + (gridSpeed % 30) / 30) / rungs) % 1;
    // Non-linear perspective spacing
    const y = horizonY + Math.pow(t, 2.2) * (height - horizonY - 20);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();

  // 5. Glowing Retro Star Bokeh / Synthwave Embers (No floating Tetris blocks)
  const loopWidth = 460;
  const wallScroll = (eng.bgScrollFar || 0) * 0.38;
  const embers = [
    { baseX: 160, baseY: 90, col: '#fef08a', sz: 3 },
    { baseX: 360, baseY: 120, col: '#fb923c', sz: 3.5 },
    { baseX: 80, baseY: 260, col: '#f43f5e', sz: 3 },
    { baseX: 350, baseY: 320, col: '#c084fc', sz: 4 },
    { baseX: 190, baseY: 480, col: '#fb923c', sz: 3 },
  ];
  ctx.save();
  for (let i = 0; i < embers.length; i++) {
    const em = embers[i];
    const x = ((em.baseX - wallScroll * 0.8) % loopWidth + loopWidth) % loopWidth - 20;
    const y = em.baseY + Math.sin(frames * 0.03 + i) * 3 + verticalOffset * 0.15;
    if (x >= -10 && x <= width + 10 && y >= 0 && y <= height - 20) {
      ctx.fillStyle = em.col;
      ctx.shadowColor = em.col;
      ctx.shadowBlur = 8;
      ctx.globalAlpha = 0.5 + 0.35 * Math.sin(frames * 0.05 + i);
      ctx.beginPath();
      ctx.arc(x, y, em.sz * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 7. Beveled Floor Bricks with Sunset Glow
  ctx.save();
  const nearScroll = (eng.bgScrollNear || 0) % 20;
  const brickSz = 20;
  const numBricks = Math.ceil(width / brickSz) + 2;
  for (let i = -1; i <= numBricks; i++) {
    const bx = i * brickSz - nearScroll;
    draw3DBeveledBrick(
      ctx,
      bx,
      height - 20,
      brickSz,
      20,
      2.5,
      '#1b0528',
      'rgba(244, 63, 94, 0.65)',
      'rgba(251, 146, 60, 0.40)',
      '#08010f',
      '#260738'
    );
  }
  // Floor glow aura
  const groundAura = ctx.createLinearGradient(0, height - 32, 0, height - 16);
  groundAura.addColorStop(0, 'rgba(244, 63, 94, 0)');
  groundAura.addColorStop(1, 'rgba(244, 63, 94, 0.30)');
  ctx.fillStyle = groundAura;
  ctx.fillRect(0, height - 32, width, 16);
  ctx.restore();
}

// ============================================================================
// THEME: DEEP COSMOS (Infinite Cosmic Starfield & Nebula)
// Appearance: Multi-layered twinkling cosmic stars, glowing stardust nebulas,
// and stellar crosshair flares. Absolutely ZERO floating Tetris blocks!
// Movement: Horizontal parallax flow synchronized with obstacle walls.
// ============================================================================
function renderDeepCosmosBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  _activeTheme: NeonTheme,
  verticalOffset: number,
  _hasImage = false
) {
  const frames = eng.frames || 0;

  // 1. Deep cosmic space void background
  const spaceGrad = ctx.createLinearGradient(0, 0, 0, height);
  spaceGrad.addColorStop(0, '#04030d');    // Deep midnight black-violet
  spaceGrad.addColorStop(0.4, '#09071c');  // Cosmic deep indigo
  spaceGrad.addColorStop(0.75, '#070514'); // Starless void
  spaceGrad.addColorStop(1, '#020108');    // Deep void ground
  ctx.fillStyle = spaceGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Glowing Nebula Dust Clouds (soft radial cosmic clouds drifting slowly with obstacles)
  const wallScroll = (eng.bgScrollFar || 0) * 0.35;
  const loopWidth = 480;

  ctx.save();
  // Violet nebula cloud (top-left)
  const n1X = ((140 - wallScroll * 0.18) % loopWidth + loopWidth) % loopWidth - 40;
  const n1Y = height * 0.30 + verticalOffset * 0.15;
  const neb1 = ctx.createRadialGradient(n1X, n1Y, 10, n1X, n1Y, 140);
  neb1.addColorStop(0, 'rgba(139, 92, 246, 0.18)');
  neb1.addColorStop(0.5, 'rgba(99, 102, 241, 0.08)');
  neb1.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = neb1;
  ctx.fillRect(0, 0, width, height);

  // Cyan stellar cloud (mid-right)
  const n2X = ((360 - wallScroll * 0.22) % loopWidth + loopWidth) % loopWidth - 40;
  const n2Y = height * 0.55 + verticalOffset * 0.15;
  const neb2 = ctx.createRadialGradient(n2X, n2Y, 15, n2X, n2Y, 160);
  neb2.addColorStop(0, 'rgba(6, 182, 212, 0.16)');
  neb2.addColorStop(0.5, 'rgba(56, 189, 248, 0.07)');
  neb2.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, width, height);

  // Magenta star nursery cloud (bottom-center)
  const n3X = ((240 - wallScroll * 0.15) % loopWidth + loopWidth) % loopWidth - 40;
  const n3Y = height * 0.72 + verticalOffset * 0.12;
  const neb3 = ctx.createRadialGradient(n3X, n3Y, 10, n3X, n3Y, 120);
  neb3.addColorStop(0, 'rgba(236, 72, 153, 0.12)');
  neb3.addColorStop(0.6, 'rgba(168, 85, 247, 0.05)');
  neb3.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = neb3;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // 3. Multi-layer Cosmic Starfield (Twinkling, crisp stars; NO BLOCKS!)
  // Layer 1: Distant faint pinpoint stars
  const distantStars = [
    { x: 30, y: 50, s: 1.2, c: '#e0e7ff' },
    { x: 95, y: 120, s: 1.0, c: '#c7d2fe' },
    { x: 160, y: 75, s: 1.4, c: '#ffffff' },
    { x: 230, y: 140, s: 1.0, c: '#a5b4fc' },
    { x: 310, y: 60, s: 1.3, c: '#bae6fd' },
    { x: 380, y: 110, s: 1.1, c: '#fbcfe8' },
    { x: 440, y: 80, s: 1.2, c: '#ffffff' },
    { x: 50, y: 220, s: 1.0, c: '#e0e7ff' },
    { x: 120, y: 280, s: 1.3, c: '#bae6fd' },
    { x: 195, y: 210, s: 1.1, c: '#ffffff' },
    { x: 275, y: 310, s: 1.2, c: '#fef08a' },
    { x: 350, y: 240, s: 1.0, c: '#c7d2fe' },
    { x: 420, y: 290, s: 1.4, c: '#ffffff' },
    { x: 70, y: 400, s: 1.2, c: '#e0e7ff' },
    { x: 150, y: 460, s: 1.0, c: '#bae6fd' },
    { x: 220, y: 420, s: 1.3, c: '#ffffff' },
    { x: 290, y: 480, s: 1.1, c: '#fbcfe8' },
    { x: 370, y: 430, s: 1.4, c: '#ffffff' },
    { x: 40, y: 560, s: 1.0, c: '#c7d2fe' },
    { x: 110, y: 620, s: 1.3, c: '#bae6fd' },
    { x: 180, y: 580, s: 1.1, c: '#ffffff' },
    { x: 260, y: 640, s: 1.4, c: '#fef08a' },
    { x: 340, y: 590, s: 1.0, c: '#e0e7ff' },
    { x: 410, y: 630, s: 1.2, c: '#ffffff' },
  ];

  ctx.save();
  for (let i = 0; i < distantStars.length; i++) {
    const st = distantStars[i];
    const x = ((st.x - wallScroll * 0.25) % loopWidth + loopWidth) % loopWidth - 20;
    const y = st.y + verticalOffset * 0.15;
    if (x >= -10 && x <= width + 10 && y >= 0 && y <= height - 20) {
      const twinkle = 0.35 + 0.45 * Math.sin(frames * 0.04 + i * 1.7);
      ctx.fillStyle = st.c;
      ctx.globalAlpha = twinkle;
      ctx.fillRect(x - st.s / 2, y - st.s / 2, st.s, st.s);
    }
  }
  ctx.restore();

  // Layer 2: Medium Sparkling Starlight Nodes with Cross Flares
  const brightStars = [
    { x: 80, y: 90, flare: 5.5, col: '#38bdf8' },
    { x: 260, y: 160, flare: 6.5, col: '#ffffff' },
    { x: 390, y: 220, flare: 5.0, col: '#facc15' },
    { x: 140, y: 350, flare: 6.0, col: '#c084fc' },
    { x: 320, y: 440, flare: 7.0, col: '#00f0ff' },
    { x: 75, y: 510, flare: 5.5, col: '#f43f5e' },
    { x: 230, y: 590, flare: 6.0, col: '#ffffff' },
    { x: 360, y: 610, flare: 5.0, col: '#34d399' },
  ];

  ctx.save();
  for (let i = 0; i < brightStars.length; i++) {
    const bs = brightStars[i];
    const x = ((bs.x - wallScroll * 0.45) % loopWidth + loopWidth) % loopWidth - 20;
    const y = bs.y + Math.sin(frames * 0.02 + i) * 3 + verticalOffset * 0.20;

    if (x >= -10 && x <= width + 10 && y >= 0 && y <= height - 20) {
      const pulse = 0.55 + 0.40 * Math.sin(frames * 0.06 + i * 2.1);
      ctx.strokeStyle = bs.col;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = bs.col;
      ctx.shadowBlur = 8;
      ctx.globalAlpha = pulse;

      // Center bright core
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Optical crosshair flare (+)
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x - bs.flare, y);
      ctx.lineTo(x + bs.flare, y);
      ctx.moveTo(x, y - bs.flare);
      ctx.lineTo(x, y + bs.flare);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 4. Subtle Constellation Lines connecting faint geometric stars
  ctx.save();
  const constellStars = [
    { x: 160, y: 80 },
    { x: 210, y: 110 },
    { x: 260, y: 95 },
    { x: 300, y: 130 },
  ];
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.20)';
  ctx.lineWidth = 0.7;
  ctx.setLineDash([2, 3]);
  ctx.beginPath();
  for (let i = 0; i < constellStars.length; i++) {
    const cs = constellStars[i];
    const x = ((cs.x - wallScroll * 0.25) % loopWidth + loopWidth) % loopWidth - 20;
    const y = cs.y + verticalOffset * 0.15;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 5. Solid Deep Cosmic Ground Bricks
  ctx.save();
  const nearScroll = (eng.bgScrollNear || 0) % 20;
  const brickSz = 20;
  const numBricks = Math.ceil(width / brickSz) + 2;
  for (let i = -1; i <= numBricks; i++) {
    const bx = i * brickSz - nearScroll;
    draw3DBeveledBrick(
      ctx,
      bx,
      height - 20,
      brickSz,
      20,
      2.5,
      '#070514',
      'rgba(147, 197, 253, 0.60)',
      'rgba(99, 102, 241, 0.40)',
      '#020106',
      '#0d0a22'
    );
  }
  // Starlight floor aura
  const groundAura = ctx.createLinearGradient(0, height - 30, 0, height - 18);
  groundAura.addColorStop(0, 'rgba(147, 197, 253, 0)');
  groundAura.addColorStop(1, 'rgba(99, 102, 241, 0.22)');
  ctx.fillStyle = groundAura;
  ctx.fillRect(0, height - 30, width, 12);
  ctx.restore();
}

// ============================================================================
// THEME: CYBER CITY (Night Skyscraper Skyline & Laser Horizon)
// Appearance: Multi-layered towering cyberpunk skyscraper silhouettes with glowing
// window matrices, rooftop blinking radio beacon antennas, and sweeping searchlights.
// Absolutely ZERO floating Tetris blocks!
// Movement: Horizontal parallax flow synchronized with obstacle walls.
// ============================================================================
function renderCyberCityBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  _activeTheme: NeonTheme,
  verticalOffset: number,
  _hasImage = false
) {
  const frames = eng.frames || 0;

  // 1. Cyberpunk night sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, '#040714');    // Dark navy zenith
  skyGrad.addColorStop(0.45, '#0a1329'); // Atmospheric city smog
  skyGrad.addColorStop(0.75, '#121b36'); // Neon horizon ambient glow
  skyGrad.addColorStop(1, '#050914');    // Ground darkness
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Horizon Neon Glow behind the skyline
  ctx.save();
  const cityGlow = ctx.createRadialGradient(
    width / 2,
    height * 0.65,
    30,
    width / 2,
    height * 0.65,
    width * 0.85
  );
  cityGlow.addColorStop(0, 'rgba(6, 182, 212, 0.18)');   // Cyan smog
  cityGlow.addColorStop(0.4, 'rgba(168, 85, 247, 0.10)'); // Violet smog
  cityGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = cityGlow;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // 2. Sweeping Searchlight Beams across the night clouds
  ctx.save();
  const searchAngle = Math.sin(frames * 0.015) * 0.45 - 0.2;
  const beamOriginX = width * 0.75;
  const beamOriginY = height * 0.70;
  ctx.translate(beamOriginX, beamOriginY);
  ctx.rotate(searchAngle);
  const beamGrad = ctx.createLinearGradient(0, 0, 0, -height);
  beamGrad.addColorStop(0, 'rgba(0, 240, 255, 0.22)');
  beamGrad.addColorStop(0.7, 'rgba(0, 240, 255, 0.04)');
  beamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(-45, -height);
  ctx.lineTo(45, -height);
  ctx.lineTo(10, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 3. Layer 1: Distant Cyber Skyline (Slow parallax, wallScroll * 0.14)
  const wallScroll = (eng.bgScrollFar || 0) * 0.35;
  const farSkyPeriod = 360;
  const farShift = (wallScroll * 0.40 % farSkyPeriod + farSkyPeriod) % farSkyPeriod;

  ctx.save();
  ctx.translate(0, verticalOffset * 0.12);
  for (let c = -1; c <= 2; c++) {
    const baseX = c * farSkyPeriod - farShift;
    const farTowers = [
      { x: baseX + 10, w: 42, h: 220, antenna: 25 },
      { x: baseX + 65, w: 34, h: 280, antenna: 35 },
      { x: baseX + 115, w: 50, h: 190, antenna: 20 },
      { x: baseX + 180, w: 38, h: 310, antenna: 40 },
      { x: baseX + 235, w: 46, h: 230, antenna: 25 },
      { x: baseX + 295, w: 52, h: 260, antenna: 30 },
    ];
    for (const tw of farTowers) {
      if (tw.x + tw.w < -20 || tw.x > width + 20) continue;
      const topY = height - tw.h - 20;

      // Tower silhouette
      ctx.fillStyle = '#081023';
      ctx.fillRect(tw.x, topY, tw.w, tw.h);

      // Fine edge highlight
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(tw.x, topY, tw.w, tw.h);

      // Antenna beacon
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.moveTo(tw.x + tw.w / 2, topY);
      ctx.lineTo(tw.x + tw.w / 2, topY - tw.antenna);
      ctx.stroke();

      // Blinking red warning light on antenna top
      const blink = (frames * 0.05 + tw.x) % 1 > 0.4 ? 1 : 0.2;
      ctx.fillStyle = '#f43f5e';
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 6;
      ctx.globalAlpha = blink;
      ctx.beginPath();
      ctx.arc(tw.x + tw.w / 2, topY - tw.antenna, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;

      // Distant micro-windows
      ctx.fillStyle = 'rgba(254, 240, 138, 0.12)';
      for (let wx = tw.x + 6; wx < tw.x + tw.w - 6; wx += 8) {
        for (let wy = topY + 15; wy < height - 35; wy += 14) {
          if ((wx + wy) % 3 === 0) {
            ctx.fillRect(wx, wy, 3, 5);
          }
        }
      }
    }
  }
  ctx.restore();

  // 4. Layer 2: Mid-ground Cyber Skyscraper Horizon (Parallax, wallScroll * 0.28)
  const midSkyPeriod = 420;
  const midShift = (wallScroll * 0.80 % midSkyPeriod + midSkyPeriod) % midSkyPeriod;

  ctx.save();
  ctx.translate(0, verticalOffset * 0.18);
  for (let c = -1; c <= 2; c++) {
    const baseX = c * midSkyPeriod - midShift;
    const midTowers = [
      { x: baseX + 25, w: 55, h: 180, neonColor: '#00f0ff' },
      { x: baseX + 100, w: 48, h: 240, neonColor: '#c084fc' },
      { x: baseX + 175, w: 60, h: 150, neonColor: '#34d399' },
      { x: baseX + 255, w: 52, h: 210, neonColor: '#facc15' },
      { x: baseX + 335, w: 65, h: 170, neonColor: '#00f0ff' },
    ];
    for (const tw of midTowers) {
      if (tw.x + tw.w < -20 || tw.x > width + 20) continue;
      const topY = height - tw.h - 20;

      // Dark foreground building body
      ctx.fillStyle = '#0b162f';
      ctx.fillRect(tw.x, topY, tw.w, tw.h);

      // Glowing vertical neon conduit line running down tower face
      ctx.strokeStyle = tw.neonColor;
      ctx.lineWidth = 1.2;
      ctx.shadowColor = tw.neonColor;
      ctx.shadowBlur = 8;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(tw.x + 8, topY);
      ctx.lineTo(tw.x + 8, height - 20);
      ctx.stroke();

      // Rooftop edge accent
      ctx.beginPath();
      ctx.moveTo(tw.x, topY);
      ctx.lineTo(tw.x + tw.w, topY);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;

      // Lit office windows
      for (let wx = tw.x + 16; wx < tw.x + tw.w - 8; wx += 9) {
        for (let wy = topY + 12; wy < height - 30; wy += 12) {
          const isLit = (wx * 7 + wy * 13) % 5 <= 2;
          if (isLit) {
            ctx.fillStyle = 'rgba(224, 242, 254, 0.22)';
            ctx.fillRect(wx, wy, 4, 5);
          }
        }
      }
    }
  }
  ctx.restore();

  // 5. Solid Cyber Highway Ground Bricks
  ctx.save();
  const nearScroll = (eng.bgScrollNear || 0) % 20;
  const brickSz = 20;
  const numBricks = Math.ceil(width / brickSz) + 2;
  for (let i = -1; i <= numBricks; i++) {
    const bx = i * brickSz - nearScroll;
    draw3DBeveledBrick(
      ctx,
      bx,
      height - 20,
      brickSz,
      20,
      2.5,
      '#081226',
      'rgba(0, 240, 255, 0.65)',
      'rgba(56, 189, 248, 0.40)',
      '#030712',
      '#0f2040'
    );
  }
  // Cyberpunk highway laser line
  ctx.strokeStyle = '#00f0ff';
  ctx.shadowColor = '#00f0ff';
  ctx.shadowBlur = 6;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, height - 20);
  ctx.lineTo(width, height - 20);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// THEME: CYBER TUNNEL 3D (Infinite 3D Wireframe Hexagonal Cyber Corridor)
// Appearance: True 3D perspective wireframe tunnel with receding depth rings,
// longitudinal laser guide rails, and core light bloom. Optimized for mobile screens.
// Absolutely ZERO floating Tetris blocks!
// Movement: Forward depth motion synchronized with obstacle progression.
// ============================================================================
function renderCyberTunnel3DBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  _activeTheme: NeonTheme,
  verticalOffset: number,
  _hasImage = false
) {
  const frames = eng.frames || 0;

  // 1. Deep 3D Cyberspace Void Gradient
  const tunnelGrad = ctx.createLinearGradient(0, 0, 0, height);
  tunnelGrad.addColorStop(0, '#020717');    // Deep midnight cyan-navy
  tunnelGrad.addColorStop(0.5, '#041530');  // Central corridor glow
  tunnelGrad.addColorStop(1, '#01050e');    // Floor shadow
  ctx.fillStyle = tunnelGrad;
  ctx.fillRect(0, 0, width, height);

  // Vanishing Point at screen center (stable, only follows obstacle wall gap elevation)
  const cx = width / 2;
  const cy = height * 0.48 + verticalOffset * 0.18;

  // 2. Central Core Light Bloom (atmospheric vanishing point glow)
  ctx.save();
  const coreBloom = ctx.createRadialGradient(cx, cy, 5, cx, cy, width * 0.70);
  coreBloom.addColorStop(0, 'rgba(0, 240, 255, 0.28)');   // Radiant cyan core
  coreBloom.addColorStop(0.35, 'rgba(168, 85, 247, 0.14)'); // Neon purple bloom
  coreBloom.addColorStop(0.75, 'rgba(14, 165, 233, 0.05)');
  coreBloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = coreBloom;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // 3. 3D Perspective Longitudinal Guide Rails (Tunnel corners & edges)
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
  ctx.lineWidth = 1.0;
  const railAngles = [
    [-40, -40], [width * 0.25, -40], [width * 0.5, -40], [width * 0.75, -40], [width + 40, -40],
    [-40, height + 40], [width * 0.25, height + 40], [width * 0.5, height + 40], [width * 0.75, height + 40], [width + 40, height + 40],
    [-40, height * 0.48], [width + 40, height * 0.48],
  ];

  for (const [rx, ry] of railAngles) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(rx, ry);
    ctx.stroke();
  }

  // Laser conduit dots racing forward along the rails towards camera
  const speed = (frames * 2.0 + (eng.bgScrollNear || 0) * 1.2) % 60;
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#00f0ff';
  ctx.shadowBlur = 8;
  for (let r = 0; r < railAngles.length; r++) {
    const [rx, ry] = railAngles[r];
    for (let d = 0; d < 3; d++) {
      const t = Math.pow(((speed + d * 20) % 60) / 60, 2.2);
      const dotX = cx + (rx - cx) * t;
      const dotY = cy + (ry - cy) * t;
      if (dotX >= -20 && dotX <= width + 20 && dotY >= -20 && dotY <= height + 20) {
        ctx.globalAlpha = t * 0.85;
        ctx.beginPath();
        ctx.arc(dotX, dotY, 1.2 + t * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();

  // 4. Receding 3D Perspective Wireframe Depth Rings
  // Rings rush forward towards the camera based on game progression
  const numRings = 7;
  const ringCycle = 90;
  const forwardOffset = (frames * 1.5 + (eng.bgScrollNear || 0) * 1.4) % ringCycle;

  ctx.save();
  for (let i = 0; i < numRings; i++) {
    const t = Math.pow(((i * (ringCycle / numRings) + forwardOffset) % ringCycle) / ringCycle, 2.4);
    if (t <= 0.05) continue;

    const rw = width * 1.35 * t;
    const rh = height * 1.35 * t;
    const rx = cx - rw / 2;
    const ry = cy - rh / 2;
    const ringAlpha = Math.min(0.65, t * 0.85);

    // Outer cyan wireframe
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 1.0 + t * 1.8;
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 4 + t * 8;
    ctx.globalAlpha = ringAlpha;
    ctx.strokeRect(rx, ry, rw, rh);

    // Inner purple chamfer accent
    if (t > 0.3) {
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 0.8;
      ctx.shadowColor = '#c084fc';
      ctx.shadowBlur = 6;
      ctx.globalAlpha = ringAlpha * 0.55;
      const inset = 6 * t;
      ctx.strokeRect(rx + inset, ry + inset, rw - inset * 2, rh - inset * 2);

      // Corner junction nodes
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 6;
      ctx.globalAlpha = ringAlpha;
      const nodeSz = 2.5 * t;
      ctx.fillRect(rx - nodeSz / 2, ry - nodeSz / 2, nodeSz, nodeSz);
      ctx.fillRect(rx + rw - nodeSz / 2, ry - nodeSz / 2, nodeSz, nodeSz);
      ctx.fillRect(rx - nodeSz / 2, ry + rh - nodeSz / 2, nodeSz, nodeSz);
      ctx.fillRect(rx + rw - nodeSz / 2, ry + rh - nodeSz / 2, nodeSz, nodeSz);
    }
  }
  ctx.restore();

  // 5. Solid Tunnel Ground Bricks
  ctx.save();
  const nearScroll = (eng.bgScrollNear || 0) % 20;
  const brickSz = 20;
  const numBricks = Math.ceil(width / brickSz) + 2;
  for (let i = -1; i <= numBricks; i++) {
    const bx = i * brickSz - nearScroll;
    draw3DBeveledBrick(
      ctx,
      bx,
      height - 20,
      brickSz,
      20,
      2.5,
      '#051833',
      'rgba(0, 240, 255, 0.70)',
      'rgba(168, 85, 247, 0.45)',
      '#010712',
      '#082752'
    );
  }
  // Tunnel floor guidance laser
  ctx.strokeStyle = '#00f0ff';
  ctx.shadowColor = '#00f0ff';
  ctx.shadowBlur = 8;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, height - 20);
  ctx.lineTo(width, height - 20);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// THEME: NEON HIGHWAY 3D (3D Perspective Cyber Highway & Mountain Terrain)
// Appearance: Infinite 3D retro neon highway grid converging into a glowing horizon,
// flanked by 3D wireframe mountains and soaring vertical laser beacons.
// Absolutely ZERO floating Tetris blocks!
// Movement: Horizontal parallax mountains and forward-moving 3D perspective road.
// ============================================================================
function renderNeonHighway3DBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  _activeTheme: NeonTheme,
  verticalOffset: number,
  _hasImage = false
) {
  // 1. Cosmic Twilight Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, '#110324');    // Cosmic twilight deep violet
  skyGrad.addColorStop(0.35, '#2b0645'); // Magenta nebula tint
  skyGrad.addColorStop(0.52, '#601053'); // Horizon atmospheric dusk
  skyGrad.addColorStop(1, '#0c0116');    // Ground shadow
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  const horizonY = height * 0.52;

  // 2. Horizon Laser Light Pillars projecting upward into the cosmos
  ctx.save();
  const pillars = [
    { x: width * 0.18, w: 10, col: 'rgba(244, 63, 94, 0.40)' },
    { x: width * 0.35, w: 14, col: 'rgba(0, 240, 255, 0.45)' },
    { x: width * 0.50, w: 22, col: 'rgba(251, 146, 60, 0.55)' }, // Central main beam
    { x: width * 0.65, w: 14, col: 'rgba(0, 240, 255, 0.45)' },
    { x: width * 0.82, w: 10, col: 'rgba(192, 132, 252, 0.40)' },
  ];
  for (const pil of pillars) {
    const pilGrad = ctx.createLinearGradient(pil.x, horizonY, pil.x, 0);
    pilGrad.addColorStop(0, pil.col);
    pilGrad.addColorStop(0.7, 'rgba(255, 255, 255, 0.08)');
    pilGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = pilGrad;
    ctx.fillRect(pil.x - pil.w / 2, 0, pil.w, horizonY);
  }

  // Horizon atmospheric glow aura
  const horizBloom = ctx.createRadialGradient(
    width / 2,
    horizonY,
    10,
    width / 2,
    horizonY,
    width * 0.75
  );
  horizBloom.addColorStop(0, 'rgba(251, 146, 60, 0.35)');  // Golden amber core
  horizBloom.addColorStop(0.4, 'rgba(244, 63, 94, 0.22)'); // Neon pink halo
  horizBloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = horizBloom;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // 3. 3D Wireframe Mountains (Flanking the highway, scrolling with wall parallax)
  const mountScroll = (eng.bgScrollFar || 0) * 0.16;
  const mountPeriod = 360;
  const mountShift = (mountScroll % mountPeriod + mountPeriod) % mountPeriod;

  ctx.save();
  ctx.translate(0, verticalOffset * 0.12);
  ctx.fillStyle = 'rgba(18, 3, 34, 0.90)';
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
  ctx.lineWidth = 1.0;

  for (let c = -1; c <= 2; c++) {
    const baseX = c * mountPeriod - mountShift;

    // Mountain silhouettes with 3D internal wireframe ribs
    const peaks = [
      { x: baseX, y: horizonY, px: baseX + 50, py: horizonY - 55, ex: baseX + 110 },
      { x: baseX + 90, y: horizonY, px: baseX + 160, py: horizonY - 75, ex: baseX + 230 },
      { x: baseX + 210, y: horizonY, px: baseX + 270, py: horizonY - 50, ex: baseX + 330 },
      { x: baseX + 310, y: horizonY, px: baseX + 360, py: horizonY - 65, ex: baseX + 420 },
    ];

    for (const pk of peaks) {
      ctx.beginPath();
      ctx.moveTo(pk.x, horizonY);
      ctx.lineTo(pk.px, pk.py);
      ctx.lineTo(pk.ex, horizonY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Internal 3D ridge line
      ctx.beginPath();
      ctx.moveTo(pk.px, pk.py);
      ctx.lineTo(pk.px - 5, horizonY);
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.35)';
      ctx.stroke();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
    }
  }

  // Glowing horizon laser line
  ctx.strokeStyle = '#ff3b81';
  ctx.shadowColor = '#ff3b81';
  ctx.shadowBlur = 10;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(width, horizonY);
  ctx.stroke();
  ctx.restore();

  // 4. 3D Perspective Grid Highway Plane
  // Converges at (width / 2, horizonY) and stretches down to screen bottom
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, horizonY, width, height - horizonY - 20);
  ctx.clip();

  // Radiating 3D perspective road lines from center vanishing point (uniform magenta grid, no blue or yellow neon lines)
  const cx = width / 2;
  const numLanes = 16;
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.28)';
  ctx.lineWidth = 0.9;
  for (let l = 0; l <= numLanes; l++) {
    const targetX = (width / numLanes) * l;
    ctx.beginPath();
    ctx.moveTo(cx, horizonY);
    ctx.lineTo(targetX + (targetX - cx) * 2.5, height);
    ctx.stroke();
  }

  // Forward-scrolling 3D horizontal road rungs
  const highwaySpeed = (eng.bgScrollNear || 0) * 0.85;
  const numRungs = 14;
  for (let i = 0; i < numRungs; i++) {
    const t = ((i + (highwaySpeed % 24) / 24) / numRungs) % 1;
    // Logarithmic 3D depth perspective formula
    const y = horizonY + Math.pow(t, 2.5) * (height - horizonY - 20);
    const alpha = Math.min(0.70, t * 0.85);

    ctx.strokeStyle = t > 0.6 ? '#f43f5e' : 'rgba(251, 146, 60, 0.45)';
    ctx.lineWidth = 0.8 + t * 1.4;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();

  // 5. Solid Highway Curb Bricks
  ctx.save();
  const nearScroll = (eng.bgScrollNear || 0) % 20;
  const brickSz = 20;
  const numBricks = Math.ceil(width / brickSz) + 2;
  for (let i = -1; i <= numBricks; i++) {
    const bx = i * brickSz - nearScroll;
    draw3DBeveledBrick(
      ctx,
      bx,
      height - 20,
      brickSz,
      20,
      2.5,
      '#180529',
      'rgba(244, 63, 94, 0.75)',
      'rgba(251, 146, 60, 0.45)',
      '#08010f',
      '#24073d'
    );
  }
  // Highway bottom edge neon curb
  ctx.strokeStyle = '#f43f5e';
  ctx.shadowColor = '#f43f5e';
  ctx.shadowBlur = 8;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, height - 20);
  ctx.lineTo(width, height - 20);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// 2. THEME: MINIMAL TETRIS (Clean dark backdrop with parallax Tetris pipes & walls)
// ============================================================================
function renderMinimalTetrisBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  activeTheme: NeonTheme,
  verticalOffset: number,
  hasImage = false
) {
  if (!hasImage) {
    const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
    baseGrad.addColorStop(0, '#050a16');
    baseGrad.addColorStop(0.5, '#030610');
    baseGrad.addColorStop(1, '#010308');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.save();
  const centerGlow = ctx.createRadialGradient(
    width / 2,
    height / 2 + verticalOffset * 0.3,
    40,
    width / 2,
    height / 2 + verticalOffset * 0.3,
    width * 0.75
  );
  centerGlow.addColorStop(0, 'rgba(14, 28, 54, 0.15)');
  centerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = centerGlow;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // Faint procedural micro-grid
  renderProceduralNeonGrid(ctx, width, height, eng, activeTheme, verticalOffset, 0.45);

  // Clean flat 2D Tetris pipes and silhouette towers scrolling horizontally (no floating blocks)
  renderParallaxTetrisPipesAndWalls(ctx, width, height, eng, activeTheme, verticalOffset, 'minimal');

  // Aerodynamic horizontal flight speedlines
  renderHorizontalFlightSpeedlines(ctx, width, height, eng, activeTheme);
}

// ============================================================================
// 3. THEME: ARCADE CYBERPUNK (Neon matrix environment & digital rain)
// ============================================================================
function renderArcadeCyberpunkBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  activeTheme: NeonTheme,
  verticalOffset: number,
  hasImage = false
) {
  const frames = eng.frames || 0;

  if (!hasImage) {
    const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
    baseGrad.addColorStop(0, '#0f051c');
    baseGrad.addColorStop(0.4, '#090314');
    baseGrad.addColorStop(0.85, '#05020c');
    baseGrad.addColorStop(1, '#020107');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.save();
  const leftNeon = ctx.createRadialGradient(20, height * 0.4, 20, 20, height * 0.4, 180);
  leftNeon.addColorStop(0, 'rgba(244, 63, 94, 0.18)');
  leftNeon.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = leftNeon;
  ctx.fillRect(0, 0, width, height);

  const rightNeon = ctx.createRadialGradient(width - 20, height * 0.4, 20, width - 20, height * 0.4, 180);
  rightNeon.addColorStop(0, 'rgba(0, 240, 255, 0.18)');
  rightNeon.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = rightNeon;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // Left & Right Arcade Cabinets (subtly synced with vertical parallax)
  ctx.save();
  ctx.translate(0, verticalOffset * 0.4);

  ctx.fillStyle = '#06030c';
  ctx.beginPath();
  ctx.moveTo(0, 140);
  ctx.lineTo(45, 180);
  ctx.lineTo(45, 540);
  ctx.lineTo(55, 580);
  ctx.lineTo(55, height + 40);
  ctx.lineTo(0, height + 40);
  ctx.closePath();
  ctx.fill();

  ctx.shadowColor = '#f43f5e';
  ctx.shadowBlur = 10;
  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.65;
  ctx.stroke();

  ctx.fillStyle = '#06030c';
  ctx.beginPath();
  ctx.moveTo(width, 140);
  ctx.lineTo(width - 45, 180);
  ctx.lineTo(width - 45, 540);
  ctx.lineTo(width - 55, 580);
  ctx.lineTo(width - 55, height + 40);
  ctx.lineTo(width, height + 40);
  ctx.closePath();
  ctx.fill();

  ctx.shadowColor = '#00f0ff';
  ctx.shadowBlur = 10;
  ctx.strokeStyle = '#00f0ff';
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.65;
  ctx.stroke();
  ctx.restore();

  // Central Matrix Grid (smoothly scrolling with horizontal flow)
  ctx.save();
  const gridLeft = 55;
  const gridRight = width - 55;
  const gridWidth = gridRight - gridLeft;
  const cellSize = 22;
  const cols = Math.floor(gridWidth / cellSize);

  ctx.fillStyle = 'rgba(7, 4, 18, 0.7)';
  ctx.fillRect(gridLeft, 10, gridWidth, height - 30);

  ctx.strokeStyle = 'rgba(0, 240, 255, 0.09)';
  ctx.lineWidth = 0.8;
  for (let c = 0; c <= cols; c++) {
    const x = gridLeft + c * cellSize;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height - 20);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(192, 132, 252, 0.09)';
  const rows = Math.floor((height + 40) / cellSize);
  for (let r = 0; r <= rows; r++) {
    const y = r * cellSize;
    if (y >= 10 && y <= height - 20) {
      ctx.beginPath();
      ctx.moveTo(gridLeft, y);
      ctx.lineTo(gridRight, y);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Parallax Arcade Tetris Pipes & Walls scrolling horizontally from right to left
  renderParallaxTetrisPipesAndWalls(ctx, width, height, eng, activeTheme, verticalOffset, 'arcade');

  // Aerodynamic horizontal flight speedlines
  renderHorizontalFlightSpeedlines(ctx, width, height, eng, activeTheme);
}

// ============================================================================
// 4. THEME: GLASS 3D (3D Translucent Glass Tetris Architecture & Parallax Pipes)
// ============================================================================
function renderGlass3DBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  activeTheme: NeonTheme,
  verticalOffset: number,
  hasImage = false
) {
  const frames = eng.frames || 0;

  if (!hasImage) {
    const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
    baseGrad.addColorStop(0, '#040816');
    baseGrad.addColorStop(0.5, '#02050e');
    baseGrad.addColorStop(1, '#010208');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // Distant glowing skyscrapers
  ctx.save();
  ctx.translate(0, verticalOffset * 0.25);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.04)';
  const buildings = [
    { x: 30, y: 120, w: 90, h: 220 },
    { x: 190, y: 60, w: 105, h: 280 },
    { x: 310, y: 150, w: 80, h: 240 },
    { x: 140, y: 350, w: 120, h: 260 },
  ];
  for (const b of buildings) {
    const winSize = 4;
    const gap = 4;
    for (let wx = b.x; wx < b.x + b.w; wx += winSize + gap) {
      for (let wy = b.y; wy < b.y + b.h; wy += winSize + gap) {
        if ((wx + wy) % 7 === 0) {
          ctx.fillRect(wx, wy, winSize, winSize);
        }
      }
    }
  }
  ctx.restore();

  // Floating Bokeh Dots in distant depth
  ctx.save();
  const bokehDots: Array<[number, number, number, string, number, number]> = [
    [50, 70, 2, '#38bdf8', 0.5, 0],
    [90, 180, 2.5, '#facc15', 0.4, 1],
    [150, 90, 1.5, '#ffffff', 0.6, 2],
    [240, 130, 2, '#c084fc', 0.45, 3],
    [310, 75, 1.5, '#38bdf8', 0.5, 4],
    [370, 160, 2.5, '#f43f5e', 0.4, 5],
    [70, 270, 2, '#34d399', 0.4, 6],
    [130, 310, 1.5, '#ffffff', 0.6, 7],
    [220, 260, 2, '#00f0ff', 0.5, 8],
    [290, 310, 2.5, '#fb923c', 0.45, 9],
    [60, 420, 1.5, '#c084fc', 0.5, 10],
    [160, 460, 2, '#facc15', 0.4, 11],
    [270, 440, 2, '#34d399', 0.5, 12],
    [350, 380, 1.5, '#38bdf8', 0.55, 13],
    [200, 520, 2, '#ffffff', 0.45, 14],
  ];
  for (const [bx, by, br, bcol, balp, bidx] of bokehDots) {
    const floatY = by + Math.sin(frames * 0.03 + bidx) * 6 + verticalOffset * 0.5;
    ctx.shadowColor = bcol;
    ctx.shadowBlur = 6;
    ctx.fillStyle = bcol;
    ctx.globalAlpha = balp;
    ctx.beginPath();
    ctx.arc(bx, floatY, br, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Procedural neon grid
  renderProceduralNeonGrid(ctx, width, height, eng, activeTheme, verticalOffset, 0.5);

  // Parallax 3D Glass Tetris Pipes and Walls (scrolling horizontally from right to left)
  renderParallaxTetrisPipesAndWalls(ctx, width, height, eng, activeTheme, verticalOffset, 'glass');

  // Aerodynamic horizontal flight speedlines
  renderHorizontalFlightSpeedlines(ctx, width, height, eng, activeTheme);
}

// ============================================================================
// 5. THEME: TETRIS WALL 3D (DEFAULT - Solid 3D Beveled Tetris Brick Masonry)
// Procedural neon grid, 3D masonry pillars, streaming laser seams & falling particles
// ============================================================================
function renderTetrisWall3DBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  activeTheme: NeonTheme,
  verticalOffset: number,
  hasImage = false
) {
  // 1. Deep Atmospheric Cyber Foundation matching user screenshot
  if (!hasImage) {
    const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
    baseGrad.addColorStop(0, '#050c18');
    baseGrad.addColorStop(0.4, '#030712');
    baseGrad.addColorStop(0.85, '#02050c');
    baseGrad.addColorStop(1, '#010206');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // 2. Ambient subtle atmospheric glow around playfield
  ctx.save();
  const wallGlow = ctx.createRadialGradient(
    width / 2,
    height * 0.45 + verticalOffset * 0.25,
    30,
    width / 2,
    height * 0.45 + verticalOffset * 0.25,
    width * 0.85
  );
  wallGlow.addColorStop(0, `${activeTheme.primaryGlow}14`);
  wallGlow.addColorStop(0.6, `${activeTheme.secondaryGlow}06`);
  wallGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = wallGlow;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // 3. Stable procedural cyber grid (no downward movement, moves horizontally with Tetris walls)
  renderProceduralNeonGrid(ctx, width, height, eng, activeTheme, verticalOffset, 1.0);

  // 4. Authentic floating wireframe Tetris blocks, diamond bokeh particles & floor bricks from screenshot (NO PIPES!)
  renderScreenshotFloatingTetrisBlocks(ctx, width, height, eng, activeTheme, verticalOffset);
}

// ============================================================================
// 6. THEME: TETRIS MATRIX 3D (3D Tetris Depth Corridor & Parallax Pipes)
// Infinite neon matrix depth tunnel with parallax Tetris pipes and walls
// Completely follows the obstacle wall flow (NO birds or floating blocks)
// ============================================================================
function renderTetrisMatrix3DBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  activeTheme: NeonTheme,
  verticalOffset: number,
  hasImage = false
) {
  const frames = eng.frames || 0;

  // 1. Deep 3D Matrix Midnight Foundation
  if (!hasImage) {
    const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
    baseGrad.addColorStop(0, '#0f051d');
    baseGrad.addColorStop(0.35, '#080312');
    baseGrad.addColorStop(0.7, '#04010a');
    baseGrad.addColorStop(1, '#020006');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // 2. Ambient perspective corridor blooms
  ctx.save();
  const tunnelCenterY = height / 2 + verticalOffset * 0.4;
  const corridorGlow = ctx.createRadialGradient(
    width / 2,
    tunnelCenterY,
    15,
    width / 2,
    tunnelCenterY,
    width * 0.75
  );
  corridorGlow.addColorStop(0, 'rgba(192, 132, 252, 0.18)');
  corridorGlow.addColorStop(0.5, 'rgba(0, 240, 255, 0.08)');
  corridorGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = corridorGlow;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // 3. 3D Perspective Convergence Wireframe Lines (Tunnel looking into depth)
  ctx.save();
  ctx.strokeStyle = activeTheme.primaryGlow || '#a855f7';
  ctx.lineWidth = 0.85;
  ctx.globalAlpha = 0.14;
  const cx = width / 2;
  const cy = height / 2 + verticalOffset * 0.5;

  const tunnelAngles = [
    [-40, -40], [width / 2, -40], [width + 40, -40],
    [-40, height + 40], [width / 2, height + 40], [width + 40, height + 40],
    [-40, height / 2], [width + 40, height / 2]
  ];
  for (const [tx, ty] of tunnelAngles) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
  }

  // Expanding depth rings moving forward as walls approach
  const ringStep = 45;
  const ringProgress = (frames * 1.2) % ringStep;
  for (let r = ringProgress; r < 320; r += ringStep) {
    const ringAlpha = Math.max(0, 0.22 * (1 - r / 340));
    ctx.strokeStyle = activeTheme.secondaryGlow || '#00f0ff';
    ctx.globalAlpha = ringAlpha;
    ctx.strokeRect(cx - r * 0.6, cy - r * 0.9, r * 1.2, r * 1.8);
  }
  ctx.restore();

  // 4. Parallax 3D Tetris Matrix Pipes & Walls scrolling horizontally from right to left
  renderParallaxTetrisPipesAndWalls(ctx, width, height, eng, activeTheme, verticalOffset, 'matrix');

  // 5. Aerodynamic horizontal flight speedlines
  renderHorizontalFlightSpeedlines(ctx, width, height, eng, activeTheme);
}

// ============================================================================
// 7. THEME: FLOATING TETRIS 3D (Pure Volumetric 3D Floating Blocks — NO NEON LINES)
// Solid matte-satin 3D extruded Tetrominoes floating in three parallax depth
// planes with soft directional studio lighting & shadows. Zero grid lines,
// zero wireframes, zero laser streaks.
// ============================================================================

interface Studio3DBlockMaterial {
  front: string;
  inner: string;
  sideLit: string;
  sideMid: string;
  sideDark: string;
}

const STUDIO_3D_MATERIALS: Record<TetrominoShape, Studio3DBlockMaterial> = {
  I: {
    front: '#1e6b8c',
    inner: '#247ba0',
    sideLit: '#2c8ab0',
    sideMid: '#144d66',
    sideDark: '#0b2d3d',
  },
  O: {
    front: '#b5841b',
    inner: '#c79222',
    sideLit: '#d6a12e',
    sideMid: '#825d10',
    sideDark: '#4d3608',
  },
  T: {
    front: '#63399c',
    inner: '#7143b0',
    sideLit: '#8252c4',
    sideMid: '#452570',
    sideDark: '#281442',
  },
  L: {
    front: '#b8531c',
    inner: '#cc5e22',
    sideLit: '#db6e30',
    sideMid: '#823810',
    sideDark: '#4d1f07',
  },
  J: {
    front: '#245299',
    inner: '#2b5fad',
    sideLit: '#386fc2',
    sideMid: '#18386b',
    sideDark: '#0d2040',
  },
  S: {
    front: '#1b7a58',
    inner: '#218c66',
    sideLit: '#2ba177',
    sideMid: '#11523a',
    sideDark: '#092e20',
  },
  Z: {
    front: '#a32944',
    inner: '#b8304e',
    sideLit: '#c93c5b',
    sideMid: '#70192d',
    sideDark: '#420d19',
  },
};

interface Floating3DTetrominoSpec {
  shape: TetrominoShape;
  baseX: number;
  baseY: number;
  cellSize: number;
  depth: number;
  baseRot: number;
  rotSpeed: number;
  bobAmp: number;
  bobSpeed: number;
  phase: number;
  layer: 0 | 1 | 2; // 0 = far, 1 = mid, 2 = near-mid
}

const FLOATING_3D_TETRIS_FIELD: Floating3DTetrominoSpec[] = [
  // Layer 0: Far 3D background depth (small, slow parallax, misty)
  { shape: 'T', baseX: 45, baseY: 88, cellSize: 11, depth: 6.5, baseRot: 0.35, rotSpeed: 0.0022, bobAmp: 6, bobSpeed: 0.016, phase: 0.4, layer: 0 },
  { shape: 'I', baseX: 165, baseY: 165, cellSize: 10.5, depth: 6, baseRot: -0.45, rotSpeed: -0.0018, bobAmp: 5, bobSpeed: 0.014, phase: 1.7, layer: 0 },
  { shape: 'L', baseX: 295, baseY: 75, cellSize: 11.5, depth: 6.5, baseRot: 0.85, rotSpeed: 0.0025, bobAmp: 6, bobSpeed: 0.015, phase: 2.9, layer: 0 },
  { shape: 'Z', baseX: 425, baseY: 195, cellSize: 11, depth: 6.5, baseRot: -0.25, rotSpeed: 0.0020, bobAmp: 5.5, bobSpeed: 0.017, phase: 4.1, layer: 0 },
  { shape: 'O', baseX: 95, baseY: 395, cellSize: 11.5, depth: 6.5, baseRot: 0.20, rotSpeed: -0.0021, bobAmp: 6, bobSpeed: 0.015, phase: 5.2, layer: 0 },
  { shape: 'S', baseX: 255, baseY: 475, cellSize: 11, depth: 6, baseRot: 1.05, rotSpeed: 0.0019, bobAmp: 5, bobSpeed: 0.016, phase: 3.4, layer: 0 },
  { shape: 'J', baseX: 485, baseY: 430, cellSize: 11.5, depth: 6.5, baseRot: -0.70, rotSpeed: -0.0023, bobAmp: 6, bobSpeed: 0.014, phase: 0.9, layer: 0 },

  // Layer 1: Mid 3D depth (medium sculpted blocks, balanced parallax)
  { shape: 'L', baseX: 85, baseY: 235, cellSize: 15.5, depth: 10, baseRot: -0.35, rotSpeed: 0.0031, bobAmp: 8.5, bobSpeed: 0.020, phase: 1.1, layer: 1 },
  { shape: 'T', baseX: 225, baseY: 295, cellSize: 16, depth: 10.5, baseRot: 0.55, rotSpeed: -0.0028, bobAmp: 9, bobSpeed: 0.019, phase: 2.4, layer: 1 },
  { shape: 'S', baseX: 365, baseY: 135, cellSize: 15.5, depth: 10, baseRot: 0.25, rotSpeed: 0.0026, bobAmp: 8, bobSpeed: 0.021, phase: 3.8, layer: 1 },
  { shape: 'J', baseX: 505, baseY: 310, cellSize: 16, depth: 10.5, baseRot: -0.60, rotSpeed: -0.0030, bobAmp: 8.5, bobSpeed: 0.018, phase: 4.7, layer: 1 },
  { shape: 'O', baseX: 155, baseY: 545, cellSize: 16.5, depth: 10.5, baseRot: 0.40, rotSpeed: 0.0024, bobAmp: 7.5, bobSpeed: 0.020, phase: 0.6, layer: 1 },
  { shape: 'Z', baseX: 335, baseY: 385, cellSize: 15.5, depth: 10, baseRot: -0.80, rotSpeed: 0.0029, bobAmp: 8.5, bobSpeed: 0.022, phase: 5.8, layer: 1 },
  { shape: 'I', baseX: 455, baseY: 545, cellSize: 15, depth: 9.5, baseRot: 0.30, rotSpeed: -0.0025, bobAmp: 8, bobSpeed: 0.019, phase: 2.0, layer: 1 },

  // Layer 2: Near-Mid Hero 3D sculptural blocks (rich 3D bevels & extruded depth)
  { shape: 'T', baseX: 30, baseY: 120, cellSize: 21, depth: 14, baseRot: -0.28, rotSpeed: 0.0034, bobAmp: 11, bobSpeed: 0.023, phase: 0.3, layer: 2 },
  { shape: 'J', baseX: 195, baseY: 72, cellSize: 20, depth: 13.5, baseRot: 0.68, rotSpeed: -0.0032, bobAmp: 10, bobSpeed: 0.022, phase: 2.1, layer: 2 },
  { shape: 'L', baseX: 410, baseY: 255, cellSize: 21.5, depth: 14.5, baseRot: 0.42, rotSpeed: 0.0030, bobAmp: 11.5, bobSpeed: 0.024, phase: 3.5, layer: 2 },
  { shape: 'S', baseX: 60, baseY: 485, cellSize: 21, depth: 14, baseRot: -0.52, rotSpeed: -0.0035, bobAmp: 10.5, bobSpeed: 0.021, phase: 4.9, layer: 2 },
  { shape: 'Z', baseX: 290, baseY: 565, cellSize: 20.5, depth: 13.5, baseRot: 0.22, rotSpeed: 0.0028, bobAmp: 10, bobSpeed: 0.023, phase: 1.5, layer: 2 },
];

/**
 * Draws a solid, matte-satin sculpted 3D Tetromino with true Painter's-algorithm
 * hidden-surface ordering, perspective side extrusion, directional studio shading,
 * and soft ambient shadow — strictly ZERO neon lines or wireframes.
 */
function drawSculpted3DTetromino(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  shapeKey: TetrominoShape,
  cellSize: number,
  depth: number,
  theta: number,
  alpha: number,
  screenCenterX: number,
  screenCenterY: number
) {
  const shape = SHAPES[shapeKey];
  const mat = STUDIO_3D_MATERIALS[shapeKey];
  if (!shape || !mat) return;

  let minX = 4, maxX = 0, minY = 4, maxY = 0;
  for (const [gx, gy] of shape.cells) {
    if (gx < minX) minX = gx;
    if (gx > maxX) maxX = gx;
    if (gy < minY) minY = gy;
    if (gy > maxY) maxY = gy;
  }
  const midGridX = (minX + maxX) * 0.5;
  const midGridY = (minY + maxY) * 0.5;

  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  // Subtle spatial perspective + oblique studio 3D extrusion vector (pointing down-right into depth)
  const extX = depth * 0.66 + (cx - screenCenterX) * 0.022;
  const extY = depth * 0.78 + (cy - screenCenterY) * 0.018;

  // Studio key-light direction coming from upper-left
  const lightX = -0.62;
  const lightY = -0.78;

  const half = (cellSize - 0.7) * 0.5;
  const ux = cosT * half;
  const uy = sinT * half;
  const vx = -sinT * half;
  const vy = cosT * half;

  const inHalf = half * 0.66;
  const iux = cosT * inHalf;
  const iuy = sinT * inHalf;
  const ivx = -sinT * inHalf;
  const ivy = cosT * inHalf;

  // Outward 2D normals of the 4 rotated cube edges (Top, Right, Bottom, Left)
  const normals = [
    { nx: sinT, ny: -cosT },
    { nx: cosT, ny: sinT },
    { nx: -sinT, ny: cosT },
    { nx: -cosT, ny: -sinT },
  ];

  // Transform cells and sort ascending along extrusion vector for exact Painter's order
  const transformedCells = shape.cells.map(([gx, gy]) => {
    const lx = (gx - midGridX) * cellSize;
    const ly = (gy - midGridY) * cellSize;
    const scx = cx + lx * cosT - ly * sinT;
    const scy = cy + lx * sinT + ly * cosT;
    return {
      scx,
      scy,
      order: scx * extX + scy * extY,
    };
  });
  transformedCells.sort((a, b) => a.order - b.order);

  ctx.save();

  // 1. Soft Ambient 3D Drop Shadow behind the floating piece (No neon colors)
  ctx.fillStyle = 'rgba(2, 4, 12, 0.38)';
  ctx.globalAlpha = alpha;
  const shOffX = extX * 1.28;
  const shOffY = extY * 1.28;
  for (const cell of transformedCells) {
    const sx = cell.scx + shOffX;
    const sy = cell.scy + shOffY;
    ctx.beginPath();
    ctx.moveTo(sx - ux - vx, sy - uy - vy);
    ctx.lineTo(sx + ux - vx, sy + uy - vy);
    ctx.lineTo(sx + ux + vx, sy + uy + vy);
    ctx.lineTo(sx - ux + vx, sy - uy + vy);
    ctx.closePath();
    ctx.fill();
  }

  // 2. Render each 3D unit cube in exact back-to-front Painter's order
  for (const cell of transformedCells) {
    const { scx, scy } = cell;
    const corners = [
      { x: scx - ux - vx, y: scy - uy - vy }, // P0: top-left
      { x: scx + ux - vx, y: scy + uy - vy }, // P1: top-right
      { x: scx + ux + vx, y: scy + uy + vy }, // P2: bottom-right
      { x: scx - ux + vx, y: scy - uy + vy }, // P3: bottom-left
    ];

    // 2A. Visible 3D Extruded Side Faces
    for (let e = 0; e < 4; e++) {
      const n = normals[e];
      const vis = n.nx * extX + n.ny * extY;
      if (vis <= 0.01) continue;

      const pA = corners[e];
      const pB = corners[(e + 1) % 4];
      const lightDot = n.nx * lightX + n.ny * lightY;

      ctx.fillStyle = lightDot > 0.15 ? mat.sideLit : lightDot > -0.35 ? mat.sideMid : mat.sideDark;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.lineTo(pB.x + extX, pB.y + extY);
      ctx.lineTo(pA.x + extX, pA.y + extY);
      ctx.closePath();
      ctx.fill();
    }

    // 2B. Solid Matte-Satin Front Face
    ctx.fillStyle = mat.front;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    ctx.lineTo(corners[1].x, corners[1].y);
    ctx.lineTo(corners[2].x, corners[2].y);
    ctx.lineTo(corners[3].x, corners[3].y);
    ctx.closePath();
    ctx.fill();

    // 2C. Directional 3D Bevel Facets on Front Face (Pure shading, zero neon lines)
    const innerCorners = [
      { x: scx - iux - ivx, y: scy - iuy - ivy },
      { x: scx + iux - ivx, y: scy + iuy - ivy },
      { x: scx + iux + ivx, y: scy + iuy + ivy },
      { x: scx - iux + ivx, y: scy - iuy + ivy },
    ];

    for (let e = 0; e < 4; e++) {
      const n = normals[e];
      const lightDot = n.nx * lightX + n.ny * lightY;
      const pA = corners[e];
      const pB = corners[(e + 1) % 4];
      const bB = innerCorners[(e + 1) % 4];
      const bA = innerCorners[e];

      if (lightDot >= 0) {
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = alpha * (0.08 + lightDot * 0.18);
      } else {
        ctx.fillStyle = '#030612';
        ctx.globalAlpha = alpha * (0.12 + (-lightDot) * 0.24);
      }
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.lineTo(bB.x, bB.y);
      ctx.lineTo(bA.x, bA.y);
      ctx.closePath();
      ctx.fill();
    }

    // 2D. Smooth Satin Center Face
    ctx.fillStyle = mat.inner;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(innerCorners[0].x, innerCorners[0].y);
    ctx.lineTo(innerCorners[1].x, innerCorners[1].y);
    ctx.lineTo(innerCorners[2].x, innerCorners[2].y);
    ctx.lineTo(innerCorners[3].x, innerCorners[3].y);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function renderFloatingTetris3DBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  _activeTheme: NeonTheme,
  verticalOffset: number
) {
  const frames = eng.frames || 0;
  const scrollBase = eng.bgScrollFar || 0;

  // 1. Clean Velvet 3D Studio Spatial Gradient (Zero grid lines, zero neon streaks)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, '#0d152b');
  skyGrad.addColorStop(0.42, '#091022');
  skyGrad.addColorStop(0.78, '#060b18');
  skyGrad.addColorStop(1, '#03060f');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Soft Studio Key-Light & Ambient Rim Diffusion (Smooth radial gradients only)
  ctx.save();
  const keyLight = ctx.createRadialGradient(
    width * 0.22,
    height * 0.20 + verticalOffset * 0.2,
    10,
    width * 0.22,
    height * 0.20 + verticalOffset * 0.2,
    width * 0.95
  );
  keyLight.addColorStop(0, 'rgba(71, 118, 186, 0.16)');
  keyLight.addColorStop(0.55, 'rgba(38, 67, 118, 0.06)');
  keyLight.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = keyLight;
  ctx.fillRect(0, 0, width, height);

  const fillLight = ctx.createRadialGradient(
    width * 0.82,
    height * 0.76 + verticalOffset * 0.25,
    15,
    width * 0.82,
    height * 0.76 + verticalOffset * 0.25,
    width * 0.80
  );
  fillLight.addColorStop(0, 'rgba(67, 56, 138, 0.12)');
  fillLight.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = fillLight;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // 3. Soft Out-of-Focus 3D Depth Dust Motes (Natural studio depth, no neon glow)
  const dustLoopW = 460;
  const dustMotes: Array<[number, number, number, number, number]> = [
    [50, 95, 2.2, 0.14, 0.16],
    [145, 210, 1.8, 0.11, 0.22],
    [250, 130, 2.6, 0.13, 0.18],
    [355, 275, 2.0, 0.12, 0.25],
    [90, 360, 2.4, 0.13, 0.19],
    [215, 440, 1.9, 0.10, 0.24],
    [320, 515, 2.5, 0.14, 0.17],
    [415, 390, 1.7, 0.11, 0.21],
    [175, 575, 2.1, 0.12, 0.20],
    [390, 115, 2.3, 0.12, 0.15],
  ];
  ctx.save();
  ctx.fillStyle = '#cbd5e1';
  for (let i = 0; i < dustMotes.length; i++) {
    const [dx, dy, dr, da, dspd] = dustMotes[i];
    const mx = (((dx - scrollBase * dspd) % dustLoopW) + dustLoopW) % dustLoopW - 30;
    const my = dy + Math.sin(frames * 0.018 + i * 1.4) * 6 + verticalOffset * (0.12 + dspd * 0.4);
    ctx.globalAlpha = da;
    ctx.beginPath();
    ctx.arc(mx, my, dr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 4. Render 3 Parallax Depth Layers of Solid 3D Floating Tetrominoes
  const loopWidth = 560;
  const layerScrollFactors: [number, number, number] = [0.18, 0.34, 0.52];
  const layerAlphas: [number, number, number] = [0.34, 0.52, 0.66];
  const layerVertTrack: [number, number, number] = [0.14, 0.26, 0.38];

  const screenCx = width * 0.5;
  const screenCy = height * 0.5;

  for (let targetLayer = 0 as 0 | 1 | 2; targetLayer <= 2; targetLayer = (targetLayer + 1) as 0 | 1 | 2) {
    const scrollFactor = layerScrollFactors[targetLayer];
    const baseAlpha = layerAlphas[targetLayer];
    const vFactor = layerVertTrack[targetLayer];

    for (let i = 0; i < FLOATING_3D_TETRIS_FIELD.length; i++) {
      const item = FLOATING_3D_TETRIS_FIELD[i];
      if (item.layer !== targetLayer) continue;

      const rawX = item.baseX - scrollBase * scrollFactor - frames * (0.06 + targetLayer * 0.04);
      const x = ((rawX % loopWidth) + loopWidth) % loopWidth - 65;
      const y =
        item.baseY +
        Math.sin(frames * item.bobSpeed + item.phase) * item.bobAmp +
        verticalOffset * vFactor;

      if (x < -75 || x > width + 75 || y < -75 || y > height + 75) continue;

      const angle = item.baseRot + frames * item.rotSpeed;
      drawSculpted3DTetromino(
        ctx,
        x,
        y,
        item.shape,
        item.cellSize,
        item.depth,
        angle,
        baseAlpha,
        screenCx,
        screenCy
      );
    }

    // Subtle atmospheric depth veil between far/mid layers so foreground gameplay pops crisply
    if (targetLayer === 0) {
      ctx.fillStyle = 'rgba(7, 12, 26, 0.18)';
      ctx.fillRect(0, 0, width, height);
    }
  }

  // 5. Soft studio vignette around edges for rich 3D depth framing (no lines)
  ctx.save();
  const studioVignette = ctx.createRadialGradient(
    screenCx,
    screenCy,
    width * 0.42,
    screenCx,
    screenCy,
    width * 0.98
  );
  studioVignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  studioVignette.addColorStop(1, 'rgba(2, 4, 10, 0.48)');
  ctx.fillStyle = studioVignette;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

// ============================================================================
// PURE PROCEDURAL CANVAS ARCHITECTURE
// All background images have been completely removed.
// Backgrounds are 100% vector-sharp, fluid 60fps/120fps procedural canvas.
// Movement strictly follows the Tetris wall & pipe progression (horizontal speed
// and wall gap elevation), completely independent of player jumping/flapping!
// ============================================================================

// Maintained as no-op for compatibility
export function preloadBackgroundImages() {
  // No external images used - 100% procedural vector canvas
}

// ============================================================================
// CACHE INVALIDATION HOOK (Preserved for backwards compatibility)
// ============================================================================
export function invalidateBackgroundCache() {
  speedStreakPool = null;
}

/**
 * Main Background Renderer
 * 100% Procedural Canvas Rendering (No images, No videos).
 * Strictly follows the Tetris walls and parallax pipes ("sumusunod sa pader at tubo na Tetris"):
 * - Horizontal parallax layers synchronized to obstacle flow speed.
 * - Vertical natural tracking aligned to oncoming wall gaps and pipe oscillations.
 * - Player jump/flap does NOT shift the background, so the Tetris bird feels truly airborne!
 */
export function drawCyberpunkBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  eng: BackgroundEngineState,
  activeTheme: NeonTheme,
  bgTheme: BackgroundThemeId = 'floating_tetris_3d',
  _isVideoMode?: boolean
) {
  // Vertical tracking offset follows the oncoming Tetris wall gap elevation and movement
  const verticalOffset = (eng.wallOffsetY || 0) * 0.75;

  // Render the selected procedural Tetris theme (all strictly follow the walls & obstacle speed)
  switch (bgTheme) {
    case 'floating_tetris_3d':
      renderFloatingTetris3DBackground(ctx, width, height, eng, activeTheme, verticalOffset);
      break;
    case 'cyber_tunnel_3d':
      renderCyberTunnel3DBackground(ctx, width, height, eng, activeTheme, verticalOffset, false);
      break;
    case 'neon_highway_3d':
      renderNeonHighway3DBackground(ctx, width, height, eng, activeTheme, verticalOffset, false);
      break;
    case 'deep_cosmos':
      renderDeepCosmosBackground(ctx, width, height, eng, activeTheme, verticalOffset, false);
      break;
    case 'cyber_city':
      renderCyberCityBackground(ctx, width, height, eng, activeTheme, verticalOffset, false);
      break;
    case 'tech_blueprint':
      renderTechBlueprintBackground(ctx, width, height, eng, activeTheme, verticalOffset, false);
      break;
    case 'sunset_80s':
      renderSunset80sBackground(ctx, width, height, eng, activeTheme, verticalOffset, false);
      break;
    case 'cyber_matrix':
    case 'classic':
      renderClassicGridBackground(ctx, width, height, eng, activeTheme, verticalOffset, false);
      break;
    case 'wall3d':
      renderTetrisWall3DBackground(ctx, width, height, eng, activeTheme, verticalOffset, false);
      break;
    case 'matrix3d':
    case 'flappy3d':
      renderTetrisMatrix3DBackground(ctx, width, height, eng, activeTheme, verticalOffset, false);
      break;
    case 'glass3d':
    case 'glass':
      renderGlass3DBackground(ctx, width, height, eng, activeTheme, verticalOffset, false);
      break;
    case 'minimal':
      renderMinimalTetrisBackground(ctx, width, height, eng, activeTheme, verticalOffset, false);
      break;
    case 'arcade':
      renderArcadeCyberpunkBackground(ctx, width, height, eng, activeTheme, verticalOffset, false);
      break;
    default:
      renderClassicGridBackground(ctx, width, height, eng, activeTheme, verticalOffset, false);
      break;
  }

  if (bgTheme !== 'floating_tetris_3d') {
    // Aerodynamic falling / wind particle embers that add neon depth to the scrolling tunnel
    renderFallingParticles(ctx, width, height, eng, activeTheme, verticalOffset);

    // Solid floor line at bottom
    ctx.save();
    ctx.strokeStyle = activeTheme.floorColor || '#38bdf8';
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(0, height - 20);
    ctx.lineTo(width, height - 20);
    ctx.stroke();
    ctx.restore();
  }
}

// Backwards compatibility alias for cached sessions
export const renderFlappyBird3DBackground = renderTetrisMatrix3DBackground;

