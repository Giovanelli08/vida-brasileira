const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 40, seed = 53, g = 'M', m = 900000, fe = 'catolica', sub, trad, uf = 'Bahia', reg = 'NE', extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}, querySelectorAll: () => []
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,ageUp,ACTS,occ,year,RLG,FES,INTOL,EV_CARGO,EV_TP,EV_TENTA,ACOES_TP,ACOES_COR,BENCAOS,ODUS,ORIXAS,NKISI,VODUN,
      rv,RL,rlgTrilhas,rlgTri,rlgGrau,rlgProx,rlgOf,rlgCargo,rlgTitulo,bloqueioSubir,subirRlg,bloqueioIni,comecarIni,fecharIni,bloqueioFundar,abrirTemplo,meuTemplo,anoTemplo,anoRlg,anoLote021,
      renderRlg,executarRlg,executarAcao,servicosR,ritosR,somR,investigacaoRlg,converterFe,eventoRlg,novaFe,minoriaFe,marcosFe,eventoIntolerancia,ficha021,infoEvento,votoConclave,jogarBuzios,estaPreso,rvOps,
      aba:x=>{rlgAba=x},ativ:x=>{atvAba=x},folha:k=>{sheet=k;renderSheet();return $('acts').innerHTML},fechar:()=>{open=false;Q.length=0}};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math, setTimeout: () => 0, clearTimeout() {} };
  vm.runInNewContext(setup, ctx);
  const j = ctx.api;
  j.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Salvador', uf, reg, cor: 'Parda', cls: 1, seed,
    s: { fel: 80, sau: 90, int: 80, apa: 70 }, m, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'curto', hc: '#222222', sh: '#223322' }, ed: 3, casaP: 0,
    fe: { id: fe, origem: fe, fervor: 90, com: 80, conv: [], intol: 0, freq: 0, ...(sub ? { sub } : {}) }, ...extra
  });
  j.personagem().ultimoRelatorio = {};
  if (trad) j.rv().trad = trad;
  return j;
}
const roda = (j, i = 0) => { let n = 0; while (j.Q.length && n++ < 200) { const q = j.Q.shift(); if (!q.ch?.length) continue; const L = q.ch.filter(c => !(typeof c[2] === 'function' ? c[2]() : c[2])); (L[i % L.length] || q.ch[0])[1](); } return n; };
const chaves = { catolica: 'catolica', evangelica: 'evangelica', espirita: 'espirita', umbanda: 'umbanda', candomble: 'candomble', judaica: 'judaica', islamica: 'islamica', budista: 'budista', satanismo: 'satanismo', secular: 'ateismo' };
const abrir = (id, o = {}) => id.startsWith('o_') ? jogo({ fe: 'outras', sub: id.slice(2), ...o }) : jogo({ fe: chaves[id], ...o });
const EFE = new Set(['$', 'f', 'co', 're', 'ax', 'com', 'cor', 'sus', 'sujo', 'tf', 'tc', 'tr', 'seg', 'par', 'fel', 'sau', 'int', 'apa']);
const checaOps = (ops, onde) => {
  assert.ok(Array.isArray(ops) && ops.length >= 2, onde + ': opções');
  for (const o of ops) {
    assert.equal(typeof o[0], 'string', onde); assert.equal(typeof o[2], 'string', onde + ' · ' + o[0]);
    for (const k of Object.keys(o[1])) assert.ok(EFE.has(k), onde + ': efeito ' + k);
    if (o[3] !== undefined) { assert.ok(o[3] > 0 && o[3] < 1, onde); assert.equal(typeof o[5], 'string', onde + ': texto de falha'); for (const k of Object.keys(o[4])) assert.ok(EFE.has(k), onde + ': efeito ' + k); }
  }
};
const TODAS = Object.keys(jogo().RLG);

test('dezessete tradições têm escada, serviços, ritos, provas, eventos, sombras e casa própria', () => {
  const j = jogo();
  assert.equal(TODAS.length, 17);
  for (const id of TODAS) {
    const r = j.RLG[id];
    for (const c of ['n', 'ico', 'cor', 'd', 'forca', 'fiel', 'estudo']) assert.ok(r[c], `${id}.${c}`);
    for (const [k, t] of Object.entries(r.tr)) {
      assert.ok(t.n && t.ico && t.d && t.g.length >= 3, `${id}.${k}`);
      let of = 0; for (const g of t.g) { assert.ok(g.of >= of, `${id}.${k}: ${g.n} não perde poder`); of = g.of; assert.ok(['ped', 'nom', 'voto', 'rito'].includes(g.m), g.n); }
      for (const tr of t.trad || []) assert.ok(r.trads[tr], `${id}.${k}: tradição ${tr}`);
    }
    assert.ok(r.serv.length >= 3 && r.rit.length >= 4, id);
    assert.equal(new Set(r.serv.map(x => x.k)).size, r.serv.length, id + ' serviços'); assert.equal(new Set(r.rit.map(x => x.k)).size, r.rit.length, id + ' ritos');
    for (const s of r.serv) for (const [sit, ops] of s.s || []) { assert.ok(sit.length > 15); checaOps(ops, `${id}/${s.k}`); }
    for (const x of r.rit) { assert.ok(j.BENCAOS[x.b], `${id}/${x.k}`); assert.ok(x.ab || x.t[0].length > 10, `${id}/${x.k}`); }
    assert.ok(r.quiz.length >= 6, id); for (const q of r.quiz) assert.equal(new Set(q).size, 4, `${id}: ${q[0]}`);
    assert.ok(r.ev.length >= 2, id); for (const e of r.ev) checaOps(e.ops, `${id}/${e.k}`);
    assert.ok(r.som.produto.length >= 3 && r.som.farsa.length === 4 && r.som.volta.length === 2 && r.som.quem, id);
    if (r.tp) { assert.ok(r.tp.niv.length === 5 && r.tp.nomes.length >= 3 && r.tp.contrib && r.tp.festa.length === 4, id); checaOps(r.tp.festa[3], id + '/festa'); for (let i = 1; i < 5; i++) assert.ok(r.tp.niv[i][1] > r.tp.niv[i - 1][1] && r.tp.niv[i][2] > r.tp.niv[i - 1][2], id); }
    else assert.ok(r.semTp, id);
  }
  const ks = [...TODAS.flatMap(id => j.RLG[id].ev), ...j.EV_CARGO, ...j.EV_TP, ...j.EV_TENTA].map(e => e.k);
  for (const e of [...j.EV_CARGO, ...j.EV_TP, ...j.EV_TENTA]) checaOps(e.ops, e.k);
  assert.equal(new Set(ks).size, ks.length, 'eventos sem chave repetida');
  assert.equal(j.ODUS.length, 17); assert.equal(j.ORIXAS.length, 13); assert.equal(j.NKISI.length, 13); assert.equal(j.VODUN.length, 13);
});

test('todos os degraus de todos os caminhos podem ser alcançados', () => {
  let n = 0;
  for (const id of TODAS) for (const g of ['M', 'F']) for (const trad of Object.keys(jogo().RLG[id].trads || { x: 1 })) {
    const base = abrir(id, { g, age: 75 }), v0 = base.rv(); if (base.RL().trads) v0.trad = trad;
    const trilhas = base.rlgTrilhas(); assert.ok(trilhas.length, `${id}/${trad}/${g} tem ao menos um caminho`);
    for (const [k] of trilhas) {
      const j = abrir(id, { g, age: 75 }), v = j.rv(), p = j.personagem(); if (j.RL().trads) v.trad = trad;
      v.tri = k; v.ini = 2000; if (id === 'candomble') v.x.ori = 3;
      if (id === 'evangelica' && k === 'ind') { j.abrirTemplo('Casa', { fi: 30, rep: 60 }, ''); j.meuTemplo().fil = 6; v.tri = k; v.g = -1; v.trad = 'indep'; }
      const total = j.rlgTri().g.length;
      for (let i = 0; i < total * 60 && v.g < total - 1; i++) {
        Object.assign(v, { conh: 100, resp: 100, ag: 40, usos: {} }); p.fe.fervor = 100; p.fe.com = 100; p.m = 5e6; j.fechar();
        const m = j.bloqueioSubir(); assert.equal(m, '', `${id}/${k}/${v.g + 1}: ${m}`);
        j.subirRlg(); let z = 0;
        while (j.Q.length && z++ < 9) { const q = j.Q.shift(); const certa = j.RL().quiz.find(x => q.x === x[0]); (q.ch.find(c => certa && c[0] === certa[1]) || q.ch[0])[1](); }
      }
      assert.equal(v.g, total - 1, `${id}/${trad}/${g}/${k} parou em ${j.rlgCargo()}`); n += total;
    }
  }
  assert.ok(n > 200, `${n} degraus percorridos`);
});

test('todas as abas aparecem e todos os serviços, rituais, sombras e ações da casa funcionam', () => {
  for (const id of TODAS) for (let i = 0; i < 4; i++) {
    const j = abrir(id, { seed: 90 + i, g: i % 2 ? 'F' : 'M', age: 45 }), v = j.rv(), p = j.personagem();
    if (j.RL().trads) v.trad = Object.keys(j.RL().trads)[i % Object.keys(j.RL().trads).length];
    const L = j.rlgTrilhas(); v.tri = L[i % L.length][0]; v.g = j.rlgTri().g.length - 1; v.ini = 2000; v.conh = 60; v.resp = 60;
    if (j.RL().tp) { j.abrirTemplo('Casa Teste', { fi: 40, rep: 60 }, 'ok'); const t = j.meuTemplo(); t.cx = 400000; t.reg = 2020; t.eq = [{ n: 'Ana Reis', g: 'F', c: 'x', hab: 70, leal: 60 }]; }
    p.colegas = [{ id: 'c1', n: 'Rui Lima', g: 'M', a: 40, rel: 50, confianca: 50, romance: 0, vivo: true, papel: 'Colega', historico: [], interesses: [], vinculo: 'Colega' }];
    for (const aba of ['cam', 'srv', 'rit', 'tpl', 'som']) {
      j.aba(aba); const h = j.renderRlg();
      assert.ok(h.length > 200, `${id}/${aba}`); assert.ok(!/undefined|NaN|\[object|\bnull\b/.test(h), `${id}/${aba}: ${h.match(/.{40}(undefined|NaN|\[object|null).{20}/)?.[0]}`);
      assert.ok(!/>[^<]*\|[^<]*</.test(h), `${id}/${aba}: gênero sem resolver ${h.match(/>[^<]*\|[^<]*</)?.[0]}`);
      assert.ok(!h.includes('@'), `${id}/${aba}`);
      for (const [, k] of h.matchAll(/data-k="(cre:[^"]+)"/g)) {
        if (/^cre:(aba|deixar|trad|trilha|sub|subir|cor:lavar|tp:suc)/.test(k)) continue;
        j.fechar(); p.m = 900000; v.usos = {}; j.somR().sus = 20; const t = j.meuTemplo(); if (t) t.cx = 400000;
        j.executarAcao(k);
        for (const q of j.Q) { assert.ok(!/undefined|@/.test(q.x + q.t + q.ch.map(c => c[0]).join()), `${k}: ${q.x}`); }
        roda(j, i);
        if (j.estaPreso()) p.prisao.restantes = 0;
      }
    }
    for (const [, l] of p.log.flatMap(y => y.l).entries()) assert.ok(!/undefined|NaN|\[object|@/.test(l[0]), `${id}: ${l[0]}`);
  }
});

test('todas as opções de todos os eventos produzem texto pronto', () => {
  for (const id of TODAS) for (const g of ['M', 'F']) {
    const j = abrir(id, { g }); j.rv();
    if (j.RL().tp) j.abrirTemplo('Casa Teste', { fi: 40, rep: 60 }, 'ok');
    for (const e of [...j.RL().ev, ...j.EV_CARGO, ...j.EV_TP, ...j.EV_TENTA]) for (const o of j.rvOps(e.ops, 'x')) { const r = o[1](); assert.ok(r[0].length > 5 && !/undefined|@|NaN/.test(r[0]), `${id}/${e.k}: ${r[0]}`); }
  }
});

test('satanismo é religião legal e minoritária: proíbe ferir, sofre preconceito e exige 18 anos', () => {
  const j = jogo({ fe: 'satanismo', age: 17 });
  assert.ok(j.FES.satanismo && j.INTOL.satanismo.length && j.minoriaFe() && j.marcosFe('satanismo').length);
  assert.match(j.RLG.satanismo.d, /proíbem ferir crianças e animais/);
  assert.match(j.bloqueioIni(), /18 anos/);
  assert.match(j.RLG.satanismo.ev.find(e => e.k === 'radicalS').ops[0][0], /Expulsar/);
  assert.equal(Object.keys(j.RLG.satanismo.trads).length, 4);
});

test('regras próprias: celibato do padre, voto do conclave e nome de papa', () => {
  const j = jogo({ age: 60 }), v = j.rv(), p = j.personagem();
  p.par = { id: 'p1', n: 'Bia Reis', g: 'F', a: 50, rel: 80, confianca: 70, romance: 80, vivo: true, cas: 0, historico: [], interesses: [], papel: 'Par' };
  v.ini = 2000; v.tri = 'clero'; v.g = 3; v.ag = 5; v.conh = 99; v.resp = 99;
  assert.match(j.bloqueioSubir(), /celibato/);
  j.fechar(); assert.equal(j.anoRlg(), true); assert.match(j.Q[0].t, /O voto e o amor/);
  j.Q.shift().ch[1][1](); assert.equal(v.g, -1, 'pedir dispensa tira o cargo'); assert.ok(p.par, 'e mantém o relacionamento');
  p.par = null; v.tri = 'clero'; v.g = 9; v.resp = 100; v.conh = 100;
  let papa = false; for (let i = 0; i < 400 && !papa; i++) { j.fechar(); const r = j.votoConclave(.1); if (j.Q.length) { j.Q.shift().ch[2][1](); papa = true; } else assert.match(r[0], /Fumaça/); }
  assert.ok(papa); assert.equal(j.rlgTitulo(), 'Papa João XXIV'); assert.equal(j.occ(), 'Papa João XXIV');
  j.aba('cam'); assert.match(j.renderRlg(), /encíclica/);
  j.fechar(); assert.ok(j.executarAcao('cre:x:enc')); assert.match(j.Q[0].t, /encíclica/);
});

test('cada tradição tem as suas próprias regras de governo', () => {
  const nomes = (id, g, trad) => { const j = abrir(id, { g }); if (trad) j.rv().trad = trad; return j.rlgTrilhas().flatMap(([, t]) => t.g.map(x => x.n)).join(' '); };
  assert.ok(!/Padre|Bispo/.test(nomes('catolica', 'F'))); assert.match(nomes('catolica', 'F'), /Superior/);
  assert.match(nomes('evangelica', 'F', 'met'), /Bispa/); assert.ok(!/Pastor/.test(nomes('evangelica', 'F', 'pres')));
  assert.match(nomes('candomble', 'M', 'ketu'), /Ogã/); assert.match(nomes('candomble', 'F', 'ketu'), /Ekedi/);
  assert.match(nomes('islamica', 'M', 'xia'), /Aiatolá/); assert.match(nomes('judaica', 'F', 'ref'), /Rabina/); assert.ok(!/Rabina/.test(nomes('judaica', 'F', 'ort')));
  const ccb = abrir('evangelica', { trad: 'ccb' }); for (const [, t] of ccb.rlgTrilhas()) assert.ok(t.g.every(g => !g.sal), 'na Congregação ninguém recebe'); assert.match(ccb.bloqueioFundar(), /Congregação/);
  assert.ok(Object.values(ccb.RLG.espirita.tr).every(t => t.g.every(g => !g.sal)), 'no espiritismo tudo é gratuito');
  assert.match(abrir('o_tj').bloqueioFundar(), /não abre casas/);
});

test('dá para fundar igreja e terreiro, e só quem tem fundamento abre casa de santo', () => {
  const e = abrir('evangelica', { trad: 'bat' }); e.rv().ini = 2010;
  assert.equal(e.bloqueioFundar(), ''); e.fechar(); assert.ok(e.executarAcao('cre:fundar')); e.Q.shift().ch[0][1](); e.Q.shift().ch[0][1]();
  assert.ok(e.meuTemplo().fi >= 18); assert.equal(e.rlgCargo(), 'Pastor fundador'); assert.equal(e.rv().trad, 'indep');
  const c = abrir('candomble', { trad: 'ketu', g: 'F' }), v = c.rv(); v.ini = 2000; assert.match(c.bloqueioFundar(), /decá/);
  v.tri = 'santo'; v.g = 6; assert.equal(c.bloqueioFundar(), ''); assert.equal(c.rlgCargo(), 'Ialorixá');
  for (let i = 0; i < 12; i++) { e.fechar(); e.rv().feitos = 5; e.meuTemplo().reg = 2020; e.anoTemplo(); if (!e.meuTemplo()) break; }
  assert.ok(e.meuTemplo().fi > 25, 'casa bem cuidada cresce: ' + e.meuTemplo().fi);
});

test('corrupção rende dinheiro, aumenta a suspeita e pode acabar em prisão; arrepender-se tem caminho', () => {
  const j = abrir('evangelica', { trad: 'neo' }), v = j.rv(), p = j.personagem(); v.ini = 2000; v.tri = 'neo'; v.g = 4;
  j.abrirTemplo('Casa', { fi: 800, rep: 60 }, ''); j.meuTemplo().cx = 200000; const m0 = p.m;
  j.fechar(); assert.ok(j.executarAcao('cre:cor:caixa')); j.Q.shift().ch[2][1]();
  const s = j.somR(); assert.ok(p.m > m0 + 100000 && s.cor >= 16 && s.sus >= 26 && s.sujo > 100000); assert.equal(j.meuTemplo().cx, 40000);
  const cor = s.cor; j.fechar(); assert.ok(j.executarAcao('cre:cor:arrepender')); assert.ok(s.cor < cor && s.sujo < 90000);
  let presos = 0, livres = 0;
  for (let i = 0; i < 40; i++) { const k = abrir('evangelica', { seed: 300 + i }); k.rv().g = 1; k.rv().tri = 'bat'; k.rv().trad = 'bat'; Object.assign(k.somR(), { cor: 80, sus: 90, sujo: 90000 }); k.fechar(); k.investigacaoRlg(); k.Q.shift().ch[i % 2 ? 2 : 0][1](); if (k.estaPreso()) { presos++; assert.equal(k.rv().g, -1); } else livres++; }
  assert.ok(presos >= 8 && livres >= 20, `${presos} presos, ${livres} livres`);
});

test('trocar de fé deixa cargo e casa, mas guarda a trajetória e permite voltar', () => {
  const j = abrir('umbanda', { trad: 'trad' }), v = j.rv(), p = j.personagem(); v.ini = 2000; v.tri = 'corrente'; v.g = 4; j.abrirTemplo('Tenda', { fi: 30, rep: 60 }, '');
  const r = j.converterFe('budista', 'escolha'); assert.match(r[0], /deixou o posto de Pai de santo/); assert.match(r[0], /Tenda passou para outras mãos/);
  assert.equal(p.fe.tp, null); assert.equal(p.fe.tpH.length, 1); assert.equal(j.rv().g, -1); assert.equal(j.RL().n, 'Budista');
  j.converterFe('umbanda', 'escolha'); assert.equal(j.rv().ini, 2000, 'a iniciação continua valendo'); assert.ok(j.rv().hist.length >= 2);
});

test('save antigo abre sem perder nada, e a aba de fé aparece em Atividades', () => {
  const j = jogo({ age: 30 }), p = j.personagem(); assert.equal(p.fe.v, undefined, 'abrir a ficha não mexe no save'); assert.equal(j.occ(), 'Sem ocupação'); assert.equal(p.fe.v, undefined);
  const h = j.folha('a'); assert.match(h, /data-k="ativ:fe"/); assert.match(h, /data-k="m21:fe-abrir"/); assert.ok(!/data-k="fe:ir"/.test(h), 'as ações de fé moram na aba Fé');
  assert.ok(j.executarAcao('m21:fe-abrir')); const f = j.folha('a'); assert.match(f, /data-k="fe:ir"/); assert.match(f, /cre:aba:som/);
  const o = jogo({ fe: 'outras' }); o.ativ('fe'); assert.match(o.folha('a'), /cre:sub/); o.fechar(); assert.ok(o.executarAcao('cre:sub')); o.Q.shift().ch[4][1](); assert.equal(o.personagem().fe.sub, 'wicca'); assert.match(o.folha('a'), /Wicca/);
  const crianca = jogo({ age: 9 }); crianca.ativ('fe'); const hc = crianca.folha('a'); assert.ok(!/cre:aba:som/.test(hc), 'criança não vê o lado sombrio'); crianca.fechar(); assert.equal(crianca.executarAcao('cre:cor:caixa'), false);
  assert.equal(j.infoEvento('Fé · ✨ Teste', '').tag, 'Fé');
});

test('vidas religiosas simuladas de 20 a 90 anos não quebram', () => {
  for (const id of TODAS) for (let i = 0; i < 3; i++) {
    const j = abrir(id, { age: 20, seed: 700 + i * 17, g: i % 2 ? 'F' : 'M', m: 60000 }), p = j.personagem();
    for (let a = 0; a < 70 && p.vivo && j.personagem(); a++) {
      j.fechar(); p.age++; p.s.sau = 80; p.used = [];
      j.anoLote021(); roda(j, a + i);
      if (j.estaPreso()) { p.prisao.restantes = Math.max(0, p.prisao.restantes - 1); continue; }
      if (!p.vivo || !j.personagem()) break; // morreu, e a janela de fim de vida foi fechada
      if (!j.RL()) continue;
      const v = j.rv(); if (j.RL().trads && !v.trad) v.trad = Object.keys(j.RL().trads)[i]; if (!v.tri) { const L = j.rlgTrilhas(); if (L.length) v.tri = L[a % L.length][0]; }
      for (const aba of ['cam', 'srv', 'rit', 'tpl', 'som']) { j.aba(aba); const h = j.renderRlg(), ks = [...h.matchAll(/data-k="(cre:[^"]+)"(?![^>]*disabled)/g)].map(x => x[1]).filter(k => !/aba|deixar|trilha|cre:trad|sub$|suc/.test(k)); for (const k of ks.filter((_, z) => z % 3 === (a + i) % 3)) { if (!p.vivo || !j.personagem()) break; j.fechar(); j.executarAcao(k); roda(j, a); } if (!j.personagem()) break; }
      if (!j.personagem()) break;
      for (const c of ['conh', 'resp', 'axe']) assert.ok(v[c] >= 0 && v[c] <= 100, c); for (const c of ['cor', 'sus']) assert.ok(j.somR()[c] >= 0 && j.somR()[c] <= 100, c);
      assert.ok(Number.isFinite(p.m), `${id}: dinheiro`); JSON.stringify(p.fe);
    }
  }
});
