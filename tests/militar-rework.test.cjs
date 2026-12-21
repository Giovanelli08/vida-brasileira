const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 30, g = 'F', m = 0, seed = 4242 } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,entrarFarda,naFarda,anoFarda,CORPORACOES,EVENTOS_FARDA,CARGOS_FARDA,cargosDisponiveis,escolherCargo,encerrarCargo,cursoCarreiraExigido,cursoCarreira,
      exigenciaPromocao,promover,salarioFarda,CONDECORACOES,conferirCondecoracoes,ESPEC_FARDA,especDisponiveis,fazerEspec,faX,patIdx,ACOES_FARDA,renderFarda,renderMilitarExtra,fS,nomePosto,
      TEATROS,FUNCOES_GUERRA,ACOES_GUERRA,EVENTOS_GUERRA,iniciarGuerra,emGuerra,eventoGuerra,anoCampanha,escolherFuncao,executarAcao,year,medalha,cargosExigidosPromocao};
  }`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 50, sau: 90, int: 60, apa: 70 }, m, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 3, cur: 'Direito', casaP: 1
  });
  const mc = () => elements.get('mc')?.children || [];
  return { ...api, mc };
}
const CORPS = ['pm', 'pc', 'pf', 'bm', 'mb', 'fab', 'eb'];

test('0.42: há pelo menos 60 eventos novos na carreira militar e mais de 30 na guerra', () => {
  const j = jogo();
  const novos = j.EVENTOS_FARDA.filter(e => /^m/.test(e.id));
  assert.ok(novos.length >= 60, 'eventos militares novos: ' + novos.length);
  const ids = j.EVENTOS_FARDA.map(e => e.id);
  assert.equal(new Set(ids).size, ids.length, 'ids de eventos da farda repetidos');
  const guerra = j.EVENTOS_GUERRA.filter(e => /^g(tregua|ordemilegal|libfoguetes|congomina|haitiescola|cholera|bandeira)/.test(e.id));
  assert.ok(guerra.length >= 7);
  assert.ok(j.EVENTOS_GUERRA.length >= 60, 'eventos de guerra: ' + j.EVENTOS_GUERRA.length);
});

test('0.42: todos os eventos novos aparecem para alguma corporação e rodam todas as opções sem erro', () => {
  const vistos = new Set();
  for (const ck of CORPS) for (const tk of ['praca', 'oficial']) for (let s = 1; s <= 4; s++) {
    const j = jogo({ seed: s * 31, m: 300000 });
    const p = j.personagem(); p.uf = 'Rio de Janeiro'; p.reg = 'SE';
    j.entrarFarda(ck, tk);
    for (const pos of [1, 3, 5, 7]) {
      p.farda.posto = Math.min(pos, j.CORPORACOES[ck].trilhas[tk].postos.length - 1); p.farda.integridade = 50; p.farda.merito = 80;
      p.farda.cargo = pos === 5 ? { n: 'Teste', desde: 2020, grat: 5, fim: 2099 } : null;
      for (const e of j.EVENTOS_FARDA) {
        if (!e.ok()) continue;
        vistos.add(e.id);
        for (const [, fn] of e.ch) { if (!j.naFarda()) j.entrarFarda(ck, tk); p.s.sau = 90; p.vivo = true; j.Q.length = 0; fn(); }
      }
    }
  }
  const novos = jogo().EVENTOS_FARDA.filter(e => /^m/.test(e.id)).map(e => e.id);
  const faltam = novos.filter(id => !vistos.has(id));
  assert.equal(faltam.length, 0, 'eventos que nunca ficam disponíveis: ' + faltam.join(', '));
});

test('0.42: funções de comando dão gratificação no salário e terminam', () => {
  const j = jogo();
  const p = j.personagem();
  j.entrarFarda('eb', 'praca'); p.farda.posto = 3; p.farda.merito = 90; p.farda.disciplina = 90;
  const lista = j.cargosDisponiveis();
  assert.ok(lista.length >= 1, 'um sargento tem funções disponíveis');
  const antes = j.salarioFarda();
  p.farda.cargo = { n: lista[0].n, desde: j.year(), grat: lista[0].grat, fim: j.year() + 3 };
  assert.ok(j.salarioFarda() > antes, 'a gratificação aumenta o salário');
  j.encerrarCargo('Teste');
  assert.equal(p.farda.cargo, null);
  assert.ok(p.farda.cargosFeitos.includes(lista[0].n));
  assert.ok(!j.cargosDisponiveis().some(c => c.n === lista[0].n), 'não repete a função já exercida');
  // cada corporação tem funções em vários patamares
  for (const ck of CORPS) assert.ok((j.CARGOS_FARDA[ck] || []).length >= 7, ck);
});

test('0.42: a promoção exige curso de carreira e funções de comando nas patentes altas', () => {
  const j = jogo({ age: 40 });
  const p = j.personagem();
  j.entrarFarda('eb', 'oficial');
  const postos = j.CORPORACOES.eb.trilhas.oficial.postos;
  const iCap = postos.indexOf('Capitão');
  assert.ok(iCap > 0);
  Object.assign(p.farda, { posto: iCap - 1, anosPosto: 20, merito: 100, disciplina: 100 });
  assert.match(j.exigenciaPromocao(), /^Exige o Curso de Aperfeiçoamento de Oficiais/);
  p.farda.cursosCarr.push('Curso de Aperfeiçoamento de Oficiais');
  assert.equal(j.exigenciaPromocao(), '');
  const iCel = postos.indexOf('Coronel');
  Object.assign(p.farda, { posto: iCel - 1, anosPosto: 20, cursosCarr: ['Curso Superior de Comando'] });
  assert.match(j.exigenciaPromocao(), /funç/i, 'coronel exige funções de comando');
  p.farda.cargosFeitos = ['A', 'B'];
  assert.equal(j.exigenciaPromocao(), '');
  // sargento: curso de formação para 3º sargento
  const k = jogo(); const q = k.personagem(); k.entrarFarda('eb', 'praca');
  const pr = k.CORPORACOES.eb.trilhas.praca.postos;
  Object.assign(q.farda, { posto: pr.indexOf('3º Sargento') - 1, anosPosto: 20, merito: 100, disciplina: 100 });
  assert.equal(k.cursoCarreiraExigido(), 'Curso de Formação de Sargentos');
  assert.match(k.exigenciaPromocao(), /^Exige o Curso/);
});

test('0.42: condecorações são concedidas por tempo, por contador de missões e por corporação', () => {
  const j = jogo();
  const p = j.personagem();
  assert.ok(j.CONDECORACOES.length >= 35, 'condecorações: ' + j.CONDECORACOES.length);
  j.entrarFarda('mb', 'oficial'); p.farda.anos = 20; p.farda.merito = 90;
  j.conferirCondecoracoes();
  assert.ok(p.farda.medalhas.length >= 1, 'medalha por tempo de serviço');
  const antes = p.farda.medalhas.length;
  j.conferirCondecoracoes();
  assert.equal(p.farda.medalhas.length, antes, 'não concede duas vezes');
  // medalha exclusiva de outra corporação não vale
  const nomes = j.CONDECORACOES.filter(m => m.corps && !m.corps.includes('mb')).map(m => m.n);
  assert.ok(nomes.length > 5);
  for (const n of nomes) assert.ok(!p.farda.medalhas.includes(n), n);
});

test('0.42: curso de especialização e a tela de funções e condecorações renderizam', () => {
  for (const ck of CORPS) {
    const j = jogo({ seed: 9 });
    const p = j.personagem(); j.entrarFarda(ck, 'praca'); p.farda.posto = 2;
    assert.ok(j.especDisponiveis().length >= 1, ck + ' tem especialização');
    j.renderFarda();
    const r = j.renderMilitarExtra();
    assert.match(r, /Funções e formação/);
    assert.match(r, /Condecorações/);
    j.anoFarda(); j.Q.length = 0;
  }
});

test('0.42: dez anos de carreira completa em todas as corporações sem travar', () => {
  for (const ck of CORPS) for (const tk of ['praca', 'oficial']) {
    const j = jogo({ seed: 77 + ck.length, m: 100000 });
    const p = j.personagem(); p.uf = 'Rio de Janeiro';
    j.entrarFarda(ck, tk);
    for (let i = 0; i < 12 && j.naFarda(); i++) {
      p.age++; p.s.sau = 90; p.farda.merito = Math.min(100, p.farda.merito + 8); p.farda.disciplina = 90;
      j.anoFarda();
      let g = 0; while (j.Q.length && g++ < 10) { const b = j.mc().find(b => !b.disabled && !/nova vida/i.test(b.textContent)); if (!b) break; b.onclick(); }
      j.Q.length = 0;
      if (!p.vivo) break;
    }
  }
});

test('0.42: novos teatros, funções e ações de guerra rodam sem erro', () => {
  const j = jogo();
  for (const t of ['libano', 'congo']) assert.ok(j.TEATROS[t] && j.TEATROS[t].n && j.TEATROS[t].risco > 0, t);
  for (const f of ['inteli', 'cmdo']) assert.ok(j.FUNCOES_GUERRA[f] && j.FUNCOES_GUERRA[f].n, f);
  const novas = ['recon', 'defesa', 'medevac', 'contradrone', 'corredor', 'prisioneiros', 'ciber', 'agua', 'treinar', 'racao'];
  for (const k of novas) assert.ok(j.ACOES_GUERRA.some(a => a.k === k), 'ação ' + k);
  const ids = j.ACOES_GUERRA.map(a => a.k); assert.equal(new Set(ids).size, ids.length);
  for (const teatro of Object.keys(j.TEATROS)) for (const funcao of Object.keys(j.FUNCOES_GUERRA)) for (let s = 1; s <= 3; s++) {
    const k = jogo({ seed: s * 13, m: 100000 }); const p = k.personagem(); p.uf = 'Rio de Janeiro';
    k.entrarFarda('eb', 'oficial'); p.farda.posto = 3; p.farda.merito = 90; p.farda.cursos = ['Curso de Comandos'];
    k.iniciarGuerra(teatro, funcao); k.Q.length = 0;
    assert.ok(k.emGuerra(), teatro + '/' + funcao);
    for (const a of k.ACOES_GUERRA) {
      if (a.ok && !a.ok()) continue;
      if (/voltar|desertar|licenca/.test(a.k)) continue;
      p.vivo = true; p.s.sau = 90; k.Q.length = 0; a.fx();
      let g = 0; while (k.Q.length && g++ < 10) { const b = k.mc().find(b => !b.disabled); if (!b) break; b.onclick(); }
      k.Q.length = 0;
      if (!k.emGuerra()) break;
    }
  }
});

test('0.42: eventos de guerra novos rodam todas as opções, nos oito teatros e quatro funções', () => {
  for (const teatro of Object.keys(jogo().TEATROS)) for (const funcao of ['linha', 'saude', 'inteli', 'log']) for (let s = 1; s <= 3; s++) {
    const k = jogo({ seed: s * 101, m: 100000 }); const p = k.personagem(); p.uf = 'Rio de Janeiro';
    k.entrarFarda('eb', 'oficial'); p.farda.posto = 3; p.farda.merito = 90;
    k.iniciarGuerra(teatro, funcao); k.Q.length = 0;
    const g = p.guerra;
    for (const e of k.EVENTOS_GUERRA) {
      if (e.ok && !e.ok()) continue;
      g.arcos = e.id === 'gtregua2' ? { tregua: 'canto' } : g.arcos;
      for (const [, fn] of e.ch) {
        if (!k.emGuerra()) k.iniciarGuerra(teatro, funcao);
        p.vivo = true; p.s.sau = 90; g.anos = 3; k.Q.length = 0; fn();
      }
    }
  }
});

test('0.42: Forças Especiais exigem curso de elite e a função de inteligência exige mérito', () => {
  const j = jogo();
  const p = j.personagem();
  j.entrarFarda('eb', 'praca'); p.farda.cursos = []; p.farda.merito = 40; p.farda.posto = 1;
  assert.ok(!j.FUNCOES_GUERRA.cmdo.ok());
  assert.ok(!j.FUNCOES_GUERRA.inteli.ok());
  p.farda.cursos = ['Curso de Comandos']; p.farda.merito = 70; p.farda.posto = 3;
  assert.ok(j.FUNCOES_GUERRA.cmdo.ok());
  assert.ok(j.FUNCOES_GUERRA.inteli.ok());
});
