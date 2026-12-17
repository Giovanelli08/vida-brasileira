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
      born,configurar:c=>Object.assign(C,c),openSheet,closeSheet,RELS,renderRelacoes,anoSocial,idadeRomantica,escolherContato,listaRelacoes,eventoSocialAnual,EVENTOS_NORDESTE,elegivelNordeste,escolherNordeste,enfileirarNordeste,processarEleicao,modificadorFesta,pesoEventoNordeste,multiplicarEfeitoNordeste,aplicarDesfechoNordeste,alvoNordeste,
      CENAS_VIDA,RELATOS_VIDA,pickEvents,disponivelVida,render,renderDiary,
      MOV_COMBATE,statsMov,ACTS,iniciarCombate,estaPreso,recolherPrisao,anoPrisao,
      CARR,GRUPOS_FICCAO,CARGOS_FICCAO,crimeAtivo,cargoCrime,entrarCrime,promocaoCrime,eventoCrime,proximoCargo};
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
  return { ...api, salvo: () => saved, el:id=>document.getElementById(id), botoes:()=>elements.get('mc').children,
    responder: i => elements.get('mc').children[i].onclick() };
}

test('HUD alterna diario e secoes e bloqueia o fundo do modal',()=>{
  const j=jogo();j.render();j.openSheet('r');
  assert.equal(j.el('timeline').hidden,true);
  assert.equal(j.el('sheet').hidden,false);
  j.closeSheet();
  assert.equal(j.el('timeline').hidden,false);
  assert.equal(j.el('sheet').hidden,true);
  assert.equal(j.el('acts').innerHTML,'');
  j.confirmarAno();
  assert.equal(j.el('game').inert,true);
  assert.doesNotMatch(j.Q[0].x,/pontos/i);
  j.responder(1);
  assert.equal(j.el('game').inert,false);
  assert.equal(j.el('modal').hidden,true);
});
test('diario abre ano mais recente e recolhe registros tecnicos',()=>{
  const j=jogo(),p=j.personagem();
  p.log=[{a:20,l:[['Ano antigo','']]},{a:21,l:[['Ano recente',''],['Fechamento: resumo','']]}];
  j.renderDiary();
  const h=j.el('log').innerHTML;
  assert.ok(h.indexOf('Ano recente')<h.indexOf('Ano antigo'));
  assert.match(h,/<details[^>]*>[\s\S]*Resumo e vínculos/);
});
test('novos eventos têm os três perfis e desfecho neutro sem efeito',()=>{
  const j=jogo();
  assert.equal(j.CENAS_VIDA.length,38);assert.equal(j.RELATOS_VIDA.length,18);
  for(const e of j.CENAS_VIDA){
    assert.equal(new Set(e.opcoes.map(o=>o.tipo)).size,3);
    assert.equal(Object.keys(e.opcoes.find(o=>o.tipo==='neutro').efeitos).length,0);
  }
  for(const e of j.RELATOS_VIDA)assert.equal(e.textos.length,3);
});
test('cadencia anual varia por idade e sorte; nao repete eventos no mesmo ano',()=>{
  const j=jogo();const contagens=new Set();
  for(const age of [1,8,16,25,45,73])for(let seed=1;seed<=6;seed++){
    const p=j.personagem();p.age=age;p.seed=seed;p.log=[{a:age,l:[]}];p.eventosVida={};p.sch=age>=6&&age<=17?'Pública':null;
    const n=j.pickEvents();contagens.add(n);
    assert.ok(n>=2&&n<=(age<4?3:age<13?4:5),age+': '+n);
    assert.equal(Object.keys(p.eventosVida).length,n);
    for(let cycle=0;j.Q.length&&cycle<20;cycle++){
      const i=j.botoes().findIndex(b=>!b.disabled);
      assert.ok(i>=0);j.responder(i);
    }
    assert.equal(j.Q.length,0);
  }
  assert.ok(contagens.size>=2);
});
test('eventos escolares exigem matricula e respeitam intervalo de repeticao',()=>{
  const j=jogo(),p=j.personagem(),e=j.CENAS_VIDA.find(x=>x.id==='recreio-chuva');
  p.age=10;p.sch=null;p.fac=null;
  assert.equal(j.disponivelVida(e,'c:',new Set()),false);
  p.sch='Pública';
  assert.equal(j.disponivelVida(e,'c:',new Set()),true);
  p.eventosVida['c:'+e.id]=2035;
  assert.equal(j.disponivelVida(e,'c:',new Set()),false);
});

function pessoa(j,extras={}){
  return j.prepararNPC({n:'Pessoa de teste',g:'M',a:22,rel:80,confianca:75,romance:65,cor:'Parda',vivo:true,...extras},'Conhecido(a)');
}
function interagir(j,n,tipo){
  const x=j.listaRelacoes().find(x=>x.p===n);
  assert.ok(x,'a pessoa deve aparecer na lista');
  const i=x.b.findIndex(b=>b[2]===tipo);
  assert.notEqual(i,-1,'ação '+tipo+' deve existir');
  return j.executarRelacao(n.id,i);
}
test('perfil individual e contato selecionado sem custo ao cancelar',()=>{
  const j=jogo(),p=j.personagem();
  j.openSheet('r');assert.match(j.renderRelacoes(),/Vida amorosa/);
  assert.equal(j.executarAcao('amor'),true);
  const ids=p.oportunidades.amor.map(n=>n.id).join(',');
  j.responder(3);assert.equal(p.tempo.gastoAno,0);
  j.executarAcao('amor');assert.equal(p.oportunidades.amor.map(n=>n.id).join(','),ids);
  const idx=p.oportunidades.amor.findIndex(n=>n.status==='Solteiro(a)');
  if(idx>=0){j.responder(idx);assert.equal(p.conhecidos.length,1);assert.equal(p.par,null);assert.equal(p.tempo.gastoAno,1)}
  else j.responder(3);
});
test('não há novo romance entre faixas adulta e adolescente',()=>{
  const j=jogo(),p=j.personagem();p.age=16;
  assert.equal(j.idadeRomantica(pessoa(j,{a:18})),false);
  assert.equal(j.idadeRomantica(pessoa(j,{a:15})),true);
  j.executarAcao('amor');assert.ok(p.oportunidades.amor.every(n=>n.a>=15&&n.a<=17));j.responder(3);
  p.age=18;assert.equal(j.idadeRomantica(pessoa(j,{a:17})),false);
});
test('namoro, noivado, celebração e divórcio preservam o mesmo NPC',()=>{
  const j=jogo(),p=j.personagem(),n=pessoa(j);p.conhecidos.push(n);j.M(10000);
  p.seed=1;assert.equal(interagir(j,n,'namoro'),true);assert.equal(p.par,n);assert.equal(p.conhecidos.length,0);
  j.proximoDia();p.seed=1;assert.equal(interagir(j,n,'noivado'),true);
  const antes=p.tempo.gastoAno;j.responder(1);assert.equal(p.tempo.gastoAno,antes);assert.equal(n.noivo,false);
  assert.equal(interagir(j,n,'noivado'),true);j.responder(0);assert.equal(n.noivo,true);
  j.proximoDia();assert.equal(interagir(j,n,'casamento'),true);j.responder(0);assert.equal(n.cas,1);assert.equal(p.m,9500);
  j.proximoDia();assert.equal(interagir(j,n,'terminar'),true);j.responder(0);assert.equal(p.par,null);assert.equal(p.exRelacoes[0],n);assert.equal(p.m,4750);assert.equal(n.exCasado,true);
  assert.ok(n.historico.some(e=>e.tipo==='Casamento'));assert.ok(n.historico.some(e=>e.tipo==='Divórcio'));
});
test('presentes cancelados não gastam nem dinheiro nem ponto',()=>{
  const j=jogo(),p=j.personagem(),n=pessoa(j);p.amigos.push(n);j.M(100);
  assert.equal(interagir(j,n,'presente'),true);assert.equal(j.botoes()[2].disabled,true);j.responder(3);
  assert.equal(p.m,100);assert.equal(p.tempo.gastoAno,0);
  interagir(j,n,'presente');j.responder(1);assert.equal(p.m,65);assert.equal(p.tempo.gastoAno,1);assert.equal(interagir(j,n,'conviver'),false);
});
test('conflitos e pedidos de desculpa têm efeito duradouro',()=>{
  const j=jogo(),p=j.personagem(),n=pessoa(j);p.amigos.push(n);
  interagir(j,n,'discussao');j.responder(1);assert.equal(n.conflito,true);assert.equal(n.rel,65);
  j.proximoDia();p.seed=1;interagir(j,n,'desculpa');assert.equal(n.conflito,false);assert.ok(n.rel>65);
});
test('planejamento familiar inicia agora e cria criança na virada seguinte',()=>{
  const j=jogo(),p=j.personagem(),n=pessoa(j);p.par=n;n.vinculo='Namoro';n.status='Em relacionamento';p.seed=1;
  interagir(j,n,'filho');j.responder(0);assert.equal(p.fil.length,0);assert.ok(p.planoFamilia);
  j.proximoDia();assert.equal(interagir(j,n,'filho'),false);
  j.ageUp();assert.equal(p.fil.length,1);assert.equal(p.fil[0].a,0);assert.equal(p.fil[0].parentId,n.id);assert.equal(p.planoFamilia,null);
});
test('falecidos não recebem interações e cadastro mantém memória',()=>{
  const j=jogo(),p=j.personagem(),n=pessoa(j,{vivo:false});p.exRelacoes.push(n);
  const x=j.RELS().ex[0];assert.equal(x.b.length,0);assert.equal(j.executarRelacao(n.id,0),false);assert.match(j.renderRelacoes(),/Memorial/);
  j.carregar(JSON.parse(JSON.stringify(p)));assert.equal(j.personagem().exRelacoes[0].id,n.id);
});
test('acontecimentos sociais têm resultados positivo, neutro e negativo',()=>{
  for(const [seed,esperado] of [[1,50],[2,55],[3,44]]){
    const j=jogo(),p=j.personagem(),n=pessoa(j,{rel:50,confianca:50});p.amigos.push(n);p.seed=seed;
    j.eventoSocialAnual();assert.equal(n.rel,esperado);assert.equal(n.historico.length,1);assert.equal(p.tempo.gastoAno,0);
  }
});
test('melhor amizade e reconciliação preservam o identificador',()=>{
  const j=jogo(),p=j.personagem(),n=pessoa(j);p.amigos.push(n);
  interagir(j,n,'melhorAmigo');assert.equal(n.melhorAmigo,true);
  j.proximoDia();interagir(j,n,'afastar');j.responder(0);assert.equal(p.afastados[0],n);assert.equal(p.amigos.length,0);
  j.proximoDia();interagir(j,n,'amizade');assert.equal(p.amigos[0],n);assert.equal(p.afastados.length,0);
});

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
  p.seed=1; // A terceira extração evita um acontecimento social neste teste de desgaste.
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

function baseNE(j,uf='Bahia',cid='Salvador',age=20){
  const p=j.personagem();p.reg='NE';p.uf=uf;p.cid=cid;p.age=age;p.log=[{a:age,l:[]}];return p;
}
test('Nordeste: 105 fichas com IDs únicos, 9 UFs e três saídas de sinais corretos',()=>{
  const j=jogo(),e=j.EVENTOS_NORDESTE;
  assert.equal(e.length,105);assert.equal(new Set(e.map(n=>n.id)).size,105);
  assert.equal(new Set(e.filter(n=>n.uf!=='NE').map(n=>n.uf)).size,9);
  assert.equal(e.filter(n=>n.eleitoral).length,3);
  for(const n of e){
    assert.deepEqual(Array.from(n.opcoes,o=>o.tipo),['positivo','negativo','neutro']);
    assert.ok(Object.values(n.opcoes[0].efeitos).length&&Object.values(n.opcoes[0].efeitos).every(x=>x>0));
    assert.ok(Object.values(n.opcoes[1].efeitos).length&&Object.values(n.opcoes[1].efeitos).every(x=>x<0));
    assert.equal(Object.keys(n.opcoes[2].efeitos).length,0);
    assert.ok(n.opcoes.every(o=>o.acao&&o.resultado));
  }
});
test('Nordeste: filtro de localidade, idade, vínculo e repetição',()=>{
  const j=jogo(),p=baseNE(j),e=id=>j.EVENTOS_NORDESTE.find(n=>n.id===id);
  assert.equal(j.elegivelNordeste(e('BA-01')),true);
  assert.equal(j.elegivelNordeste(e('PE-01')),false);
  assert.equal(j.elegivelNordeste(e('BA-02')),false);
  p.cid='interior de Bahia';assert.equal(j.elegivelNordeste(e('BA-03')),false);
  p.fac={c:'Computação'};assert.equal(j.elegivelNordeste(e('BA-03')),true);
  p.eventosNordeste['BA-03']=2026+p.age-3;assert.equal(j.elegivelNordeste(e('BA-03')),false);
  p.eventosNordeste['BA-03']--;assert.equal(j.elegivelNordeste(e('BA-03')),true);
  p.cid='Salvador';assert.equal(j.elegivelNordeste(e('BA-NOT-02')),false);
  const mae=pessoa(j,{g:'F',papel:'Mãe',a:40});p.pais.push(mae);assert.equal(j.elegivelNordeste(e('BA-NOT-02')),true);
  p.age=3;assert.equal(j.elegivelNordeste(e('BA-01')),false);
});
test('Nordeste: multiplicadores ocultos, pesos e proteção do neutro',()=>{
  const j=jogo(),p=baseNE(j),e=j.EVENTOS_NORDESTE.find(n=>n.id==='BA-01');
  p.eleicoes[2026+p.age]='esquerda';
  assert.equal(j.multiplicarEfeitoNordeste(6,'positivo','fel',e),11);
  assert.equal(j.pesoEventoNordeste(e),6);
  assert.equal(j.multiplicarEfeitoNordeste(6,'positivo','tecnica',e),8);
  assert.equal(j.multiplicarEfeitoNordeste(-4,'negativo','fel',e),-5);
  assert.equal(j.multiplicarEfeitoNordeste(999,'neutro','fel',e),0);
  p.uf='Pernambuco';p.cid='Recife';assert.equal(j.multiplicarEfeitoNordeste(6,'positivo','rel',e),9);assert.equal(j.pesoEventoNordeste(e),4);
  p.age++;assert.equal(j.multiplicarEfeitoNordeste(6,'positivo','fel',e),8);
  p.reg='SE';assert.equal(j.pesoEventoNordeste(e),2);
});
test('eleições simuladas: Bahia recebe duas cenas; demais UFs uma e outros resultados nenhuma',()=>{
  for(const [uf,cid,total,resultado] of [['Bahia','Salvador',2,'esquerda'],['Pernambuco','Recife',1,'esquerda'],['Ceará','Fortaleza',0,'outra']]){
    const j=jogo(),p=baseNE(j,uf,cid);p.age=8;p.log=[{a:8,l:[]}];
    assert.equal(j.processarEleicao(resultado),true);assert.equal(j.Q.length,total);
    assert.equal(j.processarEleicao(resultado),false);
    for(const q of j.Q)assert.equal(q.ch.length,3);
    while(j.Q.length)j.responder(0);
    assert.equal(j.processarEleicao(resultado),false);
    assert.equal(Object.keys(p.eventosNordeste).length,total);
    p.age++;assert.equal(j.modificadorFesta(j.EVENTOS_NORDESTE[0]),1);
  }
});
test('Nordeste: opção neutra não cria NPC nem afeta atributos, saldo ou agenda',()=>{
  const j=jogo(),p=baseNE(j);
  p.tempo.gastoAno=12;p.tempo.gastoDia=3;
  const e=j.EVENTOS_NORDESTE.find(n=>n.id==='BA-01');
  assert.equal(j.enfileirarNordeste(e),true);
  const escolha=j.Q[0].ch.findIndex(b=>b[0]===e.opcoes[2].acao);
  assert.ok(escolha>=0);
  const antes=JSON.stringify({s:p.s,m:p.m,tempo:p.tempo,conhecidos:p.conhecidos,habilidades:p.habilidades});
  j.responder(escolha);
  assert.equal(JSON.stringify({s:p.s,m:p.m,tempo:p.tempo,conhecidos:p.conhecidos,habilidades:p.habilidades}),antes);
  assert.equal(j.enfileirarNordeste(e),false);
});
test('Nordeste: desfechos alteram apenas os alvos declarados e mostram deltas reais',()=>{
  const j=jogo(),p=baseNE(j);p.s.fel=50;p.eleicoes[2026+p.age]='esquerda';
  const e=j.EVENTOS_NORDESTE.find(n=>n.id==='BA-01'),alvo=j.alvoNordeste(e);
  const r=j.aplicarDesfechoNordeste(e,e.opcoes[0],alvo);
  assert.equal(p.s.fel,61);assert.equal(p.conhecidos.length,1);
  assert.equal(p.conhecidos[0].rel,57);assert.match(r[0],/Felicidade \+11/);
  const saldo=p.caixaCent,tempo=p.tempo.gastoAno;
  j.aplicarDesfechoNordeste(e,e.opcoes[1],alvo);
  assert.equal(p.s.fel,56);assert.equal(p.caixaCent,saldo);assert.equal(p.tempo.gastoAno,tempo);
});
test('Nordeste: candidatos acessíveis em cada UF urbana e interiorana',()=>{
  const ufs=[['Bahia','Salvador'],['Pernambuco','Recife'],['Ceará','Fortaleza'],['Maranhão','São Luís'],['Paraíba','João Pessoa'],['Rio Grande do Norte','Natal'],['Alagoas','Maceió'],['Sergipe','Aracaju'],['Piauí','Teresina']];
  for(const [uf,cap] of ufs){
    for(const cid of [cap,'interior de '+uf]){
      const j=jogo(),p=baseNE(j,uf,cid,32);
      const n=pessoa(j);p.amigos.push(n);p.pais.push(pessoa(j,{papel:'Mãe',a:62}));
      const candidatos=j.EVENTOS_NORDESTE.filter(e=>j.elegivelNordeste(e));
      assert.ok(candidatos.length>0,uf+' '+cid);
      const esperado={Bahia:'BA',Pernambuco:'PE','Ceará':'CE','Maranhão':'MA','Paraíba':'PB','Rio Grande do Norte':'RN',Alagoas:'AL',Sergipe:'SE','Piauí':'PI'}[uf];
      for(const e of candidatos)assert.ok(e.uf==='NE'||e.uf===esperado);
      assert.ok(candidatos.every(e=>e.opcoes.length===3));
    }
  }
});

test('todas as 105 fichas podem entrar na fila e seus três desfechos são executáveis',()=>{
  const ufs={BA:['Bahia','Salvador'],PE:['Pernambuco','Recife'],CE:['Ceará','Fortaleza'],MA:['Maranhão','São Luís'],PI:['Piauí','Teresina'],PB:['Paraíba','João Pessoa'],RN:['Rio Grande do Norte','Natal'],AL:['Alagoas','Maceió'],SE:['Sergipe','Aracaju'],NE:['Pernambuco','Recife']};
  const ids=jogo().EVENTOS_NORDESTE.map(e=>e.id);
  for(const id of ids){
    for(const tipo of ['positivo','negativo','neutro']){
      const j=jogo(),e=j.EVENTOS_NORDESTE.find(x=>x.id===id),[uf,cap]=ufs[e.uf];
      const p=baseNE(j,uf,e.local==='interior'?'interior de '+uf:cap,Math.min(30,e.idade[1]));
      p.sch='pública';p.job={n:'Cargo de teste',sal:1000};p.s.fel=50;p.s.int=50;
      p.pais.push(pessoa(j,{papel:'Mãe',g:'F',a:55}));
      p.amigos.push(pessoa(j,{n:'Amizade',a:p.age}));
      p.fil.push(pessoa(j,{n:'Criança',a:8}));
      p.par=pessoa(j,{n:'Par',a:p.age});
      if(e.eleitoral)p.eleicoes[2026+p.age]='esquerda';
      assert.equal(j.enfileirarNordeste(e,e.eleitoral),true,id);
      const opcao=e.opcoes.find(o=>o.tipo===tipo),idx=j.Q[0].ch.findIndex(o=>o[0]===opcao.acao);
      assert.ok(idx>=0,id+' '+tipo);
      j.responder(idx);assert.equal(j.Q.length,0,id);
      assert.ok(Object.values(p.s).every(v=>v>=0&&v<=100),id);
      assert.equal(p.tempo.gastoAno,0,id);assert.equal(p.m,0,id);
    }
  }
});


test('Combate: quatro ações diferentes, taxas limitadas e treino disponível a adultos',()=>{
  const j=jogo(),p=j.personagem();
  assert.equal(j.MOV_COMBATE.length,4);
  assert.equal(new Set(j.MOV_COMBATE.map(m=>m.acerto)).size,4);
  for(const m of j.MOV_COMBATE){const x=j.statsMov(m);assert.ok(x.acerto>=12&&x.acerto<=95);assert.ok(x.min<x.max&&x.crit>0)}
  assert.equal(j.executarAcao('combate-treino'),true);assert.equal(p.combate.treino,4);
  p.age=17;assert.equal(j.ACTS().some(a=>a.k==='combate-treino'),false);
});
test('Combate: confronto contextual, retirada sem dano e restrição a adultos',()=>{
  const j=jogo(),p=j.personagem(),n=pessoa(j,{a:24,rel:25,conflito:true});
  p.colegas.push(n);
  const x=j.RELS().colegas[0],idx=x.b.findIndex(b=>b[2]==='combate');
  assert.ok(idx>=0);assert.equal(j.executarRelacao(n.id,idx),true);
  j.responder(1);assert.match(j.Q[0].t,/Confronto/);
  assert.equal(j.Q[0].ch.length,6);
  assert.match(j.Q[0].ch[0][0],/% acerto.*dano.*crítico/);
  j.responder(5);assert.equal(j.Q.length,0);
  assert.equal(p.combate.encerrados,1);assert.equal(p.s.sau,100);
  n.a=17;assert.equal(j.RELS().colegas[0].b.some(b=>b[2]==='combate'),false);
});
test('Combate: crítico fatal pode ser seguido de prisão simulada',()=>{
  const j=jogo(),p=j.personagem(),n=pessoa(j,{a:24,rel:25,conflito:true,saude:1});
  p.colegas.push(n);p.seed=1972;
  // Deterministic searches avoid assumptions about RNG values.
  let fatal=false;
  for(let seed=1;seed<=20000&&!fatal;seed++){
    const k=jogo(),q=k.personagem(),r=pessoa(k,{a:24,rel:25,conflito:true,saude:1});
    q.colegas.push(r);q.seed=seed;
    k.iniciarCombate(r,false);k.responder(2);
    if(q.combate.fatais){assert.equal(r.vivo,false);assert.ok(k.estaPreso());assert.ok(q.prisao.restantes>=6);fatal=true}
  }
  assert.ok(fatal);
});
test('Prisão: interrompe emprego, bloqueia ações externas e libera ao cumprir pena',()=>{
  const j=jogo(),p=j.personagem();
  j.assumirCargo({n:'Teste',sal:1000,trilha:'atendimento'});
  j.recolherPrisao(2,'Teste');
  assert.equal(p.job,null);assert.equal(j.estaPreso(),true);
  assert.equal(j.executarAcao('academia'),false);
  assert.equal(j.executarAcao('emp'),false);
  assert.equal(j.ACTS().every(a=>a.k.startsWith('prisao:')),true);
  assert.equal(j.executarAcao('prisao:estudo'),true);
  assert.ok(p.prisao.disciplina>55);
  j.anoPrisao();assert.equal(p.prisao.restantes,1);assert.match(j.Q[0].t,/Prisão/);
  j.responder(0);while(j.Q.length)j.responder(0);
  j.anoPrisao();assert.equal(j.estaPreso(),false);assert.equal(p.prisao.cumpridos,2);
  assert.ok(j.ACTS().some(a=>a.k==='acad'));
});
test('Prisão: minijogo de símbolos permite êxito e falha com efeitos distintos',()=>{
  for(const sucesso of [true,false]){
    const j=jogo(),p=j.personagem();
    j.recolherPrisao(3,'Teste');j.executarAcao('prisao:fuga');
    for(let i=0;i<3;i++){
      const q=j.Q[0],linha=q.x.split('\n\n')[1],simbolos=[...linha].filter(c=>'●▲■◆'.includes(c));
      const correto=q.x.startsWith('Complete')?simbolos[0]:simbolos.find(c=>simbolos.filter(x=>x===c).length===1);
      const idx=q.ch.findIndex(c=>c[0]===correto);
      assert.ok(idx>=0);j.responder(sucesso?idx:(idx+1)%4);
    }
    assert.equal(p.prisao.foragido,sucesso);assert.equal(p.prisao.fugas,sucesso?1:0);
    assert.equal(p.prisao.restantes,sucesso?3:4);
    assert.equal(j.estaPreso(),!sucesso);
    assert.equal(j.Q.length,0);
  }
});
test('Prisão: estado persiste pela migração e eventos não são os da vida externa',()=>{
  const j=jogo(),p=j.personagem();
  j.recolherPrisao(3,'Teste');j.salvar();
  const k=jogo();k.carregar(JSON.parse(j.salvo()));assert.equal(k.estaPreso(),true);
  assert.equal(k.personagem().prisao.restantes,3);
  assert.equal(k.pickEvents(),1);assert.match(k.Q[0].t,/Prisão/);
});

test('Carreira: vagas ampliadas, trilhas específicas e promoção exige critérios e aceite',()=>{
  const j=jogo(),p=j.personagem();
  const vagas=j.vagasCatalogo();assert.ok(vagas.length>=40);
  assert.ok(vagas.some(v=>v.n==='Analista de suporte de TI'));
  j.assumirCargo({n:'Programador(a) júnior',sal:3200,trilha:'software'});
  assert.equal(j.proximoCargo(p.job),'Programador(a) pleno');
  assert.match(j.ofertaPromocao(),/2 anos/);
  p.experiencia.software=730;p.desempenho=75;p.habilidades.software=45;
  j.oferecerPromocao();assert.equal(p.job.nivel,1);j.responder(0);
  assert.equal(p.job.n,'Programador(a) pleno');assert.equal(p.job.nivel,2);
  assert.equal(j.proximoCargo(p.job),'Programador(a) sênior');
  assert.match(j.ofertaPromocao(),/neste ano/);
});
test('Crime: apenas maiores de idade, catálogo fictício e confirmação sem entrada automática',()=>{
  const j=jogo(),p=j.personagem();
  p.age=17;assert.equal(j.CARR().some(a=>a.k==='crime:entrar'),false);
  p.age=21;assert.equal(j.CARR().some(a=>a.k==='crime:entrar'),true);
  j.executarAcao('crime:entrar');
  assert.ok(j.Q[0].ch.some(c=>c[0].includes('Grupo miliciano fictício')));
  j.responder(0);assert.equal(j.crimeAtivo(),false);
  j.responder(1);assert.equal(j.crimeAtivo(),true);assert.equal(j.cargoCrime(),'Aviãozinho');
  assert.equal(p.crime.entradas,1);assert.equal(j.CARR().some(a=>a.k==='emp'),false);
});
test('Crime: progressão ficcional tem seis posições, aceitação e limite de uma proposta anual',()=>{
  const j=jogo(),p=j.personagem();j.entrarCrime('ponte');j.responder(1);
  assert.equal(j.CARGOS_FICCAO.length,6);
  for(let i=0;i<5;i++){
    assert.equal(j.promocaoCrime(),true);assert.equal(p.crime.nivel,i);
    j.responder(0);assert.equal(p.crime.nivel,i+1);
    assert.equal(j.promocaoCrime(),false);p.age++;
  }
  assert.equal(j.cargoCrime(),'Chefe do grupo');assert.equal(j.promocaoCrime(),false);
});
test('Crime: prisão interrompe o arco, conserva histórico e reintegração fica disponível após saída',()=>{
  const j=jogo(),p=j.personagem();j.assumirCargo({n:'Teste',sal:1000,trilha:'atendimento'});
  j.entrarCrime('vila');j.responder(1);
  assert.equal(p.job,null);assert.equal(j.crimeAtivo(),true);
  j.recolherPrisao(1,'Teste');assert.equal(j.crimeAtivo(),false);assert.equal(j.estaPreso(),true);
  assert.ok(p.crime.historico.some(e=>e.tipo==='Saída'));
  j.anoPrisao();assert.equal(j.estaPreso(),false);
  assert.equal(j.CARR().some(a=>a.k==='crime:apoio'),true);
  j.executarAcao('crime:apoio');assert.equal(p.crime.apoio,1);
});
test('Crime: abandonar voluntariamente restitui acesso às profissões convencionais',()=>{
  const j=jogo(),p=j.personagem();j.entrarCrime('ponte');j.responder(1);
  assert.match(j.requisitoVaga(j.vagasCatalogo()[0]),/indisponível/);
  j.executarAcao('crime:sair');j.responder(0);assert.equal(j.crimeAtivo(),false);
  assert.equal(j.CARR().some(a=>a.k==='emp'),true);assert.equal(p.crime.saidas,1);
  j.salvar();const k=jogo();k.carregar(JSON.parse(j.salvo()));assert.equal(k.personagem().crime.entradas,1);
});
test('Crime: cada ano tem uma única ocorrência narrativa do arco',()=>{
  const j=jogo(),p=j.personagem();j.entrarCrime('ponte');j.responder(1);
  assert.equal(j.eventoCrime(),true);assert.equal(p.crime.anos,1);
  assert.equal(j.eventoCrime(),false);assert.equal(p.crime.anos,1);
  while(j.Q.length)j.responder(0);
  assert.ok(p.crime.historico.length>=1);
});
