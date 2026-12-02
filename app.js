/* AlléluIA (version autonome) — logique de l'interface
   Fonctionne sans serveur : tout se passe dans le navigateur.
   Dépend de : base/formations.js (FORMATIONS_23_CAMPUS) et recommandations.js (RECOMMANDATIONS). */
(function () {
  "use strict";

  var CAS_USAGE = [
    { id: "redaction", label: "Rédaction de comptes rendus, notes, courriers" },
    { id: "sig", label: "Traitement et analyse de données SIG" },
    { id: "cartographie", label: "Production de cartes et représentations" },
    { id: "code", label: "Code, scripts, automatisation" },
    { id: "veille", label: "Recherche et veille documentaire" },
    { id: "donnees", label: "Analyse de données, statistiques et indicateurs" },
    { id: "accompagnement", label: "Former, animer ou accompagner une équipe (dont RH)" },
    { id: "juridique", label: "Textes réglementaires, droit et conformité" },
    { id: "outils", label: "Logiciels libres, outils collaboratifs et accessibilité" },
    { id: "autre", label: "Autre" }
  ];

  var CAS_USAGE_AUTRES = [
    { id: "securite", label: "Sécurité numérique et protection des données" },
    { id: "projet", label: "Conduire un projet numérique (méthodes agiles, produit)" },
    { id: "conception", label: "Concevoir un service numérique (design, usagers)" },
    { id: "responsable", label: "Numérique responsable (écoconception, impact environnemental)" },
    { id: "strategie", label: "Stratégie numérique, conseil et transformation" }
  ];

  var NIVEAUX = [
    { id: "general", label: "Culture générale de l'IA générative" },
    { id: "metier", label: "Usage de l'IA appliqué à la géomatique / SIG" },
    { id: "scripting", label: "Usage de l'IA pour le scripting et l'automatisation" },
    { id: "redaction", label: "Usage de l'IA pour rédiger, synthétiser et communiquer" },
    { id: "donnees", label: "Usage de l'IA pour analyser des données et produire des indicateurs" }
  ];

  var SCALE_LABELS = ["Jamais utilisé", "Découverte", "Usage ponctuel", "Usage régulier", "Usage autonome"];

  var FORMATIONS_DB = (typeof FORMATIONS_23_CAMPUS !== "undefined") ? FORMATIONS_23_CAMPUS : [];

  function levelCategory(avg) {
    if (avg < 1.34) return { key: "novice", label: "Novice" };
    if (avg < 2.67) return { key: "intermediaire", label: "Intermédiaire" };
    return { key: "avance", label: "Avancé" };
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // ---------- Onglets ----------
  var tabs = [
    { btn: "tab-btn-agent", panel: "tab-agent" },
    { btn: "tab-btn-manager", panel: "tab-manager" },
    { btn: "tab-btn-mes-formations", panel: "tab-mes-formations" },
    { btn: "tab-btn-formations", panel: "tab-formations" }
  ];
  function activateTab(btnId) {
    tabs.forEach(function (u) {
      document.getElementById(u.btn).setAttribute("aria-selected", u.btn === btnId ? "true" : "false");
      document.getElementById(u.panel).hidden = (u.btn !== btnId);
    });
  }
  tabs.forEach(function (t) {
    document.getElementById(t.btn).addEventListener("click", function () {
      activateTab(t.btn);
      if (t.panel === "tab-formations" && !document.getElementById("formations-grid")) {
        displayAllFormations();
      }
    });
  });
  function clickTab(panelId) { activateTab("tab-btn-" + panelId.replace("tab-", "")); }

  // ---------- Fiche de poste (import local, aucun envoi) ----------
  var dropzone = document.getElementById("dropzone");
  var fileInput = document.getElementById("fiche-file");
  var fileStatus = document.getElementById("file-status");

  dropzone.addEventListener("click", function () { fileInput.click(); });
  dropzone.addEventListener("dragover", function (e) { e.preventDefault(); dropzone.classList.add("dragover"); });
  dropzone.addEventListener("dragleave", function () { dropzone.classList.remove("dragover"); });
  dropzone.addEventListener("drop", function (e) {
    e.preventDefault();
    dropzone.classList.remove("dragover");
    if (!e.dataTransfer.files.length) return;
    fileInput.files = e.dataTransfer.files;
    handleFile();
  });
  fileInput.addEventListener("change", handleFile);

  // Lecture purement locale : on affiche le nom, on ne transmet rien.
  function handleFile() {
    var file = fileInput.files[0];
    if (!file) return;
    fileStatus.innerHTML = '<div class="uploaded-file">✓ Fichier sélectionné : ' +
      escapeHtml(file.name) + ' <span class="muted-note">(conservé sur votre poste, non transmis)</span></div>';
  }

  // ---------- Niveaux (agent) ----------
  var niveauxWrap = document.getElementById("niveaux-wrap");
  NIVEAUX.forEach(function (n) {
    var block = document.createElement("div");
    block.className = "niveau-block";
    var label = document.createElement("label");
    label.className = "field-label";
    label.textContent = n.label;
    block.appendChild(label);

    var scale = document.createElement("div");
    scale.className = "scale";
    for (var i = 0; i <= 4; i++) {
      var lab = document.createElement("label");
      var inp = document.createElement("input");
      inp.type = "radio";
      inp.name = "niveau-" + n.id;
      inp.value = String(i);
      if (i === 0) inp.checked = true;
      var span = document.createElement("span");
      span.textContent = String(i);
      lab.appendChild(inp);
      lab.appendChild(span);
      scale.appendChild(lab);
    }
    block.appendChild(scale);

    var caption = document.createElement("p");
    caption.className = "scale-caption";
    caption.textContent = "0 = " + SCALE_LABELS[0] + "   ·   4 = " + SCALE_LABELS[4];
    block.appendChild(caption);
    niveauxWrap.appendChild(block);
  });

  function getNiveaux() {
    var out = {};
    NIVEAUX.forEach(function (n) {
      var checked = document.querySelector('input[name="niveau-' + n.id + '"]:checked');
      out[n.id] = checked ? parseInt(checked.value, 10) : 0;
    });
    return out;
  }

  // ---------- Checklists cas d'usage ----------
  function renderChecklist(container, prefix, liste) {
    (liste || CAS_USAGE).forEach(function (c) {
      var wrap = document.createElement("label");
      wrap.className = "opt";
      var inp = document.createElement("input");
      inp.type = "checkbox";
      inp.value = c.id;
      inp.id = prefix + "-" + c.id;
      var span = document.createElement("span");
      span.textContent = c.label;
      wrap.appendChild(inp);
      wrap.appendChild(span);
      container.appendChild(wrap);
    });
  }
  renderChecklist(document.getElementById("agent-casusage"), "agent-cu");
  renderChecklist(document.getElementById("mgr-casusage"), "mgr-cu");
  renderChecklist(document.getElementById("agent-casusage-autres"), "agent-cu", CAS_USAGE_AUTRES);
  renderChecklist(document.getElementById("mgr-casusage-autres"), "mgr-cu", CAS_USAGE_AUTRES);

  function getChecked(prefix) {
    return CAS_USAGE.concat(CAS_USAGE_AUTRES).filter(function (c) {
      var el = document.getElementById(prefix + "-" + c.id);
      return el && el.checked;
    }).map(function (c) { return c.id; });
  }

  // ---------- Diagnostic agent ----------
  document.getElementById("agent-submit-btn").addEventListener("click", function () {
    var niveaux = getNiveaux();
    var casUsage = getChecked("agent-cu");
    var avg = NIVEAUX.reduce(function (s, n) { return s + niveaux[n.id]; }, 0) / NIVEAUX.length;
    var cat = levelCategory(avg);

    var reco = RECOMMANDATIONS.recommander(niveaux, casUsage, "agent");
    var premiers = RECOMMANDATIONS.ordreHierarchique(reco.formationsRecommandees).slice(0, 3)
      .map(function (f) { return f.title + " (" + f.duration + ")"; });

    var html = '<div class="result-box">';
    html += '<h4>Niveau global</h4>';
    html += '<p><span class="level-tag">' + cat.label + '</span> — moyenne ' + avg.toFixed(1) + ' / 4</p>';
    if (premiers.length) {
      html += '<h4 style="margin-top:14px;">Par où commencer</h4>';
      html += '<ul>' + premiers.map(function (m) { return '<li>' + escapeHtml(m) + '</li>'; }).join("") + '</ul>';
    }
    html += '<p class="muted-note">Les ' + reco.nombre + ' formations recommandées sont détaillées dans l\'onglet « Mes Formations ».</p>';
    html += '</div>';

    var out = document.getElementById("agent-result");
    out.innerHTML = html;
    out.hidden = false;
    afficherRecommandations(niveaux, casUsage, "agent");
  });

  // ---------- Diagnostic encadrant ----------
  document.getElementById("mgr-submit-btn").addEventListener("click", function () {
    var desc = document.getElementById("mgr-desc").value.trim();
    var casUsage = getChecked("mgr-cu");
    var out = document.getElementById("mgr-result");

    if (!desc && casUsage.length === 0) {
      out.hidden = false;
      out.innerHTML = '<div class="result-box danger"><p>Décrivez brièvement l\'irritant ou cochez au moins un cas d\'usage.</p></div>';
      return;
    }

    var niveauxEncadrant = {};
    NIVEAUX.forEach(function (n) { niveauxEncadrant[n.id] = 2; });
    out.hidden = false;
    out.innerHTML = '<div class="result-box"><p>Voici les formations qui répondent le mieux à l\'irritant déclaré.</p></div>';
    afficherRecommandations(niveauxEncadrant, casUsage.length ? casUsage : ["accompagnement"], "encadrant");
  });

  // ---------- Recommandations ----------
  function afficherRecommandations(niveaux, casUsage, profil) {
    var resultat = RECOMMANDATIONS.recommander(niveaux, casUsage, profil);
    document.getElementById("recommandations-container").innerHTML = RECOMMANDATIONS.genererResume(resultat);
    clickTab("tab-mes-formations");
  }
  window.afficherRecommandations = afficherRecommandations;

  // ---------- Portails ----------
  var PORTAILS = [
    { nom: "Campus du Numérique", url: "https://www.campus.numerique.gouv.fr/catalogue/", categorie: "Officiel", icon: "🏛️" },
    { nom: "DINUM - YouTube", url: "https://www.youtube.com/c/DINUM", categorie: "Vidéos", icon: "▶️" },
    { nom: "Mentor (DINUM)", url: "https://mentor.gouv.fr/", categorie: "Cours", icon: "🎓" },
    { nom: "FUN-MOOC", url: "https://www.fun-mooc.fr/", categorie: "MOOC", icon: "📚" },
    { nom: "OpenClassrooms", url: "https://openclassrooms.com/", categorie: "MOOC", icon: "💻" },
    { nom: "data.gouv.fr", url: "https://data.gouv.fr/", categorie: "Données", icon: "📊" },
    { nom: "API.gouv.fr", url: "https://api.gouv.fr/", categorie: "API", icon: "🔌" },
    { nom: "Etalab", url: "https://www.etalab.gouv.fr/", categorie: "Données", icon: "🗂️" },
    { nom: "Modernisation", url: "https://www.modernisation.gouv.fr/", categorie: "Officiel", icon: "⚙️" },
    { nom: "INSEE", url: "https://www.insee.fr/", categorie: "Données", icon: "📈" },
    { nom: "Contournement (No-Code)", url: "https://www.contournement.io/", categorie: "Outils", icon: "🛠️" },
    { nom: "Réseau Canopé", url: "https://www.reseau-canope.fr/", categorie: "Éducation", icon: "🎯" }
  ];

  var DOMAIN_LABELS = (typeof RECOMMANDATIONS !== "undefined" && RECOMMANDATIONS.libellesDomaines) || {};
  var SOURCE_LABELS = { "campus": "Campus du numérique", "fun-mooc": "FUN-MOOC", "bpifrance": "Bpifrance Université", "ministere": "Ministère", "pix": "Pix" };

  function renderPortails() {
    var container = document.getElementById("portails-container");
    if (!container) return;
    var html = "";
    PORTAILS.forEach(function (p) {
      html += '<a class="portail-link" href="' + escapeHtml(p.url) + '" target="_blank" rel="noopener noreferrer">';
      html += '<span class="portail-icon">' + p.icon + "</span>";
      html += "<span>" + escapeHtml(p.nom) + '<span class="portail-cat">' + escapeHtml(p.categorie) + "</span></span>";
      html += "</a>";
    });
    container.innerHTML = html;
  }

  function formationCardHTML(f) {
    var domainLabel = DOMAIN_LABELS[f.domain] || f.domain;
    var html = '<div class="formation-card">';
    html += '<div class="formation-badges"><span class="formation-domain-tag">' + escapeHtml(domainLabel) + "</span>";
    html += '<span class="badge badge-source">' + escapeHtml(SOURCE_LABELS[f.source] || f.source || "Autre") + "</span>";
    var coutClasse = f.cout === "gratuit" ? "badge-gratuit" : (f.cout === "payant" ? "badge-payant" : "badge-inconnu");
    var coutTexte = f.cout === "gratuit" ? "Gratuit" : (f.cout === "payant" ? "Payant" : "Coût non précisé");
    html += '<span class="badge ' + coutClasse + '" title="' + escapeHtml(f.cout_detail || coutTexte) + '">' + coutTexte + "</span>";
    html += f.officielle ? '<span class="badge badge-publique">Source publique</span>' : '<span class="badge badge-autre">Autre source</span>';
    html += "</div>";
    html += "<h4>" + escapeHtml(f.title) + "</h4>";
    html += "<p><strong>" + escapeHtml(f.provider) + "</strong></p>";
    html += "<p>" + escapeHtml(f.duration) + (f.modalite ? " · " + escapeHtml(f.modalite) : "") + "</p>";
    html += "<p>" + escapeHtml(f.description) + "</p>";
    html += '<p style="font-size:12px;color:var(--ink-faint);">Niveau : ' + escapeHtml(f.level) + " · " + escapeHtml(f.step) + "</p>";
    if (f.cout === "payant" && f.cout_detail) html += '<p style="font-size:12px;"><strong>' + escapeHtml(f.cout_detail) + "</strong></p>";
    if (f.etat && f.etat !== "ouvert à l'inscription") html += '<p class="formation-etat">Session : ' + escapeHtml(f.etat) + "</p>";
    if (f.url) html += '<a class="formation-link" href="' + escapeHtml(f.url) + '" target="_blank" rel="noopener noreferrer">🌐 Accéder à la formation →</a>';
    if (f.fiche && f.fiche !== f.url && f.source === "campus") {
      html += '<a class="fiche-link" href="' + escapeHtml(f.fiche) + '" target="_blank" rel="noopener noreferrer">ℹ️ Fiche Campus</a>';
    }
    html += "</div>";
    return html;
  }

  function searchFormations() {
    var keyword = document.getElementById("search-keyword").value.toLowerCase();
    var domain = document.getElementById("search-domain").value;
    var niveau = document.getElementById("search-niveau").value;
    var modalite = document.getElementById("search-modalite").value;
    var source = document.getElementById("search-source").value;
    var cout = document.getElementById("search-cout").value;

    var results = FORMATIONS_DB.filter(function (f) {
      var matchDomain = !domain || f.domain === domain;
      var matchNiveau = !niveau || f.level === niveau;
      var matchModalite = !modalite || (f.modalite && f.modalite.indexOf(modalite) !== -1);
      var matchKeyword = !keyword ||
        (f.title || "").toLowerCase().indexOf(keyword) !== -1 ||
        (f.description || "").toLowerCase().indexOf(keyword) !== -1 ||
        (f.provider || "").toLowerCase().indexOf(keyword) !== -1 ||
        (f.public || "").toLowerCase().indexOf(keyword) !== -1;
      var matchSource = !source || f.source === source;
      var matchCout = !cout || f.cout === cout;
      return matchDomain && matchNiveau && matchModalite && matchSource && matchCout && matchKeyword;
    });

    afficherResultats(results, results.length + " formation(s) trouvée(s).");
  }

  var PAGE_FORMATIONS = 24;
  function afficherResultats(liste, intro) {
    var container = document.getElementById("formations-container");
    if (liste.length === 0) {
      container.innerHTML = '<p class="empty-state">Aucune formation trouvée. Essayez d\'autres critères ou cliquez sur « Toutes les formations ».</p>';
      return;
    }
    container.innerHTML = '<p style="margin-bottom:12px;color:var(--ink-faint);font-size:13px;">' + escapeHtml(intro) + "</p>" +
      '<div class="formation-grid" id="formations-grid"></div><div id="formations-plus" style="text-align:center; margin-top:16px;"></div>';
    var grille = document.getElementById("formations-grid");
    var plus = document.getElementById("formations-plus");
    var affichees = 0;
    function suite() {
      var html = "";
      liste.slice(affichees, affichees + PAGE_FORMATIONS).forEach(function (f) { html += formationCardHTML(f); });
      grille.insertAdjacentHTML("beforeend", html);
      affichees = Math.min(liste.length, affichees + PAGE_FORMATIONS);
      var reste = liste.length - affichees;
      plus.innerHTML = reste > 0
        ? '<button class="btn secondary" id="formations-plus-btn">Afficher les ' + Math.min(PAGE_FORMATIONS, reste) + " suivantes (" + reste + " restantes)</button>"
        : "";
      var b = document.getElementById("formations-plus-btn");
      if (b) b.addEventListener("click", suite);
    }
    suite();
  }

  function displayAllFormations() {
    document.getElementById("search-keyword").value = "";
    document.getElementById("search-domain").value = "";
    document.getElementById("search-niveau").value = "";
    document.getElementById("search-modalite").value = "";
    document.getElementById("search-source").value = "";
    document.getElementById("search-cout").value = "";
    afficherResultats(FORMATIONS_DB, FORMATIONS_DB.length + " formations disponibles — filtrez par domaine, niveau, modalité, source ou coût, ou cliquez sur une carte pour accéder à la formation.");
  }
  window.displayAllFormations = displayAllFormations;
  window.searchFormations = searchFormations;

  // ---------- Initialisation ----------
  renderPortails();
  document.getElementById("search-keyword").addEventListener("keydown", function (e) {
    if (e.key === "Enter") searchFormations();
  });
  var nb = document.getElementById("nb-formations");
  if (nb) nb.textContent = FORMATIONS_DB.length;

  // Bandeau de mise à jour : date de génération de la base, lue dans le fichier base/formations.js
  var banner = document.getElementById("banner-maj");
  if (banner && typeof BASE_FORMATIONS_MAJ !== "undefined" && BASE_FORMATIONS_MAJ) {
    banner.hidden = false;
    banner.innerHTML = "📅 Base de formations mise à jour le <strong>" + escapeHtml(BASE_FORMATIONS_MAJ) + "</strong>.";
  }
  if (!FORMATIONS_DB.length) {
    document.getElementById("formations-container").innerHTML =
      '<p class="empty-state">⚠️ Base de formations introuvable (fichier <code>base/formations.js</code>). Consultez le guide <code>MISE_A_JOUR.md</code>.</p>';
  }
})();
