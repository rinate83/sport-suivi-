// Séance suivie en direct avec le téléphone. Chaque côté garde une copie (« ombre ») de ce que l'autre connaît et n'envoie que ce qui a changé.
// Même format que src/fonctions/direct.js. Sans réseau, la séance continue seule : le résultat complet part de toute façon à la fin.
using Toybox.Lang;
using Toybox.Communications;
using Toybox.WatchUi;

// réponse numérotée : une demande annulée répond quand même (tout de suite, sans contexte), il faut pouvoir la reconnaître
class Retour {
    var _vers, _g;
    function initialize(vers, g) { _vers = vers; _g = g; }
    function appel() { return method(:fini); }
    function fini(code, data) { _vers.invoke(code, data, _g); }
}

class Direct {
    var a;
    var actif = false, ph = false, c = 0;
    var ombre = {}, vol = null;
    var occupe = false, envoi = false, depuis = 0, prochain = 0, des = 0;
    var reprise = false, retour = null;
    var note = null, place = null;
    var gen = 0, tenue = 4, bons = 0, echec = 0, ecart = 0;

    function initialize(app) { a = app; }

    function debut(curseur, rallumee) {
        gen++;
        actif = Seance.cle.length() > 0 && Lien.lie();
        ph = false; c = curseur; vol = null; occupe = false; echec = 0; prochain = 0; des = 0;
        ombre = lignes();
        ombre.remove("z"); ombre.remove("e"); ombre.remove("k");
        reprise = rallumee;
        Seance.sale = !rallumee;
    }
    function arreter() {
        actif = false; gen++;
        if (occupe) { annuler(); }
    }
    function annuler() { gen++; occupe = false; a.net.couper(); Communications.cancelAllRequests(); }
    function heure() { return Seance.maintenant() + ecart; }

    // ---------- l'état de la séance, ligne par ligne ----------
    function ligneSerie(k, n) {
        var z = Seance.X[k][X_SETS][n];
        return (z[Z_FAIT] ? "1|" : "0|") + z[Z_VAL] + "|" + (z[Z_KG] == null ? "" : z[Z_KG].format("%.2f")) + "|" + z[Z_RESS] + "|" + (z[Z_FAIT] ? z[Z_QUAND] - Seance.t0 : 0);
    }
    // chrono en cours « série|fin de la mise en place|fin » ; « - » = arrêté avant la fin ; « 0 » = rien
    function chrono() {
        if ((a.phase == P_PLACE || a.phase == P_CHRONO) && Seance.pause == 0) { return Seance.i + "|" + Seance.j + "|" + ((a.phase == P_PLACE ? a.fin : a.finC - Seance.serie()[Z_VAL]) + ecart) + "|" + (a.finC + ecart); }
        var v = ombre.get("k");
        if (v == null) { return "0"; }
        var f = Seance.couper(v, "|");
        if (f.size() < 4 || Seance.ent(f[3]) <= heure()) { return "0"; }
        var i = Seance.ent(f[0]), j = Seance.ent(f[1]);
        return i < Seance.X.size() && j < Seance.X[i][X_SETS].size() && !Seance.X[i][X_SETS][j][Z_FAIT] ? "-" : "0";
    }
    function lignes() {
        var L = {};
        for (var k = 0; k < Seance.X.size(); k++) {
            var s = Seance.X[k][X_SETS];
            for (var n = 0; n < s.size(); n++) { L.put(k + "." + n, ligneSerie(k, n)); }
            L.put("x" + k, Seance.X[k][X_REPOS] + "|" + (Seance.X[k][X_LAISSE] ? 1 : 0));
        }
        L.put("c", Seance.i + "|" + Seance.j);
        L.put("r", a.phase == P_REPOS && Seance.pause == 0 ? (a.fin + ecart) + "|" + a.duree : "0");
        L.put("p", Seance.pause > 0 && a.phase != P_EFFORT ? "" + (Seance.pause + ecart) : "0");
        L.put("e", a.phase == P_ECHAUF ? "0" : "1");
        L.put("k", chrono());
        L.put("z", "" + (Seance.t0 + ecart));
        return L;
    }
    // un repos arrivé au bout se termine des deux côtés : rien à dire
    function pareil(k, vieux, neuf) {
        // un chrono fini se voit à sa série validée
        if (k.equals("k") && neuf.equals("0")) { return true; }
        if (vieux == null) { return false; }
        if (vieux.equals(neuf)) { return true; }
        if (k.equals("r") && neuf.equals("0")) { return Seance.ent(vieux) <= heure() + 1; }
        return false;
    }
    function change() {
        var L = lignes(), K = L.keys(), d = {};
        for (var n = 0; n < K.size(); n++) { if (!pareil(K[n], ombre.get(K[n]), L.get(K[n]))) { d.put(K[n], L.get(K[n])); } }
        return d;
    }

    // ---------- échanges ----------
    function demande(texte, h) {
        occupe = true; depuis = Seance.maintenant(); envoi = texte != null; gen++;
        var corps = { "k" => Seance.cle, "w" => "m", "c" => c, "h" => h };
        if (texte != null) { corps.put("d", Lien.fermer(texte)); }
        retour = new Retour(method(:recu), gen);
        Communications.makeWebRequest(Lien.URL + Lien.id + "/dir", corps, {
            :method => Communications.HTTP_REQUEST_METHOD_POST,
            :headers => { "Content-Type" => Communications.REQUEST_CONTENT_TYPE_JSON },
            :responseType => Communications.HTTP_RESPONSE_CONTENT_TYPE_JSON
        }, retour.appel());
    }
    // appelé après chaque bouton, et chaque seconde
    function voir() {
        if (!actif) { return; }
        var t = Seance.maintenant();
        if (occupe && t - depuis > 40) { occupe = false; if (envoi) { vol = null; Seance.sale = true; } }
        if (Seance.sale && t >= des && t >= prochain - 25 && (echec == 0 || t >= prochain)) {
            if (occupe && envoi) { return; }
            var d = change(), K = d.keys();
            Seance.sale = false;
            if (K.size() > 0) {
                if (occupe || a.net.occupe) { annuler(); }
                var s = "v=" + Seance.vers + "\nh=" + Coeur.fc;
                for (var n = 0; n < K.size(); n++) { s += "\n" + K[n] + "=" + d.get(K[n]); }
                vol = d;
                demande(s, 0);
                return;
            }
        }
        if (!occupe && t >= prochain) { demande(null, ph ? tenue : 0); }
    }
    function plusTard(s) { Seance.sale = true; des = Seance.maintenant() + s; }

    function recu(code, data, g) {
        if (g != gen || !actif) { return; }
        var t = Seance.maintenant(), dure = t - depuis;
        occupe = false;
        if (code != 200 || !(data instanceof Lang.Dictionary) || data["ok"] != true) {
            if (envoi) { vol = null; Seance.sale = true; }
            else if (code == -300 || code == -2 || code == -3 || code == 0) { tenue = tenue > 2 ? tenue - 2 : 0; bons = 0; }
            // serveur en train d'être mis à jour, boîte absente : on réessaie plus tard, jamais d'arrêt définitif
            if (code == 404 || code == 409 || code == 400) { ph = false; echec = 1; prochain = t + 15; return; }
            echec = echec > 4 ? 5 : echec + 1;
            if (echec > 1) { ph = false; }
            prochain = t + (echec > 3 ? 12 : echec * 2 - 1);
            return;
        }
        echec = 0;
        if (data["vieux"] != null) { actif = false; return; }
        if (!envoi && dure >= tenue - 1 && tenue > 0) { bons++; if (bons > 4 && tenue < 8) { tenue++; bons = 0; } }
        var e = data["t"] instanceof Lang.Number ? data["t"] - t : 0;
        ecart = e >= 2 || e <= -2 ? e : 0;
        var avant = ph;
        ph = data["ph"] == 1;
        var pris = vol, rang = data["me"];
        if (envoi && vol != null) { var V = vol.keys(); for (var n = 0; n < V.size(); n++) { ombre.put(V[n], vol.get(V[n])); } }
        vol = null;
        var E = data["e"], D = {};
        note = {};
        if (E instanceof Lang.Array) {
            for (var n = 0; n < E.size(); n++) {
                var s = null;
                try { s = Lien.ouvrir(E[n][1]); } catch (x) { s = null; }
                if (s != null) { lire(s, D, envoi && pris != null && E[n][0] < rang ? pris : null); }
            }
        }
        if (data["c"] instanceof Lang.Number) { c = data["c"]; }
        Seance.curseur = c;
        prochain = ph || Seance.sale ? (tenue == 0 && !envoi ? t + 2 : 0) : t + (avant ? 5 : 20);
        if (D.keys().size() > 0) { appliquer(D); }
        var N = note.keys();
        for (var n = 0; n < N.size(); n++) { ombre.put(N[n], note.get(N[n])); }
        if (N.size() > 0) { Seance.sale = true; }
        if (reprise) { reprise = false; ombre = {}; Seance.sale = true; prochain = 0; }
        if (actif) { voir(); }
        WatchUi.requestUpdate();
    }
    // le numéro d'un exercice après un changement fait sur le téléphone (null : il n'y est plus)
    function suivreCle(k, m) {
        var p = k.find("."), t = Seance.bout(k, 0, 1);
        if (p == null && !t.equals("x")) { return k.equals("p") ? k : null; }
        var q = Seance.ent(p == null ? Seance.bout(k, 1, k.length()) : Seance.bout(k, 0, p));
        for (var n = 0; n < m.size(); n++) { if (Seance.ent(m[n]) == q) { return p == null ? "x" + n : n + Seance.bout(k, p, k.length()); } }
        return null;
    }
    function deplacer(d, m) {
        var r = {};
        if (d == null) { return r; }
        var K = d.keys();
        for (var n = 0; n < K.size(); n++) { var k = suivreCle(K[n], m); if (k != null) { r.put(k, d.get(K[n])); } }
        return r;
    }
    function deplacerSerie(e, m) {
        if (e == null) { return null; }
        var k = suivreCle(e[0] + "." + e[1], m);
        if (k == null) { return null; }
        var q = Seance.ent(Seance.bout(k, 0, k.find(".")));
        return q < Seance.X.size() && e[1] < Seance.X[q][X_SETS].size() ? [q, e[1]] : null;
    }
    // range les lignes reçues ; ce qui vient d'être changé ici, après, garde la priorité
    function lire(s, D, plusVieux) {
        var L = Seance.couper(s, "\n"), mien = Seance.sale ? change() : {}, v = null;
        for (var n = 0; n < L.size(); n++) {
            var p = L[n].find("=");
            if (p == null || p == 0) { continue; }
            var k = Seance.bout(L[n], 0, p), t = Seance.bout(L[n], p + 1, L[n].length());
            if (k.equals("v")) { v = Seance.ent(t); continue; }
            if (k.equals("m")) { place = Seance.couper(t, ","); continue; }
            if (k.equals("T")) {
                var m = place == null ? [] : place, ici = [Seance.i, Seance.j], tient = a.phase == P_PLACE || a.phase == P_CHRONO;
                if (!Seance.recharger(t)) { continue; }
                if (v != null) { Seance.vers = v; }
                ici = deplacerSerie(ici, m); a.derniere = deplacerSerie(a.derniere, m);
                if (ici != null) { Seance.i = ici[0]; Seance.j = ici[1]; }
                if (a.derniere == null) { a.question = false; }
                if (a.phase >= P_SERIE && a.phase <= P_REPOS && !(tient && ici != null)) { a.phase = P_SERIE; }
                // ce que la montre a validé pendant ce temps est gardé, au bon exercice
                mien = deplacer(mien, m); plusVieux = deplacer(plusVieux, m); ombre = {};
                var A = mien.keys(), B = plusVieux.keys(), q;
                for (q = 0; q < A.size(); q++) { D.put(A[q], mien.get(A[q])); note.put(A[q], ""); }
                for (q = 0; q < B.size(); q++) { if (mien.get(B[q]) == null) { D.put(B[q], plusVieux.get(B[q])); } }
                continue;
            }
            if (plusVieux != null && plusVieux.get(k) != null) { continue; }
            // changé des deux côtés : le mien part juste après, mais je note ce que l'autre affiche
            if (mien.get(k) != null) { note.put(k, t); continue; }
            D.put(k, t);
        }
    }
    function appliquer(D) {
        var K = D.keys(), faite = null, quand = -1, n, f;
        if (D.get("f") != null) { a.finTelephone(); return; }
        for (n = 0; n < K.size(); n++) {
            f = Seance.couper(D.get(K[n]), "|");
            var p = K[n].find(".");
            if (p != null && f.size() >= 5) {
                var k = Seance.ent(Seance.bout(K[n], 0, p)), m = Seance.ent(Seance.bout(K[n], p + 1, K[n].length()));
                if (k < Seance.X.size() && m < Seance.X[k][X_SETS].size()) {
                    var z = Seance.X[k][X_SETS][m], neuf = f[0].equals("1");
                    if (neuf && !z[Z_FAIT] && Seance.ent(f[4]) >= quand) { faite = [k, m]; quand = Seance.ent(f[4]); }
                    z[Z_FAIT] = neuf; z[Z_VAL] = Seance.ent(f[1]) < 1 ? 1 : Seance.ent(f[1]); z[Z_KG] = Seance.reel(f[2]); z[Z_RESS] = f[3]; z[Z_QUAND] = neuf ? Seance.t0 + Seance.ent(f[4]) : 0;
                    if (z[Z_QUAND] > Seance.maintenant()) { z[Z_QUAND] = Seance.maintenant(); }
                }
            } else if (Seance.bout(K[n], 0, 1).equals("x") && f.size() >= 2) {
                var q = Seance.ent(Seance.bout(K[n], 1, K[n].length()));
                if (q < Seance.X.size()) { Seance.X[q][X_REPOS] = Seance.ent(f[0]); Seance.X[q][X_LAISSE] = f[1].equals("1"); }
            }
        }
        if (D.get("p") != null) { var v = Seance.ent(D.get("p")) > 0; if (v != (Seance.pause > 0) && a.phase != P_EFFORT) { a.pauser(); } }
        if (D.get("z") != null) { var y = Seance.ent(D.get("z")) - ecart, d = y - Seance.t0; if (y > 1000000 && (d > 2 || d < -2)) { Seance.t0 = y; a.decaler(d); } }
        a.suivreTelephone(faite, D.get("c") == null ? null : Seance.couper(D.get("c"), "|"), D.get("r") == null ? null : Seance.couper(D.get("r"), "|"), ecart);
        if (D.get("e") != null && D.get("e").equals("1") && a.phase == P_ECHAUF) { a.aLaSerie(); a.vibrer(1); }
        if (D.get("k") != null) { a.chronoTelephone(Seance.couper(D.get("k"), "|"), ecart); ombre.put("k", D.get("k")); }
        var L = lignes();
        for (n = 0; n < K.size(); n++) { if (!K[n].equals("k") && L.get(K[n]) != null) { ombre.put(K[n], L.get(K[n])); } }
        // ce qui en découle (série suivante, repos) est déjà connu du téléphone
        ombre.put("c", L.get("c")); ombre.put("r", L.get("r"));
    }
}
