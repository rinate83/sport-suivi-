// Essais lancés dans le simulateur officiel de Garmin (GitHub). Absents du fichier installé sur la montre.
using Toybox.Test;
using Toybox.Lang;
using Toybox.System;
using Toybox.Application;
using Toybox.Application.Storage;
using Toybox.Graphics;

module Essais {
    const PLAN = "B|1|111|1798500000|185|0||0|0|\nS|Full body A|70|8|5\nE|Squat barre|120|0|1|0|1||2|8|Tempo 3-1-1|0|kg\ns|0|8|60||\ns|0|8|60||\ns|0|8|60||\nE|Développé couché haltères incliné|90|1|1|1|0|||10||0|kg/halt.\ns|0|10|22.5||\ns|0|10|22.5||\nE|Tractions|90|0|0|0|1|||6||0|kg\ns|0|6|||\ns|0|6|||\nE|Planche latérale|45|0|0|0|0|côté||0||1|kg\ns|1|30|||\ns|1|30|||";
    function dessin() {
        var b = new Graphics.BufferedBitmap({ :width => 260, :height => 260 });
        return b.getDc();
    }

    // même code sur le téléphone et sur la montre : même adresse, et un message du téléphone se lit ici
    (:test)
    function chiffrement(log) {
        Lien.deriver("ABCDEFGHJKLM");
        log.debug("id " + Lien.id);
        if (!Lien.id.equals("fef99b8b6a31681e59b78f9a741bce1a")) { return false; }
        var t = Lien.ouvrir("sI/5pzlQi+xcOnim+eqP9TYA931V13oFn3YnuiRXpQN8EGV1eAlHZJHEZUCvCya2jtr7r4Ma23GTS75Yaunr0OXOC4FwU3RyrTcXwrJ3raM=");
        log.debug("texte " + t);
        if (t == null || !t.equals("S|Développé|é")) { return false; }
        var u = Lien.ouvrir(Lien.fermer(PLAN));
        return u != null && u.equals(PLAN) && Lien.nouveauCode().length() == 12;
    }
    (:test)
    function lecture(log) {
        if (!Seance.lire(PLAN)) { return false; }
        log.debug(Seance.nom + " " + Seance.X.size() + " " + Seance.total());
        return Seance.X.size() == 4 && Seance.total() == 9 && Seance.X[1][X_SETS][0][Z_KG] == 22.5 && Seance.X[3][X_COTE].equals("côté");
    }
    (:test)
    function charges(log) {
        Seance.lire(PLAN);
        Seance.valider();
        log.debug(Seance.ressenti(0, 0, "f"));
        if (Seance.X[0][X_SETS][1][Z_KG] != 65) { return false; }
        Seance.i = 0; Seance.j = 1; Seance.valider();
        log.debug(Seance.ressenti(0, 1, "d"));
        Seance.garder(P_SERIE);
        return Seance.reprendre() && Seance.X[0][X_SETS][0][Z_FAIT] && Seance.kgTxt(22.5).equals("22,5");
    }
    // une validation et un exercice déplacé sur le téléphone, appliqués sur la montre
    (:test)
    function suivi(log) {
        var a = Application.getApp();
        if (a.net == null) { a.net = new Reseau(a.method(:planRecu)); }
        Seance.lire(PLAN); Seance.t0 = Seance.maintenant() - 60; Seance.pause = 0;
        a.phase = P_SERIE; a.derniere = null; a.direct = new Direct(a);
        var d = a.direct, D = {}; d.debut(0, false); d.note = {};
        d.lire("v=0\n0.0=1|8|62.50|j|50\nc=0|1\nr=" + (Seance.maintenant() + 90) + "|120", D, null);
        d.appliquer(D);
        log.debug("phase " + a.phase + " serie " + Seance.i + "." + Seance.j + " reste " + a.reste());
        if (!Seance.X[0][X_SETS][0][Z_FAIT] || Seance.X[0][X_SETS][0][Z_KG] != 62.5 || a.phase != P_REPOS || Seance.j != 1) { return false; }
        Seance.sale = false; D = {}; d.note = {};
        d.lire("v=1\nm=1,0\nT=E|Rowing|90|0|1|0|1|||8||0|kg~s|0|8|50||~E|Squat barre|120|0|1|0|1||2|8||0|kg~s|0|8|60||~s|0|8|60||\n1.0=1|8|62.50|j|50\n1.1=0|8|60.00||0\n0.0=0|8|50.00||0\nc=1|1\nr=0", D, null);
        d.appliquer(D); d.arreter(); a.phase = P_ACCUEIL;
        log.debug("exercices " + Seance.X.size() + " version " + Seance.vers + " serie " + Seance.i + "." + Seance.j);
        return Seance.X.size() == 2 && Seance.vers == 1 && Seance.i == 1 && Seance.j == 1 && Seance.X[1][X_SETS][0][Z_FAIT];
    }
    // toute la séance et tous les écrans, avec les vraies polices
    (:test)
    function parcours(log) {
        var a = Application.getApp(), dc = dessin(), v = new Vue(a), t = new Touches(a), n = 0;
        if (a.net == null) { a.net = new Reseau(a.method(:planRecu)); }
        Lien.nouveau(); a.phase = P_ACCUEIL; a.page = 0; Seance.X = []; v.onUpdate(dc);
        Storage.setValue("lie", true); v.onUpdate(dc);
        Storage.setValue("plan", PLAN); a.chargerPlan(); v.onUpdate(dc);
        t.onSelect();
        while (a.phase != P_EFFORT && n < 60) {
            v.onUpdate(dc);
            if (a.phase == P_CHRONO) { a.fin = Seance.maintenant() - 1; a.battre(); } else { t.onSelect(); }
            n++;
        }
        log.debug("étapes " + n + ", séries " + Seance.faites());
        v.onUpdate(dc);
        t.onPreviousPage();
        var ok = a.phase == P_EFFORT && Seance.faites() == 9;
        a.abandonner(); v.onUpdate(dc);
        a.preparerSortie(0); v.onUpdate(dc); a.partir(); a.battre(); v.onUpdate(dc); t.onNextPage(); v.onUpdate(dc); t.onNextPage(); v.onUpdate(dc); t.onSelect(); v.onUpdate(dc);
        a.jeterSortie();
        var m = System.getSystemStats();
        log.debug("mémoire " + m.usedMemory + " / " + m.totalMemory);
        Storage.clearValues();
        return ok;
    }
    // largeur de chaque signe, pour tests/donnees/montre-polices.json
    (:test)
    function polices(log) {
        var F = [Graphics.FONT_XTINY, Graphics.FONT_TINY, Graphics.FONT_SMALL, Graphics.FONT_MEDIUM, Graphics.FONT_LARGE, Graphics.FONT_NUMBER_MILD, Graphics.FONT_NUMBER_MEDIUM, Graphics.FONT_NUMBER_HOT, Graphics.FONT_NUMBER_THAI_HOT], dc = dessin();
        var S = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]_abcdefghijklmnopqrstuvwxyzàâäçéèêëîïôöùûüÀÂÇÉÈÊËÎÏÔÙÛœŒ°²";
        for (var k = 0; k < F.size(); k++) {
            var r = "LARGEUR " + k + " " + dc.getFontHeight(F[k]) + " " + dc.getFontAscent(F[k]);
            for (var n = 0; n < S.length(); n++) { r += " " + dc.getTextWidthInPixels(S.substring(n, n + 1), F[k]); }
            System.println(r);
        }
        return true;
    }
    // mémoire dans le pire cas : sortie très longue, puis envoi
    (:test)
    function memoire(log) {
        var m0 = System.getSystemStats().usedMemory;
        Seance.lire(PLAN);
        var m1 = System.getSystemStats().usedMemory;
        Sortie.zero(0); Coeur.zero();
        for (var k = 0; k < 799; k++) { Sortie.T.add(k * 20); Sortie.A.add(4885000 + k); Sortie.O.add(235000 + k); Sortie.H.add(100 + k % 50); }
        for (var k = 0; k < 599; k++) { Coeur.L.add(120 + k % 60); }
        var m2 = System.getSystemStats().usedMemory, P = Sortie.parts("1", 5, 100, [120, 150], 0), m3 = System.getSystemStats().usedMemory;
        Lien.deriver("ABCDEFGHJKLM");
        var c = Lien.fermer(P[0]), m4 = System.getSystemStats().usedMemory;
        System.println("MEMOIRE depart " + m0 + ", seance " + (m1 - m0) + ", parcours " + (m2 - m1) + ", morceaux " + (m3 - m2) + ", chiffre " + (m4 - m3) + ", envoi " + c.length() + ", parts " + P.size());
        Sortie.zero(0); Coeur.zero(); Seance.X = [];
        return true;
    }
}
