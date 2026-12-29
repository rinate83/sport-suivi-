// Fait défiler les écrans dans le simulateur officiel, pour les photographier. Absent du fichier installé sur la montre.
using Toybox.System;
using Toybox.Application.Storage;

class DemoApp extends BogatyrApp {
    const PLAN = "B|1|111|1798500000|185|0||0|0|\nS|Full body A|70|8|5\nE|Squat barre|120|0|1|0|1||2|8|Tempo 3-1-1|0|kg\ns|0|8|60||\ns|0|8|60||\ns|0|8|60||\nE|Développé couché haltères incliné|90|1|1|1|0|||10||0|kg/halt.\ns|0|10|22.5||\ns|0|10|22.5||\nE|Tractions|90|0|0|0|1|||6||0|kg\ns|0|6|||\ns|0|6|||\nE|Planche latérale|45|0|0|0|0|côté||0||1|kg\ns|1|30|||\ns|1|30|||";
    var pas = 0;
    function initialize() { BogatyrApp.initialize(); }
    function battre() {
        pas++;
        if (pas % 4 != 0) { Toybox.WatchUi.requestUpdate(); return; }
        var n = pas / 4;
        if (n == 1) { Storage.setValue("lie", true); Seance.X = []; }
        else if (n == 2) { Storage.setValue("plan", PLAN); chargerPlan(); }
        else if (n == 3) { commencer(); Coeur.fc = 128; direct.actif = true; direct.ph = true; }
        else if (n == 4) { aLaSerie(); }
        else if (n == 5) { champ = 1; Seance.reglerKg(1); }
        else if (n == 6) { start(); }
        else if (n == 7) { repondre("f"); }
        else if (n == 8) { allerA(1); }
        else if (n == 9) { start(); }
        else if (n == 10) { start(); }
        else if (n == 11) { allerA(3); }
        else if (n == 12) { phase = P_CHRONO; compter(30); }
        else if (n == 13) { terminer(); effort = 7; }
        else if (n == 14) { bilan = ["Full body A", "9 séries, 1970 kg", 3725, 128]; phase = P_FIN; }
        else if (n == 15) { phase = P_ACCUEIL; page = 1; }
        else if (n == 16) { preparerSortie(0); }
        else if (n == 17) { Sortie.zero(0); Sortie.t0 -= 1510; Sortie.dist = 12450.0; Sortie.vit = 2.95; Coeur.fc = 154; Coeur.n = 1; Coeur.somme = 150; Coeur.maxi = 171; }
        else if (n == 18) { ecran = 1; }
        else if (n == 19) { ecran = 0; Sortie.arret = Seance.maintenant(); }
        System.println("ECRAN " + n + " memoire " + System.getSystemStats().usedMemory + " / " + System.getSystemStats().totalMemory);
        Toybox.WatchUi.requestUpdate();
    }
}
