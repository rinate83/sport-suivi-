// Liaison chiffrée avec Bogatyr. Le code affiché par la montre donne l'adresse de la boîte et les clés : le serveur ne voit que du texte illisible.
using Toybox.Lang;
using Toybox.System;
using Toybox.Communications;
using Toybox.Cryptography;
using Toybox.StringUtil;
using Toybox.WatchUi;
using Toybox.Application.Storage;

module Lien {
    const URL = "https://sport-suivi.bogatyr.workers.dev/api/montre/";
    const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const TOURS = 400;
    var code = null, id = null, kc = null, km = null;
    var net = null;

    function octets(s) { return StringUtil.convertEncodedString(s, { :fromRepresentation => StringUtil.REPRESENTATION_STRING_PLAIN_TEXT, :toRepresentation => StringUtil.REPRESENTATION_BYTE_ARRAY, :encoding => StringUtil.CHAR_ENCODING_UTF8 }); }
    function texte(b) { return StringUtil.convertEncodedString(b, { :fromRepresentation => StringUtil.REPRESENTATION_BYTE_ARRAY, :toRepresentation => StringUtil.REPRESENTATION_STRING_PLAIN_TEXT, :encoding => StringUtil.CHAR_ENCODING_UTF8 }); }
    function b64(b) { return StringUtil.convertEncodedString(b, { :fromRepresentation => StringUtil.REPRESENTATION_BYTE_ARRAY, :toRepresentation => StringUtil.REPRESENTATION_STRING_BASE64 }); }
    function unb64(s) { return StringUtil.convertEncodedString(s, { :fromRepresentation => StringUtil.REPRESENTATION_STRING_BASE64, :toRepresentation => StringUtil.REPRESENTATION_BYTE_ARRAY }); }
    function hex(b) { return StringUtil.convertEncodedString(b, { :fromRepresentation => StringUtil.REPRESENTATION_BYTE_ARRAY, :toRepresentation => StringUtil.REPRESENTATION_STRING_HEX }); }
    function sha(a, b) {
        var h = new Cryptography.Hash({ :algorithm => Cryptography.HASH_SHA256 });
        h.update(a);
        h.update(b);
        return h.digest();
    }
    function nouveauCode() {
        var r = Cryptography.randomBytes(12), c = "";
        for (var n = 0; n < 12; n++) { var p = r[n] & 31; c += ABC.substring(p, p + 1); }
        return c;
    }
    function deriver(c) {
        var cb = octets(c), h = sha(octets("bogatyr-montre"), cb);
        for (var n = 0; n < TOURS; n++) { h = sha(h, cb); }
        code = c;
        id = hex(sha(h, octets("id"))).toLower().substring(0, 32);
        kc = sha(h, octets("enc"));
        km = sha(h, octets("mac"));
    }
    function charger() {
        var o = Storage.getValue("lien");
        if (o == null) { nouveau(); return; }
        code = o[0]; id = o[1]; kc = unb64(o[2]); km = unb64(o[3]);
    }
    function nouveau() {
        deriver(nouveauCode());
        Storage.setValue("lien", [code, id, b64(kc), b64(km)]);
        Storage.deleteValue("lie");
        Storage.deleteValue("plan");
        Storage.deleteValue("v");
    }
    function lie() { return Storage.getValue("lie") == true; }

    function mac(b) {
        var h = new Cryptography.HashBasedMessageAuthenticationCode({ :algorithm => Cryptography.HASH_SHA256, :key => km });
        h.update(b);
        return h.digest();
    }
    // iv (16) + texte chiffré + signature (32)
    function fermer(txt) {
        var b = octets(txt), n = 16 - b.size() % 16;
        for (var k = 0; k < n; k++) { b.add(n); }
        var iv = Cryptography.randomBytes(16);
        var c = new Cryptography.Cipher({ :algorithm => Cryptography.CIPHER_AES256, :mode => Cryptography.MODE_CBC, :key => kc, :iv => iv });
        var r = []b;
        r.addAll(iv);
        r.addAll(c.encrypt(b));
        r.addAll(mac(r));
        return b64(r);
    }
    // null si le message est abîmé ou ne vient pas de ce Bogatyr
    function ouvrir(s) {
        var b = unb64(s), n = b.size();
        if (n < 64 || n % 16 != 0) { return null; }
        var corps = b.slice(0, n - 32), m = mac(corps), diff = 0;
        for (var k = 0; k < 32; k++) { diff = diff | (m[k] ^ b[n - 32 + k]); }
        if (diff != 0) { return null; }
        var c = new Cryptography.Cipher({ :algorithm => Cryptography.CIPHER_AES256, :mode => Cryptography.MODE_CBC, :key => kc, :iv => b.slice(0, 16) });
        var p = c.decrypt(b.slice(16, n - 32)), r = p[p.size() - 1];
        if (r < 1 || r > 16) { return null; }
        return texte(p.slice(0, p.size() - r));
    }

    // ---------- file d'envoi : gardée dans la montre jusqu'à la confirmation du serveur ----------
    function file() { var q = Storage.getValue("file"); return q == null ? [] : q; }
    function ajouter(cle, parts) {
        for (var n = 0; n < parts.size(); n++) { Storage.setValue("r" + cle + "_" + n, parts[n]); }
        var q = file();
        q.add([cle, parts.size(), 0]);
        Storage.setValue("file", q);
    }
    function avancer(cle, n) {
        var q = file();
        for (var k = 0; k < q.size(); k++) {
            if (q[k][0].equals(cle) && q[k][2] == n) {
                q[k][2] = n + 1;
                if (n + 1 >= q[k][1]) {
                    for (var m = 0; m < q[k][1]; m++) { Storage.deleteValue("r" + cle + "_" + m); }
                    q.remove(q[k]);
                }
                Storage.setValue("file", q);
                return;
            }
        }
    }
    function erreurTxt(c) {
        if (c == -104 || c == -2 || c == -1) { return "Téléphone absent"; }
        if (c == -300 || c == -3 || c == -1004 || c == 0) { return "Pas de réseau"; }
        if (c == 429 || c == 503) { return "Serveur occupé"; }
        return "Erreur " + c;
    }
}

// une seule demande à la fois
class Reseau {
    var occupe = false;
    var etat = "";
    var echec = 0;
    var recu = null;       // appelé quand une nouvelle séance arrive
    var _cle = null, _n = 0, _depuis = 0, _gen = 0, _retour = null;

    function initialize(cb) { recu = cb; }

    function demande(quoi, corps, cb) {
        occupe = true;
        _gen++;
        _depuis = Seance.maintenant();
        _retour = new Retour(cb, _gen);
        Communications.makeWebRequest(Lien.URL + Lien.id + "/" + quoi, corps, {
            :method => Communications.HTTP_REQUEST_METHOD_POST,
            :headers => { "Content-Type" => Communications.REQUEST_CONTENT_TYPE_JSON },
            :responseType => Communications.HTTP_RESPONSE_CONTENT_TYPE_JSON
        }, _retour.appel());
    }
    // le suivi en direct vient d'annuler toutes les demandes : celle-ci n'aura plus de réponse utile
    function couper() { _gen++; occupe = false; }
    function perime(g) { return g != _gen; }
    // envoie d'abord ce qui attend, puis demande s'il y a une nouvelle séance
    function lancer() {
        if (occupe && Seance.maintenant() - _depuis < 60) { return; }
        var q = Lien.file();
        if (q.size() > 0) {
            var a = q[0], t = Storage.getValue("r" + a[0] + "_" + a[2]);
            _cle = a[0]; _n = a[2];
            if (t == null) { Lien.avancer(_cle, _n); return; }
            etat = "Envoi...";
            demande("put", { "k" => _cle, "i" => _n, "n" => a[1], "d" => Lien.fermer(t) }, method(:surEnvoi));
            return;
        }
        var v = Storage.getValue("v");
        demande("get", { "v" => v == null ? "0" : v }, method(:surPlan));
    }
    function surEnvoi(c, data, g) {
        if (perime(g)) { return; }
        occupe = false;
        if (c == 200 && data instanceof Lang.Dictionary && data["ok"] == true) {
            echec = 0;
            Lien.avancer(_cle, _n);
            etat = Lien.file().size() > 0 ? "Envoi..." : "Séance envoyée";
            lancer();
        } else { echec++; etat = Lien.erreurTxt(c); }
        WatchUi.requestUpdate();
    }
    function surPlan(c, data, g) {
        if (perime(g)) { return; }
        occupe = false;
        if (c == 200 && data instanceof Lang.Dictionary && data["ok"] == true) {
            echec = 0;
            etat = "";
            var d = data["d"];
            if (d instanceof Lang.String) {
                var t = null;
                try { t = Lien.ouvrir(d); } catch (e) { t = null; }
                if (t == null) { etat = "Séance illisible"; }
                else {
                    Storage.setValue("plan", t);
                    Storage.setValue("v", data["v"]);
                    Storage.setValue("lie", true);
                    recu.invoke();
                }
            }
        } else if (c == 404) { echec = 0; etat = ""; }
        else { echec++; etat = Lien.erreurTxt(c); }
        WatchUi.requestUpdate();
    }
}
