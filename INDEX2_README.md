# 📄 index2.html — AlléluIA avec BDD Ascent Formation

**Fichier :** `appli_alleluia/index2.html`

Cette version intègre les formations de la BDD créée dans le dossier `bdd/` au lieu d'utiliser la base Campus du Numérique.

---

## 🚀 Utilisation

### Double-clic sur l'app

**Option 1 (version Campus - originale) :**
```
Double-clic → appli_alleluia/Lancer_AlleluIA.bat
→ Ouvre index.html (166 formations Campus)
```

**Option 2 (version BDD Ascent - nouvelle) :**
```
Ouvrir appli_alleluia/index2.html dans le navigateur
→ Charge formations_by_category.json (BDD locale)
```

---

## 📊 Différences

| Aspect | index.html | index2.html |
|--------|-----------|-----------|
| **Formations** | 166 (Campus DNUM) | 14 (BDD Ascent) |
| **Source** | `base/formations.js` | `../bdd/formations_by_category.json` |
| **Catégories** | 13 domaines DNUM | 7 catégories Ascent |
| **Mise à jour** | Script Python mensuel | Importer CSV |

---

## 🔄 Fonctionnement

### Chargement des données

`index2.html` exécute ce code au démarrage :

```javascript
fetch("../bdd/formations_by_category.json")
  .then(response => response.json())
  .then(data => {
    // Convertir JSON → FORMATIONS_23_CAMPUS
    // Créer les formations
    window.FORMATIONS_23_CAMPUS = formations;
  })
  .catch(error => {
    // Fallback vers base/formations.js si erreur
  });
```

### Fallback automatique

Si `formations_by_category.json` est introuvable → charge automatiquement `base/formations.js`

---

## ✨ Les 14 formations actuelles

**Catégories :**
- Programmation (Python, JavaScript)
- DevOps (Docker, Kubernetes)
- Cloud (AWS)
- Frontend (React)
- Sécurité (Cybersécurité)
- Bases de Données (PostgreSQL)
- Autres (Navigation du site)

**Pour ajouter plus :**
1. Créer un CSV avec les nouvelles formations
2. Importer via `python importer_csv.py mon_fichier.csv`
3. Exporter en JSON via `python exporter_json.py`
4. Relancer l'app

---

## 🔧 Personnalisation

### Changer le chemin des formations

Éditer `index2.html`, ligne ~220 :

```javascript
fetch("../bdd/formations_by_category.json")  // ← Adapter ce chemin
```

### Utiliser une autre source JSON

```javascript
fetch("https://example.com/formations.json")  // ← Utiliser une API distante
```

---

## 🎯 Cas d'usage

| Situation | Utiliser |
|-----------|---------|
| Tester avec formations Campus | index.html |
| Tester avec BDD Ascent locale | index2.html |
| Production (Campus DNUM) | index.html |
| Intégration personnalisée | index2.html (adapter source) |

---

## 📝 Notes techniques

- Format JSON : `{ "categorie": [ { formations } ] }`
- Compatibilité : Tous navigateurs modernes (Chrome, Firefox, Edge, Safari)
- Performance : Chargement asynchrone (100ms max)
- Fallback : Automatique si BDD introuvable
- Offline : Oui (JSON local)

---

**index2.html** | v1.0 | Prêt à l'emploi avec BDD Ascent
