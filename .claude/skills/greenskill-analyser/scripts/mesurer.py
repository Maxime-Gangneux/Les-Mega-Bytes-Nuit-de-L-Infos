#!/usr/bin/env python3
"""
mesurer — mesure avant/après de la consommation d'une commande (GreenSkill).

Mesure, sur N exécutions (après des exécutions de chauffe) :
  - temps réel (médiane), temps CPU utilisateur + système, mémoire max (RSS) ;
  - énergie CPU réelle via Intel/AMD RAPL (/sys/class/powercap) si lisible,
    sinon ESTIMATION = temps CPU × puissance par cœur (hypothèse --watts-coeur).

Usage :
  python3 mesurer.py --avant "python3 lent.py" --apres "python3 rapide.py" [-n 10] [--chauffe 2]
  python3 mesurer.py --cmd "dotnet run -c Release" -n 5 --json resultat.json

RAPL : si l'énergie n'est pas lisible, l'administrateur peut autoriser la lecture :
  sudo chmod a+r /sys/class/powercap/intel-rapl:*/energy_uj
Pour C# / Java préférez aussi BenchmarkDotNet / JMH (voir references/mesure.md).
Python 3.8+, bibliothèque standard uniquement, Linux/macOS (RAPL : Linux).
"""
from __future__ import annotations

import argparse
import glob
import json
import os
import statistics
import subprocess
import sys
import time

RAPL = "/sys/class/powercap"


def domaines_rapl():
    """Domaines « package » RAPL lisibles (un par socket)."""
    res = []
    for d in sorted(glob.glob(f"{RAPL}/intel-rapl:[0-9]")) + sorted(glob.glob(f"{RAPL}/amd-rapl:[0-9]")):
        try:
            with open(f"{d}/energy_uj") as f:
                int(f.read())
            with open(f"{d}/max_energy_range_uj") as f:
                maxi = int(f.read())
            res.append((d, maxi))
        except (OSError, ValueError):
            continue
    return res


def lire_energie(domaines):
    vals = []
    for d, _ in domaines:
        with open(f"{d}/energy_uj") as f:
            vals.append(int(f.read()))
    return vals


def executer(cmd: str, domaines):
    """Exécute la commande et renvoie les ressources consommées par CE processus (os.wait4)."""
    e0 = lire_energie(domaines) if domaines else None
    t0 = time.perf_counter()
    proc = subprocess.Popen(cmd, shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    _, statut, ru = os.wait4(proc.pid, 0)
    t1 = time.perf_counter()
    e1 = lire_energie(domaines) if domaines else None
    erreurs = proc.stderr.read().decode(errors="replace")
    proc.stderr.close()
    code = os.waitstatus_to_exitcode(statut) if hasattr(os, "waitstatus_to_exitcode") else statut >> 8
    if code != 0:
        sys.exit(f"La commande a échoué ({code}) : {cmd}\n{erreurs[-2000:]}")
    joules = None
    if domaines:
        joules = 0.0
        for (d, maxi), a, b in zip(domaines, e0, e1):
            delta = b - a if b >= a else b + maxi - a  # dépassement du compteur
            joules += delta / 1e6
    rss = ru.ru_maxrss * (1 if sys.platform == "darwin" else 1024)  # octets
    return {
        "reel_s": t1 - t0,
        "cpu_s": ru.ru_utime + ru.ru_stime,
        "rss_max_o": rss,
        "joules_rapl": joules,
    }


def mesurer(cmd: str, n: int, chauffe: int, watts_coeur: float):
    domaines = domaines_rapl()
    for _ in range(chauffe):
        executer(cmd, domaines)
    runs = [executer(cmd, domaines) for _ in range(n)]
    med = lambda k: statistics.median(r[k] for r in runs)
    res = {
        "commande": cmd,
        "executions": n,
        "reel_s_mediane": med("reel_s"),
        "reel_s_ecart_type": statistics.pstdev(r["reel_s"] for r in runs),
        "cpu_s_mediane": med("cpu_s"),
        "rss_max_mo": max(r["rss_max_o"] for r in runs) / 1e6,
        "source_energie": "RAPL (mesure, package CPU entier)" if domaines else f"estimation ({watts_coeur} W × temps CPU)",
    }
    if domaines:
        res["joules_mediane"] = med("joules_rapl")
    else:
        res["joules_mediane"] = res["cpu_s_mediane"] * watts_coeur
    res["wh_par_execution"] = res["joules_mediane"] / 3600
    return res


def ligne(nom, r):
    return (f"| {nom} | {r['reel_s_mediane'] * 1000:.1f} ms (±{r['reel_s_ecart_type'] * 1000:.1f}) | "
            f"{r['cpu_s_mediane'] * 1000:.1f} ms | {r['rss_max_mo']:.1f} Mo | {r['joules_mediane']:.3f} J |")


def gain(a, b, k):
    return 100 * (1 - b[k] / a[k]) if a[k] else 0.0


def main():
    p = argparse.ArgumentParser(description="Mesure avant/après (temps, CPU, mémoire, énergie).")
    p.add_argument("--cmd", help="commande unique à mesurer")
    p.add_argument("--avant", help="commande de la version d'origine")
    p.add_argument("--apres", help="commande de la version optimisée")
    p.add_argument("-n", type=int, default=10, help="nombre d'exécutions mesurées (défaut 10)")
    p.add_argument("--chauffe", type=int, default=2, help="exécutions de chauffe non comptées")
    p.add_argument("--watts-coeur", type=float, default=10.0,
                   help="hypothèse de puissance d'un cœur actif si RAPL indisponible (défaut 10 W)")
    p.add_argument("--json", help="écrire le résultat dans ce fichier JSON")
    a = p.parse_args()
    if not a.cmd and not (a.avant and a.apres):
        p.error("donner --cmd, ou --avant et --apres")

    resultats = {}
    entete = "| Version | Temps réel | CPU | Mémoire max | Énergie |\n|---|---|---|---|---|"
    if a.cmd:
        r = mesurer(a.cmd, a.n, a.chauffe, a.watts_coeur)
        resultats["mesure"] = r
        print(entete)
        print(ligne("mesure", r))
    else:
        av = mesurer(a.avant, a.n, a.chauffe, a.watts_coeur)
        ap = mesurer(a.apres, a.n, a.chauffe, a.watts_coeur)
        g = {k: gain(av, ap, k) for k in ("reel_s_mediane", "cpu_s_mediane", "rss_max_mo", "joules_mediane")}
        resultats = {"avant": av, "apres": ap, "gain_pourcent": g,
                     "joules_economises_par_execution": av["joules_mediane"] - ap["joules_mediane"]}
        print(entete)
        print(ligne("avant", av))
        print(ligne("après", ap))
        print(f"| **gain** | **{g['reel_s_mediane']:.1f} %** | **{g['cpu_s_mediane']:.1f} %** | "
              f"**{g['rss_max_mo']:.1f} %** | **{g['joules_mediane']:.1f} %** |")
        print(f"\nÉnergie économisée : {resultats['joules_economises_par_execution']:.3f} J par exécution "
              f"({av['source_energie']}).")
        print("→ à reporter dans bilan.py --gain-joules pour comparer au coût en tokens.")
    if a.json:
        with open(a.json, "w", encoding="utf-8") as f:
            json.dump(resultats, f, ensure_ascii=False, indent=2)


if __name__ == "__main__":
    main()
