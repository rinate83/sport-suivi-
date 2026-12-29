using Toybox.WatchUi;
using Toybox.Graphics;
using Toybox.Math;
using Toybox.System;
using Toybox.Lang;

class Vue extends WatchUi.View {
    const VERT = 0x55FF55, FONCE = 0x005500, GRIS = 0xAAAAAA, SOMBRE = 0x555555, BLANC = 0xFFFFFF, ROUGE = 0xFF5555, OR = 0xFFAA00, BLEU = 0x55AAFF;
    const CT = Graphics.TEXT_JUSTIFY_CENTER;
    const TEXTES = [Graphics.FONT_LARGE, Graphics.FONT_MEDIUM, Graphics.FONT_SMALL, Graphics.FONT_TINY, Graphics.FONT_XTINY];
    const CHIFFRES = [Graphics.FONT_NUMBER_THAI_HOT, Graphics.FONT_NUMBER_HOT, Graphics.FONT_NUMBER_MEDIUM, Graphics.FONT_NUMBER_MILD];
    var a, w = 260, h = 260;

    function initialize(app) { View.initialize(); a = app; }

    // ---------- outils ----------
    // largeur disponible sur l'écran rond entre y et y + t
    function large(y, t) {
        var r = w / 2 - 11, d1 = (y - h / 2).abs(), d2 = (y + t - h / 2).abs(), d = d1 > d2 ? d1 : d2;
        return d >= r ? 0 : 2 * Math.sqrt(r * r - d * d).toNumber();
    }
    function police(dc, t, L, de, mx) {
        for (var k = de; k < L.size(); k++) { if (dc.getTextWidthInPixels(t, L[k]) <= mx) { return L[k]; } }
        return L[L.size() - 1];
    }
    function couperTxt(dc, t, f, mx) {
        if (dc.getTextWidthInPixels(t, f) <= mx) { return t; }
        while (t.length() > 1 && dc.getTextWidthInPixels(t + "...", f) > mx) { t = Seance.bout(t, 0, t.length() - 1); }
        return t + "...";
    }
    // une ligne centrée, dans la plus grande police qui tient ; renvoie le bas de la ligne
    function ligne(dc, y, t, de, coul) {
        var f = TEXTES[TEXTES.size() - 1], mx = 0;
        for (var k = de; k < TEXTES.size(); k++) { mx = large(y, dc.getFontHeight(TEXTES[k])); if (dc.getTextWidthInPixels(t, TEXTES[k]) <= mx) { f = TEXTES[k]; break; } }
        dc.setColor(coul, Graphics.COLOR_TRANSPARENT);
        dc.drawText(w / 2, y, f, couperTxt(dc, t, f, large(y, dc.getFontHeight(f))), CT);
        return y + dc.getFontHeight(f);
    }
    // un nom sur une ou deux lignes
    function titre(dc, y, t, coul) {
        var f = Graphics.FONT_SMALL, hf = dc.getFontHeight(f);
        if (dc.getTextWidthInPixels(t, f) <= large(y, hf)) { return ligne(dc, y, t, 2, coul); }
        var m = Seance.couper(t, " "), l1 = "", l2 = "", y2 = y;
        for (var n = 3; n < 5; n++) {
            f = TEXTES[n]; hf = dc.getFontHeight(f); l1 = ""; l2 = ""; y2 = y + (hf * 0.86).toNumber();
            var k = 0, mx = large(y, hf);
            while (k < m.size() && dc.getTextWidthInPixels(l1 + (k > 0 ? " " : "") + m[k], f) <= mx) { l1 += (k > 0 ? " " : "") + m[k]; k++; }
            while (k < m.size()) { l2 += (l2.length() > 0 ? " " : "") + m[k]; k++; }
            if (l1.length() > 0 && dc.getTextWidthInPixels(l2, f) <= large(y2, hf)) { break; }
        }
        if (l1.length() == 0) { return ligne(dc, y, t, 3, coul); }
        dc.setColor(coul, Graphics.COLOR_TRANSPARENT);
        dc.drawText(w / 2, y, f, l1, CT);
        if (l2.length() == 0) { return y + hf; }
        dc.drawText(w / 2, y2, f, couperTxt(dc, l2, f, large(y2, hf)), CT);
        return y2 + hf;
    }
    function anneau(dc, p, coul) {
        var r = w / 2 - 5;
        dc.setPenWidth(8);
        dc.setColor(SOMBRE, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(2);
        dc.drawCircle(w / 2, h / 2, r);
        dc.setPenWidth(8);
        if (p > 0.004) {
            dc.setColor(coul, Graphics.COLOR_TRANSPARENT);
            if (p >= 0.996) { dc.drawCircle(w / 2, h / 2, r); }
            else { dc.drawArc(w / 2, h / 2, r, Graphics.ARC_CLOCKWISE, 90, ((90 - 360 * p).toNumber() + 360) % 360); }
        }
        dc.setPenWidth(1);
    }
    function coeur(dc, x, y, t, coul) {
        dc.setColor(coul, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(x - t / 4, y - t / 6, t / 4 + 1);
        dc.fillCircle(x + t / 4, y - t / 6, t / 4 + 1);
        dc.fillPolygon([[x - t / 2, y], [x + t / 2, y], [x, y + t / 2]]);
    }
    function coulZone() { var z = Coeur.zone(Seance.cfg == null ? 0 : Seance.cfg["fc"]); return z == 5 ? ROUGE : (z == 4 ? OR : (z == 3 ? VERT : (z == 2 ? BLEU : GRIS))); }
    // en haut : pouls et temps
    function tete(dc, sec) {
        var f = Graphics.FONT_XTINY, y = (h * 0.055).toNumber(), hf = dc.getFontHeight(f), fc = Coeur.fc > 0 ? "" + Coeur.fc : "--", t = Seance.duree(sec);
        var l = 16 + dc.getTextWidthInPixels(fc, f) + 14 + dc.getTextWidthInPixels(t, f), x = w / 2 - l / 2;
        coeur(dc, x + 6, y + hf / 2, 12, Coeur.fc > 0 ? ROUGE : SOMBRE);
        dc.setColor(BLANC, Graphics.COLOR_TRANSPARENT);
        dc.drawText(x + 16, y, f, fc, Graphics.TEXT_JUSTIFY_LEFT);
        dc.setColor(GRIS, Graphics.COLOR_TRANSPARENT);
        dc.drawText(x + l, y, f, t, Graphics.TEXT_JUSTIFY_RIGHT);
        if (a.direct != null && a.direct.actif && a.direct.ph) { dc.setColor(VERT, Graphics.COLOR_TRANSPARENT); dc.fillCircle(x + l + 8, y + hf / 2, 3); }
        return y + hf;
    }
    // petite aide à côté d'un bouton : 0 = START, 1 = RETOUR, 2 = HAUT, 3 = BAS
    function bouton(dc, k, t, coul) {
        var f = k == 1 ? Graphics.FONT_XTINY : Graphics.FONT_TINY, hf = dc.getFontHeight(f), y = (h * (k == 0 ? 0.30 : (k == 1 ? 0.70 : (k == 2 ? 0.50 : 0.70)))).toNumber() - hf / 2, d = large(y, hf) / 2;
        dc.setColor(coul, Graphics.COLOR_TRANSPARENT);
        if (k < 2) { dc.drawText(w / 2 + d - 4, y, f, t, Graphics.TEXT_JUSTIFY_RIGHT); }
        else { dc.drawText(w / 2 - d + 4, y, f, t, Graphics.TEXT_JUSTIFY_LEFT); }
    }
    // un repère en face du bouton START
    function repere(dc, coul) {
        dc.setColor(coul, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(6);
        dc.drawArc(w / 2, h / 2, w / 2 - 14, Graphics.ARC_COUNTER_CLOCKWISE, 22, 38);
        dc.setPenWidth(1);
    }
    // un nombre avec sa partie décimale en petit
    function nombre(dc, x, y, t, f, g, coul) {
        var v = t.find(","), e = v == null ? t : Seance.bout(t, 0, v), s = v == null ? "" : t.substring(v, t.length());
        var l1 = dc.getTextWidthInPixels(e, f), l2 = s.length() == 0 ? 0 : dc.getTextWidthInPixels(s, g), g0 = x - (l1 + l2) / 2;
        dc.setColor(coul, Graphics.COLOR_TRANSPARENT);
        dc.drawText(g0, y, f, e, Graphics.TEXT_JUSTIFY_LEFT);
        if (l2 > 0) { dc.drawText(g0 + l1, y + dc.getFontAscent(f) - dc.getFontAscent(g), g, s, Graphics.TEXT_JUSTIFY_LEFT); }
    }
    function largeur(dc, t, f) {
        var v = t.find(",");
        return v == null ? dc.getTextWidthInPixels(t, f) : dc.getTextWidthInPixels(t.substring(0, v), f) + dc.getTextWidthInPixels(t.substring(v, t.length()), Graphics.FONT_SMALL);
    }

    // ---------- écrans ----------
    function onUpdate(dc) {
        w = dc.getWidth(); h = dc.getHeight();
        dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_BLACK);
        dc.clear();
        var p = a.phase;
        if (p == P_ACCUEIL) { accueil(dc); }
        else if (p == P_SERIE) { serie(dc); }
        else if (p == P_REPOS) { repos(dc); }
        else if (p == P_ECHAUF) { minuteur(dc, "Échauffement", "START : passer"); }
        else if (p == P_PLACE) { minuteur(dc, "Mets-toi en place", Seance.ex()[X_NOM]); }
        else if (p == P_CHRONO) { minuteur(dc, Seance.ex()[X_NOM], "START : arrêter"); }
        else if (p == P_EFFORT) { effort(dc); }
        else if (p == P_FIN) { fin(dc); }
        else { sortie(dc); }
    }
    function accueil(dc) {
        var y = (h * 0.10).toNumber(), et = a.net.etat;
        // points des quatre pages, à gauche
        for (var k = 0; k < 4; k++) { dc.setColor(k == a.page ? VERT : SOMBRE, Graphics.COLOR_TRANSPARENT); dc.fillCircle(10 + (k - 1.5).abs().toNumber() * 2, h / 2 - 24 + k * 16, k == a.page ? 4 : 3); }
        y = ligne(dc, y, System.getClockTime().hour + ":" + System.getClockTime().min.format("%02d"), 3, GRIS);
        if (a.page > 0) {
            var r = a.risque(a.page - 1);
            ligne(dc, h / 2 - dc.getFontHeight(Graphics.FONT_LARGE), Sortie.NOMS[a.page - 1], 0, BLANC);
            ligne(dc, h / 2 + 4, r == 0 ? "GPS et cardio" : (r == 2 ? "Bloqué : mode reprise" : "Déconseillé"), 3, r == 0 ? GRIS : OR);
            if (r < 2) { ligne(dc, (h * 0.72).toNumber(), "START", 3, VERT); repere(dc, VERT); }
            return;
        }
        if (!Lien.lie()) {
            var c = Lien.code;
            y = ligne(dc, y + 4, "Dans Bogatyr :", 4, GRIS);
            y = ligne(dc, y - 2, "Moi, puis Connexions", 4, GRIS);
            y = ligne(dc, y + 4, c.substring(0, 4) + " " + c.substring(4, 8), 1, VERT);
            y = ligne(dc, y - 6, c.substring(8, 12), 1, VERT);
            ligne(dc, y + 2, et.length() > 0 ? et : "J'attends...", 4, SOMBRE);
            return;
        }
        if (Seance.X.size() == 0) {
            y = ligne(dc, (h * 0.36).toNumber(), "Pas de séance", 1, BLANC);
            y = ligne(dc, y + 2, "Envoie-la depuis", 4, GRIS);
            ligne(dc, y, "Bogatyr", 4, GRIS);
            ligne(dc, (h * 0.76).toNumber(), et, 4, SOMBRE);
            return;
        }
        var age = (Seance.maintenant() - Seance.cfg["t"]) / 86400;
        y = ligne(dc, (h * 0.24).toNumber(), "Prochaine séance", 4, GRIS);
        y = titre(dc, y + 2, Seance.nom, BLANC);
        y = ligne(dc, y + 4, Seance.X.size() + " exercices, " + Seance.minutes + " min", 4, GRIS);
        if (age >= 2) { y = ligne(dc, y, "Préparée il y a " + age + " jours", 4, OR); }
        ligne(dc, (h * 0.70).toNumber(), "START", 1, VERT);
        ligne(dc, (h * 0.82).toNumber(), et, 4, SOMBRE);
        repere(dc, VERT);
    }
    function serie(dc) {
        var x = Seance.ex(), z = Seance.serie(), n = x[X_SETS].size(), kg = x[X_KG] && !z[Z_TEMPS];
        anneau(dc, Seance.faites().toFloat() / Seance.total(), VERT);
        var y = tete(dc, Seance.temps());
        if (Seance.pause > 0) { ligne(dc, h / 2 - dc.getFontHeight(Graphics.FONT_LARGE) / 2, "En pause", 0, OR); ligne(dc, (h * 0.66).toNumber(), "START : reprendre", 3, GRIS); return; }
        y = titre(dc, y, x[X_NOM], BLANC);
        // zone des chiffres : entre le nom et les deux lignes du bas
        var ht = dc.getFontHeight(Graphics.FONT_XTINY), hs = dc.getFontHeight(Graphics.FONT_TINY), bas = (h * 0.91).toNumber() - ht - hs + 4, place = bas - y, tv = z[Z_TEMPS] ? Seance.duree(z[Z_VAL]) : "" + z[Z_VAL], tk = kg ? (z[Z_KG] == null ? "0" : Seance.kgTxt(z[Z_KG])) : "";
        var f = CHIFFRES[3], mx = large(y, place - ht);
        for (var k = 0; k < 4; k++) { if (dc.getFontHeight(CHIFFRES[k]) + ht <= place + 6 && (kg ? largeur(dc, tv, CHIFFRES[k]) + largeur(dc, tk, CHIFFRES[k]) + 40 : largeur(dc, tv, CHIFFRES[k])) <= mx) { f = CHIFFRES[k]; break; } }
        var hf = dc.getFontHeight(f), yn = y + (place - hf - ht) / 2, yu = yn + hf - 2, u = z[Z_TEMPS] ? "tenir" : (x[X_COTE].length() > 0 ? "par " + x[X_COTE] : "rép.");
        if (kg) {
            var l1 = largeur(dc, tv, f), l2 = largeur(dc, tk, f), g = w / 2 - (l1 + l2 + 40) / 2, x1 = g + l1 / 2, x2 = g + l1 + 40 + l2 / 2;
            nombre(dc, x1, yn, tv, f, Graphics.FONT_SMALL, a.champ == 0 ? VERT : BLANC);
            nombre(dc, x2, yn, tk, f, Graphics.FONT_SMALL, a.champ == 1 ? VERT : BLANC);
            dc.setColor(SOMBRE, Graphics.COLOR_TRANSPARENT);
            dc.drawText(g + l1 + 20, yn + hf / 2 - dc.getFontHeight(Graphics.FONT_TINY) / 2, Graphics.FONT_TINY, "x", CT);
            dc.setColor(a.champ == 0 ? VERT : GRIS, Graphics.COLOR_TRANSPARENT);
            dc.drawText(x1, yu, Graphics.FONT_XTINY, u, CT);
            dc.setColor(a.champ == 1 ? VERT : GRIS, Graphics.COLOR_TRANSPARENT);
            dc.drawText(x2, yu, Graphics.FONT_XTINY, x[X_UNITE], CT);
        } else {
            nombre(dc, w / 2, yn, tv, f, Graphics.FONT_SMALL, VERT);
            dc.setColor(GRIS, Graphics.COLOR_TRANSPARENT);
            dc.drawText(w / 2, yu, Graphics.FONT_XTINY, u, CT);
        }
        var s = z[Z_TYPE].equals("E") ? "Échauffement" : (z[Z_TYPE].equals("D") ? "Dégressive" : "Série " + (Seance.j + 1) + " sur " + n);
        ligne(dc, bas, s, 3, BLANC);
        var note = a.mot.length() > 0 ? a.mot : (x[X_SOIN] ? "Soin : léger" : (x[X_NOTE].length() > 0 ? x[X_NOTE] : (x[X_RIR] != null ? "Garde " + x[X_RIR] + " rép." : "")));
        ligne(dc, bas + hs - 4, note, 4, a.mot.length() > 0 ? OR : GRIS);
        repere(dc, VERT);
    }
    function minuteur(dc, haut, bas) {
        var r = a.reste(), t = Seance.duree(r), y;
        anneau(dc, r.toFloat() / a.duree, a.phase == P_PLACE ? OR : VERT);
        y = tete(dc, Seance.temps());
        titre(dc, y + 2, haut, BLANC);
        var f = police(dc, t, CHIFFRES, 0, (w * 0.8).toNumber()), hf = dc.getFontHeight(f);
        dc.setColor(a.phase == P_PLACE ? OR : VERT, Graphics.COLOR_TRANSPARENT);
        dc.drawText(w / 2, (h * 0.56).toNumber() - hf / 2, f, t, CT);
        ligne(dc, (h * 0.75).toNumber(), Seance.pause > 0 ? "En pause" : bas, 4, GRIS);
    }
    function repos(dc) {
        var r = a.reste(), t = Seance.duree(r), y;
        anneau(dc, r.toFloat() / a.duree, BLEU);
        y = tete(dc, Seance.temps());
        ligne(dc, y, Seance.pause > 0 ? "En pause" : (a.question ? "Cette série ?" : "Repos"), 3, a.question ? BLANC : GRIS);
        var f = police(dc, t, CHIFFRES, a.question ? 2 : 0, (w * 0.8).toNumber()), hf = dc.getFontHeight(f);
        if (a.question) {
            dc.setColor(BLEU, Graphics.COLOR_TRANSPARENT);
            dc.drawText((w * 0.63).toNumber(), (h * 0.52).toNumber() - hf / 2, f, t, CT);
            bouton(dc, 0, "Juste", VERT); bouton(dc, 2, "Facile", VERT); bouton(dc, 3, "À fond", VERT); bouton(dc, 1, "Corriger", SOMBRE);
            ligne(dc, (h * 0.765).toNumber(), "Puis " + Seance.serieTxt(Seance.serie()), 4, GRIS);
            return;
        }
        dc.setColor(BLEU, Graphics.COLOR_TRANSPARENT);
        dc.drawText(w / 2, (h * 0.41).toNumber() - hf / 2, f, t, CT);
        y = (h * 0.41).toNumber() + hf / 2 - 4;
        if (a.mot.length() > 0) { y = ligne(dc, y, a.mot, 4, OR); }
        else { y = ligne(dc, y, "Ensuite", 4, GRIS); }
        if (Seance.i != a.derniere[0]) { y = ligne(dc, y, Seance.ex()[X_NOM], 3, BLANC); }
        else { y = ligne(dc, y, "Série " + (Seance.j + 1), 3, BLANC); }
        ligne(dc, y - 2, Seance.serieTxt(Seance.serie()), 3, BLANC);
    }
    function effort(dc) {
        var e = a.effort, y;
        anneau(dc, e / 10.0, e >= 9 ? ROUGE : (e >= 7 ? OR : VERT));
        y = ligne(dc, (h * 0.12).toNumber(), "Ton effort ?", 3, BLANC);
        ligne(dc, y - 2, "HAUT ou BAS", 4, GRIS);
        var f = Graphics.FONT_NUMBER_HOT, hf = dc.getFontHeight(f);
        if (e == 0) { ligne(dc, h / 2 - dc.getFontHeight(Graphics.FONT_LARGE) / 2, "À noter", 0, SOMBRE); }
        else { dc.setColor(BLANC, Graphics.COLOR_TRANSPARENT); dc.drawText(w / 2, (h * 0.52).toNumber() - hf / 2, f, "" + e, CT); }
        ligne(dc, (h * 0.65).toNumber(), e == 0 ? "de 1 à 10" : (e <= 2 ? "Très facile" : (e <= 4 ? "Facile" : (e <= 6 ? "Moyen" : (e <= 8 ? "Difficile" : "Maximum")))), 3, GRIS);
        ligne(dc, (h * 0.76).toNumber(), "START : garder", 4, VERT);
        repere(dc, VERT);
    }
    function fin(dc) {
        var b = a.bilan, y;
        anneau(dc, 1.0, VERT);
        y = ligne(dc, (h * 0.13).toNumber(), "Bravo !", 1, VERT);
        y = titre(dc, y, b[0], BLANC);
        y = ligne(dc, y + 4, b[1], 2, BLANC);
        y = ligne(dc, y, Seance.duree(b[2]) + (b[3] > 0 ? ", " + b[3] + " bpm" : ""), 3, GRIS);
        var q = Lien.file().size();
        var bas = (h * 0.71).toNumber();
        if (y > bas) { bas = y; }
        ligne(dc, bas, q == 0 ? "Bien reçue" : (a.net.echec > 0 ? "Gardée ici" : "Envoi..."), 4, q == 0 ? VERT : OR);
    }
    function case_(dc, x, y, t, u, f, coul) {
        dc.setColor(coul, Graphics.COLOR_TRANSPARENT);
        dc.drawText(x, y, f, t, CT);
        dc.setColor(GRIS, Graphics.COLOR_TRANSPARENT);
        dc.drawText(x, y + dc.getFontHeight(f) - 4, Graphics.FONT_XTINY, u, CT);
    }
    function sortie(dc) {
        var y, sec = Sortie.temps(), v = Sortie.type == 1, moy = sec > 0 ? Sortie.dist / sec : 0.0;
        if (Sortie.t0 == 0) {
            var ok = Sortie.gps >= 3;
            y = ligne(dc, (h * 0.2).toNumber(), Sortie.NOMS[Sortie.type], 1, BLANC);
            y = ligne(dc, h / 2 - dc.getFontHeight(Graphics.FONT_MEDIUM) / 2, ok ? "GPS prêt" : "Recherche GPS...", 1, ok ? VERT : OR);
            ligne(dc, y + 4, ok ? "" : "Reste à découvert", 4, GRIS);
            ligne(dc, (h * 0.74).toNumber(), "START : partir", 3, VERT);
            repere(dc, VERT);
            return;
        }
        if (a.ecran == 2) { trace(dc); return; }
        y = tete(dc, sec);
        if (Sortie.arret > 0) {
            ligne(dc, y + 2, "En pause", 1, OR);
            ligne(dc, h / 2 - dc.getFontHeight(Graphics.FONT_LARGE) / 2, Sortie.kmTxt(Sortie.dist) + " km", 0, BLANC);
            ligne(dc, (h * 0.65).toNumber(), "START : reprendre", 4, VERT);
            ligne(dc, (h * 0.76).toNumber(), "RETOUR : finir", 4, GRIS);
            return;
        }
        var km = Sortie.kmTxt(Sortie.dist), vv = Sortie.vit * 3.6, vm = moy * 3.6;
        if (a.ecran == 0) {
            var f = Graphics.FONT_NUMBER_HOT, hf = dc.getFontHeight(f);
            nombre(dc, w / 2, y - 2, km, f, Graphics.FONT_LARGE, BLANC);
            dc.setColor(GRIS, Graphics.COLOR_TRANSPARENT);
            dc.drawText(w / 2, y + hf - 8, Graphics.FONT_XTINY, "km", CT);
            y = y + hf + dc.getFontHeight(Graphics.FONT_XTINY) - 8;
            var g = Graphics.FONT_LARGE;
            case_(dc, (w * 0.31).toNumber(), y, v ? vv.format("%.1f") : Sortie.allureTxt(Sortie.allure(Sortie.vit)), v ? "km/h" : "allure", g, VERT);
            case_(dc, (w * 0.69).toNumber(), y, v ? vm.format("%.1f") : Sortie.allureTxt(Sortie.allure(moy)), "moyenne", g, BLANC);
            ligne(dc, (h * 0.83).toNumber(), a.mot.length() > 0 ? a.mot : "", 4, OR);
            return;
        }
        var z = Coeur.zone(Seance.cfg == null ? 0 : Seance.cfg["fc"]), b = Coeur.bilan(), fg = Graphics.FONT_NUMBER_HOT;
        dc.setColor(coulZone(), Graphics.COLOR_TRANSPARENT);
        dc.drawText(w / 2, y, fg, Coeur.fc > 0 ? "" + Coeur.fc : "--", CT);
        y += dc.getFontHeight(fg) - 6;
        y = ligne(dc, y, z > 0 ? "Zone " + z : "bpm", 3, coulZone());
        y = ligne(dc, y, "Moyen " + b[0] + ", max " + b[1], 4, GRIS);
        ligne(dc, y, "Dénivelé + " + Sortie.dplus.toNumber() + " m", 4, GRIS);
    }
    // le parcours, sans carte
    function trace(dc) {
        var n = Sortie.T.size(), k;
        if (n < 2) { ligne(dc, h / 2 - 12, "Le parcours s'affiche ici", 4, GRIS); return; }
        var a1 = Sortie.A[0], a2 = a1, o1 = Sortie.O[0], o2 = o1;
        for (k = 1; k < n; k++) {
            var p = Sortie.A[k], q = Sortie.O[k];
            if (p < a1) { a1 = p; } if (p > a2) { a2 = p; }
            if (q < o1) { o1 = q; } if (q > o2) { o2 = q; }
        }
        var c = Math.cos(Sortie.rad((a1 + a2) / 200000.0)), dx = (o2 - o1) * c, dy = (a2 - a1).toFloat(), m = Math.sqrt(dx * dx + dy * dy), e = m < 10 ? 1.0 : (w - 84) / m;
        var pasv = n > 200 ? n / 200 + 1 : 1, x0 = 0, y0 = 0;
        dc.setPenWidth(4);
        dc.setColor(VERT, Graphics.COLOR_TRANSPARENT);
        for (k = 0; k < n; k += pasv) {
            var x = (w / 2 + ((Sortie.O[k] - o1) * c - dx / 2) * e).toNumber(), y = (h / 2 - ((Sortie.A[k] - a1) - dy / 2) * e).toNumber();
            if (k > 0) { dc.drawLine(x0, y0, x, y); }
            else { dc.setColor(BLANC, Graphics.COLOR_TRANSPARENT); dc.fillCircle(x, y, 5); dc.setColor(VERT, Graphics.COLOR_TRANSPARENT); }
            x0 = x; y0 = y;
        }
        dc.setPenWidth(1);
        dc.setColor(OR, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(x0, y0, 6);
        ligne(dc, (h * 0.80).toNumber(), Sortie.kmTxt(Sortie.dist) + " km", 4, BLANC);
    }
}
