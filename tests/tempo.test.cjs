const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(require('node:path').join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo(saved) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(value) { this.html = value; this.children = []; },
    get innerHTML() { return this.html; },
    addEventListener() {}, append(child) { this.children.push(child); }, focus() {}, querySelector() {}
  });
  const document = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, element());
      return elements.get(id);
    },
    querySelectorAll: () => [],
    createElement: element
  };
  const localStorage = {
    getItem: () => saved,
    setItem: (_, value) => { saved = value; }
  };
  const setup = script.replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={act,gastarTempo,proximoDia,confirmarAno,boot,migrate,novoTempo,bloqueioTempo,Q,
      personagem:()=>P, carregar:p=>{P=migrate(p)}, salvar:()=>save(), abrirEpisodio,
      executarAcao,executarRelacao,atualizarCaixa,assumirCargo,sairEmprego,remuneracaoCent,
      adquirirBem,venderBem,patrimonio,atualizarBens,criarDivida,M,ganho,ofertaPromocao,
      oferecerPromocao,vagasCatalogo,requisitoVaga,entrevistar,prepararNPC,matricular,ageUp,PAT,previsao,
      born,configurar:c=>Object.assign(C,c),openSheet,closeSheet};
  }`);
  const math = Object.create(Math);
  math.random = () => 0.5;
  const scriptContext = { document, localStorage, addEventListener() {}, scrollTo() {}, window: {}, Math: math };
  vm.runInNewContext(setup, scriptContext);
  const api = scriptContext.api;
  api.carregar({
    age: 21, vivo: true, nome: 'Teste', g: 'F', cid: 'Rio de Janeiro', reg: 'SE', cor: 'Branca', cls: 1,
    s: { fel: 70, sau: 100, int: 50, apa: 50 }, m: 0, pais: [], fil: [],
    bens: {}, div: [], flags: {}, used: [], tempo: api.novoTempo(), log: [{ a: 21, l: [] }],
    look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1
  });
  return { ...api, salvo: () => saved, botoes:()=>elements.get('mc').children,
    responder: i => elements.get('mc').children[i].onclick() };
}

test('viagem e consulta esgotam o dia; virar o dia conserva o gasto anual', () => {
  const j = jogo();
  assert.equal(j.gastarTempo('via'), true);
  assert.equal(j.gastarTempo('sus'), true);
  assert.equal(j.gastarTempo('est'), false);
  j.proximoDia();
  assert.equal(j.personagem().tempo.gastoAno, 3);
  assert.equal(j.personagem().tempo.gastoDia, 0);
  assert.equal(j.gastarTempo('est'), true);
});

test('estudo e treino compartilham cotas por categoria', () => {
  const j = jogo();
  for (let i = 0; i < 3; i++) {
    assert.equal(j.gastarTempo('est'), true);
    assert.equal(j.gastarTempo('fura'), false);
    assert.equal(j.gastarTempo('pel'), true);
    assert.equal(j.gastarTempo('acad'), false);
    j.proximoDia();
  }
  assert.equal(j.gastarTempo('fura'), false);
  assert.equal(j.gastarTempo('acad'), false);
});

test('cota anual persiste após reload e passar do último dia não envelhece', () => {
  const j = jogo();
  for (let i = 0; i < 12; i++) {
    assert.equal(j.gastarTempo('teste'+i), true);
    j.proximoDia();
  }
  j.personagem().tempo.dia = 365;
  j.salvar();
  const recarregado = jogo(j.salvo());
  recarregado.boot();
  recarregado.proximoDia();
  assert.equal(recarregado.personagem().tempo.dia, 365);
  assert.equal(recarregado.personagem().age, 21);
  assert.equal(recarregado.gastarTempo('est'), false);
});

test('migração guarda ações anteriores e preserva idade e saldo', () => {
  const j = jogo();
  const p = j.personagem();
  delete p.tempo;
  delete p.caixaCent;
  p.used = ['via', 'est', 'emp'];
  p.m = 250;
  j.carregar(p);
  assert.equal(p.age, 21);
  assert.equal(p.m, 250);
  assert.equal(p.tempo.gastoAno, 3);
  assert.equal(j.gastarTempo('via'), false);
});

test('confirmar a virada avança um ano e restaura o orçamento', () => {
  const j = jogo();
  Object.assign(j.personagem().tempo, { dia: 12, gastoDia: 3, gastoAno: 12 });
  j.confirmarAno();
  j.Q.shift().ch[0][1]();
  assert.equal(j.personagem().age, 22);
  assert.equal(j.personagem().tempo.dia, 1);
  assert.equal(j.personagem().tempo.gastoAno, 0);
  assert.equal(j.personagem().episodio, 22);
  j.confirmarAno();
  assert.equal(j.personagem().age, 22);
});

test('episódio salvo reabre sem custo de tempo e a escolha só tem efeito uma vez', () => {
  const j = jogo();
  Object.assign(j.personagem(), { episodio: 22 });
  j.atualizarCaixa(20000);
  j.personagem().tempo.gastoAno = 12;
  j.salvar();
  const r = jogo(j.salvo());
  r.boot();
  assert.equal(r.Q[0].t, 'Mudança de última hora');
  const escolha = r.Q[0].ch[1][1];
  escolha();
  escolha();
  assert.equal(r.personagem().m, 50);
  assert.equal(r.personagem().tempo.gastoAno, 12);
  assert.equal(r.personagem().episodio, null);
});

test('curso de 2 pontos e entrevista de 1 ponto bloqueiam treino; catálogo permanece grátis', () => {
  const j=jogo(),p=j.personagem();
  j.atualizarCaixa(100000);
  assert.equal(j.executarAcao('curso'),true);
  assert.equal(p.tempo.gastoAno,0);
  j.responder(0);
  assert.equal(p.tempo.gastoAno,2);
  assert.equal(p.habilidades.atendimento,28);
  const vaga=j.vagasCatalogo().find(v=>v.n==='Assistente de atendimento');
  assert.equal(j.requisitoVaga(vaga),'');
  j.entrevistar(vaga);
  if(j.Q.length)j.responder(1);
  assert.equal(p.tempo.gastoAno,3);
  const antes=JSON.stringify(p);
  assert.equal(j.executarAcao('pel'),false);
  assert.equal(JSON.stringify(p),antes);
  assert.equal(j.executarAcao('emp'),true);
  assert.equal(p.tempo.gastoAno,3);
});

test('catálogo e cancelamento de curso não consomem recursos; saldo insuficiente bloqueia compra', () => {
  const j=jogo(),p=j.personagem();
  const antes=JSON.stringify(p);
  assert.equal(j.executarAcao('comprar:carro'),false);
  assert.equal(JSON.stringify(p),antes);
  j.executarAcao('curso');
  assert.ok(j.botoes()[0].disabled);
  j.responder(3);
  assert.equal(p.tempo.gastoAno,0);
  assert.equal(p.livro.length,0);
});

test('uma candidatura por vaga e contratação somente após aceitar oferta', () => {
  const j=jogo(),p=j.personagem();
  p.habilidades.atendimento=90;
  p.s.int=90;
  p.seed=1;
  const vaga=j.vagasCatalogo().find(v=>v.n==='Assistente de atendimento');
  j.entrevistar(vaga);
  assert.equal(p.job,undefined);
  assert.equal(j.Q[0].t,'Oferta de emprego');
  j.responder(1);
  assert.equal(p.job,undefined);
  assert.match(j.requisitoVaga(vaga),/candidatou/);
  const outra=j.vagasCatalogo().find(v=>v.n==='Caixa de supermercado');
  j.entrevistar(outra);
  if(j.Q.length){
    const botao=j.botoes()[0];
    botao.onclick();botao.onclick();
    assert.equal(p.job.n,outra.n);
    assert.equal(p.intervalos.length,1);
  }
});

test('salário de 36.500 ao ano iniciado no dia 101 remunera 26.500 e não é duplicado', () => {
  const j=jogo(),p=j.personagem();
  p.tempo.dia=101;
  j.assumirCargo({n:'Cargo de teste',sal:36500/13,trilha:'atendimento'});
  assert.equal(j.remuneracaoCent(),2650000);
  assert.equal(j.previsao().receita,26500);
  assert.equal(p.caixaCent,0);
  j.confirmarAno();
  const botao=j.botoes()[0];
  botao.onclick();botao.onclick();
  assert.equal(p.age,22);
  const salario=p.livro.filter(x=>x.motivo==='Salário proporcional');
  assert.equal(salario.length,1);
  assert.equal(salario[0].valorCent,2650000);
  assert.equal(p.intervalos[0].diaInicio,1);
});

test('troca de cargo e demissão encerram intervalos sem sobreposição',()=>{
  const j=jogo(),p=j.personagem();
  j.assumirCargo({n:'A',sal:36500/13,trilha:'atendimento'});
  p.tempo.dia=101;
  j.assumirCargo({n:'B',sal:73000/13,trilha:'atendimento'});
  p.tempo.dia=201;
  j.sairEmprego('Saída voluntária');
  assert.equal(j.remuneracaoCent(),3000000);
  assert.equal(p.intervalos[0].diaFim,101);
  assert.equal(p.intervalos[1].diaInicio,101);
  assert.equal(p.intervalos[1].diaFim,201);
  assert.equal(p.job,null);
});

test('critérios de promoção são verificáveis e oferta precisa ser aceita',()=>{
  const j=jogo(),p=j.personagem();
  j.assumirCargo({n:'Assistente',sal:1850,trilha:'atendimento'});
  assert.match(j.ofertaPromocao(),/2 anos/);
  p.experiencia.atendimento=730;p.desempenho=75;p.habilidades.atendimento=45;
  assert.equal(j.ofertaPromocao(),'');
  j.oferecerPromocao();
  assert.equal(p.job.nivel,1);
  j.responder(0);
  assert.equal(p.job.nivel,2);
  assert.match(p.job.n,/Pleno/);
});

test('compra com saldo exato e venda repetida: uma transferência e uma receita',()=>{
  const j=jogo(),p=j.personagem();
  j.atualizarCaixa(300000);
  assert.equal(j.executarAcao('comprar:equip'),true);
  assert.equal(p.caixaCent,0);
  const id=p.ativos.equip.id;
  assert.equal(j.executarAcao('vender:'+id),true);
  assert.equal(j.executarAcao('vender:'+id),false);
  assert.equal(p.caixaCent,300000);
  assert.equal(p.livro.filter(x=>x.motivo==='Venda de equip').length,1);
  assert.ok(p.encargosBens[id]);
});

test('depreciação e dívida alteram patrimônio sem dinheiro fictício',()=>{
  const j=jogo(),p=j.personagem();
  j.atualizarCaixa(3000000);
  assert.equal(j.adquirirBem('carro',30000),true);
  j.criarDivida('Conta',1000,0,0);
  j.atualizarBens();
  assert.equal(p.ativos.carro.valorCent,2700000);
  assert.equal(j.patrimonio(),2600000);
  assert.equal(p.caixaCent,0);
});

test('conta obrigatória não paga cria dívida explícita, sem caixa negativo',()=>{
  const j=jogo(),p=j.personagem();
  j.atualizarCaixa(5000);
  j.M(-100,'Conta de luz');
  assert.equal(p.caixaCent,0);
  assert.equal(p.div[0].sCent,5000);
  assert.equal(p.div[0].n,'Conta de luz');
  assert.equal(j.patrimonio(),-5000);
});

test('atributo 99 respeita teto; aos 50 sem treino reduz condicionamento, não inteligência',()=>{
  assert.equal(jogo().ganho(99,4),100);
  assert.equal(jogo().ganho(80,5),82);
  const j=jogo(),p=j.personagem();
  p.age=49;p.log=[{a:49,l:[]}];p.condicionamento=60;p.s.int=99;
  j.ageUp();
  assert.equal(p.age,50);
  assert.equal(p.condicionamento,58);
  assert.equal(p.s.int,99);
});

test('amizades têm confiança, contato, limite diário e perda por falta de convivência',()=>{
  const j=jogo(),p=j.personagem();
  const amigo=j.prepararNPC({n:'Amigo A',a:21,rel:50,g:'M',cor:'Parda',vivo:true},'Amizade');
  const distante=j.prepararNPC({n:'Amigo B',a:21,rel:50,g:'M',cor:'Parda',vivo:true},'Amizade');
  p.amigos.push(amigo,distante);
  assert.equal(j.executarRelacao('a0',0),true);
  assert.equal(j.executarRelacao('a0',0),false);
  j.proximoDia();
  assert.equal(j.executarRelacao('a0',0),true);
  distante.disponivel=false;
  const antes=JSON.stringify(p);
  assert.equal(j.executarRelacao('a1',0),false);
  assert.equal(JSON.stringify(p),antes);
  assert.equal(amigo.rel,60);
  j.ageUp();
  assert.equal(amigo.rel,60);
  assert.equal(distante.rel,46);
  assert.equal(distante.a,22);
});

test('matrícula não concede diploma instantâneo e histórico guarda início',()=>{
  const j=jogo(),p=j.personagem();
  j.matricular('Computação','fed');
  assert.equal(p.ed,2);
  assert.equal(p.fac.y,0);
  assert.equal(p.educacao.at(-1).tipo,'Matrícula');
  j.ageUp();
  assert.equal(p.fac.y,1);
  assert.equal(p.ed,2);
});

test('agenda permite pular 100 dias sem envelhecer nem restaurar cota anual',()=>{
  const j=jogo(),p=j.personagem();
  j.gastarTempo('pel');
  j.executarAcao('agenda');
  j.responder(2);
  assert.equal(p.tempo.dia,101);
  assert.equal(p.tempo.gastoDia,0);
  assert.equal(p.tempo.gastoAno,1);
  assert.equal(p.age,21);
});

test('migração preserva saldo, família e bens sem inventar preço histórico',()=>{
  const j=jogo();
  const antigo={
    age:32,vivo:true,nome:'Legado',g:'F',cid:'Rio de Janeiro',reg:'SE',cor:'Parda',cls:1,
    s:{fel:60,sau:80,int:70,apa:50},m:2345.67,ed:2,wy:3,
    job:{n:'Caixa de supermercado',sal:1650},bens:{carro:1},div:[{n:'Carro',s:1000,p:100,j:.12}],
    pais:[{n:'Mae',a:62,g:'F',cor:'Parda',rel:80,vivo:true}],fil:[],flags:{},used:['est'],log:[{a:32,l:[]}]
  };
  j.carregar(antigo);
  assert.equal(antigo.caixaCent,234567);
  assert.equal(antigo.pais[0].rel,80);
  assert.equal(antigo.ativos.carro.pagoCent,null);
  assert.equal(antigo.div[0].sCent,100000);
  assert.equal(antigo.tempo.gastoAno,1);
  assert.equal(antigo.diasContribuicao,1095);
  assert.equal(antigo.experiencia.atendimento,0);
});

test('nascimento, menus e viradas reais em todas as regiões',()=>{
  for(const reg of ['N','NE','CO','SE','S']){
    const j=jogo();
    j.configurar({reg,cls:2,nome:'Personagem de teste'});
    j.born();
    const p=j.personagem();
    assert.equal(p.age,0);
    assert.equal(p.pais.length,2);
    for(let i=0;i<55&&p.vivo;i++){
      for(const sheet of ['a','c','p','r','f']){j.openSheet(sheet);j.closeSheet()}
      j.confirmarAno();
      j.responder(0);
      let tentativas=0;
      while(j.Q.length){
        assert.ok(tentativas++<30,'fila de eventos não termina');
        const botoes=j.botoes();
        const indice=j.Q[0].t==='Fim da vida'?botoes.length-1:botoes.findIndex(b=>!b.disabled);
        assert.ok(indice>=0,'evento sem escolha disponível');
        j.responder(indice);
      }
      assert.ok(p.caixaCent>=0);
      assert.ok(Object.values(p.s).every(v=>v>=0&&v<=100));
    }
    assert.ok(p.age>=20,'personagem não atravessou a juventude');
  }
});
