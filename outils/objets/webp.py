# Objets en métal des cases (v36.0) : rendus par Blender (obj3.py, obj4.py = formes ; styles4.py = matière), recadrés au plus juste puis réduits.
# python3 outils/objets/webp.py <dossier des rendus métal> <dossier des rendus couleur (servent au cadrage)>
import os, sys
from PIL import Image
M, C = sys.argv[1:3]; out = os.path.join(os.path.dirname(__file__), '../../objets'); tot = 0
NOMS = 'kettle pousse maison roue ballon tapis pans cible crayon flamme disque pin rames audio galets calc camera barres trophee feuille bouclier batterie loupe metre coeur chrono pions sifflet bloc etoile barre balance'.split()
for n in NOMS:
    a = Image.open(f'{C}/{n}.png').convert('RGBA').split()[3].point(lambda v: 255 if v > 12 else 0).getbbox(); i = Image.open(f'{M}/{n}.png').convert('RGBA').crop(a)
    k = min(1, 400 / max(i.size)); i = i.resize((round(i.width * k), round(i.height * k)), Image.LANCZOS); f = f'{out}/{n}.webp'; i.save(f, quality=82, method=6, alpha_quality=88); tot += os.path.getsize(f)
print(len(NOMS), 'objets,', tot // 1024, 'Ko')
