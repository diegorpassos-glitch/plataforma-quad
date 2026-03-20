# QUAD CRONOS — Sistema de Cronogramas · Quad Concursos

## Como instalar e rodar

### Pré-requisitos
- Node.js versão 16+ (baixe em https://nodejs.org — escolha a versão LTS)

### Passos
```
cd quad-cronos
npm install
npm start
```
O navegador abrirá em http://localhost:3000

---

## Acessos de teste

| Perfil      | E-mail             | Senha      |
|-------------|--------------------|------------|
| Coordenação | coord@quad.com     | coord123   |
| Gestão      | gestao@quad.com    | gestao123  |
| Professor   | alisson@quad.com   | prof123    |
| Aluno       | aluno@quad.com     | aluno123   |

---

## Funcionalidades

- Cronograma semanal por turma (montar, editar, imprimir)
- Cadastro de turmas com planejamento por disciplina
- Cadastro de professores e disciplinas
- Acompanhamento de encontros realizados vs planejados
- Controle de usuários com 4 perfis de acesso
- Dados salvos no localStorage do navegador

---

## Para hospedar na internet (opcional)
```
npm run build
```
Faça upload da pasta build/ no Netlify (netlify.com) — gratuito, basta arrastar.

