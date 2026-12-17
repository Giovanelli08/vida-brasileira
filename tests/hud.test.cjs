const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// Carrega o jogo sem DOM de verdade e expõe só as funções puras da HUD.
function jogo() {
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}
  });
  const elements = new Map();
  const document = {
    body: element(), hidden: false,
    getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); },
    querySelectorAll: () => [], createElement: element, addEventListener() {}
  };
  const ctx = {
    document, scrollTo() {}, addEventListener() {}, window: {}, Math,
    localStorage: { getItem: () => null, setItem() {} },
    location: { protocol: 'file:', pathname: '/', reload() {} },
    fetch: async () => ({ ok: true, headers: { get: () => null } }), setInterval() {}, setTimeout: fn => fn()
  };
  const setup = script.replace('\nbuildStart();', '\nglobalThis.api={infoEvento,decorarAcoes,iconeOpcao,CAT_EV};');
  vm.runInNewContext(setup, ctx);
  return ctx.api;
}

test('evento "Aos N anos": a idade sai do título e a etiqueta vem da categoria', () => {
  const j = jogo();
  const r = j.infoEvento('Aos 12 anos — Escritório do diretor', 'Você foi chamado por causa de uma briga na escola.');
  assert.equal(r.titulo, 'Escritório do diretor');
  assert.equal(r.tag, 'Conflito');
  assert.equal(r.cat, 'conflito');
});

test('evento sem categoria conhecida usa a idade como etiqueta', () => {
  const j = jogo();
  const r = j.infoEvento('Aos 1 anos — Primeiro passo', 'Um dia qualquer.');
  assert.equal(r.tag, 'Aos 1 ano');
  assert.equal(r.titulo, 'Primeiro passo');
  assert.equal(r.cat, 'vida');
});

test('título comum continua inteiro e a categoria vem do texto', () => {
  const j = jogo();
  const r = j.infoEvento('Oferta de promoção', 'O chefe chamou você para uma nova responsabilidade no emprego.');
  assert.equal(r.titulo, 'Oferta de promoção');
  assert.equal(r.tag, 'Carreira');
});

test('prefixo "Prisão ·" vira etiqueta', () => {
  const j = jogo();
  const r = j.infoEvento('Prisão · Visita', 'Quem você quer receber?');
  assert.equal(r.titulo, 'Visita');
  assert.equal(r.tag, 'Prisão');
});

test('listas ganham ícone por palavra-chave e caem no ícone da aba', () => {
  const j = jogo();
  const h = j.decorarAcoes('<button class="act" data-k="x">Dar um presente<small>1 ponto</small></button><button class="act" data-k="y">Coisa sem palavra<small>x</small></button>', 'a');
  assert.match(h, /<i class="ico" aria-hidden="true">🎁<\/i>Dar um presente/);
  assert.match(h, /<i class="ico" aria-hidden="true">✨<\/i>Coisa sem palavra/);
});

test('o botão de voltar do perfil não recebe ícone', () => {
  const j = jogo();
  const h = j.decorarAcoes('<button class="act relback" data-k="rel-voltar">← Todos os relacionamentos</button>', 'r');
  assert.doesNotMatch(h, /class="ico"/);
});

test('toda opção de escolha recebe um emoji: verbo, palavra-chave ou categoria', () => {
  const j = jogo();
  assert.equal(j.iconeOpcao('Desistir da briga', 'conflito'), '🙅');
  assert.equal(j.iconeOpcao('Cabeçada', 'conflito'), '🤕');
  assert.equal(j.iconeOpcao('Pedir desculpas', 'vida'), '🙏');
  assert.equal(j.iconeOpcao('Quero esparguete', 'familia'), '🍝');
  for (const txt of ['Algo bem estranho', 'Xyz', 'Fazer a coisa']) {
    assert.ok(j.iconeOpcao(txt, 'crime').length > 0, txt);
    assert.equal(j.iconeOpcao(txt, 'categoria-inexistente'), '👉');
  }
});

test('emoji no começo do título vira o ícone da janela e não aparece duas vezes', () => {
  const j = jogo();
  const r = j.infoEvento('🪖 Serviço militar voluntário', 'Você fez 18 anos.');
  assert.equal(r.titulo, 'Serviço militar voluntário');
  assert.equal(r.ico, '🪖');
  const q = j.infoEvento('Sem emoji aqui', 'Um texto qualquer.');
  assert.equal(q.titulo, 'Sem emoji aqui');
});
