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
      diagnosticar,processoAgressao,anoJustica,precoMulta,alvoCombate,prepararNPC,person,consumar,LUGARES_INTIMOS,executarAcao,PATLUXO,anoLuxo,patrimonio,temCasaPropria,custoVida:typeof previsao==='function'?previsao:null,mensagemPicante};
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

test('nada de vida íntima com menores: nem ações, nem tela', () => {
  const j = jogo({ age: 17 });
  const p = j.personagem();
  const amigo = j.npc(17); p.amigos.push(amigo);
  assert.ok(!j.acoesPessoa(amigo, 'amigos').some(b => /cama/i.test(b[0])));
  assert.equal(j.renderIntimo(), '');
  assert.equal(j.executarIntimo('int:app'), false);
  const adulto = jogo({ age: 30 });
  const menor = adulto.npc(16); adulto.personagem().amigos.push(menor);
  assert.ok(!adulto.acoesPessoa(menor, 'amigos').some(b => /cama|Confrontar/i.test(b[0])));
});

test('fazer amor: escolhe o lugar, vê a contracepção e a camisinha dá menos felicidade', () => {
  const ganho = (comCamisinha) => {
    const j = jogo({ g: 'M', seed: 777 });
    const p = j.personagem();
    const par = j.npc(26, 'F', { vinculo: 'Namoro', status: 'Em relacionamento', contracepcao: 'pilula' });
    p.par = par; p.intimo.camisinhas = 5;
    const i = j.acoesPessoa(par, 'par').findIndex(b => b[0] === 'Fazer amor');
    assert.ok(i >= 0);
    j.executarRelacao('par', i);
    j.clicar(/Chamar para a cama/);
    j.clicar(/Na sua casa/);
    j.clicar(/Revezar/);
    assert.match(j.texto(), /toma pílula/);
    const antes = p.s.fel;
    j.clicar(comCamisinha ? /Usar camisinha/ : /Sem camisinha/);
    while (j.Q.length) j.mc().find(b => !b.disabled).onclick();
    return { fel: p.s.fel - antes, camisinhas: p.intimo.camisinhas };
  };
  const com = ganho(true), sem = ganho(false);
  assert.equal(com.camisinhas, 4);
  assert.equal(sem.camisinhas, 5);
  assert.ok(sem.fel > com.fel, `sem camisinha (${sem.fel}) deveria dar mais felicidade que com (${com.fel})`);
});

test('IST sem camisinha, diagnóstico na testagem e cura no SUS', () => {
  const j = jogo();
  const p = j.personagem();
  let pegou = false;
  for (let i = 0; i < 40 && !pegou; i++) {
    const n = j.npc(28, 'M', { ist: 'clamidia', istSorteada: true });
    j.consumar(n, false);
    j.Q.length = 0;
    pegou = p.intimo.ists.some(x => x.id === 'clamidia');
  }
  assert.ok(pegou);
  const [txt] = j.diagnosticar();
  assert.match(txt, /Clamídia/);
  assert.equal(p.intimo.ists.length, 0, 'curável sai da lista depois do tratamento');
  assert.equal(p.intimo.ultimaTestagem, 2026 + 25);
});

test('pensão alimentícia é paga todo ano', () => {
  const j = jogo({ m: 20000 });
  const p = j.personagem();
  p.intimo.pensoes.push({ filhoId: 'x', nome: 'Ana Souza', tipo: 'paga', ate: 2026 + 40, valor: 6000 });
  const antes = p.caixaCent;
  j.anoIntimo(); j.Q.length = 0;
  assert.equal(antes - p.caixaCent, 6000 * 100);
});

test('combate com qualquer adulto, inclusive família, mas nunca com criança', () => {
  const j = jogo({ age: 30 });
  const tio = j.npc(50, 'M', { rel: 90 });
  const crianca = j.npc(10, 'M');
  assert.equal(j.alvoCombate(tio, 'fam'), true);
  assert.equal(j.alvoCombate(j.npc(40), 'amigos'), true);
  assert.equal(j.alvoCombate(crianca, 'fil'), false);
});

test('processo: sem dinheiro só resta a Defensoria; revelia condena e a multa cresce na reincidência', () => {
  const j = jogo({ age: 30, m: 0 });
  const p = j.personagem();
  let tentativas = 0;
  while (!p.justica.processos.length && tentativas++ < 30) {
    const vitima = j.npc(35); p.conhecidos.push(vitima);
    j.processoAgressao({ n: vitima, dano: 30, critico: false, provocado: false });
    if (!p.justica.processos.length) j.Q.length = 0;
  }
  assert.equal(p.justica.processos.length, 1);
  const bs = j.mc();
  assert.ok(bs.find(b => /Contratar advogado \(/.test(b.textContent)).disabled, 'advogado sem dinheiro fica bloqueado');
  assert.ok(!bs.find(b => /Defensoria/.test(b.textContent)).disabled, 'Defensoria liberada');
  j.clicar(/Ignorar o processo/);
  const primeira = j.precoMulta(1);
  p.age++; j.anoJustica();
  assert.equal(p.justica.condenacoes, 1);
  assert.ok(p.div.some(d => d.n === 'Indenização judicial'), 'sem dinheiro, a indenização vira dívida');
  assert.ok(j.precoMulta(1) > primeira, 'reincidência deixa a multa mais cara');
  assert.ok(j.precoMulta(2) > j.precoMulta(1), 'briga mais grave custa mais');
});

test('janela de método contraceptivo sempre tem uma saída', () => {
  for (const [g, age] of [['M', 19], ['F', 19], ['M', 30]]) {
    const j = jogo({ g, age });
    j.executarIntimo('int:contracepcao');
    assert.ok(j.mc().some(b => !b.disabled), g + ' ' + age + ' sem opção habilitada');
    j.Q.length = 0;
  }
});

test('loja de luxo: compra sem gastar pontos, soma no patrimônio, cobra manutenção e vende com comissão', () => {
  const j = jogo({ age: 35, m: 20000000 });
  const p = j.personagem();
  const pontos = p.tempo.gastoAno, antes = p.caixaCent;
  assert.equal(j.executarAcao('lux:comprar:toro'), true);
  assert.equal(p.tempo.gastoAno, pontos, 'comprar não gasta pontos da agenda');
  assert.equal(antes - p.caixaCent, 3800000 * 100);
  assert.equal(j.patrimonio(), p.caixaCent + 3800000 * 100, 'o carro entra no patrimônio');
  assert.equal(j.executarAcao('lux:comprar:toro'), false, 'não compra dois iguais');
  const caixa = p.caixaCent;
  j.anoLuxo();
  while (j.Q.length) j.mc().find(b => !b.disabled && /Andar riscado|Ficar em casa/.test(b.textContent) || false)?.onclick() ?? j.mc().find(b => !b.disabled).onclick();
  assert.ok(p.caixaCent < caixa, 'manutenção anual cobrada');
  assert.ok(p.luxo[0].valorCent < 3800000 * 100, 'carro desvaloriza');
  const uid = p.luxo[0].uid, valor = p.luxo[0].valorCent, c2 = p.caixaCent;
  assert.equal(j.executarAcao('lux:vender:' + uid), true);
  assert.equal(p.caixaCent - c2, Math.round(valor * .92 / 100) * 100);
  assert.equal(p.luxo.length, 0);
});

test('mansão conta como casa própria e menores não compram carro', () => {
  const j = jogo({ age: 30, m: 13000000 });
  assert.equal(j.temCasaPropria(), false);
  j.executarAcao('lux:comprar:mansao');
  assert.equal(j.temCasaPropria(), true);
  const jovem = jogo({ age: 16, m: 1000000 });
  assert.ok(jovem.PATLUXO().find(x => x.k === 'lux:comprar:gt').ok === false);
});

test('mensagem picante só existe entre adultos e mexe no romance', () => {
  const j = jogo({ age: 25 });
  const p = j.personagem();
  const par = j.npc(27, 'M', { vinculo: 'Namoro', status: 'Em relacionamento', romance: 40 });
  p.par = par;
  assert.ok(j.acoesPessoa(par, 'par').some(b => b[0] === 'Mandar mensagem picante'));
  const menor = jogo({ age: 17 }); const n = menor.npc(17); menor.personagem().par = n;
  assert.ok(!menor.acoesPessoa(n, 'par').some(b => /picante|Fazer amor/.test(b[0])));
});
