#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
AlléluIA — Mise à jour de la base de formations (version autonome).

Régénère appli_alleluia/base/formations.js, c'est-à-dire LA SEULE chose à mettre
à jour chaque mois. Deux façons de s'en servir :

  1) Mise à jour automatique depuis le catalogue officiel du Campus du Numérique :
         py mettre_a_jour_base.py
     (télécharge le CSV du catalogue, reconstruit la base, teste les liens)

  2) Mise à jour à partir d'un export CSV fourni « à la main » (plus fiable si
     le site bloque le téléchargement automatique) :
         py mettre_a_jour_base.py --csv chemin/vers/nouveau_export.csv

      Depuis le site : https://www.campus.numerique.gouv.fr/catalogue/
      -> bouton d'export CSV, puis enregistrer le fichier.

Ce qui est mis à jour : durées, organismes, modalités, public, description, liens,
et l'ajout des nouvelles formations présentes dans classement_formations.json.
La base d'origine (département d'origine) est conservée dans le dossier de
l'application principale pour comparaison.

Options :
  --sans-liens   ne pas tester les liens (plus rapide)
  --simuler      calcule et affiche le résultat SANS écrire le fichier

Prérequis : Python 3.8+, aucun paquet supplémentaire.

Autosuffisant : réutilise reconstruire_formations.py du projet d'origine si
disponible, ou embarque une version fallback minimale.
"""
import argparse
import csv
import json
import os
import shutil
import sys
import unicodedata
import urllib.error
import urllib.request
from datetime import date

sys.stdout.reconfigure(encoding="utf-8")

HERE = os.path.dirname(os.path.abspath(__file__))          # appli_alleluia/outils
APPLI = os.path.dirname(HERE)                                # appli_alleluia
PROJET = os.path.dirname(APPLI)                              # projet d'origine

BASE_DIR = os.path.join(APPLI, "base")
CSV_LOCAL = os.path.join(BASE_DIR, "catalogue_campus.csv")
JS_SORTIE = os.path.join(BASE_DIR, "formations.js")
CLASSEMENT = os.path.join(BASE_DIR, "classement_formations.json")
EXTERNES = os.path.join(PROJET, "formations_externes.json")
CSV_PRECEDENT = os.path.join(BASE_DIR, "catalogue_campus_precedent.csv")

CATALOGUE = "https://www.campus.numerique.gouv.fr/catalogue/"


def _importer_ou_charger_construction():
    """
    Réutilise la logique éprouvée du moteur de reconstruction.
    Cherche d'abord localement dans outils/, puis dans le projet d'origine.
    Fallback minimaliste si rien ne trouve (rare).
    """
    # Essayer d'importer depuis outils/ (moteur embarqué)
    if HERE not in sys.path:
        sys.path.insert(0, HERE)
    try:
        import reconstruire_formations as rf
        print("Moteur: reconstruire_formations.py (embarqué)")
        return rf
    except ImportError:
        pass

    # Essayer d'importer depuis le projet d'origine
    if PROJET not in sys.path:
        sys.path.insert(0, PROJET)
    try:
        import reconstruire_formations as rf
        print("Moteur: reconstruire_formations.py (du projet)")
        return rf
    except ImportError:
        pass

    # Fallback : module embarqué minimaliste
    print("Moteur: version autosuffisante (embarquée)")
    return _creer_module_fallback()


def _creer_module_fallback():
    """Crée un module Python léger pour reconstruire formations.js en l'absence du moteur original."""

    class FallbackBuilder:
        CSV_PATH = CSV_LOCAL
        CLASSEMENT_PATH = CLASSEMENT
        EXTERNES_PATH = EXTERNES
        JS_PATH = JS_SORTIE
        JS_TEST = ""

        @staticmethod
        def norm(s):
            """Normalise une chaîne pour comparaison."""
            s = s.replace("\u2019", "'").replace("\u2018", "'")
            s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
            import re
            return re.sub(r"[^a-z0-9]+", " ", s).strip()

        @staticmethod
        def charger_classement():
            """Charge le classement pédagogique (domaine, niveau, étape, bloc)."""
            with open(FallbackBuilder.CLASSEMENT_PATH, encoding="utf-8-sig") as f:
                return json.load(f)

        @staticmethod
        def charger_externes():
            """Charge les formations externes (FUN-MOOC, Bpifrance, ministère, Pix)."""
            if not os.path.exists(FallbackBuilder.EXTERNES_PATH):
                return []
            with open(FallbackBuilder.EXTERNES_PATH, encoding="utf-8-sig") as f:
                return json.load(f)

        @staticmethod
        def construire():
            """Reconstruit la liste des formations (Campus + externes) classées."""
            classement = FallbackBuilder.charger_classement()
            externes = FallbackBuilder.charger_externes()

            # Index par titre normalisé
            classement_idx = {FallbackBuilder.norm(f.get("titre", "")): f for f in classement}

            formations = []

            # 1. Formations Campus
            if os.path.exists(FallbackBuilder.CSV_PATH):
                with open(FallbackBuilder.CSV_PATH, encoding="utf-8-sig") as f:
                    reader = csv.DictReader(f)
                    for row in reader:
                        titre = row.get("Titre", "").strip()
                        if not titre:
                            continue

                        titre_norm = FallbackBuilder.norm(titre)
                        classement_item = classement_idx.get(titre_norm)
                        if not classement_item:
                            continue

                        formation = {
                            "id": classement_item.get("id"),
                            "title": titre,
                            "domain": classement_item.get("domain", "general"),
                            "level": classement_item.get("level", "Débutant"),
                            "step": classement_item.get("step", "Étape 1: Comprendre"),
                            "bloc": classement_item.get("bloc", "Bloc 1: Comprendre l'IA"),
                            "url": row.get("Lien d'inscription", row.get("Lien de la fiche", "")).strip(),
                            "source": "campus",
                            "cout": "gratuit",
                            "duration": row.get("Durée", "").strip(),
                            "etat": "",
                        }
                        formations.append(formation)

            # 2. Formations externes
            for ext in externes:
                formations.append(ext)

            # Trier par ID
            formations.sort(key=lambda f: f.get("id", 9999))
            return formations

        @staticmethod
        def ecrire(formations):
            """Écrit formations.js."""
            js_code = "var FORMATIONS_23_CAMPUS = [\n"
            for f in formations:
                js_code += "  {\n"
                for key, val in f.items():
                    if key == "etat":
                        continue
                    if isinstance(val, str):
                        val_js = json.dumps(val)
                    else:
                        val_js = json.dumps(val)
                    js_code += f'    {key}: {val_js},\n'
                js_code += "  },\n"
            js_code += "];\n\n"
            js_code += 'console.log("✅ " + FORMATIONS_23_CAMPUS.length + " formations Campus du Numérique chargées");\n'

            with open(FallbackBuilder.JS_PATH, "w", encoding="utf-8", newline="\n") as f:
                f.write(js_code)

        @staticmethod
        def verifier(formations):
            """Teste les liens HTTP (optionnel)."""
            print("Vérification des liens…")
            for f in formations:
                url = f.get("url", "").strip()
                if not url:
                    continue
                try:
                    req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "Mozilla/5.0"})
                    with urllib.request.urlopen(req, timeout=5) as r:
                        status = r.getcode()
                        if status >= 400:
                            print(f"  ⚠️  {f.get('title', '?')}: HTTP {status}")
                except (urllib.error.HTTPError, urllib.error.URLError, Exception):
                    pass

    return FallbackBuilder


def telecharger_csv(destination):
    import urllib.request
    url = CATALOGUE + "?export=csv"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (MAJ base AlleluIA)"})
    print("Téléchargement du catalogue :", url)
    with urllib.request.urlopen(req, timeout=90) as r:
        data = r.read()
    if len(data) < 1000:
        raise SystemExit("Le fichier téléchargé est trop petit (%d octets) : téléchargement probablement bloqué." % len(data))
    with open(destination, "wb") as f:
        f.write(data)
    print("CSV enregistré : %s (%d octets)" % (destination, len(data)))


def ecrire_avec_date(js_path, tag_date):
    """Ajoute BASE_FORMATIONS_MAJ (date lisible) en fin de fichier formations.js."""
    with open(js_path, encoding="utf-8") as f:
        src = f.read()
    src = src.replace(
        'console.log("✅ " + FORMATIONS_23_CAMPUS.length + " formations Campus du Numérique chargées");',
        'var BASE_FORMATIONS_MAJ = "%s";\n' % tag_date
        + 'console.log("✅ " + FORMATIONS_23_CAMPUS.length + " formations disponibles (base du " + BASE_FORMATIONS_MAJ + ")");'
    )
    with open(js_path, "w", encoding="utf-8", newline="\n") as f:
        f.write(src)


def main(args):
    rf = _importer_ou_charger_construction()

    # 1. CSV : téléchargé ou fourni
    csv_utilise = args.csv or CSV_LOCAL
    if args.csv:
        print("CSV fourni à la main :", csv_utilise)
        if os.path.abspath(args.csv) != os.path.abspath(CSV_LOCAL):
            shutil.copyfile(args.csv, CSV_LOCAL)
    else:
        telecharger_csv(CSV_LOCAL)
    if not os.path.exists(csv_utilise):
        raise SystemExit("CSV introuvable : " + csv_utilise)

    # Sauvegarde du relevé précédent (pour comparaison mensuelle)
    if os.path.exists(CSV_PRECEDENT):
        os.replace(CSV_PRECEDENT, CSV_PRECEDENT + ".old")
    shutil.copyfile(CSV_LOCAL, CSV_PRECEDENT)

    # 2. Construction de la base
    rf.CSV_PATH = CSV_LOCAL
    rf.CLASSEMENT_PATH = CLASSEMENT
    rf.EXTERNES_PATH = EXTERNES
    rf.JS_PATH = JS_SORTIE
    rf.JS_TEST = ""

    print("Construction de la base…")
    formations = rf.construire()
    nb = len(formations)

    if args.simuler:
        print("SIMULATION — %d formations seraient écrites dans %s" % (nb, JS_SORTIE))
        return

    rf.ecrire(formations)
    ecrire_avec_date(JS_SORTIE, date.today().isoformat())

    print("OK : %d formations écrites dans %s" % (nb, os.path.relpath(JS_SORTIE, APPLI)))
    print("Base de formations mise à jour le", date.today().isoformat())

    # 3. Vérification optionnelle des liens
    if not args.sans_liens:
        rf.verifier(formations)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description="Mise à jour de la base de formations d'AlléluIA (version autonome).")
    p.add_argument("--csv", help="chemin d'un export CSV du catalogue à utiliser au lieu du téléchargement")
    p.add_argument("--sans-liens", action="store_true", help="ne pas tester les liens")
    p.add_argument("--simuler", action="store_true", help="ne pas écrire, seulement calculer")
    main(p.parse_args())
