VOICE TRANSLATOR 3.0 — 10 gjuhë
1. Ngarko të gjithë skedarët në një folder në Hostinger, me HTTPS. Zëvendëso edhe sw.js.
2. Hape adresën HTTPS direkt në Chrome në Android (jo content:// nga Downloads).
3. Prek Allow microphone / Lejo mikrofonin. Lejo qasjen në dritaren e Chrome.
4. Nëse leja është bllokuar më herët, ndrysho lejet e aplikacionit Chrome dhe të faqes, pastaj provo sërish. Kontrollo Microphone access në Quick Settings.
5. Prek njërën prej dy gjuhëve për të folur. Teksti përkthehet automatikisht kur shfletuesi e njeh zërin.
6. Instalo nga menuja e Chrome. Nëse versioni i vjetër vazhdon të shfaqet, rihape faqen online; nëse duhet, pastro cache/site data dhe instalo përsëri.

Leja nuk mund të detyrohet nga HTML. Njohja e zërit dhe leximi varen nga mbështetja e shfletuesit dhe gjuhët e pajisjes. Përkthimi online përdor MyMemory dhe ka kufizime; mos dërgo të dhëna konfidenciale. Frazat e integruara punojnë offline. Testimi në Android është i nevojshëm.


v3.1 — Voice & accent: choose actual voices per target language, remember preferences, preview voice, and avoid mismatched-language fallback. Available accents depend on the device/browser speech engine. Cache updated for PWA upgrades.


v3.2 — Speech volume control (100% by default), media-volume guidance, microphone opening and listening animations, sound activity indication, and automatic reset after stop/result/error. Device media volume remains under Android control.


v3.3 — Professional mobile-first interface, navy/cobalt and teal palette, compact language and microphone controls, clear source/result panels, collapsible voice settings and improved focus visibility. Translation and voice scripts unchanged.


v3.4 — Added Italian (it-IT), Croatian (hr-HR), and Greek (el-GR). 13 languages, 156 directional language pairs, eight common offline phrases in all languages, native-locale recognition and device voice selection. Existing Albanian–Turkish offline phrase set, v3.3 UI, microphone animation and volume controls retained. Actual online service and device voice availability may vary.


v3.5 — Live interim speech-to-text in the source field, final transcript auto-translation, graceful microphone stop, preserved partial text on recognition failure, actionable error messages and keyboard dictation fallback. Browser/device speech recognition remains required.


v3.6 — If the browser does not expose a matching speech synthesis voice, request the target locale from the system without explicitly choosing an unrelated voice. Keep manual voice testing enabled; provide Samsung voice data setup instructions and playback error feedback. Actual locale playback depends on device support and may fall back to another accent.


v3.7 — iPhone/iPad PWA installation help, platform-specific permission and voice data instructions, safe-area layout and input sizing. Recognition timeout and cleanup, graceful finalization before automatic speech, playback start timeout, manual playback on user-activation restrictions, and lifecycle cleanup. Tested via simulated speech recognition and static checks; physical iOS and Android device testing is still required. Safari/Home Screen speech API and supported languages vary by version; keyboard dictation remains the fallback.


v3.8 — Optional experimental local multilingual Whisper Tiny speech-to-text via Transformers.js 3.8.1, WASM single-thread worker and MediaRecorder with iOS MP4 preference. First model download requires internet and significant storage/memory. Audio is processed locally by the worker; translated text still uses MyMemory. Short recordings (25 seconds); review transcript before translation. System speech and keyboard dictation remain available. The local engine is beta; actual model download, audio decoding and iOS execution require device testing. No guarantee of native-level language/voice coverage.


v4.0 — Responsive desktop workspace with side-by-side source/translation, wide conversation panel, desktop keyboard-accessible language menus, and locally bundled SVG country flags for all 13 languages. Flag artwork from lipis/flag-icons (MIT; see flags/LICENSE). Native language selection retained on smaller screens. Core voice/translation logic unchanged; visual and device testing pending.


v5.0 — Live turn-taking (system ASR, beta), image OCR via Tesseract.js, opt-in local history and favorites, approximate pronunciation and slow speech, seven travel phrase categories for 13 languages, full-screen reading, dark/system themes, browser-native AI offline pair download where supported, text language suggestion and experimental Whisper automatic language mode. No new paid API or backend. Native translation/detection availability and OCR/ASR models require actual browser tests; online fallback is explicit. Static syntax and DOM reference checks performed.


v5.1 — Online input limit raised to 5,000 Unicode characters per job using sequential UTF-8-safe segmentation (maximum 500 bytes/request). Existing anonymous provider quota remains 5,000 characters/day, subject to provider enforcement; no quota bypass. Local AI retains 12,000-character input limit. Progress, cancellation, explicitly labeled partial results and character counter added. Chunking may reduce cross-sentence context. Syntax and multilingual segmentation tests passed.


v6.0 — Face-to-Face two-way rotated mobile view and desktop split; Smart Reply phrase templates (13 languages) with context and tone, optional browser-local LanguageModel suggestions and rewriting; back-translation verification; session extracts and optional AI summary; local exact-match bilingual dictionary; QR Room (experimental PeerJS Cloud signaling, WebRTC data, random invite token, host approval). Room and AI may be unsupported depending on device/network; no paid backend. No guarantee of medical accuracy or provider availability. Static JS syntax and DOM reference checks completed; real browser/network testing pending.


v6.1 — Albanian preference sq-AL before sq-XK; experimental dedicated Edon (sq_AL) Piper local voice when no native Albanian (Albania) voice is available or selected explicitly. Strict same-language native voices across 13 languages; no foreign-language system fallback. Device voice audit, stop playback, long-text segmentation. Model and runtime downloaded on demand; mobile audio may require a tap. Actual inference and pronunciation require device testing.


v6.2 — Simple default translator screen; QR Room, Face-to-Face and camera one tap away. Other features and settings grouped in More; native and local Albanian voice automatic selection retained. Voice playback progress and Stop are on the result screen; microphone permission troubleshooting shown only when needed. If system speech recognition is absent, use local recognition when supported. All previous features retained. Syntax and DOM IDs checked; physical device testing pending.


v7.0 — 100 selectable text-translation languages (provider availability varies; MyMemory ISO/RFC locale codes), searchable flag language pickers on phones and desktops, safe partial support for OCR and local speech; existing 13-language offline phrasebook preserved. QR Room v2: up to six participants using host-relayed WebRTC text messages, recipient-side translation, invitation sharing, 10-minute initial invitation, review-before-send speech dictation, optional incoming text-to-speech and per-message listening. No persistent room or voice calls/raw audio storage. Group connectivity and provider coverage require real-device testing. Existing local Albanian voice and simple home UI retained. Additional flags loaded from flagcdn.com with country-code fallback.


v7.1: Albania-only sq-AL speech preference; neural system voice or dedicated Edon Piper local fallback; slower playback; 100 localized speech test samples and individual audition buttons; locale alias handling and Mandarin filtering. Simulated locale/sample tests for 100 languages, JS/DOM checks. Actual speech quality and device availability require physical listening tests.


v7.2 — Automatic interface language follows explicit first-language choice and is stored separately from translation direction. Albanian plus 24 built-in main UI language packs, expanded English/Turkish labels and selected help text. English fallback for other languages and optional installed browser Translator for known UI strings; no use of MyMemory quota. User conversation text excluded. Some advanced instructions/status messages still in original language; no claim of complete localization for all 100 languages.


v8.0 — Voice Translator Next mobile-first visual redesign: fixed bottom navigation, More bottom sheet, language search sheets, original/result cards, two distinct thumb-friendly microphone buttons (existing bidirectional flow), QR and Face-to-Face shortcuts, color-coded feature screens, QR message hierarchy, theme toggle, share translation action, live waveform and camera capture entry. Desktop responsive layout and dark theme retained. All existing controls retained; no new calls or camera streaming features implied. Syntax, markup and DOM IDs validated; physical phone/browser visual tests pending.


v8.1 — MobTranslate official brand at https://mobtranslate.app/. Preserves v8.0 redesign and all existing translation features; updates app title, metadata, manifest, localized installation copy, share title, indigo M/two-way arrow icons, and offline cache. No DNS changes. HTTPS certificate is managed separately by GitHub Pages.


v8.2 — Voice-first compact mobile layout. Microphones directly below shared language selectors; no duplicate flags in text/result cards. Independent Live screen with shared language selector, active speaker, waveform, current text and translation, chronological transcript with audio replay and manual review fallback. Existing translation logic retained; syntax, IDs and markup checked. Physical mobile/voice testing pending.


v8.3 — QR Room progressive disclosure: clean setup, invitation link only when joining, host QR and share controls only when invitation is ready, chat composer only when connected, compact help and advanced options. Existing six-person protocol, approval, encryption transport and translation flow unchanged. Real two-device testing pending.


v8.4 — Camera progressive workflow: capture/import cards, photo preview and OCR controls only after image selection, editable OCR review within Camera before explicit translation, cancel/retry, help collapsed. OCR uses the first selected language; translation transfers reviewed text into normal workspace. No actual OCR/device testing performed.


v8.5 — English default for new installations; automatic interface follows first selected language on selection, swap and restored entry. Existing saved pairs preserved. Fixed English, Albanian or Italian UI option in Settings. Versioned locale file prevents stale caches. Expanded English and Italian navigation, settings, camera, QR Room and common statuses. Some advanced instructions and dynamic messages remain untranslated. Syntax and DOM checks passed.


v8.6 — Localized language names across all 100 choices, selectors, microphones and room language menu. Complete English and Albanian labels; other interface locales use Intl.DisplayNames with English fallback when unavailable. Native names shown when distinct and supported, search includes English, Albanian, original names and codes. Alphabetical sorting, selected checkmark and reset scroll on opening. Existing language codes and translation integrations unchanged.


v8.7 — Natural voice selection: rank reported neural/natural/premium and enhanced voices higher than basic voices, preserve user-selected voices and Albanian sq-AL constraint, use near-normal language-dependent speaking rates and sentence-aware UTF-8 chunking, retain slower reading. Retry same-language voices only before a failed utterance starts; Albanian Edon may fall back to installed sq-AL voice before playback if model fails. No new cloud TTS provider or paid API. HD label reflects reported voice names, not independently verified sound quality. Actual audio quality/device coverage requires listening tests.


v8.8 — Camera-specific OCR source and translation target, independent of main pair. Optional center crop, bounded image rescaling, sparse text recognition and low-confidence contrast retry, uncertainty warning and editable review, in-camera translated result with listen/stop/copy. No automatic language detection promised; source must be selected. Image processed locally; online translation sends reviewed text to existing provider. Actual camera OCR accuracy remains to be tested.


v8.9 — Accessible QR room setup, inline three-step instructions, camera QR scanning using jsQR 1.4.0 (Apache-2.0; https://github.com/cozmo/jsQR), photo QR import and paste fallback, same-origin invitation validation, explicit join confirmation, larger buttons and chat composer. Camera frames decoded locally; camera stops on navigation or cancel. Existing host consent and privacy disclosure retained. Actual cross-network phone and camera tests pending.


v9.0 — Fix unsupported UI language fallback: effective interface locale is English when no bundled locale exists, including language selectors, sorting and status labels. Translation language codes remain unchanged. Removed technical fallback note, localized QR connection/status strings and refresh them on interface language changes; compact room instructions. Some advanced technical messages still use fallback/original text. No change to OCR or WebRTC protocol.


v9.1 — Stability audit. Local mic second tap finishes instead of discarding; Live stops on pair changes and retains user's microphone preference; hidden room mic released; Canonical QR invitations accept both / and /index.html; accessible manual share fallback; Room re-entry, duplicate handling, locale status and stored language consistency; Camera timeout, empty output, cancellation and duplicate-submit handling; Restore share button, lazy 100-language voice audit, translate dynamic microphone/help strings; Offline worker cache now matches versioned ASR URL; PWA opens canonical home. Syntax, DOM references and balanced body markup validated. Browser/device/external provider operation not guaranteed.


v9.2 — Dedicated desktop workspace at widths 900px and above: sticky left navigation, aligned two-column translation and microphone controls, full-width independent feature screens, desktop language dropdowns, QR actions, side-by-side OCR review, and Face-to-Face layout. Mobile uses display:contents wrapper and retains prior styles. Existing JS interactions unchanged. HTML and syntax checks passed; visual browser testing pending.


v9.3 — Suppress native context menus app-wide using a capturing contextmenu listener. Text selection, normal editing, keyboard shortcuts and app copy buttons remain available. Browser/OS overrides can bypass this UI restriction; it is not source-code protection. Syntax and simulated event checks passed.


v9.4 — Dark by default for new users, preserving explicit light/dark/system preferences. Pre-paint theme bootstrap and dark manifest colors. Adaptive desktop/mobile/landscape viewport sizing, compact low-height layouts, long text scrolls within fields. Duplicate shortcuts hidden on shorter screens; Face-to-Face remains in More and QR Room in navigation. Document scrolling remains available for small windows, expanded content, keyboard and zoom accessibility. Seven theme simulations and static syntax, HTML/CSS and DOM checks passed. Actual browser rendering not yet measured.


v9.5 — Navy & Gold professional identity based on the supplied promotional reference. Dark navy background, restrained gradients, warm gold primary actions and result accents, matching 192/512px app icons using the existing M/arrows mark, editorial desktop tagline, consistent light and dark themes across modules. No cartoons, stock illustrations, added libraries or dummy features. v9.4 responsive viewport sizing retained; no functional JS changes except theme color values. Syntax, balanced markup/CSS and existing DOM references passed. Actual visual/device testing pending.


v9.6 — Expanded Chinese UI to cover all English pack keys, added core install/help translations, explicit interface locale choices for bundled packs, always visible install control (shows installed status in standalone, browser install prompt or instructions otherwise), compact dictation hint. Other partial locale packs still have English fallback; some technical messages and advanced help are not fully localized. Six Chinese UI lookup tests and syntax/DOM checks passed. Physical browser install testing pending.


v9.7 — Clarify Android WebAPK installation versus browser shortcuts. Browser-aware install instructions, native install prompt outcome handling, standalone launch detection, refreshed icon URLs and offline cache. Manifest identity and standalone display preserved. Six simulated browser/install states passed. Browser controls actual installation; Edge Android may create only shortcuts. No APK or Play Store release; real installation must be tested on device.
