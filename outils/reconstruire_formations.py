#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Reconstruit static/formations_23_campus.js a partir de l'export CSV du catalogue du Campus
du numerique public (catalogue_campus.csv).

  - Du catalogue : titre, organisme, duree, modalite, public cible, descriptif, lien d'inscription
                   et lien de la fiche Campus.
  - De classement_formations.json : etape, bloc, domaine, niveau. Le catalogue ne les fournit pas.

Usage :
    py reconstruire_formations.py               reconstruit le fichier JS
    py reconstruire_formations.py --verifier    reconstruit puis teste chaque lien (HTTP)
    py reconstruire_formations.py --telecharger telecharge d'abord un export CSV a jour
"""
import csv
import html
import json
import os
import re
import shutil
import sys
import unicodedata
import urllib.error
import urllib.request
from datetime import date

sys.stdout.reconfigure(encoding="utf-8")

BASE = os.path.dirname(os.path.abspath(__file__))
CSV_PATH = os.path.join(BASE, "catalogue_campus.csv")
JS_PATH = os.path.join(BASE, "static", "formations_23_campus.js")
JS_TEST = os.path.join(BASE, "version_test_cadres", "formations_23_campus.js")
RACINE = "https://www.campus.numerique.gouv.fr"
CATALOGUE = RACINE + "/catalogue/"

# Classement pedagogique (domaine, niveau, etape, bloc) : choix editorial, source unique =
# classement_formations.json. Une formation n'entre dans la base que si elle y figure.
CLASSEMENT_PATH = os.path.join(BASE, "classement_formations.json")


def charger_classement():
    with open(CLASSEMENT_PATH, encoding="utf-8-sig") as f:
        return json.load(f)


# Formations hors Campus (FUN-MOOC, Bpifrance Universite, ministere, Pix) : produites par
# collecter_externes.py, qui verifie chaque lien. Fichier absent = base Campus seule.
EXTERNES_PATH = os.path.join(BASE, "formations_externes.json")

# Le catalogue du Campus n'indique ni gratuit ni payant ; la gratuite pour les agents a ete
# confirmee par la DNUM le 13/10/2026 (information donnee par le demandeur, non lue sur le site).
COUT_CAMPUS = {"cout": "gratuit", "cout_detail": "Gratuit (information confirmée par la DNUM)"}


def charger_externes():
    if not os.path.exists(EXTERNES_PATH):
        return []
    with open(EXTERNES_PATH, encoding="utf-8-sig") as f:
        return json.load(f)

# Liens d'inscription du catalogue reconnus comme erronés (constaté le 12/10/2026) : adresse corrigée.
LIENS_CORRIGES = {
    # Le catalogue pointe vers .../reutiliser-des-donnees/... (404) ; la page existe sous /guides/.
    "Guide 6 : Utilisation de l'API Adresse de l'IGN":
        "https://guides.data.gouv.fr/guides/reutiliser-des-donnees/prendre-en-main-lapi-adresse-portee-par-lign",
}

# Le site cible est injoignable : on privilégie la fiche du Campus comme lien principal.
FICHE_COMME_LIEN_PRINCIPAL = {
    "Kit Datacculturation",  # lab-archipel.fr ne répond pas (constaté le 12/10/2026)
    # Le lien du catalogue contient un identifiant de session (jsessionid) qui expire.
    "IA, Justice, et Etat de droit",
}


def norm(s):
    s = s.replace("\u2019", "'").replace("\u2018", "'")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


BLOC_PAR_DOMAINE = {
    "general": "Bloc 3: Découvrir l'IA générative",
    "sig": "Bloc 7: Applications géographiques",
    "data": "Bloc 6: Traitement et analyse de données",
    "code": "Bloc 5: Automatiser et coder",
    "redaction": "Bloc 4: Rédiger et s'exercer au prompting",
    "cadre": "Bloc 9: Cadre, droit et éthique",
    "outils": "Bloc 10: Outils, logiciels libres et accessibilité",
    "animation": "Bloc 8: Applications métier spécialisées",
    "securite": "Bloc 11: Sécurité et infrastructures",
    "responsable": "Bloc 12: Numérique responsable",
    "conception": "Bloc 13: Concevoir des services numériques",
    "projet": "Bloc 14: Projets et méthodes agiles",
    "strategie": "Bloc 15: Stratégie et transformation numérique",
}

DOMAINE_PAR_THEMATIQUE = {
    "Numérique responsable": "responsable",
    "Infrastructures et Sécurité": "securite",
    "Méthodes agiles": "projet",
    "Stratégie numérique et innovation": "strategie",
    "Environnement numérique de travail": "outils",
    "Données et IA": "general",
    "Logiciels libres et Communs": "outils",
}

# Etapes : 1 = Comprendre, 2 = Manipuler, 3 = Appliquer
ETAPES = {1: "Étape 1: Comprendre", 2: "Étape 2: Manipuler", 3: "Étape 3: Appliquer"}


def proposer_classement(row):
    """Proposition de classement (domaine, niveau, etape, bloc) a partir des champs du catalogue.

    Le catalogue ne fournit pas ces informations : c'est une proposition par regles, a relire.
    """
    titre = row.get("Intitulé") or ""
    sous = row.get("Sous-thématiques") or ""
    thema = (row.get("Thématiques") or "").split(",")[0].strip()
    public = row.get("Public cible") or ""
    type_ = row.get("Type") or ""
    ctx = titre + " " + sous
    generaliste = "tout agent public" in public.lower()

    # --- domaine (l'ordre compte : le premier qui correspond l'emporte) ---
    if re.search(r"normatif|parlementair|l[ée]gifrance|droit\b|juridi|justice", ctx, re.I):
        domaine = "cadre"
    elif re.search(r"\bIA\b|\bIAg\b|intelligence artificielle", ctx):
        domaine = "animation" if re.search(r"formateur|ressources humaines|\bRH\b|animer|accompagn", ctx, re.I) else "general"
    elif "Data" in sous or re.search(r"donn[ée]es|open data|indicateur|statisti", titre, re.I):
        domaine = "data"
    elif re.search(r"python|\bcode\b|script|no.?code", ctx, re.I):
        domaine = "code"
    elif re.search(r"r[ée]daction|r[ée]diger|charte graphique|simplifier l.information", titre, re.I):
        domaine = "redaction"
    elif re.search(r"s[ée]curit|cyber|cloud|identit[ée] num|vie priv[ée]e|infrastructure", ctx, re.I):
        domaine = "securite"
    elif "Numérique responsable" in sous or re.search(r"[ée]coconception|[ée]co-responsable|green it|environnement", titre, re.I):
        domaine = "responsable"
    elif re.search(r"design|recherche utilisateur|ergonomie|usager|centr[ée]e? utilisateur", ctx, re.I):
        domaine = "conception"
    elif re.search(r"accessibilit|libres?\b|suite num[ée]rique|visioconf|collaboratif|d[ée]marches|outils num[ée]riques|opquast|\bpdf\b", ctx, re.I):
        domaine = "outils"
    elif re.search(r"intelligence collective|co-d[ée]veloppement|formateur|ressources humaines|animer|accompagn", ctx, re.I):
        domaine = "animation"
    elif re.search(r"agilit|approche produit|start-up|produit|agile|achats|fournisseurs|alpha|beta\.gouv", ctx, re.I):
        domaine = "projet"
    elif re.search(r"strat[ée]gie|conseil|transformation|souverainet|cycle|rencontres", ctx, re.I):
        domaine = "strategie"
    else:
        domaine = DOMAINE_PAR_THEMATIQUE.get(thema, "general")

    # --- niveau et etape ---
    avance = (type_ in ("Cycle", "Séminaire", "Université d'été", "Programme")
              or bool(re.search(r"\bcycle\b|majeure|approfondi", titre, re.I))
              or (not generaliste and bool(re.search(r"cadres sup[ée]rieurs|d[ée]cideurs", public, re.I))))
    pratique = bool(re.search(r"pratique|atelier|\bjeu\b|module|mettre en place|cadrer|construire|appliqu|bien mener|"
                              r"tests usagers|v[ée]rifier|cr[ée]er un|alpha|co-d[ée]veloppement|selon votre m[ée]tier", titre, re.I))
    if avance:
        niveau, etape = "Avancé", 3
    elif pratique:
        niveau, etape = "Intermédiaire", 2
    elif generaliste:
        niveau, etape = "Débutant", 1
    else:
        niveau, etape = "Intermédiaire", 3

    return {"domain": domaine, "level": niveau, "step": ETAPES[etape], "bloc": BLOC_PAR_DOMAINE[domaine]}


def telecharger(url, timeout=30):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (verification catalogue AlleluIA)"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.status, r.geturl(), r.read()


def duree_lisible(d):
    d = d.strip()
    m = re.fullmatch(r"(\d+):(\d{2}):(\d{2})", d)
    if m:
        h, mi = int(m.group(1)), int(m.group(2))
        if h and mi:
            return "%dh%02d" % (h, mi)
        return "%dh" % h if h else "%d min" % mi
    m = re.fullmatch(r"(\d{1,2})[h:](\d{2})", d)
    if m:
        h, mi = int(m.group(1)), int(m.group(2))
        if not h:
            return "%d min" % mi
        return "%dh%02d" % (h, mi) if mi else "%dh" % h
    return re.sub(r"\b0?(\d+)h00\b", r"\1h", d)


def court(texte, n):
    t = re.sub(r"\s+", " ", texte or "").strip()
    if len(t) <= n:
        return t
    cut = t[:n]
    p = max(cut.rfind(". "), cut.rfind("! "), cut.rfind("? "))
    if p > n // 2:
        return cut[: p + 1]
    return cut.rsplit(" ", 1)[0] + "…"


def charger_base(complet=False):
    src = open(JS_PATH, encoding="utf-8").read()
    items = []
    cles = ["title", "domain", "level", "step", "bloc", "source"]
    if complet:
        cles += ["objectif", "provider", "duration", "url", "fiche", "public", "modalite", "description"]
    for b in re.findall(r"\{\s*\n\s*id:\s*\d+,.*?\n  \}", src, re.S):
        d = {"id": int(re.search(r"id:\s*(\d+)", b).group(1))}
        for cle in cles:
            m = re.search(cle + r':\s*("(?:[^"\\]|\\.)*")', b)
            d[cle] = json.loads(m.group(1)) if m else ""
        items.append(d)
    return items


def fiches():
    _, _, b = telecharger(CATALOGUE)
    h = b.decode("utf-8", "replace")
    out = {}
    for href, txt in re.findall(r'<a[^>]*href="(/catalogue/[^"/][^"]*/)"[^>]*>\s*([^<]+?)\s*</a>', h):
        out.setdefault(norm(html.unescape(txt)), RACINE + href)
    return out


def num(s, defaut=99):
    m = re.search(r"(\d+)", s or "")
    return int(m.group(1)) if m else defaut


def construire(csv_path=None):
    rows = list(csv.DictReader(open(csv_path or CSV_PATH, encoding="utf-8")))
    idx = {norm(r["Intitulé"]): r for r in rows}
    fiche_par_titre = fiches()
    entrees = charger_classement()

    manques = []
    resultat = []
    for e in entrees:
        r = idx.get(norm(e["titre"]))
        if not r:
            manques.append(e["titre"])
            continue
        titre = r["Intitulé"].strip()
        lien = LIENS_CORRIGES.get(titre) or (r.get("Lien d'inscription") or "").strip()
        fiche = fiche_par_titre.get(norm(r["Intitulé"]), "")
        if (titre in FICHE_COMME_LIEN_PRINCIPAL or lien.lower().startswith("mailto:")) and fiche:
            lien = fiche  # inscription par courriel : la fiche Campus explique la démarche
        resultat.append({
            "id": e["id"],
            "title": r["Intitulé"].strip(),
            "objectif": court(r.get("Objectifs"), 300),
            "provider": r.get("Organisateurs", "").strip(),
            "duration": duree_lisible(r.get("Durée", "")),
            "level": e["level"],
            "domain": e["domain"],
            "url": lien or fiche,
            "fiche": fiche,
            "step": e["step"],
            "bloc": e["bloc"],
            "public": r.get("Public cible", "").strip(),
            "modalite": r.get("Modalité", "").strip(),
            "description": court(r.get("Descriptif court"), 260),
            "source": "campus",
            "officielle": True,
            "etat": "",
            **COUT_CAMPUS,
        })
    if manques:
        raise SystemExit("ERREUR : absents du CSV : " + ", ".join(manques))

    # Formations hors Campus : ecartees si deja presentes au Campus (meme titre ou meme lien)
    def lien_norm(u):
        return re.sub(r"^https?://(www\.)?", "", (u or "").strip().lower()).rstrip("/")
    titres_campus = {norm(f["title"]) for f in resultat}
    liens_campus = {lien_norm(f["url"]) for f in resultat} | {lien_norm(f["fiche"]) for f in resultat if f["fiche"]}
    for x in charger_externes():
        if norm(x["title"]) in titres_campus or lien_norm(x["url"]) in liens_campus:
            print("  (doublon du Campus, ignoré : %s)" % x["title"][:60])
            continue
        x.setdefault("objectif", "")
        x.setdefault("fiche", "")
        x.setdefault("etat", "")
        resultat.append(x)

    resultat.sort(key=lambda f: (num(f["step"]), num(f["bloc"]), f["id"]))
    for i, f in enumerate(resultat, 1):
        f["ordre"] = i
    return resultat


def ecrire(formations):
    cles = ["id", "ordre", "title", "objectif", "provider", "duration", "level", "domain", "url", "fiche",
            "step", "bloc", "public", "modalite", "description", "source", "cout", "cout_detail", "officielle", "etat"]
    nb = len(formations)
    lignes = [
        "// Base de données - formations du Campus du numérique public et d'autres sources publiques.",
        "// Campus : export CSV du catalogue " + CATALOGUE + " (généré le %s)." % date.today().isoformat(),
        "// Autres sources (FUN-MOOC, Bpifrance Université, ministère, Pix) : collecter_externes.py.",
        "// Les durées, organismes, publics et liens viennent des sources ; l'étape, le bloc, le domaine",
        "// et le niveau sont un classement pédagogique propre à l'application.",
        "// Ne pas modifier à la main : relancer reconstruire_formations.py.",
        "",
        "var FORMATIONS_23_CAMPUS = [",
    ]
    etape_prec = bloc_prec = None
    for k, f in enumerate(formations):
        if f["step"] != etape_prec:
            lignes.append("  // ===== " + f["step"].upper() + " =====")
            etape_prec, bloc_prec = f["step"], None
        if f["bloc"] != bloc_prec:
            lignes.append("  // --- " + f["bloc"] + " ---")
            bloc_prec = f["bloc"]
        lignes.append("  {")
        corps = []
        for c in cles:
            v = f[c]
            corps.append("    %s: %s" % (c, v if isinstance(v, int) and not isinstance(v, bool) else json.dumps(v, ensure_ascii=False)))
        lignes.append(",\n".join(corps))
        lignes.append("  }" + ("," if k < nb - 1 else ""))
    lignes.append("];")
    lignes.append("")
    lignes.append('console.log("✅ " + FORMATIONS_23_CAMPUS.length + " formations Campus du Numérique chargées");')
    contenu = "\n".join(lignes) + "\n"
    with open(JS_PATH, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(contenu)
    if os.path.isdir(os.path.dirname(JS_TEST)):
        shutil.copyfile(JS_PATH, JS_TEST)


def verifier(formations):
    print("\nVérification des liens (%d formations) :" % len(formations))
    problemes = 0
    for f in formations:
        for nom in ("url", "fiche"):
            u = f.get(nom)
            if not u and nom == "fiche" and f.get("source", "campus") != "campus":
                continue
            if not u:
                print("  [ABSENT ] %-5s %s" % (nom, f["title"][:60]))
                problemes += 1
                continue
            try:
                st, final, _ = telecharger(u, 25)
                etat = "OK" if st == 200 else "HTTP %d" % st
            except urllib.error.HTTPError as e:
                etat = "HTTP %d" % e.code
                if e.code in (401, 403, 429):
                    etat += " (accès refusé aux robots, à tester à la main)"
                problemes += 1
            except Exception as e:  # noqa: BLE001
                etat = "ECHEC " + type(e).__name__
                problemes += 1
            print("  [%-7s] %-5s %-52s %s" % ("OK" if etat == "OK" else "A VOIR", nom, f["title"][:52], u[:70] if etat == "OK" else u + "  -> " + etat))
    print("Liens à examiner : %d" % problemes)


if __name__ == "__main__":
    if "--telecharger" in sys.argv:
        _, _, b = telecharger(CATALOGUE + "?export=csv", 60)
        open(CSV_PATH, "wb").write(b)
        print("CSV téléchargé : %d octets" % len(b))
    formations = construire()
    ecrire(formations)
    par_etape = {}
    for f in formations:
        k = f["step"].split(":")[0]
        par_etape[k] = par_etape.get(k, 0) + 1
    print("OK : %d formations écrites dans %s" % (len(formations), os.path.relpath(JS_PATH, BASE)))
    print("Par étape :", par_etape)
    if "--verifier" in sys.argv:
        verifier(formations)
