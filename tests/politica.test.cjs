const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 25, g = 'F', m = 0, seed = 12345 } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,acoesPessoa,executarRelacao,RELS,renderIntimo,executarIntimo,anoIntimo,
      diagnosticar,processoAgressao,anoJustica,precoMulta,alvoCombate,prepararNPC,person,proximoDia,consumar,LUGARES_INTIMOS,executarAcao,PATLUXO,anoLuxo,patrimonio,temCasaPropria,custoVida:typeof previsao==='function'?previsao:null,mensagemPicante,anoPolitica,requisitoCargo,filiar,executarPolitica,investigacaoJornal,operacaoPF,renderPolitica,recolherPrisao,CARGOS_POL,PARTIDOS,PARTIDOS_ANTIGOS,year};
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
  const npc = (a, gen = 'M', extra = {}) => Object.assign(api.prepararNPC({ ...api.person(gen, a, 1, 'Parda'), rel: 70 }, 'Amizade'), { confianca: 60, romance: 60 }, extra);
  return { ...api, mc, clicar, npc, texto: () => elements.get('mt')?.textContent + ' ' + elements.get('mx')?.textContent };
}

const ate = (j, re) => { let g = 0; while (j.Q.length && g++ < 10) { const b = j.mc().find(b => !b.disabled && re.test(b.textContent)) || j.mc().find(b => !b.disabled); b.onclick(); } };

test('filiação a partir dos 16 e candidatura só com idade, filiação e ano de eleição', () => {
  const menor = jogo({ age: 15 });
  assert.equal(menor.filiar('pt'), false);
  const j = jogo({ age: 26 }); // 2052, eleição municipal
  const p = j.personagem();
  assert.match(j.requisitoCargo('vereador'), /filiad/);
  assert.equal(j.filiar('pt'), true);
  assert.match(j.requisitoCargo('vereador'), /1 ano de filiação/);
  p.pol.filiadoAno = j.year() - 2;
  assert.equal(j.requisitoCargo('vereador'), '');
  assert.match(j.requisitoCargo('depfed'), /só em 2054/);
  assert.match(j.requisitoCargo('presidente'), /Idade mínima: 35/);
});

test('a escada: governador e Presidente exigem carreira antes', () => {
  const j = jogo({ age: 40 }); // 2066, eleição geral
  const p = j.personagem();
  j.filiar('novo'); p.pol.filiadoAno = 2050; p.pol.pop = 90;
  assert.match(j.requisitoCargo('governador'), /6 anos de mandato/);
  assert.match(j.requisitoCargo('presidente'), /governador/);
  p.pol.historico.push({ ano: 2058, k: 'governador', cargo: 'Governadora', tipo: 'Mandato' }); p.pol.exp = 8;
  assert.equal(j.requisitoCargo('presidente'), '');
});

test('vencer a eleição dá o cargo, o salário e o mandato, que termina no prazo', () => {
  const j = jogo({ age: 26 });
  const p = j.personagem();
  j.filiar('pt'); p.pol.filiadoAno = 2050; p.pol.pop = 60;
  const ano = j.year();
  p.pol.candidatura = { k: 'vereador', verba: 2, forca: 80, ano, caixa2: false };
  j.anoPolitica(ano);
  assert.match(j.texto(), /eleita Vereadora/);
  ate(j, /Comemorar/);
  assert.equal(p.pol.cargo.k, 'vereador');
  assert.equal(p.pol.cargo.fim, ano + 4);
  assert.ok(p.job.pol && p.job.sal === 15000);
  p.pol.cargo.fim = ano; p.pol.sus = 0;
  j.anoPolitica(ano); ate(j, /./);
  assert.equal(p.pol.cargo, null);
  assert.equal(p.job, null);
  assert.ok(p.pol.historico.some(h => h.tipo === 'Mandato' && h.fim === 'Fim do mandato'));
});

test('rachadinha dá dinheiro, aumenta a suspeita e não pode repetir no ano', () => {
  const j = jogo({ age: 30 });
  const p = j.personagem();
  j.filiar('mdb'); p.pol.cargo = { k: 'depest', inicio: 2055, fim: 2058 };
  const antes = p.caixaCent;
  assert.equal(j.executarPolitica('pol:rachadinha'), true);
  assert.ok(p.caixaCent > antes);
  assert.ok(p.pol.sujo > 0 && p.pol.sus >= 15);
  assert.equal(j.executarPolitica('pol:rachadinha'), false);
});

test('o jornal descobre o caso extraconjugal e o par fica sabendo', () => {
  const j = jogo({ age: 40 });
  const p = j.personagem();
  j.filiar('republicanos'); p.pol.cargo = { k: 'senador', inicio: 2063, fim: 2070 };
  const par = j.npc(41, 'M', { vinculo: 'Casamento', status: 'Casados' }); p.par = par;
  p.intimo.traicoes.push({ id: 'x', nome: 'Rafael Lima', ano: 2065, descoberta: false });
  j.investigacaoJornal();
  assert.match(j.texto(), /caso extraconjugal/);
  assert.match(j.texto(), /Rafael Lima/);
  j.clicar(/Pedir desculpas/);
  assert.ok(p.intimo.traicoes.every(t => t.descoberta));
  assert.match(j.texto(), /Print no WhatsApp/);
});

test('operação da PF com delação: perde o mandato, vai presa e fica inelegível', () => {
  const j = jogo({ age: 45, m: 1000000 });
  const p = j.personagem();
  j.filiar('mdb'); p.pol.cargo = { k: 'governador', inicio: 2067, fim: 2070 }; p.pol.sujo = 3000000; p.pol.sus = 90;
  j.operacaoPF();
  j.clicar(/delação/);
  assert.equal(p.pol.cargo, null);
  assert.ok(p.prisao.restantes >= 1);
  assert.ok(p.pol.inelegivelAte >= j.year() + 8);
  assert.match(j.requisitoCargo('senador'), /Na prisão|Inelegível/);
});

test('prisão por qualquer motivo cassa o mandato', () => {
  const j = jogo({ age: 30 });
  const p = j.personagem();
  j.filiar('psb'); p.pol.cargo = { k: 'vereador', inicio: 2055, fim: 2056 };
  j.recolherPrisao(2, 'Agressão');
  assert.equal(p.pol.cargo, null);
  assert.ok(p.pol.inelegivelAte >= j.year() + 8);
});

test('a aba de política mostra os medidores e nunca quebra', () => {
  for (const age of [10, 16, 26, 40]) {
    const j = jogo({ age });
    if (age >= 16) j.filiar('novo');
    const h = j.renderPolitica();
    assert.ok(h.length > 50);
    if (age >= 16) assert.match(h, /Popularidade/);
  }
});

test('candidatar-se pela tela abre a escolha de campanha e registra a candidatura', () => {
  const j = jogo({ age: 26, m: 200000 });
  const p = j.personagem();
  j.filiar('pt'); p.pol.filiadoAno = 2040;
  assert.equal(j.executarPolitica('pol:candidatar:vereador'), true);
  assert.match(j.texto(), /Candidatura a Vereadora/);
  j.clicar(/Campanha média/);
  assert.equal(p.pol.candidatura.k, 'vereador');
});

test('0.32.1: só existem partidos reais, com descrição e espectro, e saves antigos migram', () => {
  const j = jogo({ age: 30 });
  const ks = Object.keys(j.PARTIDOS);
  for (const k of ['pt', 'pl', 'pdt', 'missao', 'psol', 'mdb', 'novo', 'psb', 'psdb', 'pp', 'republicanos', 'uniao', 'psd', 'podemos', 'pcdob'])
    assert.ok(ks.includes(k), k);
  for (const k of ['ppp', 'fvb', 'mcd', 'al', 'pop', 'pna']) assert.ok(!ks.includes(k), k + ' fictício saiu');
  for (const pa of Object.values(j.PARTIDOS)) {
    assert.ok(pa.d.length > 40 && pa.espectro && pa.s && pa.n);
    assert.ok(['esquerda', 'centro', 'direita'].includes(pa.ideo));
  }
  assert.equal(j.PARTIDOS.missao.s, 'MISSÃO');
  assert.equal(j.PARTIDOS_ANTIGOS.ppp, 'pt');
});
