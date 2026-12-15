# Garage Manager

Garage Manager é uma aplicação de linha de comando criada para praticar
TypeScript, Orientação a Objetos, arquitetura em camadas e persistência com
SQLite.

O projeto simula partes de uma oficina mecânica, incluindo clientes, veículos,
mecânicos, serviços e ordens de serviço.

## O que está implementado

### Fluxo de ordens de serviço

O menu principal permite:

- Criar uma nova ordem de serviço.
- Consultar as ordens cadastradas.

Na criação, o usuário pode selecionar ou cadastrar:

- Cliente.
- Veículo, sendo carro ou motocicleta.
- Um ou mais serviços compatíveis com o tipo do veículo.
- Mecânico responsável.

Antes de salvar, a aplicação mostra um resumo e solicita confirmação. Cliente
e veículo novos só são persistidos após essa confirmação.

Na consulta, cada ordem é exibida de forma organizada com:

- Descrição e status.
- Veículo e placa formatada.
- Proprietário.
- Mecânico.
- Serviços, quantidades, preços e subtotais.
- Valor total.

### Outros recursos

- Cadastro, listagem e busca de clientes com validação e normalização de
  telefone.
- CRUD de veículos para carros e motocicletas.
- Consulta de mecânicos cadastrados.
- Consulta de serviços por categoria.
- Cálculo e validação do valor total das ordens.
- Persistência em SQLite com migrations, chaves estrangeiras e transações.
- Seeds iniciais com mecânicos e serviços.
- Formatação de telefone brasileiro e placa Mercosul.

## Arquitetura

O projeto utiliza uma arquitetura em camadas inspirada em Clean Architecture:

```text
src/
├── domain/
│   ├── entities/
│   └── repositories/
├── application/
│   ├── dtos/
│   └── services/
├── infrastructure/
│   ├── database/
│   └── repositories/
├── presentation/
│   ├── cli/
│   └── controllers/
└── shared/
    ├── errors/
    └── utils/
```

- **Domain:** entidades e contratos dos repositórios.
- **Application:** regras de aplicação, validações e orquestração.
- **Infrastructure:** acesso ao SQLite, migrations, seeds e implementações dos
  repositórios.
- **Presentation:** controllers e interação por terminal.
- **Shared:** erros e utilitários usados por mais de uma camada.

As dependências são montadas no `main.ts`, que funciona como Composition Root.

## Tecnologias

- Node.js
- TypeScript
- SQLite através do `better-sqlite3`
- Node.js Test Runner (`node:test`)
- `tsx` para executar TypeScript

Não há framework web ou biblioteca de interface gráfica.

## Banco de dados

O arquivo do banco é `database/garage.db`.

As migrations ficam em
`src/infrastructure/database/migrations/` e são executadas automaticamente ao
iniciar a aplicação. As tabelas principais são:

- `customers`
- `mechanics`
- `services`
- `vehicles`
- `work_orders`
- `work_order_items`

Os seeds de mecânicos e serviços são aplicados ao iniciar o programa.

## Como executar

Instale as dependências:

```bash
npm install
```

Inicie a aplicação:

```bash
npm start
```

Durante o desenvolvimento, execute com recarregamento:

```bash
npm run dev
```

Compile o projeto:

```bash
npm run build
```

## Testes

Execute toda a validação:

```bash
npm test
```

O comando verifica os tipos e executa os testes com `node:test`. Os testes usam
SQLite em memória para validar a integração entre controllers, services,
repositories e banco.

Os testes cobrem, entre outros pontos:

- Cadastro, listagem e busca de clientes.
- CRUD de veículos.
- Serviços e mecânicos.
- Criação, listagem e exclusão de ordens.
- Validação de itens e cálculo de totais.
- Fluxos de cancelamento da CLI.
- Formatação de telefone e placa.
- Renderização das ordens consultadas.

## Objetivos de aprendizado

Este projeto foi desenvolvido para praticar:

- Encapsulamento e modelagem com TypeScript.
- Interfaces, tipos e contratos de repositórios.
- Repository Pattern e Dependency Injection.
- Separação de responsabilidades por camadas.
- Validação de dados na aplicação.
- Tratamento de erros e persistência com SQLite.
- Transações e integridade referencial.
- Testes de integração com banco em memória.
- Organização de fluxos interativos no terminal.
