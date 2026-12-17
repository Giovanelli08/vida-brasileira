const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 18, int = 55, part = false, cls = 1, seed = 777, ed = 2 } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,notasEnem,tituloCargo,cargoExibido,ofertaPromocao,oferecerPromocao,assumirCargo,requisitoVaga,vagasCatalogo,
      CURSOS,JOBS,LADDERS,trilhaCurso,PROMO,occ,trajetoriaFacts,vagas,aproximacaoSocial,ofertaSairDeCasa,bloqueioRelacao,RELS,lembrarCarreira,nivelRetorno,vagaComMemoria,profissoesDoCurso,sairEmprego,CARR,executarAcao};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g: 'F', cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls, seed,
    s: { fel: 50, sau: 90, int, apa: 70 }, m: 0, pais: [], fil: [], bens: {}, div: [], flags: part ? { part: 1 } : {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed, casaP: 1, study: 10
  });
  return { ...api, mc: () => elements.get('mc')?.children || [] };
}

test('ENEM: cinco provas e médias realistas (escola pública perto de 550, particular acima)', () => {
  const media = (opts, n = 400) => {
    let soma = 0;
    for (let i = 0; i < n; i++) {
      const j = jogo({ ...opts, seed: 1000 + i });
      const r = j.notasEnem();
      for (const k of ['l', 'h', 'n', 'm']) assert.ok(r[k] >= 300 && r[k] <= 980, k + ' ' + r[k]);
      assert.ok(r.red >= 0 && r.red <= 1000 && r.red % 40 === 0, 'redação ' + r.red);
      soma += r.media;
    }
    return soma / n;
  };
  const pub = media({ int: 55, part: false, cls: 1 });
  const priv = media({ int: 65, part: true, cls: 3 });
  assert.ok(pub > 500 && pub < 610, 'pública ' + pub);
  assert.ok(priv > pub + 30, 'particular ' + priv + ' x pública ' + pub);
});

test('ENEM: nota 900 ou mais é raríssima', () => {
  let altas = 0;
  for (let i = 0; i < 400; i++) if (jogo({ int: 55, seed: 5000 + i }).notasEnem().media >= 900) altas++;
  assert.ok(altas <= 4, altas + ' notas acima de 900 em 400');
});

test('catálogo: todo curso tem emprego e todo emprego com curso aponta para um curso que existe', () => {
  const j = jogo();
  for (const [c, v] of Object.entries(j.CURSOS)) {
    assert.equal(v.length, 3, c);
    assert.ok(j.JOBS.some(x => x.cur === c), 'sem emprego para ' + c);
  }
  for (const x of j.JOBS) if (x.cur) assert.ok(j.CURSOS[x.cur], x.n + ' → ' + x.cur);
  assert.ok(Object.keys(j.CURSOS).length >= 30);
  assert.ok(j.JOBS.length >= 70);
});

test('trajetória: Júnior, Pleno, Sênior e Gestor com nomes próprios ou padrão', () => {
  const j = jogo();
  const dev = { n: 'Desenvolvedor(a) de software', trilha: 'software' };
  assert.deepEqual([1, 2, 3, 4].map(n => j.tituloCargo(dev, n)), ['Desenvolvedor(a) Júnior', 'Desenvolvedor(a) Pleno', 'Desenvolvedor(a) Sênior', 'Gerente de Engenharia']);
  const gen = { n: 'Garçom/Garçonete', trilha: 'atendimento', g: 'Maître' };
  assert.deepEqual([1, 2, 3, 4].map(n => j.tituloCargo(gen, n)), ['Garçom/Garçonete · Júnior', 'Garçom/Garçonete · Pleno', 'Garçom/Garçonete · Sênior', 'Maître']);
  const sem = { n: 'Caixa de supermercado', trilha: 'atendimento' };
  assert.equal(j.tituloCargo(sem, 4), 'Gestor(a) de Atendimento');
});

test('promoção sobe até Gestor, com mais exigência a cada degrau e aumento de salário', () => {
  const j = jogo({ age: 40, ed: 3 }), p = j.personagem();
  j.assumirCargo({ n: 'Analista administrativo', sal: 6200, trilha: 'atendimento' });
  assert.equal(j.occ(), 'Analista Júnior');
  const sobe = (exp, des, hab) => { p.experiencia.atendimento = exp; p.desempenho = des; p.habilidades.atendimento = hab; p.flags = {}; };
  sobe(729, 100, 100); assert.match(j.ofertaPromocao(), /2 anos/);
  sobe(730, 100, 100); assert.equal(j.ofertaPromocao(), ''); j.oferecerPromocao(); j.Q[0].ch[0][1](); j.Q.length = 0;
  assert.equal(p.job.nivel, 2); assert.equal(p.job.n, 'Analista Pleno'); assert.equal(p.job.sal, 7750);
  sobe(1460, 74, 100); assert.match(j.ofertaPromocao(), /desempenho de 75/);
  sobe(1460, 75, 100); j.oferecerPromocao(); j.Q[0].ch[0][1](); j.Q.length = 0;
  assert.equal(p.job.nivel, 3); assert.equal(p.job.n, 'Analista Sênior');
  sobe(2555, 80, 67); assert.match(j.ofertaPromocao(), /habilidade de 68/);
  sobe(2555, 80, 68); j.oferecerPromocao(); j.Q[0].ch[0][1](); j.Q.length = 0;
  assert.equal(p.job.nivel, 4); assert.equal(p.job.n, 'Gerente Administrativo(a)');
  assert.ok(p.job.sal > 6200 * 2);
  sobe(9999, 100, 100); assert.match(j.ofertaPromocao(), /topo/);
});

test('vaga do mesmo cargo base continua bloqueada depois de promovido', () => {
  const j = jogo({ age: 30, ed: 3 });
  j.personagem().cur = 'Administração'; j.personagem().habilidades.atendimento = 100;
  j.assumirCargo({ n: 'Analista administrativo', sal: 6200, trilha: 'atendimento', nivel: 2, base: 'Analista administrativo' });
  const vaga = j.vagasCatalogo().find(v => v.n === 'Analista administrativo');
  assert.equal(j.requisitoVaga(vaga), 'Já ocupa este cargo');
});

test('formatura dá habilidade na trilha certa do curso', () => {
  const j = jogo();
  assert.equal(j.trilhaCurso('Ciência de Dados'), 'software');
  assert.equal(j.trilhaCurso('Odontologia'), 'tecnica');
  assert.equal(j.trilhaCurso('Letras'), 'atendimento');
});

test('aos 21 anos o jogo oferece sair da casa dos pais', () => {
  const j = jogo({ age: 21 }), p = j.personagem();
  assert.equal(p.casaP, 1);
  j.assumirCargo({ n: 'Assistente', sal: 2500, trilha: 'atendimento' });
  assert.equal(j.ofertaSairDeCasa(), true);
  assert.match(j.Q[0].t, /Sair da casa dos pais/);
  assert.equal(j.Q[0].ch.length, 2);
  j.Q[0].ch[0][1]();
  assert.equal(p.casaP, 0);
  assert.equal(j.ofertaSairDeCasa(), false, 'quem já saiu não recebe a oferta');
});

test('sair de casa fica bloqueado sem renda nem reserva, mas dá para ficar', () => {
  const j = jogo({ age: 21 });
  j.ofertaSairDeCasa();
  const [sair, ficar] = j.Q[0].ch;
  assert.equal(typeof sair[2], 'function');
  assert.equal(sair[2](), true);
  ficar[1]();
  assert.equal(j.personagem().casaP, 1);
});

test('de vez em quando alguém se aproxima e vira amigo ou conhecido', () => {
  let achou = 0, amigos = 0, conhecidos = 0;
  for (let seed = 1; seed < 80 && achou < 5; seed++) {
    const j = jogo({ age: 25, seed }), p = j.personagem();
    if (!j.aproximacaoSocial()) continue;
    achou++;
    assert.match(j.Q[0].t, /Alguém se aproxima/);
    assert.ok(j.Q[0].ch.length >= 3);
    j.Q[0].ch[0][1]();
    amigos += p.amigos.length; conhecidos += p.conhecidos.length;
  }
  assert.ok(achou >= 3, 'a aproximação acontece com frequência');
  assert.ok(amigos + conhecidos === achou, 'toda aproximação gera um contato');
  assert.ok(amigos >= 1, 'pelo menos uma vira amizade na hora');
});

test('amizade com colega exige menos: afinidade 35% e confiança 25%', () => {
  const j = jogo({ age: 25 });
  const n = { id: 'x', n: 'Fulano', a: 25, vivo: true, disponivel: true, rel: 36, confianca: 26, romance: 0, status: 'Solteiro(a)', historico: [] };
  const x = { p: n, b: [['Construir amizade', () => '', 'amizade']], i: 'x', grupo: 'colegas' };
  assert.equal(j.bloqueioRelacao(x, 0), '');
  n.confianca = 24;
  assert.match(j.bloqueioRelacao(x, 0), /25%/);
});

test('carreira tem memória: o médico que pede demissão volta no nível em que estava', () => {
  const j = jogo({ age: 50, ed: 3 }), p = j.personagem();
  p.cur = 'Medicina'; p.habilidades.tecnica = 100;
  j.assumirCargo({ n: 'Médico(a)', sal: 19000, trilha: 'tecnica', nivel: 3, base: 'Médico(a)' });
  assert.equal(p.job.nivel, 3);
  j.sairEmprego('Pedido de demissão');
  assert.equal(p.job, null);
  assert.equal(j.nivelRetorno('Médico(a)'), 3);
  const vaga = j.vagasCatalogo().find(v => v.n === 'Médico(a)');
  const v = j.vagaComMemoria(vaga);
  assert.equal(v.nivel, 3);
  assert.equal(v.n, 'Médico(a) Especialista');
  assert.equal(v.sal, Math.round(19000 * 1.6));
  j.assumirCargo(v);
  assert.equal(p.job.nivel, 3);
  assert.equal(j.occ(), 'Médico(a) Especialista');
});

test('depois de dez anos longe, o retorno perde um nível; sem histórico começa no Júnior', () => {
  const j = jogo({ age: 55, ed: 3 }), p = j.personagem();
  p.carreiras = { 'Advogado(a)': { nivel: 4, sal: 8500, ano: 2000 } };
  assert.equal(j.nivelRetorno('Advogado(a)'), 3);
  assert.equal(j.nivelRetorno('Engenheiro(a)'), 1);
  const vaga = j.vagasCatalogo().find(v => v.n === 'Engenheiro(a)');
  assert.equal(j.vagaComMemoria(vaga), vaga);
});

test('as profissões ficam ligadas ao curso e aparecem em destaque na Carreira', () => {
  const j = jogo({ age: 30, ed: 3 }), p = j.personagem();
  assert.deepEqual(Array.from(j.profissoesDoCurso('Odontologia')), ['Dentista']);
  assert.ok(j.profissoesDoCurso('Direito').length >= 3);
  p.cur = 'Direito';
  const itens = j.CARR().filter(x => x.grp === '⭐ Profissões da sua formação');
  assert.ok(itens.length >= 3, 'vagas da formação: ' + itens.length);
  assert.ok(itens.every(x => x.k.startsWith('vf:')));
});

test('carregar um save que já tem emprego não quebra e registra o nível na memória da carreira', () => {
  const j = jogo({ age: 40, ed: 3 }), p = j.personagem();
  p.job = { n: 'Engenheiro(a)', sal: 12000, trilha: 'tecnica', nivel: 2, base: 'Engenheiro(a)' };
  const k = jogo({ age: 40, ed: 3 });
  k.carregar({ ...JSON.parse(JSON.stringify(p)), carreiras: undefined });
  assert.equal(k.personagem().carreiras['Engenheiro(a)'].nivel, 2);
});
