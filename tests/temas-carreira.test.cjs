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
    globalThis.api={estadoHudAtual,ESTADOS_HUD,virarTreinador,virarComentarista,naFarda,personagem:()=>P,carregar:p=>{P=migrate(p)},Q,year,ageUp,executarAcao,renderFut,renderSheet,CLUBES,CLUBES_2027,ORDEM_CLUBES,CLUBES_EXT,ligaFut,serieDe,forcaClube,novaLiga,jogarRodada,classificar,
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

const hud = j => j.estadoHudAtual()?.id || '';
test('0.34 temas de carreira: futebol, treinador, comentarista, política e farda têm paleta e arte', () => {
  const ids = new Set(jogo().ESTADOS_HUD.map(e => e.id));
  for (const k of ['futebol', 'treinador', 'comentarista', 'politica', 'farda']) assert.ok(ids.has(k), k);
  for (const k of ['futebol', 'treinador', 'comentarista', 'politica', 'farda']) assert.match(html, new RegExp('body\\[data-estado=' + k + '\\]\\{--lado:url'));
  assert.match(html, /body\[data-tema\]::before/);
  assert.equal(hud(jogo({ age: 30 })), '', 'sem carreira, sem tema');
});

test('0.34 temas: cada situação ativa o seu tema e as crises continuam por cima', () => {
  const f = profissional({ age: 24 });
  assert.equal(hud(f), 'futebol');
  f.personagem().fut.nivel = 'aposentado';
  assert.equal(hud(f), '');
  const t = jogo({ age: 38, m: 1e6 }); t.personagem().fut.nivel = 'aposentado'; t.personagem().fut.fama = 60;
  t.virarComentarista(); assert.equal(hud(t), 'comentarista');
  const k = jogo({ age: 38, m: 1e6, seed: 3 }); k.personagem().fut.nivel = 'aposentado'; k.virarTreinador();
  k.mc().find(b => /Série/.test(b.textContent)).onclick();
  for (let g = 0; g < 200 && k.Q.length; g++) { const b = k.mc().find(x => !x.disabled && !/nova vida/i.test(x.textContent)); if (!b) break; b.onclick() }
  assert.equal(hud(k), 'treinador');
  const p = k.personagem(); p.internado = true;
  assert.equal(hud(k), 'internado', 'crise vence o tema de emprego');
  p.internado = false; p.pol = { ...(p.pol || {}), cargo: { k: 'vereador', inicio: 2050, fim: 2054 } };
  assert.equal(hud(k), 'treinador', 'treinador tem prioridade sobre política');
  p.tec.ativo = false; assert.equal(hud(k), 'politica');
  p.pol.cargo = null; p.farda = { corp: 'exercito' };
  assert.equal(hud(k), 'farda');
  p.farda = null; assert.equal(hud(k), '');
});

test('0.34.3 legibilidade: o dock dos temas tem texto branco e o texto escuro usa cores que funcionam no modo escuro', () => {
  assert.match(html, /body\[data-estado\] \.dock \.db,[^{]*\{color:#fff/);
  assert.match(html, /body\[data-estado\] \.st \.stat-name[^{]*\{color:var\(--azulTxt\)\}/);
  assert.match(html, /body\[data-estado\] \.profile-card \.balance[^{]*\{color:#1c1300/);
  assert.match(html, /body \.st \.stat-name[^{]*\{color:light-dark\(var\(--verdeEsc\),#cfeadb\)\}/);
});
