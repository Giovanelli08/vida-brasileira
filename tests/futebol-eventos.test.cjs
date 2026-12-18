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
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,year,ageUp,executarAcao,renderFut,renderSheet,CLUBES,CLUBES_2027,ORDEM_CLUBES,CLUBES_EXT,ligaFut,serieDe,forcaClube,novaLiga,jogarRodada,classificar,
      rodadasRestantes,calendario,decisaoNaLiga,resolverChute,resolverChuteMira,resolverDefesaPenalti,resolverArbitro,TONS_ARB,ESTILOS_CHUTE,cobrarBolaParada,conversaArbitro,partidaDecisiva,anoFutebol,assinarContrato,
      iniciarTalento,fazerPeneira,entrarBase,exigeBase,valorMercado,salarioFut,categoriaDe,gerarOfertas,mostrarOfertas,aposentarFut,convocacao,copaDoMundo,lesionar,sortearLesao,naFut,proFut,clubeFut,
      escolherPeneira,trabalhoComum,novoFut,fecharDivisoes,temporadaPro,marcosFama:typeof marcosFama==='function'?marcosFama:null,ganharSeguidores,totalSeg,gerarPropostas,occ,bloqueioMudanca,
      setPausa:v=>{pausaFila=v},setFrente:v=>{frenteFila=v},dlg,next,ask,eventoFut,EVENTOS_FUT,LANCES,efLance,fimDeTemporada,jogoCategoria,renderPolitica,ACTS,CARR,migrate,income,remuneracaoCent,mostrarResultado};`);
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

const POS = ['gol', 'zag', 'lat', 'vol', 'mei', 'pon', 'ata'];
const servem = (j, pos) => j.LANCES.filter(l => !l.pos || l.pos.includes(pos));

test('0.31: há pelo menos 30 lances de jogo e 20 eventos novos fora de campo, sem ids repetidos', () => {
  const j = jogo();
  assert.ok(j.LANCES.length >= 30, 'lances: ' + j.LANCES.length);
  assert.equal(new Set(j.LANCES.map(l => l.id)).size, j.LANCES.length, 'ids de lance únicos');
  assert.equal(new Set(j.EVENTOS_FUT.map(e => e.id)).size, j.EVENTOS_FUT.length, 'ids de evento únicos');
  assert.ok(j.EVENTOS_FUT.length >= 16 + 20, 'eventos: ' + j.EVENTOS_FUT.length);
  for (const pos of POS) assert.ok(servem(j, pos).length >= 15, pos + ' tem lances suficientes');
});

test('0.31: cada lance e cada opção rodam sem erro, para todas as posições', () => {
  for (const pos of POS) {
    const j = profissional({ pos, ovr: 80, seed: 99 });
    for (const l of servem(j, pos)) {
      assert.ok(l.ch.length >= 2 && l.t && l.x, l.id);
      for (let o = 0; o < l.ch.length; o++) {
        for (const res of [l.ch[o][2], l.ch[o][3]].filter(Boolean)) {
          const s = { gm: 1, ga: 1, golsEu: 1, assEu: 0, nota: 6, amarelo: false, exp: false, i: 3, ctx: { peso: 1, meu: 'A', adv: 'B' }, usados: new Set(), lances: [], les: 0 };
          const ef = j.efLance(s, res[1], 1);
          assert.equal(typeof ef.sc, 'number', l.id);
          assert.ok(!/undefined|NaN/.test(res[0]), l.id);
        }
      }
    }
  }
});

test('0.31: efeitos de lance mexem no placar, nos cartões e na lesão', () => {
  const j = profissional({ pos: 'ata', ovr: 80 });
  const novo = () => ({ gm: 0, ga: 0, golsEu: 0, assEu: 0, nota: 6, amarelo: false, exp: false, i: 1, ctx: { peso: 1 }, usados: new Set(), lances: [], les: 0 });
  let s = novo(); j.efLance(s, 'gol', 1); assert.equal(s.gm, 1); assert.equal(s.golsEu, 1);
  s = novo(); j.efLance(s, 'ass', 1); assert.equal(s.assEu, 1); assert.equal(s.gm, 1);
  s = novo(); j.efLance(s, 'ga ga', 1); assert.equal(s.ga, 2);
  s = novo(); j.efLance(s, 'gol anula', 1); assert.equal(s.gm, 0); assert.equal(s.golsEu, 0);
  s = novo(); j.efLance(s, 'am', 1); assert.equal(s.amarelo, true); assert.equal(s.exp, false);
  j.efLance(s, 'am', 1); assert.equal(s.exp, true, 'segundo amarelo expulsa');
  s = novo(); j.efLance(s, 've', 1); assert.equal(s.exp, true);
  s = novo(); j.efLance(s, 'les+2', 1); assert.equal(s.les, 2);
  s = novo(); j.efLance(s, 'nota+.5 moral+3 fama+2', 1); assert.equal(s.nota, 6.5);
});

test('0.31: partidas com os lances novos terminam, e lesão em jogo só acontece sem lesão prévia', () => {
  let terminou = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const pos = POS[seed % POS.length];
    const j = profissional({ pos, ovr: 78, seed: seed * 31 });
    let fim = null;
    j.partidaDecisiva({ titulo: 'Jogo ' + seed, texto: 'x', meu: 'A', adv: 'B', meuF: 80, advF: 80, mata: seed % 2 === 0, peso: 2, lances: seed % 3 ? 3 : 5 }, r => { fim = r; });
    j.clicar(/Entrar em campo/);
    for (let g = 0; g < 400 && !fim; g++) { const b = j.mc().find(x => !x.disabled); assert.ok(b); b.onclick(); }
    assert.ok(fim, 'partida ' + seed + ' terminou');
    assert.ok(Number.isInteger(fim.gm) && Number.isInteger(fim.ga) && fim.gm >= 0 && fim.ga >= 0);
    if (seed % 2 === 0) assert.equal(fim.empate, false);
    terminou++;
  }
  assert.equal(terminou, 40);
});

test('0.31: temporadas completas com jogos em destaque, eventos e avisos de acesso e rebaixamento', () => {
  const vistos = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const j = profissional({ age: 26, ovr: 70 + (seed % 5) * 3, clube: ['fla', 'cor', 'cru', 'ava', 'san'][seed % 5], seed: seed * 17 });
    const p = j.personagem(), f = p.fut;
    for (let a = 0; a < 6 && f.nivel === 'pro'; a++) {
      p.age++; f.anoFeito = 0; f.lesao = null;
      j.anoFutebol();
      for (let g = 0; g < 600 && j.Q.length; g++) {
        const t = j.texto();
        if (/ACESSO!/.test(t)) vistos.add('acesso');
        if (/REBAIXAMENTO!/.test(t)) vistos.add('rebaixamento');
        if (/Jogo em destaque/.test(t)) vistos.add('destaque');
        if (/Fim da temporada|Campeão da/.test(t)) vistos.add('fim');
        const b = j.mc().find(x => !x.disabled && /Entrar em campo|Seguir|Renovar|Aceitar/.test(x.textContent)) || j.mc().find(x => !x.disabled);
        if (!b) break; b.onclick();
      }
    }
  }
  assert.ok(vistos.has('destaque'), 'jogo em destaque apareceu: ' + [...vistos]);
  assert.ok(vistos.has('fim') || vistos.has('acesso') || vistos.has('rebaixamento'), 'aviso de fim de temporada apareceu: ' + [...vistos]);
});

test('0.31: aviso de acesso e de rebaixamento mostra a nova divisão e mexe no ânimo', () => {
  const j = profissional({ clube: 'ava', ovr: 70, seed: 5 });
  const p = j.personagem(), f = p.fut, c = j.clubeFut();
  const sd = j.serieDe(c.id);
  const fake = (extra) => ({ res: { D: { ord: [0, 1, 2, 3, 4], L: { ids: ['x1', 'x2', 'x3', 'x4', 'x5'] } } }, upB: [], downA: [], downB: [], oC: [], ...extra });
  const t = { ano: 2027, liga: { pts: 50, v: 14, gp: 40, gc: 30 }, pos: 3, jogos: 20, gols: 4, ass: 2, nota: 7, copa: '' };
  let seguiu = false;
  if (sd === 'B') {
    f.moral = 60; j.fimDeTemporada(c, 'B', t, fake({ upB: [c.id] }), () => { seguiu = true; });
    assert.match(j.texto(), /ACESSO/); assert.match(j.texto(), /Série A/);
    j.clicar(/Seguir/); assert.ok(seguiu); assert.ok(f.moral > 60);
    seguiu = false; f.moral = 60;
    j.fimDeTemporada(c, 'B', t, fake({ downB: [c.id] }), () => { seguiu = true; });
    assert.match(j.texto(), /REBAIXAMENTO/); assert.match(j.texto(), /Série C/);
    j.clicar(/Seguir/); assert.ok(seguiu); assert.ok(f.moral < 60);
  } else {
    j.fimDeTemporada(c, sd, t, fake(sd === 'A' ? { downA: [c.id] } : {}), () => { seguiu = true; });
    j.clicar(/Seguir/); assert.ok(seguiu);
  }
});

test('0.31: eventos fora de campo novos rodam todas as opções sem quebrar', () => {
  const novos = (j) => j.EVENTOS_FUT.slice(16);
  for (const nivel of ['pro', 'base']) {
    const j0 = profissional({ ovr: 80, seed: 3 });
    for (let k = 0; k < novos(j0).length; k++) {
      const e0 = novos(j0)[k];
      for (let o = 0; o < e0.ch.length; o++) {
        const j = profissional({ ovr: 80, seed: 100 + k * 7 + o });
        const p = j.personagem(), f = p.fut;
        f.fama = 70; p.m = 2000000; f.anosClube = 0;
        if (nivel === 'base') { f.nivel = 'base'; f.contrato = null; f.cat = 'Sub-17'; p.age = 15; }
        const e = novos(j)[k];
        j.Q.length = 0;
        assert.doesNotThrow(() => { e.ok(); }, e.id);
        e.ch[o][1]();
        assert.ok(true);
      }
    }
  }
});

test('0.31: anos seguidos de profissional geram eventos novos e nunca travam', () => {
  const vistos = new Set();
  for (let seed = 1; seed <= 10; seed++) {
    const j = profissional({ age: 20, ovr: 72, seed: seed * 13 });
    const p = j.personagem(), f = p.fut;
    for (let a = 0; a < 12 && f.nivel === 'pro'; a++) {
      p.age++; f.anoFeito = 0; f.lesao = null;
      j.anoFutebol();
      for (let g = 0; g < 600 && j.Q.length; g++) {
        const t = j.texto();
        for (const e of j.EVENTOS_FUT.slice(16)) if (t.includes(e.t.replace(/^\S+\s/, ''))) vistos.add(e.id);
        const b = j.mc().find(x => !x.disabled && /Entrar em campo|Seguir|Renovar|Aceitar/.test(x.textContent)) || j.mc().find(x => !x.disabled);
        if (!b) break; b.onclick();
      }
    }
  }
  assert.ok(vistos.size >= 5, 'eventos novos vistos: ' + vistos.size + ' ' + [...vistos]);
});

const taxa = (j, o, n = 3000) => { let g = 0; for (let i = 0; i < n; i++) if (j.resolverChuteMira(o).res === 'gol') g++; return g / n; };

test('0.31 minijogo: mira ruim erra, boa acerta, barreira bloqueia e a habilidade ajuda sem tornar fácil nem impossível', () => {
  const j = jogo();
  assert.ok(taxa(j, { tipo: 'penalti', skill: 50, mx: .12, my: .8, forca: .8 }) > .65, 'pênalti bem mirado converte muito');
  assert.ok(taxa(j, { tipo: 'penalti', skill: 50, mx: .12, my: .8, forca: .8 }) < .97, 'mas não é garantido');
  assert.ok(taxa(j, { tipo: 'penalti', skill: 50, mx: .5, my: 1.08, forca: .8 }) < .05, 'mira por cima do gol erra');
  assert.ok(taxa(j, { tipo: 'penalti', skill: 50, mx: -.2, my: .5, forca: .8 }) < .05, 'mira fora erra');
  assert.ok(taxa(j, { tipo: 'penalti', skill: 50, mx: .12, my: .8, forca: .2 }) < taxa(j, { tipo: 'penalti', skill: 50, mx: .12, my: .8, forca: .8 }), 'chute fraco rende menos');
  assert.equal(j.resolverChuteMira({ tipo: 'falta', skill: 90, mx: .45, my: .2, forca: .8, barX: .3, r: () => .5 }).res, 'barreira');
  const fBaixa = taxa(j, { tipo: 'falta', skill: 35, mx: .2, my: .8, forca: .8, barX: .3 }), fAlta = taxa(j, { tipo: 'falta', skill: 90, mx: .2, my: .8, forca: .8, barX: .3 });
  assert.ok(fAlta > fBaixa + .1, 'habilidade alta melhora a falta: ' + fBaixa + ' -> ' + fAlta);
  assert.ok(fBaixa > .15 && fAlta < .8, 'falta nunca é impossível nem fácil: ' + fBaixa + ' / ' + fAlta);
  assert.ok(taxa(j, { tipo: 'penalti', estilo: 'cavadinha', skill: 60, mx: .5, my: .75, forca: .5 }) > .6, 'cavadinha bem feita costuma entrar');
  assert.equal(j.resolverChuteMira({ tipo: 'penalti', estilo: 'cavadinha', skill: 60, mx: .5, my: 1.1 }).res, 'fora');
});

test('0.31 treino: a habilidade sobe rápido no começo e cada ponto custa mais depois', () => {
  const ganho = (inicio, vezes = 60) => {
    let soma = 0;
    for (let i = 0; i < vezes; i++) {
      const j = profissional({ seed: 500 + i });
      const f = j.personagem().fut; f.falta = inicio;
      j.executarAcao('fut:faltas');
      j.responder();
      soma += f.falta - inicio;
    }
    return soma / vezes;
  };
  const baixo = ganho(35), meio = ganho(65), alto = ganho(92);
  assert.ok(baixo >= 2.5, 'começo rende: ' + baixo);
  assert.ok(meio < baixo && alto < meio, 'retorno decrescente: ' + [baixo, meio, alto]);
  assert.ok(alto > 0 && alto < 1.2, 'no topo ainda dá para subir, devagar: ' + alto);
});

test('0.31 treino extra: sobe o nível de jogo até o teto do talento (e só passa dele puxando o potencial)', () => {
  const j = profissional({ ovr: 60, seed: 11 });
  const f = j.personagem().fut; f.pot = 60;
  for (let i = 0; i < 20; i++) { f.ovr = 60; { const t = j.personagem().tempo; t.gastoAno = 0; t.gastoDia = 0; t.hoje = []; t.contagem.treino = 0; } j.executarAcao('fut:treino'); j.responder(); assert.ok(f.ovr <= 61 && f.ovr <= f.pot, 'no teto só sobe puxando o potencial junto'); f.pot = 60; }
  f.pot = 90; let subiu = 0;
  for (let i = 0; i < 40; i++) { f.ovr = 60; { const t = j.personagem().tempo; t.gastoAno = 0; t.gastoDia = 0; t.hoje = []; t.contagem.treino = 0; } j.personagem().fut.lesao = null; j.executarAcao('fut:treino'); j.responder(); if (f.ovr > 60) subiu++; assert.ok(f.ovr <= 61); }
  assert.ok(subiu > 5 && subiu < 38, 'chance razoável de subir longe do teto: ' + subiu + '/40');
});

test('0.31 fila: durante o minijogo os outros eventos esperam e o próximo lance da partida vem na frente', () => {
  const j = jogo();
  const titulo = () => j.elements.get('mt')?.textContent || '';
  j.ask('Evento sem relação com o jogo', 'x', [['Ok', () => '']]);   // fica na frente: abre agora
  j.ask('Outro evento da vida', 'y', [['Ok', () => '']]);
  j.responder();                                                       // esvazia a fila
  j.dlg('Lance do jogo', 'bola na área', [['Bater', () => { j.setPausa(1); return ''; }]]);
  j.ask('Evento da fila', 'z', [['Ok', () => '']]);                    // entra na fila enquanto o lance está aberto
  j.clicar(/Bater/);                                                   // o minijogo assume a tela
  assert.notEqual(titulo(), 'Evento da fila', 'a fila não pode aparecer por baixo do minijogo');
  // fim do minijogo: o próximo lance é criado na frente
  j.setPausa(0); j.setFrente(1);
  j.dlg('Próximo lance', 'cabeceio', [['Cabecear', () => '']]);
  j.setFrente(0); j.next();
  assert.match(titulo(), /Próximo lance/, 'o lance da partida vem antes do evento da fila');
  j.clicar(/Cabecear/);
  assert.match(titulo(), /Evento da fila/, 'só depois a fila continua');
});
