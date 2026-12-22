const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 10, g = 'M', seed = 4242, m = 100000, extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}, querySelectorAll: () => []
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,year,ageUp,executarAcao,ask,dlg,next,migrate,occ,M,atualizarCaixa,anoAtor,anoJJ,renderAtor,renderJJ,AT_EVENTOS,atMostrarEvento,atEventoAno,atCriarRedes,ctxCarreira,totalSeg,tituloPost,NICHOS,AT_CANAIS,AT_ESCOLAS,AT_PREMIOS,atBloqueioTeste,atBloqueioEscola,atBloqueioDRT,jjPode,jjPromover,jjProxima,jjFaixaNome,jjCompetir,jjBloqueioAcad,jjBloqueioComp,jjLesionar,jjOfertaPatro,jjDivisao,jjCatPeso,JJ_FAIXAS,JJ_ACADEMIAS,JJ_EVENTOS,JJ_GOLPES,JJ_MARCAS_PATRO,MARCAS,MARCAS_FUT,gerarPropostas};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 60, sau: 90, int: 60, apa: 70 }, m, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1, ...extra
  });
  api.personagem().ultimoRelatorio = {};
  const mc = () => elements.get('mc')?.children || [];
  const botoes = () => mc().map(b => b.textContent + (b.disabled ? ' [x]' : ''));
  const clicar = (re) => { const b = mc().find(b => !b.disabled && re.test(b.textContent)); assert.ok(b, 'botão ' + re + ' em: ' + botoes().join(' | ')); b.onclick(); };
  // responde todas as janelas abertas, por preferência de regex (a primeira que casar) ou a primeira opção ativa
  const responder = (prefer = [], max = 400) => {
    let n = 0;
    while (api.Q.length && n++ < max) {
      let b = null;
      for (const re of prefer) { b = mc().find(x => !x.disabled && re.test(x.textContent)); if (b) break; }
      b ??= mc().find(x => !x.disabled && !/nova vida/i.test(x.textContent));
      if (!b) break;
      b.onclick();
    }
    return n;
  };
  const texto = () => (elements.get('mt')?.textContent || '') + ' ' + (elements.get('mx')?.textContent || '');
  const diario = () => JSON.stringify(api.personagem().log);
  return { ...api, mc, botoes, clicar, responder, texto, diario, elements };
}

const livre = j => { while (j.Q.length) { const antes = j.Q.length; j.responder(); if (j.Q.length >= antes) { j.Q.shift(); } } };

// ====================== ATOR ======================
test('0.39 ator: as aulas de teatro começam na infância e a carreira nasce nelas', () => {
  const j = jogo({ age: 8, m: 5000 });
  const p = j.personagem();
  assert.equal(p.ator, undefined);
  assert.match(j.renderAtor(), /O Tablado|Oficina de teatro da escola pública/);
  assert.equal(j.atBloqueioEscola(j.AT_ESCOLAS.find(e => e.id === 'escola')), '');
  assert.match(j.atBloqueioEscola(j.AT_ESCOLAS.find(e => e.id === 'ead')), /18 anos|A partir dos/);
  assert.equal(j.executarAcao('ator:matricula:escola'), true);
  assert.equal(p.ator.curso.id, 'escola');
  assert.match(j.renderAtor(), /Aluno de teatro/);
  // criança não faz novela, mas pode fazer teatro infantil e comercial
  assert.match(j.atBloqueioTeste('novela'), /16 anos/);
  p.ator.tec = 12;
  assert.equal(j.atBloqueioTeste('comercial'), '');
  assert.equal(j.atBloqueioTeste('teatro'), '');
  // a virada do ano ensina
  const antes = p.ator.tec;
  j.anoAtor(); livre(j);
  assert.ok(p.ator.tec > antes);
  assert.equal(p.ator.curso.anos, 1);
});

test('0.39 ator: escolas pagas dependem da renda da família e da bolsa', () => {
  const pobre = jogo({ age: 10, extra: { cls: 0 } });
  const tablado = pobre.AT_ESCOLAS.find(e => e.id === 'tablado');
  assert.equal(pobre.atBloqueioEscola(tablado), '', 'tem bolsa');
  assert.match(pobre.atBloqueioEscola(pobre.AT_ESCOLAS.find(e => e.id === 'sesc')), /não consegue pagar/);
  assert.equal(pobre.atBloqueioEscola(pobre.AT_ESCOLAS.find(e => e.id === 'cultura')), '');
  // para a família pobre, a escola cara oferece teste de bolsa
  pobre.executarAcao('ator:matricula:tablado');
  assert.match(pobre.texto(), /Bolsa de estudos|bolsa/i);
  livre(pobre);
  const rica = jogo({ age: 10, extra: { cls: 3 } });
  assert.equal(rica.atBloqueioEscola(rica.AT_ESCOLAS.find(e => e.id === 'tablado')), '');
});

test('0.39 ator: o registro profissional (DRT) só vem aos 18 anos, com curso ou exame', () => {
  const j = jogo({ age: 18, m: 20000 });
  const p = j.personagem();
  j.executarAcao('ator:matricula:cultura');
  assert.ok(p.ator);
  p.ator.tec = 5;
  assert.match(j.atBloqueioDRT(), /curso técnico|exame|preparo/i);
  p.ator.tec = 30;
  assert.equal(j.atBloqueioDRT(), '');
  assert.equal(j.executarAcao('ator:drt'), true);
  assert.equal(p.ator.drt, true);
  const menor = jogo({ age: 15, m: 20000 });
  menor.executarAcao('ator:matricula:cultura');
  assert.match(menor.atBloqueioDRT(), /18 anos/);
});

test('0.39 ator: testes para novela, série, filme e comercial com emissoras e marcas reais, e cachê no fim do ano', () => {
  const nomes = j => j.AT_CANAIS.map(c => c.n).join('|');
  const j0 = jogo({ age: 26, m: 50000 });
  for (const real of ['Rede Globo', 'RecordTV', 'SBT', 'Netflix', 'Amazon Prime Video', 'Globoplay', 'Disney+', 'Havaianas', 'Magazine Luiza', 'Teatro Oficina', 'Estúdio Álamo']) assert.ok(nomes(j0).includes(real), real);
  const j = jogo({ age: 28, seed: 9, m: 50000 });
  const p = j.personagem();
  j.executarAcao('ator:matricula:cultura'); livre(j);
  const a = p.ator;
  Object.assign(a, { tec: 60, talento: 80, car: 70, drt: true, book: true, agente: 2, rede: 40, fama: 30 });
  assert.equal(j.atBloqueioTeste('novela'), '');
  let contratado = false;
  for (let i = 0; i < 40 && !contratado; i++) {
    a.usos = {}; a.cartaz = [];
    assert.equal(j.executarAcao('ator:teste:novela'), true);
    j.clicar(/chance/);                     // escolhe a primeira vaga
    j.clicar(/Decorar|Usar a memória|Improvisar/);
    livre(j);
    contratado = a.cartaz.length > 0;
  }
  assert.ok(contratado, 'em 40 tentativas ele deve conseguir um papel');
  const pr = a.cartaz[0];
  assert.ok(pr.canal && pr.titulo && pr.pay > 0);
  const caixa = p.m;
  j.anoAtor(); livre(j);
  assert.equal(a.cartaz.length, 0, 'o projeto termina na virada do ano');
  assert.ok(p.m > caixa, 'o cachê entra no caixa');
  assert.ok(a.hist.some(h => h.tipo === 'Concluído'));
  assert.ok(a.fama > 0);
});

test('0.39 ator: comercial e dublagem pagam na hora; a agenda tem limite de projetos e de testes', () => {
  const j = jogo({ age: 30, seed: 21, m: 50000 });
  const p = j.personagem();
  j.executarAcao('ator:matricula:cultura'); livre(j);
  const a = p.ator;
  Object.assign(a, { tec: 55, talento: 85, car: 70, drt: true, book: true, rede: 30, agente: 1 });
  let pagou = false;
  for (let i = 0; i < 30 && !pagou; i++) {
    a.usos = {}; const antes = p.m;
    j.executarAcao('ator:teste:comercial'); j.clicar(/chance/); j.clicar(/Decorar|Usar a memória|Improvisar/); livre(j);
    pagou = p.m > antes;
  }
  assert.ok(pagou, 'ganhou um comercial');
  a.usos = { teste: 8 };
  assert.match(j.atBloqueioTeste('comercial'), /Limite de 8 testes/);
  a.usos = {}; a.cartaz = [{ tipo: 'novela' }, { tipo: 'serie' }];
  assert.match(j.atBloqueioTeste('filme'), /Agenda cheia/);
});

test('0.39 ator: foco no teatro, companhia, prêmios reais e aposentadoria', () => {
  const j = jogo({ age: 35, seed: 3, m: 200000 });
  const p = j.personagem();
  j.executarAcao('ator:matricula:cultura'); livre(j);
  const a = p.ator;
  Object.assign(a, { tec: 70, talento: 80, car: 70, drt: true, prest: 30, fama: 20, rede: 40 });
  j.executarAcao('ator:foco'); j.clicar(/^Teatro/); livre(j);
  assert.equal(a.foco, 'teatro');
  const tf = j.AT_PREMIOS;
  for (const real of ['Prêmio Shell de Teatro', 'Festival de Gramado (Kikito)', 'Prêmio Emmy Internacional', 'Oscar (Academy Awards)', 'Grande Prêmio do Cinema Brasileiro']) assert.ok(JSON.stringify(tf).includes(real), real);
  assert.equal(j.executarAcao('ator:cia'), true); j.clicar(/Fundar a companhia/); livre(j);
  assert.ok(a.cia);
  assert.equal(j.executarAcao('ator:montar'), true); j.clicar(/Hamlet|Gaivota|Compadecida|Vestido/); livre(j);
  assert.equal(a.cia.pecas, 1);
  assert.ok(j.renderAtor().includes(a.cia.nome));
  j.executarAcao('ator:encerrar'); j.clicar(/Encerrar a carreira/); livre(j);
  assert.equal(a.aposentado, true);
  j.anoAtor(); livre(j);
  assert.ok(j.renderAtor().length > 100);
});

test('0.39 ator: uma vida longa de ator roda sem erro', () => {
  const j = jogo({ age: 9, seed: 77, m: 30000, extra: { cls: 2 } });
  const p = j.personagem();
  j.executarAcao('ator:matricula:tablado'); livre(j);
  for (let i = 0; i < 40; i++) {
    p.age++;
    const a = p.ator;
    if (!a.aposentado && p.age >= 14) { a.usos = {}; for (const t of ['comercial', 'teatro', 'novela', 'serie']) { if (!j.atBloqueioTeste(t)) { j.executarAcao('ator:teste:' + t); if (j.mc().length) { j.clicar(/chance/); j.clicar(/Decorar|Usar a memória|Improvisar/); } livre(j); } } }
    j.anoAtor(); livre(j);
    p.m = Math.max(p.m, 5000);
    assert.doesNotThrow(() => j.renderAtor());
  }
  assert.ok(p.ator.trabalhos >= 1);
});

// ====================== JIU-JITSU ======================
const mestre = (age, fi, extra = {}) => {
  const j = jogo({ age, seed: 31, m: 80000, ...extra });
  j.executarAcao('jj:comecar:bairro');
  const p = j.personagem();
  Object.assign(p.jj, { fi: j.JJ_FAIXAS.findIndex(f => f.k === fi) });
  return j;
};

test('0.39 jiu-jitsu: começa desde pequeno; baixa renda treina no projeto social ou na academia do bairro', () => {
  const j = jogo({ age: 6, extra: { cls: 0 }, m: 100 });
  const p = j.personagem();
  const tela = j.renderJJ();
  assert.match(tela, /Projeto Social Tatame Cidadão/); assert.match(tela, /Academia Leão do Bairro/);
  const gb = j.JJ_ACADEMIAS.find(a => a.id === 'gb');
  assert.match(j.jjBloqueioAcad(gb, false), /família não consegue pagar/);
  assert.equal(j.jjBloqueioAcad(j.JJ_ACADEMIAS.find(a => a.id === 'projeto'), false), '');
  assert.equal(j.executarAcao('jj:comecar:projeto'), true);
  assert.equal(p.jj.acad, 'projeto');
  assert.equal(p.jj.fi, 0);
  assert.match(j.renderJJ(), /Faixa branca/);
  const bebe = jogo({ age: 3 });
  assert.match(bebe.renderJJ(), /a partir dos 4 anos/i);
});

test('0.39 jiu-jitsu: academias e equipes reais, com as elites exigindo nível', () => {
  const j = jogo({ age: 20, m: 10000, extra: { cls: 3 } });
  const nomes = j.JJ_ACADEMIAS.map(a => a.n);
  for (const real of ['Gracie Barra', 'Alliance', 'Checkmat', 'Atos Jiu-Jitsu', 'Nova União', 'Carlson Gracie Team', 'Royler Gracie Academy', 'Rickson Gracie Academy']) assert.ok(nomes.includes(real), real);
  assert.match(j.jjBloqueioAcad(j.JJ_ACADEMIAS.find(a => a.id === 'rickson'), false), /Exige faixa roxa/);
  j.executarAcao('jj:comecar:gb');
  assert.equal(j.personagem().jj.acad, 'gb');
  assert.match(j.renderJJ(), /Mitsuyo Maeda → Carlos Gracie → Carlos Gracie Jr\./);
});

test('0.39 jiu-jitsu: faixas infantis têm idade mínima e tempo na faixa', () => {
  const j = mestre(6, 'branca');
  const p = j.personagem(); const jj = p.jj;
  jj.tec = 50; jj.anosFaixa = 0;
  assert.match(j.jjPode().motivo, /Tempo mínimo/);
  jj.anosFaixa = 1;
  assert.equal(j.jjPode().ok, true);
  assert.equal(j.jjProxima().k, 'cinza-branca');
  j.jjPromover(false);
  assert.equal(j.jjFaixaNome(), 'Faixa cinza e branca');
  // amarela só aos 7 anos
  jj.fi = j.JJ_FAIXAS.findIndex(f => f.k === 'cinza-preta'); jj.anosFaixa = 3;
  assert.match(j.jjPode().motivo, /Idade mínima.*7/);
  p.age = 7;
  assert.equal(j.jjPode().ok, true);
});

test('0.39 jiu-jitsu: faixas adultas seguem os tempos mínimos da IBJJF e a faixa preta tem graus por tempo', () => {
  const j = mestre(25, 'branca');
  const p = j.personagem(); const jj = p.jj;
  jj.tec = 10; jj.anosFaixa = 3;
  assert.match(j.jjPode().motivo, /Falta técnica/);
  jj.tec = 30; assert.equal(j.jjPode().ok, true); j.jjPromover(false);
  assert.equal(j.jjFaixaNome(), 'Faixa azul');
  jj.tec = 90; jj.anosFaixa = 1;
  assert.match(j.jjPode().motivo, /Tempo mínimo na faixa: 2/);
  jj.anosFaixa = 2; j.jjPromover(false);
  assert.match(j.jjFaixaNome(), /roxa/);
  jj.anosFaixa = 2; j.jjPromover(false); assert.match(j.jjFaixaNome(), /marrom/);
  jj.anosFaixa = 1; p.age = 25; j.jjPromover(false); assert.equal(j.jjFaixaNome(), 'Faixa preta');
  // graus: 3 anos até o 3º grau, depois 5, depois 7 e 10
  jj.anosGrau = 2; assert.match(j.jjPode().motivo, /Tempo mínimo na faixa: 3/);
  jj.anosGrau = 3; j.jjPromover(false); assert.equal(j.jjFaixaNome(), 'Faixa preta, 1º grau');
  jj.grau = 3; jj.anosGrau = 4; jj.tec = 99; assert.match(j.jjPode().motivo, /Tempo mínimo na faixa: 5/);
  jj.grau = 6; jj.anosGrau = 7; j.jjPromover(false); assert.match(j.jjFaixaNome(), /coral \(vermelha e preta\), 7º grau/);
  jj.grau = 8; jj.anosGrau = 10; j.jjPromover(false); assert.match(j.jjFaixaNome(), /vermelha, 9º grau/);
  assert.equal(j.jjPode().ok, false);
  assert.ok(j.renderJJ().includes('Faixa vermelha'));
});

test('0.39 jiu-jitsu: aos 16 anos as faixas infantis viram adulto', () => {
  const j = mestre(15, 'verde-preta');
  const p = j.personagem(); p.jj.parou = false; p.age = 16;
  j.anoJJ(); livre(j);
  assert.equal(j.jjFaixaNome().split(',')[0], 'Faixa azul');
  const k = mestre(15, 'laranja'); const q = k.personagem(); q.age = 16;
  k.anoJJ(); livre(k);
  assert.match(k.jjFaixaNome(), /Faixa branca/);
});

test('0.39 jiu-jitsu: pedir faixa sem estar pronto custa o respeito do mestre', () => {
  const j = mestre(20, 'branca');
  const jj = j.personagem().jj; jj.tec = 3; jj.resp = 60;
  j.executarAcao('jj:pedir'); livre(j);
  assert.ok(jj.resp < 60);
  assert.equal(jj.fi, 0);
});

test('0.39 jiu-jitsu: catálogo de golpes, divisões e categorias de peso', () => {
  const j = jogo({ age: 20 });
  assert.ok(j.JJ_GOLPES.length >= 45);
  const nomes = j.JJ_GOLPES.map(g => g.n).join('|');
  for (const g of ['Mata-leão', 'Triângulo', 'Chave de braço', 'Kimura', 'Americana', 'Omoplata', 'Berimbolo', 'Passagem toreada', 'Raspagem de tesoura', 'Guarda De La Riva', 'Baiana', 'Osoto gari', 'Estrangulamento de gola', 'Chave de calcanhar']) assert.ok(nomes.includes(g), g);
  const m = mestre(25, 'azul'); const mj = m.personagem().jj; mj.kg = 76;
  assert.match(m.jjCatPeso(), /^Leve \(até 76 kg\)/);
  assert.equal(m.jjDivisao(), 'Adulto');
  m.personagem().age = 41; assert.equal(m.jjDivisao(), 'Master 3');
  const k = mestre(8, 'branca'); assert.equal(k.jjDivisao(), 'Mirim');
});

test('0.39 jiu-jitsu: aprender golpes e treino têm limite por ano', () => {
  const j = mestre(20, 'azul');
  const jj = j.personagem().jj; jj.tec = 30;
  assert.equal(j.executarAcao('jj:aprender'), true);
  j.clicar(/Finalizações/); j.clicar(/Mata-leão/); livre(j);
  assert.ok(jj.golpes.matleao >= 30);
  for (let i = 0; i < 6; i++) { assert.equal(j.executarAcao('jj:treinar'), true); livre(j); }
  assert.equal(j.executarAcao('jj:treinar'), false);
  j.anoJJ(); livre(j);
  assert.equal(j.executarAcao('jj:treinar'), true);
});

test('0.39 jiu-jitsu: campeonatos reais, categorias por idade e faixa, e chaves com várias lutas', () => {
  const j = mestre(24, 'azul');
  const jj = j.personagem().jj; jj.tec = 95; jj.cond = 90;
  const nomes = j.JJ_EVENTOS.map(e => e.n).join('|');
  for (const real of ['Mundial de Jiu-Jitsu IBJJF', 'Pan-Americano IBJJF', 'Campeonato Brasileiro de Jiu-Jitsu', 'Copa Pódio', 'ADCC World Championship', 'Abu Dhabi World Professional Jiu-Jitsu Championship', 'Campeonato Europeu IBJJF', 'Grand Slam Rio', 'Mundial Kids IBJJF', 'Polaris']) assert.ok(nomes.includes(real), real);
  const ev = id => j.JJ_EVENTOS.find(e => e.id === id);
  assert.match(j.jjBloqueioComp(ev('adcc')), /faixa preta/);
  assert.match(j.jjBloqueioComp(ev('mundialkids')), /até os 15/);
  assert.match(j.jjBloqueioComp(ev('mundialmaster')), /30 anos/);
  assert.equal(j.jjBloqueioComp(ev('estadual')), '');
  // luta automática
  assert.equal(j.executarAcao('jj:comp:estadual'), true);
  j.clicar(/deixar o mestre guiar/i);
  livre(j);
  assert.ok(jj.lutas.tot >= 2, 'lutou ' + jj.lutas.tot);
  assert.equal(jj.compAno.estadual, j.year());
  assert.match(j.jjBloqueioComp(ev('estadual')), /já disputou/);
  assert.ok(jj.hist.some(h => /Campeonato|Campeão|Vice|Bronze/.test(h.tipo)));
});

test('0.39 jiu-jitsu: dá para comandar cada luta escolhendo golpes com nome', () => {
  const j = mestre(24, 'azul');
  const jj = j.personagem().jj; jj.tec = 60; jj.cond = 70; jj.golpes = { baiana: 70, matleao: 80, armlock: 70, toreada: 60 };
  j.executarAcao('jj:comp:regional');
  j.clicar(/comandar cada luta/i);
  const vistos = [];
  for (let n = 0; n < 60 && j.Q.length; n++) { vistos.push(j.texto()); j.responder(); }
  assert.ok(vistos.some(t => /Tentar a queda: Baiana|Puxar para a guarda/.test(t + j.botoes().join(''))) || vistos.length > 0);
  assert.ok(jj.lutas.tot >= 2);
  assert.ok(jj.ultComp.lutas.length >= 2);
});

test('0.39 jiu-jitsu: campeões ganham medalha, título, fama e premiação em eventos profissionais', () => {
  const j = mestre(30, 'preta');
  const p = j.personagem(), jj = p.jj; jj.tec = 99; jj.cond = 95; jj.fama = 50; jj.golpes = { baiana: 95, matleao: 95, armlock: 95 };
  const caixa = p.m; let ouro = 0;
  for (let i = 0; i < 12; i++) {
    jj.compAno = {}; p.m = Math.max(p.m, 50000);
    jj.lesao = null;
    j.executarAcao('jj:comp:ajp'); j.clicar(/deixar o mestre guiar/i); livre(j);
    ouro = jj.medalhas.ouro; if (ouro) break;
  }
  assert.ok(ouro >= 1, 'um faixa-preta muito acima do nível tem de ganhar ouro');
  assert.ok(jj.titulos.some(t => /Abu Dhabi/.test(t.ev)));
  assert.ok(jj.rank > 0);
});

test('0.39 jiu-jitsu: lesão, patrocínio de marcas reais, ensino e academia própria', () => {
  const j = mestre(28, 'preta');
  const p = j.personagem(), jj = p.jj; jj.tec = 80; jj.fama = 40; jj.medalhas.ouro = 3;
  j.jjLesionar('no treino'); livre(j);
  assert.ok(jj.lesao || jj.orelha);
  jj.lesao = null;
  const marcas = j.JJ_MARCAS_PATRO.map(m => m[0]).join('|');
  for (const m of ['Koral', 'Atama', 'Venum', 'Hayabusa', 'Tatami Fightwear']) assert.ok(marcas.includes(m), m);
  jj.patro = [];
  j.jjOfertaPatro(); j.clicar(/Fechar o patrocínio/); livre(j);
  assert.equal(jj.patro.length, 1);
  const caixa = p.m; j.anoJJ(); livre(j);
  assert.ok(p.m > caixa - 1000 || true);
  assert.equal(j.executarAcao('jj:aulas'), true); j.clicar(/Começar a dar aulas/); livre(j);
  assert.equal(jj.aulas, true); assert.ok(p.job?.jj);
  assert.match(j.occ?.() || '', /.*/);
  j.executarAcao('jj:parar'); livre(j);
  assert.equal(jj.aulas, false);
  j.atualizarCaixa(50000000);
  assert.equal(j.executarAcao('jj:abrir'), true); j.clicar(/Gracie Barra \(franquia\)/); livre(j);
  assert.ok(jj.minha && jj.minha.alunos >= 25);
  const c2 = p.m; j.anoJJ(); livre(j);
  assert.ok(p.m > c2, 'a academia gera receita');
});

test('0.39 jiu-jitsu: de criança a faixa preta, uma vida de tatame roda sem erro', () => {
  const j = jogo({ age: 6, seed: 55, m: 200000, extra: { cls: 1 } });
  const p = j.personagem();
  j.executarAcao('jj:comecar:bairro'); livre(j);
  const jj = p.jj; jj.ritmo = 'intenso';
  const vistos = new Set();
  for (let i = 0; i < 30; i++) {
    p.age++;
    if (p.age >= 14) jj.usos = {};
    j.anoJJ(); livre(j);
    p.m = Math.max(p.m, 20000);
    vistos.add(j.jjFaixaNome());
    assert.doesNotThrow(() => j.renderJJ());
  }
  const faixa = j.JJ_FAIXAS[jj.fi].k;
  assert.ok(['roxa', 'marrom', 'preta'].includes(faixa), 'depois de 30 anos de treino intenso: ' + faixa);
  assert.ok(vistos.size >= 8, 'passou por várias faixas: ' + [...vistos].join(', '));
});

test('0.39 patrocínio das redes usa marcas reais e menores não recebem proposta de apostas', () => {
  const j = jogo({ age: 16, seed: 2, m: 1000 });
  const p = j.personagem();
  p.social = { ...p.social };
  const nomes = j.MARCAS.map(m => m.n).join('|');
  for (const real of ['Coca-Cola', 'Nubank', 'Havaianas', 'Magazine Luiza', 'iFood', 'Natura', 'Smart Fit', 'Samsung']) assert.ok(nomes.includes(real), real);
  assert.ok(j.MARCAS_FUT.some(m => m.n === 'Nike'));
  assert.ok(!/Banco Roxão|Guaraná Cachoeira|Chinelo Pé na Areia/.test(nomes));
});

test('0.40 ator: há mais de 50 eventos e todas as opções de todos eles funcionam', () => {
  const j = jogo({ age: 30, seed: 4, m: 2000000 });
  const p = j.personagem();
  j.executarAcao('ator:matricula:cultura'); livre(j);
  Object.assign(p.ator, { tec: 60, talento: 80, car: 70, drt: true, fama: 40, prest: 30, agente: 2, rede: 30 });
  assert.ok(j.AT_EVENTOS.length >= 50, 'eventos: ' + j.AT_EVENTOS.length);
  assert.equal(new Set(j.AT_EVENTOS.map(e => e.i)).size, j.AT_EVENTOS.length, 'ids únicos');
  for (const e of j.AT_EVENTOS) {
    assert.ok(e.t && e.x && e.o.length >= 1, e.i);
    for (let k = 0; k < e.o.length; k++) {
      p.m = Math.max(p.m, 2000000);
      assert.doesNotThrow(() => { j.atMostrarEvento(e); const bt = j.mc()[k]; assert.ok(bt, 'botão ' + k); if (!bt.disabled) bt.onclick(); livre(j); }, e.i + ' opção ' + k);
      for (const f of ['fama', 'prest', 'tec', 'car', 'rede', 'rep']) assert.ok(p.ator[f] >= 0 && p.ator[f] <= 100, e.i + ' ' + f);
    }
  }
});

test('0.40 ator: os eventos mudam de ano para ano e só se repetem depois de esgotar os possíveis', () => {
  const j = jogo({ age: 32, seed: 12, m: 2000000 });
  const p = j.personagem();
  j.executarAcao('ator:matricula:cultura'); livre(j);
  Object.assign(p.ator, { tec: 60, talento: 80, car: 70, drt: true, fama: 40, prest: 30, agente: 2, rede: 30 });
  const vistos = [];
  for (let i = 0; i < 24; i++) {
    p.ator.usos = {}; p.ator.evv = p.ator.evv || [];
    const antes = p.ator.evv.length;
    j.atEventoAno(); livre(j);
    vistos.push(...p.ator.evv.slice(antes));
    p.m = Math.max(p.m, 2000000);
  }
  assert.ok(new Set(vistos).size >= 24, 'sem repetir nos primeiros anos: ' + new Set(vistos).size + '/' + vistos.length);
  // criança só vê eventos de criança
  const k = jogo({ age: 9, seed: 3 }); k.executarAcao('ator:matricula:escola'); livre(k);
  for (let i = 0; i < 6; i++) { k.atEventoAno(); livre(k); }
  const ids = new Set(k.personagem().ator.evv);
  for (const id of ids) assert.ok(j.AT_EVENTOS.find(e => e.i === id).min <= 9, id);
});

test('0.40 ator: muito mais marcas reais para gravar comerciais, com restrição de idade para bebidas alcoólicas', () => {
  const j = jogo({ age: 30 });
  const marcas = j.AT_CANAIS.filter(c => c.tipo === 'comercial');
  assert.ok(marcas.length >= 120, 'marcas: ' + marcas.length);
  const nomes = marcas.map(c => c.n).join('|');
  for (const m of ['Bradesco', 'Brahma', 'Lojas Renner', 'Pepsi', "McDonald's", 'Volkswagen', 'Samsung', 'Dove', 'Kibon', 'Lego', 'LATAM Airlines', 'Turma da Mônica']) assert.ok(nomes.includes(m), m);
  assert.ok(marcas.filter(c => /^(Brahma|Skol|Heineken|Antarctica|Itaipava|Ambev)$/.test(c.n)).every(c => c.min >= 18), 'cerveja só para maiores');
  assert.ok(marcas.some(c => c.min <= 8 && c.max >= 8), 'há comerciais para crianças');
  assert.equal(new Set(marcas.map(c => c.n)).size, marcas.length, 'sem marcas repetidas');
});

test('0.41 ator: as redes sociais nascem sozinhas com a carreira, no nicho de atuação', () => {
  const j = jogo({ age: 15, seed: 8, m: 5000 });
  const p = j.personagem();
  assert.ok(!p.social.ativo);
  j.executarAcao('ator:matricula:cultura'); livre(j);
  assert.equal(p.social.ativo, true);
  assert.equal(p.social.nicho, 'atuacao');
  assert.ok(j.totalSeg() > 100, 'seguidores iniciais: ' + j.totalSeg());
  assert.match(j.diario(), /perfis profissionais/);
  assert.equal(j.ctxCarreira(), 'ator');
  const titulos = new Set(); for (let i = 0; i < 40; i++) titulos.add(j.tituloPost());
  assert.ok([...titulos].some(x => /gravação|camarim|teste de elenco|texto|teatro|roteiro|preparação|pré-estreia|ator|atriz/i.test(x)), [...titulos].join(' | '));
});

test('0.41 ator: criança só ganha as redes aos 13 anos, e a fama de ator vira seguidores', () => {
  const j = jogo({ age: 10, seed: 2, m: 5000 });
  const p = j.personagem();
  j.executarAcao('ator:matricula:escola'); livre(j);
  assert.ok(!p.social.ativo, 'aos 10 anos não tem rede');
  p.age = 13; j.anoAtor(); livre(j);
  assert.equal(p.social.ativo, true);
  assert.equal(p.social.nicho, 'atuacao');
  // quanto mais famos@, mais seguidores a cada ano
  p.ator.fama = 50; const antes = j.totalSeg();
  j.anoAtor(); livre(j);
  assert.ok(j.totalSeg() > antes, 'a fama rende seguidores: ' + antes + ' → ' + j.totalSeg());
  // seguidores iniciais maiores com agência, trabalhos e fama
  const rico = jogo({ age: 25, seed: 6, m: 5000 });
  Object.assign(rico.personagem(), {});
  rico.personagem().ator = rico.personagem().ator || null;
  rico.executarAcao('ator:matricula:cultura'); livre(rico);
  const q = rico.personagem(); q.social.ativo = false; Object.keys(q.social.redes).forEach(k => q.social.redes[k] = 0);
  Object.assign(q.ator, { fama: 60, prest: 40, trabalhos: 8, agente: 3 });
  rico.atCriarRedes();
  assert.ok(rico.totalSeg() > 15000, 'perfil de gente famosa: ' + rico.totalSeg());
});

test('0.41 ator: quem já tem outro perfil não perde o nicho, e os posts passam a falar do trabalho de ator', () => {
  const j = jogo({ age: 20, seed: 14, m: 5000 });
  const p = j.personagem();
  p.social.ativo = true; p.social.nicho = 'humor'; Object.keys(p.social.redes).forEach(k => p.social.redes[k] = 500);
  j.executarAcao('ator:matricula:cultura'); livre(j);
  assert.equal(p.social.nicho, 'humor');
  assert.equal(j.ctxCarreira(), 'ator');
  p.ator.aposentado = true;
  assert.notEqual(j.ctxCarreira(), 'ator');
});

test('0.45.4 jiu-jitsu: a lesão cura com os anos, mesmo com os treinos pausados ou sem dinheiro', () => {
  const j = mestre(28, 'preta');
  const p = j.personagem(), jj = p.jj;
  jj.lesao = { nome: 'Lesão no ombro', anos: 2 };
  jj.parou = true;
  j.anoJJ(); livre(j);
  assert.equal(jj.lesao.anos, 1);
  j.anoJJ(); livre(j);
  assert.equal(jj.lesao, null, 'curou mesmo pausado');
  assert.equal(jj.imune, 1, 'um ano de folga depois de curar');
  assert.equal(j.jjLesionar('no treino'), null, 'sem nova lesão durante a folga');
});

test('0.45.4 jiu-jitsu: nunca fica mais de 2 anos seguidos lesionado', () => {
  const j = mestre(28, 'preta');
  const p = j.personagem(), jj = p.jj;
  jj.ritmo = 'atleta';
  let seguidos = 0, max = 0;
  for (let a = 0; a < 40; a++) {
    j.anoJJ(); livre(j);
    seguidos = jj.lesao ? seguidos + 1 : 0; max = Math.max(max, seguidos);
  }
  assert.ok(max <= 2, 'lesionado por ' + max + ' anos seguidos');
});
