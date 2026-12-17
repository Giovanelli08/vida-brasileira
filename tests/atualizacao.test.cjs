const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// Monta o jogo com um servidor falso: cada chamada a fetch devolve a próxima ETag da lista.
function pagina(etags, { protocolo = 'https:' } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}
  });
  const body = element();
  const document = {
    body, hidden: false,
    getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); },
    querySelectorAll: () => [], createElement: element, addEventListener() {}
  };
  const estado = { recargas: 0, pedidos: 0, salvo: null };
  const fila = [...etags];
  const ctx = {
    document, scrollTo() {}, addEventListener() {}, window: {}, Math,
    localStorage: { getItem: () => null, setItem: (_, v) => { estado.salvo = v; } },
    location: { protocol: protocolo, pathname: '/', reload() { estado.recargas++; } },
    fetch: async () => { estado.pedidos++; const e = fila.length > 1 ? fila.shift() : fila[0];
      return { ok: true, headers: { get: h => (h === 'etag' ? e : null) } }; },
    setInterval() {}, setTimeout: fn => fn()
  };
  const setup = script.replace('\nbuildStart();', '\nglobalThis.api={checarVersao,ask,Q,aplicarAtualizacao,mc:()=>document.getElementById("mc")};');
  vm.runInNewContext(setup, ctx);
  return { ...ctx.api, estado, body };
}
const esperar = () => new Promise(r => setImmediate(r));

test('mesma versão no servidor: a aba não recarrega', async () => {
  const p = pagina(['"v1"']);
  await esperar(); await p.checarVersao(); await p.checarVersao();
  assert.equal(p.estado.recargas, 0);
  assert.ok(p.estado.pedidos >= 3);
});

test('deploy novo: a aba avisa e recarrega uma única vez', async () => {
  const p = pagina(['"v1"', '"v2"']);
  await esperar(); await p.checarVersao(); await p.checarVersao();
  assert.equal(p.estado.recargas, 1);
  assert.match(p.body.children[0].textContent, /Nova versão/);
});

test('com uma escolha aberta, espera a janela fechar antes de recarregar', async () => {
  const p = pagina(['"v1"', '"v2"']);
  await esperar();
  p.ask('Teste', 'Escolha algo', [['Ok', () => '']]);
  await p.checarVersao();
  assert.equal(p.estado.recargas, 0);
  assert.equal(p.aplicarAtualizacao.pendente, true);
  p.mc().children[0].onclick();
  assert.equal(p.estado.recargas, 1);
});

test('aberto como arquivo local, não fica consultando servidor', async () => {
  const p = pagina(['"v1"'], { protocolo: 'file:' });
  await esperar();
  assert.equal(p.checarVersao, null);
  assert.equal(p.estado.pedidos, 0);
});
