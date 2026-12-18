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
    globalThis.api={tituloPost,ctxCarreira,nichoAtual,TEMAS_CARREIRA,NICHOS,virarComentarista,virarTreinador,personagem:()=>P,carregar:p=>{P=migrate(p)},Q,year,ageUp,executarAcao,renderFut,renderSheet,CLUBES,CLUBES_2027,ORDEM_CLUBES,CLUBES_EXT,ligaFut,serieDe,forcaClube,novaLiga,jogarRodada,classificar,
      rodadasRestantes,calendario,decisaoNaLiga,resolverChute,resolverChuteMira,resolverDefesaPenalti,resolverArbitro,TONS_ARB,ESTILOS_CHUTE,cobrarBolaParada,conversaArbitro,partidaDecisiva,anoFutebol,assinarContrato,
      iniciarTalento,fazerPeneira,entrarBase,exigeBase,valorMercado,salarioFut,categoriaDe,gerarOfertas,mostrarOfertas,aposentarFut,convocacao,copaDoMundo,lesionar,sortearLesao,naFut,proFut,clubeFut,
      escolherPeneira,trabalhoComum,novoFut,fecharDivisoes,temporadaPro,marcosFama:typeof marcosFama==='function'?marcosFama:null,ganharSeguidores,totalSeg,gerarPropostas,occ,bloqueioMudanca,
      torneioContinental,definirVagas,camposContinentais,sortearGrupos,simularCampoAuto,vagasPadrao,rankSul,empateAuto,CLUBES_SUL,NACOES,SUBSTANCIAS,usarDoping,pararDoping,exameDoping,flagrado,baixaSuspensao,riscoDoping,abrirDoping,dopAtivo,gerarOfertas,fimDeTemporada,setPausa:v=>{pausaFila=v},setFrente:v=>{frenteFila=v},dlg,next,ask,eventoFut,EVENTOS_FUT,LANCES,efLance,fimDeTemporada,jogoCategoria,renderPolitica,ACTS,CARR,migrate,income,remuneracaoCent,mostrarResultado};`);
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

// roteiro de um jogador profissional pronto para as simulações
function profissional({ age = 24, ovr = 70, clube = 'fla', seed = 777, g = 'M', pos = 'ata' } = {}) {
  const j = jogo({ age, seed, g, m: 500000 });
  const p = j.personagem(), f = p.fut;
  f.ativo = true; f.pos = pos; f.talento = 80; f.pot = 90; f.ovr = ovr; f.fama = 30; p.condicionamento = 70;
  j.assinarContrato(j.CLUBES[clube], j.salarioFut(j.CLUBES[clube], ovr), 3, 0, 'Teste');
  p.log = [{ a: age, l: [] }];
  return j;
}
// roteiro de um jogador profissional pronto para as simulações
function profissional({ age = 24, ovr = 70, clube = 'fla', seed = 777, g = 'M', pos = 'ata' } = {}) {
  const j = jogo({ age, seed, g, m: 500000 });
  const p = j.personagem(), f = p.fut;
  f.ativo = true; f.pos = pos; f.talento = 80; f.pot = 90; f.ovr = ovr; f.fama = 30; p.condicionamento = 70;
  j.assinarContrato(j.CLUBES[clube], j.salarioFut(j.CLUBES[clube], ovr), 3, 0, 'Teste');
  p.log = [{ a: age, l: [] }];
  return j;
}

const sorteia = (j, n = 80) => { const t = new Set(); for (let i = 0; i < n; i++) t.add(j.tituloPost()); return [...t]; };
const comRedes = (j, nicho = 'futebol') => { const p = j.personagem(); p.social = { ...(p.social || {}), ativo: true, nicho, redes: { foto: 100, curto: 100, longo: 100 }, posts: [], contratos: [], propostas: [], equipe: {}, viewsAno: { foto: 0, curto: 0, longo: 0 }, freq: { ano: 0, n: 0 } }; return p };
test('0.34.4 posts: quem saiu do futebol para a política deixa de postar sobre futebol', () => {
  const j = jogo({ age: 46, seed: 5 }); const p = comRedes(j);
  p.fut.nivel = 'aposentado';
  assert.equal(j.ctxCarreira(), 'aposentado');
  p.pol = { partido: 'pt', cargo: { k: 'vereador', inicio: 2050, fim: 2054 } };
  assert.equal(j.ctxCarreira(), 'politica');
  const t = sorteia(j);
  assert.ok(t.length >= 4);
  for (const x of t) assert.ok(j.TEMAS_CARREIRA.politica.temas.includes(x), x);
  assert.ok(!t.some(x => /Chuteira|vestiário|golaço|CT/.test(x)));
  assert.equal(j.nichoAtual().n, 'Política e mandato');
});
test('0.34.4 posts: cada carreira tem os seus assuntos, e o futebol em campo continua igual', () => {
  const f = profissional({ age: 24 }); comRedes(f);
  assert.equal(f.ctxCarreira(), 'futebol');
  assert.ok(sorteia(f).every(x => f.NICHOS.futebol.temas.includes(x)));
  const k = jogo({ age: 38, m: 1e6 }); const p = comRedes(k); p.fut.nivel = 'aposentado'; p.fut.fama = 60;
  k.virarComentarista(); assert.equal(k.ctxCarreira(), 'comentarista');
  assert.ok(sorteia(k).every(x => k.TEMAS_CARREIRA.comentarista.temas.includes(x)));
  p.com.ativo = false; p.farda = { corp: 'pm' }; assert.equal(k.ctxCarreira(), 'farda');
  assert.ok(sorteia(k).every(x => k.TEMAS_CARREIRA.farda.temas.includes(x)));
  p.farda = null; p.fut.nivel = 'base'; p.fut.clube = null;
  p.fut.nivel = 'nenhum'; assert.equal(k.ctxCarreira(), null); assert.equal(k.nichoAtual().n, 'Dia a dia');
});
test('0.34.4 posts: outros nichos só misturam o trabalho de vez em quando', () => {
  const j = jogo({ age: 40, seed: 9 }); const p = comRedes(j, 'humor');
  p.fut.nivel = 'aposentado'; p.pol = { partido: 'pl', cargo: { k: 'vereador', inicio: 2050, fim: 2054 } };
  const t = sorteia(j, 200);
  assert.ok(t.some(x => j.NICHOS.humor.temas.includes(x)), 'continua no nicho');
  assert.ok(t.some(x => j.TEMAS_CARREIRA.politica.temas.includes(x)), 'às vezes fala do mandato');
  assert.equal(j.nichoAtual().n, 'Humor');
});
