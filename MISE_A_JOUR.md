# AlléluIA — version autonome (dossier `appli_alleluia`)

Application **sans serveur** : un fichier HTML que l'on ouvre par double-clic dans un
navigateur. Tout le diagnostic et les recommandations se calculent dans votre poste ;
rien n'est envoyé.

---

## 🚀 Démarrer

Double-cliquez sur **`Lancer_AlleluIA.bat`** (ou ouvrez directement `index.html`).

L'application propose 4 onglets :
- **Agent** : évaluez votre niveau sur 5 axes et cochez vos cas d'usage → parcours personnalisé.
- **Encadrant** : décrivez un irritant observé → formations qui y répondent.
- **Mes Formations** : vos recommandations, classées en 3 niveaux (Initiation / Intermédiaire / Expert).
- **Recherche Formations** : parcourez les 166 formations (filtres domaine, niveau, source, coût).

---

## 🗂️ Organisation des fichiers

```
appli_alleluia/
├── index.html              ← l'application (à ouvrir)
├── app.js                  ← logique de l'interface
├── recommandations.js      ← moteur de recommandation
├── style.css / app.css     ← mise en forme
├── Lancer_AlleluIA.bat     ← raccourci d'ouverture
├── MISE_A_JOUR.md          ← CE FICHIER
├── base/                   ← LE SEUL DOSSIER À METTRE À JOUR
│   ├── formations.js       ← la base de 166 formations (générée)
│   ├── classement_formations.json  ← choix éditorial (Domaine/Niveau/Étape)
│   ├── catalogue_campus.csv        ← dernier export CSV du Campus
│   └── catalogue_campus_precedent.csv ← export du mois précédent
└── outils/
    ├── mettre_a_jour_base.py       ← script de mise à jour
    └── Mettre_a_jour_la_base.bat   ← raccourci Windows
```

> ⚠️ **Ne modifiez pas `base/formations.js` à la main** : il est régénéré automatiquement.
> Pour la démarche mensuelle, voir la section suivante.

---

## 🔄 Mise à jour mensuelle de la base (recommandée : 1 fois/mois)

### Méthode la plus simple (Windows)

1. Double-cliquez sur **`outils\Mettre_a_jour_la_base.bat`**.
2. Le script télécharge le catalogue du Campus du Numérique, reconstruit la base et teste les liens.
3. C'est terminé : rouvrez `index.html` → le bandeau affiche la nouvelle date.

### Méthode manuelle (si le téléchargement automatique est bloqué)

1. Ouvrez <https://www.campus.numerique.gouv.fr/catalogue/> dans votre navigateur.
2. Exportez le catalogue au format **CSV**.
3. Lancez un terminal Windows dans le dossier `outils` et tapez :
   ```powershell
   python mettre_a_jour_base.py --csv "C:\chemin\vers\export.csv"
   ```

### Options utiles

| Commande | Effet |
|----------|-------|
| `python mettre_a_jour_base.py` | télécharge + reconstruit + teste les liens |
| `python mettre_a_jour_base.py --csv FICHIER` | utilise un CSV fourni à la main |
| `python mettre_a_jour_base.py --sans-liens` | plus rapide : ne teste pas les liens |
| `python mettre_a_jour_base.py --simuler` | affiche le résultat sans rien modifier |

Prérequis : **Python 3.8+** (aucun paquet supplémentaire). Le script réutilise la logique
éprouvée du projet d'origine (`reconstruire_formations.py`), qu'il faut laisser à côté
du dossier `appli_alleluia` (c'est le cas dans l'arborescence actuelle).

---

## ➕ Ajouter une formation absente du catalogue

Le catalogue ne fournit ni le domaine, ni le niveau, ni l'étape. Ces choix sont dans
`base/classement_formations.json`. Pour faire entrer une nouvelle formation :

1. Ouvrez `base/classement_formations.json`.
2. Ajoutez une entrée :
   ```json
   { "id": 999, "titre": "Titre exact figurant dans le CSV",
     "domain": "general", "level": "Débutant", "step": "Étape 1: Comprendre",
     "bloc": "Bloc 1: Comprendre l'IA" }
   ```
3. Relancez la mise à jour (méthode 1 ou manuelle).

Domaines disponibles : `general`, `sig`, `data`, `code`, `redaction`, `cadre`, `outils`,
`animation`, `securite`, `responsable`, `conception`, `projet`, `strategie`, `veille`,
`cartographie`.

---

## 💻 Créer un exécutable autonome (optionnel)

Si vous voulez distribuer **un seul fichier `.exe` sans Python ni navigateur configuré**,
deux possibilités :

**A. Raccourci / .bat** (plus simple, déjà fourni)
- `Lancer_AlleluIA.bat` ouvre l'application dans le navigateur par défaut.
- Suffit pour une diffusion interne.

**B. Vrai exécutable** (pour un poste sans navigateur partagé / en démonstration autonome)
- Installez Python puis `pip install pywebview`.
- Créez `outils/launcher.py` qui ouvre `index.html` dans une fenêtre native, puis :
  ```powershell
  pyinstaller --onefile --windowed --add-data "..\base;base" --add-data "..\*.html;." --add-data "..\*.js;." --add-data "..\*.css;." launcher.py
  ```
- Le `.exe` produit s'ouvre en double-clic, sans dépendance.
- La mise à jour mensuelle reste identique : remplacez `base/formations.js` par le fichier régénéré.

> Pour la plupart des usages, la **version HTML + .bat** suffit : plus légère, plus simple
> à mettre à jour (un seul fichier `base/formations.js` à remplacer).

---

## ❓ Dépannage

| Problème | Solution |
|----------|----------|
| Les formations ne s'affichent pas | vérifier que `base/formations.js` existe et ouvrir la console (F12) |
| Bandeau « base du … » absent | relancer la mise à jour (elle ajoute le marqueur de date) |
| Le `.bat` affiche une erreur Python | vérifier `python --version` ; réinstaller Python en cochant « Add to PATH » |
| Téléchargement bloqué par le proxy | utiliser `--csv` avec un export manuel |
| Liens en échec | normal : certains sites bloquent les robots ; tester à la main |

---

**Version autonome — issue du projet `dnum-diagnostic-ia` (v2.3).**
Base du 2026-10-26 · 166 formations.
