# 🔧 Garage Manager — Roteiro de Desenvolvimento

Sistema de gerenciamento de oficina mecânica desenvolvido com Node.js e TypeScript, utilizando uma interface de linha de comando (CLI).

O principal objetivo deste projeto é praticar Programação Orientada a Objetos (POO), arquitetura de software, padrões de projeto, regras de negócio e persistência de dados.

## Objetivos do projeto

- Aplicar conceitos de POO em um projeto prático.
- Compreender a separação de responsabilidades.
- Praticar abstração, encapsulamento, herança e polimorfismo.
- Compreender composição e injeção de dependência.
- Implementar o Repository Pattern.
- Desenvolver regras de negócio e validações.
- Praticar operações assíncronas no Node.js.
- Implementar persistência de dados sem banco de dados externo.
- Desenvolver código organizado e de fácil manutenção.

---

# Fase 1 — Configuração do projeto

**Objetivo:** Preparar o ambiente de desenvolvimento.

- [x] Inicializar o projeto Node.js.
- [x] Configurar o TypeScript.
- [x] Configurar o TSX para desenvolvimento.
- [x] Definir a estrutura de pastas.
- [x] Configurar os scripts de execução.
- [x] Criar o ponto de entrada da aplicação (`main.ts`).

**Resultado esperado:** Aplicação TypeScript funcionando no terminal.

---

# Fase 2 — Modelagem do domínio

**Objetivo:** Compreender o negócio e modelar suas entidades.

### Entidades

- [x] Customer (Cliente).
- [x] Vehicle (Veículo — classe abstrata).
- [x] Car (Carro).
- [x] Motorcycle (Motocicleta).
- [x] Mechanic (Mecânico).
- [x] Service (Serviço).
- [x] WorkOrder (Ordem de Serviço).

### Conceitos para praticar

- [ ] Classes e instâncias.
- [ ] Construtores.
- [ ] Encapsulamento.
- [ ] Modificadores de acesso.
- [ ] Getters e setters.
- [ ] Herança.
- [ ] Classes e métodos abstratos.
- [ ] Polimorfismo.
- [ ] Composição.
- [ ] Propriedades e métodos estáticos.
- [ ] Propriedades somente leitura (`readonly`).

**Resultado esperado:** Modelo de domínio representando os principais conceitos de uma oficina mecânica.

---

# Fase 3 — Repository Pattern

**Objetivo:** Separar o acesso aos dados da lógica de negócio.

### Contratos dos repositórios

- [ ] Criar a interface CustomerRepository.
- [ ] Criar a interface VehicleRepository.
- [ ] Criar a interface MechanicRepository.
- [ ] Criar a interface WorkOrderRepository.
- [ ] Definir as operações CRUD necessárias.

### Implementações em memória

- [ ] Implementar InMemoryCustomerRepository utilizando Map.
- [ ] Implementar InMemoryVehicleRepository utilizando Map.
- [ ] Implementar InMemoryMechanicRepository utilizando Map.
- [ ] Implementar InMemoryWorkOrderRepository utilizando Map.

### Conceitos para praticar

- [ ] Interfaces no TypeScript.
- [ ] Abstração.
- [ ] Polimorfismo.
- [ ] Implementação de contratos.
- [ ] Repository Pattern.
- [ ] Separação entre contrato e implementação.

**Resultado esperado:** Repositórios funcionais utilizando estruturas de dados em memória, sem dependência de um banco de dados.

---

# Fase 4 — Camada de aplicação

**Objetivo:** Implementar os serviços responsáveis por coordenar as operações e regras de negócio.

### Serviços

- [ ] CustomerService.
- [ ] VehicleService.
- [ ] MechanicService.
- [ ] WorkOrderService.

### Regras de negócio

- [ ] Impedir o cadastro de clientes com informações inválidas.
- [ ] Impedir o cadastro de veículos sem um proprietário válido.
- [ ] Validar a existência de clientes e veículos.
- [ ] Impedir a criação de ordens de serviço para veículos inexistentes.
- [ ] Garantir que uma ordem de serviço tenha um mecânico responsável.
- [ ] Impedir alterações em ordens de serviço finalizadas.
- [ ] Impedir a finalização de ordens canceladas.
- [ ] Calcular automaticamente o valor total da ordem de serviço.

### Conceitos para praticar

- [ ] Injeção de dependência (DI).
- [ ] Inversão de dependência (DIP).
- [ ] Separação de responsabilidades.
- [ ] Tratamento de exceções.
- [ ] Regras de negócio.
- [ ] Composição entre objetos.

**Resultado esperado:** Serviços funcionando independentemente da interface do terminal e da implementação de armazenamento.

---

# Fase 5 — Interface CLI

**Objetivo:** Permitir que o usuário interaja com o sistema pelo terminal.

### Funcionalidades

- [ ] Criar menu principal.
- [ ] Implementar navegação entre menus.
- [ ] Implementar cadastro de clientes.
- [ ] Implementar cadastro de veículos.
- [ ] Implementar cadastro de mecânicos.
- [ ] Implementar cadastro de serviços.
- [ ] Implementar abertura de ordens de serviço.
- [ ] Implementar consulta de ordens de serviço.
- [ ] Implementar atualização de ordens de serviço.
- [ ] Implementar finalização e cancelamento de ordens de serviço.

### Organização

- [ ] Criar módulo para receber entradas do usuário.
- [ ] Criar módulo para exibir informações no terminal.
- [ ] Implementar controllers para intermediar a CLI e os serviços.
- [ ] Centralizar o tratamento de erros apresentados ao usuário.

### Conceitos para praticar

- [ ] Módulos ES.
- [ ] Async/Await.
- [ ] Promises.
- [ ] Node.js Readline.
- [ ] Separação entre apresentação e lógica de negócio.

**Resultado esperado:** Sistema funcional, permitindo executar as principais operações pelo terminal.

---

# Fase 6 — Injeção de dependências e inicialização

**Objetivo:** Centralizar a criação e a conexão das dependências da aplicação.

- [ ] Criar o Composition Root.
- [ ] Instanciar os repositórios.
- [ ] Injetar os repositórios nos serviços.
- [ ] Injetar os serviços nos controllers.
- [ ] Conectar os controllers à interface CLI.
- [ ] Centralizar a inicialização da aplicação no `main.ts`.

**Resultado esperado:** Aplicação organizada, com dependências explícitas e baixo acoplamento entre as camadas.

---

# Fase 7 — Persistência com JSON

**Objetivo:** Substituir o armazenamento exclusivamente em memória por arquivos JSON.

### Implementação

- [ ] Criar diretório para armazenamento dos dados.
- [ ] Implementar JsonCustomerRepository.
- [ ] Implementar JsonVehicleRepository.
- [ ] Implementar JsonMechanicRepository.
- [ ] Implementar JsonWorkOrderRepository.
- [ ] Implementar leitura dos arquivos.
- [ ] Implementar escrita dos arquivos.
- [ ] Implementar tratamento de arquivos inexistentes.
- [ ] Implementar tratamento de JSON inválido.
- [ ] Garantir que os dados sejam carregados na inicialização.

### Conceitos para praticar

- [ ] Módulo `node:fs/promises`.
- [ ] Serialização com JSON.stringify().
- [ ] Desserialização com JSON.parse().
- [ ] Operações assíncronas.
- [ ] Tratamento de erros de I/O.
- [ ] Persistência de dados.

**Resultado esperado:** Dados preservados mesmo após o encerramento da aplicação.

---

# Fase 8 — Testes e refinamento

**Objetivo:** Garantir o funcionamento correto das funcionalidades e regras de negócio.

### Testes

- [ ] Testar entidades.
- [ ] Testar repositórios.
- [ ] Testar serviços.
- [ ] Testar regras de negócio.
- [ ] Testar cenários de erro.
- [ ] Testar persistência JSON.

### Melhorias

- [ ] Revisar a organização das pastas.
- [ ] Revisar responsabilidades das classes.
- [ ] Identificar duplicações.
- [ ] Reduzir acoplamento desnecessário.
- [ ] Melhorar mensagens de erro.
- [ ] Revisar tipagem TypeScript.

**Resultado esperado:** Aplicação estável, testada e com código organizado.

---

# Fase 9 — Desafios adicionais

**Objetivo:** Expandir o projeto e explorar conceitos além do escopo inicial.

- [ ] Implementar sistema de busca e filtros.
- [ ] Implementar histórico de serviços por veículo.
- [ ] Implementar relatórios financeiros.
- [ ] Implementar controle de disponibilidade dos mecânicos.
- [ ] Implementar gerenciamento de estoque de peças.
- [ ] Implementar controle de pagamentos.
- [ ] Explorar SQLite como alternativa de persistência.

---

# Critérios de conclusão

O projeto será considerado concluído quando:

- [ ] As principais funcionalidades estiverem implementadas.
- [ ] As entidades respeitarem suas responsabilidades.
- [ ] As regras de negócio estiverem funcionando.
- [ ] A aplicação utilizar Repository Pattern.
- [ ] A injeção de dependência estiver implementada.
- [ ] Os dados forem persistidos em arquivos JSON.
- [ ] Os principais fluxos estiverem cobertos por testes.
- [ ] A aplicação puder ser executada integralmente pelo terminal.

---

## Diretrizes de desenvolvimento

1. Desenvolver uma funcionalidade por vez.
2. Evitar implementar abstrações sem necessidade real.
3. Priorizar a compreensão dos conceitos em vez da velocidade de desenvolvimento.
4. Não utilizar bibliotecas externas quando o Node.js ou TypeScript oferecerem recursos suficientes.
5. Não antecipar fases sem compreender os fundamentos da etapa atual.
6. Refatorar quando necessário, evitando complexidade prematura.
7. Buscar soluções próprias antes de recorrer à IA.

**Filosofia do projeto:** construir uma aplicação funcional enquanto desenvolve a capacidade de pensar, modelar e estruturar software.
