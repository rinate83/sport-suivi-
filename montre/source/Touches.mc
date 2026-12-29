using Toybox.WatchUi;
using Toybox.Lang;

// START = l'action principale, HAUT / BAS = régler, RETOUR = changer de réglage ou corriger, HAUT appui long = menu
class Touches extends WatchUi.BehaviorDelegate {
    var a;
    function initialize(app) { BehaviorDelegate.initialize(); a = app; }

    function onSelect() {
        var p = a.phase;
        if (p == P_ACCUEIL) {
            if (a.page == 0) { a.commencer(); }
            else {
                var r = a.risque(a.page - 1);
                if (r > 0) { var c = new WatchUi.Confirmation(r == 2 ? "Bloqué : mode reprise. Quitter ?" : "Déconseillé en ce moment. Continuer ?"); WatchUi.pushView(c, new Accord(a, r == 2 ? :rien : :sortie), WatchUi.SLIDE_LEFT); }
                else { a.preparerSortie(a.page - 1); }
            }
        }
        else if (p == P_ECHAUF) { if (Seance.pause > 0) { a.pauser(); } else { a.aLaSerie(); Seance.garder(a.phase); } }
        else if (p == P_SERIE) { a.start(); }
        else if ((p == P_PLACE || p == P_CHRONO) && Seance.pause > 0) { a.pauser(); }
        else if (p == P_PLACE) { a.vibrer(2); a.partirChrono(); }
        else if (p == P_CHRONO) { a.arreterChrono(); }
        else if (p == P_REPOS) { if (Seance.pause > 0) { a.pauser(); } else if (a.question) { a.repondre("j"); } else { a.aLaSerie(); Seance.garder(a.phase); } }
        else if (p == P_EFFORT) { a.enregistrer(); }
        else if (p == P_FIN) { a.accueil(); }
        else if (p == P_SORTIE) {
            if (Sortie.t0 == 0) { a.partir(); }
            else if (Sortie.arret > 0) { Sortie.relancer(); a.vibrer(1); }
            else { Sortie.pauser(); a.vibrer(1); Sortie.garder(); }
        }
        a.direct.voir();
        WatchUi.requestUpdate();
        return true;
    }
    function bouger(s) {
        var p = a.phase;
        if (p == P_ACCUEIL) { a.page = (a.page - s + 4) % 4; }
        else if (p == P_SERIE) { if (a.champ == 1) { Seance.reglerKg(s); } else { Seance.reglerVal(s); } a.direct.plusTard(1); }
        else if (p == P_REPOS) { if (a.question) { a.repondre(s > 0 ? "f" : "d"); } else { a.repos(15 * s); a.direct.plusTard(1); } }
        else if (p == P_EFFORT) { a.effort = a.effort == 0 ? (s > 0 ? 6 : 5) : a.effort + s; if (a.effort > 10) { a.effort = 10; } if (a.effort < 1) { a.effort = 1; } }
        else if (p == P_SORTIE) { a.ecran = (a.ecran - s + 3) % 3; }
        a.direct.voir();
        WatchUi.requestUpdate();
        return true;
    }
    function onPreviousPage() { return bouger(1); }
    function onNextPage() { return bouger(-1); }

    function onBack() {
        var p = a.phase;
        if (p == P_ACCUEIL) { return false; }
        if (p == P_SERIE) { if (Seance.ex()[X_KG] && !Seance.serie()[Z_TEMPS]) { a.champ = 1 - a.champ; } else { onMenu(); } }
        else if (p == P_REPOS) { a.corriger(); }
        else if (p == P_PLACE || p == P_CHRONO) { a.phase = P_SERIE; Seance.sale = true; }
        else if (p == P_FIN) { a.accueil(); }
        else if (p == P_SORTIE && Sortie.t0 == 0) { a.jeterSortie(); }
        else { onMenu(); }
        a.direct.voir();
        WatchUi.requestUpdate();
        return true;
    }
    function onMenu() {
        var p = a.phase, m = new WatchUi.Menu2({ :title => p == P_ACCUEIL ? "Bogatyr" : (a.sortie ? "Sortie" : "Séance") });
        if (p == P_ACCUEIL) {
            m.addItem(new WatchUi.MenuItem("Actualiser", null, :actualiser, {}));
            if (Lien.lie()) { m.addItem(new WatchUi.MenuItem("Nouveau code", "Délie ce téléphone", :code, {})); }
        } else if (p == P_FIN) { return true; }
        else if (a.sortie) {
            if (p == P_SORTIE && Sortie.t0 == 0) { return true; }
            m.addItem(new WatchUi.MenuItem("Terminer", "Enregistrer la sortie", :finir, {}));
            m.addItem(new WatchUi.MenuItem("Supprimer", "Ne rien garder", :jeter, {}));
        } else {
            if (p == P_EFFORT) { m.addItem(new WatchUi.MenuItem("Enregistrer", null, :sauver, {})); }
            else {
                m.addItem(new WatchUi.MenuItem(Seance.pause > 0 ? "Reprendre" : "Pause", null, :pause, {}));
                m.addItem(new WatchUi.MenuItem("Les exercices", "Choisir la suite", :liste, {}));
                m.addItem(new WatchUi.MenuItem("J'ai mal", "Laisser cet exercice", :mal, {}));
                m.addItem(new WatchUi.MenuItem("Terminer", "Enregistrer la séance", :terminer, {}));
            }
            m.addItem(new WatchUi.MenuItem("Abandonner", "Ne rien garder", :abandon, {}));
        }
        WatchUi.pushView(m, new Choix(a), WatchUi.SLIDE_UP);
        return true;
    }
}

class Choix extends WatchUi.Menu2InputDelegate {
    var a;
    function initialize(app) { Menu2InputDelegate.initialize(); a = app; }
    function onSelect(item) {
        var k = item.getId();
        if (k instanceof Lang.Number) { WatchUi.popView(WatchUi.SLIDE_DOWN); a.allerA(k); a.direct.voir(); return; }
        if (k == :liste) {
            var m = new WatchUi.Menu2({ :title => "Exercices" });
            for (var n = 0; n < Seance.X.size(); n++) {
                var s = Seance.X[n][X_SETS], f = 0;
                for (var q = 0; q < s.size(); q++) { if (s[q][Z_FAIT]) { f++; } }
                m.addItem(new WatchUi.MenuItem(Seance.X[n][X_NOM], f == s.size() ? "Fait" : (Seance.X[n][X_LAISSE] ? "Laissé de côté" : f + " sur " + s.size()), n, {}));
            }
            WatchUi.switchToView(m, new Choix(a), WatchUi.SLIDE_LEFT);
            return;
        }
        if (k == :abandon || k == :jeter || k == :code) {
            WatchUi.switchToView(new WatchUi.Confirmation(k == :code ? "Créer un nouveau code ?" : "Tout effacer ?"), new Accord(a, k), WatchUi.SLIDE_LEFT);
            return;
        }
        WatchUi.popView(WatchUi.SLIDE_DOWN);
        if (k == :actualiser) { a.sync = 0; a.net.echec = 0; a.net.etat = "Recherche..."; a.net.lancer(); }
        else if (k == :finir) { if (a.phase == P_EFFORT) { a.enregistrer(); } else { a.finirSortie(); } }
        else if (k == :sauver) { a.enregistrer(); }
        else if (k == :pause) { a.pauser(); }
        else if (k == :mal) { a.douleur(); }
        else if (k == :terminer) { a.terminer(); }
        a.direct.voir();
        WatchUi.requestUpdate();
    }
}

class Accord extends WatchUi.ConfirmationDelegate {
    var a, quoi;
    function initialize(app, k) { ConfirmationDelegate.initialize(); a = app; quoi = k; }
    function onResponse(r) {
        if (r == WatchUi.CONFIRM_YES) {
            if (quoi == :abandon) { a.abandonner(); }
            else if (quoi == :jeter) { a.jeterSortie(); }
            else if (quoi == :sortie) { a.preparerSortie(a.page - 1); }
            else if (quoi == :code) { Lien.nouveau(); a.accueil(); }
        }
        WatchUi.requestUpdate();
        return true;
    }
}
