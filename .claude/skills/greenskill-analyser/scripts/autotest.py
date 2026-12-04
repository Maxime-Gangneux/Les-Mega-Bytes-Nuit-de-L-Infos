#!/usr/bin/env python3
"""Autotest du scanner : chaque ligne des exemples marquée « ATTENDU <REGLE> » doit être détectée,
et aucune autre ligne ne doit l'être. Usage : python3 autotest.py"""
import glob, json, os, re, subprocess, sys
ici = os.path.dirname(os.path.abspath(__file__))
ex = os.path.join(ici, "..", "exemples")
sortie = subprocess.run([sys.executable, os.path.join(ici, "greenscan.py"), ex, "--format", "json"],
                        capture_output=True, text=True, check=True).stdout
d = json.loads(sortie)
trouve = {(c["fichier"], c["ligne"], c["regle"]) for c in d["constats"]}
attendus, lignes_attendues = [], set()
for f in sorted(glob.glob(os.path.join(ex, "*"))):
    nom = os.path.basename(f)
    for n, l in enumerate(open(f, encoding="utf-8"), 1):
        m = re.search(r"ATTENDU (.*)", l)
        if m:
            lignes_attendues.add((nom, n))
            attendus += [(nom, n, r) for r in re.findall(r"[A-Z]+-[A-Z0-9-]+", m.group(1))]
manques = [a for a in attendus if a not in trouve]
en_trop = [c for c in d["constats"] if (c["fichier"], c["ligne"]) not in lignes_attendues]
for a in manques:
    print("MANQUÉ  ", *a)
for c in en_trop:
    print("EN TROP ", c["fichier"], c["ligne"], c["regle"])
print(f"Rappel : {len(attendus) - len(manques)}/{len(attendus)} · faux positifs : {len(en_trop)}")
sys.exit(1 if manques or en_trop else 0)
