const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 30, g = 'F', m = 0, seed = 2468 } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,M,die,assumirFilho,calcularHeranca,herdeirosVivos,escolhaFimDeVida,year,ageUp,confirmarAno,patrimonio,npcFamilia,prepararNPC,person,
      riscosEncontro,aplicarRiscos,riscoMpox,pegarMpox,tratarMpox,DOENCAS,escolherDoenca,bloqueioPost,FORMATOS,postsFormato,criarContas,executarSocial,MAX_POSTS_FORMATO,executarAcao,executarIntimo,
      entrarFarda,ACOES_FARDA,executarFarda,renderRedes,postar,bloqueioIntimo,totalSeg,temDoenca,EVENTOS_INTIMOS};
  }`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 50, sau: 90, int: 60, apa: 70 }, m, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1
  });
  const mc = () => elements.get('mc')?.children || [];
  const clicar = re => { const b = mc().find(b => !b.disabled && re.test(b.textContent)); assert.ok(b, 'botão ' + re + ' em: ' + mc().map(b => b.textContent).join(' | ')); b.onclick(); };
  const tela = () => elements.get('mt')?.textContent + ' ' + elements.get('mx')?.textContent;
  return { ...api, mc, clicar, tela, el: id => elements.get(id) };
}
const comFilhos = (opts = {}) => {
  const j = jogo({ age: 62, m: 1000000, ...opts });
  const p = j.personagem();
  const f1 = j.npcFamilia('F', 31, 'Filha', 'Marta Souza'), f2 = j.npcFamilia('M', 10, 'Filho', 'Pedro Souza');
  p.fil.push(f1, f2);
  return { j, p, f1, f2 };
};

test('0.43 herança: a morte oferece continuar como cada filho vivo', () => {
  const { j, p } = comFilhos();
  j.die('teste');
  assert.equal(p.vivo, false);
  assert.match(j.tela(), /Fim da vida/);
  const bs = j.mc().map(b => b.textContent);
  assert.ok(bs.some(t => /Continuar como Marta · 31 anos/.test(t)), bs.join('|'));
  assert.ok(bs.some(t => /Continuar como Pedro · 10 anos/.test(t)));
  assert.ok(bs.some(t => /nova vida/i.test(t)));
  assert.match(j.tela(), /Cada filho recebe/);
});

test('0.43 herança: sem filhos vivos não aparece a opção', () => {
  const j = jogo({ age: 70, m: 5000 });
  j.die('teste');
  assert.ok(!j.mc().some(b => /Continuar como/.test(b.textContent)));
});

test('0.43 herança: assumir o filho adulto mantém a família, o calendário e divide a herança', () => {
  const { j, p, f1 } = comFilhos();
  p.par = Object.assign(j.prepararNPC({ ...j.person('M', 60, 1, 'Parda'), rel: 80, cas: 1 }, 'Cônjuge'), { cas: 1 });
  const anoAntes = j.year(), nomeAntigo = p.nome;
  const h = j.calcularHeranca();
  assert.equal(h.conjuge, Math.round(h.liquido / 2), 'meação do cônjuge');
  assert.equal(h.cada, Math.floor(h.partilha / 2), 'o resto é dividido entre os dois filhos');
  assert.ok(h.imposto > 0 && h.custos > 0);
  j.die('teste');
  j.clicar(/Continuar como Marta/);
  const n = j.personagem();
  assert.notEqual(n, p);
  assert.equal(n.nome, 'Marta Souza');
  assert.equal(n.age, 31);
  assert.equal(j.year(), anoAntes, 'o calendário continua no mesmo ano');
  assert.equal(n.vivo, true);
  assert.equal(n.geracao, 2);
  assert.equal(n.linhagem[0].n, nomeAntigo);
  assert.equal(n.pais.length, 2);
  assert.ok(n.pais.some(x => x.vivo === false && x.n === nomeAntigo && x.papel === 'Mãe'), 'quem morreu aparece como mãe falecida');
  assert.ok(n.familia.some(x => x.n === 'Pedro Souza' && x.papel === 'Irmão'), 'o outro filho vira irmão');
  assert.equal(Math.round(n.m), h.cada, 'herança em dinheiro para quem é adulto');
  assert.equal(n.fideicomisso, 0);
  assert.equal(n.ed, 2);
  assert.ok(n.log.length >= 1 && n.log[0].l.some(([t]) => /Você agora é Marta/.test(t)));
});

test('0.43 herança: filho menor recebe a herança só aos 18 anos', () => {
  const { j, p } = comFilhos();
  j.die('teste');
  j.clicar(/Continuar como Pedro/);
  const n = j.personagem();
  assert.equal(n.age, 10);
  assert.equal(n.m, 0);
  assert.ok(n.fideicomisso > 0);
  const valor = n.fideicomisso, anoBase = n.ano0;
  assert.equal(anoBase + n.age, j.year());
  n.age = 17; n.sch = null;
  j.ageUp();
  while (j.Q.length) { const b = j.mc().find(b => !b.disabled); if (!b) break; b.onclick(); }
  assert.equal(n.age, 18);
  assert.equal(n.fideicomisso, 0);
  assert.ok(n.m >= valor * 0.9, 'a herança foi liberada na maioridade: ' + n.m);
  assert.equal(j.year(), anoBase + 18);
});

test('0.43 herança: patrimônio negativo não deixa herança nem dívida para os filhos', () => {
  const { j, p } = comFilhos();
  p.caixaCent = 0; p.div.push({ n: 'Empréstimo', sCent: 9000000, pCent: 100000, j: 0 });
  j.die('teste');
  j.clicar(/Continuar como Marta/);
  const n = j.personagem();
  assert.equal(n.m, 0);
  assert.equal(n.div.length, 0);
});

test('0.43 herança: o ano do calendário depende do nascimento do novo personagem', () => {
  const { j } = comFilhos();
  const antes = j.year();
  j.die('teste'); j.clicar(/Continuar como Marta/);
  j.personagem().seed = 1; // sem isto, o herdeiro morria num acidente em 0,2% das execuções
  j.ageUp(); while (j.Q.length) { const b = j.mc().find(b => !b.disabled); if (!b) break; b.onclick(); }
  assert.equal(j.year(), antes + 1);
});

test('0.43 redes: no máximo 3 posts por ano em cada formato', () => {
  const j = jogo({ age: 25, m: 1000 });
  const p = j.personagem();
  j.criarContas(); j.clicar(/Instagram|TikTok|YouTube/); j.Q.length = 0;
  assert.ok(p.social.ativo);
  p.social.redes = { foto: 5000, curto: 5000, longo: 5000 };
  for (const fmt of ['foto', 'curto', 'longo']) {
    for (let i = 0; i < 3; i++) {
      assert.equal(j.bloqueioPost(fmt).startsWith('Limite'), false, fmt + ' ' + i);
      j.postar(fmt); j.Q.length = 0;
    }
    assert.match(j.bloqueioPost(fmt), /Limite de 3 posts por ano/);
    assert.equal(j.postsFormato(fmt), 3);
  }
  assert.equal(j.executarSocial('soc:post:foto'), false, 'o quarto post é recusado');
  assert.match(j.renderRedes(), /0\/3 no ano/);
  assert.match(j.renderRedes(), /Limite de 3 posts por ano neste formato/);
  // outros formatos continuam livres, e a virada do ano zera o contador
  assert.equal(j.bloqueioPost('treta').startsWith('Limite'), false);
  p.age++;
  assert.equal(j.postsFormato('foto'), 0);
  assert.equal(j.bloqueioPost('foto').startsWith('Limite'), false);
});

test('0.43 redes: postar a rotina fardada também tem limite de 3 por ano', () => {
  const j = jogo({ age: 25, m: 1000 });
  const p = j.personagem();
  p.social.ativo = true; p.ed = 3; p.cur = 'Direito';
  j.entrarFarda('pm', 'praca');
  const a = j.ACOES_FARDA.find(x => x.k === 'redes');
  for (let i = 0; i < 3; i++) { assert.equal(a.dis(), ''); a.fx(); j.Q.length = 0; p.farda.disciplina = 90; }
  assert.match(a.dis(), /Limite de 3 posts por ano/);
});

test('0.43 mpox: sexo com homem pode transmitir, com mulher não', () => {
  let comHomem = 0, comMulher = 0;
  const j = jogo({ age: 28 });
  for (let s = 1; s <= 400; s++) {
    const h = j.prepararNPC({ ...j.person('M', 28, 1, 'Parda'), rel: 70 }, 'Amizade');
    const m = j.prepararNPC({ ...j.person('F', 28, 1, 'Parda'), rel: 70 }, 'Amizade');
    if (j.riscosEncontro(h, false).some(r => r.tipo === 'mpox')) comHomem++;
    if (j.riscosEncontro(m, false).some(r => r.tipo === 'mpox')) comMulher++;
  }
  assert.ok(comHomem > 5, 'com homem: ' + comHomem + ' de 400');
  assert.equal(comMulher, 0);
});

test('0.43 mpox: a camisinha e a vacina reduzem o risco; quem já teve fica protegido', () => {
  const conta = pre => {
    let t = 0;
    const j = jogo({ age: 28 });
    const p = j.personagem(); pre(p, j);
    for (let s = 1; s <= 3000; s++) {
      const h = j.prepararNPC({ ...j.person('M', 28, 1, 'Parda'), rel: 70 }, 'Amizade');
      if (j.riscosEncontro(h, false).some(r => r.tipo === 'mpox')) t++;
    }
    return t;
  };
  const base = conta(() => {});
  const vac = conta(p => { p.intimo.vacinaMpox = true; });
  const imune = conta(p => { p.flags.mpoxImune = 2020; });
  assert.ok(base > 60, 'base ' + base);
  assert.ok(vac < base * 0.4, `vacina ${vac} vs ${base}`);
  assert.ok(imune < base * 0.3, `imune ${imune} vs ${base}`);
});

test('0.43 mpox: o contágio abre o atendimento, tira saúde e não repete no mesmo ano', () => {
  const j = jogo({ age: 28, m: 5000 });
  const p = j.personagem();
  const h = j.prepararNPC({ ...j.person('M', 28, 1, 'Parda'), rel: 70, n: 'Rafael Lima' }, 'Amizade');
  j.aplicarRiscos(h, [{ tipo: 'mpox', nome: h.n }]);
  assert.match(j.tela(), /Mpox/);
  assert.match(j.tela(), /Rafael/);
  assert.ok(j.mc().length >= 3);
  const sau = p.s.sau;
  j.clicar(/Posto de saúde/);
  assert.ok(p.s.sau < sau, 'perdeu saúde');
  assert.ok(p.flags.mpoxImune, 'fica com imunidade');
  assert.equal(p.flags.mpoxAno, j.year());
  assert.equal(j.riscoMpox('carnaval', 1), false, 'não pega de novo no mesmo ano');
  assert.ok(p.historicoDoencas.some(x => x.id === 'mpox'));
});

test('0.43 mpox: o Carnaval também transmite, e a doença nunca é sorteada ao acaso', () => {
  let pegou = 0;
  const g = jogo({ age: 22, m: 5000 });
  for (let s = 1; s <= 300; s++) {
    g.personagem().flags.mpoxAno = 0; g.Q.length = 0;
    if (g.riscoMpox('carnaval', .5)) pegou++;
  }
  assert.ok(pegou > 60, 'no Carnaval: ' + pegou);
  const j = jogo({ age: 30 });
  for (let i = 0; i < 400; i++) assert.notEqual(j.escolherDoenca(), 'mpox');
  assert.ok(j.DOENCAS.mpox.contagio);
});

test('0.43 mpox: as quatro formas de tratar rodam sem erro, inclusive ignorar com parceiro', () => {
  for (const ef of [[.95, 0, false], [.85, 0, false], [.4, 0, false], [.1, 0, true]]) {
    for (let s = 1; s <= 20; s++) {
      const j = jogo({ age: 40, seed: s, m: 5000 });
      const p = j.personagem();
      p.par = j.prepararNPC({ ...j.person('M', 40, 1, 'Parda'), rel: 80, cas: 1 }, 'Cônjuge');
      p.vivo = true;
      j.tratarMpox(...ef);
      assert.ok(Object.values(p.s).every(v => v >= 0 && v <= 100));
    }
  }
});

test('0.43 mpox: a vacina aparece na vida íntima, é grátis e só uma vez', () => {
  const j = jogo({ age: 30, m: 100 });
  const p = j.personagem();
  assert.equal(j.bloqueioIntimo('int:vacinampox'), '');
  assert.equal(j.executarIntimo('int:vacinampox'), true);
  assert.equal(p.intimo.vacinaMpox, true);
  assert.match(j.bloqueioIntimo('int:vacinampox'), /vacinad/);
});

test('0.43 mpox: eventos de Carnaval rodam todas as opções sem erro', () => {
  for (let s = 1; s <= 30; s++) {
    const j = jogo({ age: 24, seed: s, m: 5000 });
    const e = j.EVENTOS_INTIMOS.find(x => x.id === 'carnaval');
    assert.ok(e);
    for (const [, fn] of e.c) { j.personagem().vivo = true; j.Q.length = 0; fn(); }
  }
});
