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
      diagnosticar,processoAgressao,anoJustica,precoMulta,alvoCombate,prepararNPC,person,proximoDia,consumar,LUGARES_INTIMOS,executarAcao,PATLUXO,anoLuxo,patrimonio,temCasaPropria,custoVida:typeof previsao==='function'?previsao:null,mensagemPicante,anoPolitica,requisitoCargo,filiar,executarPolitica,investigacaoJornal,operacaoPF,renderPolitica,recolherPrisao,CARGOS_POL,year,entrarCrime,executarCrime,anoCrime,renderCrime,flagrante,mudarEstado,faccaoPresente,naCrime,rendaCrime,bloqueioEntrarCrime,subirCargo,nomeCargoCrime,ACTS,bloqueioMudanca,entrarFarda,prestarConcurso,requisitoFarda,executarFarda,anoFarda,renderFarda,promover,nomePosto,salarioFarda,naFarda,exigenciaPromocao,eventoFarda,EVENTOS_FARDA,CORPORACOES,alistamento,expulsarFarda};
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

const fecharTudo = j => { let g = 0; while (j.Q.length && g++ < 20) { const b = j.mc().find(b => !b.disabled && !/nova vida/i.test(b.textContent)); if (!b) break; b.onclick(); } };


test('concursos: idade, escolaridade, curso de Direito e ficha limpa', () => {
  const j = jogo({ age: 17 });
  assert.match(j.requisitoFarda('pm', 'praca'), /mínima: 18/);
  const k = jogo({ age: 25 }); // ensino médio
  assert.equal(k.requisitoFarda('pm', 'praca'), '');
  assert.match(k.requisitoFarda('pf', 'praca'), /superior/);
  assert.match(k.requisitoFarda('eb', 'oficial'), /máxima: 22/);
  const p = k.personagem(); p.ed = 3; p.cur = 'Engenharia';
  assert.equal(k.requisitoFarda('pf', 'praca'), '');
  assert.match(k.requisitoFarda('pf', 'oficial'), /Direito/);
  p.cur = 'Direito';
  assert.equal(k.requisitoFarda('pc', 'oficial'), '');
  // reprovado na investigação social
  p.crime.prisoes = 1; p.conc = 40; p.condicionamento = 90;
  const r = k.prestarConcurso('pm', 'praca');
  assert.equal(r, true);
  assert.ok(!k.naFarda());
  assert.match(p.log.at(-1).l.at(-1)?.t || JSON.stringify(p.log.at(-1)), /investigação social|não passou/);
});

test('TAF reprova quem está fora de forma', () => {
  const j = jogo({ age: 22 });
  const p = j.personagem(); p.condicionamento = 20; p.conc = 50;
  j.prestarConcurso('bm', 'praca');
  assert.ok(!j.naFarda());
  assert.match(JSON.stringify(p.log.at(-1)), /teste físico/);
  assert.match(j.requisitoFarda('bm', 'praca'), /neste ano/);
});

test('entrar na PM vira emprego, com salário e posto no feminino', () => {
  const j = jogo({ age: 22, g: 'F' });
  const p = j.personagem();
  j.entrarFarda('pc', 'praca');
  assert.equal(p.job.farda, 1);
  assert.equal(j.nomePosto(), 'Investigadora de 3ª classe');
  assert.equal(p.job.sal, 9000);
  assert.match(j.renderFarda(), /Polícia Civil/);
  assert.match(j.renderFarda(), /Tocar um inquérito/);
  assert.ok(!/Partir em missão/.test(j.renderFarda()), 'polícia não parte em missão das Forças');
});

test('promoção exige interstício e mérito', () => {
  const j = jogo({ age: 22 });
  const p = j.personagem();
  j.entrarFarda('pm', 'praca');
  assert.match(j.exigenciaPromocao(), /Interstício/);
  p.farda.anosPosto = 2; p.farda.merito = 30;
  assert.match(j.exigenciaPromocao(), /Mérito/);
  p.farda.merito = 80;
  assert.equal(j.exigenciaPromocao(), '');
  j.promover(); j.clicar(/continência/);
  assert.equal(j.nomePosto(), 'Cabo');
  assert.equal(p.job.sal, 5900);
  assert.match(p.job.n, /Cabo · PM/);
});

test('cada corporação tem as suas ações', () => {
  const casos = { pm: /patrulhamento/, pc: /inquérito/, pf: /inquérito/, bm: /Atender uma ocorrência/, mb: /Partir em missão/, fab: /Partir em missão/, eb: /Partir em missão/ };
  for (const [ck, re] of Object.entries(casos)) {
    const j = jogo({ age: 20 });
    j.entrarFarda(ck, 'praca');
    j.personagem().farda.posto = 1;
    assert.match(j.renderFarda(), re, ck);
    assert.ok(j.executarFarda('farda:escala'), ck + ' escala');
  }
});

test('ações dão mérito e o curso de elite libera a unidade especial', () => {
  const j = jogo({ age: 24 });
  const p = j.personagem();
  j.entrarFarda('pm', 'praca'); p.farda.posto = 1;
  const m = p.farda.merito;
  j.executarFarda('farda:escala');
  assert.ok(p.farda.merito > m);
  p.farda.cursos.push('Curso de Operações Especiais');
  j.executarFarda('farda:unidade');
  j.clicar(/Operações Especiais/);
  assert.equal(p.farda.unidade, 'Operações Especiais');
});

test('eventos de todas as corporações rodam sem erro', () => {
  for (const ck of ['pm', 'pc', 'pf', 'bm', 'mb', 'fab', 'eb']) for (const tk of ['praca', 'oficial']) {
    for (let s = 1; s <= 6; s++) {
      const j = jogo({ age: 24, seed: s * 97, m: 500000 });
      const p = j.personagem(); p.ed = 3; p.cur = 'Direito'; p.uf = 'Rio de Janeiro'; p.reg = 'SE';
      j.entrarFarda(ck, tk); p.farda.posto = Math.min(5, j.CORPORACOES[ck].trilhas[tk].postos.length - 1); p.farda.integridade = 40; p.farda.anos = 3; p.farda.missoes = 9;
      for (const e of j.EVENTOS_FARDA) {
        if (!e.ok()) continue;
        p.farda.eventos = {}; j.Q.length = 0;
        for (const [, fn] of e.ch) { if (!j.naFarda()) j.entrarFarda(ck, tk); p.s.sau = 90; p.vivo = true; fn(); }
      }
    }
  }
});

test('alistamento aos 18 e fim do serviço militar', () => {
  const j = jogo({ age: 18, g: 'M' });
  const p = j.personagem();
  j.anoFarda();
  assert.match(j.texto(), /Alistamento/);
  j.clicar(/Querer servir/);
  assert.equal(j.nomePosto(), 'Recruta');
  p.age = 19;
  j.anoFarda();
  assert.match(j.texto(), /Fim do serviço militar/);
  j.clicar(/Engajar/);
  assert.equal(j.nomePosto(), 'Soldado');
  const k = jogo({ age: 18, g: 'F' });
  k.anoFarda();
  assert.match(k.texto(), /voluntário/);
  k.clicar(/Não tenho interesse/);
  assert.ok(!k.naFarda());
});

test('mudar de estado: corporação estadual fica, federal vai junto', () => {
  const j = jogo({ age: 30, m: 20000 });
  j.entrarFarda('pm', 'praca');
  const r = j.mudarEstado('S', 0, true);
  assert.ok(!j.naFarda());
  assert.match(r[0], /exoneração da PM/);
  const k = jogo({ age: 30, m: 20000 });
  k.personagem().ed = 3;
  k.entrarFarda('pf', 'praca');
  const r2 = k.mudarEstado('S', 0, true);
  assert.ok(k.naFarda());
  assert.equal(k.personagem().job.farda, 1);
  assert.match(r2[0], /mesma PF/);
});

test('fardado não entra no crime, e preso é excluído', () => {
  const j = jogo({ age: 30 });
  j.entrarFarda('pm', 'praca');
  assert.match(j.bloqueioEntrarCrime(), /PM/);
  j.recolherPrisao(3, 'Corrupção');
  j.anoFarda();
  assert.ok(!j.naFarda());
  assert.ok(j.personagem().farda.flags.expulso);
  assert.match(j.requisitoFarda('bm', 'praca'), /Na prisão|Expuls/);
});

test('reserva remunerada aos 30 anos de serviço', () => {
  const j = jogo({ age: 50 });
  const p = j.personagem();
  j.entrarFarda('bm', 'oficial'); p.farda.posto = 7; p.farda.anos = 30;
  j.executarFarda('farda:reserva');
  assert.ok(!j.naFarda());
  assert.equal(p.apos, 25500);
  assert.equal(p.job, null);
});
