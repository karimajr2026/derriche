/*
 * backoffice.js — back-office de démonstration Deriche Promotion.
 *
 * Reprend les 9 modules de la fiche technique : tableau de bord, projets, lots,
 * pipeline de vente, prospects et clients, réservations et contrats, encaissements,
 * impayés et recouvrement, contenu du site, utilisateurs, réglages et journal.
 *
 * Les données sont fictives, créées au premier chargement et gardées dans le
 * navigateur (localStorage). Rien n'est envoyé à un serveur.
 */
(function () {
  'use strict';

  var KEY = 'dp-backoffice-v1';

  // ---------- Référentiels ----------
  var STAGES = [
    ['nouveau', 'Nouveau'], ['rappeler', 'À rappeler'], ['visite', 'Visite'], ['negociation', 'Négociation'],
    ['reserve', 'Réservé'], ['contrat', 'Contrat'], ['signe', 'Signé'], ['perdu', 'Perdu']
  ];
  var STAGE_LABEL = {}; STAGES.forEach(function (s) { STAGE_LABEL[s[0]] = s[1]; });
  var STAGE_IDX = {}; STAGES.forEach(function (s, i) { STAGE_IDX[s[0]] = i; });
  var LOT_ST = { disponible: 'Disponible', option: 'Option', reserve: 'Réservé', vendu: 'Vendu' };
  var LOT_COLOR = { disponible: '#2E9D5B', option: '#E0A526', reserve: '#E07B2E', vendu: '#C2382F' };
  var RES_ST = { option: 'Option', reserve: 'Réservé', contrat: 'Contrat envoyé', signe: 'Contrat signé', notarie: 'Acte notarié', annule: 'Annulé' };
  var RES_TAG = { option: 'option', reserve: 'reserve', contrat: 'vendu', signe: 'vendu', notarie: 'vendu', annule: 'annule' };
  var SOURCES = ['Facebook', 'Instagram', 'WhatsApp', 'Bureau de vente', 'Recommandation', 'Salon', 'Site web', 'Ouedkniss'];
  var FIN = { comptant: 'Comptant', echelonne: 'Paiement échelonné', credit: 'Crédit bancaire' };
  var CANAUX = ['Appel', 'WhatsApp', 'Visite', 'E-mail', 'Note'];
  var MODES = ['Espèces', 'Chèque', 'Virement', 'Versement bancaire'];
  var ROLES = { directeur: 'Directeur', commercial: 'Commercial', comptable: 'Comptable', redacteur: 'Rédacteur' };
  var TYPES = ['F2', 'F3', 'F4', 'F5'];
  var SURF = { F2: [58, 68], F3: [78, 92], F4: [98, 114], F5: [120, 138] };
  var TYPE_PATTERN = ['F2', 'F3', 'F4', 'F3', 'F5', 'F4'];
  var ORIENT = ['Nord-Est', 'Sud-Est', 'Sud-Ouest', 'Nord-Ouest'];

  var MODULES = [
    ['tableau', 'Tableau de bord', ['directeur', 'commercial', 'comptable', 'redacteur']],
    ['projets', 'Projets', ['directeur', 'redacteur']],
    ['lots', 'Lots', ['directeur', 'commercial', 'comptable', 'redacteur']],
    ['pipeline', 'Pipeline de vente', ['directeur', 'commercial']],
    ['prospects', 'Prospects et clients', ['directeur', 'commercial', 'comptable']],
    ['reservations', 'Réservations et contrats', ['directeur', 'commercial', 'comptable']],
    ['paiements', 'Encaissements', ['directeur', 'comptable']],
    ['recouvrement', 'Impayés', ['directeur', 'comptable']],
    ['contenu', 'Contenu du site', ['directeur', 'redacteur']],
    ['admin', 'Utilisateurs et réglages', ['directeur']]
  ];
  var DETAIL_ROUTES = { prospect: 'prospects', reservation: 'reservations' };

  // ---------- Petits outils ----------
  function esc(s) {
    return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseD(s) { var p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function today() { return ymd(new Date()); }
  function addDays(s, n) { var d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); }
  function addMonths(s, n) { var d = parseD(s); d.setMonth(d.getMonth() + n); return ymd(d); }
  function daysBetween(a, b) { return Math.round((parseD(b) - parseD(a)) / 864e5); }
  function fdate(s) { return s ? parseD(s).toLocaleDateString('fr-FR') : '—'; }
  function fdt(ts) { return new Date(ts).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }); }
  function money(n) { return Math.round(n || 0).toLocaleString('fr-FR') + ' DA'; }
  function mda(n) { return (Math.round((n || 0) / 1e5) / 10).toLocaleString('fr-FR') + ' M DA'; }
  function pct(a, b) { return b ? Math.round(a * 100 / b) + ' %' : '—'; }
  function sum(arr, f) { return arr.reduce(function (s, x) { return s + (f ? f(x) : x); }, 0); }
  function normTel(t) {
    var d = String(t || '').replace(/[^\d+]/g, '');
    if (d.indexOf('+') === 0) d = d.slice(1);
    if (d.indexOf('00') === 0) d = d.slice(2);
    if (d.indexOf('213') === 0) d = '0' + d.slice(3);
    return d;
  }
  function waNumber(t) {
    var d = String(t || '').replace(/[^\d+]/g, '');
    if (d.indexOf('+') === 0) return d.slice(1);
    if (d.indexOf('00') === 0) return d.slice(2);
    if (d.indexOf('0') === 0) return '213' + d.slice(1);
    return d;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function etageLabel(e) { return e === 0 ? 'RDC' : String(e); }

  // ---------- Données ----------
  var S;
  var ui = {
    lotMode: 'tableau', lotF: { res: '', bloc: '', bat: '', type: '', statut: '', etageMin: '', etageMax: '', prixMax: '', surfMin: '', orient: '', q: '' },
    planRes: '', prospF: { q: '', etape: '', source: '', com: '' }, pipeCom: '', pipeQ: '',
    resF: { statut: '', q: '' }, dashRes: '', dashPer: 'annee', payQ: '', impF: '', journalUser: '', importRows: null
  };

  function uid(p) { S.seq += 1; return p + S.seq; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Sauvegarde impossible dans ce navigateur.'); } }
  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { var d = JSON.parse(raw); if (d && d.version === 1) return d; } } catch (e) {}
    return seed();
  }
  function me() { return byId(S.users, S.currentUser) || S.users[0]; }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function userName(id) { var u = byId(S.users, id); return u ? u.nom : '—'; }
  function commerciaux() { return S.users.filter(function (u) { return u.role === 'commercial' && u.actif !== false; }); }
  function log(texte) { S.journal.unshift({ t: Date.now(), user: me().id, texte: texte }); if (S.journal.length > 800) S.journal.length = 800; }
  function resOf(id) { return byId(S.residences, id); }
  function lotOf(id) { return byId(S.lots, id); }
  function prospectOf(id) { return byId(S.prospects, id); }

  function genLots(res, rnd) {
    var out = [];
    res.blocs.forEach(function (bloc) {
      bloc.batiments.forEach(function (bat) {
        for (var e = 0; e < bat.etages; e++) {
          for (var n = 1; n <= bat.parEtage; n++) {
            var type = TYPE_PATTERN[(n - 1) % TYPE_PATTERN.length];
            var s = SURF[type];
            var surface = s[0] + Math.floor(rnd() * (s[1] - s[0] + 1));
            var cageSize = Math.ceil(bat.parEtage / (bat.cages || 1));
            out.push({
              id: res.id + '-' + bat.nom + '-' + e + '-' + n,
              ref: res.code + '-' + bat.nom + '-' + e + pad(n),
              res: res.id, bloc: bloc.nom, bat: bat.nom, cage: Math.ceil(n / cageSize), etage: e, num: n,
              type: type, surface: surface, orientation: ORIENT[(n - 1) % ORIENT.length],
              prix: Math.round(surface * (res.prixM2 + e * 1500) / 10000) * 10000, statut: 'disponible'
            });
          }
        }
      });
    });
    return out;
  }

  function genEcheances(prix, debut, fin, opt) {
    opt = opt || {};
    var parts = [];
    if (fin === 'comptant') {
      parts = [['Versement à la réservation (50 %)', 0.5, debut], ['Solde à la signature du contrat', 0.5, addDays(debut, 60)]];
    } else if (fin === 'credit') {
      var ap = (opt.apport || 20) / 100;
      parts = [['Apport personnel (' + Math.round(ap * 100) + ' %)', ap, debut], ['Déblocage du crédit bancaire', 1 - ap, addMonths(debut, 4)]];
    } else {
      var apport = (opt.apport || 30) / 100, n = opt.n || 8, per = opt.periode || 3;
      parts.push(['Apport à la réservation (' + Math.round(apport * 100) + ' %)', apport, debut]);
      for (var i = 1; i <= n; i++) parts.push(['Échéance ' + i + ' / ' + n, (1 - apport) / n, addMonths(debut, per * i)]);
    }
    var total = 0;
    return parts.map(function (p, i) {
      var m = i === parts.length - 1 ? prix - total : Math.round(prix * p[1] / 1000) * 1000;
      total += m;
      return { id: uid('E'), libelle: p[0], montant: m, date: p[2], payments: [], relances: [], promesse: null };
    });
  }

  function seed() {
    var rnd = mulberry32(20261211);
    var pick = function (a) { return a[Math.floor(rnd() * a.length)]; };
    var between = function (a, b) { return a + Math.floor(rnd() * (b - a + 1)); };
    var T = today();
    S = {
      version: 1, seq: 1000, recu: 1, currentUser: 'u1',
      users: [
        { id: 'u1', nom: 'Directeur général', role: 'directeur', email: 'direction@exemple.dz' },
        { id: 'u2', nom: 'Amine B.', role: 'commercial', email: 'amine@exemple.dz' },
        { id: 'u3', nom: 'Sarah K.', role: 'commercial', email: 'sarah@exemple.dz' },
        { id: 'u4', nom: 'Yacine M.', role: 'commercial', email: 'yacine@exemple.dz' },
        { id: 'u5', nom: 'Nadia R.', role: 'comptable', email: 'compta@exemple.dz' },
        { id: 'u6', nom: 'Lina H.', role: 'redacteur', email: 'marketing@exemple.dz' }
      ],
      settings: { optionHeures: 72, alerteHeures: 24, attribution: 'auto', alerteEcheanceJours: 7 },
      residences: [
        { id: 'R1', code: 'OL', nom: 'Résidence Les Oliviers', commune: 'Chéraga', wilaya: 'Alger', livraison: '2028-06', avancement: 42, prixM2: 215000,
          blocs: [{ nom: 'A', batiments: [{ nom: 'A1', etages: 10, parEtage: 5, cages: 2 }, { nom: 'A2', etages: 10, parEtage: 5, cages: 2 }] },
                  { nom: 'B', batiments: [{ nom: 'B1', etages: 10, parEtage: 5, cages: 2 }, { nom: 'B2', etages: 10, parEtage: 5, cages: 2 }] }] },
        { id: 'R2', code: 'BA', nom: 'Résidence El Bahia', commune: 'Bir El Djir', wilaya: 'Oran', livraison: '2029-03', avancement: 14, prixM2: 168000,
          blocs: [{ nom: 'C', batiments: [{ nom: 'C1', etages: 12, parEtage: 4, cages: 1 }, { nom: 'C2', etages: 12, parEtage: 4, cages: 1 }] }] }
      ],
      lots: [], prospects: [], reservations: [], articles: [], journal: [],
      templates: [
        { id: 't1', nom: 'Premier contact', texte: 'Bonjour {prenom}, merci pour votre intérêt pour {residence}. Je suis {commercial}, votre conseiller chez Deriche Promotion. Quand pouvons-nous vous appeler ?' },
        { id: 't2', nom: 'Proposition de visite', texte: 'Bonjour {prenom}, je vous propose une visite de {residence} (bureau de vente ou chantier). Êtes-vous disponible cette semaine ?' },
        { id: 't3', nom: 'Envoi d\'un lot', texte: 'Bonjour {prenom}, voici un {type} qui correspond à votre demande : lot {lot}, {surface} m², {prix}. Je peux le bloquer pour vous {duree} heures.' },
        { id: 't4', nom: 'Rappel d\'échéance', texte: 'Bonjour {prenom}, nous vous rappelons l\'échéance « {echeance} » de {montant} prévue le {date} pour le lot {lot}. Merci.' },
        { id: 't5', nom: 'Relance impayé', texte: 'Bonjour {prenom}, sauf erreur, l\'échéance « {echeance} » du {date} reste due : {montant}. Merci de nous contacter pour régulariser.' }
      ]
    };
    S.residences.forEach(function (r) { S.lots = S.lots.concat(genLots(r, rnd)); });

    var prenoms = ['Karim', 'Yasmine', 'Mohamed', 'Amel', 'Sofiane', 'Lynda', 'Rachid', 'Nesrine', 'Walid', 'Imene', 'Farid', 'Samira', 'Hichem', 'Meriem', 'Nabil', 'Sonia', 'Mourad', 'Khadidja', 'Redouane', 'Asma', 'Bilal', 'Leila', 'Omar', 'Rym', 'Djamel', 'Houda', 'Adel', 'Wafa', 'Tarek', 'Selma'];
    var noms = ['Benali', 'Haddad', 'Boudiaf', 'Mansouri', 'Belkacem', 'Cherif', 'Hamidi', 'Saadi', 'Brahimi', 'Kaci', 'Meziane', 'Rahmani', 'Zerrouki', 'Amrani', 'Bouzid', 'Ferhat', 'Ouali', 'Taleb', 'Larbi', 'Djebbar'];
    var wilayas = ['Alger', 'Alger', 'Alger', 'Blida', 'Tipaza', 'Boumerdès', 'Oran', 'Oran', 'Tizi Ouzou', 'Sétif'];
    var pays = ['France', 'France', 'Canada', 'Émirats arabes unis', 'Belgique'];
    var notes = {
      Appel: ['Intéressé par un F3 étage moyen, rappeler après le week-end.', 'Demande les modalités de paiement échelonné.', 'Pas joignable, message laissé.', 'Veut comparer avec un autre promoteur.', 'Confirme son budget, attend l\'accord de la banque.'],
      WhatsApp: ['Plans 2D envoyés.', 'Lien de la visite 360° envoyé.', 'Photos du chantier envoyées.', 'A demandé le prix du parking.'],
      Visite: ['Visite du bureau de vente avec son épouse.', 'Visite du chantier, très satisfait de l\'avancement.', 'Visite de l\'appartement témoin.'],
      'E-mail': ['Simulation d\'échéancier envoyée.', 'Documents demandés pour le dossier.'],
      Note: ['Client sérieux, apport disponible.', 'Préfère un étage élevé avec vue mer.']
    };
    var comIds = ['u2', 'u3', 'u4'];
    var nameIdx = 0;
    function person(stage, creeLe) {
      var diaspora = rnd() < 0.18;
      var p = {
        id: uid('P'), nom: prenoms[nameIdx % prenoms.length] + ' ' + noms[(nameIdx * 7 + 3) % noms.length],
        tel: diaspora ? '+33 6 ' + between(10, 99) + ' ' + between(10, 99) + ' ' + between(10, 99) + ' ' + between(10, 99) : '0' + pick(['5', '6', '7']) + between(10, 99) + ' ' + between(10, 99) + ' ' + between(10, 99) + ' ' + between(10, 99),
        email: '', wilaya: diaspora ? pick(pays) : pick(wilayas), diaspora: diaspora, source: pick(SOURCES),
        budget: between(12, 32) * 1000000, financement: pick(['comptant', 'echelonne', 'echelonne', 'credit']), typeSouhaite: pick(['F2', 'F3', 'F3', 'F4', 'F4', 'F5']),
        etape: stage, etapeMax: STAGE_IDX[stage] === 7 ? between(0, 3) : STAGE_IDX[stage], commercial: pick(comIds),
        relance: null, creeLe: creeLe, interactions: [], perduRaison: ''
      };
      nameIdx++;
      var nb = stage === 'nouveau' ? 0 : between(1, 4);
      for (var i = 0; i < nb; i++) {
        var canal = i === 1 && STAGE_IDX[p.etapeMax] >= 2 ? 'Visite' : pick(['Appel', 'Appel', 'WhatsApp', 'E-mail', 'Note']);
        var d = addDays(creeLe, Math.min(daysBetween(creeLe, T), 2 + i * between(2, 9)));
        p.interactions.push({ id: uid('I'), date: d, canal: canal, note: pick(notes[canal]), auteur: p.commercial });
      }
      if (p.etapeMax >= 2 && !p.interactions.some(function (x) { return x.canal === 'Visite'; })) {
        p.interactions.push({ id: uid('I'), date: addDays(creeLe, Math.min(daysBetween(creeLe, T), 6)), canal: 'Visite', note: pick(notes.Visite), auteur: p.commercial });
      }
      p.interactions.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      return p;
    }

    // Ventes, réservations et options sur les lots
    var optionCount = 0;
    S.lots.forEach(function (lot) {
      var r = rnd();
      var t = lot.res === 'R1' ? [0.42, 0.50, 0.53] : [0.18, 0.25, 0.28];
      var kind = r < t[0] ? 'vendu' : r < t[1] ? 'reserve' : r < t[2] && optionCount < 6 ? 'option' : null;
      if (!kind) return;
      var dateRes = kind === 'vendu' ? addDays(T, -between(40, lot.res === 'R1' ? 560 : 300)) : kind === 'reserve' ? addDays(T, -between(4, 60)) : addDays(T, -between(0, 2));
      var statut = kind === 'vendu' ? pick(['contrat', 'signe', 'signe', 'signe', 'notarie', 'notarie']) : kind;
      var stage = { contrat: 'contrat', signe: 'signe', notarie: 'signe', reserve: 'reserve', option: 'negociation' }[statut];
      var p = person(stage, addDays(dateRes, -between(10, 60)));
      p.typeSouhaite = lot.type;
      p.budget = Math.ceil(lot.prix / 1e6) * 1e6;
      S.prospects.push(p);
      var prixConvenu = Math.round(lot.prix * (1 - between(0, 3) / 100) / 10000) * 10000;
      var resa = {
        id: uid('V'), lot: lot.id, prospect: p.id, date: dateRes, statut: statut, prix: prixConvenu, financement: p.financement,
        expire: null, echeances: [], historique: [{ t: parseD(dateRes).getTime(), texte: kind === 'option' ? 'Option posée' : 'Réservation enregistrée' }]
      };
      if (kind === 'option') {
        var h = [-2, 5, 20, 40, 55, 66][optionCount];
        resa.expire = Date.now() + h * 3600e3;
        optionCount++;
      } else {
        resa.echeances = genEcheances(prixConvenu, dateRes, p.financement);
        resa.echeances.forEach(function (e) {
          if (e.date > T) return;
          var x = rnd();
          if (x < 0.86) {
            var dp = addDays(e.date, between(0, 12)); if (dp > T) dp = T;
            e.payments.push({ id: uid('Q'), date: dp, montant: e.montant, mode: pick(MODES), recu: S.recu++ });
          } else if (x < 0.92) {
            e.payments.push({ id: uid('Q'), date: e.date, montant: Math.round(e.montant / 2000) * 1000, mode: pick(MODES), recu: S.recu++ });
          }
        });
        if (statut !== 'reserve') resa.historique.push({ t: parseD(addDays(dateRes, 20)).getTime(), texte: 'Contrat généré et envoyé' });
        if (statut === 'signe' || statut === 'notarie') resa.historique.push({ t: parseD(addDays(dateRes, 35)).getTime(), texte: 'Contrat signé' });
        if (statut === 'notarie') resa.historique.push({ t: parseD(addDays(dateRes, 70)).getTime(), texte: 'Acte notarié' });
      }
      lot.statut = { option: 'option', reserve: 'reserve', contrat: 'vendu', signe: 'vendu', notarie: 'vendu' }[statut];
      S.reservations.push(resa);
    });

    // Prospects en cours dans le pipeline
    var plan = [['nouveau', 9], ['rappeler', 9], ['visite', 7], ['negociation', 6], ['perdu', 6]];
    plan.forEach(function (pl) {
      for (var i = 0; i < pl[1]; i++) {
        var p = person(pl[0], addDays(T, -between(0, pl[0] === 'nouveau' ? 3 : 70)));
        if (pl[0] !== 'perdu' && pl[0] !== 'nouveau') p.relance = addDays(T, between(-4, 9));
        if (pl[0] === 'nouveau') p.relance = T;
        if (pl[0] === 'perdu') p.perduRaison = pick(['Budget insuffisant', 'A acheté ailleurs', 'Projet reporté', 'Ne répond plus']);
        S.prospects.push(p);
      }
    });
    // Promesses et relances déjà faites sur quelques impayés
    var k = 0;
    S.reservations.forEach(function (r) {
      r.echeances.forEach(function (e) {
        if (e.date < T && resteOf(e) > 0) {
          if (k % 3 === 0) e.relances.push(Date.now() - between(2, 15) * 864e5);
          if (k % 4 === 1) e.promesse = { date: addDays(T, between(-3, 12)), note: 'Promet de payer après réception de son salaire.' };
          k++;
        }
      });
    });

    S.articles = [
      { id: uid('A'), titre: 'Avancement du chantier Les Oliviers : gros œuvre du bloc A terminé', type: 'Avancement de chantier', res: 'R1', statut: 'publie', date: addDays(T, -12) },
      { id: uid('A'), titre: 'Acheter sur plan en Algérie : les 5 étapes et la garantie FGCMPI', type: 'Article conseil', res: '', statut: 'publie', date: addDays(T, -30) },
      { id: uid('A'), titre: 'Diaspora : acheter à distance avec une procuration consulaire', type: 'Article conseil', res: '', statut: 'brouillon', date: addDays(T, -2) },
      { id: uid('A'), titre: 'Témoignage : la famille Haddad reçoit ses clés', type: 'Témoignage', res: 'R1', statut: 'publie', date: addDays(T, -45) },
      { id: uid('A'), titre: 'Offre de lancement El Bahia : prix premiers acheteurs sur 10 lots', type: 'Bannière', res: 'R2', statut: 'publie', date: addDays(T, -20) }
    ];
    S.journal.push({ t: Date.now() - 3600e3, user: 'u1', texte: 'Démonstration initialisée avec ' + S.lots.length + ' lots et ' + S.prospects.length + ' prospects.' });
    return S;
  }

  // ---------- Règles de gestion ----------
  function paidOf(e) { return sum(e.payments, function (p) { return p.montant; }); }
  function resteOf(e) { return Math.max(0, e.montant - paidOf(e)); }
  function echStatus(e) {
    if (resteOf(e) <= 0) return 'paye';
    if (e.date < today()) return 'retard';
    return paidOf(e) > 0 ? 'partiel' : 'avenir';
  }
  function resPaid(r) { return sum(r.echeances, paidOf); }
  function resDue(r) { return sum(r.echeances.filter(function (e) { return e.date < today(); }), resteOf); }
  function isVente(r) { return r.statut !== 'annule' && r.statut !== 'option'; }
  function lotStatusFor(statut) { return { option: 'option', reserve: 'reserve', contrat: 'vendu', signe: 'vendu', notarie: 'vendu', annule: 'disponible' }[statut]; }
  function activeResForLot(lotId) {
    for (var i = 0; i < S.reservations.length; i++) { var r = S.reservations[i]; if (r.lot === lotId && r.statut !== 'annule') return r; }
    return null;
  }
  function activeResForProspect(pid) { return S.reservations.filter(function (r) { return r.prospect === pid && r.statut !== 'annule'; }); }
  function setStage(p, stage) {
    if (p.etape === stage) return;
    p.etape = stage;
    if (STAGE_IDX[stage] < 7) p.etapeMax = Math.max(p.etapeMax || 0, STAGE_IDX[stage]);
  }

  function visibleProspects() {
    var u = me();
    return u.role === 'commercial' ? S.prospects.filter(function (p) { return p.commercial === u.id; }) : S.prospects;
  }
  function visibleReservations() {
    var u = me();
    if (u.role !== 'commercial') return S.reservations;
    return S.reservations.filter(function (r) { var p = prospectOf(r.prospect); return p && p.commercial === u.id; });
  }
  function can(mod) {
    for (var i = 0; i < MODULES.length; i++) if (MODULES[i][0] === mod) return MODULES[i][2].indexOf(me().role) >= 0;
    return false;
  }
  function canEditMoney() { return me().role === 'directeur' || me().role === 'comptable'; }
  function canSell() { return me().role === 'directeur' || me().role === 'commercial'; }

  function nextCommercial() {
    var list = commerciaux();
    if (!list.length) return me().id;
    var open = {};
    list.forEach(function (u) { open[u.id] = 0; });
    S.prospects.forEach(function (p) { if (open[p.commercial] !== undefined && STAGE_IDX[p.etape] < 4) open[p.commercial]++; });
    list.sort(function (a, b) { return open[a.id] - open[b.id]; });
    return list[0].id;
  }

  function expireOptions() {
    var now = Date.now(), changed = false;
    S.reservations.forEach(function (r) {
      if (r.statut === 'option' && r.expire && r.expire < now) {
        r.statut = 'annule';
        r.historique.push({ t: now, texte: 'Option expirée : lot libéré automatiquement' });
        var lot = lotOf(r.lot); if (lot) lot.statut = 'disponible';
        var p = prospectOf(r.prospect); if (p && STAGE_IDX[p.etape] <= 4) p.etape = 'rappeler';
        S.journal.unshift({ t: now, user: 'systeme', texte: 'Option expirée sur le lot ' + (lot ? lot.ref : r.lot) + ' : le lot est de nouveau disponible.' });
        changed = true;
      }
    });
    if (changed) save();
    return changed;
  }

  function createOption(lotId, pid, heures) {
    var lot = lotOf(lotId), p = prospectOf(pid);
    if (!lot || !p) return null;
    if (lot.statut !== 'disponible' || activeResForLot(lotId)) { toast('Ce lot n\'est plus disponible : il ne peut pas être bloqué deux fois.'); return null; }
    var h = Number(heures) || S.settings.optionHeures;
    var r = { id: uid('V'), lot: lotId, prospect: pid, date: today(), statut: 'option', prix: lot.prix, financement: p.financement, expire: Date.now() + h * 3600e3, echeances: [], historique: [{ t: Date.now(), texte: 'Option posée pour ' + h + ' h par ' + me().nom }] };
    S.reservations.push(r);
    lot.statut = 'option';
    if (STAGE_IDX[p.etape] < 3 || p.etape === 'perdu') setStage(p, 'negociation');
    log('Option de ' + h + ' h posée sur le lot ' + lot.ref + ' pour ' + p.nom + '.');
    return r;
  }

  function setResStatus(r, statut, texte) {
    r.statut = statut;
    var lot = lotOf(r.lot); if (lot) lot.statut = lotStatusFor(statut);
    var p = prospectOf(r.prospect);
    if (p) {
      var st = { reserve: 'reserve', contrat: 'contrat', signe: 'signe', notarie: 'signe' }[statut];
      if (st) setStage(p, st);
    }
    r.historique.push({ t: Date.now(), texte: texte });
    log(texte + ' — lot ' + (lot ? lot.ref : '') + ', ' + (p ? p.nom : '') + '.');
  }

  // ---------- Affichage commun ----------
  var view, modalRoot;
  function tag(cls, label) { return '<span class="tag st-' + cls + '">' + esc(label) + '</span>'; }
  function lotTag(st) { return tag(st, LOT_ST[st]); }
  function resTag(st) { return tag(RES_TAG[st], RES_ST[st]); }
  function echTag(e) {
    var s = echStatus(e);
    return s === 'paye' ? tag('ok', 'Payé') : s === 'retard' ? tag('retard', 'En retard') : s === 'partiel' ? tag('option', 'Partiel') : tag('info', 'À venir');
  }
  function stageTag(st) {
    var cls = st === 'perdu' ? 'annule' : STAGE_IDX[st] >= 4 ? 'vendu' : STAGE_IDX[st] >= 2 ? 'option' : 'info';
    return tag(cls, STAGE_LABEL[st]);
  }
  function opts(list, sel, empty) {
    var h = empty !== undefined ? '<option value="">' + esc(empty) + '</option>' : '';
    list.forEach(function (o) {
      var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o;
      h += '<option value="' + esc(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + esc(l) + '</option>';
    });
    return h;
  }
  function field(label, inner, cls) { return '<label class="field' + (cls ? ' ' + cls : '') + '"><span>' + esc(label) + '</span>' + inner + '</label>'; }
  function bars(rows, fmt) {
    var max = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat([1]));
    if (!rows.length) return '<p class="muted">Aucune donnée sur la période.</p>';
    return '<div class="bars">' + rows.map(function (r) {
      return '<div class="bar"><span>' + esc(r[0]) + '</span><span class="track"><span class="fill" style="width:' + (r[1] * 100 / max).toFixed(1) + '%"></span></span><span class="val">' + esc(fmt ? fmt(r[1], r) : r[1]) + '</span></div>';
    }).join('') + '</div>';
  }
  function stackBar(counts) {
    var total = sum(Object.keys(counts).map(function (k) { return counts[k]; })) || 1;
    return '<div class="stack" role="img" aria-label="' + Object.keys(LOT_ST).map(function (k) { return LOT_ST[k] + ' ' + (counts[k] || 0); }).join(', ') + '">' +
      Object.keys(LOT_ST).map(function (k) { return '<span class="c-' + k + '" style="width:' + ((counts[k] || 0) * 100 / total) + '%"></span>'; }).join('') + '</div>' +
      '<div class="legend">' + Object.keys(LOT_ST).map(function (k) { return '<span><i class="c-' + k + '"></i>' + LOT_ST[k] + ' ' + (counts[k] || 0) + '</span>'; }).join('') + '</div>';
  }
  function countBy(list, f) { var o = {}; list.forEach(function (x) { var k = f(x); o[k] = (o[k] || 0) + 1; }); return o; }
  function table(head, rows, opt) {
    opt = opt || {};
    if (!rows.length) return '<div class="tbl-wrap"><div class="empty">' + esc(opt.empty || 'Aucun résultat.') + '</div></div>';
    return '<div class="tbl-wrap"' + (opt.max ? ' style="max-height:' + opt.max + 'px"' : '') + '><table class="tbl"><thead><tr>' +
      head.map(function (h) { var num = h.charAt(0) === '#'; return '<th' + (num ? ' class="num"' : '') + '>' + esc(num ? h.slice(1) : h) + '</th>'; }).join('') +
      '</tr></thead><tbody>' + rows.join('') + '</tbody>' + (opt.foot || '') + '</table></div>';
  }
  function head(title, sub, actions) {
    return '<div class="head"><div><h1>' + esc(title) + '</h1>' + (sub ? '<p class="muted">' + sub + '</p>' : '') + '</div><div class="row">' + (actions || '') + '</div></div>';
  }
  function timeLeft(ts) {
    var ms = ts - Date.now();
    if (ms <= 0) return 'expirée';
    var h = Math.floor(ms / 3600e3), m = Math.floor((ms % 3600e3) / 60e3);
    return h >= 24 ? Math.floor(h / 24) + ' j ' + (h % 24) + ' h' : h + ' h ' + pad(m);
  }

  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3200);
  }
  function openModal(html, wide) {
    modalRoot.innerHTML = '<div class="modal-bg" data-act="closeBg"><div class="modal' + (wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div></div>';
    var f = modalRoot.querySelector('input:not([type=hidden]),select,textarea,button');
    if (f) f.focus();
  }
  function closeModal() { modalRoot.innerHTML = ''; }
  function modalHead(title) { return '<div class="spread"><h2>' + esc(title) + '</h2><button type="button" class="btn sm" data-act="close">Fermer</button></div>'; }

  function downloadCSV(name, rows) {
    var csv = rows.map(function (r) {
      return r.map(function (c) { var s = String(c === null || c === undefined ? '' : c); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';');
    }).join('\r\n');
    var blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name + '-' + today() + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    log('Export « ' + name + ' » (' + (rows.length - 1) + ' lignes).'); save();
  }

  function printDoc(title, body) {
    var w = window.open('', '_blank');
    if (!w) { toast('Autorisez l\'ouverture de fenêtres pour imprimer.'); return; }
    w.document.write('<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' +
      'body{font-family:Inter,Arial,sans-serif;color:#111;max-width:760px;margin:30px auto;padding:0 24px;font-size:14px;line-height:1.55}' +
      'header{display:flex;align-items:center;gap:14px;border-bottom:2px solid #C9A24A;padding-bottom:12px;margin-bottom:20px}header img{width:56px;height:56px;object-fit:cover;border-radius:10px}' +
      'h1{font-size:20px;margin:18px 0 8px}h2{font-size:15px;margin:18px 0 6px}table{border-collapse:collapse;width:100%;margin:8px 0}td,th{border:1px solid #DDD;padding:6px 8px;text-align:left}td.n,th.n{text-align:right}' +
      '.sig{display:flex;justify-content:space-between;margin-top:50px}.sig div{width:45%;border-top:1px solid #999;padding-top:6px;font-size:12px}.muted{color:#666;font-size:12px}' +
      '@media print{button{display:none}}</style></head><body><header><img src="' + new URL('logo.jpg', location.href).href + '" alt=""><div><b>Deriche Promotion</b><br><span class="muted">[Adresse du siège] · RC [numéro] · Agrément promoteur [numéro]</span></div></header>' +
      body + '<p style="margin-top:30px"><button onclick="window.print()">Imprimer</button></p></body></html>');
    w.document.close();
    setTimeout(function () { try { w.print(); } catch (e) {} }, 400);
  }

  // ---------- Navigation ----------
  function route() {
    var h = (location.hash || '#/tableau').replace(/^#\/?/, '').split('/');
    return { name: h[0] || 'tableau', arg: h[1] ? decodeURIComponent(h[1]) : '' };
  }
  function renderNav(r) {
    var active = DETAIL_ROUTES[r.name] || r.name;
    var badges = {
      pipeline: visibleProspects().filter(function (p) { return p.etape === 'nouveau'; }).length,
      recouvrement: impayes().length,
      reservations: visibleReservations().filter(function (x) { return x.statut === 'option' && x.expire - Date.now() < S.settings.alerteHeures * 3600e3; }).length
    };
    document.getElementById('nav').innerHTML = MODULES.filter(function (m) { return can(m[0]); }).map(function (m) {
      var b = badges[m[0]];
      return '<a href="#/' + m[0] + '"' + (active === m[0] ? ' class="on" aria-current="page"' : '') + '><span>' + esc(m[1]) + '</span>' + (b ? '<span class="badge">' + b + '</span>' : '') + '</a>';
    }).join('');
    document.getElementById('userSel').innerHTML = S.users.filter(function (u) { return u.actif !== false; }).map(function (u) {
      return '<option value="' + u.id + '"' + (u.id === me().id ? ' selected' : '') + '>' + esc(u.nom + ' — ' + ROLES[u.role]) + '</option>';
    }).join('');
  }

  var VIEWS = {};
  function render() {
    var r = route();
    var mod = DETAIL_ROUTES[r.name] || r.name;
    if (!VIEWS[r.name] || !can(mod)) { location.hash = '#/tableau'; return; }
    var act = document.activeElement, focusId = act && act.id, caret = null;
    try { caret = act && act.selectionStart; } catch (e) {}
    renderNav(r);
    var html = VIEWS[r.name](r.arg);
    view.innerHTML = html;
    var title = view.querySelector('h1');
    document.getElementById('pageTitle').textContent = title ? title.textContent : '';
    document.title = (title ? title.textContent + ' · ' : '') + 'Back-office · Deriche Promotion';
    if (focusId) {
      var el = document.getElementById(focusId);
      if (el) { el.focus(); try { if (caret !== null) el.setSelectionRange(caret, caret); } catch (e) {} }
    }
  }

  // ---------- 1. Tableau de bord ----------
  function impayes() {
    var out = [], T = today();
    visibleReservations().forEach(function (r) {
      if (r.statut === 'annule') return;
      r.echeances.forEach(function (e) { if (e.date < T && resteOf(e) > 0) out.push({ r: r, e: e }); });
    });
    return out;
  }
  function inPeriod(d) {
    var T = today();
    if (ui.dashPer === 'mois') return d.slice(0, 7) === T.slice(0, 7);
    if (ui.dashPer === 'trimestre') return d >= addMonths(T, -3);
    if (ui.dashPer === 'annee') return d.slice(0, 4) === T.slice(0, 4);
    return true;
  }
  VIEWS.tableau = function () {
    var u = me(), T = today();
    var lots = S.lots.filter(function (l) { return !ui.dashRes || l.res === ui.dashRes; });
    var lotSet = {}; lots.forEach(function (l) { lotSet[l.id] = l; });
    var resas = visibleReservations().filter(function (r) { return lotSet[r.lot]; });
    var ventes = resas.filter(isVente);
    var ventesP = ventes.filter(function (r) { return inPeriod(r.date); });
    var counts = countBy(lots, function (l) { return l.statut; });
    var vendu = sum(ventes, function (r) { return r.prix; });
    var encaisse = sum(ventes, resPaid);
    var impayeTotal = sum(ventes, resDue);
    var prospects = visibleProspects();
    var perLabel = { mois: 'ce mois', trimestre: 'sur 3 mois', annee: 'cette année', tout: 'depuis le début' }[ui.dashPer];

    var h = head('Tableau de bord', 'Bonjour ' + esc(u.nom) + ' · ' + new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + (u.role === 'commercial' ? ' · vos chiffres uniquement' : ''),
      '<label class="field"><span>Résidence</span><select data-ui="dashRes" style="width:auto">' + opts(S.residences.map(function (r) { return [r.id, r.nom]; }), ui.dashRes, 'Toutes les résidences') + '</select></label>' +
      '<label class="field"><span>Période des ventes</span><select data-ui="dashPer" style="width:auto">' + opts([['mois', 'Ce mois'], ['trimestre', '3 derniers mois'], ['annee', 'Cette année'], ['tout', 'Tout']], ui.dashPer) + '</select></label>');

    h += '<div class="grid g4">' +
      kpi('Lots disponibles', counts.disponible || 0, 'sur ' + lots.length + ' lots') +
      kpi('Ventes ' + perLabel, ventesP.length, mda(sum(ventesP, function (r) { return r.prix; }))) +
      kpi('Encaissé', mda(encaisse), pct(encaisse, vendu) + ' du montant vendu') +
      kpi('Impayés', mda(impayeTotal), impayes().filter(function (x) { return lotSet[x.r.lot]; }).length + ' échéances en retard', impayeTotal > 0) +
      '</div>';

    h += '<div class="grid g2"><section class="card"><h2>Stock des lots</h2>' + stackBar(counts) +
      '<div style="margin-top:16px">' + S.residences.filter(function (r) { return !ui.dashRes || r.id === ui.dashRes; }).map(function (r) {
        var c = countBy(S.lots.filter(function (l) { return l.res === r.id; }), function (l) { return l.statut; });
        var tot = sum(Object.keys(c).map(function (k) { return c[k]; }));
        return '<div class="spread small" style="padding:6px 0;border-top:1px solid #F1EFEA"><span><b>' + esc(r.nom) + '</b> · ' + tot + ' lots</span><span>' + (c.disponible || 0) + ' disp. · ' + (c.option || 0) + ' opt. · ' + (c.reserve || 0) + ' rés. · ' + (c.vendu || 0) + ' vendus</span></div>';
      }).join('') + '</div></section>';

    h += '<section class="card"><h2>Argent</h2><dl class="facts">' +
      fact('Montant vendu', money(vendu)) + fact('Encaissé', money(encaisse)) +
      fact('Reste à encaisser', money(vendu - encaisse)) + fact('Dont impayés (échus)', money(impayeTotal)) +
      fact('À encaisser sous 30 jours', money(sum(ventes, function (r) { return sum(r.echeances.filter(function (e) { return e.date >= T && e.date <= addDays(T, 30); }), resteOf); }))) +
      fact('Encaissé ce mois', money(sum(ventes, function (r) { return sum(r.echeances, function (e) { return sum(e.payments.filter(function (p) { return p.date.slice(0, 7) === T.slice(0, 7); }), function (p) { return p.montant; }); }); }))) +
      '</dl></section></div>';

    // Alertes
    var alerts = [];
    resas.filter(function (r) { return r.statut === 'option'; }).sort(function (a, b) { return a.expire - b.expire; }).forEach(function (r) {
      var lot = lotOf(r.lot), p = prospectOf(r.prospect);
      var soon = r.expire - Date.now() < S.settings.alerteHeures * 3600e3;
      alerts.push('<div class="alert' + (soon ? ' warn' : '') + '"><span>Option sur <b>' + esc(lot.ref) + '</b> pour ' + esc(p.nom) + ' : expire dans ' + timeLeft(r.expire) + '</span><a class="btn sm" href="#/reservation/' + r.id + '">Ouvrir</a></div>');
    });
    var aRelancer = prospects.filter(function (p) { return p.relance && p.relance <= T && p.etape !== 'perdu' && STAGE_IDX[p.etape] < 6; });
    if (aRelancer.length) alerts.push('<div class="alert warn"><span><b>' + aRelancer.length + '</b> prospects à relancer aujourd\'hui ou en retard</span><a class="btn sm" href="#/prospects">Voir</a></div>');
    var nouveaux = prospects.filter(function (p) { return p.etape === 'nouveau'; });
    if (nouveaux.length) alerts.push('<div class="alert"><span><b>' + nouveaux.length + '</b> demandes non traitées (étape Nouveau)</span><a class="btn sm" href="#/pipeline">Traiter</a></div>');
    var imp = impayes();
    if (imp.length && can('recouvrement')) alerts.push('<div class="alert bad"><span><b>' + imp.length + '</b> échéances impayées pour ' + money(sum(imp, function (x) { return resteOf(x.e); })) + '</span><a class="btn sm" href="#/recouvrement">Recouvrer</a></div>');
    var bientot = [];
    resas.forEach(function (r) { if (r.statut !== 'annule') r.echeances.forEach(function (e) { if (e.date >= T && e.date <= addDays(T, S.settings.alerteEcheanceJours) && resteOf(e) > 0) bientot.push(e); }); });
    if (bientot.length && can('recouvrement')) alerts.push('<div class="alert"><span><b>' + bientot.length + '</b> échéances arrivent dans les ' + S.settings.alerteEcheanceJours + ' prochains jours</span><a class="btn sm" href="#/recouvrement">Prévenir</a></div>');

    h += '<div class="grid g2"><section class="card"><h2>À faire</h2><div class="alerts">' + (alerts.join('') || '<p class="muted">Rien d\'urgent.</p>') + '</div></section>';

    // Entonnoir
    var reached = STAGES.slice(0, 7).map(function (s, i) { return [s[1], prospects.filter(function (p) { return (p.etapeMax || 0) >= i; }).length]; });
    h += '<section class="card"><h2>Taux de conversion par étape</h2>' + bars(reached, function (v, row) {
      var i = reached.indexOf(row); return v + (i > 0 ? ' · ' + pct(v, reached[i - 1][1]) : '');
    }) + '<p class="small muted" style="margin-top:8px">Nombre de prospects arrivés au moins à chaque étape, et part de ceux de l\'étape précédente.</p></section></div>';

    // Répartition des ventes
    var parCom = {}, parBat = {}, parType = {};
    ventesP.forEach(function (r) {
      var lot = lotOf(r.lot), p = prospectOf(r.prospect);
      var c = userName(p.commercial);
      parCom[c] = (parCom[c] || 0) + r.prix;
      var b = resOf(lot.res).code + ' · bât. ' + lot.bat; parBat[b] = (parBat[b] || 0) + 1;
      parType[lot.type] = (parType[lot.type] || 0) + 1;
    });
    var toRows = function (o) { return Object.keys(o).sort().map(function (k) { return [k, o[k]]; }); };
    h += '<div class="grid g3"><section class="card"><h2>Ventes par commercial</h2>' + bars(toRows(parCom), mda) + '</section>' +
      '<section class="card"><h2>Ventes par bâtiment</h2>' + bars(toRows(parBat)) + '</section>' +
      '<section class="card"><h2>Ventes par type</h2>' + bars(toRows(parType)) + '</section></div>';

    // Sources
    var srcRows = SOURCES.map(function (s) {
      var ps = prospects.filter(function (p) { return p.source === s; });
      var v = ps.filter(function (p) { return activeResForProspect(p.id).some(isVente); }).length;
      return '<tr><td>' + esc(s) + '</td><td class="num">' + ps.length + '</td><td class="num">' + v + '</td><td class="num">' + pct(v, ps.length) + '</td></tr>';
    });
    h += '<div class="grid g2"><section class="card"><h2>Prospects et ventes par source</h2>' + table(['Source', '#Prospects', '#Ventes', '#Conversion'], srcRows) + '</section>';

    // Performance par commercial
    var perf = commerciaux().filter(function (c) { return u.role !== 'commercial' || c.id === u.id; }).map(function (c) {
      var ps = S.prospects.filter(function (p) { return p.commercial === c.id; });
      var vis = sum(ps, function (p) { return p.interactions.filter(function (i) { return i.canal === 'Visite'; }).length; });
      var vs = S.reservations.filter(function (r) { var p = prospectOf(r.prospect); return p.commercial === c.id && isVente(r) && inPeriod(r.date) && lotSet[r.lot]; });
      return '<tr><td>' + esc(c.nom) + '</td><td class="num">' + ps.filter(function (p) { return p.etape !== 'perdu' && STAGE_IDX[p.etape] < 4; }).length + '</td><td class="num">' + vis + '</td><td class="num">' + vs.length + '</td><td class="num">' + mda(sum(vs, function (r) { return r.prix; })) + '</td><td class="num">' + pct(ps.filter(function (p) { return STAGE_IDX[p.etapeMax] >= 4 || p.etapeMax >= 4; }).length, ps.length) + '</td></tr>';
    });
    h += '<section class="card"><h2>Performance des commerciaux (' + perLabel + ')</h2>' + table(['Commercial', '#En cours', '#Visites', '#Ventes', '#Montant', '#Conversion'], perf) + '</section></div>';
    return h;
  };
  function kpi(l, v, s, bad) { return '<div class="card kpi"><span class="l">' + esc(l) + '</span><span class="v"' + (bad ? ' style="color:#A3231B"' : '') + '>' + esc(v) + '</span><span class="s">' + esc(s) + '</span></div>'; }
  function fact(l, v) { return '<div><dt>' + esc(l) + '</dt><dd>' + v + '</dd></div>'; }

  // ---------- 2. Projets ----------
  VIEWS.projets = function () {
    var h = head('Projets', 'Résidence → bloc → bâtiment → cage → étage → appartement. Sans limite de nombre de logements.', '<button class="btn dark" data-act="newResidence">Nouvelle résidence</button>');
    S.residences.forEach(function (r) {
      var lots = S.lots.filter(function (l) { return l.res === r.id; });
      var c = countBy(lots, function (l) { return l.statut; });
      var rows = [];
      r.blocs.forEach(function (b) {
        b.batiments.forEach(function (bat) {
          var bl = lots.filter(function (l) { return l.bat === bat.nom; });
          var cb = countBy(bl, function (l) { return l.statut; });
          rows.push('<tr><td>Bloc ' + esc(b.nom) + '</td><td>Bâtiment ' + esc(bat.nom) + '</td><td class="num">' + (bat.cages || 1) + '</td><td class="num">' + bat.etages + '</td><td class="num">' + bl.length + '</td><td class="num">' + (cb.disponible || 0) + '</td><td class="num">' + (cb.vendu || 0) + '</td><td><a class="btn sm" href="#/lots" data-act="planOf" data-res="' + r.id + '">Plan</a></td></tr>');
        });
      });
      var editable = me().role === 'directeur' || me().role === 'redacteur';
      h += '<section class="card"><div class="spread"><div><h2>' + esc(r.nom) + '</h2><p class="muted small" style="margin:4px 0 0">' + esc(r.commune + ', ' + r.wilaya) + ' · livraison prévue ' + esc(r.livraison) + ' · ' + lots.length + ' lots · prix de base ' + money(r.prixM2) + ' / m²</p></div>' +
        '<div class="field" style="min-width:240px"><span>Avancement du chantier : <b id="av-' + r.id + '">' + r.avancement + ' %</b></span><input type="range" min="0" max="100" step="1" value="' + r.avancement + '" data-change="avancement" data-res="' + r.id + '"' + (editable ? '' : ' disabled') + ' aria-label="Avancement du chantier de ' + esc(r.nom) + '"></div></div>' +
        '<div style="margin:14px 0">' + stackBar(c) + '</div>' +
        table(['Bloc', 'Bâtiment', '#Cages', '#Étages', '#Lots', '#Disponibles', '#Vendus', ''], rows) + '</section>';
    });
    return h;
  };

  // ---------- 3. Lots ----------
  function filteredLots() {
    var f = ui.lotF;
    return S.lots.filter(function (l) {
      if (f.res && l.res !== f.res) return false;
      if (f.bloc && l.bloc !== f.bloc) return false;
      if (f.bat && l.bat !== f.bat) return false;
      if (f.type && l.type !== f.type) return false;
      if (f.statut && l.statut !== f.statut) return false;
      if (f.orient && l.orientation !== f.orient) return false;
      if (f.etageMin !== '' && l.etage < Number(f.etageMin)) return false;
      if (f.etageMax !== '' && l.etage > Number(f.etageMax)) return false;
      if (f.prixMax && l.prix > Number(f.prixMax) * 1e6) return false;
      if (f.surfMin && l.surface < Number(f.surfMin)) return false;
      if (f.q && l.ref.toLowerCase().indexOf(f.q.toLowerCase()) < 0) return false;
      return true;
    });
  }
  VIEWS.lots = function () {
    var f = ui.lotF;
    var h = head('Lots', 'Statuts mis à jour automatiquement par les options, réservations, contrats et annulations.',
      '<div class="tabs" role="tablist"><a href="#/lots" data-act="lotMode" data-mode="tableau" class="' + (ui.lotMode === 'tableau' ? 'on' : '') + '">Tableau</a><a href="#/lots" data-act="lotMode" data-mode="plan" class="' + (ui.lotMode === 'plan' ? 'on' : '') + '">Plan des étages</a></div>');
    if (ui.lotMode === 'plan') {
      var rid = ui.planRes || S.residences[0].id, r = resOf(rid);
      h += '<div class="filters">' + field('Résidence', '<select data-ui="planRes">' + opts(S.residences.map(function (x) { return [x.id, x.nom]; }), rid) + '</select>') + '</div>';
      h += '<div class="legend">' + Object.keys(LOT_ST).map(function (k) { return '<span><i class="c-' + k + '"></i>' + LOT_ST[k] + '</span>'; }).join('') + '<span class="muted">Cliquez sur un lot pour l\'ouvrir.</span></div>';
      h += '<div class="plan">';
      r.blocs.forEach(function (b) {
        b.batiments.forEach(function (bat) {
          h += '<div class="bldg"><h3>Bloc ' + esc(b.nom) + ' · Bâtiment ' + esc(bat.nom) + '</h3>';
          for (var e = bat.etages - 1; e >= 0; e--) {
            h += '<div class="floor"><span class="lv">' + etageLabel(e) + '</span>';
            for (var n = 1; n <= bat.parEtage; n++) {
              var lot = lotOf(rid + '-' + bat.nom + '-' + e + '-' + n);
              if (lot) h += '<button type="button" class="cell" style="background:' + LOT_COLOR[lot.statut] + '" data-act="lot" data-id="' + lot.id + '" title="' + esc(lot.ref + ' · ' + lot.type + ' · ' + lot.surface + ' m² · ' + LOT_ST[lot.statut]) + '" aria-label="' + esc(lot.ref + ', ' + lot.type + ', ' + LOT_ST[lot.statut]) + '">' + lot.type + '</button>';
            }
            h += '</div>';
          }
          h += '</div>';
        });
      });
      return h + '</div>';
    }
    var res = f.res ? resOf(f.res) : null;
    var blocs = res ? res.blocs.map(function (b) { return b.nom; }) : [];
    var bats = res ? [].concat.apply([], res.blocs.filter(function (b) { return !f.bloc || b.nom === f.bloc; }).map(function (b) { return b.batiments.map(function (x) { return x.nom; }); })) : [];
    h += '<div class="card filters">' +
      field('Référence', '<input type="search" id="lotQ" data-lot="q" value="' + esc(f.q) + '" placeholder="OL-A1-302">') +
      field('Résidence', '<select id="lotRes" data-lot="res">' + opts(S.residences.map(function (r) { return [r.id, r.nom]; }), f.res, 'Toutes') + '</select>') +
      field('Bloc', '<select data-lot="bloc"' + (res ? '' : ' disabled') + '>' + opts(blocs, f.bloc, 'Tous') + '</select>') +
      field('Bâtiment', '<select data-lot="bat"' + (res ? '' : ' disabled') + '>' + opts(bats, f.bat, 'Tous') + '</select>') +
      field('Type', '<select data-lot="type">' + opts(TYPES, f.type, 'Tous') + '</select>') +
      field('Statut', '<select data-lot="statut">' + opts(Object.keys(LOT_ST).map(function (k) { return [k, LOT_ST[k]]; }), f.statut, 'Tous') + '</select>') +
      field('Étage min.', '<input type="number" id="lotEmin" min="0" data-lot="etageMin" value="' + esc(f.etageMin) + '" style="width:80px">') +
      field('Étage max.', '<input type="number" id="lotEmax" min="0" data-lot="etageMax" value="' + esc(f.etageMax) + '" style="width:80px">') +
      field('Surface min. (m²)', '<input type="number" id="lotSmin" min="0" data-lot="surfMin" value="' + esc(f.surfMin) + '" style="width:100px">') +
      field('Prix max. (M DA)', '<input type="number" id="lotPmax" min="0" step="0.5" data-lot="prixMax" value="' + esc(f.prixMax) + '" style="width:100px">') +
      field('Orientation', '<select data-lot="orient">' + opts(ORIENT, f.orient, 'Toutes') + '</select>') +
      '<button class="btn" data-act="lotReset">Effacer</button><button class="btn" data-act="exportLots">Exporter (Excel)</button></div>';
    var list = filteredLots();
    var rows = list.slice(0, 400).map(function (l) {
      return '<tr class="click" data-act="lot" data-id="' + l.id + '"><td class="mono">' + esc(l.ref) + '</td><td>' + esc(resOf(l.res).nom) + '</td><td>' + esc(l.bloc) + ' / ' + esc(l.bat) + ' / cage ' + l.cage + '</td><td class="num">' + etageLabel(l.etage) + '</td><td>' + l.type + '</td><td class="num">' + l.surface + ' m²</td><td>' + esc(l.orientation) + '</td><td class="num">' + money(l.prix) + '</td><td>' + lotTag(l.statut) + '</td></tr>';
    });
    h += '<p class="muted" style="margin:0">' + list.length + ' lots trouvés' + (list.length > 400 ? ' (400 premiers affichés)' : '') + ' · ' + list.filter(function (l) { return l.statut === 'disponible'; }).length + ' disponibles</p>';
    h += table(['Référence', 'Résidence', 'Bloc / bât. / cage', '#Étage', 'Type', '#Surface', 'Orientation', '#Prix', 'Statut'], rows, { max: 640 });
    return h;
  };

  function lotModal(id) {
    var l = lotOf(id); if (!l) return;
    var r = activeResForLot(id), res = resOf(l.res);
    var h = modalHead('Lot ' + l.ref) + '<div class="row">' + lotTag(l.statut) + '<span class="muted">' + esc(res.nom) + '</span></div>' +
      '<dl class="facts">' + fact('Type', l.type) + fact('Surface habitable', l.surface + ' m²') + fact('Bloc / bâtiment / cage', esc(l.bloc + ' / ' + l.bat + ' / ' + l.cage)) + fact('Étage', etageLabel(l.etage)) +
      fact('Orientation', esc(l.orientation)) + fact('Prix', money(l.prix)) + fact('Prix au m²', money(l.prix / l.surface)) + fact('Livraison prévue', esc(res.livraison)) + '</dl>';
    if (r) {
      var p = prospectOf(r.prospect);
      h += '<div class="alert"><span>' + resTag(r.statut) + ' ' + esc(p ? p.nom : '') + (r.statut === 'option' ? ' · expire dans ' + timeLeft(r.expire) : '') + '</span><a class="btn sm" href="#/reservation/' + r.id + '" data-act="close">Ouvrir le dossier</a></div>';
    }
    if (me().role === 'directeur') {
      h += '<form class="row" data-form="lotPrix" data-id="' + l.id + '">' + field('Modifier le prix (DA)', '<input type="number" name="prix" min="0" step="10000" value="' + l.prix + '">') + '<button class="btn" style="align-self:flex-end">Enregistrer le prix</button></form>';
    }
    if (l.statut === 'disponible' && canSell()) {
      var ps = visibleProspects().filter(function (p) { return p.etape !== 'perdu' && STAGE_IDX[p.etape] < 6; }).sort(function (a, b) { return a.nom.localeCompare(b.nom); });
      h += '<form class="card" data-form="option" data-lot="' + l.id + '"><h3 style="margin-bottom:10px">Bloquer ce lot pour un prospect</h3><div class="form">' +
        field('Prospect', '<select name="prospect" required>' + opts(ps.map(function (p) { return [p.id, p.nom + ' · ' + p.tel]; }), '', 'Choisir…') + '</select>') +
        field('Durée de l\'option (heures)', '<input type="number" name="heures" min="1" max="720" value="' + S.settings.optionHeures + '">') +
        '</div><p class="small muted">Le lot passe en « Option » pour tous les commerciaux et sur le site. Sans confirmation, il redevient disponible à la fin du délai.</p><button class="btn gold">Poser l\'option</button></form>';
    }
    openModal(h);
  }

  // ---------- 4. Pipeline ----------
  VIEWS.pipeline = function () {
    var u = me();
    var list = visibleProspects().filter(function (p) {
      if (ui.pipeCom && p.commercial !== ui.pipeCom) return false;
      if (ui.pipeQ && (p.nom + ' ' + p.tel).toLowerCase().indexOf(ui.pipeQ.toLowerCase()) < 0) return false;
      return true;
    });
    var h = head('Pipeline de vente', 'Glissez une carte d\'une colonne à l\'autre (ou changez l\'étape dans la carte). Passer en « Réservé » bloque un lot.',
      '<button class="btn dark" data-act="newProspect">Nouveau prospect</button>');
    h += '<div class="filters">' + field('Recherche', '<input type="search" id="pipeQ" data-ui="pipeQ" value="' + esc(ui.pipeQ) + '" placeholder="Nom ou téléphone">') +
      (u.role !== 'commercial' ? field('Commercial', '<select data-ui="pipeCom">' + opts(commerciaux().map(function (c) { return [c.id, c.nom]; }), ui.pipeCom, 'Tous') + '</select>') : '') + '</div>';
    var reached = STAGES.map(function (s, i) { return list.filter(function (p) { return (p.etapeMax || 0) >= i; }).length; });
    h += '<div class="kanban">';
    STAGES.forEach(function (s, i) {
      var cards = list.filter(function (p) { return p.etape === s[0]; }).sort(function (a, b) { return (a.relance || '9') < (b.relance || '9') ? -1 : 1; });
      var rate = i > 0 && i < 7 ? pct(reached[i], reached[i - 1]) + ' de l\'étape précédente' : i === 7 ? '' : '';
      h += '<div class="col" data-drop="' + s[0] + '"><div class="col-h"><span>' + esc(s[1]) + ' · ' + cards.length + '</span></div>' + (rate ? '<div class="col-h"><span class="rate">' + rate + '</span></div>' : '');
      cards.forEach(function (p) {
        var late = p.relance && p.relance < today() && STAGE_IDX[p.etape] < 4;
        h += '<div class="kcard" draggable="true" data-drag="' + p.id + '"><a href="#/prospect/' + p.id + '"><b>' + esc(p.nom) + '</b></a>' +
          '<span class="muted small">' + esc(p.typeSouhaite) + ' · ' + mda(p.budget) + ' · ' + esc(p.source) + '</span>' +
          (u.role !== 'commercial' ? '<span class="small">' + esc(userName(p.commercial)) + '</span>' : '') +
          (p.relance && STAGE_IDX[p.etape] < 6 && p.etape !== 'perdu' ? '<span class="small' + (late ? ' late' : '') + '">Relance : ' + fdate(p.relance) + '</span>' : '') +
          (p.etape === 'perdu' && p.perduRaison ? '<span class="small muted">' + esc(p.perduRaison) + '</span>' : '') +
          '<select aria-label="Étape de ' + esc(p.nom) + '" data-change="stage" data-id="' + p.id + '">' + opts(STAGES, p.etape) + '</select></div>';
      });
      h += '</div>';
    });
    return h + '</div>';
  };

  function moveStage(pid, stage) {
    var p = prospectOf(pid); if (!p || p.etape === stage) return;
    if (STAGE_IDX[stage] >= 4 && stage !== 'perdu' && !activeResForProspect(pid).length) {
      reserveFor(pid, stage);
      return;
    }
    if (stage === 'perdu') {
      openModal(modalHead('Prospect perdu : ' + p.nom) + '<form data-form="perdu" data-id="' + p.id + '">' + field('Raison', '<select name="raison">' + opts(['Budget insuffisant', 'A acheté ailleurs', 'Projet reporté', 'Ne répond plus', 'Autre']) + '</select>') + '<p></p><button class="btn dark">Confirmer</button></form>');
      return;
    }
    var old = p.etape;
    setStage(p, stage);
    log(p.nom + ' passe de « ' + STAGE_LABEL[old] + ' » à « ' + STAGE_LABEL[stage] + ' ».');
    save(); render();
  }
  function reserveFor(pid, stage) {
    var p = prospectOf(pid);
    var lots = S.lots.filter(function (l) { return l.statut === 'disponible'; }).sort(function (a, b) {
      var sa = (a.type === p.typeSouhaite ? 0 : 1) * 1e12 + Math.abs(a.prix - p.budget), sb = (b.type === p.typeSouhaite ? 0 : 1) * 1e12 + Math.abs(b.prix - p.budget);
      return sa - sb;
    }).slice(0, 60);
    openModal(modalHead('Bloquer un lot pour ' + p.nom) + '<p class="muted" style="margin:0">Pour passer en « ' + esc(STAGE_LABEL[stage]) + ' », ' + esc(p.nom) + ' doit avoir un lot. Lots disponibles les plus proches de sa demande (' + esc(p.typeSouhaite) + ', ' + mda(p.budget) + ') :</p>' +
      '<form data-form="option" data-prospect="' + p.id + '"><div class="form">' + field('Lot', '<select name="lot" required>' + opts(lots.map(function (l) { return [l.id, l.ref + ' · ' + l.type + ' · ' + l.surface + ' m² · ' + mda(l.prix)]; })) + '</select>', 'full') +
      field('Durée de l\'option (heures)', '<input type="number" name="heures" min="1" value="' + S.settings.optionHeures + '">') + '</div><p></p><button class="btn gold">Poser l\'option</button></form>');
  }

  // ---------- 5. Prospects et clients ----------
  function filteredProspects() {
    var f = ui.prospF;
    return visibleProspects().filter(function (p) {
      if (f.etape && p.etape !== f.etape) return false;
      if (f.source && p.source !== f.source) return false;
      if (f.com && p.commercial !== f.com) return false;
      if (f.q && (p.nom + ' ' + p.tel + ' ' + p.wilaya).toLowerCase().indexOf(f.q.toLowerCase()) < 0) return false;
      return true;
    }).sort(function (a, b) { return a.creeLe < b.creeLe ? 1 : -1; });
  }
  VIEWS.prospects = function () {
    var f = ui.prospF, u = me();
    var h = head('Prospects et clients', u.role === 'commercial' ? 'Vous voyez uniquement vos prospects.' : 'Tous les prospects et acquéreurs, avec leur historique.',
      (canSell() ? '<button class="btn dark" data-act="newProspect">Nouveau prospect</button><button class="btn" data-act="importProspects">Importer (Excel / CSV)</button>' : '') + '<button class="btn" data-act="exportProspects">Exporter</button>');
    h += '<div class="card filters">' + field('Recherche', '<input type="search" id="pQ" data-pf="q" value="' + esc(f.q) + '" placeholder="Nom, téléphone, wilaya">') +
      field('Étape', '<select data-pf="etape">' + opts(STAGES, f.etape, 'Toutes') + '</select>') +
      field('Source', '<select data-pf="source">' + opts(SOURCES, f.source, 'Toutes') + '</select>') +
      (u.role !== 'commercial' ? field('Commercial', '<select data-pf="com">' + opts(commerciaux().map(function (c) { return [c.id, c.nom]; }), f.com, 'Tous') + '</select>') : '') + '</div>';
    var list = filteredProspects();
    var T = today();
    var rows = list.map(function (p) {
      var late = p.relance && p.relance <= T && STAGE_IDX[p.etape] < 6 && p.etape !== 'perdu';
      return '<tr class="click" data-act="go" data-href="#/prospect/' + p.id + '"><td><b>' + esc(p.nom) + '</b>' + (p.diaspora ? ' <span class="tag st-info">Diaspora</span>' : '') + '</td><td class="mono nowrap">' + esc(p.tel) + '</td><td>' + esc(p.source) + '</td><td class="num">' + mda(p.budget) + '</td><td>' + esc(p.typeSouhaite) + '</td><td>' + stageTag(p.etape) + '</td><td>' + esc(userName(p.commercial)) + '</td><td' + (late ? ' style="color:#A3231B;font-weight:600"' : '') + '>' + (p.relance && STAGE_IDX[p.etape] < 6 && p.etape !== 'perdu' ? fdate(p.relance) : '—') + '</td><td class="nowrap">' + fdate(p.creeLe) + '</td></tr>';
    });
    h += '<p class="muted" style="margin:0">' + list.length + ' fiches</p>' + table(['Nom', 'Téléphone', 'Source', '#Budget', 'Type', 'Étape', 'Commercial', 'Relance', 'Créé le'], rows, { max: 680 });
    return h;
  };

  function fillTemplate(txt, p, extra) {
    extra = extra || {};
    var r = activeResForProspect(p.id)[0], lot = r ? lotOf(r.lot) : extra.lot;
    var res = lot ? resOf(lot.res) : S.residences[0];
    var vars = {
      prenom: p.nom.split(' ')[0], nom: p.nom, commercial: userName(p.commercial), residence: res.nom,
      lot: lot ? lot.ref : '[lot]', type: lot ? lot.type : p.typeSouhaite, surface: lot ? lot.surface : '[surface]', prix: lot ? money(lot.prix) : '[prix]',
      duree: S.settings.optionHeures, echeance: extra.e ? extra.e.libelle : '[échéance]', montant: extra.e ? money(resteOf(extra.e)) : '[montant]', date: extra.e ? fdate(extra.e.date) : '[date]'
    };
    return txt.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; });
  }
  function suggestMessage(p) {
    var lots = matchingLots(p);
    var prenom = p.nom.split(' ')[0];
    var last = p.interactions[0];
    if (p.etape === 'nouveau') return 'Bonjour ' + prenom + ', merci pour votre demande. Je suis ' + userName(p.commercial) + ' de Deriche Promotion. Vous cherchez un ' + p.typeSouhaite + ' autour de ' + mda(p.budget) + ' : j\'ai ' + lots.length + ' lots qui correspondent. Puis-je vous appeler aujourd\'hui ?';
    if (p.etape === 'rappeler') return 'Bonjour ' + prenom + ', je reviens vers vous comme convenu' + (last ? ' suite à notre dernier échange (' + fdate(last.date) + ')' : '') + '. ' + (lots[0] ? 'Le lot ' + lots[0].ref + ' (' + lots[0].type + ', ' + lots[0].surface + ' m², ' + money(lots[0].prix) + ') est toujours disponible. ' : '') + 'Quand êtes-vous disponible ?';
    if (p.etape === 'visite') return 'Bonjour ' + prenom + ', merci pour votre visite. Comme promis, voici le lien de la visite 360° et les plans. ' + (p.financement === 'echelonne' ? 'Je peux vous envoyer une simulation d\'échéancier. ' : '') + 'Avez-vous des questions ?';
    if (p.etape === 'negociation') return 'Bonjour ' + prenom + ', pour sécuriser votre choix, je peux bloquer le lot pour vous pendant ' + S.settings.optionHeures + ' heures sans engagement. Souhaitez-vous que je le fasse ?';
    return 'Bonjour ' + prenom + ', voici des nouvelles de votre dossier chez Deriche Promotion. Le chantier avance : ' + (S.residences[0].avancement) + ' % réalisés. N\'hésitez pas si vous avez une question.';
  }
  function matchingLots(p) {
    return S.lots.filter(function (l) { return l.statut === 'disponible' && l.type === p.typeSouhaite && l.prix <= p.budget * 1.1; })
      .sort(function (a, b) { return Math.abs(a.prix - p.budget) - Math.abs(b.prix - p.budget); }).slice(0, 6);
  }

  VIEWS.prospect = function (id) {
    var p = prospectOf(id);
    if (!p || visibleProspects().indexOf(p) < 0) return head('Fiche introuvable', '<a href="#/prospects">Retour à la liste</a>');
    var editable = canSell();
    var resas = S.reservations.filter(function (r) { return r.prospect === p.id; });
    var h = head(p.nom, '<a href="#/prospects">← Prospects</a> · créé le ' + fdate(p.creeLe) + ' · source ' + esc(p.source), stageTag(p.etape));
    h += '<div class="grid g2"><section class="card"><h2>Fiche</h2><form data-form="prospect" data-id="' + p.id + '"><fieldset style="border:0;padding:0;margin:0"' + (editable ? '' : ' disabled') + '><div class="form">' +
      field('Nom et prénom', '<input type="text" name="nom" required value="' + esc(p.nom) + '">') +
      field('Téléphone / WhatsApp', '<input type="tel" name="tel" required value="' + esc(p.tel) + '">') +
      field('E-mail', '<input type="email" name="email" value="' + esc(p.email) + '">') +
      field('Wilaya ou pays', '<input type="text" name="wilaya" value="' + esc(p.wilaya) + '">') +
      field('Source', '<select name="source">' + opts(SOURCES, p.source) + '</select>') +
      field('Budget (DA)', '<input type="number" name="budget" min="0" step="100000" value="' + p.budget + '">') +
      field('Financement', '<select name="financement">' + opts(Object.keys(FIN).map(function (k) { return [k, FIN[k]]; }), p.financement) + '</select>') +
      field('Type souhaité', '<select name="typeSouhaite">' + opts(TYPES, p.typeSouhaite) + '</select>') +
      field('Étape', '<select name="etape">' + opts(STAGES, p.etape) + '</select>') +
      field('Prochaine relance', '<input type="date" name="relance" value="' + esc(p.relance || '') + '">') +
      (me().role === 'directeur' ? field('Commercial', '<select name="commercial">' + opts(commerciaux().map(function (c) { return [c.id, c.nom]; }), p.commercial) + '</select>') : '') +
      '<label class="field"><span>Diaspora</span><span><input type="checkbox" name="diaspora"' + (p.diaspora ? ' checked' : '') + '> Réside à l\'étranger</span></label>' +
      '</div><p></p>' + (editable ? '<button class="btn dark">Enregistrer</button>' : '') + '</fieldset></form></section>';

    // WhatsApp
    h += '<section class="card"><h2>WhatsApp</h2><div class="form">' + field('Modèle', '<select id="waTpl" data-change="waTpl" data-id="' + p.id + '">' + opts(S.templates.map(function (t) { return [t.id, t.nom]; }), '', 'Choisir un modèle…') + '</select>') +
      '<div class="field" style="justify-content:flex-end"><button type="button" class="btn" data-act="waSuggest" data-id="' + p.id + '">Proposer un message</button></div>' +
      field('Message', '<textarea id="waMsg" rows="5">' + esc(suggestMessage(p)) + '</textarea>', 'full') + '</div>' +
      '<p class="small muted">« Proposer un message » rédige un texte selon l\'étape du prospect, son budget et les lots disponibles. Relisez-le avant l\'envoi.</p>' +
      '<div class="row"><button type="button" class="btn wa" data-act="waSend" data-id="' + p.id + '">Ouvrir dans WhatsApp</button><a class="btn" href="tel:' + esc(p.tel.replace(/\s/g, '')) + '">Appeler</a></div></section></div>';

    // Historique
    h += '<div class="grid g2"><section class="card"><h2>Historique des échanges</h2>' + (editable ? '<form class="form" data-form="interaction" data-id="' + p.id + '">' +
      field('Canal', '<select name="canal">' + opts(CANAUX) + '</select>') + field('Date', '<input type="date" name="date" value="' + today() + '">') +
      field('Compte rendu', '<textarea name="note" rows="2" required placeholder="Ce qui a été dit, ce qui est prévu"></textarea>', 'full') +
      field('Prochaine relance (optionnel)', '<input type="date" name="relance">') + '<div class="field" style="justify-content:flex-end"><button class="btn dark">Ajouter</button></div></form><p></p>' : '') +
      '<div class="timeline">' + (p.interactions.map(function (i) {
        return '<div class="ev"><div class="meta">' + fdate(i.date) + ' · ' + esc(i.canal) + ' · ' + esc(userName(i.auteur)) + '</div>' + esc(i.note) + '</div>';
      }).join('') || '<p class="muted">Aucun échange pour l\'instant.</p>') + '</div></section>';

    // Lots et dossiers
    h += '<section class="card"><h2>Dossiers</h2>' + (resas.length ? table(['Lot', 'Statut', '#Prix', '#Payé', ''], resas.map(function (r) {
      var lot = lotOf(r.lot);
      return '<tr><td class="mono">' + esc(lot.ref) + '</td><td>' + resTag(r.statut) + '</td><td class="num">' + money(r.prix) + '</td><td class="num">' + money(resPaid(r)) + '</td><td><a class="btn sm" href="#/reservation/' + r.id + '">Ouvrir</a></td></tr>';
    })) : '<p class="muted">Aucune réservation.</p>');
    var match = matchingLots(p);
    h += '<h3 style="margin:18px 0 8px">Lots disponibles qui correspondent (' + esc(p.typeSouhaite) + ', jusqu\'à ' + mda(p.budget * 1.1) + ')</h3>' +
      (match.length ? table(['Lot', 'Étage', '#Surface', '#Prix', ''], match.map(function (l) {
        return '<tr><td class="mono">' + esc(l.ref) + '</td><td>' + etageLabel(l.etage) + '</td><td class="num">' + l.surface + ' m²</td><td class="num">' + money(l.prix) + '</td><td>' + (editable ? '<button class="btn sm gold" data-act="quickOption" data-lot="' + l.id + '" data-prospect="' + p.id + '">Bloquer</button>' : '') + '</td></tr>';
      })) : '<p class="muted">Aucun lot disponible dans ce budget.</p>') + '</section></div>';
    return h;
  };

  function prospectForm(dup) {
    return modalHead('Nouveau prospect') + (dup ? '<div class="alert bad">Ce numéro existe déjà : <a href="#/prospect/' + dup.id + '" data-act="close">' + esc(dup.nom) + '</a>. Le prospect n\'a pas été créé en double.</div>' : '') +
      '<form data-form="newProspect"><div class="form">' +
      field('Nom et prénom', '<input type="text" name="nom" required>') + field('Téléphone / WhatsApp', '<input type="tel" name="tel" required placeholder="0550 12 34 56">') +
      field('Source', '<select name="source">' + opts(SOURCES) + '</select>') + field('Wilaya ou pays', '<input type="text" name="wilaya">') +
      field('Budget (DA)', '<input type="number" name="budget" min="0" step="100000" placeholder="18000000">') + field('Type souhaité', '<select name="typeSouhaite">' + opts(TYPES, 'F3') + '</select>') +
      field('Financement', '<select name="financement">' + opts(Object.keys(FIN).map(function (k) { return [k, FIN[k]]; }), 'echelonne') + '</select>') +
      (me().role === 'directeur' ? field('Commercial', '<select name="commercial">' + opts(commerciaux().map(function (c) { return [c.id, c.nom]; }), '', S.settings.attribution === 'auto' ? 'Attribution automatique' : 'Choisir…') + '</select>') : '') +
      field('Note', '<textarea name="note" rows="2"></textarea>', 'full') +
      '</div><p class="small muted">Nom et téléphone suffisent. Un numéro déjà connu est détecté pour éviter les doublons.</p><button class="btn dark">Créer</button></form>';
  }

  function parseCSV(text) {
    var lines = text.replace(/\r/g, '').split('\n').filter(function (l) { return l.trim(); });
    if (!lines.length) return [];
    var sep = (lines[0].match(/;/g) || []).length >= (lines[0].match(/,/g) || []).length ? ';' : ',';
    var split = function (line) {
      var out = [], cur = '', q = false;
      for (var i = 0; i < line.length; i++) {
        var c = line[i];
        if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
        else if (c === sep && !q) { out.push(cur.trim()); cur = ''; }
        else cur += c;
      }
      out.push(cur.trim()); return out;
    };
    var header = split(lines[0]).map(function (h) { return h.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); });
    var col = function (names) { for (var i = 0; i < header.length; i++) for (var j = 0; j < names.length; j++) if (header[i].indexOf(names[j]) >= 0) return i; return -1; };
    var ci = { nom: col(['nom', 'name', 'client']), tel: col(['tel', 'phone', 'mobile', 'whatsapp']), source: col(['source', 'origine']), budget: col(['budget']), type: col(['type']), wilaya: col(['wilaya', 'ville', 'pays']) };
    var seen = {};
    return lines.slice(1).map(function (l) {
      var c = split(l);
      var row = { nom: c[ci.nom] || '', tel: c[ci.tel] || '', source: c[ci.source] || 'Import', budget: Number(String(c[ci.budget] || '').replace(/[^\d.]/g, '')) || 0, type: (c[ci.type] || '').toUpperCase(), wilaya: c[ci.wilaya] || '' };
      if (row.budget && row.budget < 1000) row.budget *= 1e6;
      var n = normTel(row.tel);
      var ex = S.prospects.filter(function (p) { return normTel(p.tel) === n; })[0];
      row.problem = !row.nom || !n ? 'Nom ou téléphone manquant' : ex ? 'Doublon : déjà enregistré (' + ex.nom + ')' : seen[n] ? 'Doublon dans le fichier' : '';
      seen[n] = true;
      return row;
    });
  }
  function importModal() {
    var rows = ui.importRows;
    var h = modalHead('Importer des prospects') +
      '<p class="muted" style="margin:0">Collez des lignes copiées depuis Excel, ou choisissez un fichier CSV. Colonnes reconnues : nom, téléphone, source, budget, type, wilaya.</p>' +
      '<input type="file" accept=".csv,text/csv,text/plain" id="importFile">' +
      '<textarea id="importText" rows="6" placeholder="nom;telephone;source;budget;type\nKarim Saadi;0551 22 33 44;Facebook;18000000;F3"></textarea>' +
      '<div class="row"><button class="btn" data-act="importPreview">Aperçu</button></div>';
    if (rows) {
      var ok = rows.filter(function (r) { return !r.problem; }).length;
      h += table(['Nom', 'Téléphone', 'Source', '#Budget', 'Type', 'Contrôle'], rows.map(function (r) {
        return '<tr' + (r.problem ? ' class="dup"' : '') + '><td>' + esc(r.nom) + '</td><td class="mono">' + esc(r.tel) + '</td><td>' + esc(r.source) + '</td><td class="num">' + (r.budget ? mda(r.budget) : '—') + '</td><td>' + esc(r.type) + '</td><td>' + (r.problem ? esc(r.problem) : 'Nouveau') + '</td></tr>';
      }), { max: 300 }) + '<div class="row"><button class="btn dark" data-act="importDo"' + (ok ? '' : ' disabled') + '>Importer ' + ok + ' nouveaux prospects</button><span class="muted small">' + (rows.length - ok) + ' lignes ignorées</span></div>';
    }
    openModal(h, true);
  }

  // ---------- 6. Réservations et contrats ----------
  VIEWS.reservations = function () {
    var f = ui.resF;
    var list = visibleReservations().filter(function (r) {
      if (f.statut && r.statut !== f.statut) return false;
      if (f.q) { var p = prospectOf(r.prospect), l = lotOf(r.lot); if ((p.nom + ' ' + l.ref).toLowerCase().indexOf(f.q.toLowerCase()) < 0) return false; }
      return true;
    }).sort(function (a, b) { return (a.statut === 'option' ? 0 : 1) - (b.statut === 'option' ? 0 : 1) || (a.date < b.date ? 1 : -1); });
    var h = head('Réservations et contrats', 'Option → réservation → contrat envoyé → signé → acte notarié. Un lot ne peut être réservé qu\'une fois.', '<button class="btn" data-act="exportResas">Exporter</button>');
    h += '<div class="card filters">' + field('Recherche', '<input type="search" id="rQ" data-rf="q" value="' + esc(f.q) + '" placeholder="Client ou lot">') +
      field('Statut', '<select data-rf="statut">' + opts(Object.keys(RES_ST).map(function (k) { return [k, RES_ST[k]]; }), f.statut, 'Tous') + '</select>') + '</div>';
    var rows = list.map(function (r) {
      var p = prospectOf(r.prospect), l = lotOf(r.lot);
      var paid = resPaid(r), due = resDue(r);
      return '<tr class="click" data-act="go" data-href="#/reservation/' + r.id + '"><td class="mono">' + esc(l.ref) + '</td><td>' + esc(p.nom) + '</td><td>' + resTag(r.statut) + (r.statut === 'option' ? ' <span class="small' + (r.expire - Date.now() < S.settings.alerteHeures * 3600e3 ? '" style="color:#A3231B;font-weight:600' : ' muted') + '">' + timeLeft(r.expire) + '</span>' : '') + '</td><td class="nowrap">' + fdate(r.date) + '</td><td>' + FIN[r.financement] + '</td><td class="num">' + money(r.prix) + '</td><td class="num">' + money(paid) + '</td><td class="num"' + (due ? ' style="color:#A3231B"' : '') + '>' + (due ? money(due) : '—') + '</td></tr>';
    });
    h += '<p class="muted" style="margin:0">' + list.length + ' dossiers</p>' + table(['Lot', 'Client', 'Statut', 'Date', 'Financement', '#Prix', '#Encaissé', '#Impayé'], rows, { max: 680 });
    return h;
  };

  VIEWS.reservation = function (id) {
    var r = byId(S.reservations, id);
    if (!r || visibleReservations().indexOf(r) < 0) return head('Dossier introuvable', '<a href="#/reservations">Retour</a>');
    var p = prospectOf(r.prospect), l = lotOf(r.lot), res = resOf(l.res);
    var sell = canSell(), money_ = canEditMoney();
    var actions = '';
    if (r.statut === 'option' && sell) actions = '<button class="btn gold" data-act="confirmRes" data-id="' + r.id + '">Confirmer la réservation</button><button class="btn" data-act="extendOption" data-id="' + r.id + '">Prolonger de 24 h</button>';
    if (r.statut === 'reserve' && sell) actions = '<button class="btn gold" data-act="contrat" data-id="' + r.id + '">Générer et envoyer le contrat</button>';
    if (r.statut === 'contrat' && sell) actions = '<button class="btn gold" data-act="resStatus" data-st="signe" data-id="' + r.id + '">Contrat signé</button>';
    if (r.statut === 'signe' && sell) actions = '<button class="btn gold" data-act="resStatus" data-st="notarie" data-id="' + r.id + '">Acte notarié</button>';
    if (['reserve', 'contrat', 'signe', 'notarie'].indexOf(r.statut) >= 0) actions += '<button class="btn" data-act="printContrat" data-id="' + r.id + '">Contrat (PDF)</button>';
    if (r.statut !== 'annule' && r.statut !== 'notarie' && me().role === 'directeur') actions += '<button class="btn red" data-act="cancelRes" data-id="' + r.id + '">Annuler</button>';
    if (r.statut === 'option' && me().role === 'commercial') actions += '<button class="btn red" data-act="cancelRes" data-id="' + r.id + '">Lever l\'option</button>';

    var h = head('Dossier ' + l.ref + ' · ' + p.nom, '<a href="#/reservations">← Réservations</a> · <a href="#/prospect/' + p.id + '">fiche client</a>', resTag(r.statut));
    var steps = ['option', 'reserve', 'contrat', 'signe', 'notarie'];
    var cur = steps.indexOf(r.statut);
    h += '<div class="card"><div class="row" style="gap:6px">' + steps.map(function (s, i) {
      return '<span class="tag ' + (r.statut === 'annule' ? 'st-annule' : i < cur ? 'st-ok' : i === cur ? 'st-option' : '') + '">' + RES_ST[s] + '</span>' + (i < steps.length - 1 ? '<span class="muted">→</span>' : '');
    }).join('') + '</div>' + (r.statut === 'option' ? '<p style="margin:12px 0 0">Option valable encore <b>' + timeLeft(r.expire) + '</b> (jusqu\'au ' + fdt(r.expire) + '). Sans confirmation, le lot sera libéré automatiquement.</p>' : '') +
      '<div class="row" style="margin-top:14px">' + actions + '</div></div>';

    var paid = resPaid(r);
    h += '<div class="grid g2"><section class="card"><h2>Lot et prix</h2><dl class="facts">' + fact('Résidence', esc(res.nom)) + fact('Lot', esc(l.ref + ' · ' + l.type + ' · ' + l.surface + ' m²')) +
      fact('Étage / orientation', etageLabel(l.etage) + ' · ' + esc(l.orientation)) + fact('Prix catalogue', money(l.prix)) + fact('Prix convenu', money(r.prix)) + fact('Financement', FIN[r.financement]) +
      fact('Encaissé', money(paid)) + fact('Reste à payer', money(r.prix - paid)) + '</dl></section>';
    h += '<section class="card"><h2>Historique du dossier</h2><div class="timeline">' + r.historique.slice().reverse().map(function (x) { return '<div class="ev"><div class="meta">' + fdt(x.t) + '</div>' + esc(x.texte) + '</div>'; }).join('') + '</div></section></div>';

    if (r.echeances.length) {
      var rows = r.echeances.map(function (e) {
        return '<tr><td>' + esc(e.libelle) + (e.modifs ? ' <span class="small muted">(modifiée)</span>' : '') + '</td><td class="nowrap">' + fdate(e.date) + '</td><td class="num">' + money(e.montant) + '</td><td class="num">' + money(paidOf(e)) + '</td><td class="num">' + money(resteOf(e)) + '</td><td>' + echTag(e) + '</td><td class="nowrap">' +
          (money_ && resteOf(e) > 0 && r.statut !== 'annule' ? '<button class="btn sm gold" data-act="encaisser" data-res="' + r.id + '" data-e="' + e.id + '">Encaisser</button> ' : '') +
          (money_ && r.statut !== 'annule' ? '<button class="btn sm" data-act="editEch" data-res="' + r.id + '" data-e="' + e.id + '">Modifier</button> ' : '') +
          e.payments.map(function (q) { return '<button class="btn sm" data-act="recu" data-res="' + r.id + '" data-q="' + q.id + '">Reçu n° ' + q.recu + '</button>'; }).join(' ') + '</td></tr>';
      });
      var foot = '<tfoot><tr><td>Total</td><td></td><td class="num">' + money(sum(r.echeances, function (e) { return e.montant; })) + '</td><td class="num">' + money(paid) + '</td><td class="num">' + money(sum(r.echeances, resteOf)) + '</td><td colspan="2"></td></tr></tfoot>';
      h += '<section class="card"><div class="spread" style="margin-bottom:12px"><h2>Échéancier</h2><button class="btn sm" data-act="printEch" data-id="' + r.id + '">Imprimer l\'échéancier</button></div>' + table(['Échéance', 'Date prévue', '#Montant', '#Payé', '#Reste', 'Statut', 'Actions'], rows, { foot: foot });
      var modifs = [];
      r.echeances.forEach(function (e) { (e.modifs || []).forEach(function (m) { modifs.push(m); }); });
      if (modifs.length) h += '<h3 style="margin:16px 0 8px">Modifications de l\'échéancier</h3><div class="timeline">' + modifs.sort(function (a, b) { return b.t - a.t; }).map(function (m) { return '<div class="ev"><div class="meta">' + fdt(m.t) + ' · ' + esc(userName(m.user)) + '</div>' + esc(m.texte) + '</div>'; }).join('') + '</div>';
      h += '</section>';
    } else if (r.statut === 'option') {
      h += '<section class="card"><h2>Échéancier</h2><p class="muted">L\'échéancier sera créé automatiquement à la confirmation de la réservation, selon le prix et le mode de financement.</p></section>';
    }
    return h;
  };

  function contratHTML(r) {
    var p = prospectOf(r.prospect), l = lotOf(r.lot), res = resOf(l.res);
    return '<h1>Contrat de vente sur plan (VSP)</h1><p class="muted">Établi selon la loi n° 11-04 du 17 février 2011 fixant les règles régissant l\'activité de promotion immobilière. Modèle à faire valider par le notaire de la société.</p>' +
      '<h2>Entre les soussignés</h2><p><b>Deriche Promotion</b>, promoteur immobilier, [forme juridique], au capital de [montant] DA, RC [numéro], NIF [numéro], agrément n° [numéro], représentée par [nom du gérant], ci-après « le promoteur » ;</p>' +
      '<p>Et <b>' + esc(p.nom) + '</b>, demeurant à ' + esc(p.wilaya || '[adresse]') + ', téléphone ' + esc(p.tel) + ', pièce d\'identité n° [numéro], ci-après « l\'acquéreur ».</p>' +
      '<h2>Article 1 — Objet</h2><p>Le promoteur vend à l\'acquéreur, qui accepte, le logement suivant, à construire dans le projet <b>' + esc(res.nom) + '</b>, ' + esc(res.commune) + ', wilaya de ' + esc(res.wilaya) + ' :</p>' +
      '<table><tr><th>Lot</th><td>' + esc(l.ref) + '</td><th>Type</th><td>' + l.type + '</td></tr><tr><th>Bloc / bâtiment / cage</th><td>' + esc(l.bloc + ' / ' + l.bat + ' / ' + l.cage) + '</td><th>Étage</th><td>' + etageLabel(l.etage) + '</td></tr><tr><th>Surface habitable</th><td>' + l.surface + ' m²</td><th>Orientation</th><td>' + esc(l.orientation) + '</td></tr></table>' +
      '<h2>Article 2 — Prix</h2><p>Le prix est fixé à <b>' + money(r.prix) + '</b>, payable selon l\'échéancier ci-dessous (' + FIN[r.financement].toLowerCase() + ').</p>' + echTable(r) +
      '<h2>Article 3 — Livraison</h2><p>La livraison est prévue pour ' + esc(res.livraison) + ', sauf cas de force majeure. Avancement du chantier à ce jour : ' + res.avancement + ' %.</p>' +
      '<h2>Article 4 — Garantie</h2><p>Les sommes versées sont garanties par le Fonds de garantie et de caution mutuelle de la promotion immobilière (FGCMPI), attestation n° [numéro].</p>' +
      '<p>Fait à [ville], le ' + new Date().toLocaleDateString('fr-FR') + ', en deux exemplaires.</p><div class="sig"><div>Le promoteur</div><div>L\'acquéreur</div></div>';
  }
  function echTable(r) {
    return '<table><tr><th>Échéance</th><th>Date</th><th class="n">Montant</th><th class="n">Payé</th></tr>' + r.echeances.map(function (e) {
      return '<tr><td>' + esc(e.libelle) + '</td><td>' + fdate(e.date) + '</td><td class="n">' + money(e.montant) + '</td><td class="n">' + money(paidOf(e)) + '</td></tr>';
    }).join('') + '<tr><th>Total</th><td></td><th class="n">' + money(r.prix) + '</th><th class="n">' + money(resPaid(r)) + '</th></tr></table>';
  }

  // ---------- 7. Encaissements ----------
  VIEWS.paiements = function () {
    var T = today();
    var all = [];
    visibleReservations().forEach(function (r) { r.echeances.forEach(function (e) { e.payments.forEach(function (q) { all.push({ r: r, e: e, q: q }); }); }); });
    all.sort(function (a, b) { return a.q.date < b.q.date ? 1 : a.q.date > b.q.date ? -1 : b.q.recu - a.q.recu; });
    var mois = all.filter(function (x) { return x.q.date.slice(0, 7) === T.slice(0, 7); });
    var h = head('Encaissements', 'Saisir un paiement prend quelques secondes : cherchez le client ou le lot, puis « Encaisser ».', '<button class="btn" data-act="exportPaiements">Exporter</button>');
    var ventes = visibleReservations().filter(isVente);
    var vendu = sum(ventes, function (r) { return r.prix; }), enc = sum(ventes, resPaid);
    h += '<div class="grid g4">' + kpi('Encaissé ce mois', mda(sum(mois, function (x) { return x.q.montant; })), mois.length + ' paiements') +
      kpi('Encaissé au total', mda(enc), pct(enc, vendu) + ' du vendu') + kpi('Reste à encaisser', mda(vendu - enc), ventes.length + ' dossiers') +
      kpi('À encaisser sous 30 jours', mda(sum(ventes, function (r) { return sum(r.echeances.filter(function (e) { return e.date >= T && e.date <= addDays(T, 30); }), resteOf); })), 'échéances à venir') + '</div>';
    h += '<section class="card"><h2>Saisie rapide</h2><div class="filters">' + field('Client, téléphone ou lot', '<input type="search" id="payQ" data-ui="payQ" value="' + esc(ui.payQ) + '" placeholder="ex. Haddad ou OL-A1">') + '</div>';
    if (ui.payQ.trim().length >= 2) {
      var q = ui.payQ.toLowerCase();
      var found = ventes.filter(function (r) { var p = prospectOf(r.prospect), l = lotOf(r.lot); return (p.nom + ' ' + p.tel + ' ' + l.ref).toLowerCase().indexOf(q) >= 0; }).slice(0, 12);
      h += '<p></p>' + table(['Client', 'Lot', 'Prochaine échéance due', '#Reste', ''], found.map(function (r) {
        var p = prospectOf(r.prospect), l = lotOf(r.lot);
        var next = r.echeances.filter(function (e) { return resteOf(e) > 0; })[0];
        return '<tr><td>' + esc(p.nom) + '</td><td class="mono">' + esc(l.ref) + '</td><td>' + (next ? esc(next.libelle) + ' · ' + fdate(next.date) + ' ' + echTag(next) : 'Tout est payé') + '</td><td class="num">' + (next ? money(resteOf(next)) : '—') + '</td><td>' + (next ? '<button class="btn sm gold" data-act="encaisser" data-res="' + r.id + '" data-e="' + next.id + '">Encaisser</button>' : '') + ' <a class="btn sm" href="#/reservation/' + r.id + '">Dossier</a></td></tr>';
      }), { empty: 'Aucun dossier ne correspond.' });
    }
    h += '</section>';
    h += '<section class="card"><h2>Derniers encaissements</h2>' + table(['Date', 'Reçu', 'Client', 'Lot', 'Échéance', 'Mode', '#Montant', ''], all.slice(0, 60).map(function (x) {
      var p = prospectOf(x.r.prospect), l = lotOf(x.r.lot);
      return '<tr><td class="nowrap">' + fdate(x.q.date) + '</td><td class="mono">n° ' + x.q.recu + '</td><td>' + esc(p.nom) + '</td><td class="mono">' + esc(l.ref) + '</td><td>' + esc(x.e.libelle) + '</td><td>' + esc(x.q.mode) + '</td><td class="num">' + money(x.q.montant) + '</td><td><button class="btn sm" data-act="recu" data-res="' + x.r.id + '" data-q="' + x.q.id + '">Reçu</button></td></tr>';
    }), { max: 560 }) + '</section>';
    return h;
  };

  function encaisserModal(rid, eid) {
    var r = byId(S.reservations, rid), e = byId(r.echeances, eid), p = prospectOf(r.prospect);
    openModal(modalHead('Encaisser · ' + p.nom) + '<p class="muted" style="margin:0">' + esc(e.libelle) + ' · prévue le ' + fdate(e.date) + ' · reste ' + money(resteOf(e)) + '</p>' +
      '<form data-form="encaisser" data-res="' + rid + '" data-e="' + eid + '"><div class="form">' +
      field('Montant (DA)', '<input type="number" name="montant" min="1" max="' + resteOf(e) + '" step="1" required value="' + resteOf(e) + '">') +
      field('Date', '<input type="date" name="date" required value="' + today() + '">') +
      field('Mode de paiement', '<select name="mode">' + opts(MODES) + '</select>') +
      field('Référence (chèque, virement)', '<input type="text" name="ref">') +
      '</div><p></p><button class="btn gold">Enregistrer et éditer le reçu</button></form>');
  }

  // ---------- 8. Impayés et recouvrement ----------
  VIEWS.recouvrement = function () {
    var T = today();
    var list = impayes().map(function (x) { x.retard = daysBetween(x.e.date, T); return x; }).filter(function (x) {
      if (ui.impF === '30') return x.retard <= 30;
      if (ui.impF === '90') return x.retard > 30 && x.retard <= 90;
      if (ui.impF === '90+') return x.retard > 90;
      return true;
    }).sort(function (a, b) { return b.retard - a.retard; });
    var h = head('Impayés et recouvrement', 'Relancez par WhatsApp, notez les promesses de paiement, imprimez une mise en demeure.', '<button class="btn" data-act="exportImpayes">Exporter (Excel)</button>');
    var all = impayes();
    h += '<div class="grid g4">' + kpi('Total impayé', mda(sum(all, function (x) { return resteOf(x.e); })), all.length + ' échéances', true) +
      kpi('Moins de 30 jours', all.filter(function (x) { return daysBetween(x.e.date, T) <= 30; }).length, 'échéances') +
      kpi('31 à 90 jours', all.filter(function (x) { var d = daysBetween(x.e.date, T); return d > 30 && d <= 90; }).length, 'échéances') +
      kpi('Plus de 90 jours', all.filter(function (x) { return daysBetween(x.e.date, T) > 90; }).length, 'échéances', true) + '</div>';
    h += '<div class="filters">' + field('Retard', '<select data-ui="impF">' + opts([['30', 'Moins de 30 jours'], ['90', '31 à 90 jours'], ['90+', 'Plus de 90 jours']], ui.impF, 'Tous') + '</select>') + '</div>';
    h += table(['Client', 'Téléphone', 'Lot', 'Échéance', 'Date', '#Retard', '#Reste dû', 'Suivi', 'Actions'], list.map(function (x) {
      var p = prospectOf(x.r.prospect), l = lotOf(x.r.lot);
      var suivi = (x.e.promesse ? '<div class="small">Promesse au ' + fdate(x.e.promesse.date) + (x.e.promesse.date < T ? ' <b style="color:#A3231B">non tenue</b>' : '') + '</div>' : '') + (x.e.relances.length ? '<div class="small muted">' + x.e.relances.length + ' relance(s), dernière le ' + new Date(x.e.relances[x.e.relances.length - 1]).toLocaleDateString('fr-FR') + '</div>' : '');
      return '<tr><td><a href="#/reservation/' + x.r.id + '">' + esc(p.nom) + '</a></td><td class="mono nowrap">' + esc(p.tel) + '</td><td class="mono">' + esc(l.ref) + '</td><td>' + esc(x.e.libelle) + '</td><td class="nowrap">' + fdate(x.e.date) + '</td><td class="num"' + (x.retard > 90 ? ' style="color:#A3231B;font-weight:600"' : '') + '>' + x.retard + ' j</td><td class="num">' + money(resteOf(x.e)) + '</td><td>' + (suivi || '<span class="muted small">Aucun</span>') + '</td><td class="nowrap">' +
        '<button class="btn sm wa" data-act="relance" data-res="' + x.r.id + '" data-e="' + x.e.id + '">Relancer</button> <button class="btn sm" data-act="promesse" data-res="' + x.r.id + '" data-e="' + x.e.id + '">Promesse</button> <button class="btn sm" data-act="encaisser" data-res="' + x.r.id + '" data-e="' + x.e.id + '">Encaisser</button> <button class="btn sm" data-act="demeure" data-res="' + x.r.id + '">Mise en demeure</button></td></tr>';
    }), { empty: 'Aucun impayé. Bravo.', max: 640 });

    var soon = [];
    visibleReservations().forEach(function (r) { if (r.statut !== 'annule') r.echeances.forEach(function (e) { if (e.date >= T && e.date <= addDays(T, S.settings.alerteEcheanceJours) && resteOf(e) > 0) soon.push({ r: r, e: e }); }); });
    h += '<section class="card"><h2>Échéances des ' + S.settings.alerteEcheanceJours + ' prochains jours : prévenir avant</h2>' + table(['Client', 'Lot', 'Échéance', 'Date', '#Montant', ''], soon.sort(function (a, b) { return a.e.date < b.e.date ? -1 : 1; }).map(function (x) {
      var p = prospectOf(x.r.prospect), l = lotOf(x.r.lot);
      return '<tr><td>' + esc(p.nom) + '</td><td class="mono">' + esc(l.ref) + '</td><td>' + esc(x.e.libelle) + '</td><td>' + fdate(x.e.date) + '</td><td class="num">' + money(resteOf(x.e)) + '</td><td><button class="btn sm wa" data-act="rappel" data-res="' + x.r.id + '" data-e="' + x.e.id + '">Rappel WhatsApp</button></td></tr>';
    }), { empty: 'Aucune échéance dans les prochains jours.' }) + '</section>';
    return h;
  };

  // ---------- 9. Contenu du site ----------
  VIEWS.contenu = function () {
    var h = head('Contenu du site', 'Articles, avancements de chantier, témoignages et bannières affichés sur le site public.', '<button class="btn dark" data-act="newArticle">Nouveau contenu</button>');
    h += table(['Titre', 'Type', 'Résidence', 'Date', 'Statut', ''], S.articles.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).map(function (a) {
      return '<tr><td><b>' + esc(a.titre) + '</b></td><td>' + esc(a.type) + '</td><td>' + esc(a.res ? resOf(a.res).nom : '—') + '</td><td class="nowrap">' + fdate(a.date) + '</td><td>' + (a.statut === 'publie' ? tag('ok', 'Publié') : tag('annule', 'Brouillon')) + '</td><td class="nowrap"><button class="btn sm" data-act="togglePub" data-id="' + a.id + '">' + (a.statut === 'publie' ? 'Retirer' : 'Publier') + '</button> <button class="btn sm red" data-act="delArticle" data-id="' + a.id + '">Supprimer</button></td></tr>';
    }));
    h += '<section class="card"><h2>Avancement des chantiers affiché sur le site</h2>' + bars(S.residences.map(function (r) { return [r.nom, r.avancement]; }), function (v) { return v + ' %'; }) + '<p class="small muted" style="margin-top:8px">Se règle dans le module Projets.</p></section>';
    return h;
  };

  // ---------- 10. Utilisateurs, réglages, journal ----------
  VIEWS.admin = function () {
    var h = head('Utilisateurs et réglages', 'Utilisateurs illimités. Un commercial ne voit que ses prospects ; le directeur voit tout.');
    h += '<div class="grid g2"><section class="card"><div class="spread" style="margin-bottom:12px"><h2>Utilisateurs</h2><button class="btn sm dark" data-act="newUser">Ajouter</button></div>' + table(['Nom', 'E-mail', 'Rôle', 'Actif'], S.users.map(function (u) {
      return '<tr><td>' + esc(u.nom) + '</td><td>' + esc(u.email || '') + '</td><td><select data-change="userRole" data-id="' + u.id + '"' + (u.id === 'u1' ? ' disabled' : '') + ' aria-label="Rôle de ' + esc(u.nom) + '">' + opts(Object.keys(ROLES).map(function (k) { return [k, ROLES[k]]; }), u.role) + '</select></td><td><input type="checkbox" data-change="userActif" data-id="' + u.id + '"' + (u.actif !== false ? ' checked' : '') + (u.id === 'u1' ? ' disabled' : '') + ' aria-label="' + esc(u.nom) + ' actif"></td></tr>';
    })) + '<p class="small muted">Rôles : le directeur voit et règle tout ; le commercial gère ses prospects, options et réservations ; le comptable gère encaissements et impayés ; le rédacteur gère projets et contenu.</p></section>';
    h += '<section class="card"><h2>Réglages</h2><form data-form="settings"><div class="form">' +
      field('Durée d\'une option (heures)', '<input type="number" name="optionHeures" min="1" max="720" value="' + S.settings.optionHeures + '">') +
      field('Alerte avant expiration (heures)', '<input type="number" name="alerteHeures" min="1" max="240" value="' + S.settings.alerteHeures + '">') +
      field('Rappel avant échéance (jours)', '<input type="number" name="alerteEcheanceJours" min="1" max="60" value="' + S.settings.alerteEcheanceJours + '">') +
      field('Attribution des nouveaux prospects', '<select name="attribution">' + opts([['auto', 'Automatique (au commercial le moins chargé)'], ['manuel', 'Manuelle']], S.settings.attribution) + '</select>') +
      '</div><p></p><button class="btn dark">Enregistrer</button></form>' +
      '<h3 style="margin:22px 0 8px">Sauvegarde et restauration</h3><p class="small muted" style="margin-top:0">Téléchargez toutes les données (lots, clients, ventes, échéances) dans un fichier, et restaurez-les à tout moment. Les données appartiennent à la société.</p>' +
      '<div class="row"><button class="btn" data-act="backup">Télécharger une sauvegarde</button><label class="btn">Restaurer un fichier<input type="file" accept="application/json,.json" data-change="restore" class="sr"></label><button class="btn red" data-act="resetDemo">Réinitialiser la démo</button></div></section></div>';
    h += '<section class="card"><div class="spread" style="margin-bottom:12px"><h2>Journal des actions</h2>' + field('Utilisateur', '<select data-ui="journalUser">' + opts(S.users.map(function (u) { return [u.id, u.nom]; }).concat([['systeme', 'Système']]), ui.journalUser, 'Tous') + '</select>') + '</div>' +
      table(['Date', 'Qui', 'Action'], S.journal.filter(function (j) { return !ui.journalUser || j.user === ui.journalUser; }).slice(0, 300).map(function (j) {
        return '<tr><td class="nowrap">' + fdt(j.t) + '</td><td class="nowrap">' + esc(j.user === 'systeme' ? 'Système' : userName(j.user)) + '</td><td>' + esc(j.texte) + '</td></tr>';
      }), { max: 520, empty: 'Aucune action.' }) + '</section>';
    return h;
  };

  // ---------- Actions ----------
  function openWA(tel, text) {
    window.open('https://wa.me/' + waNumber(tel) + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
  }
  var ACTS = {
    close: closeModal,
    closeBg: function (d, el, ev) { if (ev.target === el) closeModal(); },
    go: function (d) { location.hash = d.href; },
    lot: function (d) { lotModal(d.id); },
    lotMode: function (d) { ui.lotMode = d.mode; render(); },
    planOf: function (d) { ui.lotMode = 'plan'; ui.planRes = d.res; location.hash = '#/lots'; render(); },
    lotReset: function () { Object.keys(ui.lotF).forEach(function (k) { ui.lotF[k] = ''; }); render(); },
    newProspect: function () { openModal(prospectForm()); },
    importProspects: function () { ui.importRows = null; importModal(); },
    importPreview: function () {
      var file = document.getElementById('importFile').files[0];
      var txt = document.getElementById('importText').value;
      var go = function (t) { ui.importRows = parseCSV(t); importModal(); if (!ui.importRows.length) toast('Aucune ligne lue : vérifiez la ligne d\'en-tête.'); };
      if (file) { var fr = new FileReader(); fr.onload = function () { go(String(fr.result)); }; fr.readAsText(file); } else go(txt);
    },
    importDo: function () {
      var n = 0;
      (ui.importRows || []).forEach(function (r) {
        if (r.problem) return;
        S.prospects.push({ id: uid('P'), nom: r.nom, tel: r.tel, email: '', wilaya: r.wilaya, diaspora: /^\+|^00/.test(r.tel.trim()) && !/^\+?213/.test(r.tel.trim()), source: SOURCES.indexOf(r.source) >= 0 ? r.source : 'Site web',
          budget: r.budget || 15e6, financement: 'echelonne', typeSouhaite: TYPES.indexOf(r.type) >= 0 ? r.type : 'F3', etape: 'nouveau', etapeMax: 0,
          commercial: me().role === 'commercial' ? me().id : nextCommercial(), relance: today(), creeLe: today(), interactions: [], perduRaison: '' });
        n++;
      });
      log('Import de ' + n + ' prospects.'); save(); ui.importRows = null; closeModal(); render(); toast(n + ' prospects importés.');
    },
    exportProspects: function () {
      downloadCSV('prospects', [['Nom', 'Téléphone', 'E-mail', 'Wilaya/pays', 'Diaspora', 'Source', 'Budget (DA)', 'Financement', 'Type', 'Étape', 'Commercial', 'Prochaine relance', 'Créé le']].concat(filteredProspects().map(function (p) {
        return [p.nom, p.tel, p.email, p.wilaya, p.diaspora ? 'oui' : 'non', p.source, p.budget, FIN[p.financement], p.typeSouhaite, STAGE_LABEL[p.etape], userName(p.commercial), p.relance || '', p.creeLe];
      })));
    },
    exportLots: function () {
      downloadCSV('lots', [['Référence', 'Résidence', 'Bloc', 'Bâtiment', 'Cage', 'Étage', 'Type', 'Surface (m²)', 'Orientation', 'Prix (DA)', 'Statut']].concat(filteredLots().map(function (l) {
        return [l.ref, resOf(l.res).nom, l.bloc, l.bat, l.cage, etageLabel(l.etage), l.type, l.surface, l.orientation, l.prix, LOT_ST[l.statut]];
      })));
    },
    exportResas: function () {
      downloadCSV('reservations', [['Lot', 'Client', 'Téléphone', 'Statut', 'Date', 'Financement', 'Prix (DA)', 'Encaissé (DA)', 'Impayé (DA)', 'Commercial']].concat(visibleReservations().map(function (r) {
        var p = prospectOf(r.prospect);
        return [lotOf(r.lot).ref, p.nom, p.tel, RES_ST[r.statut], r.date, FIN[r.financement], r.prix, resPaid(r), resDue(r), userName(p.commercial)];
      })));
    },
    exportPaiements: function () {
      var rows = [['Date', 'Reçu', 'Client', 'Lot', 'Échéance', 'Mode', 'Montant (DA)']];
      visibleReservations().forEach(function (r) { r.echeances.forEach(function (e) { e.payments.forEach(function (q) { rows.push([q.date, q.recu, prospectOf(r.prospect).nom, lotOf(r.lot).ref, e.libelle, q.mode, q.montant]); }); }); });
      downloadCSV('encaissements', rows);
    },
    exportImpayes: function () {
      var T = today();
      downloadCSV('impayes', [['Client', 'Téléphone', 'Lot', 'Échéance', 'Date prévue', 'Retard (jours)', 'Reste dû (DA)', 'Promesse', 'Relances']].concat(impayes().map(function (x) {
        var p = prospectOf(x.r.prospect);
        return [p.nom, p.tel, lotOf(x.r.lot).ref, x.e.libelle, x.e.date, daysBetween(x.e.date, T), resteOf(x.e), x.e.promesse ? x.e.promesse.date : '', x.e.relances.length];
      })));
    },
    quickOption: function (d) {
      var r = createOption(d.lot, d.prospect, S.settings.optionHeures);
      if (r) { save(); toast('Option posée pour ' + S.settings.optionHeures + ' h.'); location.hash = '#/reservation/' + r.id; }
    },
    waSuggest: function (d) { document.getElementById('waMsg').value = suggestMessage(prospectOf(d.id)); },
    waSend: function (d) {
      var p = prospectOf(d.id), txt = document.getElementById('waMsg').value.trim();
      if (!txt) { toast('Le message est vide.'); return; }
      openWA(p.tel, txt);
      p.interactions.unshift({ id: uid('I'), date: today(), canal: 'WhatsApp', note: 'Message envoyé : « ' + txt + ' »', auteur: me().id });
      log('Message WhatsApp envoyé à ' + p.nom + '.'); save(); render();
    },
    confirmRes: function (d) {
      var r = byId(S.reservations, d.id), p = prospectOf(r.prospect);
      openModal(modalHead('Confirmer la réservation') + '<form data-form="confirmRes" data-id="' + r.id + '"><div class="form">' +
        field('Prix convenu (DA)', '<input type="number" name="prix" min="0" step="10000" value="' + r.prix + '"' + (me().role === 'directeur' ? '' : ' readonly') + '>') +
        field('Financement', '<select name="financement">' + opts(Object.keys(FIN).map(function (k) { return [k, FIN[k]]; }), p.financement) + '</select>') +
        field('Apport (%)', '<input type="number" name="apport" min="0" max="100" value="30">') +
        field('Nombre d\'échéances (paiement échelonné)', '<input type="number" name="n" min="1" max="60" value="8">') +
        field('Périodicité (mois)', '<select name="periode">' + opts([['1', 'Mensuelle'], ['3', 'Trimestrielle'], ['6', 'Semestrielle']], '3') + '</select>') +
        field('Date de la réservation', '<input type="date" name="date" value="' + today() + '">') +
        '</div><p class="small muted">L\'échéancier est créé automatiquement. Il reste modifiable ensuite, avec historique.</p><button class="btn gold">Confirmer et créer l\'échéancier</button></form>');
    },
    extendOption: function (d) {
      var r = byId(S.reservations, d.id);
      r.expire += 24 * 3600e3; r.historique.push({ t: Date.now(), texte: 'Option prolongée de 24 h par ' + me().nom });
      log('Option prolongée sur le lot ' + lotOf(r.lot).ref + '.'); save(); render();
    },
    contrat: function (d) {
      var r = byId(S.reservations, d.id);
      setResStatus(r, 'contrat', 'Contrat généré et envoyé à l\'acquéreur'); save(); render(); printDoc('Contrat ' + lotOf(r.lot).ref, contratHTML(r));
    },
    resStatus: function (d) {
      var r = byId(S.reservations, d.id);
      setResStatus(r, d.st, d.st === 'signe' ? 'Contrat signé' : 'Acte notarié'); save(); render();
    },
    printContrat: function (d) { var r = byId(S.reservations, d.id); printDoc('Contrat ' + lotOf(r.lot).ref, contratHTML(r)); },
    printEch: function (d) {
      var r = byId(S.reservations, d.id), p = prospectOf(r.prospect), l = lotOf(r.lot);
      printDoc('Échéancier ' + l.ref, '<h1>Échéancier de paiement</h1><p>Acquéreur : <b>' + esc(p.nom) + '</b> · Lot ' + esc(l.ref) + ' (' + l.type + ', ' + l.surface + ' m²) · ' + esc(resOf(l.res).nom) + '</p>' + echTable(r) + '<p>Reste à payer : <b>' + money(r.prix - resPaid(r)) + '</b></p>');
    },
    cancelRes: function (d) {
      var r = byId(S.reservations, d.id);
      openModal(modalHead(r.statut === 'option' ? 'Lever l\'option' : 'Annuler la réservation') + '<form data-form="cancelRes" data-id="' + r.id + '">' + field('Motif', '<input type="text" name="motif" required placeholder="ex. désistement du client">') + '<p class="small muted">Le lot ' + esc(lotOf(r.lot).ref) + ' redevient disponible sur le site. Les paiements déjà reçus restent dans l\'historique.</p><button class="btn red">Confirmer</button></form>');
    },
    encaisser: function (d) { encaisserModal(d.res, d.e); },
    editEch: function (d) {
      var r = byId(S.reservations, d.res), e = byId(r.echeances, d.e);
      openModal(modalHead('Modifier l\'échéance') + '<form data-form="editEch" data-res="' + r.id + '" data-e="' + e.id + '"><div class="form">' +
        field('Libellé', '<input type="text" name="libelle" value="' + esc(e.libelle) + '">') + field('Date prévue', '<input type="date" name="date" value="' + e.date + '">') +
        field('Montant (DA)', '<input type="number" name="montant" min="' + paidOf(e) + '" value="' + e.montant + '">') + field('Motif (obligatoire)', '<input type="text" name="motif" required>') +
        '</div><p class="small muted">La modification est gardée dans l\'historique du dossier. Pensez à reporter la différence sur une autre échéance si le total change.</p><button class="btn dark">Enregistrer</button></form>');
    },
    recu: function (d) {
      var r = byId(S.reservations, d.res), q = null, e = null;
      r.echeances.forEach(function (x) { x.payments.forEach(function (y) { if (y.id === d.q) { q = y; e = x; } }); });
      if (!q) return;
      var p = prospectOf(r.prospect), l = lotOf(r.lot);
      printDoc('Reçu n° ' + q.recu, '<h1>Reçu de paiement n° ' + q.recu + '</h1><table><tr><th>Date</th><td>' + fdate(q.date) + '</td></tr><tr><th>Reçu de</th><td>' + esc(p.nom) + ' · ' + esc(p.tel) + '</td></tr><tr><th>Lot</th><td>' + esc(l.ref) + ' · ' + esc(resOf(l.res).nom) + '</td></tr><tr><th>Objet</th><td>' + esc(e.libelle) + '</td></tr><tr><th>Mode</th><td>' + esc(q.mode) + (q.ref ? ' · ' + esc(q.ref) : '') + '</td></tr><tr><th>Montant</th><td><b>' + money(q.montant) + '</b></td></tr></table>' +
        '<p>Total versé à ce jour : ' + money(resPaid(r)) + ' sur ' + money(r.prix) + '. Reste à payer : ' + money(r.prix - resPaid(r)) + '.</p><div class="sig"><div>Le caissier</div><div>Cachet de la société</div></div>');
    },
    relance: function (d) {
      var r = byId(S.reservations, d.res), e = byId(r.echeances, d.e), p = prospectOf(r.prospect);
      var txt = fillTemplate(byId(S.templates, 't5').texte, p, { e: e, lot: lotOf(r.lot) });
      openWA(p.tel, txt);
      e.relances.push(Date.now());
      p.interactions.unshift({ id: uid('I'), date: today(), canal: 'WhatsApp', note: 'Relance impayé : « ' + txt + ' »', auteur: me().id });
      log('Relance WhatsApp de ' + p.nom + ' pour « ' + e.libelle + ' ».'); save(); render();
    },
    rappel: function (d) {
      var r = byId(S.reservations, d.res), e = byId(r.echeances, d.e), p = prospectOf(r.prospect);
      var txt = fillTemplate(byId(S.templates, 't4').texte, p, { e: e, lot: lotOf(r.lot) });
      openWA(p.tel, txt);
      p.interactions.unshift({ id: uid('I'), date: today(), canal: 'WhatsApp', note: 'Rappel d\'échéance envoyé.', auteur: me().id });
      log('Rappel d\'échéance envoyé à ' + p.nom + '.'); save(); toast('Rappel noté dans l\'historique du client.');
    },
    promesse: function (d) {
      var r = byId(S.reservations, d.res), e = byId(r.echeances, d.e);
      openModal(modalHead('Promesse de paiement') + '<form data-form="promesse" data-res="' + r.id + '" data-e="' + e.id + '"><div class="form">' +
        field('Date promise', '<input type="date" name="date" required value="' + (e.promesse ? e.promesse.date : addDays(today(), 7)) + '">') +
        field('Note', '<input type="text" name="note" value="' + esc(e.promesse ? e.promesse.note : '') + '">') + '</div><p></p><button class="btn dark">Enregistrer</button></form>');
    },
    demeure: function (d) {
      var r = byId(S.reservations, d.res), p = prospectOf(r.prospect), l = lotOf(r.lot), T = today();
      var dues = r.echeances.filter(function (e) { return e.date < T && resteOf(e) > 0; });
      var tot = sum(dues, resteOf);
      printDoc('Mise en demeure ' + p.nom, '<p style="text-align:right">[Ville], le ' + new Date().toLocaleDateString('fr-FR') + '</p><p><b>' + esc(p.nom) + '</b><br>' + esc(p.wilaya) + '<br>' + esc(p.tel) + '</p>' +
        '<h1>Mise en demeure de payer</h1><p>Lettre recommandée avec accusé de réception.</p><p>Objet : contrat de vente sur plan, lot ' + esc(l.ref) + ', ' + esc(resOf(l.res).nom) + '.</p>' +
        '<p>Madame, Monsieur,</p><p>Malgré nos relances, les échéances suivantes restent impayées à ce jour :</p><table><tr><th>Échéance</th><th>Date prévue</th><th class="n">Reste dû</th></tr>' +
        dues.map(function (e) { return '<tr><td>' + esc(e.libelle) + '</td><td>' + fdate(e.date) + '</td><td class="n">' + money(resteOf(e)) + '</td></tr>'; }).join('') + '<tr><th>Total</th><td></td><th class="n">' + money(tot) + '</th></tr></table>' +
        '<p>Nous vous mettons en demeure de régler la somme de <b>' + money(tot) + '</b> dans un délai de quinze (15) jours à compter de la réception de la présente. À défaut, nous appliquerons les dispositions prévues au contrat, y compris sa résiliation.</p><p>Veuillez agréer, Madame, Monsieur, nos salutations distinguées.</p><div class="sig"><div></div><div>La direction</div></div>');
      log('Mise en demeure imprimée pour ' + p.nom + '.'); save();
    },
    newResidence: function () {
      openModal(modalHead('Nouvelle résidence') + '<form data-form="newResidence"><div class="form">' +
        field('Nom', '<input type="text" name="nom" required placeholder="Résidence …">') + field('Code (2-3 lettres, pour les références)', '<input type="text" name="code" required maxlength="3" placeholder="EX">') +
        field('Commune', '<input type="text" name="commune" required>') + field('Wilaya', '<input type="text" name="wilaya" required>') +
        field('Livraison prévue', '<input type="month" name="livraison" required>') + field('Prix de base (DA / m²)', '<input type="number" name="prixM2" min="0" step="1000" value="190000">') +
        field('Nombre de blocs', '<input type="number" name="blocs" min="1" max="26" value="2">') + field('Bâtiments par bloc', '<input type="number" name="bats" min="1" max="20" value="2">') +
        field('Étages par bâtiment', '<input type="number" name="etages" min="1" max="60" value="10">') + field('Logements par étage', '<input type="number" name="parEtage" min="1" max="20" value="6">') +
        field('Cages par bâtiment', '<input type="number" name="cages" min="1" max="4" value="2">') +
        '</div><p class="small muted">Les lots sont créés automatiquement (types F2 à F5, surfaces et prix indicatifs) et restent modifiables un par un.</p><button class="btn dark">Créer la résidence et ses lots</button></form>');
    },
    newArticle: function () {
      openModal(modalHead('Nouveau contenu') + '<form data-form="newArticle"><div class="form">' + field('Titre', '<input type="text" name="titre" required>', 'full') +
        field('Type', '<select name="type">' + opts(['Article conseil', 'Avancement de chantier', 'Témoignage', 'Bannière', 'FAQ']) + '</select>') +
        field('Résidence', '<select name="res">' + opts(S.residences.map(function (r) { return [r.id, r.nom]; }), '', 'Aucune') + '</select>') +
        field('Texte', '<textarea name="texte" rows="4"></textarea>', 'full') + '</div><p></p><div class="row"><button class="btn dark" name="statut" value="publie">Publier</button><button class="btn" name="statut" value="brouillon">Enregistrer en brouillon</button></div></form>');
    },
    togglePub: function (d) { var a = byId(S.articles, d.id); a.statut = a.statut === 'publie' ? 'brouillon' : 'publie'; log((a.statut === 'publie' ? 'Publié : ' : 'Retiré du site : ') + a.titre); save(); render(); },
    delArticle: function (d) { var a = byId(S.articles, d.id); if (!confirm('Supprimer « ' + a.titre + ' » ?')) return; S.articles = S.articles.filter(function (x) { return x !== a; }); log('Contenu supprimé : ' + a.titre); save(); render(); },
    newUser: function () {
      openModal(modalHead('Nouvel utilisateur') + '<form data-form="newUser"><div class="form">' + field('Nom', '<input type="text" name="nom" required>') + field('E-mail', '<input type="email" name="email" required>') +
        field('Rôle', '<select name="role">' + opts(Object.keys(ROLES).map(function (k) { return [k, ROLES[k]]; }), 'commercial') + '</select>') + '</div><p class="small muted">En production, l\'utilisateur reçoit un e-mail pour choisir son mot de passe et activer la double authentification.</p><button class="btn dark">Ajouter</button></form>');
    },
    backup: function () {
      var blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'sauvegarde-deriche-' + today() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      log('Sauvegarde téléchargée.'); save();
    },
    resetDemo: function () {
      if (!confirm('Remettre toutes les données de démonstration à zéro ?')) return;
      localStorage.removeItem(KEY); S = seed(); expireOptions(); save(); location.hash = '#/tableau'; render(); toast('Démonstration réinitialisée.');
    }
  };

  var FORMS = {
    option: function (v, f) {
      var lotId = f.dataset.lot || v.lot, pid = f.dataset.prospect || v.prospect;
      var r = createOption(lotId, pid, v.heures);
      if (r) { save(); closeModal(); toast('Option posée. Le lot est bloqué pour les autres.'); location.hash = '#/reservation/' + r.id; render(); }
    },
    lotPrix: function (v, f) {
      var l = lotOf(f.dataset.id), old = l.prix; l.prix = Number(v.prix) || l.prix;
      log('Prix du lot ' + l.ref + ' : ' + money(old) + ' → ' + money(l.prix) + '.'); save(); closeModal(); render(); toast('Prix enregistré.');
    },
    perdu: function (v, f) {
      var p = prospectOf(f.dataset.id); var old = p.etape;
      p.etape = 'perdu'; p.perduRaison = v.raison;
      log(p.nom + ' passe de « ' + STAGE_LABEL[old] + ' » à « Perdu » (' + v.raison + ').'); save(); closeModal(); render();
    },
    newProspect: function (v) {
      var n = normTel(v.tel);
      var dup = S.prospects.filter(function (p) { return normTel(p.tel) === n; })[0];
      if (dup) { openModal(prospectForm(dup)); return; }
      var com = me().role === 'commercial' ? me().id : v.commercial || nextCommercial();
      var p = { id: uid('P'), nom: v.nom.trim(), tel: v.tel.trim(), email: '', wilaya: v.wilaya || '', diaspora: /^\+|^00/.test(v.tel.trim()) && !/^\+?213/.test(v.tel.trim()), source: v.source,
        budget: Number(v.budget) || 15e6, financement: v.financement, typeSouhaite: v.typeSouhaite, etape: 'nouveau', etapeMax: 0, commercial: com, relance: today(), creeLe: today(),
        interactions: v.note ? [{ id: uid('I'), date: today(), canal: 'Note', note: v.note, auteur: me().id }] : [], perduRaison: '' };
      S.prospects.push(p);
      log('Nouveau prospect ' + p.nom + ' (' + p.source + '), attribué à ' + userName(com) + '.');
      save(); closeModal(); location.hash = '#/prospect/' + p.id; render();
      toast('Prospect créé et attribué à ' + userName(com) + '. Un rappel lui est envoyé par e-mail.');
    },
    prospect: function (v, f) {
      var p = prospectOf(f.dataset.id);
      var n = normTel(v.tel);
      var dup = S.prospects.filter(function (x) { return x !== p && normTel(x.tel) === n; })[0];
      if (dup) { toast('Ce numéro appartient déjà à ' + dup.nom + '.'); return; }
      var stage = v.etape;
      ['nom', 'tel', 'email', 'wilaya', 'source', 'financement', 'typeSouhaite'].forEach(function (k) { p[k] = v[k]; });
      p.budget = Number(v.budget) || p.budget;
      p.relance = v.relance || null;
      p.diaspora = !!v.diaspora;
      if (v.commercial && v.commercial !== p.commercial) { log(p.nom + ' réattribué à ' + userName(v.commercial) + '.'); p.commercial = v.commercial; }
      log('Fiche de ' + p.nom + ' mise à jour.');
      save();
      if (stage !== p.etape) moveStage(p.id, stage); else render();
      toast('Fiche enregistrée.');
    },
    interaction: function (v, f) {
      var p = prospectOf(f.dataset.id);
      p.interactions.unshift({ id: uid('I'), date: v.date || today(), canal: v.canal, note: v.note, auteur: me().id });
      p.interactions.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      if (v.relance) p.relance = v.relance;
      if (v.canal === 'Visite' && STAGE_IDX[p.etape] < 2) setStage(p, 'visite');
      else if (p.etape === 'nouveau') setStage(p, 'rappeler');
      log(v.canal + ' avec ' + p.nom + ' enregistré.'); save(); render();
    },
    confirmRes: function (v, f) {
      var r = byId(S.reservations, f.dataset.id);
      r.prix = Number(v.prix) || r.prix; r.financement = v.financement; r.date = v.date || today(); r.expire = null;
      r.echeances = genEcheances(r.prix, r.date, v.financement, { apport: Number(v.apport) || undefined, n: Number(v.n) || 8, periode: Number(v.periode) || 3 });
      setResStatus(r, 'reserve', 'Réservation confirmée, échéancier de ' + r.echeances.length + ' échéances créé');
      save(); closeModal(); render();
    },
    cancelRes: function (v, f) {
      var r = byId(S.reservations, f.dataset.id);
      var wasOption = r.statut === 'option';
      setResStatus(r, 'annule', (wasOption ? 'Option levée' : 'Réservation annulée') + ' : ' + v.motif);
      var p = prospectOf(r.prospect); if (p && !activeResForProspect(p.id).length) { p.etape = wasOption ? 'rappeler' : 'perdu'; if (!wasOption) p.perduRaison = v.motif; }
      save(); closeModal(); render();
    },
    encaisser: function (v, f) {
      var r = byId(S.reservations, f.dataset.res), e = byId(r.echeances, f.dataset.e);
      var m = Math.min(Number(v.montant) || 0, resteOf(e));
      if (m <= 0) { toast('Montant invalide.'); return; }
      var q = { id: uid('Q'), date: v.date || today(), montant: m, mode: v.mode, ref: v.ref || '', recu: S.recu++ };
      e.payments.push(q);
      if (resteOf(e) <= 0) e.promesse = null;
      r.historique.push({ t: Date.now(), texte: 'Encaissement de ' + money(m) + ' (' + v.mode + '), reçu n° ' + q.recu });
      log('Encaissement de ' + money(m) + ' pour ' + prospectOf(r.prospect).nom + ' (reçu n° ' + q.recu + ').');
      save(); closeModal(); render();
      ACTS.recu({ res: r.id, q: q.id });
    },
    editEch: function (v, f) {
      var r = byId(S.reservations, f.dataset.res), e = byId(r.echeances, f.dataset.e);
      var avant = e.libelle + ', ' + fdate(e.date) + ', ' + money(e.montant);
      e.libelle = v.libelle || e.libelle; e.date = v.date || e.date; e.montant = Math.max(paidOf(e), Number(v.montant) || e.montant);
      var texte = 'Échéance modifiée : ' + avant + ' → ' + e.libelle + ', ' + fdate(e.date) + ', ' + money(e.montant) + '. Motif : ' + v.motif;
      e.modifs = (e.modifs || []).concat([{ t: Date.now(), user: me().id, texte: texte }]);
      r.historique.push({ t: Date.now(), texte: texte });
      log(texte); save(); closeModal(); render();
    },
    promesse: function (v, f) {
      var r = byId(S.reservations, f.dataset.res), e = byId(r.echeances, f.dataset.e), p = prospectOf(r.prospect);
      e.promesse = { date: v.date, note: v.note };
      p.interactions.unshift({ id: uid('I'), date: today(), canal: 'Note', note: 'Promesse de paiement au ' + fdate(v.date) + (v.note ? ' : ' + v.note : ''), auteur: me().id });
      log('Promesse de paiement de ' + p.nom + ' au ' + fdate(v.date) + '.'); save(); closeModal(); render();
    },
    newResidence: function (v) {
      var code = v.code.toUpperCase().replace(/[^A-Z]/g, '');
      if (!code || S.residences.some(function (r) { return r.code === code; })) { toast('Ce code est déjà utilisé.'); return; }
      var res = { id: uid('R'), code: code, nom: v.nom, commune: v.commune, wilaya: v.wilaya, livraison: v.livraison, avancement: 0, prixM2: Number(v.prixM2) || 190000, blocs: [] };
      var nb = Math.max(1, Math.min(26, Number(v.blocs) || 1));
      for (var b = 0; b < nb; b++) {
        var bn = String.fromCharCode(65 + b), bats = [];
        for (var k = 1; k <= (Number(v.bats) || 1); k++) bats.push({ nom: bn + k, etages: Number(v.etages) || 1, parEtage: Number(v.parEtage) || 1, cages: Number(v.cages) || 1 });
        res.blocs.push({ nom: bn, batiments: bats });
      }
      var lots = genLots(res, Math.random);
      S.residences.push(res); S.lots = S.lots.concat(lots);
      log('Résidence ' + res.nom + ' créée avec ' + lots.length + ' lots.'); save(); closeModal(); render(); toast(lots.length + ' lots créés.');
    },
    newArticle: function (v, f, ev) {
      var statut = ev && ev.submitter && ev.submitter.value === 'brouillon' ? 'brouillon' : 'publie';
      S.articles.push({ id: uid('A'), titre: v.titre, type: v.type, res: v.res, statut: statut, date: today(), texte: v.texte });
      log('Contenu « ' + v.titre + ' » ' + (statut === 'publie' ? 'publié' : 'enregistré en brouillon') + '.'); save(); closeModal(); render();
    },
    newUser: function (v) {
      S.users.push({ id: uid('u'), nom: v.nom, email: v.email, role: v.role });
      log('Utilisateur ' + v.nom + ' ajouté (' + ROLES[v.role] + ').'); save(); closeModal(); render();
    },
    settings: function (v) {
      S.settings.optionHeures = Number(v.optionHeures) || 72;
      S.settings.alerteHeures = Number(v.alerteHeures) || 24;
      S.settings.alerteEcheanceJours = Number(v.alerteEcheanceJours) || 7;
      S.settings.attribution = v.attribution;
      log('Réglages modifiés : option ' + S.settings.optionHeures + ' h, alerte ' + S.settings.alerteHeures + ' h, attribution ' + v.attribution + '.');
      save(); render(); toast('Réglages enregistrés.');
    }
  };

  var CHANGES = {
    stage: function (el) { moveStage(el.dataset.id, el.value); },
    avancement: function (el) {
      var r = resOf(el.dataset.res); r.avancement = Number(el.value);
      log('Avancement de ' + r.nom + ' : ' + r.avancement + ' %.'); save(); render();
    },
    waTpl: function (el) {
      var t = byId(S.templates, el.value); if (!t) return;
      document.getElementById('waMsg').value = fillTemplate(t.texte, prospectOf(el.dataset.id));
    },
    userRole: function (el) { var u = byId(S.users, el.dataset.id); u.role = el.value; log('Rôle de ' + u.nom + ' : ' + ROLES[u.role] + '.'); save(); render(); },
    userActif: function (el) { var u = byId(S.users, el.dataset.id); u.actif = el.checked; log(u.nom + (el.checked ? ' réactivé.' : ' désactivé.')); save(); render(); },
    restore: function (el) {
      var file = el.files[0]; if (!file) return;
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var d = JSON.parse(String(fr.result));
          if (!d || d.version !== 1 || !Array.isArray(d.lots)) throw new Error('format');
          if (!confirm('Remplacer toutes les données actuelles par cette sauvegarde ?')) return;
          S = d; log('Données restaurées depuis « ' + file.name + ' ».'); save(); render(); toast('Sauvegarde restaurée.');
        } catch (e) { toast('Ce fichier n\'est pas une sauvegarde du back-office.'); }
      };
      fr.readAsText(file);
    }
  };

  // ---------- Démarrage ----------
  function init() {
    view = document.getElementById('view');
    modalRoot = document.getElementById('modalRoot');
    S = load();
    expireOptions();
    save();

    document.addEventListener('click', function (ev) {
      var el = ev.target.closest('[data-act]');
      if (!el) return;
      if (el.dataset.act === 'closeBg' && ev.target !== el) return;
      var fn = ACTS[el.dataset.act];
      if (!fn) return;
      if (el.tagName === 'A' && el.dataset.act !== 'close' && el.dataset.act !== 'planOf') ev.preventDefault();
      if (el.tagName === 'BUTTON' && el.type !== 'submit') ev.preventDefault();
      fn(el.dataset, el, ev);
    });
    document.addEventListener('submit', function (ev) {
      var f = ev.target.closest('form[data-form]');
      if (!f) return;
      ev.preventDefault();
      var v = {};
      new FormData(f).forEach(function (val, k) { v[k] = typeof val === 'string' ? val.trim() : val; });
      FORMS[f.dataset.form](v, f, ev);
    });
    document.addEventListener('change', function (ev) {
      var el = ev.target;
      if (el.dataset.change && CHANGES[el.dataset.change]) { CHANGES[el.dataset.change](el); return; }
      onFilter(el);
    });
    document.addEventListener('input', function (ev) {
      var el = ev.target;
      if (el.type === 'search' || (el.type === 'number' && (el.dataset.lot))) onFilter(el);
      if (el.dataset.change === 'avancement') { var b = document.getElementById('av-' + el.dataset.res); if (b) b.textContent = el.value + ' %'; }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && modalRoot.innerHTML) closeModal();
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('tr[data-act]')) { ev.preventDefault(); ACTS[ev.target.dataset.act](ev.target.dataset); }
    });

    // Glisser-déposer du pipeline
    document.addEventListener('dragstart', function (ev) {
      var c = ev.target.closest && ev.target.closest('[data-drag]');
      if (!c) return;
      ev.dataTransfer.setData('text/plain', c.dataset.drag); ev.dataTransfer.effectAllowed = 'move';
      c.classList.add('dragging');
    });
    document.addEventListener('dragend', function (ev) { var c = ev.target.closest && ev.target.closest('[data-drag]'); if (c) c.classList.remove('dragging'); });
    document.addEventListener('dragover', function (ev) {
      var col = ev.target.closest && ev.target.closest('[data-drop]');
      if (!col) return;
      ev.preventDefault();
      document.querySelectorAll('.col.over').forEach(function (c) { if (c !== col) c.classList.remove('over'); });
      col.classList.add('over');
    });
    document.addEventListener('dragleave', function (ev) { var col = ev.target.closest && ev.target.closest('[data-drop]'); if (col && !col.contains(ev.relatedTarget)) col.classList.remove('over'); });
    document.addEventListener('drop', function (ev) {
      var col = ev.target.closest && ev.target.closest('[data-drop]');
      if (!col) return;
      ev.preventDefault(); col.classList.remove('over');
      var id = ev.dataTransfer.getData('text/plain');
      if (id) moveStage(id, col.dataset.drop);
    });

    document.getElementById('userSel').addEventListener('change', function (ev) {
      S.currentUser = ev.target.value; save();
      toast('Vous voyez maintenant le back-office comme ' + me().nom + ' (' + ROLES[me().role] + ').');
      render();
    });
    var side = document.getElementById('side'), mb = document.getElementById('menuBtn');
    mb.addEventListener('click', function () { var o = side.classList.toggle('open'); mb.setAttribute('aria-expanded', o ? 'true' : 'false'); });
    window.addEventListener('hashchange', function () { side.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); closeModal(); render(); window.scrollTo(0, 0); });
    setInterval(function () { if (expireOptions() && !modalRoot.innerHTML) render(); }, 60000);
    render();
  }

  function onFilter(el) {
    var d = el.dataset;
    if (d.lot !== undefined) { ui.lotF[d.lot] = el.value; if (d.lot === 'res') { ui.lotF.bloc = ''; ui.lotF.bat = ''; } if (d.lot === 'bloc') ui.lotF.bat = ''; render(); }
    else if (d.pf !== undefined) { ui.prospF[d.pf] = el.value; render(); }
    else if (d.rf !== undefined) { ui.resF[d.rf] = el.value; render(); }
    else if (d.ui !== undefined) { ui[d.ui] = el.value; render(); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
