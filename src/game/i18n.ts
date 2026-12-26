export type Language = 'en' | 'tl' | 'es' | 'ja';

export interface Translations {
  gameTitle: string;
  gameSubtitle: string;
  instructionsTitle: string;
  tapLabel: string;
  tapDesc: string;
  rotateLabel: string;
  rotateDesc: string;
  gatesLabel: string;
  gatesDesc: string;
  pointsLabel: string;
  pointsDesc: string;
  highScorePrefix: string;
  startBtn: string;
  hudScore: string;
  hudBest: string;
  ctrlJump: string;
  ctrlRotate: string;
  wallMatched: string;
  wallRotate: string;
  pointScored: string;
  morphedTo: string;
  gameOverTitle: string;
  deathCeiling: string;
  deathGround: string;
  deathWrongRotation: string;
  deathWall: string;
  finalScoreLabel: string;
  highScoreLabel: string;
  newHighScoreBadge: string;
  playAgainBtn: string;
  soundOn: string;
  soundOff: string;
  musicOn: string;
  musicOff: string;
  musicTitle: string;
  soundTitle: string;
  audioSettingsHeader: string;
  langName: string;
  pauseTitle: string;
  pauseDesc: string;
  resumeBtn: string;
  homeBtn: string;
  pauseTooltip: string;
  dailyLeaderboardTitle: string;
  dailyLeaderboardEmpty: string;
  dailyRankBadge: string;
  themeLabel: string;
  todayLabel: string;
  resetsDaily: string;
  // Settings & Global Leaderboard
  settingsTitle: string;
  settingsClose: string;
  settingsLangHeader: string;
  settingsThemeHeader: string;
  settingsBgHeader: string;
  videoBgToggle: string;
  videoBgDesc: string;
  bgFloatingTetris3D: string;
  bgCyberMatrix: string;
  bgTechBlueprint: string;
  bgSunset80s: string;
  bgDeepCosmos: string;
  bgCyberCity: string;
  bgCyberTunnel3D: string;
  bgNeonHighway3D: string;
  bgClassicGrid: string;
  bgMinimalTetris: string;
  bgArcadeCyberpunk: string;
  bgGlass3D: string;
  bgTetrisWall3D: string;
  bgMatrix3D: string;
  bgFlappyBird3D: string;
  tabLocal: string;
  tabGlobal: string;
  globalTop5Title: string;
  globalLeaderboardEmpty: string;
  enterTagPrompt: string;
  submitBtn: string;
  submittedBadge: string;
  globalRankBadge: string;
  offlineNotice: string;
  tagPlaceholder: string;
  // Daily Missions
  missionsTitle: string;
  missionsSubtitle: string;
  missionsButton: string;
  missionsBadgeUnlocked: string;
  missionRotateTitle: string;
  missionRotateDesc: string;
  missionScoreTitle: string;
  missionScoreDesc: string;
  missionGamesTitle: string;
  missionGamesDesc: string;
  missionClaimBtn: string;
  missionClaimedBadge: string;
  missionProgressLabel: string;
  badgeSpinner: string;
  badgeMarksman: string;
  badgeSurvivor: string;
  badgesTitle: string;
  missionsAllCompleted: string;
  floatingControlsGuide: string;
  comboText: string;
  comboMultiplierLabel: string;
  comboGuideLabel: string;
  comboGuideDesc: string;
  ctrlFastFall: string;
  fastFallLabel: string;
  fastFallDesc: string;
  speedUpAlert: string;
  speedLevel: string;
  clearLeaderboardBtn: string;
  clearLeaderboardConfirm: string;
  leaderboardClearedToast: string;
  howToPlayToggle: string;
  howToPlayHide: string;
  resetInstructionsBtn: string;
  instructionsResetToast: string;
  shieldPowerupName: string;
  shieldActiveBadge: string;
  shieldSavedAlert: string;
  shieldDesc: string;
  chooseBlockTitle: string;
  blockAdaptive: string;
  legalLink: string;
  privacyPolicy: string;
  termsOfService: string;
  reviveWatchAdBtn: string;
  revivingWaitText: string;
  revivedAlert: string;
  getFreeShieldBtn: string;
  freeShieldReadyBtn: string;
  freeShieldGrantedToast: string;
  videoAdTitle: string;
  videoAdRewardRevive: string;
  videoAdRewardShield: string;
  videoAdRewardInterstitial: string;
  videoAdContinueMenu: string;
  videoAdSecondsRemaining: string;
  videoAdRewardReady: string;
  videoAdClaimBtn: string;
  videoAdVisitSponsor: string;
  videoAdCloseEarlyWarning: string;
  videoAdKeepWatching: string;
  videoAdCloseWithoutReward: string;
  videoAdLoading: string;
  noAdAvailable: string;
  adFailedToLoad: string;
  videoAdRewardPlayAgain: string;
  removeAdsPassTitle: string;
  removeAdsPassDesc: string;
  removeAdsPassActiveBadge: string;
  removeAdsPassBuyBtn: string;
  gamesPlayedLabel: string;
  nextAdInLabel: string;
  fullscreenEnter: string;
  fullscreenExit: string;
  offlineAdTitle: string;
  offlineAdMessage: string;
  offlineRetryBtn: string;
  offlineCloseBtn: string;
  adBufferingTimeout: string;
}

export const LANGUAGE_OPTIONS: { id: Language; name: string; code: string; flag: string }[] = [
  { id: 'en', name: 'English', code: 'EN', flag: '🇺🇸' },
  { id: 'tl', name: 'Tagalog', code: 'TL', flag: '🇵🇭' },
  { id: 'es', name: 'Español', code: 'ES', flag: '🇪🇸' },
  { id: 'ja', name: '日本語', code: 'JA', flag: '🇯🇵' },
];

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    gameTitle: 'BLOCKY FLAP',
    gameSubtitle: 'HYBRID OF FLAPPY BIRD & TETRIS',
    instructionsTitle: 'HOW TO PLAY',
    tapLabel: 'JUMP / TAP',
    tapDesc: 'Tap Jump or tap the screen to flap upward against gravity.',
    rotateLabel: 'ROTATE 90°',
    rotateDesc: 'Rotate your block 90° to match the laser wall aperture cutout.',
    gatesLabel: 'WALL GATES',
    gatesDesc: 'Only fits when your block orientation & height align with the gate.',
    pointsLabel: '+1 POINT',
    pointsDesc: 'Clear each gate to score points and morph into a new block shape!',
    highScorePrefix: 'All-Time Best:',
    startBtn: '▶ START GAME',
    hudScore: 'SCORE',
    hudBest: 'BEST',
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
    highScoreLabel: 'All-Time Best:',
    newHighScoreBadge: '🎉 NEW ALL-TIME RECORD!',
    playAgainBtn: '↺ PLAY AGAIN',
    soundOn: 'Sound: ON',
    soundOff: 'Sound: OFF',
    musicOn: 'Music: ON',
    musicOff: 'Music: OFF',
    musicTitle: '8-BIT BGM MUSIC',
    soundTitle: '8-BIT SOUND FX',
    audioSettingsHeader: 'AUDIO SETTINGS',
    langName: 'English',
    pauseTitle: 'PAUSED',
    pauseDesc: 'Tap Resume or press P to continue',
    resumeBtn: '▶ RESUME GAME',
    homeBtn: 'HOME SCREEN',
    pauseTooltip: 'Pause Game (P)',
    dailyLeaderboardTitle: 'DAILY TOP 3',
    dailyLeaderboardEmpty: 'No scores today yet. Set the first record!',
    dailyRankBadge: "TODAY'S RANK #",
    themeLabel: 'THEME',
    todayLabel: 'Today',
    resetsDaily: 'Resets daily',
    settingsTitle: 'SETTINGS',
    settingsClose: 'Close',
    settingsLangHeader: 'LANGUAGE',
    settingsThemeHeader: 'NEON THEME',
    settingsBgHeader: 'BACKGROUND THEME',
    videoBgToggle: 'Video Background Mode',
    videoBgDesc: 'Play high-FPS seamless looping MP4 video behind canvas',
    bgFloatingTetris3D: 'Floating Tetris 3D',
    bgCyberMatrix: 'Cyber Matrix',
    bgTechBlueprint: 'Tech Blueprint',
    bgSunset80s: 'Sunset 80s',
    bgDeepCosmos: 'Deep Cosmos',
    bgCyberCity: 'Cyber City',
    bgCyberTunnel3D: 'Cyber Tunnel 3D',
    bgNeonHighway3D: 'Neon Highway 3D',
    bgClassicGrid: 'Cyber Matrix',
    bgMinimalTetris: 'Minimal Tetris (2D)',
    bgArcadeCyberpunk: 'Arcade Cyberpunk (2D)',
    bgGlass3D: 'Glass Tetris 3D',
    bgTetrisWall3D: 'Tetris Wall 3D',
    bgMatrix3D: 'Tetris Matrix 3D',
    bgFlappyBird3D: 'Tetris Matrix 3D',
    tabLocal: '📱 LOCAL',
    tabGlobal: '🌍 GLOBAL',
    globalTop5Title: 'GLOBAL TOP 5',
    globalLeaderboardEmpty: 'No scores yet. Play to set the first record!',
    enterTagPrompt: 'ENTER 3-LETTER TAG:',
    submitBtn: 'SUBMIT SCORE',
    submittedBadge: '✓ SUBMITTED!',
    globalRankBadge: 'GLOBAL RANK #',
    offlineNotice: 'Offline Mode (Local Cache)',
    tagPlaceholder: 'AAA',
    // Daily Missions
    missionsTitle: 'DAILY MISSIONS',
    missionsSubtitle: 'Complete daily tasks to unlock exclusive aesthetic neon badges!',
    missionsButton: '🎯 MISSIONS',
    missionsBadgeUnlocked: 'New Badge Unlocked!',
    missionRotateTitle: 'Rotate 10 times in a single run',
    missionRotateDesc: 'Master rotation agility before clearing gates',
    missionScoreTitle: 'Reach a score of 5',
    missionScoreDesc: 'Fly through 5 laser wall gates in one session',
    missionGamesTitle: 'Play 3 games today',
    missionGamesDesc: 'Keep your daily arcade practice going strong',
    missionClaimBtn: 'CLAIM BADGE',
    missionClaimedBadge: '✓ UNLOCKED',
    missionProgressLabel: 'Progress',
    badgeSpinner: 'Spinner',
    badgeMarksman: 'Marksman',
    badgeSurvivor: 'Survivor',
    badgesTitle: 'DAILY BADGES',
    missionsAllCompleted: 'All Daily Missions Completed! 🎉',
    floatingControlsGuide: '▲ Tap to Jump • ▼ Hold to Fast Fall • ↻ Rotate',
    comboText: 'COMBO',
    comboMultiplierLabel: 'MULTIPLIER',
    comboGuideLabel: '⚡ COMBO MULTIPLIER',
    comboGuideDesc: 'Chain consecutive laser gate passes to multiply your score (2x, 3x, 4x)!',
    ctrlFastFall: 'FAST FALL',
    fastFallLabel: 'FAST FALL / DIVE',
    fastFallDesc: 'Hold the Fast Fall button (or Down arrow) to dive down through tight lower gates.',
    speedUpAlert: 'SPEED UP!',
    speedLevel: 'SPD',
    clearLeaderboardBtn: 'Clear Global Scores',
    clearLeaderboardConfirm: 'Are you sure you want to delete all global leaderboard scores?',
    leaderboardClearedToast: 'Global scores cleared successfully!',
    howToPlayToggle: 'How to Play / Controls',
    howToPlayHide: '▲ Hide Instructions',
    resetInstructionsBtn: 'Show In-Game Guide Again (2x)',
    instructionsResetToast: 'Guide reset! Will show in next 2 games.',
    shieldPowerupName: 'INVINCIBILITY SHIELD',
    shieldActiveBadge: 'SHIELD READY (1 HIT)',
    shieldSavedAlert: 'SHIELD SAVED YOU!',
    shieldDesc: 'Collect floating shields to safely absorb 1 obstacle collision without crashing!',
    chooseBlockTitle: 'CHOOSE BLOCK',
    blockAdaptive: 'Adaptive Level Morph',
    legalLink: 'Privacy & Terms',
    privacyPolicy: 'Privacy Policy',
    termsOfService: 'Terms & Conditions',
    reviveWatchAdBtn: 'FREE REVIVE ▶',
    revivingWaitText: '⏳ RETURN TO GAME TO REVIVE...',
    revivedAlert: '+1 EXTRA LIFE!',
    getFreeShieldBtn: '🛡️ GET FREE SHIELD',
    freeShieldReadyBtn: '✓ FREE SHIELD READY (+1)',
    freeShieldGrantedToast: '🛡️ +1 Free Invincibility Shield ready for your next game!',
    videoAdTitle: 'REWARDED VIDEO AD',
    videoAdRewardRevive: 'Revive (+1 Extra Life)',
    videoAdRewardShield: '+1 Free Invincibility Shield',
    videoAdRewardInterstitial: 'Global Score Recorded',
    videoAdContinueMenu: 'CONTINUE TO MAIN MENU',
    videoAdSecondsRemaining: 'Reward in',
    videoAdRewardReady: '🎉 REWARD UNLOCKED!',
    videoAdClaimBtn: 'CLAIM REWARD & CONTINUE',
    videoAdVisitSponsor: 'VISIT SPONSOR',
    videoAdCloseEarlyWarning: 'Watch a few more seconds to claim your reward!',
    videoAdKeepWatching: 'Keep Watching',
    videoAdCloseWithoutReward: 'Close Without Reward',
    videoAdLoading: 'Loading Video Ad...',
    noAdAvailable: 'No ad available right now, try again later',
    adFailedToLoad: 'Ad failed to load. Please try again.',
    videoAdRewardPlayAgain: 'START NEXT GAME',
    removeAdsPassTitle: 'NO ADS PASS',
    removeAdsPassDesc: 'Permanently skips all Play Again video ads.',
    removeAdsPassActiveBadge: 'ACTIVE (NO ADS)',
    removeAdsPassBuyBtn: 'GET REMOVE ADS PASS',
    gamesPlayedLabel: 'GAMES PLAYED',
    nextAdInLabel: 'NEXT AD IN',
    fullscreenEnter: 'Fullscreen',
    fullscreenExit: 'Exit Fullscreen',
    offlineAdTitle: 'No Internet Connection',
    offlineAdMessage: 'An active internet connection is required to load rewarded video ads. Please check your network and try again.',
    offlineRetryBtn: 'Retry',
    offlineCloseBtn: 'Close',
    adBufferingTimeout: 'Ad took too long to load (buffering timed out). Please check your connection and try again.',
  },
  tl: {
    gameTitle: 'BLOCKY FLAP',
    gameSubtitle: 'HYBRID NG FLAPPY BIRD AT TETRIS',
    instructionsTitle: 'PAANO LARUIN',
    tapLabel: 'JUMP / TALON',
    tapDesc: 'Pindutin ang JUMP o i-tap ang screen para lumipad pataas laban sa gravity.',
    rotateLabel: 'ROTATE 90°',
    rotateDesc: 'Paikutin 90° ang Tetris block para tumugma sa hugis ng laser wall cutout.',
    gatesLabel: 'WALL GATES',
    gatesDesc: 'Lulusot lamang kapag tumugma ang oryentasyon at taas sa lagusan.',
    pointsLabel: '+1 PUNTOS',
    pointsDesc: 'Bawat lulusot, makakakuha ng puntos at mag-iiba ang hugis ng iyong block!',
    highScorePrefix: 'Pinakamataas:',
    startBtn: '▶ MAGSIMULA',
    hudScore: 'ISKOR',
    hudBest: 'RECORD',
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
    newHighScoreBadge: '🎉 BAGONG ALL-TIME RECORD!',
    playAgainBtn: '↺ SUBUKAN MULI',
    soundOn: 'Tunog: BUKAS',
    soundOff: 'Tunog: SARADO',
    musicOn: 'Musika: BUKAS',
    musicOff: 'Musika: SARADO',
    musicTitle: '8-BIT BGM MUSIKA',
    soundTitle: '8-BIT MGA TUNOG (SFX)',
    audioSettingsHeader: 'MGA SETTING NG AUDIO',
    langName: 'Tagalog',
    pauseTitle: 'NAKA-PAUSE',
    pauseDesc: 'Pindutin ang Ipagpatuloy o P para magpatuloy',
    resumeBtn: '▶ IPAGPATULOY',
    homeBtn: 'PAPUNTANG HOME',
    pauseTooltip: 'I-pause ang Laro (P)',
    dailyLeaderboardTitle: 'ARAWANG TOP 3',
    dailyLeaderboardEmpty: 'Wala pang iskor ngayong araw. Maging una!',
    dailyRankBadge: 'ARAWANG RANK #',
    themeLabel: 'TEMA',
    todayLabel: 'Ngayon',
    resetsDaily: 'Nag-rereset araw-araw',
    settingsTitle: 'MGA SETTING',
    settingsClose: 'Isara',
    settingsLangHeader: 'WIKA (LANGUAGE)',
    settingsThemeHeader: 'NEON TEMA',
    settingsBgHeader: 'TEMA NG BACKGROUND',
    videoBgToggle: 'Video Background Mode',
    videoBgDesc: 'Mag-play ng tuloy-tuloy na looping MP4 video sa likod ng pader',
    bgFloatingTetris3D: 'Lumulutang na Tetris 3D',
    bgCyberMatrix: 'Cyber Matrix',
    bgTechBlueprint: 'Tech Blueprint',
    bgSunset80s: 'Sunset 80s',
    bgDeepCosmos: 'Deep Cosmos (Kalawakan)',
    bgCyberCity: 'Cyber City (Lungsod Neon)',
    bgCyberTunnel3D: 'Cyber Tunnel 3D',
    bgNeonHighway3D: 'Neon Highway 3D',
    bgClassicGrid: 'Cyber Matrix',
    bgMinimalTetris: 'Minimal na Tetris (2D)',
    bgArcadeCyberpunk: 'Arkada Cyberpunk (2D)',
    bgGlass3D: 'Salamin na Tetris 3D',
    bgTetrisWall3D: 'Pader na Tetris 3D',
    bgMatrix3D: 'Tetris Matrix 3D',
    bgFlappyBird3D: 'Tetris Matrix 3D',
    tabLocal: '📱 LOKAL',
    tabGlobal: '🌍 GLOBAL',
    globalTop5Title: 'PANDAIGDIGANG TOP 5',
    globalLeaderboardEmpty: 'Wala pang tala. Maglaro upang maging una sa talaan!',
    enterTagPrompt: 'ILAGAY ANG 3-LETTER TAG:',
    submitBtn: 'IPASA ANG ISKOR',
    submittedBadge: '✓ NAIPASA!',
    globalRankBadge: 'GLOBAL RANK #',
    offlineNotice: 'Offline Mode (Lokal na Cache)',
    tagPlaceholder: 'AAA',
    // Daily Missions
    missionsTitle: 'MGA ARAWANG MISYON',
    missionsSubtitle: 'Tapusin ang mga misyon araw-araw upang ma-unlock ang mga aesthetic neon badge!',
    missionsButton: '🎯 MGA MISYON',
    missionsBadgeUnlocked: 'Bagong Badge Na-unlock!',
    missionRotateTitle: 'Mag-rotate ng 10 beses sa isang laro',
    missionRotateDesc: 'Maging bihasa sa mabilisang pag-ikot bago pumasok sa pader',
    missionScoreTitle: 'Abutin ang score na 5',
    missionScoreDesc: 'Lumusot sa 5 laser gate sa isang laro',
    missionGamesTitle: 'Maglaro ng 3 beses ngayong araw',
    missionGamesDesc: 'Panatilihin ang tuloy-tuloy na paglalaro araw-araw',
    missionClaimBtn: 'I-CLAIM ANG BADGE',
    missionClaimedBadge: '✓ NA-UNLOCK NA',
    missionProgressLabel: 'Progreso',
    badgeSpinner: 'Spinner',
    badgeMarksman: 'Marksman',
    badgeSurvivor: 'Survivor',
    badgesTitle: 'MGA ARAWANG BADGE',
    missionsAllCompleted: 'Lahat ng Arawang Misyon ay Tapos Na! 🎉',
    floatingControlsGuide: '▲ Tumalon • ▼ Fast Fall (Bumaba) • ↻ Paikutin',
    comboText: 'COMBO',
    comboMultiplierLabel: 'MULTIPLIER',
    comboGuideLabel: '⚡ COMBO MULTIPLIER',
    comboGuideDesc: 'Tuloy-tuloy na lumusot nang walang mintis para mag-multiply ang puntos (2x, 3x, 4x)!',
    ctrlFastFall: 'FAST FALL',
    fastFallLabel: 'FAST FALL / BUMABA',
    fastFallDesc: 'I-hold ang FAST FALL button para mabilis na sumisid sa masisikip na mababang pader.',
    speedUpAlert: 'BILIS NG TAKBO!',
    speedLevel: 'BILIS',
    clearLeaderboardBtn: 'Burahin ang Global Scores',
    clearLeaderboardConfirm: 'Sigurado ka bang nais mong burahin ang lahat ng global leaderboard scores?',
    leaderboardClearedToast: 'Matagumpay na nabura ang mga global score!',
    howToPlayToggle: 'Paano Maglaro / Mga Kontrol',
    howToPlayHide: '▲ Itago ang Instruksyon',
    resetInstructionsBtn: 'Ipakita Ulit ang Gabay (2x)',
    instructionsResetToast: 'Na-reset ang gabay! Lalabas ito sa susunod na 2 laro.',
    shieldPowerupName: 'INVINCIBILITY SHIELD',
    shieldActiveBadge: 'HANDANG SHIELD (1 HIT)',
    shieldSavedAlert: 'INILIGTAS KA NG SHIELD!',
    shieldDesc: 'Saluhin ang lumulutang na shield para ligtas na makalagpas kahit mabangga ng 1 beses!',
    chooseBlockTitle: 'PUMILI NG BLOCK',
    blockAdaptive: 'Adaptive Level Morph',
    legalLink: 'Privacy at Tuntunin',
    privacyPolicy: 'Patakaran sa Privacy',
    termsOfService: 'Mga Tuntunin at Kundisyon',
    reviveWatchAdBtn: 'FREE REVIVE ▶',
    revivingWaitText: '⏳ BUMALIK SA LARO PARA MA-REVIVE...',
    revivedAlert: '+1 EXTRA LIFE!',
    getFreeShieldBtn: '🛡️ GET FREE SHIELD',
    freeShieldReadyBtn: '✓ HANDA NA ANG FREE SHIELD (+1)',
    freeShieldGrantedToast: '🛡️ +1 Libreng Invincibility Shield para sa susunod mong laro!',
    videoAdTitle: 'REWARDED VIDEO AD',
    videoAdRewardRevive: 'Mabuhay Muli (+1 Extra Life)',
    videoAdRewardShield: '+1 Libreng Invincibility Shield',
    videoAdRewardInterstitial: 'Naitala ang Score sa Global Leaderboard',
    videoAdContinueMenu: 'TULOY SA MAIN MENU',
    videoAdSecondsRemaining: 'Reward sa loob ng',
    videoAdRewardReady: '🎉 NA-UNLOCK NA ANG REWARD!',
    videoAdClaimBtn: 'KUNIN ANG REWARD AT MAGPATULOY',
    videoAdVisitSponsor: 'BISITAHIN ANG SPONSOR',
    videoAdCloseEarlyWarning: 'Panoorin pa ng ilang segundo para makuha ang iyong reward!',
    videoAdKeepWatching: 'Ipagpatuloy ang Panonood',
    videoAdCloseWithoutReward: 'Isara nang Walang Reward',
    videoAdLoading: 'Kinakarga ang Video Ad...',
    noAdAvailable: 'Walang available na ad ngayon, subukan muli mamaya',
    adFailedToLoad: 'Hindi nag-load ang ad. Pakisubukan muli.',
    videoAdRewardPlayAgain: 'SIMULAN ANG SUSUNOD NA LARO',
    removeAdsPassTitle: 'NO ADS PASS',
    removeAdsPassDesc: 'Laktawan ang lahat ng Play Again video ads magpakailanman.',
    removeAdsPassActiveBadge: 'AKTIBO (WALANG ADS)',
    removeAdsPassBuyBtn: 'KUNIN ANG REMOVE ADS PASS',
    gamesPlayedLabel: 'MGA NALARONG LARO',
    nextAdInLabel: 'SUSUNOD NA AD SA',
    fullscreenEnter: 'Full Screen',
    fullscreenExit: 'I-exit ang Full Screen',
    offlineAdTitle: 'Walang Koneksyon sa Internet',
    offlineAdMessage: 'Kailangan ng aktibong internet connection para makapanood ng rewarded video ad. Pakisuri ang iyong koneksyon at subukan muli.',
    offlineRetryBtn: 'Subukan Muli',
    offlineCloseBtn: 'Isara',
    adBufferingTimeout: 'Masyadong matagal ang pag-buffer ng video ad (lumagpas sa 12 segundo). Pakisubukan muli.',
  },
  es: {
    gameTitle: 'BLOCKY FLAP',
    gameSubtitle: 'HÍBRIDO DE FLAPPY BIRD Y TETRIS',
    instructionsTitle: 'CÓMO JUGAR',
    tapLabel: 'SALTAR / TOCAR',
    tapDesc: 'Toca Saltar o pulsa la pantalla para aletear hacia arriba contra la gravedad.',
    rotateLabel: 'GIRAR 90°',
    rotateDesc: 'Gira tu bloque 90° para encajar en la abertura del muro láser.',
    gatesLabel: 'PUERTAS LÁSER',
    gatesDesc: 'Solo encaja cuando la orientación y la altura coinciden con la puerta.',
    pointsLabel: '+1 PUNTO',
    pointsDesc: '¡Cruza cada puerta para ganar puntos y transformar tu bloque!',
    highScorePrefix: 'Récord histórico:',
    startBtn: '▶ EMPEZAR JUEGO',
    hudScore: 'PUNTOS',
    hudBest: 'RÉCORD',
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
    highScoreLabel: 'Récord histórico:',
    newHighScoreBadge: '🎉 ¡NUEVO RÉCORD HISTÓRICO!',
    playAgainBtn: '↺ JUGAR DE NUEVO',
    soundOn: 'Sonido: SÍ',
    soundOff: 'Sonido: NO',
    musicOn: 'Música: SÍ',
    musicOff: 'Música: NO',
    musicTitle: 'MÚSICA 8-BIT BGM',
    soundTitle: 'EFECTOS DE SONIDO 8-BIT',
    audioSettingsHeader: 'AJUSTES DE AUDIO',
    langName: 'Español',
    pauseTitle: 'EN PAUSA',
    pauseDesc: 'Toca Reanudar o pulsa P para continuar',
    resumeBtn: '▶ REANUDAR',
    homeBtn: 'MENÚ PRINCIPAL',
    pauseTooltip: 'Pausar juego (P)',
    dailyLeaderboardTitle: 'TOP 3 DEL DÍA',
    dailyLeaderboardEmpty: '¡Sin puntuaciones hoy aún! Sé el primero.',
    dailyRankBadge: 'RANGO DE HOY #',
    themeLabel: 'TEMA',
    todayLabel: 'Hoy',
    resetsDaily: 'Se reinicia a diario',
    settingsTitle: 'AJUSTES',
    settingsClose: 'Cerrar',
    settingsLangHeader: 'IDIOMA',
    settingsThemeHeader: 'TEMA NEÓN',
    settingsBgHeader: 'TEMA DE FONDO',
    videoBgToggle: 'Fondo de Video en Bucle',
    videoBgDesc: 'Reproducir video MP4 en bucle continuo detrás del juego',
    bgFloatingTetris3D: 'Tetris Flotante 3D',
    bgCyberMatrix: 'Matriz Cyber',
    bgTechBlueprint: 'Plano Técnico',
    bgSunset80s: 'Atardecer 80s',
    bgDeepCosmos: 'Cosmos Profundo',
    bgCyberCity: 'Ciudad Cyber',
    bgCyberTunnel3D: 'Túnel Cyber 3D',
    bgNeonHighway3D: 'Autopista Neón 3D',
    bgClassicGrid: 'Matriz Cyber',
    bgMinimalTetris: 'Tetris Minimalista (2D)',
    bgArcadeCyberpunk: 'Arcade Cyberpunk (2D)',
    bgGlass3D: 'Cristal Tetris 3D',
    bgTetrisWall3D: 'Muro Tetris 3D',
    bgMatrix3D: 'Matriz Tetris 3D',
    bgFlappyBird3D: 'Matriz Tetris 3D',
    tabLocal: '📱 LOCAL',
    tabGlobal: '🌍 GLOBAL',
    globalTop5Title: 'TOP 5 GLOBAL',
    globalLeaderboardEmpty: 'Sin puntuaciones aún. ¡Juega para ser el primero!',
    enterTagPrompt: 'INGRESA TU TAG (3 LETRAS):',
    submitBtn: 'ENVIAR PUNTUACIÓN',
    submittedBadge: '✓ ¡ENVIADO!',
    globalRankBadge: 'RANGO GLOBAL #',
    offlineNotice: 'Modo sin conexión (Caché local)',
    tagPlaceholder: 'AAA',
    // Daily Missions
    missionsTitle: 'MISIONES DIARIAS',
    missionsSubtitle: '¡Completa tareas diarias para desbloquear insignias de neón exclusivas!',
    missionsButton: '🎯 MISIONES',
    missionsBadgeUnlocked: '¡Nueva Insignia Desbloqueada!',
    missionRotateTitle: 'Gira 10 veces en una sola partida',
    missionRotateDesc: 'Domina la agilidad de rotación antes de cruzar compuertas',
    missionScoreTitle: 'Alcanza una puntuación de 5',
    missionScoreDesc: 'Atraviesa 5 puertas láser en una sola partida',
    missionGamesTitle: 'Juega 3 partidas hoy',
    missionGamesDesc: 'Mantén activa tu racha diaria en el arcade',
    missionClaimBtn: 'RECLAMAR INSIGNIA',
    missionClaimedBadge: '✓ DESBLOQUEADO',
    missionProgressLabel: 'Progreso',
    badgeSpinner: 'Spinner',
    badgeMarksman: 'Tirador',
    badgeSurvivor: 'Superviviente',
    badgesTitle: 'INSIGNIAS DEL DÍA',
    missionsAllCompleted: '¡Todas las Misiones Diarias Completadas! 🎉',
    floatingControlsGuide: '▲ Saltar • ▼ Caída Rápida • ↻ Rotar',
    comboText: 'COMBO',
    comboMultiplierLabel: 'MULTIPLICADOR',
    comboGuideLabel: '⚡ MULTIPLICADOR COMBO',
    comboGuideDesc: '¡Supera puertas consecutivas sin fallar para multiplicar tus puntos (2x, 3x, 4x)!',
    ctrlFastFall: 'CAÍDA RÁPIDA',
    fastFallLabel: 'CAÍDA RÁPIDA / DESCENDER',
    fastFallDesc: 'Mantén pulsado Caída Rápida para descender rápidamente por puertas bajas.',
    speedUpAlert: '¡MÁS RÁPIDO!',
    speedLevel: 'VEL',
    clearLeaderboardBtn: 'Borrar Puntuaciones Globales',
    clearLeaderboardConfirm: '¿Estás seguro de que deseas eliminar todas las puntuaciones globales?',
    leaderboardClearedToast: '¡Puntuaciones globales borradas con éxito!',
    howToPlayToggle: 'Cómo Jugar / Controles',
    howToPlayHide: '▲ Ocultar Instrucciones',
    resetInstructionsBtn: 'Mostrar Guía de Juego Nuevamente (2x)',
    instructionsResetToast: '¡Guía reiniciada! Se mostrará en los próximos 2 juegos.',
    shieldPowerupName: 'ESCUDO DE INVENCIBILIDAD',
    shieldActiveBadge: 'ESCUDO ACTIVO (1 GOLPE)',
    shieldSavedAlert: '¡EL ESCUDO TE SALVÓ!',
    shieldDesc: '¡Recoge escudos flotantes para absorber 1 choque sin estrellarte!',
    chooseBlockTitle: 'ELEGIR BLOQUE',
    blockAdaptive: 'Morph Adaptativo',
    legalLink: 'Privacidad y Términos',
    privacyPolicy: 'Política de Privacidad',
    termsOfService: 'Términos y Condiciones',
    reviveWatchAdBtn: 'REVIVIR GRATIS ▶',
    revivingWaitText: '⏳ VUELVE AL JUEGO PARA REVIVIR...',
    revivedAlert: '¡+1 VIDA EXTRA!',
    getFreeShieldBtn: '🛡️ GET FREE SHIELD',
    freeShieldReadyBtn: '✓ ESCUDO GRATIS LISTO (+1)',
    freeShieldGrantedToast: '🛡️ ¡+1 Escudo de Invencibilidad listo para tu próxima partida!',
    videoAdTitle: 'ANUNCIO DE VIDEO CON RECOMPENSA',
    videoAdRewardRevive: 'Revivir (+1 Vida Extra)',
    videoAdRewardShield: '+1 Escudo de Invencibilidad',
    videoAdRewardInterstitial: 'Puntaje Global Registrado',
    videoAdContinueMenu: 'CONTINUAR AL MENÚ',
    videoAdSecondsRemaining: 'Recompensa en',
    videoAdRewardReady: '🎉 ¡RECOMPENSA DESBLOQUEADA!',
    videoAdClaimBtn: 'RECLAMAR RECOMPENSA Y CONTINUAR',
    videoAdVisitSponsor: 'VISITAR PATROCINADOR',
    videoAdCloseEarlyWarning: '¡Mira unos segundos más para reclamar tu recompensa!',
    videoAdKeepWatching: 'Seguir Viendo',
    videoAdCloseWithoutReward: 'Cerrar sin Recompensa',
    videoAdLoading: 'Cargando Video del Anuncio...',
    noAdAvailable: 'No hay anuncios disponibles en este momento, inténtalo más tarde',
    adFailedToLoad: 'Error al cargar el anuncio. Inténtalo de nuevo.',
    videoAdRewardPlayAgain: 'COMENZAR SIGUIENTE JUEGO',
    removeAdsPassTitle: 'PASE SIN ANUNCIOS',
    removeAdsPassDesc: 'Omite permanentemente todos los anuncios de Jugar de Nuevo.',
    removeAdsPassActiveBadge: 'ACTIVO (SIN ANUNCIOS)',
    removeAdsPassBuyBtn: 'OBTENER PASE SIN ANUNCIOS',
    gamesPlayedLabel: 'PARTIDAS JUGADAS',
    nextAdInLabel: 'PRÓXIMO ANUNCIO EN',
    fullscreenEnter: 'Pantalla Completa',
    fullscreenExit: 'Salir de Pantalla Completa',
    offlineAdTitle: 'Sin Conexión a Internet',
    offlineAdMessage: 'Se requiere una conexión activa a Internet para cargar los anuncios de video con recompensa. Verifica tu red e inténtalo de nuevo.',
    offlineRetryBtn: 'Reintentar',
    offlineCloseBtn: 'Cerrar',
    adBufferingTimeout: 'El video tardó demasiado en cargarse. Verifica tu conexión e inténtalo de nuevo.',
  },
  ja: {
    gameTitle: 'BLOCKY FLAP',
    gameSubtitle: 'FLAPPY BIRD × TETRIS ハイブリッド',
    instructionsTitle: '遊び方',
    tapLabel: 'ジャンプ / タップ',
    tapDesc: '画面またはJUMPボタンをタップして重力に逆らって上昇します。',
    rotateLabel: '90°回転',
    rotateDesc: 'ブロックを90°回転させてレーザー壁の開口部に合わせます。',
    gatesLabel: '壁のゲート',
    gatesDesc: 'ブロックの向きと高さが一致した時のみ通過できます。',
    pointsLabel: '+1 ポイント',
    pointsDesc: 'ゲートを抜けるとスコア加算！次のブロックへ変形します。',
    highScorePrefix: '歴代最高:',
    startBtn: '▶ ゲーム開始',
    hudScore: 'スコア',
    hudBest: '記録',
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
    highScoreLabel: '歴代最高:',
    newHighScoreBadge: '🎉 歴代新記録達成！',
    playAgainBtn: '↺ もう一度プレイ',
    soundOn: '効果音: ON',
    soundOff: '効果音: OFF',
    musicOn: 'BGM: ON',
    musicOff: 'BGM: OFF',
    musicTitle: '8-BIT BGM 音楽',
    soundTitle: '8-BIT 効果音 (SFX)',
    audioSettingsHeader: 'オーディオ設定',
    langName: '日本語',
    pauseTitle: '一時停止中',
    pauseDesc: '再開をタップするかPキーを押して続行',
    resumeBtn: '▶ 再開する',
    homeBtn: 'ホーム画面へ',
    pauseTooltip: '一時停止 (P)',
    dailyLeaderboardTitle: '本日のTOP 3',
    dailyLeaderboardEmpty: '本日はまだ記録がありません。一番乗りを目指そう！',
    dailyRankBadge: '本日の順位 #',
    themeLabel: 'テーマ',
    todayLabel: '本日',
    resetsDaily: '毎日リセット',
    settingsTitle: '設定',
    settingsClose: '閉じる',
    settingsLangHeader: '言語 (LANGUAGE)',
    settingsThemeHeader: 'ネオンテーマ',
    settingsBgHeader: '背景テーマ',
    videoBgToggle: '動画背景モード',
    videoBgDesc: 'キャンバスの背後で高FPSのMP4動画をループ再生',
    bgFloatingTetris3D: '浮遊テトリス 3D',
    bgCyberMatrix: 'サイバーマトリックス',
    bgTechBlueprint: 'テックブループリント',
    bgSunset80s: 'サンセット80s',
    bgDeepCosmos: 'ディープコスモス',
    bgCyberCity: 'サイバーシティ',
    bgCyberTunnel3D: 'サイバートンネル 3D',
    bgNeonHighway3D: 'ネオンハイウェイ 3D',
    bgClassicGrid: 'サイバーマトリックス',
    bgMinimalTetris: 'ミニマルテトリス (2D)',
    bgArcadeCyberpunk: 'アーケードサイバーパンク (2D)',
    bgGlass3D: 'ガラステトリス 3D',
    bgTetrisWall3D: 'テトリスウォール 3D',
    bgMatrix3D: 'テトリスマトリックス 3D',
    bgFlappyBird3D: 'テトリスマトリックス 3D',
    tabLocal: '📱 ローカル',
    tabGlobal: '🌍 グローバル',
    globalTop5Title: '世界 TOP 5',
    globalLeaderboardEmpty: 'まだ記録がありません。プレイして最初のスコアを刻もう！',
    enterTagPrompt: '3文字のタグを入力:',
    submitBtn: 'スコアを登録',
    submittedBadge: '✓ 送信完了！',
    globalRankBadge: '世界ランク #',
    offlineNotice: 'オフライン (ローカルキャッシュ)',
    tagPlaceholder: 'AAA',
    // Daily Missions
    missionsTitle: 'デイリーミッション',
    missionsSubtitle: '毎日のタスクをクリアして限定ネオンバッジを獲得しよう！',
    missionsButton: '🎯 ミッション',
    missionsBadgeUnlocked: '新バッジ解放！',
    missionRotateTitle: '1回のプレイで10回回転する',
    missionRotateDesc: 'ゲートを抜ける前にブロックの回転操作を極める',
    missionScoreTitle: 'スコア5を達成する',
    missionScoreDesc: '1回のプレイでレーザーゲートを5つ突破する',
    missionGamesTitle: '今日3回プレイする',
    missionGamesDesc: '毎日のアーケード挑戦を続けよう',
    missionClaimBtn: 'バッジを受け取る',
    missionClaimedBadge: '✓ 獲得済み',
    missionProgressLabel: '進行状況',
    badgeSpinner: 'スピナー',
    badgeMarksman: 'マークスマン',
    badgeSurvivor: 'サバイバー',
    badgesTitle: 'デイリーバッジ',
    missionsAllCompleted: '本日のデイリーミッション達成！🎉',
    floatingControlsGuide: '▲ ジャンプ • ▼ 急速落下 • ↻ 回転',
    comboText: 'コンボ',
    comboMultiplierLabel: '倍率',
    comboGuideLabel: '⚡ コンボ倍率',
    comboGuideDesc: 'ミスなく連続でゲートをくぐり抜けるとスコア倍率アップ (2x, 3x, 4x)！',
    ctrlFastFall: '急速落下',
    fastFallLabel: '急速落下 / ダイブ',
    fastFallDesc: 'FAST FALLボタン長押しで急降下し、低い位置の狭いゲートを抜けます。',
    speedUpAlert: 'スピードアップ！',
    speedLevel: '速度',
    clearLeaderboardBtn: 'グローバルスコアを消去',
    clearLeaderboardConfirm: 'グローバルランキングのスコアをすべて消去しますか？',
    leaderboardClearedToast: 'グローバルスコアを消去しました！',
    howToPlayToggle: '遊び方・操作方法',
    howToPlayHide: '▲ 説明を閉じる',
    resetInstructionsBtn: '操作ガイドを再表示 (2回)',
    instructionsResetToast: 'ガイドをリセットしました！次の2回表示されます。',
    shieldPowerupName: '無敵シールド',
    shieldActiveBadge: 'シールド待機中 (1回防御)',
    shieldSavedAlert: 'シールドが激突を防ぎました！',
    shieldDesc: '浮遊シールドを獲得すると、1回の衝突を安全に防ぐことができます！',
    chooseBlockTitle: 'ブロック選択',
    blockAdaptive: 'レベル変化 (適応型)',
    legalLink: '利用規約・プライバシー',
    privacyPolicy: 'プライバシーポリシー',
    termsOfService: '利用規約',
    reviveWatchAdBtn: '無料復活 ▶',
    revivingWaitText: '⏳ ゲームに戻ると復活します...',
    revivedAlert: '+1 エクストラライフ！',
    getFreeShieldBtn: '🛡️ GET FREE SHIELD',
    freeShieldReadyBtn: '✓ 無料シールド準備完了 (+1)',
    freeShieldGrantedToast: '🛡️ 次のプレイで使える無敵シールド(+1)を獲得しました！',
    videoAdTitle: 'リワード動画広告',
    videoAdRewardRevive: '復活 (+1 エクストラライフ)',
    videoAdRewardShield: '+1 無料無敵シールド',
    videoAdRewardInterstitial: 'スコア送信完了',
    videoAdContinueMenu: 'メインメニューへ進む',
    videoAdSecondsRemaining: 'リワードまで',
    videoAdRewardReady: '🎉 リワード獲得可能！',
    videoAdClaimBtn: 'リワードを受け取って続行',
    videoAdVisitSponsor: 'スポンサーを見る',
    videoAdCloseEarlyWarning: 'リワードを受け取るにはもう少し視聴してください！',
    videoAdKeepWatching: '視聴を続ける',
    videoAdCloseWithoutReward: '受け取らずに閉じる',
    videoAdLoading: '動画広告を読み込み中...',
    noAdAvailable: '現在利用可能な広告はありません。後でもう一度お試しください',
    adFailedToLoad: '広告の読み込みに失敗しました。もう一度お試しください。',
    videoAdRewardPlayAgain: '次のゲームを開始',
    removeAdsPassTitle: '広告削除パス',
    removeAdsPassDesc: '再プレイ時の動画広告を常にスキップします。',
    removeAdsPassActiveBadge: '有効 (広告なし)',
    removeAdsPassBuyBtn: '広告削除パスを取得',
    gamesPlayedLabel: 'プレイ回数',
    nextAdInLabel: '次の広告まで',
    fullscreenEnter: '全画面表示',
    fullscreenExit: '全画面を解除',
    offlineAdTitle: 'インターネット接続がありません',
    offlineAdMessage: 'リワード動画広告を読み込むにはインターネット接続が必要です。接続を確認してもう一度お試しください。',
    offlineRetryBtn: '再試行',
    offlineCloseBtn: '閉じる',
    adBufferingTimeout: '動画広告の読み込みがタイムアウトしました。接続を確認して再試行してください。',
  },
};
