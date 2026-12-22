const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const src = html.match(/<script>([\s\S]*?)<\/script>/)[1].replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,MZ_EST,MZ_TEMAS,MZ_TEMA_EST,MZ_PISTAS,MZ_PECAS,MZ_INST,MZ_LEADS,MZ_BAIXOS,MZ_KITS,MZ_LEV,MZ_SEC,mzGerar,mzVazio,mzSilabas,mzCompassos,mzVozDe,mzLinhas,mzRima,mzPasso,mzOn,mzBit,mzAvaliar,mzPronta,mzNotasShow,mzNotaShow,mzCapa,mzFala,mzFalaVel,mzMixCru,mzWav,
      EVENTOS_FAMA,NICHOS,FORMATOS,postar,totalSeg,nichoAtual,renderRedes,muCriarRedes,muTemasPost,muTituloPost,muPosta,muArroba,muPostAuto,muTurneFim,MU_FEATS,muFeats,muFeat,muFeatChance,muConvidar,muNomeObra,MU_SELOS,MU_CONTR,MU_FEST,MU_SHOWS,EVENTOS_MUS,ACOES_MUS,muComecar,muAuto,muLancar,muQ,muPos,muPropostas,muOferta,muAssinar,muMulta,muSairSelo,muMestres,muShowFim,muTurneFim,muGaveta,muLancadas,muObra,muMusica,muReavaliar,anoMusica,renderMusica,executarMusica,executarAcao,occ,ctxCarreira,ageUp,person,prepararNPC,muPode,abrirProjeto,setAba:v=>{carreiraAba=v}};}
`);
const script = new vm.Script(src);

function jogo({ age = 22, g = 'F', seed = 7, m = 300000, extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { if (typeof c === 'string') this.textContent = (this.textContent || '') + c; else this.children.push(c); }, focus() {}, querySelector() {}
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  script.runInNewContext(ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 60, sau: 90, int: 60, apa: 70 }, m, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1, sch: null, ...extra
  });
  const p = api.personagem(), mc = () => elements.get('mc')?.children || [];
  const clicar = re => { const b = mc().find(b => !b.disabled && re.test(b.textContent)); assert.ok(b, 'botão ' + re + ' em: ' + mc().map(b => b.textContent).join(' | ')); b.onclick(); };
  const esvaziar = () => { let n = 0; while (api.Q.length && n++ < 60) { const b = mc().find(b => !b.disabled); if (!b) break; b.onclick(); } return n; };
  const artista = (o = {}) => { api.muComecar({ nome: 'Fulana', fmt: 'solo', est: 'forro', voz: 'aguda', ...o }); return p.mus; };
  const compor = (est = 'forro', q) => { api.muAuto(est, api.MZ_TEMA_EST[est][0]); clicar(/Gravar em casa/); const o = p.mus.obras.at(-1); if (q) { o.cr = q; o.pg = 0; } return o; };
  return { api, p, clicar, esvaziar, artista, compor, mc };
}
const copia = x => JSON.parse(JSON.stringify(x));

test('os 20 estilos geram músicas completas, iguais para a mesma semente', () => {
  const { api } = jogo();
  assert.equal(Object.keys(api.MZ_EST).length, 20);
  for (const [k, e] of Object.entries(api.MZ_EST)) {
    const a = api.mzGerar(k, 99, {}), b = api.mzGerar(k, 99, {});
    assert.deepEqual(copia(a), copia(b), k);
    assert.ok(a.bpm >= e.bpm[0] && a.bpm <= e.bpm[1], k + ' bpm');
    assert.ok(api.MZ_KITS[a.kit] && api.MZ_INST[a.ac.i] && api.MZ_LEADS[a.ml.i] && api.MZ_BAIXOS[a.bx.i] && api.MZ_LEV[a.ac.l], k + ' instrumentos');
    for (const p of ['A', 'B']) {
      for (const [z, l] of Object.entries(a.bt[p])) assert.ok(api.MZ_PECAS[z] && /^[.xX]{16}$/.test(l), k + ' ' + z);
      assert.match(a.bx[p], /^[.1358]{16}$/);
      assert.ok(a.ml[p].every(([s, g, d]) => s >= 0 && s < 32 && g >= 0 && g <= 9 && d > 0), k + ' riff');
      assert.ok(a.vz[p].every(([s, g, d]) => s >= 0 && s < 64 && g >= 0 && g <= 9 && d > 0), k + ' voz');
    }
    for (const t of api.MZ_TEMA_EST[k]) assert.ok(api.MZ_TEMAS[t], k + ' tema ' + t);
    assert.ok(api.mzPronta(a) && a.t);
  }
});

test('a voz canta exatamente a letra escrita, sílaba por sílaba', () => {
  const { api } = jogo(), m = api.mzGerar('mpb', 3, {});
  const sil = (t) => Array.from(api.mzSilabas(t), x => x.s);
  assert.deepEqual(sil('Hoje a rua virou baile'), ['Ho', 'je', 'a', 'ru', 'a', 'vi', 'rou', 'bai', 'le']);
  assert.deepEqual(sil('quero cantar'), ['que', 'ro', 'can', 'tar']);
  const ouve = [];
  for (let c = 0; c < 4; c++) for (let s = 0; s < 16; s++) for (const e of api.mzPasso(m, 'v1', api.mzOn('vz'), c, s)) { assert.equal(e.t, 'vz'); ouve.push(e.s); }
  assert.deepEqual(ouve.map(x => x.toLowerCase()), sil(m.lt.v1).map(x => x.toLowerCase()));
});

test('nenhuma sílaba se perde: versos com tamanhos bem diferentes da melodia são cantados inteiros', () => {
  const { api } = jogo(), m = api.mzGerar('funk', 21, {});
  const letras = ['Oi', 'Eu\nvou', 'Hoje eu acordei pensando em você de novo na madrugada\ne aí\nliguei\nninguém atendeu o telefone',
    'um dois\ntrês quatro\ncinco seis\nsete oito\nnove dez\nonze doze', 'Minha avó já dizia: "calma, menino!"\nEu não ouvi...\n\nAgora choro'];
  for (const k of ['v1', 'v2', 'rf', 'pt']) for (const t of letras) {
    m.lt[k] = t; const ouve = [], cache = {};
    for (let c = 0; c < 4; c++) for (let s = 0; s < 16; s++) for (const e of api.mzPasso(m, k, api.mzOn('vz'), c, s, cache)) ouve.push(e.s);
    const quer = Array.from(api.mzSilabas(t), x => x.s); let i = 0;
    for (const x of ouve) if (x === quer[i]) i++;
    assert.equal(i, quer.length, k + ': ' + t + ' → ' + ouve.join('-'));
    const v = api.mzVozDe(m, k); assert.equal(new Set(v.map(n => n[0])).size, v.length); assert.ok(v.every(n => n[0] >= 0 && n[0] < 64 && n[2] > 0));
  }
});

test('rimas reconhecidas e máscara do arranjo respeitada', () => {
  const { api } = jogo(), R = api.mzRima;
  for (const [a, b] of [['coração', 'paixão'], ['cantar', 'olhar'], ['saudade', 'cidade'], ['minha', 'rainha']]) assert.equal(R(a), R(b), a + '/' + b);
  assert.notEqual(R('saudade'), R('coração'));
  const m = api.mzGerar('rock', 5, {});
  for (const k of api.MZ_PISTAS) {
    const ts = new Set();
    for (let c = 0; c < 4; c++) for (let s = 0; s < 16; s++) for (const e of api.mzPasso(m, 'rf', api.mzBit(k), c, s)) ts.add(e.t);
    assert.ok([...ts].every(t => t === k), k + ': ' + [...ts]);
  }
});

test('voz falada: uma linha por compasso, com velocidade no ritmo e respeitando a mesa', () => {
  const { api } = jogo(), m = api.mzGerar('rap', 11, {}), on = api.mzOn('vz');
  assert.equal(api.mzFala(m, 'v1', on, 0), null);
  m.vz.fa = 1;
  const l = api.mzLinhas(m.lt.v1);
  for (let c = 0; c < 4; c++) assert.equal(api.mzFala(m, 'v1', on, c).t, l[c]);
  assert.equal(api.mzFala(m, 'v1', api.mzOn('bt'), 0), null);
  m.mix.vz.mu = 1; assert.equal(api.mzFala(m, 'v1', on, 0), null);
  assert.ok(api.mzFalaVel(12, 1.8) > api.mzFalaVel(8, 1.8));
  assert.ok(api.mzFalaVel(60, 1) <= 2.6 && api.mzFalaVel(1, 9) >= .85);
});

test('avaliação: vazio vale pouco, pronto tem teto e o trabalho manual rende mais', () => {
  const { api } = jogo();
  const v = api.mzAvaliar(api.mzVazio('funk', 'aguda'));
  assert.ok(v.total < 35 && v.dicas.length); assert.ok(!api.mzPronta(api.mzVazio('funk', 'aguda')));
  const m = api.mzGerar('funk', 8, {}); m.mao = {};
  const a = api.mzAvaliar(m); m.mao = { bt: 40, ac: 30, nt: 40, lt: 60, mx: 30 };
  const b = api.mzAvaliar(m);
  assert.ok(a.beat <= 70 && a.letra <= 70); assert.ok(b.total > a.total + 8, `${a.total} → ${b.total}`);
  for (const x of [a, b]) for (const k of ['beat', 'harm', 'mel', 'letra', 'arr', 'mix', 'ident', 'orig', 'total']) assert.ok(x[k] >= 0 && x[k] <= 100, k);
});

test('começar: solo, dupla e banda montam a formação certa', () => {
  for (const [fmt, n] of [['solo', 0], ['dupla', 1], ['banda', 3]]) {
    const { p, api, artista } = jogo(); const m = artista({ fmt, est: 'rock' });
    assert.equal(m.membros.length, n); assert.ok(m.ativo && m.nome === 'Fulana');
    assert.equal(api.ctxCarreira(), 'musico');
    api.setAba('mus'); assert.match(api.renderMusica(), /Fulana/);
    assert.ok(p.mus === m);
  }
});

test('idade mínima, prisão e música automática que ocupa pouco no save', () => {
  assert.match(jogo({ age: 7 }).api.muPode(), /8 anos/);
  const { api, p, artista, compor } = jogo(); artista();
  const o = compor();
  assert.ok(!o.m && JSON.stringify(o).length < 260);
  assert.deepEqual(copia(api.muMusica(o)), copia(api.muMusica(o)));
  p.prisao = { ...p.prisao, restantes: 3 }; assert.equal(api.executarAcao('mus:nova'), false);
});

test('compor tem limite por ano e o lançamento gera plays, fama e parada', () => {
  const { api, p, artista, compor } = jogo(); const m = artista();
  for (let i = 0; i < 10; i++) compor('forro', 80);
  assert.equal(new Set(m.obras.map(o => o.t)).size, 10, 'títulos únicos');
  assert.equal(api.ACOES_MUS.find(a => a.k === 'nova').dis(), 'Limite do ano');
  const [t] = api.muLancar(api.muGaveta().slice(0, 8), 'Álbum', 'nada');
  assert.match(t, /Álbum/); assert.equal(m.discos.length, 1); assert.equal(api.muLancadas().length, 8);
  assert.ok(m.fama > 0 && m.ouv > 0 && m.obras[0].str > 0);
  assert.ok(api.muPos(5e7) < api.muPos(1e6));
  m.usos.lanc = 5; assert.ok(api.ACOES_MUS.find(a => a.k === 'lancar').dis());
});

test('contrato: adiantamento é dívida, royalties abatem antes e a gravação muda de dono', () => {
  const { api, p, artista, compor } = jogo(); const m = artista({ est: 'pop' });
  m.fama = 50; m.ouv = 900000;
  assert.ok(api.muPropostas().some(([k]) => k === 'sony'));
  assert.ok(!api.muPropostas().some(([k]) => k === 'mk'), 'MK só para gospel');
  const of = api.muOferta('sony', 'trad'), antes = p.m;
  api.muAssinar('sony', 'trad', of);
  assert.equal(Math.round(p.m - antes), of.adi); assert.equal(m.selo.div, of.adi); assert.ok(api.muMulta() > 0);
  const o = compor('pop', 85); api.muLancar([o], 'Single', 'nada');
  assert.equal(o.mestre, 'selo'); assert.equal(o.roy, .22);
  const div = m.selo.div, caixa = p.m; p.age++; o.str = 2e6; api.anoMusica();
  assert.ok(m.selo.div < div, 'a dívida diminui'); assert.equal(p.m, caixa, 'nada entra enquanto há dívida');
  api.muSairSelo('teste'); assert.equal(m.selo, null); assert.equal(api.muMestres().length, 1);
});

test('distribuidora mantém as gravações com o artista', () => {
  const { api, artista, compor } = jogo(); const m = artista();
  api.muAssinar('onerpm', 'dist', api.muOferta('onerpm', 'dist'));
  const o = compor('forro', 60); api.muLancar([o], 'Single', 'nada'); assert.equal(o.mestre, 'eu'); assert.equal(o.roy, .82);
  api.muSairSelo('fim'); assert.equal(o.roy, .85);
});

test('metas não cumpridas encerram o contrato, e o prazo vence', () => {
  const { api, p, artista } = jogo(); const m = artista({ est: 'pop' }); m.fama = 50;
  api.muAssinar('warner', 't360', { ...api.muOferta('warner', 't360'), anos: 9 });
  p.age++; api.anoMusica(); assert.ok(m.selo, 'primeiro ano é livre');
  for (let i = 0; i < 2; i++) { p.age++; api.anoMusica(); }
  assert.equal(m.selo, null);
});

test('shows: a nota do jogo de ritmo pesa no cachê, e o grupo divide', () => {
  const pagar = (nota, fmt) => { const { api, p, artista } = jogo(); const m = artista({ fmt }); m.fama = 30; const a = p.m; api.muShowFim('casa', { nota, jogou: 1, dif: 1 }, 'Casa'); return p.m - a; };
  assert.ok(pagar(95, 'solo') > pagar(20, 'solo')); assert.ok(pagar(95, 'solo') > pagar(95, 'banda') * 3);
  const { api } = jogo(), s = api.mzNotasShow(api.mzGerar('forro', 4, {}), 1);
  assert.ok(s.notas.length > 15 && s.notas.every((n, i) => n.f >= 0 && n.f < 4 && (!i || n.t > s.notas[i - 1].t)));
  assert.equal(api.mzNotaShow(10, 0, 10), 100); assert.equal(api.mzNotaShow(0, 0, 0), 0);
});

test('barzinho exige 18 anos, e todo estilo tem um festival', () => {
  const { api } = jogo(); assert.equal(api.MU_SHOWS.bar.min, 18);
  for (const e of Object.keys(api.MZ_EST)) assert.ok(api.MU_FEST.some(f => f[1].includes(e)), e);
});

test('todas as escolhas de todos os eventos funcionam', () => {
  const { api, artista } = jogo({ m: 900000 }); const m = artista({ fmt: 'banda', est: 'rock' });
  for (const e of api.EVENTOS_MUS) for (const [r, fn] of e.ch) { const [t] = fn(); assert.ok(t && !/undefined|NaN/.test(t + r + e.x), e.id); }
  for (const v of [m.fama, m.crit, m.garg, ...Object.values(m.hab), ...m.membros.map(x => x.rel)]) assert.ok(v >= 0 && v <= 100);
});

test('integrante infeliz sai, e a dupla vira carreira solo', () => {
  const { api, p, artista } = jogo(); const m = artista({ fmt: 'dupla' }); m.membros[0].rel = 2;
  p.age++; api.anoMusica(); assert.equal(m.membros.length, 0); assert.equal(m.fmt, 'solo');
});

test('trinta anos de carreira sem números quebrados e com save pequeno', () => {
  for (const seed of [3, 21, 77]) {
    const { api, p, artista, compor, esvaziar } = jogo({ seed, m: 2000000 }); const m = artista({ fmt: 'banda', est: 'sertanejo' });
    for (let a = 0; a < 30; a++) {
      for (let i = 0; i < 3; i++) { compor(m.est); api.muLancar([api.muGaveta()[0]], 'Single', 'trafego'); }
      api.muShowFim(m.fama >= 26 ? 'praca' : 'bar', { nota: 70 }, 'x');
      p.age++; api.anoMusica(); esvaziar();
      assert.ok(Number.isFinite(p.m) && Number.isFinite(m.ouv) && m.fama >= 0 && m.fama <= 100, 'ano ' + a);
      assert.doesNotMatch(api.renderMusica(), /undefined|NaN/);
    }
    assert.ok(JSON.stringify(m).length < 60000, 'save ' + JSON.stringify(m).length);
  }
});

test('saves antigos, sem música, abrem e envelhecem normalmente', () => {
  const { api, p } = jogo(); assert.equal(p.mus, undefined);
  assert.match(api.renderMusica(), /20 estilos/); api.anoMusica(); assert.equal(p.mus, undefined);
});

test('feat: todos os estilos têm artistas nos três níveis, sem nomes vazios ou repetidos', () => {
  const { api } = jogo();
  for (const e of Object.keys(api.MZ_EST)) {
    const f = api.muFeats(e); assert.equal(f.length, 3, e);
    for (const l of f) assert.ok(l.length >= 2 && l.every(n => n && n === n.trim()), e);
    const todos = Array.from(f).flatMap(l => Array.from(l)); assert.equal(new Set(todos).size, todos.length, e);
  }
});

test('feat: a janela passa por todos os nomes do estilo e abre outros estilos', () => {
  const { api, artista, clicar, mc } = jogo({ m: 900000 }); const m = artista({ est: 'samba' }); m.fama = 30;
  api.executarMusica('mus:feat'); const vistos = new Set();
  for (let i = 0; i < 4; i++) { for (const b of mc()) { const x = b.textContent.split(' · ')[0]; vistos.add(x); } if (i < 3) clicar(/Ver outros nomes/); }
  for (const n of Array.from(api.muFeats('samba')).flatMap(l => Array.from(l))) assert.ok(vistos.has(n), n);
  clicar(/outro estilo/); clicar(/Rock/); assert.ok(mc().some(b => /Pitty|Capital Inicial|Titãs/.test(b.textContent)));
});

test('feat: só paga quem aceita, entra no nome da música e tem três convites por ano', () => {
  const { api, p, artista, compor } = jogo({ m: 5000000 }); const m = artista({ est: 'pop' }); m.fama = 60;
  let sim = 0, nao = 0;
  for (let i = 0; i < 60 && (!sim || !nao); i++) { m.feat = null; const a = p.m; api.muConvidar('IZA', 2, 'pop'); if (m.feat) { sim++; assert.equal(a - p.m, 150000); } else { nao++; assert.equal(a, p.m); } }
  assert.ok(sim && nao);
  m.feat = { n: 'IZA', al: 1400000 }; const antes = api.muFeatChance('IZA', 2, 'pop'), o = compor('pop', 70), [t] = api.muLancar([o], 'Single', 'nada');
  assert.match(t, /\(feat\. IZA\)/); assert.match(api.renderMusica(), /\(feat\. IZA\)/); assert.equal(m.feat, null);
  assert.ok(api.muFeatChance('IZA', 2, 'pop') > antes);
  m.usos.feat = 3; assert.equal(api.ACOES_MUS.find(a => a.k === 'feat').dis(), 'Limite do ano');
});

test('redes: os perfis nascem com a carreira, e quem já tinha passa a falar de música', () => {
  const a = jogo(); assert.ok(!a.p.social.ativo); a.artista({ nome: 'Lia & Cristal' });
  assert.ok(a.p.social.ativo && a.p.social.nicho === 'musica' && a.api.totalSeg() > 0); assert.equal(a.api.muArroba(), '@liaecristal');
  assert.match(a.api.renderRedes(), /@liaecristal/); assert.match(a.api.renderRedes(), /Música · Forró/);
  const b = jogo(); Object.assign(b.p.social, { ativo: true, nicho: 'games' }); b.p.social.redes.foto = 5000; b.artista();
  assert.equal(b.p.social.nicho, 'musica'); assert.ok(b.p.social.redes.foto >= 5000);
});

test('redes: menor de 13 só ganha perfis quando completa 13, e carreiras antigas também ganham', () => {
  const { api, p, artista } = jogo({ age: 11 }); const m = artista(); assert.ok(!p.social.ativo);
  p.age = 12; api.anoMusica(); assert.ok(!p.social.ativo); p.age = 13; api.anoMusica(); assert.ok(p.social.ativo);
  const v = jogo(); const n = v.artista(); v.p.social.ativo = false; delete n.redes; v.api.executarMusica('mus:voz'); assert.ok(v.p.social.ativo);
});

test('redes: todo post de músico fala da carreira e cita músicas que existem', () => {
  const { api, p, artista, compor } = jogo({ m: 900000 }); const m = artista({ fmt: 'banda', est: 'rock' }); m.fama = 30;
  for (const f of ['foto', 'curto', 'longo', 'live']) { const l = api.muTemasPost(f); assert.ok(l.length >= 3 && l.every(x => typeof x === 'string' && x && !/undefined|null/.test(x)), f); }
  const o = compor('rock', 80); compor('rock', 60); m.feat = { n: 'Pitty', al: 1000 }; api.muLancar([o], 'Single', 'nada');
  for (const f of ['foto', 'curto', 'longo', 'live']) { const l = api.muTemasPost(f); assert.ok(l.some(x => x.includes(o.t)), f); assert.ok(l.every(x => !/undefined|null/.test(x)), f); }
  const ouv = m.ouv, str = o.str; api.postar('foto'); const x = p.social.posts.at(-1);
  assert.ok(api.muTemasPost('foto').includes(x.titulo) || x.titulo); assert.ok(m.ouv >= ouv && o.str >= str);
  const l = new Set(); for (let i = 0; i < 40; i++) l.add(api.muTituloPost('colab')); assert.ok([...l].some(t => /Pitty/.test(t)));
});

test('redes: lançamento, show, contrato e feat viram posts sem gastar o limite do ano', () => {
  const { api, p, artista, compor } = jogo({ m: 5000000 }); const m = artista({ est: 'pop' }); m.fama = 50;
  const cont = JSON.stringify(p.social.contFormato || null), n = () => p.social.posts.length, antes = n();
  const o = compor('pop', 70); api.muLancar([o], 'Single', 'nada'); assert.equal(n(), antes + 1); assert.ok(p.social.posts.at(-1).titulo.includes(o.t));
  api.muShowFim('casa', { nota: 80 }, 'Casa de shows'); assert.match(p.social.posts.at(-1).titulo, /Casa de shows/);
  api.muAssinar('sony', 'lic', api.muOferta('sony', 'lic')); assert.match(p.social.posts.at(-1).titulo, /Sony/);
  assert.equal(JSON.stringify(p.social.contFormato || null), cont);
  for (let i = 0; i < 60; i++) api.muPostAuto('x'); assert.equal(n(), 40);
});

test('redes: os eventos de músico funcionam em todas as escolhas', () => {
  const { api, p, artista, compor } = jogo(); artista(); const o = compor('forro', 70); api.muLancar([o], 'Single', 'nada'); compor('forro', 60);
  p.social.redes.foto = 20000; const ev = api.EVENTOS_FAMA.filter(e => /^mus-/.test(e.id)); assert.equal(ev.length, 3);
  for (const e of ev) { assert.ok(e.ok()); for (const [r, fn] of e.c) { const x = fn(), t = Array.isArray(x) ? x[0] : x; assert.ok(t && !/undefined|NaN/.test(t + r + e.t()), e.id); } }
});
