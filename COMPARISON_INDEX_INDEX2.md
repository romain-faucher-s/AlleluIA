🎓 **GUIDE RAPIDE — Choisir entre index.html et index2.html**

---

## 🏁 DÉMARRAGE RAPIDE

### Version Campus (originale - recommandée pour production)
```
Double-clic → Lancer_AlleluIA.bat
→ Ouvre index.html
→ 166 formations du Campus DNUM
```

### Version BDD Ascent (nouvelle - pour tests/intégration)
```
Double-clic → Lancer_AlleluIA_BDD.bat
→ Ouvre index2.html
→ 14 formations du dossier ../bdd/
```

---

## 📊 COMPARAISON

```
┌─────────────────────────────────────────────────────────────┐
│                   index.html vs index2.html                 │
├───────────────────┬──────────────┬────────────────────────┤
│ Aspect            │ index.html   │ index2.html            │
├───────────────────┼──────────────┼────────────────────────┤
│ Formations        │ 166          │ 14                     │
│ Source            │ Campus DNUM  │ BDD Ascent Formation   │
│ Fichier           │ base/forms.js│ ../bdd/forms_by_cat.js │
│ Catégories        │ 13 (DNUM)    │ 7 (Ascent)             │
│ Mise à jour       │ Python/bat   │ CSV → import           │
│ Domaines          │ IA générale  │ IT/Programmation       │
│ État              │ ✅ Production │ 🧪 Bêta/Test          │
└───────────────────┴──────────────┴────────────────────────┘
```

---

## 💡 QUAND UTILISER QUOI ?

**Utiliser index.html si :**
- ✅ Tu veux l'app complète officielle (166 formations)
- ✅ Tu déploies en production
- ✅ Tu veux le moteur DNUM éprouvé
- ✅ Tu mets à jour mensuellement (script Python)

**Utiliser index2.html si :**
- 🧪 Tu testes une intégration personnalisée
- 🔧 Tu veux ajouter ta propre BDD
- 📚 Tu expérimentes avec les formations Ascent
- 🎯 Tu développes une variante

---

## 🔄 FONCTIONNEMENT TECHNIQUE

### index.html
```
Lancer_AlleluIA.bat
  ↓
index.html
  ↓
<script src="base/formations.js">
  ↓
FORMATIONS_23_CAMPUS = [...]  (166 formations)
```

### index2.html
```
Lancer_AlleluIA_BDD.bat
  ↓
index2.html
  ↓
fetch("../bdd/formations_by_category.json")
  ↓
FORMATIONS_23_CAMPUS = []  (14 formations converties)
```

---

## 📁 STRUCTURE DES DOSSIERS

```
dnum-diagnostic-ia/
├── appli_alleluia/
│   ├── Lancer_AlleluIA.bat         ← Lance index.html
│   ├── Lancer_AlleluIA_BDD.bat     ← Lance index2.html ★
│   ├── index.html                  (166 formations Campus)
│   ├── index2.html                 ★ (14 formations BDD)
│   ├── base/
│   │   └── formations.js           (source Campus)
│   └── ...
│
└── bdd/
    └── formations_by_category.json ← Source pour index2.html
```

---

## 🚀 PROCHAINES ÉTAPES

### Pour tester index2.html
1. Double-clic `Lancer_AlleluIA_BDD.bat`
2. Compléter le diagnostic
3. Voir les 14 formations Ascent

### Pour ajouter plus de formations
1. Créer CSV : `titre,categorie,description,lien,prix,duree`
2. Importer : `python bdd/importer_csv.py mon_fichier.csv`
3. Exporter : `python bdd/exporter_json.py`
4. Relancer index2.html

### Pour utiliser en production
- Garder index.html (166 formations Campus)
- Garder Lancer_AlleluIA.bat
- Mettre à jour chaque mois via `Mettre_a_jour_la_base.bat`

---

**Les 2 versions cohabitent** — tu peux utiliser l'une ou l'autre selon tes besoins ! 🎯
