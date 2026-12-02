// Système de recommandation de formations basé sur le diagnostic
// Choisit parmi les formations du fichier formations_23_campus.js selon :
// - Les niveaux diagnostiqués sur chaque axe (général, SIG, scripting, rédaction, données)
// - Les cas d'usage sélectionnés
// - Le profil (agent ou encadrant)
// Aucun appel réseau : le moteur ne lit que les formations déjà enregistrées.

var RECOMMANDATIONS = {

  // Axes d'évaluation (niveau 0-4) → domaine de formations correspondant
  axesToDomain: {
    general: "general",
    metier: "sig",
    scripting: "code",
    redaction: "redaction",
    donnees: "data"
  },

  // Libellés lisibles des domaines
  libellesDomaines: {
    general: "Culture générale IA",
    sig: "SIG / Géomatique",
    code: "Code et automatisation",
    redaction: "Rédaction et communication",
    data: "Données et indicateurs",
    cadre: "Cadre, droit et éthique",
    outils: "Outils, logiciels libres et accessibilité",
    animation: "Former, animer, accompagner",
    securite: "Sécurité et infrastructures",
    responsable: "Numérique responsable",
    conception: "Conception de services numériques",
    projet: "Projets et méthodes agiles",
    strategie: "Stratégie et transformation numérique",
    veille: "Veille et recherche",
    cartographie: "Cartographie"
  },

  libellesSources: {
    "campus": "Campus du numérique",
    "fun-mooc": "FUN-MOOC",
    "bpifrance": "Bpifrance Université",
    "ministere": "Ministère",
    "pix": "Pix"
  },

  // A etape egale, les formations conçues pour les agents passent avant celles des autres sources
  rangSource: { "campus": 0, "ministere": 0, "fun-mooc": 1, "pix": 1, "bpifrance": 2 },

  // Domaines ouverts aux encadrants (en plus des formations dont le public cible est "cadres")
  domainesEncadrant: ["general", "animation", "cadre", "strategie", "projet"],

  // Mapping : cas d'usage → domaines de formations recommandées
  casUsageTodomains: {
    // IDs de l'interface
    "redaction": ["general", "redaction"],
    "sig": ["sig", "data"],
    "cartographie": ["sig"],
    "code": ["code"],
    "veille": ["general"],
    "donnees": ["data", "code"],
    "accompagnement": ["animation"],
    "juridique": ["cadre"],
    "outils": ["outils"],
    "securite": ["securite"],
    "projet": ["projet"],
    "conception": ["conception"],
    "responsable": ["responsable"],
    "strategie": ["strategie"],
    "autre": ["general"],
    // IDs historiques (compatibilité)
    "ia-generative": ["general", "redaction"],
    "automate-taches": ["code"],
    "analyse-donnees": ["data", "code"],
    "aide-decision": ["data", "general"],
    "gestion-projet": ["general"],
    "rh": ["animation"],
    "communication": ["redaction"],
    "scripting": ["code"]
  },

  // Mapping : niveau → plage de formations appropriées
  niveauToLevel: {
    0: "Débutant",      // 0-1 : niveau très bas
    1: "Débutant",      // 
    2: "Intermédiaire", // 2-3 : niveau moyen
    3: "Intermédiaire", //
    4: "Avancé"         // 4 : niveau haut
  },

  /**
   * Recommander des formations basée sur le diagnostic
   * Deux écritures possibles :
   *   recommander({general:1, metier:0, scripting:2, redaction:1, donnees:0}, casUsage, profil)
   *   recommander(niveauGeneral, niveauMetier, niveauScripting, casUsage, profil)   (historique)
   * @param {string[]} casUsage - Cas d'usage sélectionnés
   * @param {string} profil - "agent" ou "encadrant"
   * @returns {Object} Résumé avec formations recommandées
   */
  recommander: function(a, b, c, d, e) {
    var niveaux, casUsage, profil;
    if (a !== null && typeof a === "object") {
      niveaux = a; casUsage = b || []; profil = c;
    } else {
      niveaux = { general: a, metier: b, scripting: c }; casUsage = d || []; profil = e;
    }

    // Axes réellement renseignés
    var axes = Object.keys(this.axesToDomain).filter(function(k) {
      return typeof niveaux[k] === "number" && isFinite(niveaux[k]);
    });

    // Calculer le niveau moyen
    var somme = 0;
    for (var s = 0; s < axes.length; s++) somme += niveaux[axes[s]];
    var moyenne = axes.length ? somme / axes.length : 0;
    var niveauLabel = this.getNiveauLabel(moyenne);

    // Identifier les domaines faibles (axes à 0 ou 1)
    var domainesFaibles = [];
    for (var k = 0; k < axes.length; k++) {
      if (niveaux[axes[k]] <= 1) domainesFaibles.push(this.axesToDomain[axes[k]]);
    }

    // Identifier les domaines par cas d'usage
    var domainesParCasUsage = [];
    for (var i = 0; i < casUsage.length; i++) {
      var cu = casUsage[i];
      var doms = this.casUsageTodomains[cu] || ["general"];
      domainesParCasUsage = domainesParCasUsage.concat(doms);
    }
    // Dédupliquer
    domainesParCasUsage = Array.from(new Set(domainesParCasUsage));

    // Combiner : domaines faibles + cas d'usage
    var domainesaPrioriser = Array.from(new Set(domainesFaibles.concat(domainesParCasUsage)));

    // Un encadrant reçoit toujours les formations "général" et celles conçues pour les cadres
    if (profil === "encadrant" && domainesaPrioriser.indexOf("general") === -1) {
      domainesaPrioriser.push("general");
    }

    // Filtrer les formations (utiliser les 23 formations du Campus)
    var baseDonnees = typeof FORMATIONS_23_CAMPUS !== 'undefined' ? FORMATIONS_23_CAMPUS : FORMATIONS_COMPLETE_DB;
    var formationsRecommandees = this.filterFormations(
      baseDonnees,
      niveauLabel,
      domainesaPrioriser,
      profil
    );

    // Limiter à 12 (agent) ou 8 (encadrant) en garantissant chaque domaine prioritaire
    var limitMax = profil === "agent" ? 12 : 8;
    formationsRecommandees = this.selectionner(formationsRecommandees, domainesaPrioriser, limitMax);

    // Parcours = blocs des formations réellement retenues, dans l'ordre des blocs
    var blocRecommandes = [];
    formationsRecommandees.forEach(function(f) {
      if (f.bloc && blocRecommandes.indexOf(f.bloc) === -1) blocRecommandes.push(f.bloc);
    });
    var numeroBloc = function(nom) { var m = String(nom).match(/\d+/); return m ? parseInt(m[0], 10) : 99; };
    blocRecommandes.sort(function(x, y) { return numeroBloc(x) - numeroBloc(y); });

    return {
      niveauMoyen: moyenne,
      niveauLabel: niveauLabel,
      niveaux: niveaux,
      niveauGeneral: niveaux.general,
      niveauMetier: niveaux.metier,
      niveauScripting: niveaux.scripting,
      casUsage: casUsage,
      profil: profil,
      domainesaPrioriser: domainesaPrioriser,
      blocRecommandes: blocRecommandes,
      formationsRecommandees: formationsRecommandees,
      nombre: formationsRecommandees.length,
      message: this.genererMessage(moyenne, domainesaPrioriser, profil)
    };
  },

  /**
   * Filtrer les formations selon niveau, domaines et profil
   */
  filterFormations: function(formations, niveauLabel, domaines, profil) {
    var self = this;
    
    return formations.filter(function(formation) {
      // 1. Vérifier le niveau
      var niveauOk = self.niveauCorrespond(formation.level, niveauLabel);
      if (!niveauOk) return false;

      // 2. Vérifier le domaine
      var domaineOk = domaines.length === 0 || domaines.indexOf(formation.domain) !== -1;
      if (!domaineOk) return false;

      // 3. Pour encadrants : domaines ouverts aux cadres, formations conçues pour eux (public cible) ou "management"
      if (profil === "encadrant") {
        var estPourEncadrant = 
          self.domainesEncadrant.indexOf(formation.domain) !== -1 ||
          self.pourEncadrant(formation) ||
          formation.title.toLowerCase().indexOf("manager") !== -1 ||
          formation.title.toLowerCase().indexOf("encadrant") !== -1 ||
          formation.title.toLowerCase().indexOf("gouvernance") !== -1;
        if (!estPourEncadrant) return false;
      }

      return true;
    }).sort(function(a, b) {
      // Encadrants : les formations conçues pour les cadres passent en premier
      if (profil === "encadrant") {
        var aCadre = this.pourEncadrant(a) ? 0 : 1;
        var bCadre = this.pourEncadrant(b) ? 0 : 1;
        if (aCadre !== bCadre) return aCadre - bCadre;
      }

      // Trier par rang du domaine : axes faibles d'abord (dans l'ordre des axes), puis cas d'usage
      var aDomainPrio = domaines.indexOf(a.domain);
      var bDomainPrio = domaines.indexOf(b.domain);
      if (aDomainPrio === -1) aDomainPrio = 999;
      if (bDomainPrio === -1) bDomainPrio = 999;

      if (aDomainPrio !== bDomainPrio) {
        return aDomainPrio - bDomainPrio;
      }
      
      // Puis suivre la progression pédagogique : étape 1 (Comprendre), 2 (Manipuler), 3 (Appliquer)
      var aEtape = parseInt((String(a.step).match(/\d+/) || [9])[0], 10);
      var bEtape = parseInt((String(b.step).match(/\d+/) || [9])[0], 10);
      if (aEtape !== bEtape) {
        return aEtape - bEtape;
      }

      // Puis les formations conçues pour les agents avant celles des autres sources
      var aSrc = this.rangSource[a.source] !== undefined ? this.rangSource[a.source] : 1;
      var bSrc = this.rangSource[b.source] !== undefined ? this.rangSource[b.source] : 1;
      if (aSrc !== bSrc) {
        return aSrc - bSrc;
      }

      // Dans une même étape : formations courtes d'abord (durée inconnue en dernier)
      var aDuration = this.parseDuration(a.duration);
      var bDuration = this.parseDuration(b.duration);
      if (aDuration !== bDuration) {
        return aDuration - bDuration;
      }
      return (a.ordre || 999) - (b.ordre || 999);
    }.bind(this));
  },

  /**
   * Choisir au plus `limite` formations dans la liste déjà triée.
   * Chaque domaine prioritaire (faiblesse détectée ou cas d'usage coché) reçoit
   * d'abord `quota` formations (2 si possible), puis on complète avec le reste
   * dans l'ordre du tri. Sans cela, un domaine dont les formations sont longues
   * disparaissait entièrement de la liste coupée.
   */
  selectionner: function(triees, domaines, limite) {
    if (triees.length <= limite) return triees;

    var quota = Math.max(1, Math.min(2, Math.floor(limite / Math.max(domaines.length, 1))));
    var pris = {};
    var compte = 0;

    for (var d = 0; d < domaines.length && compte < limite; d++) {
      var dansDomaine = 0;
      for (var i = 0; i < triees.length && dansDomaine < quota && compte < limite; i++) {
        if (triees[i].domain === domaines[d] && !pris[i]) {
          pris[i] = true;
          dansDomaine++;
          compte++;
        }
      }
    }

    for (var j = 0; j < triees.length && compte < limite; j++) {
      if (!pris[j]) {
        pris[j] = true;
        compte++;
      }
    }

    return triees.filter(function(_, k) { return pris[k]; });
  },

  /**
   * Vérifier si le niveau de formation correspond au niveau de l'utilisateur
   */
  niveauCorrespond: function(niveauFormation, niveauUtilisateur) {
    // Débutant : préférer Débutant, accepter Intermédiaire court
    // Intermédiaire : tout accepter
    // Avancé : accepter tout

    if (niveauUtilisateur === "Débutant") {
      return niveauFormation === "Débutant" || niveauFormation === "Intermédiaire";
    }
    if (niveauUtilisateur === "Intermédiaire") {
      return true; // Tous les niveaux ok
    }
    if (niveauUtilisateur === "Avancé") {
      return true; // Tous les niveaux ok
    }
    return false;
  },

  /**
   * Parser la durée pour trier (en minutes, approximativement)
   */
  parseDuration: function(duration) {
    if (!duration) return 999999;
    
    var lower = duration.toLowerCase();

    // Format horloge : "00:20:00"
    var hms = lower.match(/(\d+):(\d{2}):(\d{2})/);
    if (hms) return parseInt(hms[1], 10) * 60 + parseInt(hms[2], 10);

    // Premier nombre suivi d'une unité : "1h30", "6h", "3 heures", "45min à 2h", "1,5 heure"
    var m = lower.match(/(\d+(?:[.,]\d+)?)\s*(?:(heures?|h)(?![a-zà-ÿ])(?:\s*(\d{1,2})(?!\d))?|(minutes?|min)(?![a-zà-ÿ]))/);
    if (m) {
      var valeur = parseFloat(m[1].replace(",", "."));
      if (m[4]) return valeur;
      return valeur * 60 + (m[3] ? parseInt(m[3], 10) : 0);
    }

    return 999999; // "Rythme libre", "Variable"... : durée inconnue, à garder pour après
  },

  /**
   * Formation visant d'abord les cadres (public cible du catalogue)
   */
  pourEncadrant: function(formation) {
    return /responsables? d['’]équipe|cadres?\b|managers?|d[ée]cideurs/i.test(formation.public || "");
  },

  /**
   * Échapper le texte venant du catalogue avant de l'insérer dans la page
   */
  echapper: function(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function(c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  },

  /**
   * Obtenir le label du niveau selon la moyenne
   */
  getNiveauLabel: function(moyenne) {
    if (moyenne <= 1.5) return "Débutant";
    if (moyenne <= 3) return "Intermédiaire";
    return "Avancé";
  },

  /**
   * Générer un message personnalisé
   */
  genererMessage: function(moyenne, domaines, profil) {
    var niveauLabel = this.getNiveauLabel(moyenne);
    var profilLabel = profil === "agent" ? "agent" : "manager";
    
    var messages = {
      "Débutant": "Vous êtes en phase de découverte. Nous recommandons de commencer par les fondamentaux de l'IA.",
      "Intermédiaire": "Vous avez des bases. Nous recommandons d'approfondir et de pratiquer avec les cas d'usage.",
      "Avancé": "Vous avez un bon niveau. Nous recommandons de vous spécialiser selon vos besoins métier."
    };
    
    var baseMsg = messages[niveauLabel] || messages["Intermédiaire"];
    
    if (domaines.length > 0) {
      var libelles = this.libellesDomaines;
      baseMsg += " Focus : " + domaines.map(function(x) { return libelles[x] || x; }).join(", ") + ".";
    }
    
    return baseMsg;
  },

  /**
   * Grouper les formations par phase
   */
  grouperParPhase: function(formations) {
    // Hiérarchie selon le niveau de la formation : Débutant, Intermédiaire, Avancé
    var phases = {};
    phases[this.titresNiveaux[0]] = [];
    phases[this.titresNiveaux[1]] = [];
    phases[this.titresNiveaux[2]] = [];

    for (var i = 0; i < formations.length; i++) {
      var f = formations[i];
      var niveau = String(f.level || "");
      var rang = niveau.indexOf("Débutant") !== -1 ? 0 : (niveau.indexOf("Avancé") !== -1 ? 2 : 1);
      phases[this.titresNiveaux[rang]].push(f);
    }

    return phases;
  },

  titresNiveaux: ["🌱 Initiation", "📈 Intermédiaire", "🏆 Expert"],

  /**
   * Formations dans l'ordre de la hiérarchie : initiation, puis intermédiaire, puis expert
   * (l'ordre de pertinence est conservé à l'intérieur de chaque niveau).
   */
  ordreHierarchique: function(formations) {
    var groupes = this.grouperParPhase(formations);
    var ordre = [];
    for (var i = 0; i < this.titresNiveaux.length; i++) {
      ordre = ordre.concat(groupes[this.titresNiveaux[i]]);
    }
    return ordre;
  },

  /**
   * Résumé pour affichage utilisateur (avec phases)
   */
  genererResume: function(resultat) {
    var html = '';
    
    html += '<div class="recommandation-summary">';
    html += '<h3>📚 Vos formations recommandées</h3>';
    html += '<p><strong>' + resultat.message + '</strong></p>';
    
    html += '<div class="summary-stats">';
    html += '<p>Niveau moyen : <strong>' + resultat.niveauLabel + '</strong> (' + resultat.niveauMoyen.toFixed(1) + '/4)</p>';
    html += '<p>Formations recommandées : <strong>' + resultat.nombre + '</strong></p>';
    if (resultat.blocRecommandes.length > 0) {
      html += '<p>Parcours : ' + resultat.blocRecommandes.join(' → ') + '</p>';
    }
    html += '</div>';
    
    // Grouper par phase
    var phases = this.grouperParPhase(resultat.formationsRecommandees);
    
    // Afficher les phases
    var phasesClés = this.titresNiveaux;
    for (var p = 0; p < phasesClés.length; p++) {
      var phaseName = phasesClés[p];
      var formations = phases[phaseName];
      
      if (formations.length === 0) continue; // Ignorer les phases vides
      
      html += '<div class="phase-section">';
      html += '<h3>' + phaseName + ' <span style="font-weight:400; font-size:0.8em;">(' + formations.length + ')</span></h3>';
      html += '<p class="phase-description">' + this.getPhaseDescription(phaseName) + '</p>';
      
      html += '<div class="formation-grid">';
      for (var i = 0; i < formations.length; i++) {
        var f = formations[i];
        html += this.genererCarteFormation(f);
      }
      html += '</div>';
      html += '</div>';
    }
    
    html += '</div>';
    
    return html;
  },

  /**
   * Description de chaque phase
   */
  getPhaseDescription: function(phaseName) {
    var descriptions = {
      "🌱 Initiation": "Pour débuter : comprendre les concepts clés et faire vos premiers pas.",
      "📈 Intermédiaire": "Pour pratiquer et approfondir, avec des cas d'usage concrets.",
      "🏆 Expert": "Pour maîtriser un sujet et l'appliquer en autonomie."
    };
    return descriptions[phaseName] || "";
  },

  /**
   * Générer une carte de formation
   */
  genererCarteFormation: function(formation) {
    var html = '';
    html += '<div class="formation-card">';
    var e = this.echapper;
    var coutClasse = formation.cout === "gratuit" ? "badge-gratuit" : (formation.cout === "payant" ? "badge-payant" : "badge-inconnu");
    var coutTexte = formation.cout === "gratuit" ? "Gratuit" : (formation.cout === "payant" ? "Payant" : "Coût non précisé");
    html += '<div class="formation-badges">';
    html += '<span class="badge badge-source">' + e(this.libellesSources[formation.source] || formation.source || "Autre") + '</span>';
    html += '<span class="badge ' + coutClasse + '" title="' + e(formation.cout_detail || coutTexte) + '">' + coutTexte + '</span>';
    html += formation.officielle ? '<span class="badge badge-publique">Source publique</span>' : '<span class="badge badge-autre">Autre source</span>';
    html += '</div>';
    html += '<h4>' + e(formation.title) + '</h4>';
    html += '<p><strong>Domaine :</strong> ' + e(this.libellesDomaines[formation.domain] || formation.domain) + '</p>';
    html += '<p><strong>Niveau :</strong> ' + e(formation.level) + '</p>';
    html += '<p><strong>Durée :</strong> ' + e(formation.duration) + (formation.modalite ? ' · ' + e(formation.modalite) : '') + '</p>';
    html += '<p><strong>Organisme :</strong> ' + e(formation.provider) + '</p>';
    html += '<p>' + e(formation.description) + '</p>';
    if (formation.url) {
      html += '<a href="' + e(formation.url) + '" target="_blank" rel="noopener noreferrer">🔗 Accéder à la formation</a>';
    }
    if (formation.cout === "payant" && formation.cout_detail) {
      html += '<p><strong>' + e(formation.cout_detail) + '</strong></p>';
    }
    if (formation.etat && formation.etat !== "ouvert à l'inscription") {
      html += '<p class="formation-etat">Session : ' + e(formation.etat) + '</p>';
    }
    if (formation.fiche && formation.fiche !== formation.url && formation.source === "campus") {
      html += '<a class="fiche-link" href="' + e(formation.fiche) + '" target="_blank" rel="noopener noreferrer">ℹ️ Fiche Campus</a>';
    }
    html += '</div>';
    return html;
  }
};

console.log("✅ Système de recommandation chargé");
