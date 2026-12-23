#!/usr/bin/env python3
# Fabrique les packs de voix enregistrée (voix/*.bin) : python3 outils/voix/generer.py clips.json modele.onnx
# Voix : « siwis » (Piper, fr_FR, qualité moyenne), données SIWIS (CC-BY 4.0) -> créditée dans mentions-legales.html
# Format d'un pack : 4 octets (longueur de l'index, petit-boutiste) + index JSON [[texte, longueur en octets], ...] + les MP3 bout à bout
import sys, json, struct, subprocess, hashlib, os, re, wave
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from piper_tts import PiperVoice, SynthesisConfig
ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.join(ICI, '..', '..'); SR = 22050
clips = json.load(open(sys.argv[1])); V = PiperVoice.load(sys.argv[2]); wavs = sys.argv[3] if len(sys.argv) > 3 else None
# mots anglais écrits « à la française » pour que la voix les prononce comme en salle
ANG = [('hip thrusts?', 'hip sreust'), ('face pull', 'féïsse poule'), ('leg curl', 'lègue keurl'), ('leg extension', 'lègue extension'), ('curls?', 'keurl'), ('rowings?', 'ro-ouing'), ('burpees?', 'beurpi'), ('jumping jacks?', 'djeumping djak'),
 ('mountain climbers?', 'maountine klaïmeur'), ('thrusters?', 'sreusteur'), ('box jumps?', 'box djeump'), ('jumps?', 'djeump'), ('wall ball', 'wol bol'), ('muscle-up', 'meusseul eup'), ('pull-over', 'poule oveur'), ('pull-buoy', 'poule boye'), ('push-press', 'pouche presse'), ('push press', 'pouche presse'),
 ('shrugs?', 'chreug'), ('t-bar', 'ti bar'), ('step-ups?', 'stèpe eupe'), ('crunch(es)?', 'kreunch'), ('kettlebells?', 'kéteulbel'), ('swings?', 'souing'), ('good mornings?', 'goud morning'), ('deadlifts?', 'dèdlift'), ('hack squat', 'ak squat'), ('dead bug', 'dèd beug'), ('bird dog', 'beurd dog'), ('clean', 'kline'), ('snatch', 'snatch'), ('skierg', 'ski erg'), ('goblet', 'gobelète'), ('front squat', 'fronte squat')]
def dire(s):
    for a, b in ANG: s = re.sub(r'(?i)\b' + a + r'\b', b, s)
    return s
def synth(txt, v, ns=.5, nw=.6):
    a = np.concatenate([c.audio_float_array for c in V.synthesize(txt, SynthesisConfig(length_scale=float(v), noise_scale=ns, noise_w_scale=nw))]).astype(np.float32)
    n = int(SR * .01); e = np.array([np.sqrt(np.mean(a[i:i + n] ** 2)) for i in range(0, len(a) - n, n)]) if len(a) > n * 3 else np.ones(1)
    k = np.where(e > max(.006, e.max() * .03))[0]; a = a[max(0, k[0] * n - int(SR * .015)):min(len(a), (k[-1] + 1) * n + int(SR * .05))]
    r = np.sqrt(np.mean(a[np.abs(a) > .02] ** 2)) if (np.abs(a) > .02).any() else .1
    a = np.tanh(a * (.2 / r))                       # niveau égal partout et voix qui ressort sur la musique
    f = int(SR * .008); a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f); return a
def mp3(a):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '32k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], input=(np.clip(a, -1, 1) * 32000).astype('<i2').tobytes(), capture_output=True)
    if p.returncode: sys.exit(p.stderr.decode())
    return p.stdout
# contrôle automatique (facultatif) : un outil de reconnaissance écoute chaque clip ; s'il comprend mal, on essaie d'autres prises et on garde la meilleure
REC = None
if os.environ.get('ASR'):
    import sherpa_onnx, difflib, unicodedata; from num2words import num2words
    d = os.environ['ASR']; REC = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d + '/base-encoder.int8.onnx', decoder=d + '/base-decoder.int8.onnx', tokens=d + '/base-tokens.txt', language='fr', task='transcribe', num_threads=2)
def cle(s): return re.sub(r'[^a-z0-9]+', '', ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if not unicodedata.combining(c)))
def note(a, *t):
    t = [x for y in t for x in (y, re.sub(r'\d+', lambda m: num2words(int(m.group()), lang='fr'), y))]
    st = REC.create_stream(); st.accept_waveform(SR, np.concatenate([np.zeros(SR // 3, np.float32), a.astype(np.float32), np.zeros(SR // 2, np.float32)])); REC.decode_stream(st); h = cle(st.result.text)
    return max(difflib.SequenceMatcher(None, h, cle(x)).ratio() for x in t), st.result.text
def prise(k, s, v):
    a = synth(dire(s), v)
    if not REC: return a
    n, h = note(a, k, s); best = (n, a, h)
    if n < .85:
        for sp, ns, nw in ((1.12, .35, .4), (1.2, .2, .2), (1.08, .667, .8), (1.3, .3, .5), (1.0, .1, .1)):
            b = synth(dire(s), v * sp, ns, nw); m, h = note(b, k, s)
            if m > best[0]: best = (m, b, h)
            if m >= .9: break
    if best[0] < .6: print('douteux', round(best[0], 2), k, '|', best[2], flush=True)
    return best[1]
os.makedirs(os.path.join(RACINE, 'voix'), exist_ok=True); noms = {}
for pack, L in clips.items():
    A = [prise(k, s, v) for k, s, v in L]
    if wavs:
        for i, a in enumerate(A):
            w = wave.open(f'{wavs}/{pack}-{i}.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(a, -1, 1) * 32000).astype('<i2').tobytes()); w.close()
    with ThreadPoolExecutor(4) as ex: M = list(ex.map(mp3, A))
    idx = json.dumps([[k[0], len(m)] for k, m in zip(L, M)], ensure_ascii=False, separators=(',', ':')).encode()
    b = struct.pack('<I', len(idx)) + idx + b''.join(M); n = f'{pack}-{hashlib.sha1(b).hexdigest()[:8]}.bin'; noms[pack] = n
    open(os.path.join(RACINE, 'voix', n), 'wb').write(b); print(pack, len(L), 'clips', round(sum(len(a) for a in A) / SR), 's', len(b) // 1024, 'Ko', n)
for f in os.listdir(os.path.join(RACINE, 'voix')):
    if f not in noms.values(): os.remove(os.path.join(RACINE, 'voix', f))
js = os.path.join(RACINE, 'src/fonctions/voix.js')
if os.path.exists(js):
    s = open(js).read(); s = re.sub(r'const VX_FILES = \{[^}]*\};', 'const VX_FILES = ' + json.dumps(noms).replace('"', "'") + ';', s); open(js, 'w').write(s)
print(json.dumps(noms))
