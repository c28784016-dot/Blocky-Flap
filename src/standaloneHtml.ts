/**
 * Standalone single-file HTML5 Canvas Game: Blocky Flap
 * Pure HTML, CSS, and Vanilla JavaScript (No external libraries)
 * Dual Language Support: English (Default) & Tagalog
 * Features:
 * 1. Web Audio API synthesized retro 8-bit sound effects (Jump, Rotate, Score Arpeggio, Sad Game Over, Pause/Resume)
 * 2. Visual Effects (Game Juice): 0.5s Screen Shake & Colorful Neon Spark Particle Burst on Score
 * 3. Pause Button: Top right HUD control & overlay (shortcut: P or Esc)
 */
export const STANDALONE_HTML_CODE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Blocky Flap - Neon Canvas Game</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
    }
    body {
      background-color: #06070d;
      color: #e2e8f0;
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      overflow: hidden;
      touch-action: manipulation;
    }
    @keyframes shake {
      0% { transform: translate(0, 0) rotate(0deg); }
      10% { transform: translate(-4px, -3px) rotate(-1deg); }
      20% { transform: translate(4px, 2px) rotate(1deg); }
      30% { transform: translate(-3px, 3px) rotate(0deg); }
      40% { transform: translate(3px, -2px) rotate(1deg); }
      50% { transform: translate(-2px, 2px) rotate(-1deg); }
      60% { transform: translate(2px, 1px) rotate(0deg); }
      70% { transform: translate(-1px, -1px) rotate(0deg); }
      80% { transform: translate(1px, 1px) rotate(0deg); }
      90% { transform: translate(-1px, 0px) rotate(0deg); }
      100% { transform: translate(0, 0) rotate(0deg); }
    }
    .animate-shake {
      animation: shake 0.5s cubic-bezier(.36,.07,.19,.97) both;
    }
    #game-container {
      position: relative;
      width: 100%;
      max-width: 440px;
      height: 100vh;
      max-height: 720px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: radial-gradient(circle at 50% 30%, #101528 0%, #060810 100%);
      box-shadow: 0 0 35px rgba(0, 240, 255, 0.15), 0 0 70px rgba(192, 38, 211, 0.1);
      border: 1px solid rgba(0, 240, 255, 0.2);
      border-radius: 14px;
      overflow: hidden;
    }
    @media (max-width: 500px) {
      #game-container {
        max-width: 100%;
        height: 100vh;
        max-height: 100vh;
        border-radius: 0;
        border: none;
      }
    }
    canvas {
      display: block;
      width: 100%;
      height: 100%;
      background: transparent;
      cursor: pointer;
    }
    .screen-overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: rgba(6, 8, 16, 0.88);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      padding: 24px;
      z-index: 20;
      text-align: center;
      transition: opacity 0.25s ease;
    }
    .hidden {
      display: none !important;
      opacity: 0;
      pointer-events: none;
    }
    .neon-title {
      font-size: 38px;
      font-weight: 900;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: #00f0ff;
      text-shadow: 0 0 10px #00f0ff, 0 0 25px rgba(0, 240, 255, 0.6);
      margin-bottom: 4px;
    }
    .neon-subtitle {
      font-size: 13px;
      letter-spacing: 1px;
      color: #e0e7ff;
      opacity: 0.85;
      margin-bottom: 16px;
    }
    .lang-pill-btn {
      appearance: none;
      border: 1px solid rgba(0, 240, 255, 0.4);
      background: rgba(15, 23, 42, 0.85);
      color: #00f0ff;
      padding: 5px 14px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 16px;
      box-shadow: 0 0 10px rgba(0, 240, 255, 0.2);
      transition: all 0.15s ease;
    }
    .lang-pill-btn:active {
      transform: scale(0.95);
      background: rgba(0, 240, 255, 0.2);
    }
    .card-box {
      background: rgba(16, 22, 40, 0.8);
      border: 1px solid rgba(0, 240, 255, 0.3);
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
      border-radius: 10px;
      padding: 16px 20px;
      width: 100%;
      max-width: 320px;
      margin-bottom: 20px;
    }
    .instructions-list {
      text-align: left;
      font-size: 13px;
      line-height: 1.6;
      color: #cbd5e1;
    }
    .instructions-list li {
      margin-bottom: 8px;
      display: flex;
      align-items: flex-start;
      gap: 8px;
    }
    .badge {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 700;
      background: rgba(0, 240, 255, 0.15);
      border: 1px solid rgba(0, 240, 255, 0.4);
      color: #00f0ff;
    }
    .btn {
      appearance: none;
      border: none;
      outline: none;
      padding: 14px 28px;
      font-size: 16px;
      font-weight: 800;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      border-radius: 30px;
      cursor: pointer;
      transition: all 0.15s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      text-decoration: none;
    }
    .btn-neon-primary {
      background: linear-gradient(135deg, #00f0ff 0%, #0099ff 100%);
      color: #060810;
      box-shadow: 0 0 18px rgba(0, 240, 255, 0.5), 0 4px 12px rgba(0, 0, 0, 0.4);
    }
    .btn-neon-primary:active {
      transform: scale(0.96);
      box-shadow: 0 0 28px rgba(0, 240, 255, 0.8);
    }
    .btn-neon-warning {
      background: linear-gradient(135deg, #facc15 0%, #eab308 100%);
      color: #060810;
      box-shadow: 0 0 18px rgba(250, 204, 21, 0.5);
    }
    .btn-neon-danger {
      background: linear-gradient(135deg, #f43f5e 0%, #e11d48 100%);
      color: #ffffff;
      box-shadow: 0 0 18px rgba(244, 63, 94, 0.5);
    }
    .btn-neon-danger:active {
      transform: scale(0.96);
      box-shadow: 0 0 28px rgba(244, 63, 94, 0.8);
    }
    .touch-controls {
      position: absolute;
      bottom: calc(68px + env(safe-area-inset-bottom, 0px)) !important;
      left: 0;
      width: 100%;
      padding: 0 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      pointer-events: none;
      z-index: 10;
    }
    @media (display-mode: standalone), (display-mode: fullscreen) {
      .touch-controls {
        bottom: calc(98px + env(safe-area-inset-bottom, 0px)) !important;
      }
    }
    .touch-btn {
      pointer-events: auto;
      width: 76px;
      height: 76px;
      border-radius: 50%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      border: 2px solid;
      background: rgba(10, 15, 28, 0.75);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.5);
      cursor: pointer;
      user-select: none;
      -webkit-user-select: none;
      transition: transform 0.1s, box-shadow 0.1s;
    }
    .touch-btn:active {
      transform: scale(0.92);
    }
    .touch-btn-jump {
      border-color: #00f0ff;
      color: #00f0ff;
      box-shadow: 0 0 15px rgba(0, 240, 255, 0.3);
    }
    .touch-btn-jump:active {
      background: rgba(0, 240, 255, 0.25);
      box-shadow: 0 0 25px rgba(0, 240, 255, 0.6);
    }
    .touch-btn-rotate {
      border-color: #c026d3;
      color: #c026d3;
      box-shadow: 0 0 15px rgba(192, 38, 211, 0.3);
    }
    .touch-btn-rotate:active {
      background: rgba(192, 38, 211, 0.25);
      box-shadow: 0 0 25px rgba(192, 38, 211, 0.6);
    }
    .touch-btn-icon {
      font-size: 24px;
      line-height: 1;
      margin-bottom: 2px;
    }
    .touch-btn-label {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.5px;
    }
    .stats-bar {
      position: absolute;
      top: 14px;
      left: 0;
      width: 100%;
      padding: 0 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      z-index: 10;
      pointer-events: none;
    }
    .score-badge {
      background: rgba(10, 15, 28, 0.7);
      border: 1px solid rgba(0, 240, 255, 0.3);
      border-radius: 20px;
      padding: 6px 12px;
      font-size: 14px;
      font-weight: 800;
      color: #00f0ff;
      display: flex;
      align-items: center;
      gap: 6px;
      text-shadow: 0 0 8px rgba(0, 240, 255, 0.5);
    }
    .best-badge {
      background: rgba(10, 15, 28, 0.7);
      border: 1px solid rgba(255, 215, 0, 0.3);
      border-radius: 20px;
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 700;
      color: #ffd700;
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .icon-btn {
      pointer-events: auto;
      background: rgba(10, 15, 28, 0.75);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 20px;
      padding: 4px 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      color: #e2e8f0;
      font-size: 12px;
      font-weight: 700;
      transition: all 0.15s ease;
    }
    .icon-btn:hover {
      border-color: #00f0ff;
      color: #00f0ff;
    }
    .game-over-title {
      font-size: 34px;
      font-weight: 900;
      color: #f43f5e;
      text-shadow: 0 0 12px #f43f5e, 0 0 25px rgba(244, 63, 94, 0.5);
      margin-bottom: 6px;
    }
    .stat-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 8px;
      font-size: 14px;
      color: #94a3b8;
    }
    .stat-val {
      font-weight: 800;
      color: #f8fafc;
    }
  </style>
</head>
<body>
  <div id="game-container">
    <canvas id="gameCanvas" width="400" height="640"></canvas>

    <!-- Top HUD Stats -->
    <div id="statsBar" class="stats-bar">
      <div class="score-badge">
        <span id="hudScoreLabel">SCORE:</span>
        <span id="liveScore">0</span>
      </div>
      <div style="display: flex; gap: 6px; align-items: center;">
        <div class="best-badge">
          <span>🏆</span>
          <span id="hudBestLabel">BEST:</span>
          <span id="hudBestScore">0</span>
        </div>
        <button id="langToggleBtn" class="icon-btn" title="Toggle Language">🌐 EN</button>
        <button id="soundToggle" class="icon-btn" style="width: 32px; height: 32px; padding: 0;" title="Toggle Sound">🔊</button>
        <button id="pauseBtn" class="icon-btn" style="width: 32px; height: 32px; padding: 0; display: none;" title="Pause Game (P)">⏸</button>
      </div>
    </div>

    <!-- Mobile Dual Thumb Touch Controls -->
    <div id="touchControls" class="touch-controls">
      <div id="jumpBtn" class="touch-btn touch-btn-jump">
        <span class="touch-btn-icon">▲</span>
        <span id="ctrlJumpLabel" class="touch-btn-label">JUMP</span>
      </div>
      <div id="rotateBtn" class="touch-btn touch-btn-rotate">
        <span class="touch-btn-icon">↻</span>
        <span id="ctrlRotateLabel" class="touch-btn-label">ROTATE 90°</span>
      </div>
    </div>

    <!-- Start Screen Overlay -->
    <div id="startScreen" class="screen-overlay">
      <h1 class="neon-title" id="startTitle">BLOCKY FLAP</h1>
      <p class="neon-subtitle" id="startSubtitle">HYBRID OF FLAPPY BIRD &amp; TETRIS</p>

      <button id="startLangBtn" class="lang-pill-btn">
        <span>🌐</span>
        <span>Language:</span>
        <strong id="startLangCurrent" style="color: #ffffff; text-decoration: underline;">English</strong>
      </button>

      <div class="card-box">
        <ul class="instructions-list">
          <li>
            <span class="badge" id="inst1Badge">TAP / SPACE</span>
            <span id="inst1Desc">Flap upward against gravity.</span>
          </li>
          <li>
            <span class="badge" id="inst2Badge">ROTATE / R</span>
            <span id="inst2Desc">Rotate your block 90° to fit through the laser wall cutout.</span>
          </li>
          <li>
            <span class="badge" id="inst3Badge">WALL GATES</span>
            <span id="inst3Desc">Only fits when rotation &amp; height match the cutout.</span>
          </li>
          <li>
            <span class="badge" id="inst4Badge">+1 POINT</span>
            <span id="inst4Desc">Clear each gate to score and morph into a new block!</span>
          </li>
        </ul>
      </div>

      <div style="margin-bottom: 20px; font-size: 14px; color: #ffd700;">
        🏆 <span id="startBestLabel">High Score:</span> <strong id="startHighScore">0</strong>
      </div>

      <button id="startBtn" class="btn btn-neon-primary">
        <span id="startBtnLabel">▶ START GAME</span>
      </button>
    </div>

    <!-- Pause Screen Overlay -->
    <div id="pauseScreen" class="screen-overlay hidden">
      <div style="width: 58px; height: 58px; border-radius: 50%; border: 2px solid #facc15; background: rgba(250, 204, 21, 0.15); display: flex; align-items: center; justify-content: center; margin-bottom: 12px; box-shadow: 0 0 20px rgba(250, 204, 21, 0.5);">
        <span style="font-size: 26px; color: #facc15; font-weight: 900;">||</span>
      </div>
      <h2 style="font-size: 32px; font-weight: 900; letter-spacing: 2px; color: #facc15; text-shadow: 0 0 15px rgba(250, 204, 21, 0.7); margin-bottom: 4px;" id="pauseTitle">PAUSED</h2>
      <p id="pauseDesc" style="font-size: 13px; color: #cbd5e1; margin-bottom: 20px;">Tap Resume or press P to continue</p>

      <button id="resumeBtn" class="btn btn-neon-warning" style="margin-bottom: 14px;">
        <span id="resumeBtnLabel">▶ RESUME GAME</span>
      </button>

      <button id="pauseLangToggleBtn" class="lang-pill-btn" style="margin-bottom: 0;">
        <span>🌐 Switch Language (EN / TL)</span>
      </button>
    </div>

    <!-- Game Over Screen Overlay -->
    <div id="gameOverScreen" class="screen-overlay hidden">
      <h2 class="game-over-title" id="gameOverTitle">GAME OVER</h2>
      <p id="deathReason" style="font-size: 13px; color: #fca5a5; margin-bottom: 16px;">Crashed into Laser Wall!</p>

      <div class="card-box">
        <div class="stat-row">
          <span id="goFinalLabel">Final Score:</span>
          <span id="finalScore" class="stat-val" style="color: #00f0ff; font-size: 18px;">0</span>
        </div>
        <div class="stat-row">
          <span id="goBestLabel">High Score:</span>
          <span id="finalHighScore" class="stat-val" style="color: #ffd700; font-size: 18px;">0</span>
        </div>
        <div id="newBestBadge" style="display: none; color: #10b981; font-weight: 800; font-size: 12px; margin-top: 6px;">
          🎉 NEW HIGH SCORE RECORD!
        </div>
      </div>

      <button id="restartBtn" class="btn btn-neon-danger" style="margin-bottom: 12px;">
        <span id="restartBtnLabel">↺ PLAY AGAIN</span>
      </button>

      <button id="goLangToggleBtn" class="lang-pill-btn" style="margin-bottom: 0;">
        <span>🌐 Switch Language (EN / TL)</span>
      </button>
    </div>
  </div>

  <script>
    // --- TRANSLATIONS (English, Tagalog, Spanish, Japanese) ---
    const TRANSLATIONS = {
      en: {
        gameTitle: 'BLOCKY FLAP',
        gameSubtitle: 'HYBRID OF FLAPPY BIRD & TETRIS',
        inst1Desc: 'Flap upward against gravity.',
        inst2Desc: 'Rotate your block 90° to fit through the laser wall cutout.',
        inst3Desc: 'Only fits when rotation & height match the cutout.',
        inst4Desc: 'Clear each gate to score and morph into a new block!',
        startBestLabel: 'High Score:',
        startBtn: '▶ START GAME',
        hudScore: 'SCORE:',
        hudBest: 'BEST:',
        ctrlJump: 'JUMP',
        ctrlRotate: 'ROTATE 90°',
        wallMatched: '✓ MATCHED!',
        wallRotate: '⟳ ROTATE!',
        pointScored: '+1 POINT!',
        morphedTo: 'MORPHED TO ',
        gameOverTitle: 'GAME OVER',
        deathCeiling: 'Hit the Ceiling!',
        deathGround: 'Crashed to the Ground!',
        deathWrongRotation: 'Wrong Orientation! Crashed into Laser Cutout.',
        deathWall: 'Crashed into Wall Barrier!',
        finalScoreLabel: 'Final Score:',
        highScoreLabel: 'High Score:',
        newHighScoreBadge: '🎉 NEW HIGH SCORE RECORD!',
        playAgainBtn: '↺ PLAY AGAIN',
        langName: 'English',
        pauseTitle: 'PAUSED',
        pauseDesc: 'Tap Resume or press P to continue',
        resumeBtn: '▶ RESUME GAME'
      },
      tl: {
        gameTitle: 'BLOCKY FLAP',
        gameSubtitle: 'HYBRID NG FLAPPY BIRD AT TETRIS',
        inst1Desc: 'Tumalon pataas (Flap) laban sa gravity.',
        inst2Desc: 'Paikutin 90° ang Tetris block para magkasya sa cutout.',
        inst3Desc: 'Kakasya lamang kapag tama ang oryentasyon at taas.',
        inst4Desc: 'Bawat lulusot, mag-iiba ang hugis ng iyong Tetris block!',
        startBestLabel: 'Mataas na Iskor:',
        startBtn: '▶ MAGSIMULA',
        hudScore: 'ISKOR:',
        hudBest: 'RECORD:',
        ctrlJump: 'TALON',
        ctrlRotate: 'IKOT 90°',
        wallMatched: '✓ TUMUGMA!',
        wallRotate: '⟳ PAIKUTIN!',
        pointScored: '+1 PUNTOS!',
        morphedTo: 'NAGING ',
        gameOverTitle: 'GAME OVER',
        deathCeiling: 'Tumama sa Kisame (Ceiling)!',
        deathGround: 'Bumagsak sa Sahig (Ground)!',
        deathWrongRotation: 'Maling Oryentasyon! Bumangga sa Laser Cutout.',
        deathWall: 'Bumangga sa Pader (Naligaw sa Aperture)!',
        finalScoreLabel: 'Huling Iskor:',
        highScoreLabel: 'Pinakamataas:',
        newHighScoreBadge: '🎉 BAGONG RECORD (NEW HIGH SCORE)!',
        playAgainBtn: '↺ SUBUKAN MULI',
        langName: 'Tagalog',
        pauseTitle: 'NAKA-PAUSE',
        pauseDesc: 'Pindutin ang Ipagpatuloy o P para magpatuloy',
        resumeBtn: '▶ IPAGPATULOY'
      },
      es: {
        gameTitle: 'BLOCKY FLAP',
        gameSubtitle: 'HÍBRIDO DE FLAPPY BIRD Y TETRIS',
        inst1Desc: 'Aletea hacia arriba contra la gravedad.',
        inst2Desc: 'Gira tu bloque 90° para encajar en el recorte del muro.',
        inst3Desc: 'Solo encaja cuando la rotación y la altura coinciden.',
        inst4Desc: '¡Cruza cada puerta para ganar puntos y transformar tu bloque!',
        startBestLabel: 'Récord:',
        startBtn: '▶ EMPEZAR JUEGO',
        hudScore: 'PUNTOS:',
        hudBest: 'RÉCORD:',
        ctrlJump: 'SALTAR',
        ctrlRotate: 'GIRAR 90°',
        wallMatched: '✓ ¡ENCAJA!',
        wallRotate: '⟳ ¡GIRAR!',
        pointScored: '¡+1 PUNTO!',
        morphedTo: 'CAMBIÓ A ',
        gameOverTitle: 'JUEGO TERMINADO',
        deathCeiling: '¡Golpeaste el techo!',
        deathGround: '¡Caíste al suelo!',
        deathWrongRotation: '¡Rotación incorrecta! Chocaste con el recorte.',
        deathWall: '¡Chocaste contra la barrera del muro!',
        finalScoreLabel: 'Puntuación final:',
        highScoreLabel: 'Puntuación máxima:',
        newHighScoreBadge: '🎉 ¡NUEVO RÉCORD HISTÓRICO!',
        playAgainBtn: '↺ JUGAR DE NUEVO',
        langName: 'Español',
        pauseTitle: 'EN PAUSA',
        pauseDesc: 'Toca Reanudar o pulsa P para continuar',
        resumeBtn: '▶ REANUDAR'
      },
      ja: {
        gameTitle: 'BLOCKY FLAP',
        gameSubtitle: 'FLAPPY BIRD × TETRIS ハイブリッド',
        inst1Desc: '重力に逆らって上へジャンプします。',
        inst2Desc: 'ブロックを90°回転させてレーザー壁の隙間に合わせます。',
        inst3Desc: '回転と高さが一致した時のみ隙間を通過できます。',
        inst4Desc: 'ゲートを抜けるとスコア加算！次のブロックへ変形します。',
        startBestLabel: '最高記録:',
        startBtn: '▶ ゲーム開始',
        hudScore: 'スコア:',
        hudBest: '記録:',
        ctrlJump: 'ジャンプ',
        ctrlRotate: '90°回転',
        wallMatched: '✓ 一致！',
        wallRotate: '⟳ 回転せよ！',
        pointScored: '+1 点獲得！',
        morphedTo: '変形: ',
        gameOverTitle: 'ゲームオーバー',
        deathCeiling: '天井に激突しました！',
        deathGround: '地面に墜落しました！',
        deathWrongRotation: '向きが違います！切り抜きに激突しました。',
        deathWall: 'レーザー壁のバリアに激突しました！',
        finalScoreLabel: '最終スコア:',
        highScoreLabel: 'ハイスコア:',
        newHighScoreBadge: '🎉 新記録達成！',
        playAgainBtn: '↺ もう一度プレイ',
        langName: '日本語',
        pauseTitle: '一時停止中',
        pauseDesc: '再開をタップするかPキーを押して続行',
        resumeBtn: '▶ 再開する'
      }
    };

    let currentLang = 'en';
    try {
      const savedLang = localStorage.getItem('blocky_flap_lang');
      if (savedLang === 'tl' || savedLang === 'es' || savedLang === 'ja' || savedLang === 'en') currentLang = savedLang;
    } catch(e) {}

    // --- SYNTHESIZED RETRO 8-BIT AUDIO (Web Audio API) ---
    class SoundFX {
      constructor() {
        this.ctx = null;
        this.enabled = true;
        try {
          const stored = localStorage.getItem('blocky_flap_sound');
          if (stored !== null) this.enabled = stored === 'true';
        } catch(e) {}
      }
      init() {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      }
      toggle() {
        this.enabled = !this.enabled;
        try { localStorage.setItem('blocky_flap_sound', this.enabled ? 'true' : 'false'); } catch(e) {}
        return this.enabled;
      }
      // (a) Jump: Retro 8-bit upward pitch sweep
      jump() {
        if (!this.enabled) return;
        this.init();
        if (!this.ctx) return;
        try {
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(140, now);
          osc.frequency.exponentialRampToValueAtTime(460, now + 0.11);
          gain.gain.setValueAtTime(0.25, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.125);
        } catch(e) {}
      }
      // (b) Rotate: Crisp robotic 8-bit dual-tone chirp
      rotate() {
        if (!this.enabled) return;
        this.init();
        if (!this.ctx) return;
        try {
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.setValueAtTime(880, now + 0.04);
          gain.gain.setValueAtTime(0.14, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.095);
        } catch(e) {}
      }
      // (c) Score (+1): Delightful 4-note ascending arcade arpeggio
      score() {
        if (!this.enabled) return;
        this.init();
        if (!this.ctx) return;
        try {
          const now = this.ctx.currentTime;
          [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
            const t = now + idx * 0.05;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.2, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.14);
          });
        } catch(e) {}
      }
      // (d) Game Over: Nostalgic sad descent tone + low rumble
      crash() {
        if (!this.enabled) return;
        this.init();
        if (!this.ctx) return;
        try {
          const now = this.ctx.currentTime;
          const sadNotes = [329.63, 293.66, 261.63, 207.65];
          sadNotes.forEach((freq, i) => {
            const t = now + i * 0.1;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.18, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.13);
          });
          const rumble = this.ctx.createOscillator();
          const rGain = this.ctx.createGain();
          rumble.type = 'sawtooth';
          rumble.frequency.setValueAtTime(160, now + 0.4);
          rumble.frequency.exponentialRampToValueAtTime(40, now + 0.85);
          rGain.gain.setValueAtTime(0.25, now + 0.4);
          rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
          rumble.connect(rGain);
          rGain.connect(this.ctx.destination);
          rumble.start(now + 0.4);
          rumble.stop(now + 0.86);
        } catch(e) {}
      }
      pause() {
        if (!this.enabled) return;
        this.init();
        if (!this.ctx) return;
        try {
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(700, now);
          osc.frequency.setValueAtTime(350, now + 0.05);
          gain.gain.setValueAtTime(0.12, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.11);
        } catch(e) {}
      }
      resume() {
        if (!this.enabled) return;
        this.init();
        if (!this.ctx) return;
        try {
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(350, now);
          osc.frequency.setValueAtTime(700, now + 0.05);
          gain.gain.setValueAtTime(0.12, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.11);
        } catch(e) {}
      }
    }
    const sfx = new SoundFX();

    // --- TETROMINO DEFINITIONS & ROTATIONS ---
    const CELL_SIZE = 22;
    const SHAPES = {
      I: {
        name: 'I-Block',
        color: '#00f0ff',
        glow: 'rgba(0, 240, 255, 0.8)',
        rotations: [
          [{ x: -1.5, y: 0 }, { x: -0.5, y: 0 }, { x: 0.5, y: 0 }, { x: 1.5, y: 0 }],
          [{ x: 0, y: -1.5 }, { x: 0, y: -0.5 }, { x: 0, y: 0.5 }, { x: 0, y: 1.5 }],
          [{ x: -1.5, y: 0 }, { x: -0.5, y: 0 }, { x: 0.5, y: 0 }, { x: 1.5, y: 0 }],
          [{ x: 0, y: -1.5 }, { x: 0, y: -0.5 }, { x: 0, y: 0.5 }, { x: 0, y: 1.5 }]
        ]
      },
      O: {
        name: 'Square',
        color: '#ffd700',
        glow: 'rgba(255, 215, 0, 0.8)',
        rotations: [
          [{ x: -0.5, y: -0.5 }, { x: 0.5, y: -0.5 }, { x: -0.5, y: 0.5 }, { x: 0.5, y: 0.5 }],
          [{ x: -0.5, y: -0.5 }, { x: 0.5, y: -0.5 }, { x: -0.5, y: 0.5 }, { x: 0.5, y: 0.5 }],
          [{ x: -0.5, y: -0.5 }, { x: 0.5, y: -0.5 }, { x: -0.5, y: 0.5 }, { x: 0.5, y: 0.5 }],
          [{ x: -0.5, y: -0.5 }, { x: 0.5, y: -0.5 }, { x: -0.5, y: 0.5 }, { x: 0.5, y: 0.5 }]
        ]
      },
      T: {
        name: 'T-Block',
        color: '#c026d3',
        glow: 'rgba(192, 38, 211, 0.8)',
        rotations: [
          [{ x: 0, y: -1 }, { x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }],
          [{ x: 1, y: 0 }, { x: 0, y: -1 }, { x: 0, y: 0 }, { x: 0, y: 1 }],
          [{ x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }],
          [{ x: -1, y: 0 }, { x: 0, y: -1 }, { x: 0, y: 0 }, { x: 0, y: 1 }]
        ]
      },
      L: {
        name: 'L-Block',
        color: '#ff8800',
        glow: 'rgba(255, 136, 0, 0.8)',
        rotations: [
          [{ x: 1, y: -1 }, { x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }],
          [{ x: 1, y: 1 }, { x: 0, y: -1 }, { x: 0, y: 0 }, { x: 0, y: 1 }],
          [{ x: -1, y: 1 }, { x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }],
          [{ x: -1, y: -1 }, { x: 0, y: -1 }, { x: 0, y: 0 }, { x: 0, y: 1 }]
        ]
      },
      J: {
        name: 'J-Block',
        color: '#3b82f6',
        glow: 'rgba(59, 130, 246, 0.8)',
        rotations: [
          [{ x: -1, y: -1 }, { x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }],
          [{ x: 1, y: -1 }, { x: 0, y: -1 }, { x: 0, y: 0 }, { x: 0, y: 1 }],
          [{ x: 1, y: 1 }, { x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }],
          [{ x: -1, y: 1 }, { x: 0, y: -1 }, { x: 0, y: 0 }, { x: 0, y: 1 }]
        ]
      },
      S: {
        name: 'S-Block',
        color: '#10b981',
        glow: 'rgba(16, 185, 129, 0.8)',
        rotations: [
          [{ x: 0, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 0 }, { x: 0, y: 0 }],
          [{ x: 0, y: -1 }, { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }],
          [{ x: 0, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 0 }, { x: 0, y: 0 }],
          [{ x: 0, y: -1 }, { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }]
        ]
      },
      Z: {
        name: 'Z-Block',
        color: '#f43f5e',
        glow: 'rgba(244, 63, 94, 0.8)',
        rotations: [
          [{ x: -1, y: -1 }, { x: 0, y: -1 }, { x: 0, y: 0 }, { x: 1, y: 0 }],
          [{ x: 1, y: -1 }, { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
          [{ x: -1, y: -1 }, { x: 0, y: -1 }, { x: 0, y: 0 }, { x: 1, y: 0 }],
          [{ x: 1, y: -1 }, { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }]
        ]
      }
    };
    const SHAPE_KEYS = ['I', 'O', 'T', 'L', 'J', 'S', 'Z'];

    function isRotationMatching(shapeKey, playerRot, targetRot) {
      if (shapeKey === 'O') return true;
      if (shapeKey === 'I' || shapeKey === 'S' || shapeKey === 'Z') {
        return (playerRot % 2) === (targetRot % 2);
      }
      return (playerRot % 4) === (targetRot % 4);
    }

    function getShapeForScore(s, prev) {
      if (s < 3) return 'O';
      if (s < 7) return 'I';
      if (s < 12) return 'T';
      if (s < 18) return 'L';
      if (s < 25) return 'J';
      if (s < 33) return 'S';
      if (s < 42) return 'Z';
      if (s % 4 === 0 && prev) {
        const choices = SHAPE_KEYS.filter(k => k !== prev);
        return choices[Math.floor(Math.random() * choices.length)];
      }
      return prev || 'T';
    }

    // --- GAME ENGINE SETUP ---
    const gameContainer = document.getElementById('game-container');
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const WIDTH = 400;
    const HEIGHT = 640;
    const OBSTACLE_SPACING = 360;

    // DOM Elements
    const startScreen = document.getElementById('startScreen');
    const pauseScreen = document.getElementById('pauseScreen');
    const gameOverScreen = document.getElementById('gameOverScreen');
    const liveScoreEl = document.getElementById('liveScore');
    const hudScoreLabel = document.getElementById('hudScoreLabel');
    const hudBestLabel = document.getElementById('hudBestLabel');
    const hudBestScoreEl = document.getElementById('hudBestScore');
    const startHighScoreEl = document.getElementById('startHighScore');
    const startBestLabel = document.getElementById('startBestLabel');
    const startTitle = document.getElementById('startTitle');
    const startSubtitle = document.getElementById('startSubtitle');
    const startBtnLabel = document.getElementById('startBtnLabel');
    const startLangCurrent = document.getElementById('startLangCurrent');
    const langToggleBtn = document.getElementById('langToggleBtn');
    const startLangBtn = document.getElementById('startLangBtn');
    const pauseLangToggleBtn = document.getElementById('pauseLangToggleBtn');
    const goLangToggleBtn = document.getElementById('goLangToggleBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    const resumeBtn = document.getElementById('resumeBtn');
    const pauseTitle = document.getElementById('pauseTitle');
    const pauseDesc = document.getElementById('pauseDesc');
    const resumeBtnLabel = document.getElementById('resumeBtnLabel');
    const inst1Desc = document.getElementById('inst1Desc');
    const inst2Desc = document.getElementById('inst2Desc');
    const inst3Desc = document.getElementById('inst3Desc');
    const inst4Desc = document.getElementById('inst4Desc');
    const ctrlJumpLabel = document.getElementById('ctrlJumpLabel');
    const ctrlRotateLabel = document.getElementById('ctrlRotateLabel');
    const gameOverTitle = document.getElementById('gameOverTitle');
    const goFinalLabel = document.getElementById('goFinalLabel');
    const goBestLabel = document.getElementById('goBestLabel');
    const restartBtnLabel = document.getElementById('restartBtnLabel');
    const finalScoreEl = document.getElementById('finalScore');
    const finalHighScoreEl = document.getElementById('finalHighScore');
    const newBestBadge = document.getElementById('newBestBadge');
    const deathReasonEl = document.getElementById('deathReason');
    const soundToggleBtn = document.getElementById('soundToggle');
    const startBtn = document.getElementById('startBtn');
    const restartBtn = document.getElementById('restartBtn');
    const jumpBtn = document.getElementById('jumpBtn');
    const rotateBtn = document.getElementById('rotateBtn');

    let highScore = 0;
    try {
      highScore = parseInt(localStorage.getItem('blocky_flap_best') || '0', 10);
    } catch(e) {}
    hudBestScoreEl.textContent = highScore;
    startHighScoreEl.textContent = highScore;

    function applyLanguage(lang) {
      currentLang = lang;
      try { localStorage.setItem('blocky_flap_lang', lang); } catch(e) {}
      const t = TRANSLATIONS[lang];

      startTitle.textContent = t.gameTitle;
      startSubtitle.textContent = t.gameSubtitle;
      startLangCurrent.textContent = t.langName;
      langToggleBtn.textContent = '🌐 ' + (lang === 'en' ? 'EN' : 'TL');
      inst1Desc.textContent = t.inst1Desc;
      inst2Desc.textContent = t.inst2Desc;
      inst3Desc.textContent = t.inst3Desc;
      inst4Desc.textContent = t.inst4Desc;
      startBestLabel.textContent = t.startBestLabel;
      startBtnLabel.textContent = t.startBtn;

      hudScoreLabel.textContent = t.hudScore;
      hudBestLabel.textContent = t.hudBest;
      ctrlJumpLabel.textContent = t.ctrlJump;
      ctrlRotateLabel.textContent = t.ctrlRotate;

      pauseTitle.textContent = t.pauseTitle;
      pauseDesc.textContent = t.pauseDesc;
      resumeBtnLabel.textContent = t.resumeBtn;

      gameOverTitle.textContent = t.gameOverTitle;
      goFinalLabel.textContent = t.finalScoreLabel;
      goBestLabel.textContent = t.highScoreLabel;
      newBestBadge.textContent = t.newHighScoreBadge;
      restartBtnLabel.textContent = t.playAgainBtn;
      goLangToggleBtn.textContent = '🌐 ' + t.langName + ' (' + lang.toUpperCase() + ')';
      pauseLangToggleBtn.textContent = '🌐 ' + t.langName + ' (' + lang.toUpperCase() + ')';
      langToggleBtn.textContent = '🌐 ' + lang.toUpperCase();
    }

    const ALL_LANGUAGES = ['en', 'tl', 'es', 'ja'];
    function toggleLanguage() {
      const idx = ALL_LANGUAGES.indexOf(currentLang);
      const next = ALL_LANGUAGES[(idx + 1) % ALL_LANGUAGES.length];
      applyLanguage(next);
    }

    langToggleBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleLanguage(); });
    startLangBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleLanguage(); });
    pauseLangToggleBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleLanguage(); });
    goLangToggleBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleLanguage(); });
    applyLanguage(currentLang);

    let gameState = 'START';
    let score = 0;
    let frames = 0;
    let speed = 1.9;

    const player = {
      x: 100,
      y: 280,
      vy: 0,
      gravity: 0.19,
      jump: -5.5,
      shape: 'O',
      rotation: 0,
      angle: 0
    };

    let obstacles = [];
    let particles = [];
    let floatingTexts = [];
    let screenShake = 0;
    let morphGrace = 0;

    function resetGame() {
      score = 0;
      frames = 0;
      speed = 1.9;
      player.x = 100;
      player.y = 280;
      player.vy = 0;
      player.shape = 'O';
      player.rotation = 0;
      player.angle = 0;
      obstacles = [];
      particles = [];
      floatingTexts = [];
      screenShake = 0;
      morphGrace = 0;

      spawnObstacle(WIDTH + 100, 0);
      spawnObstacle(WIDTH + 100 + OBSTACLE_SPACING, 1);
      liveScoreEl.textContent = '0';
    }

    function spawnObstacle(xPos, tierScore) {
      const prevObs = obstacles[obstacles.length - 1];
      const prevY = prevObs ? prevObs.gapY : 280;

      let gapY;
      if (tierScore < 3) {
        const shift = (Math.random() - 0.5) * 80;
        gapY = Math.floor(Math.max(230, Math.min(390, prevY + shift)));
      } else {
        const shift = (Math.random() - 0.5) * 140;
        gapY = Math.floor(Math.max(170, Math.min(470, prevY + shift)));
      }

      // GUARANTEED SOLVABLE: Cutout shape always matches current player shape
      const wallShape = player.shape || 'O';
      let targetRot = 0;
      if (wallShape === 'O') targetRot = 0;
      else if (wallShape === 'I' || wallShape === 'S' || wallShape === 'Z') targetRot = Math.random() < 0.5 ? 0 : 1;
      else targetRot = Math.floor(Math.random() * 4);

      obstacles.push({
        x: xPos,
        width: 66,
        gapY: gapY,
        shape: wallShape,
        targetRotation: targetRot,
        passed: false
      });
    }

    function jump() {
      if (gameState !== 'PLAYING') return;
      player.vy = player.jump;
      sfx.jump();

      const piece = SHAPES[player.shape];
      for (let i = 0; i < 4; i++) {
        particles.push({
          x: player.x + (Math.random() - 0.5) * 20,
          y: player.y + 14,
          vx: -speed * 0.5 + (Math.random() - 0.5) * 1.5,
          vy: 1.2 + Math.random() * 1.8,
          life: 1,
          decay: 0.05,
          color: piece.color,
          size: 3 + Math.random() * 3,
          type: 'block'
        });
      }
    }

    function rotate() {
      if (gameState !== 'PLAYING') return;
      player.rotation = (player.rotation + 1) % 4;
      sfx.rotate();

      for (let i = 0; i < 6; i++) {
        const rad = (i / 6) * Math.PI * 2;
        particles.push({
          x: player.x + Math.cos(rad) * 16,
          y: player.y + Math.sin(rad) * 16,
          vx: Math.cos(rad) * 2,
          vy: Math.sin(rad) * 2,
          life: 1,
          decay: 0.06,
          color: '#ffffff',
          size: 3.5,
          type: 'spark'
        });
      }
    }

    function togglePause() {
      if (gameState === 'PLAYING') {
        gameState = 'PAUSED';
        sfx.pause();
        pauseScreen.classList.remove('hidden');
        pauseBtn.textContent = '▶';
      } else if (gameState === 'PAUSED') {
        gameState = 'PLAYING';
        sfx.resume();
        pauseScreen.classList.add('hidden');
        pauseBtn.textContent = '⏸';
      }
    }

    function triggerGameOver(reasonKey) {
      gameState = 'GAMEOVER';
      pauseBtn.style.display = 'none';
      sfx.crash();

      // Screen Shake: 0.5 seconds (decay from 24 over ~30 frames)
      screenShake = 24;
      gameContainer.classList.add('animate-shake');
      setTimeout(() => gameContainer.classList.remove('animate-shake'), 500);

      const t = TRANSLATIONS[currentLang];
      deathReasonEl.textContent = t[reasonKey] || t.deathWall;
      finalScoreEl.textContent = score;

      const isNewBest = score > highScore;
      if (isNewBest) {
        highScore = score;
        try { localStorage.setItem('blocky_flap_best', highScore.toString()); } catch(e) {}
        hudBestScoreEl.textContent = highScore;
        newBestBadge.style.display = 'block';
      } else {
        newBestBadge.style.display = 'none';
      }
      finalHighScoreEl.textContent = highScore;

      const piece = SHAPES[player.shape];
      for (let i = 0; i < 35; i++) {
        const rad = Math.random() * Math.PI * 2;
        const spd = 2 + Math.random() * 6;
        particles.push({
          x: player.x,
          y: player.y,
          vx: Math.cos(rad) * spd,
          vy: Math.sin(rad) * spd,
          life: 1,
          decay: 0.02 + Math.random() * 0.03,
          color: Math.random() > 0.4 ? piece.color : '#ffffff',
          size: 4 + Math.random() * 6,
          type: 'block'
        });
      }

      setTimeout(() => {
        gameOverScreen.classList.remove('hidden');
      }, 400);
    }

    function update() {
      if (gameState === 'PLAYING') {
        frames++;

        if (screenShake > 0) screenShake *= 0.93;
        if (screenShake < 0.25) screenShake = 0;

        if (morphGrace > 0) morphGrace--;

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          if (p.type === 'spark') p.vy += 0.06;
          p.life -= p.decay;
          if (p.life <= 0) particles.splice(i, 1);
        }

        for (let i = floatingTexts.length - 1; i >= 0; i--) {
          const ft = floatingTexts[i];
          ft.y -= 1.1;
          ft.life -= 0.025;
          if (ft.life <= 0) floatingTexts.splice(i, 1);
        }

        player.vy += player.gravity;
        if (player.vy > 5.2) player.vy = 5.2;
        player.y += player.vy;
        player.angle = Math.min(Math.PI / 4, Math.max(-Math.PI / 6, player.vy * 0.05));

        if (player.y - 18 <= 12) {
          triggerGameOver('deathCeiling');
          return;
        }
        if (player.y + 18 >= HEIGHT - 20) {
          triggerGameOver('deathGround');
          return;
        }

        const lastObs = obstacles[obstacles.length - 1];
        if (!lastObs || lastObs.x <= WIDTH + 40) {
          const spawnX = lastObs ? lastObs.x + OBSTACLE_SPACING : WIDTH + 100;
          const projectedScore = score + obstacles.filter(o => !o.passed).length;
          spawnObstacle(spawnX, projectedScore);
        }

        for (let i = obstacles.length - 1; i >= 0; i--) {
          const obs = obstacles[i];
          obs.x -= speed;

          // Guaranteed Solvable: Cutout shape is ALWAYS unconditionally the player's EXACT current shape!
          obs.shape = player.shape;

          const inWallX = (player.x + 14 >= obs.x && player.x - 14 <= obs.x + obs.width);
          if (inWallX && morphGrace <= 0 && !obs.passed) {
            const isRotationMatch = isRotationMatching(player.shape, player.rotation, obs.targetRotation);
            const isMatched = isRotationMatch;
            if (!isMatched) {
              triggerGameOver('deathWrongRotation');
              return;
            }
            const yDist = Math.abs(player.y - obs.gapY);
            if (yDist > 44) {
              triggerGameOver('deathWall');
              return;
            }
          }

          if (player.x > obs.x + obs.width && !obs.passed) {
            obs.passed = true;
            score++;
            liveScoreEl.textContent = score;
            sfx.score();

            if (score % 4 === 0 && speed < 2.9) speed += 0.08;

            morphGrace = 45;

            const nextShape = getShapeForScore(score, player.shape);
            const didMorph = nextShape !== player.shape;
            if (didMorph) {
              player.shape = nextShape;
              player.rotation = 0;
            }

            // CRITICAL GUARANTEE: Synchronize all upcoming unpassed obstacles to player's shape
            obstacles.forEach(o => {
              if (!o.passed) {
                o.shape = player.shape;
                if (player.shape === 'O') o.targetRotation = 0;
                else if (player.shape === 'I' || player.shape === 'S' || player.shape === 'Z') o.targetRotation = Math.random() < 0.5 ? 0 : 1;
                else o.targetRotation = Math.floor(Math.random() * 4);
              }
            });

            const t = TRANSLATIONS[currentLang];
            floatingTexts.push({
              text: t.pointScored,
              subtext: didMorph ? (t.morphedTo + SHAPES[nextShape].name) : SHAPES[player.shape].name,
              x: player.x + 15,
              y: player.y - 25,
              color: SHAPES[player.shape].color,
              life: 1
            });

            // GAME JUICE: 34+ Glowing Spark Particles
            const sparkPalette = [SHAPES[nextShape].color, '#00f0ff', '#ffd700', '#ffffff', '#10b981', '#c026d3'];
            for (let k = 0; k < 34; k++) {
              const rad = Math.random() * Math.PI * 2;
              const spd = 2.0 + Math.random() * 4.2;
              particles.push({
                x: player.x,
                y: player.y,
                vx: Math.cos(rad) * spd,
                vy: Math.sin(rad) * spd - 0.5,
                life: 1,
                decay: 0.022 + Math.random() * 0.02,
                color: sparkPalette[Math.floor(Math.random() * sparkPalette.length)],
                size: 2.5 + Math.random() * 3.5,
                type: 'spark'
              });
            }
          }

          if (obs.x + obs.width < -60) {
            obstacles.splice(i, 1);
          }
        }
      } else if (gameState === 'GAMEOVER') {
        if (screenShake > 0) screenShake *= 0.93;
        if (screenShake < 0.25) screenShake = 0;
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.life -= p.decay;
          if (p.life <= 0) particles.splice(i, 1);
        }
      }
    }

    function draw() {
      ctx.save();
      if (screenShake > 0) {
        const shakeX = (Math.random() - 0.5) * screenShake;
        const shakeY = (Math.random() - 0.5) * screenShake;
        ctx.translate(shakeX, shakeY);
      }

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      drawBackgroundGrid();
      drawObstacles();
      drawFloorAndCeiling();
      drawParticles();
      drawPlayer();
      drawFloatingTexts();

      ctx.restore();
    }

    function drawBackgroundGrid() {
      const horizonY = 410;
      const vpX = WIDTH / 2;
      const vpY = horizonY;

      // Layer A: Upper Atmosphere - Gentle Floating Neon Dust Particles
      ctx.save();
      const dustCount = 28;
      for (let i = 0; i < dustCount; i++) {
        const baseX = (i * 97 + 23) % WIDTH;
        const baseY = (i * 53 + 17) % (horizonY + 25);
        const dustSpeed = 0.14 + (i % 4) * 0.06;
        const xPos = ((baseX - (frames * dustSpeed * 1.5)) % WIDTH + WIDTH) % WIDTH;
        const yPos = baseY + Math.sin((frames * 0.032) + i * 1.3) * 6;
        const size = 0.9 + (i % 3) * 0.65;
        const alpha = 0.14 + 0.05 * Math.sin((frames + i * 18) * 0.04);

        ctx.fillStyle = (i % 2 === 0) ? '#00f0ff' : '#ec4899';
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(xPos, yPos, size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Layer B: Subtle Synthwave Horizon Haze & Ambient Glow
      ctx.save();
      const horizonGrad = ctx.createLinearGradient(0, horizonY - 45, 0, horizonY + 30);
      horizonGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      horizonGrad.addColorStop(0.55, '#00f0ff');
      horizonGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = horizonGrad;
      ctx.globalAlpha = 0.16;
      ctx.fillRect(0, horizonY - 45, WIDTH, 75);

      ctx.strokeStyle = '#00f0ff';
      ctx.globalAlpha = 0.18;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(WIDTH, horizonY);
      ctx.stroke();
      ctx.restore();

      // Layer C: Synthwave 3D Perspective Ground Grid (Bottom Region)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, horizonY, WIDTH, HEIGHT - horizonY);
      ctx.clip();

      const floorBgGrad = ctx.createLinearGradient(0, horizonY, 0, HEIGHT);
      floorBgGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      floorBgGrad.addColorStop(1, '#00f0ff');
      ctx.fillStyle = floorBgGrad;
      ctx.globalAlpha = 0.06;
      ctx.fillRect(0, horizonY, WIDTH, HEIGHT - horizonY);

      // C1. Converging Perspective Vertical Rays
      const raySpacing = 28;
      const rayExtent = 180;
      ctx.strokeStyle = '#00f0ff';
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 1;
      for (let bx = -rayExtent; bx <= WIDTH + rayExtent; bx += raySpacing) {
        ctx.beginPath();
        ctx.moveTo(vpX, vpY);
        ctx.lineTo(bx, HEIGHT);
        ctx.stroke();
      }

      // C2. Moving Perspective Horizontal Lines
      const floorHeight = HEIGHT - horizonY;
      const depthCycle = ((frames * speed * 0.035) % 1.0);
      const numLines = 10;
      for (let k = 1; k <= numLines; k++) {
        const norm = (k - 1 + depthCycle) / numLines;
        if (norm <= 0.02) continue;
        const t = Math.pow(norm, 2.25);
        const lineY = horizonY + t * floorHeight;

        const lineAlpha = 0.14 + t * 0.055;
        ctx.strokeStyle = '#00f0ff';
        ctx.globalAlpha = lineAlpha;
        ctx.lineWidth = 1.0 + t * 0.8;

        ctx.beginPath();
        ctx.moveTo(0, lineY);
        ctx.lineTo(WIDTH, lineY);
        ctx.stroke();
      }
      ctx.restore();
    }

    const WALL_BRICK_SIZE = 22;

    function draw3DTetrisBrick(ctx, x, y, w, h, isMatched, rowIdx, colIdx) {
      const bevel = 3;
      const alt = (rowIdx + colIdx) % 2 === 0;
      let baseColor, topHighlight, leftHighlight, bottomShadow, rightShadow, innerFace;

      if (isMatched) {
        baseColor = alt ? '#064e3b' : '#043e30';
        topHighlight = 'rgba(52, 211, 153, 0.85)';
        leftHighlight = 'rgba(52, 211, 153, 0.65)';
        bottomShadow = '#022c22';
        rightShadow = '#011c16';
        innerFace = alt ? '#0d5d47' : '#084837';
      } else {
        baseColor = alt ? '#151c33' : '#101728';
        topHighlight = 'rgba(0, 240, 255, 0.4)';
        leftHighlight = 'rgba(0, 240, 255, 0.25)';
        bottomShadow = '#080d1a';
        rightShadow = '#050912';
        innerFace = alt ? '#1a243e' : '#141d33';
      }

      ctx.fillStyle = baseColor;
      ctx.fillRect(x, y, w, h);

      // Top bevel
      ctx.fillStyle = topHighlight;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w - bevel, y + bevel);
      ctx.lineTo(x + bevel, y + bevel);
      ctx.closePath();
      ctx.fill();

      // Left bevel
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + bevel, y + bevel);
      ctx.lineTo(x + bevel, y + h - bevel);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      ctx.fill();

      // Bottom bevel
      ctx.fillStyle = bottomShadow;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x + bevel, y + h - bevel);
      ctx.lineTo(x + w - bevel, y + h - bevel);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();

      // Right bevel
      ctx.fillStyle = rightShadow;
      ctx.beginPath();
      ctx.moveTo(x + w, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x + w - bevel, y + h - bevel);
      ctx.lineTo(x + w - bevel, y + bevel);
      ctx.closePath();
      ctx.fill();

      if (w > bevel * 2 && h > bevel * 2) {
        ctx.fillStyle = innerFace;
        ctx.fillRect(x + bevel, y + bevel, w - bevel * 2, h - bevel * 2);
        ctx.fillStyle = isMatched ? 'rgba(16, 185, 129, 0.15)' : 'rgba(0, 240, 255, 0.08)';
        ctx.fillRect(x + bevel + 1, y + bevel + 1, Math.max(1, w - bevel * 2 - 2), 2);
      }

      ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x, y, w, h);
    }

    function drawObstacles() {
      const t = TRANSLATIONS[currentLang];
      obstacles.forEach(obs => {
        // Enforce: Cutout shape is ALWAYS the player block's exact current shape!
        obs.shape = player.shape;

        const isRotationMatch = isRotationMatching(player.shape, player.rotation, obs.targetRotation);
        const isMatched = isRotationMatch;
        const gapTop = obs.gapY - 62;
        const gapBottom = obs.gapY + 62;
        const glowColor = isMatched ? 'rgba(16, 185, 129, 0.6)' : 'rgba(244, 63, 94, 0.55)';

        // A. Neon Glow Outline
        ctx.save();
        ctx.shadowBlur = 16;
        ctx.shadowColor = glowColor;
        ctx.strokeStyle = isMatched ? '#10b981' : '#f43f5e';
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x - 1, 11, obs.width + 2, gapTop - 11);
        ctx.strokeRect(obs.x - 1, gapBottom, obs.width + 2, HEIGHT - gapBottom - 20);
        ctx.restore();

        // B. Upper Solid 3D Tetris Brick Wall
        ctx.save();
        ctx.beginPath();
        ctx.rect(obs.x, 12, obs.width, gapTop - 12);
        ctx.clip();
        const numCols = Math.ceil(obs.width / WALL_BRICK_SIZE);
        const upperNumRows = Math.ceil((gapTop - 12) / WALL_BRICK_SIZE);
        for (let r = 0; r < upperNumRows; r++) {
          const by = gapTop - (r + 1) * WALL_BRICK_SIZE;
          for (let c = 0; c < numCols; c++) {
            const bx = obs.x + c * WALL_BRICK_SIZE;
            draw3DTetrisBrick(ctx, bx, by, WALL_BRICK_SIZE, WALL_BRICK_SIZE, isMatched, r, c);
          }
        }
        ctx.restore();

        // C. Lower Solid 3D Tetris Brick Wall
        ctx.save();
        ctx.beginPath();
        ctx.rect(obs.x, gapBottom, obs.width, HEIGHT - gapBottom - 20);
        ctx.clip();
        const lowerNumRows = Math.ceil((HEIGHT - 20 - gapBottom) / WALL_BRICK_SIZE);
        for (let r = 0; r < lowerNumRows; r++) {
          const by = gapBottom + r * WALL_BRICK_SIZE;
          for (let c = 0; c < numCols; c++) {
            const bx = obs.x + c * WALL_BRICK_SIZE;
            draw3DTetrisBrick(ctx, bx, by, WALL_BRICK_SIZE, WALL_BRICK_SIZE, isMatched, r, c);
          }
        }
        ctx.restore();

        // D. Laser Aperture Cap Lips
        ctx.save();
        ctx.shadowBlur = 10;
        ctx.shadowColor = isMatched ? '#10b981' : '#f43f5e';
        ctx.fillStyle = isMatched ? '#34d399' : '#fb7185';
        ctx.fillRect(obs.x, gapTop - 4, obs.width, 4);
        ctx.fillRect(obs.x, gapBottom, obs.width, 4);
        ctx.restore();

        // E. Gap Cutout Aura & Silhouette (Cutout ALWAYS renders player's exact shape)
        const targetPiece = SHAPES[player.shape];
        const rotIndex = (obs.targetRotation % targetPiece.rotations.length + targetPiece.rotations.length) % targetPiece.rotations.length;
        const rotCoords = targetPiece.rotations[rotIndex];
        const centerX = obs.x + obs.width / 2;
        const centerY = obs.gapY;

        ctx.save();
        ctx.fillStyle = isMatched ? 'rgba(16, 185, 129, 0.12)' : 'rgba(244, 63, 94, 0.08)';
        ctx.fillRect(obs.x + 2, gapTop, obs.width - 4, gapBottom - gapTop);

        rotCoords.forEach(pt => {
          const bx = centerX + pt.x * CELL_SIZE - CELL_SIZE / 2;
          const by = centerY + pt.y * CELL_SIZE - CELL_SIZE / 2;
          ctx.shadowBlur = 12;
          ctx.shadowColor = isMatched ? '#10b981' : '#f43f5e';
          ctx.strokeStyle = isMatched ? '#34d399' : '#fb7185';
          ctx.lineWidth = 2;
          ctx.fillStyle = isMatched ? 'rgba(16, 185, 129, 0.28)' : 'rgba(244, 63, 94, 0.22)';
          ctx.fillRect(bx, by, CELL_SIZE, CELL_SIZE);
          ctx.strokeRect(bx, by, CELL_SIZE, CELL_SIZE);

          ctx.fillStyle = isMatched ? '#a7f3d0' : '#fecdd3';
          ctx.fillRect(bx + CELL_SIZE / 2 - 1, by + CELL_SIZE / 2 - 1, 2, 2);
        });

        // F. Text status
        ctx.shadowBlur = 8;
        ctx.shadowColor = isMatched ? '#10b981' : '#f43f5e';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        if (isMatched) {
          ctx.fillStyle = '#34d399';
          ctx.fillText(t.wallMatched, centerX, Math.max(26, gapTop - 14));
        } else {
          ctx.fillStyle = '#f43f5e';
          ctx.fillText(t.wallRotate, centerX, Math.max(26, gapTop - 14));
        }
        ctx.restore();
      });
    }

    function drawFloorAndCeiling() {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, WIDTH, 12);
      ctx.strokeStyle = '#00f0ff';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#00f0ff';
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(WIDTH, 12);
      ctx.stroke();

      const floorY = HEIGHT - 20;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, floorY, WIDTH, 20);
      ctx.strokeStyle = '#c026d3';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#c026d3';
      ctx.beginPath();
      ctx.moveTo(0, floorY);
      ctx.lineTo(WIDTH, floorY);
      ctx.stroke();

      ctx.shadowBlur = 0;
    }

    function drawPlayer() {
      const piece = SHAPES[player.shape];
      const rotCoords = piece.rotations[player.rotation];

      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.rotate(player.angle);

      if (morphGrace > 0) {
        ctx.beginPath();
        ctx.arc(0, 0, 28 + Math.sin(frames * 0.3) * 4, 0, Math.PI * 2);
        ctx.strokeStyle = piece.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = morphGrace / 45;
        ctx.stroke();
        ctx.globalAlpha = 1.0;
      }

      ctx.shadowBlur = 16;
      ctx.shadowColor = piece.glow;

      rotCoords.forEach(pt => {
        const bx = pt.x * CELL_SIZE - CELL_SIZE / 2;
        const by = pt.y * CELL_SIZE - CELL_SIZE / 2;

        ctx.fillStyle = piece.color;
        ctx.fillRect(bx, by, CELL_SIZE - 2, CELL_SIZE - 2);

        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.4;
        ctx.fillRect(bx + 2, by + 2, CELL_SIZE - 6, 3);
        ctx.globalAlpha = 1.0;

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bx, by, CELL_SIZE - 2, CELL_SIZE - 2);
      });

      ctx.restore();
    }

    function drawParticles() {
      particles.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;
        if (p.type === 'spark') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        }
        ctx.restore();
      });
    }

    function drawFloatingTexts() {
      floatingTexts.forEach(ft => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.life);
        ctx.shadowBlur = 10;
        ctx.shadowColor = ft.color;
        ctx.fillStyle = ft.color;
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(ft.text, ft.x, ft.y);

        if (ft.subtext) {
          ctx.font = 'bold 11px sans-serif';
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(ft.subtext, ft.x, ft.y + 16);
        }
        ctx.restore();
      });
    }

    function loop() {
      update();
      draw();
      requestAnimationFrame(loop);
    }

    function startGame() {
      startScreen.classList.add('hidden');
      gameOverScreen.classList.add('hidden');
      pauseScreen.classList.add('hidden');
      pauseBtn.style.display = 'flex';
      pauseBtn.textContent = '⏸';
      resetGame();
      gameState = 'PLAYING';
      sfx.init();
    }

    startBtn.addEventListener('click', startGame);
    restartBtn.addEventListener('click', startGame);
    pauseBtn.addEventListener('click', (e) => { e.stopPropagation(); togglePause(); });
    resumeBtn.addEventListener('click', (e) => { e.stopPropagation(); togglePause(); });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyP' || e.code === 'Escape') {
        e.preventDefault();
        if (gameState === 'PLAYING' || gameState === 'PAUSED') togglePause();
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (gameState === 'START' || gameState === 'GAMEOVER') startGame();
        else if (gameState === 'PLAYING') jump();
        else if (gameState === 'PAUSED') togglePause();
      } else if (e.code === 'KeyR' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Enter' || e.code === 'KeyZ') {
        e.preventDefault();
        if (gameState === 'PLAYING') rotate();
      }
    });

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (gameState === 'START') startGame();
      else if (gameState === 'PLAYING') jump();
      else if (gameState === 'PAUSED') togglePause();
    });

    jumpBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      jump();
    });
    rotateBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      rotate();
    });

    soundToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const enabled = sfx.toggle();
      soundToggleBtn.textContent = enabled ? '🔊' : '🔇';
    });

    requestAnimationFrame(loop);
  </script>
</body>
</html>`;
