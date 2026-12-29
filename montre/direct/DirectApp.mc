// Séance automatique dans le simulateur de Garmin, contre le vrai serveur en ligne. Absent du fichier installé sur la montre.
using Toybox.System;
using Toybox.Application.Storage;

class DirectApp extends BogatyrApp {
    var t = null, fini = 0, dit = "";
    function initialize() { BogatyrApp.initialize(); }
    function onStart(state) {
        Storage.clearValues();
        Lien.deriver("CODE_DU_TEST");
        Storage.setValue("lien", [Lien.code, Lien.id, Lien.b64(Lien.kc), Lien.b64(Lien.km)]);
        BogatyrApp.onStart(state);
        t = new Touches(self);
    }
    function battre() {
        BogatyrApp.battre();
        var m = "DIRECT phase " + phase + " reseau [" + net.etat + "] file " + Lien.file().size() + " exercices " + Seance.X.size();
        if (!m.equals(dit)) { System.println(m); dit = m; }
        if (fini == 0 && phase == P_ACCUEIL && Seance.X.size() > 0) { fini = 1; t.onSelect(); }
        else if (phase == P_CHRONO) { fin = Seance.maintenant(); }
        else if (phase >= P_ECHAUF && phase <= P_REPOS) { t.onSelect(); }
        else if (phase == P_EFFORT) { t.onPreviousPage(); t.onSelect(); }
    }
}
