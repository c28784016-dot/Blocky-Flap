import React, { useState } from 'react';
import { Shield, FileText, X, Check, Lock, Info, ExternalLink } from 'lucide-react';
import { Language, Translations } from './i18n';
import { NeonTheme } from './themes';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  t: Translations;
  currentTheme: NeonTheme;
}

export function LegalModal({ isOpen, onClose, lang, t, currentTheme }: LegalModalProps) {
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms'>('privacy');

  if (!isOpen) return null;

  const isTl = lang === 'tl';
  const isEs = lang === 'es';
  const isJa = lang === 'ja';

  return (
    <div
      id="legal-modal-overlay"
      className="fixed inset-0 z-[10000] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        id="legal-modal-card"
        className="relative w-full max-w-md max-h-[88vh] bg-slate-900/95 border rounded-2xl p-4 sm:p-5 shadow-2xl text-slate-200 flex flex-col overflow-hidden"
        style={{
          borderColor: `${currentTheme.primaryGlow}77`,
          boxShadow: `0 0 35px ${currentTheme.primaryGlow}33`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center border"
              style={{
                borderColor: `${currentTheme.primaryGlow}88`,
                backgroundColor: `${currentTheme.primaryGlow}22`,
                color: currentTheme.primaryGlow,
              }}
            >
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h3
                className="font-black text-sm sm:text-base tracking-wider uppercase leading-none"
                style={{ color: currentTheme.primaryGlow }}
              >
                {isTl ? 'LEGAL AT PRIVACY' : isEs ? 'LEGAL Y PRIVACIDAD' : isJa ? '利用規約とプライバシー' : 'LEGAL & PRIVACY'}
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5">BLOCKY FLAP ARCADE</p>
            </div>
          </div>
          <button
            id="close-legal-modal-btn"
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800/80 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white transition"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-950/70 border border-slate-800/90 rounded-xl my-3 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`py-1.5 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              activeTab === 'privacy'
                ? 'bg-slate-800 text-cyan-300 border border-cyan-500/50 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{isTl ? 'Patakaran sa Privacy' : isEs ? 'Política de Privacidad' : isJa ? 'プライバシーポリシー' : 'Privacy Policy'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('terms')}
            className={`py-1.5 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              activeTab === 'terms'
                ? 'bg-slate-800 text-yellow-300 border border-yellow-500/50 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{isTl ? 'Mga Tuntunin' : isEs ? 'Términos' : isJa ? '利用規約' : 'Terms & Conditions'}</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs text-slate-300 leading-relaxed custom-scrollbar">
          {activeTab === 'privacy' ? (
            /* PRIVACY POLICY CONTENT */
            <div className="space-y-3">
              <div className="p-2.5 rounded-xl bg-cyan-950/30 border border-cyan-500/30 flex items-start gap-2 text-cyan-200">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-cyan-400" />
                <p className="text-[11px] leading-snug">
                  {isTl
                    ? 'Ang Blocky Flap ay binuo nang may matinding paggalang sa iyong pagkapribado. Hindi kami nangongolekta ng anumang personal na impormasyon tulad ng pangalan, email, o passwords.'
                    : isEs
                    ? 'Blocky Flap se diseñó respetando tu privacidad. No recopilamos información personal como nombres, correos o contraseñas.'
                    : isJa
                    ? 'Blocky Flapはお客様のプライバシーを最優先に設計されています。氏名、メールアドレス、パスワードなどの個人情報は一切収集しません。'
                    : 'Blocky Flap is designed with privacy-first principles. We do not collect personal identities, emails, phone numbers, or passwords.'}
                </p>
              </div>

              <div>
                <h4 className="font-black text-slate-100 text-xs uppercase mb-1">
                  1. {isTl ? 'Anong Impormasyon ang Ginagamit' : 'Information We Process'}
                </h4>
                <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
                  <li>
                    <strong className="text-white">Local Storage: </strong>
                    {isTl
                      ? 'Naka-save lamang sa iyong browser o device ang iyong napiling audio (on/off), kulay ng tema, wika, high score, at daily missions progress. Walang account na kailangan.'
                      : 'Saved strictly on your local browser/device: sound settings, theme selection, chosen language, high scores, and daily missions.'}
                  </li>
                  <li>
                    <strong className="text-white">Global Leaderboard: </strong>
                    {isTl
                      ? 'Kapag nagpasa ka ng score, 3-titik na arcade initials (hal. "AAA"), score, at petsa lamang ang ipinapadala sa server. Walang IP address o device tracker na iniuugnay dito.'
                      : 'When voluntarily submitting a score, only your 3-letter arcade tag (e.g., "AAA"), score, and date are transmitted. No personal identifiers are linked.'}
                  </li>
                </ul>
              </div>

              <div>
                <h4 className="font-black text-slate-100 text-xs uppercase mb-1">
                  2. {isTl ? 'Patakaran sa Rewarded Video Ads (VAST 3.0)' : isEs ? 'Publicidad en Video Recompensada' : isJa ? 'リワード動画広告ポリシー' : 'Rewarded Video Ads & Disclosures'}
                </h4>
                <p className="text-[11px] text-slate-300">
                  {isTl
                    ? 'Nagtatampok ang laro ng opsyonal na Rewarded Video Ads (sa pamamagitan ng HilltopAds VAST 3.0) para sa libreng Revive, Shield, o Daily perks. Ipinapakita lamang ang video kapag kusang pinili ng manlalaro (opt-in). Walang personal identification, walang password o email tracking, at tanging anonymous ad completion beacons lamang ang ginagamit upang i-verify ang in-game bonus.'
                    : isEs
                    ? 'El juego incluye anuncios de video recompensados opcionales (vía HilltopAds VAST 3.0) para revivir o escudo gratis. Solo se muestran cuando el jugador decide verlos voluntariamente. No se recopilan datos personales.'
                    : isJa
                    ? '本ゲームには、任意の無料リワード動画広告（HilltopAds VAST 3.0経由）が含まれます。プレイヤーが自主的に選択した場合のみ表示され、個人情報の追跡は行われません。'
                    : 'The game features strictly optional Rewarded Video Ads (via HilltopAds VAST 3.0 protocol) for free Revives and Shield power-ups. Ads only run when players explicitly tap to watch. No personal identity or private browsing history is collected.'}
                </p>
              </div>

              <div>
                <h4 className="font-black text-slate-100 text-xs uppercase mb-1">
                  3. {isTl ? 'Pagkapribado ng mga Bata (COPPA/GDPR-K)' : "Children's Privacy"}
                </h4>
                <p className="text-[11px] text-slate-300">
                  {isTl
                    ? 'Angkop ang laro para sa lahat ng edad. Dahil hindi kami nangongolekta ng personal na datos, sumusunod kami sa mga pamantayan ng COPPA at child safety laws.'
                    : 'Our casual arcade game is safe for players of all ages and does not knowingly collect personal data from children or minors.'}
                </p>
              </div>

              <div>
                <h4 className="font-black text-slate-100 text-xs uppercase mb-1">
                  4. {isTl ? 'Pagbura ng Datos (Data Deletion)' : 'Data Control & Deletion'}
                </h4>
                <p className="text-[11px] text-slate-300">
                  {isTl
                    ? 'Maaari mong burahin ang iyong local data anumang oras sa pamamagitan ng pag-clear ng browser data o gamit ang Reset button sa Settings. Ang Global Leaderboard ay may direktang "Clear" button din sa Settings.'
                    : 'You can erase your local data at any time by clearing browser cache/local storage. You can also clear global leaderboard scores anytime via the in-game Settings.'}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-800 text-[10px] text-slate-400">
                <span>{isTl ? 'May tanong?' : 'Contact / Developer Email:'} </span>
                <span className="font-mono text-cyan-400">h73480794@gmail.com</span>
              </div>
            </div>
          ) : (
            /* TERMS & CONDITIONS CONTENT */
            <div className="space-y-3">
              <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/30 flex items-start gap-2 text-amber-200">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                <p className="text-[11px] leading-snug">
                  {isTl
                    ? 'Sa paglalaro ng Blocky Flap, sumasang-ayon ka sa mga sumusunod na simpleng alituntunin para sa maayos at masayang laro.'
                    : isEs
                    ? 'Al jugar Blocky Flap, aceptas estos términos diseñados para un juego justo y entretenido.'
                    : isJa
                    ? 'Blocky Flapをプレイすることにより、本利用規約に同意したものとみなされます。'
                    : 'By accessing or playing Blocky Flap, you agree to these simple terms for fair and safe casual gaming.'}
                </p>
              </div>

              <div>
                <h4 className="font-black text-slate-100 text-xs uppercase mb-1">
                  1. {isTl ? 'Lisensya at Paggamit' : 'License & Intended Use'}
                </h4>
                <p className="text-[11px] text-slate-300">
                  {isTl
                    ? 'Ang Blocky Flap ay isang libreng retro-style arcade game para sa personal na libangan lamang. Ipinagbabawal ang muling pagbebenta o pamamahagi nang walang pahintulot.'
                    : 'Blocky Flap is provided as a free, casual arcade game for personal, non-commercial entertainment purposes.'}
                </p>
              </div>

              <div>
                <h4 className="font-black text-slate-100 text-xs uppercase mb-1">
                  2. {isTl ? 'Makatarungang Paglalaro (Fair Play)' : 'Fair Play & Conduct'}
                </h4>
                <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
                  <li>
                    {isTl
                      ? 'Bawal gumamit ng bastos, mapanira, o malaswang salita sa 3-letter arcade tags.'
                      : 'Players must not submit offensive or inappropriate characters in leaderboard tags.'}
                  </li>
                  <li>
                    {isTl
                      ? 'Ipinagbabawal ang paggamit ng bots, automated scripts, o exploits upang manipulahin ang scores.'
                      : 'Automated scripts, bots, or unauthorized memory injection to fabricate leaderboard scores are prohibited.'}
                  </li>
                </ul>
              </div>

              <div>
                <h4 className="font-black text-slate-100 text-xs uppercase mb-1">
                  3. {isTl ? 'Ari-ariang Intelektwal (IP Homage)' : 'Intellectual Property & Homage'}
                </h4>
                <p className="text-[11px] text-slate-300">
                  {isTl
                    ? 'Ang orihinal na game mechanics, visual cyberpunk themes, at audio programming ay likha ng mga gumawa nito bilang pagpupugay sa klasikong arcade at puzzle genres.'
                    : 'Game implementation, original visuals, audio synthesis, and cyberpunk themes are the property of the creators, paying homage to classic puzzle and arcade genres.'}
                </p>
              </div>

              <div>
                <h4 className="font-black text-slate-100 text-xs uppercase mb-1">
                  4. {isTl ? 'Virtual Perks at Rewarded Ads' : 'Virtual Perks & In-Game Items'}
                </h4>
                <p className="text-[11px] text-slate-300">
                  {isTl
                    ? 'Ang mga in-game reward, badges, shields, at revives mula sa gameplay o boluntaryong panonood ng VAST Rewarded Ads ay virtual items para sa laro lamang. Wala itong katumbas na totoong pera, hindi naililipat (non-transferable), at hindi maikakalakal.'
                    : 'All badges, power-ups, shields, and revives unlocked through gameplay or voluntary rewarded video ads are strictly virtual in-game items. They hold zero monetary value and cannot be exchanged for real currency.'}
                </p>
              </div>

              <div>
                <h4 className="font-black text-slate-100 text-xs uppercase mb-1">
                  5. {isTl ? 'Limitasyon ng Pananagutan' : 'Disclaimer of Warranty'}
                </h4>
                <p className="text-[11px] text-slate-300">
                  {isTl
                    ? 'Ang laro ay ibinibigay nang "as-is" nang walang anumang hayag o ipinahiwatig na warranty. Hindi kami mananagot sa anumang pagkaantala o pagkawala ng local save data.'
                    : 'The game is provided "as is" without warranties of any kind. We are not liable for incidental losses such as lost local game progress.'}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-800 text-[10px] text-slate-400">
                <span>{isTl ? 'Huling Na-update: Oktubre 2026' : 'Last Updated: October 2026'}</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 text-[10px] text-slate-400">
            <span className="flex items-center gap-1">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isTl ? 'Opisyal na Patakaran' : 'Official Policy'}</span>
            </span>
            <span>•</span>
            <a
              href="./blocky-flap.apk"
              download="blocky-flap.apk"
              className="hover:text-cyan-300 transition underline underline-offset-2 flex items-center gap-1"
              title="Download Android APK"
            >
              <span>{isTl ? 'APK I-download' : 'Download APK'}</span>
            </a>
          </div>
          <button
            id="legal-agree-close-btn"
            type="button"
            onClick={onClose}
            className="py-1.5 px-4 rounded-xl font-black text-xs uppercase tracking-wider text-slate-950 shadow-md active:scale-95 transition"
            style={{
              background: `linear-gradient(135deg, ${currentTheme.primaryGlow}, ${currentTheme.secondaryGlow})`,
              boxShadow: `0 0 14px ${currentTheme.primaryGlow}55`,
            }}
          >
            {isTl ? 'Naiintindihan Ko (OK)' : 'I Understand (OK)'}
          </button>
        </div>
      </div>
    </div>
  );
}
