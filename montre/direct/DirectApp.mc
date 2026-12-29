// Séance automatique dans le simulateur de Garmin, contre le vrai serveur en ligne. Absent du fichier installé sur la montre.
using Toybox.System;
using Toybox.Application.Storage;

class DirectApp extends BogatyrApp {
    var t = null, fini = 0, dit = "", allers = 0, debut = 0, haut = 0;
    function initialize() { BogatyrApp.initialize(); }
    function onStart(state) {
        Storage.clearValues();
        Lien.deriver("CODE_DU_TEST");
        Storage.setValue("lien", [Lien.code, Lien.id, Lien.b64(Lien.kc), Lien.b64(Lien.km)]);
        BogatyrApp.onStart(state);
        t = new Touches(self);
    }
    // une ligne arrive du téléphone : la montre répond aussitôt, le téléphone mesure l'aller-retour
    function suivreTelephone(faite, c, r, ecart) {
        BogatyrApp.suivreTelephone(faite, c, r, ecart);
        allers++; Seance.X[0][X_REPOS] = 100 + allers; Seance.sale = true;
    }
    function battre() {
        BogatyrApp.battre();
        var m = "DIRECT phase " + phase + " reseau [" + net.etat + "] file " + Lien.file().size() + " exercices " + Seance.X.size();
        var u = System.getSystemStats(); if (u.usedMemory > haut) { haut = u.usedMemory; System.println("DIRECT mémoire " + haut + " sur " + u.totalMemory); }
        if (!m.equals(dit)) { System.println(m); dit = m; }
        if (fini == 0 && phase == P_ACCUEIL && Seance.X.size() > 0) { fini = 1; t.onSelect(); debut = Seance.maintenant(); }
        else if (debut > 0 && allers < 10 && Seance.maintenant() - debut < 60) { }
        else if (phase == P_CHRONO) { fin = Seance.maintenant(); }
        else if (phase >= P_ECHAUF && phase <= P_REPOS) { t.onSelect(); }
        else if (phase == P_EFFORT) { t.onPreviousPage(); t.onSelect(); }
    }
}
