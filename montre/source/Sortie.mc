// Cardio de la montre (séance et sortie) et sortie GPS : parcours, distance, allure.
using Toybox.Activity;
using Toybox.Math;
using Toybox.ActivityRecording;
using Toybox.Position;
using Toybox.Sensor;
using Toybox.Application.Storage;

module Coeur {
    var fc = 0, n = 0, somme = 0, maxi = 0;
    var L = [], pas = 10;     // une mesure toutes les `pas` secondes, resserrée si la séance est longue
    function zero() { n = 0; somme = 0; maxi = 0; L = []; pas = 10; }
    function allumer() { Sensor.setEnabledSensors([Sensor.SENSOR_HEARTRATE]); }
    function lire() {
        var a = Activity.getActivityInfo(), v = a == null ? null : a.currentHeartRate;
        if (v == null) { var s = Sensor.getInfo(); v = s == null ? null : s.heartRate; }
        fc = v == null || v < 25 || v > 240 ? 0 : v;
    }
    // t = secondes depuis le début
    function noter(t) {
        if (fc > 0) { n++; somme += fc; if (fc > maxi) { maxi = fc; } }
        if (t / pas >= L.size()) {
            L.add(fc);
            if (L.size() >= 600) {
                var M = [];
                for (var k = 0; k < L.size(); k += 2) { M.add(L[k]); }
                L = M; pas = pas * 2;
            }
        }
    }
    function bilan() { return [n > 0 ? somme / n : 0, maxi]; }
    function texte() {
        var r = pas + ";";
        for (var k = 0; k < L.size(); k++) { r += (k > 0 ? "," : "") + L[k]; }
        return r;
    }
    function garder() { Storage.setValue("fc", [n, somme, maxi, pas, L]); }
    function reprendre() { var o = Storage.getValue("fc"); if (o != null) { n = o[0]; somme = o[1]; maxi = o[2]; pas = o[3]; L = o[4]; } }
    // zone 1 à 5 selon la FC max de Bogatyr, 0 si inconnue
    function zone(mx) {
        if (fc == 0 || mx < 100) { return 0; }
        var p = fc * 100 / mx;
        return p < 60 ? 1 : (p < 70 ? 2 : (p < 80 ? 3 : (p < 90 ? 4 : 5)));
    }
}

// l'activité Garmin (fichier envoyé à Garmin Connect)
module Fit {
    var s = null;
    function demarrer(nom, sport, sous) {
        if (s != null) { return; }
        try {
            s = ActivityRecording.createSession({ :name => nom, :sport => sport, :subSport => sous });
            s.start();
        } catch (e) { s = null; }
    }
    function pause() { if (s != null && s.isRecording()) { s.stop(); } }
    function reprise() { if (s != null && !s.isRecording()) { s.start(); } }
    function tour() { if (s != null && s.isRecording()) { s.addLap(); } }
    function finir(garder) {
        if (s == null) { return; }
        if (s.isRecording()) { s.stop(); }
        if (garder) { s.save(); } else { s.discard(); }
        s = null;
    }
    function kcal() { var a = Activity.getActivityInfo(); return a == null || a.calories == null ? 0 : a.calories; }
}

module Sortie {
    const MAXI = 800;
    const SPORTS = ["course", "velo", "marche"];
    const NOMS = ["Course", "Vélo", "Marche"];
    var type = 0, t0 = 0, arret = 0, dist = 0.0, vit = 0.0, gps = 0, base = 0.0;
    var T = [], A = [], O = [], H = [];
    var ecart = 4, km = 0, kmT = 0, dernier = 0, dplus = 0.0, altR = null;

    function allumer(cb) { Position.enableLocationEvents(Position.LOCATION_CONTINUOUS, cb); }
    function eteindre(cb) { Position.enableLocationEvents(Position.LOCATION_DISABLE, cb); }
    function zero(k) {
        type = k; t0 = Seance.maintenant(); arret = 0; dist = 0.0; vit = 0.0; base = 0.0;
        T = []; A = []; O = []; H = []; ecart = 4; km = 0; kmT = 0; dernier = 0; dplus = 0.0; altR = null;
    }
    function temps() { return t0 == 0 ? 0 : (arret > 0 ? arret : Seance.maintenant()) - t0; }
    function pauser() { if (arret == 0) { arret = Seance.maintenant(); vit = 0.0; Fit.pause(); } }
    function relancer() { if (arret > 0) { t0 += Seance.maintenant() - arret; arret = 0; Fit.reprise(); } }
    function rad(x) { return x * 0.017453293; }
    function metres(a1, o1, a2, o2) {
        var y = (a2 - a1) * 1.11195, x = (o2 - o1) * 1.11195 * Math.cos(rad((a1 + a2) / 200000.0));
        return Math.sqrt(x * x + y * y);
    }
    function position(info) {
        gps = info == null || info.accuracy == null ? 0 : info.accuracy;
        if (t0 == 0 || arret > 0 || gps < Position.QUALITY_USABLE || info.position == null) { return; }
        var t = temps();
        if (T.size() > 0 && t - T[T.size() - 1] < ecart) { return; }
        var d = info.position.toDegrees(), a = Math.round(d[0] * 100000).toNumber(), o = Math.round(d[1] * 100000).toNumber();
        if (a > 9000000 || a < -9000000 || o > 18000000 || o < -18000000) { return; }
        var h = null, i = Activity.getActivityInfo();
        if (i != null && i.altitude != null) { h = i.altitude; } else if (info.altitude != null) { h = info.altitude; }
        if (h != null) {
            if (altR == null) { altR = h; }
            else if (h - altR >= 3) { dplus += h - altR; altR = h; }
            else if (altR - h >= 3) { altR = h; }
        }
        T.add(t); A.add(a); O.add(o); H.add(h == null ? null : Math.round(h).toNumber());
        if (T.size() >= MAXI) { T = moitie(T); A = moitie(A); O = moitie(O); H = moitie(H); ecart = ecart * 2; }
    }
    function moitie(L) { var M = []; for (var k = 0; k < L.size(); k += 2) { M.add(L[k]); } return M; }
    // chaque seconde ; true quand un kilomètre vient d'être bouclé
    function battre() {
        if (t0 == 0 || arret > 0) { return false; }
        var i = Activity.getActivityInfo();
        if (i != null) {
            if (i.elapsedDistance != null) { dist = base + i.elapsedDistance; }
            vit = i.currentSpeed == null ? 0.0 : i.currentSpeed;
        }
        if (dist >= (km + 1) * 1000) {
            km = (dist / 1000).toNumber(); dernier = temps() - kmT; kmT = temps();
            Fit.tour();
            return true;
        }
        return false;
    }
    // allure en secondes par km, 0 si à l'arrêt
    function allure(v) { return v < 0.4 ? 0 : (1000 / v).toNumber(); }
    function allureTxt(s) { return s == 0 || s > 3599 ? "--:--" : s / 60 + ":" + (s % 60).format("%02d"); }
    function kmTxt(m) { var c = (m / 10).toNumber(); return c / 100 + "," + (c % 100).format("%02d"); }

    // le parcours en morceaux de 100 points (différences entre deux points)
    function parts(id, effort, kcal, cm, mal) {
        var n = T.size(), P = ["R|1|" + id + "|G|" + t0 + "|" + temps() + "|" + effort + "|" + kcal + "|" + cm[0] + "|" + cm[1] + "|" + mal + "||" + SPORTS[type] + "|" + Math.round(dist).toNumber() + "|" + Math.round(dplus).toNumber() + "\nH|" + Coeur.texte()];
        for (var d = 0; d < n; d += 100) {
            var r = "P|", pt = 0, pa = 0, po = 0;
            for (var k = d; k < d + 100 && k < n; k++) {
                r += (k > d ? ";" : "") + (T[k] - pt) + "," + (A[k] - pa) + "," + (O[k] - po) + "," + (H[k] == null ? "" : H[k]);
                pt = T[k]; pa = A[k]; po = O[k];
            }
            P.add(r);
        }
        return P;
    }
    function garder() {
        Storage.setValue("sortie", [type, t0, arret, dist, ecart, km, kmT, dernier, dplus, T.size(), Seance.maintenant()]);
        var N = [T, A, O, H];
        for (var k = 0; k < 4; k++) { Storage.setValue("so" + k, N[k]); }
    }
    function reprendre() {
        var o = Storage.getValue("sortie");
        if (o == null) { return false; }
        type = o[0]; t0 = o[1]; arret = o[2] > 0 ? o[2] : o[10]; dist = o[3]; base = o[3]; ecart = o[4]; km = o[5]; kmT = o[6]; dernier = o[7]; dplus = o[8];
        T = Storage.getValue("so0"); A = Storage.getValue("so1"); O = Storage.getValue("so2"); H = Storage.getValue("so3");
        if (T == null || A == null || O == null || H == null || A.size() != T.size() || O.size() != T.size() || H.size() != T.size()) { T = []; A = []; O = []; H = []; }
        vit = 0.0; altR = null;
        return true;
    }
    function oublier() { Storage.deleteValue("sortie"); for (var k = 0; k < 4; k++) { Storage.deleteValue("so" + k); } }
}
