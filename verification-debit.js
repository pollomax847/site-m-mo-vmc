// Vérification des débits VMC
// Règle : un verdict n'est rendu que s'il existe une source. Sinon « non jugé ».
(function () {
  'use strict';

  // ---------------------------------------------------------------- Sources
  const SRC = {
    arrete: 'https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000862344',
    gazEntretien: 'https://www.legifrance.gouv.fr/loda/id/JORFTEXT000036667631',
    dtuGaz: 'https://dtu.golgoth.org/docs/nf-dtu-68-3-p50-413-installations-de-ventilation-mecanique/nf-dtu-68-3-p1-1-3-juin-2013/5-conception-generale-en-vmc-gaz-html',
    aldes: 'https://assets.aldes.fr/assets/docsFR/bahia-curve-documentation-technique.pdf',
    atlantic: 'https://documents.atlantic-pros.fr/Atlantic-Thermor-Marches-residentiels-2020/282-VENTILATION-INDIVIDUELLE.html',
    anjosGaz: 'https://www.econology.fr/media/attachment/file_pdf/fiche-technique-thermogaz.pdf',
    aldesGaz: 'https://assets.aldes.fr/assets/docsFR/bahia-curve-notice-d-installation.pdf',
    entrees: 'https://conseils.xpair.com/consulter_savoir_faire/ventilation-habitat-qualite-air/les-entrees-air.htm'
  };

  // ------------------------------------------- Arrêté du 24 mars 1982 modifié
  // Indice = nombre de pièces principales - 1 (art. 3 : « 5 et plus »)
  const ART3 = {
    cuisine: [75, 90, 105, 120, 135, 135, 135],
    sdb: [15, 15, 30, 30, 30, 30, 30],
    sde: [15, 15, 15, 15, 15, 15, 15],
    wcUnique: [15, 15, 15, 30, 30, 30, 30],
    wcMultiple: [15, 15, 15, 15, 15, 15, 15]
  };
  // Art. 4 : débits réduits
  const CUISINE_REDUIT = [20, 30, 45, 45, 45, 45, 45];
  const TOTAL_REDUIT = [35, 60, 75, 90, 105, 120, 135];
  const TOTAL_PLANCHER_MODULE = [10, 10, 15, 20, 25, 30, 35]; // hygroréglable

  // --------------------------- Bouches hygroréglables (données constructeur)
  // k : pièce ; min-max : plage en m³/h ; pointe : débit complémentaire
  const HYGRO = [
    ['al-c31', 'Aldes Bahia C31 (F1)', 'cuisine', 10, 50, 75],
    ['al-c32', 'Aldes Bahia C32', 'cuisine', 10, 50, 90],
    ['al-c36', 'Aldes Bahia C36 (F2)', 'cuisine', 10, 50, 90],
    ['al-c33', 'Aldes Bahia C33 (F3)', 'cuisine', 10, 50, 105],
    ['al-c34', 'Aldes Bahia C34 (F4)', 'cuisine', 10, 50, 120],
    ['al-c35', 'Aldes Bahia C35 (F5 à F7)', 'cuisine', 15, 55, 135],
    ['al-c21', 'Aldes Bahia C21', 'cuisine', 15, 55, 135],
    ['at-c90', 'Atlantic BHC 10/40-90', 'cuisine', 10, 40, 90],
    ['at-c135', 'Atlantic BHC 10/45-135', 'cuisine', 10, 45, 135],
    ['al-b31', 'Aldes Bahia B31', 'bain', 5, 45, null],
    ['al-b32', 'Aldes Bahia B32', 'bain', 5, 45, null],
    ['al-b33', 'Aldes Bahia B33', 'bain', 10, 50, null],
    ['al-b21', 'Aldes Bahia B21', 'bain', 5, 45, null],
    ['al-b22', 'Aldes Bahia B22', 'bain', 10, 50, null],
    ['al-b23', 'Aldes Bahia B23', 'bain', 15, 50, null],
    ['al-bw31', 'Aldes Bahia BW31 (bain + WC)', 'bain', 5, 45, 30],
    ['al-bw32', 'Aldes Bahia BW32 (bain + WC)', 'bain', 10, 50, 30],
    ['al-bw33', 'Aldes Bahia BW33 (bain + WC)', 'bain', 15, 50, 50],
    ['al-bw21', 'Aldes Bahia BW21 (bain + WC)', 'bain', 5, 45, 30],
    ['al-bw22', 'Aldes Bahia BW22 (bain + WC)', 'bain', 15, 50, 50],
    ['at-b540', 'Atlantic BHB 5/40', 'bain', 5, 40, null],
    ['at-b1040', 'Atlantic BHB 10/40', 'bain', 10, 40, null],
    ['at-b1045', 'Atlantic BHB 10/45', 'bain', 10, 45, null],
    ['at-b1545', 'Atlantic BHB 15/45', 'bain', 15, 45, null],
    ['at-bw540', 'Atlantic BHBW 5/40-30 (bain + WC)', 'bain', 5, 40, 30],
    ['at-bw40', 'Atlantic BHBW 15/45-40 (bain + WC)', 'bain', 15, 45, 40],
    ['at-bw45', 'Atlantic BHBW 15/45-45 (bain + WC)', 'bain', 15, 45, 45],
    ['al-w13', 'Aldes Bahia W13 (WC)', 'wc', 5, 5, 30],
    ['at-baw', 'Atlantic BAW 5-30 (WC)', 'wc', 5, 5, 30]
  ].map(a => ({ id: a[0], label: a[1], k: a[2], min: a[3], max: a[4], pointe: a[5] }));

  // Bouches cuisine VMC gaz (Aldes BAZ, Anjos / Atlantic thermoréglables)
  const BOUCHE_GAZ = ['20/75', '30/90', '45/105', '45/120', '45/135', '45/135', '45/135'];

  const PIECES = { cuisine: 'Cuisine', sdb: 'Salle de bains (avec ou sans WC)', sde: 'Autre salle d\'eau', wc: 'WC séparé' };
  const famille = p => p === 'cuisine' ? 'cuisine' : p === 'wc' ? 'wc' : 'bain';

  // ------------------------------------------------------------------- État
  const S = { sys: 'auto', T: 3, wc: 1, unit: 'm3h', diam: 125, pu: '', rows: [], souffle: '', bati: 'col', modules: '' };
  const newRow = p => ({ p, ref: '', base: '', pointe: '', gazIci: false, chaudiere: '' });
  function resetRows() {
    S.rows = [newRow('cuisine'), newRow('sdb'), newRow('wc')];
    if (S.T >= 3) S.rows.splice(2, 0, newRow('sde'));
    S.rows[0].gazIci = true;
  }
  resetRows();

  // ----------------------------------------------------------------- Calcul
  const num = v => (v === '' || v === null || isNaN(parseFloat(v))) ? null : parseFloat(v);
  function debit(v) {
    const n = num(v);
    if (n === null || S.unit === 'm3h') return n;
    const d = num(S.diam);
    return d ? n * Math.PI * Math.pow(d / 2000, 2) * 3600 : null;
  }
  const fmt = n => String(Math.round(n * 10) / 10).replace('.', ',');
  const exigence = (piece, i) => piece === 'wc' ? (S.wc > 1 ? ART3.wcMultiple : ART3.wcUnique)[i] : ART3[piece][i];

  function evaluer() {
    const i = S.T - 1;
    const out = [];
    const add = (etat, txt, row) => out.push({ etat, txt, row });
    let total = 0, complet = true;

    S.rows.forEach((r, n) => {
      const nom = PIECES[r.p];
      const base = debit(r.base), pointe = debit(r.pointe);
      if (base === null) complet = false; else total += base;
      const hygroPossible = S.sys === 'hygro' || (S.sys === 'gaz' && r.p !== 'cuisine' && r.ref);
      const ref = HYGRO.find(h => h.id === r.ref);

      if (hygroPossible) {
        if (!ref) {
          add('nj', `${nom} : référence de bouche inconnue, non jugé (voir l'Avis Technique du produit).`, n);
        } else {
          if (base === null) add('inc', `${nom} : débit hygroréglé non saisi.`, n);
          else if (ref.min === ref.max) add(base >= ref.min ? 'ok' : 'warn', `${nom} : permanent ${fmt(base)} m³/h, fiche ${ref.label} : ${ref.min} m³/h.`, n);
          else if (base >= ref.min && base <= ref.max) add('ok', `${nom} : ${fmt(base)} m³/h dans la plage ${ref.min}-${ref.max} (${ref.label}).`, n);
          else add('warn', `${nom} : ${fmt(base)} m³/h hors plage ${ref.min}-${ref.max} (${ref.label}), à vérifier avec la tolérance de l'Avis Technique.`, n);
          if (ref.pointe) {
            if (pointe === null) add('inc', `${nom} : débit de pointe non saisi.`, n);
            else add(pointe >= ref.pointe ? 'ok' : 'warn', `${nom} : pointe ${fmt(pointe)} m³/h pour ${ref.pointe} m³/h annoncés${pointe >= ref.pointe ? '' : ', à vérifier avec la tolérance'}.`, n);
          }
        }
      } else if (r.p === 'cuisine') {
        const red = CUISINE_REDUIT[i], max = ART3.cuisine[i];
        if (base === null) add('inc', `Cuisine : débit réduit non saisi (minimum ${red}).`, n);
        else add(base >= red ? 'ok' : 'ko', `Cuisine, débit réduit : ${fmt(base)} m³/h pour un minimum de ${red} (art. 4).`, n);
        if (pointe === null) add('inc', `Cuisine : débit de pointe non saisi (minimum ${max}).`, n);
        else add(pointe >= max ? 'ok' : 'ko', `Cuisine, pointe : ${fmt(pointe)} m³/h pour un minimum de ${max} (art. 3).`, n);
      } else {
        const req = exigence(r.p, i);
        if (base === null) add('inc', `${nom} : débit non saisi (minimum ${req}).`, n);
        else add(base >= req ? 'ok' : 'ko', `${nom} : ${fmt(base)} m³/h pour un minimum de ${req} (art. 3).`, n);
      }

      if (S.sys === 'gaz' && r.gazIci) {
        const pu = num(S.pu), ch = debit(r.chaudiere);
        if (pu === null) add('inc', 'Appareil gaz : puissance utile non saisie.', n);
        else {
          const qg = 4.3 * pu;
          if (ch === null) add('inc', `${nom} : débit chaudière en marche non saisi (repère ${fmt(qg)}).`, n);
          else add(ch >= qg ? 'ok' : 'warn', `${nom}, chaudière en marche : ${fmt(ch)} m³/h, ${ch >= qg ? 'atteint' : 'SOUS'} le repère de dimensionnement DTU 68.3 de 4,3 × ${fmt(pu)} kW = ${fmt(qg)} m³/h${ch >= qg ? '' : ' : contrôler la bouche et la notice avant de conclure'}.`, n);
          const limite = S.T === 1 ? 23 : 25;
          if (pu > limite) add('warn', `Puissance ${fmt(pu)} kW : au-delà des ${limite} kW admis par les bouches gaz citées pour ce logement.`, n);
        }
      }
    });

    // Présence des pièces
    if (!S.rows.some(r => r.p === 'cuisine')) add('inc', 'Aucune cuisine contrôlée.');
    if (S.sys === 'gaz' && !S.rows.some(r => r.gazIci)) add('inc', 'Indiquez la pièce où se trouve l\'appareil gaz.');

    // Total en débit réduit
    const mini = (S.sys === 'hygro' ? TOTAL_PLANCHER_MODULE : TOTAL_REDUIT)[i];
    const libelle = S.sys === 'hygro' ? 'plancher légal des systèmes modulants' : 'minimum en débit réduit';
    if (total >= mini) add('ok', `Total des débits de base : ${fmt(total)} m³/h, ${libelle} ${mini} (art. 4).`);
    else if (complet) add('ko', `Total des débits de base : ${fmt(total)} m³/h, sous le ${libelle} de ${mini} (art. 4).`);
    else add('inc', `Total des débits de base : saisie incomplète (${libelle} ${mini}).`);
    return { items: out, total };
  }

  function verdict(items) {
    if (items.some(x => x.etat === 'ko')) return ['error', 'Non conforme sur au moins un point'];
    if (items.some(x => x.etat === 'warn')) return ['warning', 'Points à vérifier avant de conclure'];
    if (items.some(x => x.etat === 'inc' || x.etat === 'nj')) return ['warning', 'Contrôle incomplet : pas de verdict'];
    return ['success', S.sys === 'hygro' ? 'Points contrôlés dans les plages constructeur' : 'Points contrôlés conformes'];
  }

  // Entrées d'air : somme des modules >= QM - Qf
  function besoinEntrees() {
    const i = S.T - 1;
    let qm = 0;
    S.rows.forEach(r => {
      let q = exigence(r.p, i);
      if (S.sys === 'gaz' && r.gazIci && num(S.pu) !== null) q = Math.max(q, 4.3 * num(S.pu));
      qm += q;
    });
    const qf = (S.bati === 'col' ? [20, 30, 40, 50, 60, 70, 80] : [30, 45, 60, 75, 90, 105, 120])[i];
    return { qm, qf, s: Math.max(0, qm - qf) };
  }

  // ---------------------------------------------------------------- Affichage
  const opt = (v, t, cur) => `<option value="${v}"${String(v) === String(cur) ? ' selected' : ''}>${t}</option>`;
  const sel = (key, label, opts, cur, row) => `<div class="form-group"><label>${label}<select class="form-control" data-k="${key}"${row === undefined ? '' : ` data-r="${row}"`}>${opts.map(o => opt(o[0], o[1], cur)).join('')}</select></label></div>`;
  const inp = (key, label, val, row) => `<div class="form-group"><label>${label}<input type="number" min="0" step="any" inputmode="decimal" class="form-control" data-k="${key}"${row === undefined ? '' : ` data-r="${row}"`} value="${val}"></label></div>`;
  const lien = (url, txt) => `<a href="${url}" target="_blank" rel="noopener">${txt}</a>`;

  function formulaire() {
    const u = S.unit === 'ms' ? 'm/s' : 'm³/h';
    let h = `<div class="vc-grid">
      ${sel('sys', 'Système', [['auto', 'Simple flux autoréglable'], ['hygro', 'Hygroréglable (A ou B)'], ['gaz', 'VMC gaz'], ['df', 'Double flux']], S.sys)}
      ${sel('T', 'Logement (pièces principales)', [1, 2, 3, 4, 5, 6, 7].map(n => [n, 'T' + n]), S.T)}
      ${sel('wc', 'WC dans le logement (y compris en salle d\'eau)', [[1, '1'], [2, '2 ou plus']], S.wc)}
      ${sel('unit', 'Unité saisie', [['m3h', 'm³/h'], ['ms', 'm/s (mesuré dans le conduit)']], S.unit)}
      ${S.unit === 'ms' ? inp('diam', 'Diamètre intérieur du conduit (mm)', S.diam) : ''}
      ${S.sys === 'gaz' ? inp('pu', 'Puissance utile de l\'appareil gaz (kW)', S.pu) : ''}
    </div>`;
    if (S.sys === 'gaz') h += `<p class="vc-note">Bouche cuisine gaz usuelle pour un T${S.T} : <strong>${BOUCHE_GAZ[S.T - 1]}</strong> m³/h (${lien(SRC.aldesGaz, 'Aldes BAZ')}, ${lien(SRC.anjosGaz, 'Anjos Thermogaz, 80 à 140 Pa')}). Vérifiez la référence posée.</p>`;

    h += '<h3>Bouches mesurées</h3>';
    S.rows.forEach((r, n) => {
      const ref = HYGRO.find(x => x.id === r.ref);
      const refs = HYGRO.filter(x => x.k === famille(r.p));
      const avecRef = S.sys === 'hygro' || (S.sys === 'gaz' && r.p !== 'cuisine');
      const deuxDebits = r.p === 'cuisine' || (avecRef && ref && ref.pointe);
      h += `<div class="mesure-item"><div class="vc-grid">
        ${sel('p', 'Pièce', Object.entries(PIECES), r.p, n)}
        ${avecRef ? sel('ref', 'Référence de la bouche', [['', S.sys === 'gaz' ? 'Autoréglable' : 'Autre ou inconnue']].concat(refs.map(x => [x.id, x.label])), r.ref, n) : ''}
        ${inp('base', `${r.p === 'cuisine' ? 'Débit réduit / de base' : (avecRef && ref ? 'Débit permanent' : 'Débit mesuré')} (${u})`, r.base, n)}
        ${deuxDebits ? inp('pointe', `Débit de pointe (${u})`, r.pointe, n) : ''}
        ${S.sys === 'gaz' && r.gazIci ? inp('chaudiere', `Chaudière en marche (${u})`, r.chaudiere, n) : ''}
      </div>
      <div class="vc-actions">
        ${S.sys === 'gaz' ? `<label class="vc-check"><input type="checkbox" data-k="gazIci" data-r="${n}"${r.gazIci ? ' checked' : ''}> Appareil gaz raccordé ici</label>` : '<span></span>'}
        <button type="button" class="vc-btn" data-del="${n}">Retirer</button>
      </div></div>`;
    });
    h += '<button type="button" class="vc-btn" data-add="1">+ Ajouter une bouche</button>';
    if (S.sys === 'df') h += `<h3>Soufflage</h3><div class="vc-grid">${inp('souffle', 'Débit total soufflé mesuré (m³/h)', S.souffle)}</div>`;
    return h;
  }

  function resultats() {
    const { items, total } = evaluer();
    const [cls, titre] = verdict(items);
    const etiquette = { ok: 'OK', ko: 'Non conforme', warn: 'À vérifier', inc: 'À saisir', nj: 'Non jugé' };
    let h = `<div class="results-summary ${cls}"><h3>${titre}</h3></div><ul class="vc-list">${items.map(x => `<li class="vc-${x.etat}"><strong class="vc-tag">${etiquette[x.etat]}</strong> ${x.txt}</li>`).join('')}</ul>`;
    if (S.sys === 'df' && num(S.souffle) !== null && total > 0) {
      const e = Math.abs(num(S.souffle) - total) / total * 100;
      h += `<p class="vc-note">Écart soufflage / extraction (débits de base) : <strong>${fmt(e)} %</strong>${e > 10 ? ', au-delà du repère de 10 % : à équilibrer' : ''}. Repère de réglage, pas une exigence de l'arrêté.</p>`;
    }
    if (S.sys === 'hygro') h += '<p class="vc-note">Une valeur dans la plage ne prouve pas que la bouche réagit à l\'humidité. Plage de pression à contrôler : 80 à 160 Pa (Aldes Bahia).</p>';
    if (S.sys === 'gaz') h += `<p class="vc-note"><strong>Sécurité :</strong> ce calcul ne contrôle pas le DSC (obligatoire) ni l'évacuation des produits de combustion. VMC gaz collective : entretien au moins une fois par an et contrôle global au moins tous les 5 ans (${lien(SRC.gazEntretien, 'arrêté du 23 février 2018')}).</p>`;
    return h;
  }

  function reference() {
    const i = S.T - 1;
    return `<table class="technical-table"><tr><th>T${S.T}</th><th>Pointe à atteindre (art. 3)</th><th>Réduit (art. 4)</th></tr>
      <tr><td>Cuisine</td><td>${ART3.cuisine[i]}</td><td>${CUISINE_REDUIT[i]}</td></tr>
      <tr><td>Salle de bains</td><td>${ART3.sdb[i]}</td><td></td></tr>
      <tr><td>Autre salle d'eau</td><td>${ART3.sde[i]}</td><td></td></tr>
      <tr><td>WC (${S.wc > 1 ? 'multiples, chacun' : 'unique'})</td><td>${exigence('wc', i)}</td><td></td></tr>
      <tr><td>Total extrait</td><td></td><td>${TOTAL_REDUIT[i]}${S.sys === 'hygro' ? ` (plancher modulant : ${TOTAL_PLANCHER_MODULE[i]})` : ''}</td></tr></table>`;
  }

  function entrees() {
    if (S.sys === 'df') return '';
    if (S.sys === 'hygro') return '<h3>Entrées d\'air</h3><p class="vc-note">En hygroréglable, leur nombre et leur type sont fixés par l\'Avis Technique du système : non calculé. Elles se posent dans les pièces principales (séjour, chambres).</p>';
    const b = besoinEntrees(), s = num(S.modules);
    return `<h3>Entrées d'air (séjour et chambres)</h3>
      <div class="vc-grid">${sel('bati', 'Bâtiment', [['col', 'Immeuble collectif'], ['ind', 'Maison individuelle']], S.bati)}${inp('modules', 'Somme des modules posés (m³/h sous 20 Pa)', S.modules)}</div>
      <p>Somme à prévoir : au moins <strong>${fmt(b.s)} m³/h</strong> (débit maximal extrait ${fmt(b.qm)} moins fuites ${b.qf}), avec au moins une entrée par pièce principale.
      ${s === null ? '' : (s >= b.s ? ' Somme suffisante.' : ' Somme insuffisante : à vérifier.')}</p>
      <p class="vc-note">Règle de dimensionnement DTU 68.3, ${lien(SRC.entrees, 'résumée par Xpair')}. Jamais d'entrée d'air en cuisine, salle de bains ou WC.</p>`;
  }

  const CONVERT = `<h3>Conversions</h3><div class="vc-grid">
      <div class="form-group"><label>Valeur<input type="number" step="any" class="form-control" id="vcVal"></label></div>
      <div class="form-group"><label>Conversion<select class="form-control" id="vcConv"><option value="m3h-ms">m³/h → m/s</option><option value="ms-m3h">m/s → m³/h</option><option value="pa-mmce">Pa → mm CE</option><option value="mmce-pa">mm CE → Pa</option></select></label></div>
      <div class="form-group"><label>Diamètre (mm)<input type="number" class="form-control" id="vcDiam" value="125"></label></div>
    </div><p id="vcConvRes" aria-live="polite"></p>
    <p class="vc-note">Une pression (Pa) ne se convertit pas en débit sans la courbe de la bouche.</p>`;

  const SECTION = {
    title: 'Vérification des Débits VMC',
    content: `<div class="section-container" id="vc-root">
      <h2 class="section-title">Vérification des débits VMC</h2>
      <p>Saisissez les débits mesurés. Sans règle ou fiche produit, le point n'est pas jugé.</p>
      <div id="vc-form"></div><div id="vc-res" aria-live="polite"></div><div id="vc-inlets"></div>
      <h3>Valeurs de référence (m³/h)</h3><div id="vc-ref"></div>
      ${CONVERT}
      <h3>Sources</h3>
      <ul>
        <li>${lien(SRC.arrete, 'Arrêté du 24 mars 1982 modifié, aération des logements (art. 3 et 4)')}</li>
        <li>Bouches hygroréglables : ${lien(SRC.aldes, 'Aldes Bahia Curve')}, ${lien(SRC.atlantic, 'Atlantic (maison individuelle)')}</li>
        <li>VMC gaz : ${lien(SRC.dtuGaz, 'NF DTU 68.3 P1-1-3, § 5 (reproduction en ligne non officielle)')}</li>
      </ul>
      <p class="vc-note">Aide au contrôle : les tolérances de mesure ne sont pas appliquées. La notice et l'Avis Technique du produit posé restent la référence.</p>
    </div>`
  };

  // script.js remplace window.vmcContent au DOMContentLoaded : on s'enregistre après lui
  function enregistrer() {
    window.vmcContent = window.vmcContent || {};
    window.vmcContent['verification-debit'] = SECTION;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enregistrer);
  else enregistrer();

  // querySelector : le site redéfinit getElementById et crée des éléments vides
  const el = id => document.querySelector('#' + id);
  function renderResults() {
    el('vc-res').innerHTML = resultats();
  }
  function render() {
    if (!el('vc-root')) return;
    el('vc-form').innerHTML = formulaire();
    el('vc-ref').innerHTML = reference();
    el('vc-inlets').innerHTML = entrees();
    renderResults();
  }
  function convertir() {
    const v = num(el('vcVal').value), c = el('vcConv').value, d = num(el('vcDiam').value);
    let t = '';
    if (v !== null) {
      const a = d ? Math.PI * Math.pow(d / 2000, 2) : null;
      if (c === 'm3h-ms' && a) t = `${fmt(v)} m³/h = ${(v / 3600 / a).toFixed(2)} m/s`;
      if (c === 'ms-m3h' && a) t = `${fmt(v)} m/s = ${fmt(v * a * 3600)} m³/h`;
      if (c === 'pa-mmce') t = `${fmt(v)} Pa = ${(v / 9.80665).toFixed(2)} mm CE`;
      if (c === 'mmce-pa') t = `${fmt(v)} mm CE = ${fmt(v * 9.80665)} Pa`;
    }
    el('vcConvRes').textContent = t;
  }

  function saisie(e) {
    const t = e.target;
    if (!t.closest || !t.closest('#vc-root')) return;
    if (/^vc(Val|Conv|Diam)$/.test(t.id)) return convertir();
    const k = t.dataset.k;
    if (!k) return;
    const r = t.dataset.r === undefined ? null : S.rows[+t.dataset.r];
    const structurel = t.tagName === 'SELECT' || t.type === 'checkbox';
    // Les listes et cases sont traitées sur « change », les nombres sur « input »
    if (structurel !== (e.type === 'change')) return;
    const val = t.type === 'checkbox' ? t.checked : t.value;
    if (r) {
      if (k === 'gazIci' && val) S.rows.forEach(x => { x.gazIci = false; x.chaudiere = ''; });
      r[k] = val;
      if (k === 'p') r.ref = '';
    } else {
      S[k] = (k === 'T' || k === 'wc') ? +val : val;
      if (k === 'T') resetRows();
      if (k === 'sys') S.rows.forEach(x => { x.ref = ''; });
    }
    if (structurel) return render();
    renderResults();
    if (k === 'modules' || k === 'pu') {
      // Met à jour le bilan des entrées d'air sans perdre le curseur
      if (k === 'pu') el('vc-inlets').innerHTML = entrees();
    }
  }

  document.addEventListener('input', saisie);
  document.addEventListener('change', e => {
    saisie(e);
    if (e.target.dataset && e.target.dataset.k === 'modules') el('vc-inlets').innerHTML = entrees();
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#vc-root button');
    if (!b) return;
    if (b.dataset.add) S.rows.push(newRow('wc'));
    else if (b.dataset.del !== undefined) S.rows.splice(+b.dataset.del, 1);
    render();
  });
  document.addEventListener('contentLoaded', e => {
    if (e.detail.section === 'verification-debit') render();
  });
})();
