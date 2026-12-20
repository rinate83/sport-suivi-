// =====================================================================
// Bogatyr v7.1 : tracé GPS
//  • Course GPS en direct : carte, chrono, distance, allure, temps au km annoncés, pente, dénivelé, pause auto
//  • Tracé des séances (GPS, fichiers GPX/TCX/FIT, Strava) : carte colorée selon la vitesse, profil d’altitude, temps au km
//  • Connexion Strava : import automatique des activités (via le serveur, jetons en lecture seule)
// Les tracés sont gardés dans la base du téléphone (IndexedDB), pas dans la sauvegarde principale (trop lourds).
// =====================================================================
// Fond de carte : OpenFreeMap (données OpenStreetMap) — gratuit, sans clé, sans compte, sans cookie.
const MAP_STYLES = ['https://tiles.openfreemap.org/styles/dark', 'https://tiles.openfreemap.org/styles/liberty'];
const ll = p => [p[1], p[0]]; // [lat, lon] → [lon, lat]
// ---------- calculs sur un tracé : points [lat, lon, altitude|null, secondes] ----------
const hav2 = (a, b) => { const R = 6371000, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r, x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(x))); };
const fmtPace = (sec, m) => m > 0 ? pace(sec / 60 / (m / 1000)) : '—';
const fmtClock = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + pad(m) : m) + ':' + pad(s % 60); };

// ---------- course GPS en direct ----------
const GPS_KEY = 'apexfit_gps';
let G = null;
const GSP = { course: { n: 'Course', ic: '🏃', vmax: 9, ap: .7 }, velo: { n: 'Vélo', ic: '🚴', vmax: 25, ap: 1.5 }, marche: { n: 'Marche', ic: '🚶', vmax: 4, ap: .35 }, ski: { n: 'Ski', ic: '⛷️', vmax: 40, ap: .5 } };
const gpsElapsed = () => G && G.go !== false && (G.go || !G.warm) ? (G.paused ? G.run : G.run + (Date.now() - G.t0) / 1000 * ((G.sim && G.sim.x) || 1)) : 0; // v20.1 : simulation accélérée possible

// ---------- Strava ----------
const STV = () => S.strava || {};
const STRAVA_TYPE = t => { t = String(t || ''); return /Ski|Snowboard|Kitesurf|Surf|Windsurf/.test(t) ? 'ski' : /Tennis|Padel|Badminton|Squash|Pickleball|Racquet/.test(t) ? 'raquette' : /Soccer|Football|Basket|Rugby|Volley|Hockey/.test(t) ? 'collectif' : /Climb/.test(t) ? 'escalade' : /Box|Martial|Judo|Kick/.test(t) ? 'combat' : /Row/.test(t) ? 'ergo' : /Run|Trail/.test(t) ? 'course' : /Ride|Velomobile|Handcycle/.test(t) ? 'velo' : /Swim/.test(t) ? 'natation' : /Walk|Hike/.test(t) ? 'marche' : /Weight|Crossfit|Workout/.test(t) ? (/Weight/.test(t) ? 'muscu' : 'hiit') : /Yoga|Pilates|Stretch/.test(t) ? 'mobilite' : 'autre'; }; // seuls les sports suivis par Bogatyr (les autres vont dans « Autre sport »)
