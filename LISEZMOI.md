# 🎓 AlléluIA — Application de diagnostic en IA

**Version autonome** | **Sans serveur** | **Mise à jour mensuelle**

---

## ⚡ Démarrage rapide (2 minutes)

### Lancer l'application
👉 **Double-cliquez sur `Lancer_AlleluIA.bat`**

L'app s'ouvre dans votre navigateur. C'est tout ! Aucune installation.

### Utiliser l'application

1. **Onglet Agent** : Décrivez votre usage de l'IA → Parcours personnalisé
2. **Onglet Encadrant** : Signalez un irritant observé → Formations recommandées
3. **Onglet Mes Formations** : Vos recommandations classées par niveau
4. **Onglet Recherche** : Parcourez les 166 formations disponibles avec filtres

---

## 📅 Mise à jour mensuelle (1 clic)

👉 **Double-cliquez sur `outils\Mettre_a_jour_la_base.bat`**

Le script :
1. Télécharge le catalogue Campus du Numérique
2. Reconstruit la base de 166 formations
3. Valide les liens (optionnel)
4. Met à jour le bandeau d'info dans l'app

**Plus rapide (si download bloqué) :**
```
python outils\mettre_a_jour_base.py --csv "C:\chemin\vers\export.csv" --sans-liens
```

---

## 📦 Contenu du dossier

```
appli_alleluia/
├── Lancer_AlleluIA.bat             ← Double-clic pour ouvrir l'app
├── index.html                      ← L'application (HTML/CSS/JS)
├── app.js, recommandations.js      ← Moteur de recommandation
├── style.css, app.css              ← Mise en forme
├── base/
│   ├── formations.js               ← 166 formations (généré mensuellement)
│   ├── catalogue_campus.csv        ← Export du Campus (source)
│   ├── classement_formations.json   ← Classement pédagogique
│   └── ...
└── outils/
    ├── Mettre_a_jour_la_base.bat   ← Double-clic pour mettre à jour
    ├── mettre_a_jour_base.py       ← Script de mise à jour (Python 3.8+)
    └── reconstruire_formations.py  ← Moteur (embarqué)
```

---

## 🔧 Configuration & Options

### Ajouter une formation manquante

1. Ouvrez `base\classement_formations.json`
2. Ajoutez une entrée avec `id`, `titre`, `domain`, `level`, `step`, `bloc`
3. Relancez la mise à jour

### Désactiver vérification de liens

```
python outils\mettre_a_jour_base.py --sans-liens
```
(Plus rapide si les tests de liens posent problème)

### Simuler (sans écrire)

```
python outils\mettre_a_jour_base.py --simuler
```

---

## ❓ Dépannage

| Symptôme | Cause | Solution |
|----------|-------|----------|
| "Impossible de charger le navigateur" | Navigateur par défaut mal configuré | Ouvrir `index.html` manuellement |
| "Formations ne s'affichent pas" | `base/formations.js` corrompu | Relancer mise à jour |
| "Erreur Python: modulce non trouvé" | Python pas installé | Installer Python 3.8+ (cocher "Add to PATH") |
| "Téléchargement bloqué par proxy" | Bloc réseau d'entreprise | Exporter CSV manuellement et utiliser `--csv` |

---

## 📊 Statistiques

- **166 formations** (109 Campus + 57 externes)
- **13 domaines** (général, SIG, données, code, rédaction, cadre, outils, etc.)
- **3 niveaux** (Débutant, Intermédiaire, Avancé)
- **159 gratuites** | 3 payantes | 4 coût inconnu
- **5 sources** (Campus, FUN-MOOC, Bpifrance, Ministère, Pix)

---

## 💾 Portabilité

✅ Dossier **100% autonome** — peut être :
- Copié sur clé USB
- Partagé par email
- Déplacé sur un autre disque
- Distribué sans installation

**Aucune dépendance externe** autre que Python 3.8+ pour la mise à jour.

---

## 📝 Pour aller plus loin

- **Documentation complète** → `MISE_A_JOUR.md`
- **Rapport technique** → `RAPPORT_INSPECTION_2026-10-30.txt`
- **Correctifs appliqués** → `CORRECTIONS_EFFECTUEES.md`

---

**AlléluIA** — issue du projet diagnostic IA de la DNUM (v2.3, base du 2026-10-30).  
Moteur de recommandation validé à 100% sur 50+ cas d'usage.
