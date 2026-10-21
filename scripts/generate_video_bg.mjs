import { spawn } from 'child_process';
import { existsSync, mkdirSync } from 'fs';
import { resolve } from 'path';

const WIDTH = 400;
const HEIGHT = 640;
const FPS = 30;
const SECONDS = 6;
const TOTAL_FRAMES = FPS * SECONDS; // 180 frames = 6 seconds seamless loop
const OUT_DIR = resolve('public/assets/backgrounds');
if (!existsSync(OUT_DIR)) {
  mkdirSync(OUT_DIR, { recursive: true });
}
const OUT_FILE = resolve(OUT_DIR, 'tetris_loop.mp4');

console.log(`Generating ${TOTAL_FRAMES} frames of seamless looping Tetris video (${WIDTH}x${HEIGHT} @ ${FPS}fps)...`);

const ffmpeg = spawn('ffmpeg', [
  '-y',
  '-f', 'rawvideo',
  '-vcodec', 'rawvideo',
  '-s', `${WIDTH}x${HEIGHT}`,
  '-pix_fmt', 'rgb24',
  '-r', `${FPS}`,
  '-i', '-',
  '-c:v', 'libx264',
  '-pix_fmt', 'yuv420p',
  '-profile:v', 'baseline',
  '-level', '3.0',
  '-preset', 'medium',
  '-crf', '22',
  '-movflags', '+faststart',
  OUT_FILE
]);

ffmpeg.stderr.on('data', (d) => {
  // console.log(d.toString());
});

ffmpeg.on('close', (code) => {
  console.log(`FFmpeg process finished with code ${code}. Output: ${OUT_FILE}`);
});

// Precompute floating tetrominoes in 3D-like cylindrical coordinates
const BLOCKS = [
  { shape: 'T', col: [192, 132, 252], cx: 90, cy: 120, speed: 1.0, scale: 18, rotSpeed: 1 },
  { shape: 'I', col: [0, 240, 255], cx: 310, cy: 170, speed: 1.0, scale: 16, rotSpeed: -1 },
  { shape: 'O', col: [250, 204, 21], cx: 80, cy: 290, speed: 1.0, scale: 17, rotSpeed: 1 },
  { shape: 'L', col: [251, 146, 60], cx: 320, cy: 380, speed: 1.0, scale: 17, rotSpeed: -1 },
  { shape: 'S', col: [52, 211, 153], cx: 95, cy: 480, speed: 1.0, scale: 16, rotSpeed: 1 },
  { shape: 'Z', col: [244, 63, 94], cx: 305, cy: 530, speed: 1.0, scale: 16, rotSpeed: -1 },
  { shape: 'J', col: [56, 189, 248], cx: 200, cy: 220, speed: 1.0, scale: 15, rotSpeed: 2 }
];

const SHAPES_MAP = {
  I: [[0, 0], [1, 0], [2, 0], [3, 0]],
  O: [[0, 0], [1, 0], [0, 1], [1, 1]],
  T: [[1, 0], [0, 1], [1, 1], [2, 1]],
  L: [[0, 0], [0, 1], [0, 2], [1, 2]],
  J: [[1, 0], [1, 1], [1, 2], [0, 2]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]],
  Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
};

// Particles pool
const PARTICLES = [];
for (let i = 0; i < 60; i++) {
  PARTICLES.push({
    x: (i * 37) % WIDTH,
    phase: (i / 60) * Math.PI * 2,
    speed: 0.8 + ((i % 5) * 0.3),
    color: i % 3 === 0 ? [0, 240, 255] : i % 3 === 1 ? [192, 132, 252] : [52, 211, 153],
    size: 1 + (i % 3)
  });
}

// Generate frame by frame
const buffer = Buffer.alloc(WIDTH * HEIGHT * 3);

for (let f = 0; f < TOTAL_FRAMES; f++) {
  const t = f / TOTAL_FRAMES; // 0..1 seamless loop
  const rad = t * Math.PI * 2;

  // 1. Fill base dark futuristic background with soft center glow
  for (let y = 0; y < HEIGHT; y++) {
    const ny = y / HEIGHT;
    // Deep vertical gradient from midnight violet to obsidian dark blue
    const rBase = Math.floor(6 + 8 * (1 - ny) + 4 * Math.sin(rad));
    const gBase = Math.floor(10 + 10 * (1 - ny));
    const bBase = Math.floor(22 + 16 * (1 - ny) + 8 * Math.cos(rad));

    for (let x = 0; x < WIDTH; x++) {
      const idx = (y * WIDTH + x) * 3;
      const nx = (x - WIDTH / 2) / (WIDTH / 2);
      const dy = (y - HEIGHT / 2) / (HEIGHT / 2);
      const distSq = nx * nx + dy * dy;

      // Soft center ambient glow
      const glow = Math.max(0, 1 - Math.sqrt(distSq) * 0.9);
      const glowR = Math.floor(glow * (15 + 10 * Math.sin(rad)));
      const glowG = Math.floor(glow * (25 + 15 * Math.cos(rad)));
      const glowB = Math.floor(glow * 45);

      // Vignette falloff
      const vig = Math.max(0.15, 1 - distSq * 0.65);

      buffer[idx] = Math.min(255, Math.floor((rBase + glowR) * vig));
      buffer[idx + 1] = Math.min(255, Math.floor((gBase + glowG) * vig));
      buffer[idx + 2] = Math.min(255, Math.floor((bBase + glowB) * vig));
    }
  }

  // 2. Continuous Perspective Neon Grid Flowing Downwards
  const cellSize = 32;
  const gridShiftY = (t * HEIGHT) % cellSize;
  const gridCols = Math.ceil(WIDTH / cellSize);

  // Vertical perspective grid lines
  for (let c = 0; c <= gridCols; c++) {
    const gx = c * cellSize;
    const isMajor = c % 4 === 0;
    const gCol = isMajor ? [0, 220, 255] : [0, 120, 180];
    const brightness = isMajor ? 0.35 : 0.15;

    for (let gy = 0; gy < HEIGHT; gy++) {
      for (let ox = 0; ox <= (isMajor ? 1 : 0); ox++) {
        const px = gx + ox;
        if (px >= 0 && px < WIDTH) {
          const idx = (gy * WIDTH + px) * 3;
          buffer[idx] = Math.min(255, buffer[idx] + Math.floor(gCol[0] * brightness));
          buffer[idx + 1] = Math.min(255, buffer[idx + 1] + Math.floor(gCol[1] * brightness));
          buffer[idx + 2] = Math.min(255, buffer[idx + 2] + Math.floor(gCol[2] * brightness));
        }
      }
    }
  }

  // Horizontal moving grid lines (streaming down seamlessly)
  for (let gy = -cellSize; gy < HEIGHT + cellSize; gy += cellSize) {
    const curY = Math.floor(gy + gridShiftY);
    if (curY >= 0 && curY < HEIGHT) {
      for (let gx = 0; gx < WIDTH; gx++) {
        const idx = (curY * WIDTH + gx) * 3;
        buffer[idx] = Math.min(255, buffer[idx] + 0);
        buffer[idx + 1] = Math.min(255, buffer[idx + 1] + 35);
        buffer[idx + 2] = Math.min(255, buffer[idx + 2] + 55);
      }
    }
  }

  // Traveling horizontal neon scan beam
  const scanY = Math.floor(((t * 1.5) % 1.0) * (HEIGHT + 100) - 50);
  for (let sy = Math.max(0, scanY - 12); sy < Math.min(HEIGHT, scanY + 12); sy++) {
    const dist = Math.abs(sy - scanY) / 12;
    const scanAlpha = (1 - dist) * 0.28;
    for (let sx = 0; sx < WIDTH; sx++) {
      const idx = (sy * WIDTH + sx) * 3;
      buffer[idx] = Math.min(255, buffer[idx] + Math.floor(0 * scanAlpha));
      buffer[idx + 1] = Math.min(255, buffer[idx + 1] + Math.floor(240 * scanAlpha));
      buffer[idx + 2] = Math.min(255, buffer[idx + 2] + Math.floor(255 * scanAlpha));
    }
  }

  // 3. Falling Neon Particles
  for (const p of PARTICLES) {
    const py = Math.floor((((t * p.speed + p.phase / (Math.PI * 2)) % 1.0) * (HEIGHT + 40)) - 20);
    const px = Math.floor(p.x + Math.sin(rad * 2 + p.phase) * 12);
    if (py >= 0 && py < HEIGHT && px >= 0 && px < WIDTH) {
      for (let dy = 0; dy < p.size; dy++) {
        for (let dx = 0; dx < p.size; dx++) {
          const fx = px + dx;
          const fy = py + dy;
          if (fx < WIDTH && fy < HEIGHT) {
            const idx = (fy * WIDTH + fx) * 3;
            buffer[idx] = Math.min(255, buffer[idx] + p.color[0]);
            buffer[idx + 1] = Math.min(255, buffer[idx + 1] + p.color[1]);
            buffer[idx + 2] = Math.min(255, buffer[idx + 2] + p.color[2]);
          }
        }
      }
    }
  }

  // 4. Floating 3D-shaded Tetromino Blocks (Sine bobbing & rotational loop)
  for (const b of BLOCKS) {
    const floatY = b.cy + Math.sin(rad + b.speed) * 16;
    const floatX = b.cx + Math.cos(rad + b.speed) * 8;
    const rot = rad * b.rotSpeed;
    const cosR = Math.cos(rot);
    const sinR = Math.sin(rot);
    const cells = SHAPES_MAP[b.shape];
    const cs = b.scale;

    // Draw each cell of the tetromino
    for (const [cellX, cellY] of cells) {
      // Local offset centered around shape origin (1.5, 1.0)
      const lx = (cellX - 1.0) * cs;
      const ly = (cellY - 0.75) * cs;
      const rx = lx * cosR - ly * sinR;
      const ry = lx * sinR + ly * cosR;

      const px = Math.floor(floatX + rx);
      const py = Math.floor(floatY + ry);

      const half = Math.floor(cs / 2);
      for (let by = py - half; by < py + half; by++) {
        for (let bx = px - half; bx < px + half; bx++) {
          if (bx >= 0 && bx < WIDTH && by >= 0 && by < HEIGHT) {
            const idx = (by * WIDTH + bx) * 3;
            const isBorder = (bx === px - half || bx === px + half - 1 || by === py - half || by === py + half - 1);
            const isTopLeft = (bx === px - half || by === py - half);

            if (isTopLeft) {
              // 3D Highlight
              buffer[idx] = Math.min(255, Math.floor(b.col[0] * 1.3));
              buffer[idx + 1] = Math.min(255, Math.floor(b.col[1] * 1.3));
              buffer[idx + 2] = Math.min(255, Math.floor(b.col[2] * 1.3));
            } else if (isBorder) {
              // 3D Shadow border
              buffer[idx] = Math.floor(b.col[0] * 0.5);
              buffer[idx + 1] = Math.floor(b.col[1] * 0.5);
              buffer[idx + 2] = Math.floor(b.col[2] * 0.5);
            } else {
              // Inner body with soft neon alpha blend
              buffer[idx] = Math.floor(buffer[idx] * 0.3 + b.col[0] * 0.7);
              buffer[idx + 1] = Math.floor(buffer[idx + 1] * 0.3 + b.col[1] * 0.7);
              buffer[idx + 2] = Math.floor(buffer[idx + 2] * 0.3 + b.col[2] * 0.7);
            }
          }
        }
      }
    }
  }

  ffmpeg.stdin.write(buffer);
}

ffmpeg.stdin.end();
