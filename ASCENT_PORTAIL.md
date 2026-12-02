# 📌 index2.html — Ascent Formation ajouté aux portails

## ✨ Modification effectuée

**Ascent Formation** a été ajouté à la rubrique **"🌐 Accès rapide aux sites officiels"** dans `index2.html`.

---

## 📊 Avant vs Après

### Avant
Portails disponibles :
- Campus du Numérique
- DINUM - YouTube
- Mentor (DINUM)
- FUN-MOOC
- OpenClassrooms
- data.gouv.fr
- API.gouv.fr
- Etalab
- Modernisation
- INSEE
- Contournement (No-Code)
- Réseau Canopé

### Après
**+ Ascent Formation** (🚀 IT/Tech)
- URL: https://ascent-formation.fr/it/formations
- Catégorie: IT/Tech
- Icône: 🚀

---

## 🔧 Comment ça fonctionne

### Étape 1 : Charger les formations BDD
```javascript
fetch("../bdd/formations_by_category.json")
  .then(data => {
    // Convertir en FORMATIONS_23_CAMPUS
    window.FORMATIONS_23_CAMPUS = formations;
  })
```

### Étape 2 : Ajouter Ascent aux portails
```javascript
setTimeout(function() {
  if (!window.PORTAILS.find(p => p.nom === "Ascent Formation")) {
    window.PORTAILS.push({
      nom: "Ascent Formation",
      url: "https://ascent-formation.fr/it/formations",
      categorie: "IT/Tech",
      icon: "🚀"
    });
    renderPortails();  // Rafraîchir l'affichage
  }
}, 50);
```

### Étape 3 : Afficher les portails
Les portails sont affichés dans l'onglet **"Recherche Formations"** → section **"🌐 Accès rapide"**

---

## 🎯 Où voir le changement

1. **Lancer index2.html**
   ```bash
   Double-clic → Lancer_AlleluIA_BDD.bat
   ```

2. **Aller dans l'onglet "Recherche Formations"**

3. **Voir la rubrique "🌐 Accès rapide aux sites officiels"**
   - Ascent Formation apparaît en dernier (🚀)

4. **Cliquer dessus pour accéder directement au site**

---

## 💡 Avantages

✅ **Intégration seamless** — Ascent Formation fait partie de l'écosystème AlléluIA  
✅ **Accès facile** — Lien direct depuis l'app  
✅ **Pas de doublons** — Contrôle d'unicité automatique  
✅ **Fallback** — Fonctionne même si la BDD est introuvable  

---

## 📝 Détails techniques

### Fichiers modifiés
- `index2.html` — Ajout du script pour inclure Ascent Formation

### Fichiers inchangés
- `app.js` — Pas de modification
- `base/formations.js` — Pas de modification
- `index.html` — Pas de modification

### Compatibilité
✅ Tous navigateurs modernes (Chrome, Firefox, Edge, Safari)  
✅ Fonctionne offline (Ascent Formation est ajouté au JS)  
✅ Fallback automatique si la BDD est manquante  

---

## 🔄 Mettre à jour Ascent Formation

Pour changer l'URL ou les paramètres d'Ascent Formation, éditer `index2.html` ligne ~240 :

```javascript
window.PORTAILS.push({
  nom: "Ascent Formation",  // Nom affiché
  url: "https://ascent-formation.fr/it/formations",  // URL (à modifier)
  categorie: "IT/Tech",  // Catégorie
  icon: "🚀"  // Icône emoji
});
```

---

**index2.html v1.1** | Ascent Formation intégré aux portails
