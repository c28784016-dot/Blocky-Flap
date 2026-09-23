import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const inputImagePath = path.join(process.cwd(), 'src/assets/images/blocky_flap_icon_1790160774884.jpg');
const publicDir = path.join(process.cwd(), 'public');

if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

async function generateIcons() {
  console.log('Generating PWA icons from:', inputImagePath);

  // 1. 192x192 PNG (Standard Android launcher & PWA prompt)
  await sharp(inputImagePath)
    .resize(192, 192, { fit: 'cover' })
    .png()
    .toFile(path.join(publicDir, 'pwa-192x192.png'));

  // 2. 512x512 PNG (High-res PWA splash & PWABuilder / Google Play requirement)
  await sharp(inputImagePath)
    .resize(512, 512, { fit: 'cover' })
    .png()
    .toFile(path.join(publicDir, 'pwa-512x512.png'));

  // 3. 512x512 Maskable PNG (Android Adaptive Icon with 15% safe-zone padding)
  // We resize the core icon to 410x410 and pad it to 512x512 with dark background (#060810)
  const paddedBuffer = await sharp(inputImagePath)
    .resize(410, 410, { fit: 'contain', background: { r: 6, g: 8, b: 16, alpha: 1 } })
    .extend({
      top: 51,
      bottom: 51,
      left: 51,
      right: 51,
      background: { r: 6, g: 8, b: 16, alpha: 1 },
    })
    .png()
    .toFile(path.join(publicDir, 'pwa-maskable-512x512.png'));

  // 4. Apple Touch Icon 180x180 PNG
  await sharp(inputImagePath)
    .resize(180, 180, { fit: 'cover' })
    .png()
    .toFile(path.join(publicDir, 'apple-touch-icon.png'));

  // 5. Favicon PNG
  await sharp(inputImagePath)
    .resize(64, 64, { fit: 'cover' })
    .png()
    .toFile(path.join(publicDir, 'favicon.png'));

  console.log('All PWA icons generated successfully in public/ directory!');
}

generateIcons().catch(err => {
  console.error('Error generating icons:', err);
  process.exit(1);
});
