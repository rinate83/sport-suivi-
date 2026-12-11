// ===================== v7.8 — GPS haute précision =====================
// 1) le GPS démarre AVANT le compte à rebours et attend un signal précis (calibrage)
// 2) filtre de Kalman (position + vitesse Doppler) : supprime le bruit et les points aberrants en direct
// 3) lissage avant/arrière (Rauch-Tung-Striebel) à l’enregistrement : tracé final encore plus fidèle
// 4) tracé gardé jusqu’à 4 000 points (simplification qui conserve les virages)

const KF_SA = { course: 1.2, marche: .8, velo: 2.5, ski: 3.5 }; // accélération typique (m/s²)
const kfCopy = a => ({ x: a.x.slice(), P: [a.P[0].slice(), a.P[1].slice()] });
