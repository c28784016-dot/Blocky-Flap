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
const OUT_FILE = resolve(OUT_DIR, 'tetris_wall_3d_loop.mp4');

console.log(`Generating 3D Tetris Wall Masonry Video (${WIDTH}x${HEIGHT} @ ${FPS}fps)...`);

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

ffmpeg.on('close', (code) => {
  console.log(`FFmpeg 3D Wall video finished with code ${code}. Output: ${OUT_FILE}`);
});

const brickSize = 20;
const cols = Math.floor(WIDTH / brickSize);
const rows = Math.floor(HEIGHT / brickSize) + 4;
const buffer = Buffer.alloc(WIDTH * HEIGHT * 3);

for (let f = 0; f < TOTAL_FRAMES; f++) {
  const t = f / TOTAL_FRAMES;
  const rad = t * Math.PI * 2;
  const scrollY = (t * brickSize * 4) % (brickSize * 2);

  // 1. Deep Obsidian background
  for (let y = 0; y < HEIGHT; y++) {
    const ny = y / HEIGHT;
    const rBase = Math.floor(4 + 6 * (1 - ny));
    const gBase = Math.floor(8 + 8 * (1 - ny));
    const bBase = Math.floor(18 + 14 * (1 - ny) + 4 * Math.sin(rad));

    for (let x = 0; x < WIDTH; x++) {
      const idx = (y * WIDTH + x) * 3;
      const dx = (x - WIDTH / 2) / (WIDTH / 2);
      const dy = (y - HEIGHT / 2) / (HEIGHT / 2);
      const dist = Math.sqrt(dx * dx + dy * dy);
      const vig = Math.max(0.18, 1 - dist * 0.7);

      // Central corridor neon glow
      const corridorGlow = Math.max(0, 1 - Math.abs(dx) * 1.4);
      const cR = Math.floor(corridorGlow * 8);
      const cG = Math.floor(corridorGlow * 20);
      const cB = Math.floor(corridorGlow * 38);

      buffer[idx] = Math.min(255, Math.floor((rBase + cR) * vig));
      buffer[idx + 1] = Math.min(255, Math.floor((gBase + cG) * vig));
      buffer[idx + 2] = Math.min(255, Math.floor((bBase + cB) * vig));
    }
  }

  // 2. 3D Beveled Bricks Masonry Pillars (Left & Right Flanks)
  for (let r = -2; r < rows; r++) {
    const by = Math.floor(r * brickSize + scrollY);
    for (let c = 0; c < cols; c++) {
      const isPillar = c < 3 || c >= cols - 3;
      const isTopOrBottom = r <= 4 || r >= rows - 7;
      if (!isPillar && !isTopOrBottom && (c + r) % 6 !== 0) continue;

      const bx = c * brickSize;
      const alt = (r + c) % 2 === 0;

      let rCol = isPillar ? (alt ? 10 : 6) : (alt ? 8 : 5);
      let gCol = isPillar ? (alt ? 24 : 16) : (alt ? 18 : 12);
      let bCol = isPillar ? (alt ? 42 : 30) : (alt ? 32 : 22);

      // Draw beveled brick
      for (let py = by; py < by + brickSize; py++) {
        if (py < 0 || py >= HEIGHT) continue;
        for (let px = bx; px < bx + brickSize; px++) {
          if (px < 0 || px >= WIDTH) continue;
          const idx = (py * WIDTH + px) * 3;
          const isTop = py === by || py === by + 1;
          const isLeft = px === bx || px === bx + 1;
          const isBottom = py === by + brickSize - 1 || py === by + brickSize - 2;
          const isRight = px === bx + brickSize - 1 || px === bx + brickSize - 2;

          if (isTop || isLeft) {
            // Neon cyan bevel highlight
            buffer[idx] = Math.min(255, buffer[idx] + 20);
            buffer[idx + 1] = Math.min(255, buffer[idx + 1] + 65);
            buffer[idx + 2] = Math.min(255, buffer[idx + 2] + 95);
          } else if (isBottom || isRight) {
            // Shadow bevel
            buffer[idx] = Math.floor(buffer[idx] * 0.4);
            buffer[idx + 1] = Math.floor(buffer[idx + 1] * 0.4);
            buffer[idx + 2] = Math.floor(buffer[idx + 2] * 0.4);
          } else {
            // Inner face
            buffer[idx] = Math.min(255, buffer[idx] + rCol);
            buffer[idx + 1] = Math.min(255, buffer[idx + 1] + gCol);
            buffer[idx + 2] = Math.min(255, buffer[idx + 2] + bCol);
          }
        }
      }
    }
  }

  // 3. Streaming Neon Laser Seams dividing the 3D Pillars
  const seamX1 = 3 * brickSize;
  const seamX2 = WIDTH - 3 * brickSize;
  const pulse = 0.55 + 0.35 * Math.sin(rad * 3);
  const streamY = Math.floor(((t * 3.0) % 1.0) * (HEIGHT + 80) - 40);

  for (let y = 0; y < HEIGHT; y++) {
    for (const sx of [seamX1, seamX2]) {
      for (let ox = -1; ox <= 1; ox++) {
        const px = sx + ox;
        if (px >= 0 && px < WIDTH) {
          const idx = (y * WIDTH + px) * 3;
          const isStream = Math.abs(y - streamY) < 16;
          if (isStream) {
            buffer[idx] = 255;
            buffer[idx + 1] = 255;
            buffer[idx + 2] = 255;
          } else {
            buffer[idx] = Math.min(255, buffer[idx] + Math.floor(10 * pulse));
            buffer[idx + 1] = Math.min(255, buffer[idx + 1] + Math.floor(180 * pulse));
            buffer[idx + 2] = Math.min(255, buffer[idx + 2] + Math.floor(240 * pulse));
          }
        }
      }
    }
  }

  // 4. Subtle Falling Stardust Embers
  for (let i = 0; i < 40; i++) {
    const phase = (i / 40) * Math.PI * 2;
    const py = Math.floor((((t * (1.2 + (i % 4) * 0.3) + phase / (Math.PI * 2)) % 1.0) * (HEIGHT + 30)) - 15);
    const px = Math.floor(((i * 47) % (WIDTH - 120)) + 60 + Math.sin(rad * 2 + phase) * 8);
    if (py >= 0 && py < HEIGHT && px >= 0 && px < WIDTH) {
      const idx = (py * WIDTH + px) * 3;
      buffer[idx] = Math.min(255, buffer[idx] + 80);
      buffer[idx + 1] = Math.min(255, buffer[idx + 1] + 220);
      buffer[idx + 2] = Math.min(255, buffer[idx + 2] + 255);
    }
  }

  ffmpeg.stdin.write(buffer);
}

ffmpeg.stdin.end();
