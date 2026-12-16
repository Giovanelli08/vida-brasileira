# Vida Brasileira

Simulador de vida focado no Brasil. Você escolhe região, estado, classe social, cor ou raça e a aparência do personagem, e vive ano a ano: escola, ENEM com cotas, faculdade, trabalho, concurso, amor, filhos e aposentadoria pelo INSS, com eventos da cultura de cada região.

No ar em: https://vida-brasileira-alpha.vercel.app

## Como rodar

O jogo inteiro está em `index.html`. Basta abrir o arquivo no navegador. Não precisa instalar nada.

## Como contribuir

1. Clone o repositório: `git clone <url-do-repositório>`
2. Crie uma branch para a sua mudança: `git switch -c minha-mudanca`
3. Edite o `index.html` e teste abrindo no navegador.
4. Envie: `git add . && git commit -m "descreva a mudança" && git push -u origin minha-mudanca`
5. Abra um pull request no GitHub. A Vercel gera um link de prévia para testar.
6. Ao juntar na `main`, a Vercel publica a nova versão automaticamente.

Combine com quem mais estiver mexendo quem cuida de qual parte, para evitar conflitos no mesmo trecho do arquivo.

## Onde fica cada coisa em `index.html`

| Parte | O que procurar no código |
|---|---|
| Regiões, estados, comidas, músicas e festas | `const REG=` |
| Classes sociais | `const CLS=` |
| Cabelos, barbas, cores | `const HAIR=`, `const BEARD=`, `const HC=` |
| Cursos e empregos | `const CURSOS=`, `const JOBS=` |
| Eventos gerais, de classe e de cor ou raça | `const EV=` |
| Eventos de cada região | `const RE=` |
| O que acontece a cada ano | `function ageUp` |
| Dinheiro e despesas | `function finance` |
| Desenho do personagem | `function avatar` |
| Atividades, carreira, relações e bens | `function ACTS`, `CARR`, `RELS`, `PAT` |

### Adicionar um evento regional

Dentro de `RE`, na região desejada, adicione um item como este:

```js
{a:[10,80],w:2,t:()=>'Texto do acontecimento.',c:[
  ['Primeira escolha',()=>{S('fel',5);return['Resultado bom.',G]}],
  ['Segunda escolha',()=>{S('fel',-2);return['Resultado ruim.',B]}]
]}
```

- `a`: faixa de idade em que o evento pode acontecer.
- `w`: peso (quanto maior, mais frequente).
- `S('fel'|'sau'|'int'|'apa', valor)`: muda felicidade, saúde, inteligência ou aparência.
- `M(valor)`: muda o dinheiro.
