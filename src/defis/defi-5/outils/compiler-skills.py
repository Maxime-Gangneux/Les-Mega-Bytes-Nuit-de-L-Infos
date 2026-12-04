#!/usr/bin/env python3
"""
Compile les skills GreenSkill en paquets installables (.skill = archive zip, format Claude).

  python3 src/defis/defi-5/outils/compiler-skills.py

Pour chaque dossier de .claude/skills/greenskill-* :
  1. vérifie le SKILL.md (en-tête YAML, nom en minuscules et tirets ≤ 64 caractères,
     description ≤ 1024 caractères, fichiers cités présents) ;
  2. lance l'autotest du scanner (rappel et faux positifs) ;
  3. écrit public/defi-5/<nom>.skill (dossier du skill à la racine de l'archive, dates fixées :
     deux compilations du même contenu donnent exactement le même fichier).

Bibliothèque standard uniquement, aucune dépendance. Code de sortie non nul en cas d'erreur.
"""
from __future__ import annotations

import re
import subprocess
import sys
import zipfile
from pathlib import Path

RACINE = Path(__file__).resolve().parents[4]
SKILLS = RACINE / ".claude" / "skills"
SORTIE = RACINE / "public" / "defi-5"
DATE_FIXE = (2026, 12, 4, 0, 0, 0)
IGNORES = {"__pycache__", ".DS_Store"}


def lire_entete(skill_md: Path) -> dict[str, str]:
    texte = skill_md.read_text(encoding="utf-8")
    m = re.match(r"---\n(.*?)\n---\n", texte, re.S)
    if not m:
        raise ValueError("en-tête YAML (--- … ---) absent")
    entete: dict[str, str] = {}
    for ligne in m.group(1).splitlines():
        if ":" in ligne:
            cle, valeur = ligne.split(":", 1)
            entete[cle.strip()] = valeur.strip()
    return entete


def verifier(dossier: Path) -> list[str]:
    erreurs: list[str] = []
    skill_md = dossier / "SKILL.md"
    if not skill_md.is_file():
        return ["SKILL.md manquant"]
    try:
        entete = lire_entete(skill_md)
    except ValueError as e:
        return [str(e)]
    nom = entete.get("name", "")
    description = entete.get("description", "")
    if nom != dossier.name:
        erreurs.append(f"name « {nom} » différent du dossier « {dossier.name} »")
    if not re.fullmatch(r"[a-z0-9-]{1,64}", nom):
        erreurs.append("name : minuscules, chiffres et tirets, 64 caractères au plus")
    if not description or len(description) > 1024:
        erreurs.append(f"description : 1 à 1024 caractères (ici {len(description)})")
    # Fichiers cités dans le SKILL.md (`scripts/x.py`, `references/y.md`) : ils doivent exister.
    corps = skill_md.read_text(encoding="utf-8")
    for cite in sorted(set(re.findall(r"`((?:scripts|references)/[\w./-]+\.\w+)`", corps))):
        if not (dossier / cite).is_file():
            erreurs.append(f"fichier cité introuvable : {cite}")
    return erreurs


def autotest(dossier: Path) -> str | None:
    script = dossier / "scripts" / "autotest.py"
    if not script.is_file():
        return None
    r = subprocess.run([sys.executable, "-I", str(script)], capture_output=True, text=True, cwd=dossier)
    if r.returncode != 0:
        raise RuntimeError(f"autotest en échec :\n{r.stdout}{r.stderr}")
    return r.stdout.strip().splitlines()[-1] if r.stdout.strip() else "ok"


def compiler(dossier: Path) -> Path:
    SORTIE.mkdir(parents=True, exist_ok=True)
    cible = SORTIE / f"{dossier.name}.skill"
    fichiers = sorted(
        f for f in dossier.rglob("*") if f.is_file() and not (IGNORES & set(f.relative_to(dossier).parts))
    )
    with zipfile.ZipFile(cible, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in fichiers:
            info = zipfile.ZipInfo(f"{dossier.name}/{f.relative_to(dossier).as_posix()}", DATE_FIXE)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, f.read_bytes())
    return cible


def main() -> int:
    dossiers = sorted(d for d in SKILLS.glob("greenskill-*") if d.is_dir())
    if not dossiers:
        print(f"Aucun skill greenskill-* dans {SKILLS}", file=sys.stderr)
        return 1
    echec = False
    for d in dossiers:
        erreurs = verifier(d)
        if erreurs:
            echec = True
            print(f"✗ {d.name}")
            for e in erreurs:
                print(f"    {e}")
            continue
        try:
            resultat = autotest(d)
        except RuntimeError as e:
            echec = True
            print(f"✗ {d.name} : {e}")
            continue
        cible = compiler(d)
        taille = cible.stat().st_size / 1024
        extra = f" · autotest : {resultat}" if resultat else ""
        print(f"✓ {d.name} → {cible.relative_to(RACINE)} ({taille:.1f} Ko){extra}")
    return 1 if echec else 0


if __name__ == "__main__":
    sys.exit(main())
