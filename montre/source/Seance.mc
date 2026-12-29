// La séance : lecture du plan envoyé par Bogatyr, enchaînement des séries, adaptation des charges.
// Mêmes règles que l'appli (seance.js : feelSet, setIn, roundStep, loadStep ; bibliotheque.js : nextSet, afterSet).
using Toybox.Lang;
using Toybox.Math;
using Toybox.Time;
using Toybox.Application.Storage;

// un exercice (tableau)
enum { X_NOM, X_REPOS, X_SS, X_KG, X_EQ, X_GROS, X_COTE, X_RIR, X_CIBLE, X_NOTE, X_SOIN, X_UNITE, X_SETS, X_LAISSE }
// une série (tableau)
enum { Z_TEMPS, Z_VAL, Z_KG, Z_TYPE, Z_REPOS, Z_FAIT, Z_RESS, Z_QUAND }

module Seance {
    var cfg = null;      // { "k", "t", "fc", "r0".."w2" }
    var nom = "";
    var cle = "";
    var minutes = 0;
    var echauf = 0;
    var place = 5;       // secondes pour se placer avant un exercice chronométré
    var X = [];
    var i = 0;
    var j = 0;
    var t0 = 0;          // début (secondes)
    var pause = 0;       // début de la pause en cours, 0 sinon
    var mal = 0;         // une douleur a été signalée
    var sale = false;    // quelque chose a changé : à dire au téléphone
    var vers = 0;        // nombre de changements d'exercices reçus du téléphone
    var curseur = 0;     // dernier message reçu du téléphone

    function maintenant() { return Time.now().value(); }

    // morceau de texte ; vide si les bornes le sont (substring renvoie null dans ce cas)
    function bout(s, a, b) { if (a >= b) { return ""; } var r = s.substring(a, b); return r == null ? "" : r; }
    function couper(s, sep) {
        var r = [], p = s.find(sep);
        while (p != null) {
            r.add(bout(s, 0, p));
            s = bout(s, p + 1, s.length());
            p = s.find(sep);
        }
        r.add(s);
        return r;
    }
    function ent(s) { var n = s == null ? null : s.toNumber(); return n == null ? 0 : n; }
    function reel(s) { if (s == null || s.length() == 0) { return null; } return s.toFloat(); }

    // renvoie true si le texte contient une séance ; les réglages (cfg) sont lus dans tous les cas
    function lire(txt) {
        curseur = 0; sale = false; vers = 0;
        X = []; nom = ""; cle = ""; i = 0; j = 0; t0 = 0; pause = 0; mal = 0;
        var L = couper(txt, "\n");
        for (var n = 0; n < L.size(); n++) {
            var f = couper(L[n], "|"), a = f[0];
            if (a.equals("B") && f.size() >= 10) {
                cle = f[2];
                cfg = { "t" => ent(f[3]), "fc" => ent(f[4]), "r0" => ent(f[5]), "w0" => f[6], "r1" => ent(f[7]), "r2" => ent(f[8]), "w1" => f[9] };
            } else if (a.equals("S") && f.size() >= 5) {
                nom = f[1]; minutes = ent(f[2]); echauf = ent(f[3]); place = ent(f[4]);
            } else if (a.equals("E") || a.equals("s")) { ligne(X, f, a); }
        }
        return X.size() > 0;
    }
    // un exercice (E) ou une série (s) du plan
    function ligne(Y, f, a) {
            if (a.equals("E") && f.size() >= 13) {
                Y.add([f[1], ent(f[2]), ent(f[3]) == 1, ent(f[4]) == 1, ent(f[5]), ent(f[6]) == 1, f[7], f[8].length() == 0 ? null : ent(f[8]), ent(f[9]), f[10], ent(f[11]) == 1, f[12], [], false]);
            } else if (a.equals("s") && f.size() >= 6 && Y.size() > 0) {
                Y[Y.size() - 1][X_SETS].add([ent(f[1]) == 1, ent(f[2]), reel(f[3]), f[4], f[5].length() == 0 ? null : ent(f[5]), false, "", 0]);
            }
    }
    // exercices changés sur le téléphone pendant la séance (remplacement, série ajoutée...)
    function recharger(txt) {
        var L = couper(txt, "~"), Y = [];
        for (var n = 0; n < L.size(); n++) { var f = couper(L[n], "|"); ligne(Y, f, f[0]); }
        for (var k = 0; k < Y.size(); k++) { if (Y[k][X_SETS].size() == 0) { return false; } }
        if (Y.size() == 0) { return false; }
        X = Y; i = 0; j = 0;
        return true;
    }

    // ---------- enchaînement ----------
    function groupe(k) {
        var a = k, b = k;
        while (a > 0 && X[a - 1][X_SS]) { a--; }
        while (b < X.size() - 1 && X[b][X_SS]) { b++; }
        return [a, b];
    }
    function libre(k, n) { return !X[k][X_LAISSE] && n < X[k][X_SETS].size() && !X[k][X_SETS][n][Z_FAIT]; }
    function premiere(k) {
        if (X[k][X_LAISSE]) { return -1; }
        var s = X[k][X_SETS];
        for (var n = 0; n < s.size(); n++) { if (!s[n][Z_FAIT]) { return n; } }
        return -1;
    }
    function suivante(ci, cj) {
        var g = groupe(ci), a = g[0], b = g[1], k, n;
        if (a != b) {
            for (k = ci + 1; k <= b; k++) { if (libre(k, cj)) { return [k, cj]; } }
            var mx = 0;
            for (k = a; k <= b; k++) { if (X[k][X_SETS].size() > mx) { mx = X[k][X_SETS].size(); } }
            for (n = cj + 1; n < mx; n++) { for (k = a; k <= b; k++) { if (libre(k, n)) { return [k, n]; } } }
            for (n = 0; n <= cj; n++) { for (k = a; k <= b; k++) { if (libre(k, n)) { return [k, n]; } } }
        } else {
            for (n = cj + 1; n < X[ci][X_SETS].size(); n++) { if (libre(ci, n)) { return [ci, n]; } }
            n = premiere(ci);
            if (n >= 0) { return [ci, n]; }
        }
        for (k = b + 1; k < X.size(); k++) { n = premiere(k); if (n >= 0) { return [k, n]; } }
        for (k = 0; k < a; k++) { n = premiere(k); if (n >= 0) { return [k, n]; } }
        return null;
    }
    function reposDe(k, n) {
        var s = X[k][X_SETS];
        if (n < s.size() && s[n][Z_REPOS] != null) { return s[n][Z_REPOS]; }
        return X[k][X_REPOS];
    }
    // repos après la série (ci, cj) : 0 si on enchaîne dans un superset ou si c'était la dernière
    function reposApres(ci, cj) {
        var g = groupe(ci), s = suivante(ci, cj);
        if (s == null) { return 0; }
        if (g[0] == g[1]) { return reposDe(ci, cj); }
        if (s[0] > ci && s[0] <= g[1] && s[1] == cj) { return 0; }
        var r = 0;
        for (var k = g[0]; k <= g[1]; k++) { var v = reposDe(k, cj); if (v > r) { r = v; } }
        return r;
    }
    function ex() { return X[i]; }
    function serie() { return X[i][X_SETS][j]; }
    function total() { var n = 0; for (var k = 0; k < X.size(); k++) { var s = X[k][X_SETS]; for (var m = 0; m < s.size(); m++) { if (s[m][Z_FAIT] || !X[k][X_LAISSE]) { n++; } } } return n; }
    function faites() {
        var n = 0;
        for (var k = 0; k < X.size(); k++) { var s = X[k][X_SETS]; for (var m = 0; m < s.size(); m++) { if (s[m][Z_FAIT]) { n++; } } }
        return n;
    }
    function volume() {
        var v = 0.0;
        for (var k = 0; k < X.size(); k++) { var s = X[k][X_SETS]; for (var m = 0; m < s.size(); m++) { if (s[m][Z_FAIT] && s[m][Z_KG] != null && !s[m][Z_TYPE].equals("E")) { v += s[m][Z_KG] * s[m][Z_VAL]; } } }
        return v;
    }

    // ---------- charges ----------
    // matériel : 0 = barre, machine, autre (2,5 kg) ; 1 = haltères ; 2 = kettlebell
    function rond(v) { return Math.round(v).toNumber(); }
    function pas(x, kg) {
        if (x[X_EQ] == 2) { return 4.0; }
        if (x[X_EQ] == 1) { return kg < 10 ? 1.0 : 2.0; }
        return x[X_GROS] && kg >= 60 ? 5.0 : 2.5;
    }
    function arrondi(x, v) {
        if (v < 0) { v = 0.0; }
        var r;
        if (x[X_EQ] == 2) { r = rond(v / 2.0) * 2; return (r < 4 ? 4 : r).toFloat(); }
        if (x[X_EQ] == 1) {
            if (v < 10) { r = rond(v); return (r < 1 ? 1 : r).toFloat(); }
            return (rond(v / 2.0) * 2).toFloat();
        }
        return rond(v / 2.5) * 2.5;
    }
    // réglage à la main : la nouvelle charge est reportée sur les séries suivantes qui avaient la même
    function reglerKg(sens) {
        var x = ex(), z = serie(), vieux = z[Z_KG], kg = vieux == null ? 0.0 : vieux, n;
        // réglage fin : 2,5 kg même sur les gros mouvements
        var p = x[X_EQ] == 0 ? 2.5 : pas(x, sens < 0 && kg <= 10 ? 9.0 : kg);
        n = kg + sens * p;
        if (n < 0) { n = 0.0; }
        if (n > 500) { n = 500.0; }
        z[Z_KG] = n;
        if (z[Z_TYPE].equals("E")) { return; }
        var s = x[X_SETS];
        for (var k = j + 1; k < s.size(); k++) {
            var q = s[k];
            if (!q[Z_FAIT] && !q[Z_TYPE].equals("E") && !q[Z_TYPE].equals("D") && (q[Z_KG] == null || (vieux != null && q[Z_KG] == vieux))) { q[Z_KG] = n; }
        }
    }
    function reglerVal(sens) {
        var z = serie(), v = z[Z_VAL] + sens * (z[Z_TEMPS] ? 5 : 1);
        if (v < 1) { v = 1; }
        if (v > (z[Z_TEMPS] ? 3600 : 500)) { v = z[Z_TEMPS] ? 3600 : 500; }
        z[Z_VAL] = v;
    }
    // la question du ressenti n'a de sens que s'il reste des séries sur cet exercice
    function demander(ci, cj) {
        var s = X[ci][X_SETS], z = s[cj];
        if (z[Z_TEMPS] || z[Z_TYPE].equals("E") || !z[Z_FAIT]) { return false; }
        for (var k = cj + 1; k < s.size(); k++) { if (!s[k][Z_FAIT]) { return true; } }
        return false;
    }
    // f = facile, j = juste, d = à fond. Renvoie la phrase à afficher.
    function ressenti(ci, cj, f) {
        var x = X[ci], s = x[X_SETS], z = s[cj], R = [], k;
        z[Z_RESS] = f;
        for (k = cj + 1; k < s.size(); k++) { if (!s[k][Z_FAIT] && !s[k][Z_TYPE].equals("E")) { R.add(s[k]); } }
        var kg = z[Z_KG] == null ? 0.0 : z[Z_KG], tg = z[Z_VAL], n;
        if (f.equals("f")) {
            if (kg > 0) {
                var p = pas(x, kg);
                if (x[X_GROS] && kg >= 60 && p < 5) { p = 5.0; }
                n = arrondi(x, kg + p);
                for (k = 0; k < R.size(); k++) { R[k][Z_KG] = n; }
                return "On monte : " + kgTxt(n) + " kg";
            }
            for (k = 0; k < R.size(); k++) { R[k][Z_VAL] = tg + 2; }
            return "On monte : " + (tg + 2) + " rép.";
        }
        if (f.equals("d")) {
            var rp = (x[X_REPOS] == 0 ? 90 : x[X_REPOS]) + 30;
            x[X_REPOS] = rp > 600 ? 600 : rp;
            if (kg > 0) {
                if ((x[X_CIBLE] > 0 && tg < x[X_CIBLE]) || R.size() > 1) {
                    var a = kg * 0.92, b = kg - pas(x, kg);
                    n = arrondi(x, a < b ? a : b);
                    if (n >= kg) { n = kg; }
                    for (k = 0; k < R.size(); k++) { R[k][Z_KG] = n; }
                    return n < kg ? "On baisse : " + kgTxt(n) + " kg" : "Même charge, +30 s";
                }
                return "Même charge, +30 s";
            }
            n = tg - 2 < 1 ? 1 : tg - 2;
            for (k = 0; k < R.size(); k++) { R[k][Z_VAL] = n; }
            return "On baisse : " + n + " rép.";
        }
        return "On garde la même charge";
    }
    function kgTxt(v) {
        if (v == null) { return "-"; }
        var c = rond(v * 100), e = c / 100, d = c % 100;
        if (d == 0) { return "" + e; }
        return e + "," + (d % 10 == 0 ? "" + d / 10 : d.format("%02d"));
    }
    function serieTxt(z) {
        if (z[Z_TEMPS]) { return duree(z[Z_VAL]); }
        return z[Z_VAL] + (z[Z_KG] != null && z[Z_KG] > 0 ? " x " + kgTxt(z[Z_KG]) + " kg" : " rép.");
    }
    function duree(s) {
        if (s < 0) { s = 0; }
        var h = s / 3600, m = (s % 3600) / 60, r = (s % 60).format("%02d");
        return h > 0 ? h + ":" + m.format("%02d") + ":" + r : m + ":" + r;
    }
    function valider() {
        var z = serie();
        z[Z_FAIT] = true;
        z[Z_QUAND] = maintenant();
    }
    function annuler(ci, cj) {
        i = ci; j = cj;
        var z = serie();
        z[Z_FAIT] = false; z[Z_RESS] = ""; z[Z_QUAND] = 0;
    }
    function temps() { return t0 == 0 ? 0 : (pause > 0 ? pause : maintenant()) - t0; }

    // ---------- sauvegarde à chaque série : une coupure ne fait rien perdre ----------
    function garder(phase) {
        Storage.setValue("live", { "nom" => nom, "cle" => cle, "min" => minutes, "ech" => echauf, "pl" => place, "X" => X, "i" => i, "j" => j, "t0" => t0, "p" => pause, "mal" => mal, "ph" => phase, "cu" => curseur, "ve" => vers, "at" => maintenant() });
        sale = true;
    }
    function reprendre() {
        var o = Storage.getValue("live");
        if (o == null) { return false; }
        nom = o["nom"]; cle = o["cle"]; minutes = o["min"]; echauf = o["ech"]; place = o["pl"]; X = o["X"]; i = o["i"]; j = o["j"]; t0 = o["t0"]; mal = o["mal"]; curseur = o["cu"] == null ? 0 : o["cu"]; vers = o["ve"] == null ? 0 : o["ve"];
        // l'arrêt ne compte pas dans la durée
        pause = o["p"] > 0 ? o["p"] : o["at"];
        return true;
    }
    function oublier() { Storage.deleteValue("live"); }

    // ---------- résultat pour Bogatyr ----------
    function resultat(id, effort, kcal, cm) {
        var r = "R|1|" + id + "|S|" + t0 + "|" + temps() + "|" + effort + "|" + kcal + "|" + cm[0] + "|" + cm[1] + "|" + mal + "|" + cle + "|" + vers;
        for (var k = 0; k < X.size(); k++) {
            var s = X[k][X_SETS];
            for (var n = 0; n < s.size(); n++) {
                var z = s[n];
                r += "\ns|" + k + "|" + n + "|" + (z[Z_FAIT] ? 1 : 0) + "|" + z[Z_VAL] + "|" + (z[Z_KG] == null ? "" : z[Z_KG].format("%.2f")) + "|" + z[Z_RESS] + "|" + (z[Z_FAIT] ? z[Z_QUAND] - t0 : 0);
            }
        }
        return r;
    }
}
