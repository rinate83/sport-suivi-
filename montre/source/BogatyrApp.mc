using Toybox.Application;
using Toybox.Application.Storage;
using Toybox.ActivityRecording;
using Toybox.Attention;
using Toybox.Timer;
using Toybox.WatchUi;

// les écrans
enum { P_ACCUEIL, P_ECHAUF, P_SERIE, P_PLACE, P_CHRONO, P_REPOS, P_EFFORT, P_FIN, P_SORTIE }

class BogatyrApp extends Application.AppBase {
    var phase = P_ACCUEIL;
    var page = 0;          // accueil : 0 séance, 1 à 3 sorties
    var champ = 0;         // série : 0 répétitions, 1 charge
    var fin = 0;           // fin du compte à rebours en cours (secondes)
    var duree = 1;
    var derniere = null;   // [exercice, série] qui vient d'être faite
    var question = false;  // ressenti à donner
    var mot = "";          // petite phrase sous le repos
    var effort = 0;
    var sortie = false;    // l'effort concerne une sortie GPS
    var bilan = null;
    var ecran = 0;         // sortie : écran affiché
    var net = null;
    var direct = null;
    // chrono d'une série : heure de fin, lancé par le téléphone ?, fin déjà signalée ?
    var finC = 0, suivi = false, sonne = false;
    var sync = 0;
    var _tic = null;
    var flash = 0;

    function initialize() { AppBase.initialize(); }

    function onStart(state) {
        Lien.charger();
        net = new Reseau(method(:planRecu));
        direct = new Direct(self);
        Coeur.allumer();
        chargerPlan();
        if (Storage.getValue("sortie") != null) { reprendreSortie(); }
        else if (Storage.getValue("live") != null) { reprendreSeance(); }
        else { net.lancer(); }
        _tic = new Timer.Timer();
        _tic.start(method(:battre), 1000, true);
    }
    function onStop(state) {
        if (_tic != null) { _tic.stop(); }
        if (enSeance()) { Seance.garder(phase); Coeur.garder(); }
        if (phase == P_SORTIE || (phase == P_EFFORT && sortie)) { Sortie.garder(); Coeur.garder(); }
        Fit.finir(true);
        Sortie.eteindre(method(:surPosition));
    }
    function getInitialView() { return [new Vue(self), new Touches(self)]; }

    function enSeance() { return (phase >= P_ECHAUF && phase <= P_REPOS) || (phase == P_EFFORT && !sortie); }
    function chargerPlan() {
        var t = Storage.getValue("plan");
        if (t == null || !Seance.lire(t)) { Seance.X = []; }
        if (Seance.cle.length() > 0 && Seance.cle.equals(Storage.getValue("faite"))) { Seance.X = []; }
    }
    function planRecu() {
        if (phase != P_ACCUEIL) { return; }
        chargerPlan();
        page = 0;
        vibrer(1);
    }
    // 1 = court, 2 = fin de repos, 3 = réussite
    function vibrer(k) {
        if (!(Attention has :vibrate)) { return; }
        var v = [new Attention.VibeProfile(k == 1 ? 50 : 100, k == 1 ? 120 : 400)];
        if (k > 1) { v.add(new Attention.VibeProfile(0, 200)); v.add(new Attention.VibeProfile(100, 400)); }
        if (k > 2) { v.add(new Attention.VibeProfile(0, 200)); v.add(new Attention.VibeProfile(100, 600)); }
        Attention.vibrate(v);
        if (k > 1 && (Attention has :playTone)) { Attention.playTone(k == 2 ? Attention.TONE_INTERVAL_ALERT : Attention.TONE_SUCCESS); }
    }
    function eclairer() { try { Attention.backlight(true); flash = 5; } catch (e) { flash = 0; } }

    // ---------- chaque seconde ----------
    function battre() {
        Coeur.lire();
        var t = Seance.maintenant();
        if (flash > 0) { flash--; if (flash == 0) { try { Attention.backlight(false); } catch (e) { } } }
        if (phase == P_ACCUEIL || phase == P_FIN) {
            // on regarde souvent au début, puis de moins en moins
            sync++;
            if (net.echec < 3 ? (sync < 180 && sync % 12 == 0) || sync % 60 == 0 : sync % 60 == 0) { net.lancer(); }
        } else if (phase == P_SORTIE) {
            if (Sortie.arret == 0) {
                Coeur.noter(Sortie.temps());
                if (Sortie.battre()) { vibrer(2); mot = "km " + Sortie.km + " : " + Sortie.allureTxt(Sortie.dernier); fin = t + 6; }
                if (Sortie.temps() % 180 == 179) { Sortie.garder(); Coeur.garder(); }
            }
            if (mot.length() > 0 && t >= fin) { mot = ""; }
        } else if (enSeance() && Seance.pause == 0) {
            Coeur.noter(Seance.temps());
            if (Seance.temps() % 120 == 119) { Coeur.garder(); }
            if (phase == P_ECHAUF || phase == P_PLACE || phase == P_CHRONO || phase == P_REPOS) {
                var r = fin - t;
                if (r <= 0) { finDuTemps(); }
                else if (r <= 3) { vibrer(1); }
            }
        }
        if (enSeance()) { direct.voir(); }
        WatchUi.requestUpdate();
    }
    function compter(s) { duree = s < 1 ? 1 : s; fin = Seance.maintenant() + duree; }
    function reste() { var r = fin - (Seance.pause > 0 ? Seance.pause : Seance.maintenant()); return r < 0 ? 0 : r; }
    function finDuTemps() {
        if (phase == P_PLACE) { vibrer(2); phase = P_CHRONO; fin = finC; duree = Seance.serie()[Z_VAL]; return; }
        if (phase == P_CHRONO) {
            if (!sonne) { sonne = true; vibrer(3); }
            // lancé par le téléphone : c'est lui qui valide ; sans nouvelles, la montre le fait
            if (suivi && direct.ph && Seance.maintenant() - fin < 4) { return; }
            serieFaite(); return;
        }
        vibrer(2); eclairer();
        aLaSerie();
    }

    // ---------- séance ----------
    function commencer() {
        if (Seance.X.size() == 0) { net.lancer(); return; }
        Seance.t0 = Seance.maintenant(); Seance.pause = 0; Seance.mal = 0; Seance.i = 0; Seance.j = 0; sortie = false;
        Coeur.zero();
        Fit.demarrer("Bogatyr", ActivityRecording.SPORT_TRAINING, ActivityRecording.SUB_SPORT_STRENGTH_TRAINING);
        vibrer(1);
        if (Seance.echauf > 0) { phase = P_ECHAUF; compter(Seance.echauf * 60); } else { aLaSerie(); }
        Seance.garder(phase);
        direct.debut(0, false);
    }
    function reprendreSeance() {
        if (!Seance.reprendre()) { return; }
        Coeur.zero(); Coeur.reprendre();
        var ph = Storage.getValue("live")["ph"];
        Fit.demarrer("Bogatyr", ActivityRecording.SPORT_TRAINING, ActivityRecording.SUB_SPORT_STRENGTH_TRAINING);
        Fit.pause();
        sortie = false;
        phase = ph == P_EFFORT || Seance.faites() == Seance.total() ? P_EFFORT : P_SERIE;
        if (phase == P_SERIE) { champ = 0; if (Seance.serie()[Z_FAIT]) { placer(); } }
        direct.debut(Seance.curseur, true);
    }
    // va à la première série libre après la dernière faite
    function placer() {
        var s = Seance.suivante(Seance.i, Seance.j);
        if (s == null) { terminer(); return false; }
        Seance.i = s[0]; Seance.j = s[1];
        return true;
    }
    function aLaSerie() { question = false; mot = ""; champ = 0; phase = P_SERIE; }
    function start() {
        if (Seance.pause > 0) { pauser(); return; }
        var z = Seance.serie();
        if (z[Z_TEMPS]) {
            if (Seance.place > 0) { phase = P_PLACE; compter(Seance.place); finC = fin + z[Z_VAL]; suivi = false; sonne = false; } else { partirChrono(); }
            Seance.sale = true;
            vibrer(1);
        } else { vibrer(1); serieFaite(); }
    }
    function partirChrono() { phase = P_CHRONO; compter(Seance.serie()[Z_VAL]); finC = fin; suivi = false; sonne = false; Seance.sale = true; }
    // chrono lancé (série, fin de la mise en place, fin) ou arrêté sur le téléphone
    function chronoTelephone(f, ecart) {
        if (phase < P_ECHAUF || phase > P_REPOS || Seance.pause > 0) { return; }
        if (f.size() < 4) { if (f[0].equals("-") && (phase == P_PLACE || phase == P_CHRONO)) { aLaSerie(); vibrer(1); } return; }
        var i = Seance.ent(f[0]), j = Seance.ent(f[1]), p = Seance.ent(f[2]) - ecart, e = Seance.ent(f[3]) - ecart, t = Seance.maintenant();
        if (e <= t || i >= Seance.X.size() || j >= Seance.X[i][X_SETS].size()) { return; }
        var z = Seance.X[i][X_SETS][j];
        if (z[Z_FAIT] || !z[Z_TEMPS]) { return; }
        Seance.i = i; Seance.j = j;
        if (phase != P_PLACE && phase != P_CHRONO) { aLaSerie(); vibrer(1); }
        finC = e; suivi = true; sonne = false;
        if (p > t) { phase = P_PLACE; fin = p; duree = p - t; } else { phase = P_CHRONO; fin = e; duree = z[Z_VAL] < e - t ? e - t : z[Z_VAL]; }
    }
    function serieFaite() {
        var i = Seance.i, j = Seance.j;
        Seance.valider();
        derniere = [i, j];
        question = Seance.demander(i, j);
        mot = "";
        var r = Seance.reposApres(i, j), avant = i;
        if (!placer()) { return; }
        if (r > 0) { phase = P_REPOS; compter(r); }
        else { aLaSerie(); if (Seance.i != avant) { mot = "Enchaîne !"; } }
        Seance.garder(phase); Coeur.garder();
    }
    // tenue arrêtée avant la fin : on garde le temps réellement tenu
    function arreterChrono() {
        var f = duree - reste();
        if (f < 3) { phase = P_SERIE; return; }
        Seance.serie()[Z_VAL] = f;
        vibrer(1); serieFaite();
    }
    function repondre(f) {
        var avant = Seance.X[derniere[0]][X_REPOS];
        mot = Seance.ressenti(derniere[0], derniere[1], f);
        question = false;
        // « à fond » : 30 s de repos en plus, tout de suite
        var plus = Seance.X[derniere[0]][X_REPOS] - avant;
        if (plus > 30) { plus = 30; }
        if (plus > 0) { fin += plus; duree += plus; }
        vibrer(1); Seance.garder(phase);
    }
    function corriger() {
        if (derniere == null) { return; }
        Seance.annuler(derniere[0], derniere[1]);
        derniere = null;
        aLaSerie(); Seance.garder(phase);
    }
    function repos(d) {
        fin += d; duree += d;
        if (duree < 1) { duree = 1; }
        if (fin <= Seance.maintenant()) { aLaSerie(); }
    }
    function pauser() {
        if (Seance.pause > 0) {
            var d = Seance.maintenant() - Seance.pause;
            Seance.t0 += d; fin += d; finC += d;
            decaler(d);
            Seance.pause = 0; Fit.reprise();
        } else { Seance.pause = Seance.maintenant(); Fit.pause(); }
        Seance.garder(phase);
    }
    function decaler(d) {
        for (var k = 0; k < Seance.X.size(); k++) { var s = Seance.X[k][X_SETS]; for (var n = 0; n < s.size(); n++) { if (s[n][Z_FAIT]) { s[n][Z_QUAND] += d; } } }
    }
    function allerA(k) {
        Seance.X[k][X_LAISSE] = false;
        var n = Seance.premiere(k);
        if (n < 0) { return; }
        Seance.i = k; Seance.j = n;
        aLaSerie(); Seance.garder(phase);
    }
    // « Terminer » touché sur le téléphone : la montre envoie son pouls et s'arrête
    function finTelephone() {
        if (phase == P_EFFORT) { enregistrer(); return; }
        if (Seance.pause > 0) { pauser(); }
        if (Seance.faites() == 0) { abandonner(); return; }
        sortie = false; effort = 0;
        Seance.pause = Seance.maintenant(); Fit.pause();
        enregistrer();
    }
    // une série validée, un exercice choisi ou un repos changé sur le téléphone
    function suivreTelephone(faite, c, r, ecart) {
        if (phase < P_ECHAUF || phase > P_REPOS) { return; }
        if (faite == null && c == null && r == null) { return; }
        var ici = !Seance.serie()[Z_FAIT], n = null;
        // une tenue chronométrée en cours sur la montre n'est pas interrompue par un simple déplacement
        if ((phase == P_PLACE || phase == P_CHRONO) && ici) { return; }
        if (c != null && c.size() == 2) { n = [Seance.ent(c[0]), Seance.ent(c[1])]; if (n[0] >= Seance.X.size() || !Seance.libre(n[0], n[1])) { n = null; } }
        if (n == null && !ici) { n = Seance.suivante(Seance.i, Seance.j); }
        if (n != null) { Seance.i = n[0]; Seance.j = n[1]; }
        if (Seance.faites() >= Seance.total()) { terminer(); return; }
        if (faite != null) { derniere = faite; question = Seance.X[faite[0]][X_SETS][faite[1]][Z_RESS].length() == 0 && Seance.demander(faite[0], faite[1]); mot = ""; }
        else if (question && derniere != null && Seance.X[derniere[0]][X_SETS][derniere[1]][Z_RESS].length() > 0) { question = false; }
        var f = r == null ? 0 : Seance.ent(r[0]) - ecart;
        if (f > Seance.maintenant() + 1 && derniere != null) { phase = P_REPOS; fin = f; duree = r.size() > 1 && Seance.ent(r[1]) > 0 ? Seance.ent(r[1]) : 1; if (duree < reste()) { duree = reste(); } }
        else if (r != null || faite != null || phase == P_ECHAUF || Seance.pause > 0) { aLaSerie(); }
        champ = 0;
        vibrer(1); Seance.garder(phase);
    }
    // retire les séries qui restent sur l'exercice et passe au suivant
    function passer() {
        for (var k = 0; k < Seance.X.size(); k++) {
            var c = (Seance.i + 1 + k) % Seance.X.size();
            if (c != Seance.i && Seance.premiere(c) >= 0) { allerA(c); return; }
        }
        terminer();
    }
    // l'exercice qui fait mal n'est plus proposé, sauf si on le choisit dans la liste
    function douleur() { Seance.mal = 1; Seance.X[Seance.i][X_LAISSE] = true; mot = ""; passer(); if (phase == P_SERIE) { mot = "Exercice laissé de côté"; } }
    function terminer() {
        if (Seance.pause > 0) { pauser(); }
        sortie = false; effort = 0;
        if (Seance.faites() == 0) { abandonner(); return; }
        Seance.pause = Seance.maintenant(); Fit.pause();
        phase = P_EFFORT; vibrer(3);
        Seance.garder(phase); Coeur.garder();
    }
    function abandonner() {
        direct.arreter();
        Fit.finir(false); Seance.oublier(); Storage.deleteValue("fc");
        phase = P_ACCUEIL; page = 0; sync = 0; chargerPlan();
    }

    // ---------- sortie GPS ----------
    function risque(k) { return Seance.cfg == null ? 0 : Seance.cfg["r" + k]; }
    function preparerSortie(k) {
        Sortie.type = k; Sortie.t0 = 0; ecran = 0; mot = ""; phase = P_SORTIE; sortie = true;
        Sortie.allumer(method(:surPosition));
    }
    function surPosition(info) { Sortie.position(info); }
    function partir() {
        Coeur.zero(); Sortie.zero(Sortie.type);
        var sp = [ActivityRecording.SPORT_RUNNING, ActivityRecording.SPORT_CYCLING, ActivityRecording.SPORT_WALKING];
        Fit.demarrer("Bogatyr", sp[Sortie.type], ActivityRecording.SUB_SPORT_GENERIC);
        vibrer(2); Sortie.garder();
    }
    function reprendreSortie() {
        if (!Sortie.reprendre()) { return; }
        Coeur.zero(); Coeur.reprendre();
        phase = P_SORTIE; sortie = true; ecran = 0;
        var sp = [ActivityRecording.SPORT_RUNNING, ActivityRecording.SPORT_CYCLING, ActivityRecording.SPORT_WALKING];
        Fit.demarrer("Bogatyr", sp[Sortie.type], ActivityRecording.SUB_SPORT_GENERIC);
        Fit.pause();
        Sortie.allumer(method(:surPosition));
    }
    function finirSortie() {
        Sortie.pauser(); effort = 0; phase = P_EFFORT; sortie = true;
        Sortie.eteindre(method(:surPosition));
        Sortie.garder(); Coeur.garder();
    }
    function jeterSortie() {
        Fit.finir(false); Sortie.eteindre(method(:surPosition)); Sortie.oublier(); Storage.deleteValue("fc");
        phase = P_ACCUEIL; sync = 0;
    }

    // ---------- enregistrement ----------
    function enregistrer() {
        direct.arreter();
        var id = Seance.maintenant().toString(), kcal = Fit.kcal(), cm = Coeur.bilan();
        if (sortie) {
            bilan = [Sortie.NOMS[Sortie.type], Sortie.kmTxt(Sortie.dist) + " km", Sortie.temps(), cm[0]];
            Lien.ajouter(id, Sortie.parts(id, effort, kcal, cm, 0));
            Sortie.oublier();
        } else {
            var v = Seance.volume();
            bilan = [Seance.nom, Seance.faites() + (Seance.faites() > 1 ? " séries" : " série") + (v > 0 ? ", " + v.toNumber() + " kg" : ""), Seance.temps(), cm[0]];
            Lien.ajouter(id, [Seance.resultat(id, effort, kcal, cm), "H|" + Coeur.texte()]);
            Storage.setValue("faite", Seance.cle);
            Seance.oublier();
        }
        Storage.deleteValue("fc");
        Fit.finir(true);
        phase = P_FIN; sync = 0; vibrer(1);
        net.lancer();
    }
    function accueil() { phase = P_ACCUEIL; page = 0; sync = 0; bilan = null; chargerPlan(); }
}
