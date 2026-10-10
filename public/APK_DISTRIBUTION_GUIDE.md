# Blocky Flap - Static Distribution Assets

This `public/` directory contains static assets that are directly copied by Vite to `dist/` upon building, and served by Vercel as root-level static files.

## Android APK Distribution Guide

To serve `https://blocky-flap.vercel.app/blocky-flap.apk` without encountering a **404 Not Found** error when the Aptoide bot (or any web browser/app store crawler) requests the file:

### 1. File Placement & Name:
- **Filename:** `blocky-flap.apk` (all lowercase, hyphenated, with `.apk` extension)
- **Directory:** Place the actual APK file directly inside this folder: `public/blocky-flap.apk`
- When you run `npm run build` or deploy to Vercel, Vite automatically copies everything in `public/` directly into the root of `dist/`.
- In Vercel, any file in the root of `public/` becomes directly accessible at `https://your-domain/filename`.

### 2. HTTP Headers & MIME Type Configured in `vercel.json`:
- **Path:** `/blocky-flap.apk`
- **Content-Type:** `application/vnd.android.package-archive`
- **Content-Disposition:** `attachment; filename="blocky-flap.apk"`
- **Access-Control-Allow-Origin:** `*` (Allows Aptoide bot, Palm Store, and web downloaders to fetch the file across origins)

### 3. Verification:
After committing and pushing `public/blocky-flap.apk` to your Git repository connected to Vercel:
1. Open `https://blocky-flap.vercel.app/blocky-flap.apk` in your phone browser or curl it.
2. The download will start automatically with HTTP 200 OK.
