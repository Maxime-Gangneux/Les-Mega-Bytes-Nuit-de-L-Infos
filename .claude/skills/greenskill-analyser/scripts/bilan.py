#!/usr/bin/env python3
"""
bilan — coût en tokens de l'analyse IA vs gain de consommation du code (GreenSkill).

Répond à la question du défi : « l'optimisation a-t-elle coûté plus (en IA)
qu'elle ne fait gagner (à l'exécution) ? » et calcule le seuil de rentabilité.

Usage :
  python3 bilan.py --tokens-entree 180000 --tokens-sortie 12000 \
                   --gain-joules 0.85 --executions-jour 20000 [--cache-lu 150000]
  python3 bilan.py ... --json bilan.json

Toutes les conversions tokens → énergie sont des HYPOTHÈSES paramétrables
(aucun fournisseur ne publie de chiffre par token pour ses modèles) : le script
donne une fourchette basse / centrale / haute, à citer comme telle.
"""
from __future__ import annotations

import argparse
import json

# Hypothèses par défaut (Wh pour 1000 tokens) — fourchettes volontairement larges.
# Ordres de grandeur issus d'estimations publiques (ex. Epoch AI 2025 : ~0,3 Wh pour une
# requête type d'un grand modèle, ~500 tokens de sortie) ; à remplacer par vos sources.
HYP = {
    "sortie": (0.2, 0.6, 2.0),     # Wh / 1k tokens générés
    "entree": (0.01, 0.03, 0.1),   # Wh / 1k tokens lus (non cachés)
    "cache": (0.001, 0.003, 0.01), # Wh / 1k tokens lus depuis le cache de prompt
}
INTENSITE = {"france": 52, "ue": 250, "monde": 475}  # gCO2e / kWh (ordres de grandeur, ACV)


def main():
    p = argparse.ArgumentParser(description="Bilan coût IA (tokens) vs gain énergétique du code.")
    p.add_argument("--tokens-entree", type=float, required=True, help="tokens d'entrée non cachés (cf. /cost, ccusage)")
    p.add_argument("--tokens-sortie", type=float, required=True, help="tokens générés")
    p.add_argument("--cache-lu", type=float, default=0, help="tokens lus depuis le cache de prompt")
    p.add_argument("--gain-joules", type=float, required=True, help="énergie économisée par exécution (mesurer.py)")
    p.add_argument("--executions-jour", type=float, required=True, help="nombre d'exécutions du code par jour")
    p.add_argument("--prix-entree", type=float, default=3.0, help="$ / million de tokens d'entrée (défaut 3)")
    p.add_argument("--prix-sortie", type=float, default=15.0, help="$ / million de tokens de sortie (défaut 15)")
    p.add_argument("--prix-cache", type=float, default=0.3, help="$ / million de tokens lus en cache (défaut 0,3)")
    p.add_argument("--mix", choices=list(INTENSITE), default="france", help="intensité carbone de l'électricité")
    p.add_argument("--json", help="écrire le résultat dans ce fichier")
    a = p.parse_args()

    cout_wh = []
    for k in range(3):
        cout_wh.append(a.tokens_sortie / 1000 * HYP["sortie"][k]
                       + a.tokens_entree / 1000 * HYP["entree"][k]
                       + a.cache_lu / 1000 * HYP["cache"][k])
    gain_wh_jour = a.gain_joules * a.executions_jour / 3600
    dollars = (a.tokens_entree * a.prix_entree + a.tokens_sortie * a.prix_sortie + a.cache_lu * a.prix_cache) / 1e6
    g = INTENSITE[a.mix]

    res = {
        "tokens": {"entree": a.tokens_entree, "sortie": a.tokens_sortie, "cache": a.cache_lu},
        "cout_ia_dollars": round(dollars, 4),
        "cout_ia_wh": {"bas": cout_wh[0], "central": cout_wh[1], "haut": cout_wh[2]},
        "gain_wh_par_jour": gain_wh_jour,
        "gain_wh_par_an": gain_wh_jour * 365,
        "seuil_rentabilite_jours": {n: (c / gain_wh_jour if gain_wh_jour > 0 else None)
                                    for n, c in zip(("bas", "central", "haut"), cout_wh)},
        "seuil_rentabilite_executions": {n: (c * 3600 / a.gain_joules if a.gain_joules > 0 else None)
                                         for n, c in zip(("bas", "central", "haut"), cout_wh)},
        "co2_g": {"cout_ia_central": cout_wh[1] / 1000 * g, "gain_par_an": gain_wh_jour * 365 / 1000 * g},
        "hypotheses": {"wh_par_1k_tokens": HYP, "gco2e_par_kwh": g, "mix": a.mix},
    }

    def j(x):
        if x is None:
            return "jamais (gain nul)"
        if x < 1:
            return f"{x * 24:.1f} h"
        return f"{x:.1f} j"

    s = res["seuil_rentabilite_jours"]
    e = res["seuil_rentabilite_executions"]
    print("## Bilan coût IA vs gain\n")
    print("| | Valeur |\n|---|---|")
    print(f"| Tokens (entrée / sortie / cache) | {a.tokens_entree:,.0f} / {a.tokens_sortie:,.0f} / {a.cache_lu:,.0f} |".replace(",", " "))
    print(f"| Coût financier de l'analyse | {dollars:.2f} $ |")
    print(f"| Coût énergétique de l'analyse (bas / central / haut) | {cout_wh[0]:.1f} / {cout_wh[1]:.1f} / {cout_wh[2]:.1f} Wh |")
    print(f"| Gain du code | {a.gain_joules:.3f} J × {a.executions_jour:,.0f} exéc./j = {gain_wh_jour:.2f} Wh/j ({gain_wh_jour * 365 / 1000:.2f} kWh/an) |".replace(",", " "))
    print(f"| **Rentabilisé après** (bas / central / haut) | **{j(s['bas'])} / {j(s['central'])} / {j(s['haut'])}** |")
    print(f"| … soit en nombre d'exécutions | {e['bas']:,.0f} / {e['central']:,.0f} / {e['haut']:,.0f} |".replace(",", " ") if a.gain_joules > 0 else "")
    print(f"| CO₂e ({a.mix}, {g} g/kWh) : coût IA central / gain annuel | {res['co2_g']['cout_ia_central']:.1f} g / {res['co2_g']['gain_par_an']:.0f} g |")
    print("\nHypothèses tokens → énergie (Wh / 1k tokens) : "
          + ", ".join(f"{k} {v[0]}–{v[2]} (central {v[1]})" for k, v in HYP.items())
          + ". Ce sont des ordres de grandeur à sourcer ; le résultat est donné en fourchette.")
    if a.json:
        with open(a.json, "w", encoding="utf-8") as f:
            json.dump(res, f, ensure_ascii=False, indent=2)


if __name__ == "__main__":
    main()
