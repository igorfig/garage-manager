# Garage Manager — Modelo de Dados e Operações

## 1. Objetivo

Este documento define os dados manipulados pelo Garage Manager, incluindo:

- Informações recebidas pelo sistema (Inputs).
- Estrutura dos dados armazenados.
- Operações disponíveis.
- Informações retornadas pelo sistema (Outputs).
- Relacionamentos entre as entidades.
- Regras de validação dos dados.

O documento servirá como referência para a implementação das entidades, serviços e repositórios.

---

# 2. Entidades do sistema

O sistema será composto inicialmente pelas seguintes entidades:

| Entidade   | Descrição                                                                          |
| ---------- | ---------------------------------------------------------------------------------- |
| Customer   | Cliente da oficina.                                                                |
| Vehicle    | Representação abstrata de um veículo.                                              |
| Car        | Especialização de Vehicle para automóveis.                                         |
| Motorcycle | Especialização de Vehicle para motocicletas.                                       |
| Mechanic   | Funcionário responsável pela execução dos serviços.                                |
| Service    | Serviço oferecido pela oficina.                                                    |
| WorkOrder  | Ordem de serviço vinculada a um veículo e responsável pela execução dos trabalhos. |

---

# 3. Estrutura dos dados

## 3.1 Customer (Cliente)

Representa uma pessoa cadastrada na oficina.

### Dados recebidos (Input)

| Campo | Tipo   | Obrigatório | Descrição            |
| ----- | ------ | ----------- | -------------------- |
| name  | string | Sim         | Nome completo.       |
| email | string | Sim         | Endereço de e-mail.  |
| phone | string | Sim         | Telefone de contato. |

### Dados armazenados

| Campo     | Tipo   | Descrição            |
| --------- | ------ | -------------------- |
| id        | string | Identificador único. |
| name      | string | Nome completo.       |
| email     | string | Endereço de e-mail.  |
| phone     | string | Telefone de contato. |
| createdAt | Date   | Data de cadastro.    |

### Operações

- Cadastrar cliente.
- Consultar cliente por ID.
- Listar clientes.
- Atualizar informações.
- Excluir cliente.

### Regras de negócio

- O cliente deve possuir um identificador único.
- O e-mail deve possuir formato válido.
- Não permitir e-mails duplicados.
- Não permitir exclusão de clientes vinculados a ordens de serviço, enquanto existirem registros dependentes.

---

## 3.2 Vehicle (Veículo)

Representa um veículo pertencente a um cliente.

Será uma classe abstrata, servindo como base para Car e Motorcycle.

### Dados recebidos (Input)

| Campo   | Tipo   | Obrigatório | Descrição                                             |
| ------- | ------ | ----------- | ----------------------------------------------------- |
| ownerId | string | Sim         | Identificador do proprietário.                        |
| brand   | string | Sim         | Fabricante.                                           |
| model   | string | Sim         | Modelo do veículo.                                    |
| year    | number | Sim         | Ano de fabricação/modelo, conforme definição adotada. |
| plate   | string | Sim         | Placa do veículo.                                     |

### Dados armazenados

| Campo     | Tipo   | Descrição                      |
| --------- | ------ | ------------------------------ |
| id        | string | Identificador único.           |
| ownerId   | string | Identificador do proprietário. |
| brand     | string | Fabricante.                    |
| model     | string | Modelo.                        |
| year      | number | Ano.                           |
| plate     | string | Placa.                         |
| createdAt | Date   | Data de cadastro.              |

### Especializações

#### Car (Automóvel)

Atributos adicionais:

| Campo        | Tipo   | Descrição             |
| ------------ | ------ | --------------------- |
| doors        | number | Quantidade de portas. |
| transmission | string | Tipo de transmissão.  |

#### Motorcycle (Motocicleta)

Atributos adicionais:

| Campo          | Tipo   | Descrição                 |
| -------------- | ------ | ------------------------- |
| engineCapacity | number | Cilindrada do motor (cc). |
| category       | string | Categoria da motocicleta. |

### Operações

- Cadastrar veículo.
- Consultar veículo por ID.
- Listar veículos.
- Buscar veículos por proprietário.
- Atualizar informações.
- Excluir veículo.

### Regras de negócio

- Todo veículo deve possuir um proprietário cadastrado.
- A placa deve ser única.
- Não permitir exclusão de veículos vinculados a ordens de serviço.
- Cada especialização deve respeitar seus próprios atributos e validações.

---

## 3.3 Mechanic (Mecânico)

Representa um profissional responsável pela execução dos serviços.

### Dados recebidos (Input)

| Campo     | Tipo   | Obrigatório | Descrição                   |
| --------- | ------ | ----------- | --------------------------- |
| name      | string | Sim         | Nome completo.              |
| phone     | string | Sim         | Telefone de contato.        |
| specialty | string | Não         | Especialidade profissional. |

### Dados armazenados

| Campo     | Tipo   | Descrição            |
| --------- | ------ | -------------------- |
| id        | string | Identificador único. |
| name      | string | Nome completo.       |
| phone     | string | Telefone.            |
| specialty | string | Especialidade.       |
| createdAt | Date   | Data de cadastro.    |

### Operações

- Cadastrar mecânico.
- Consultar mecânico por ID.
- Listar mecânicos.
- Atualizar informações.
- Excluir mecânico.

### Regras de negócio

- O mecânico deve possuir um identificador único.
- Não permitir exclusão de mecânicos vinculados a ordens de serviço em andamento.

---

## 3.4 Service (Serviço)

Representa um serviço disponibilizado pela oficina.

Exemplos: troca de óleo, revisão, substituição de pastilhas e regulagem de válvulas.

### Dados recebidos (Input)

| Campo             | Tipo   | Obrigatório | Descrição                    |
| ----------------- | ------ | ----------- | ---------------------------- |
| name              | string | Sim         | Nome do serviço.             |
| description       | string | Não         | Descrição.                   |
| price             | number | Sim         | Preço base do serviço.       |
| estimatedDuration | number | Não         | Duração estimada em minutos. |

### Dados armazenados

| Campo             | Tipo   | Descrição            |
| ----------------- | ------ | -------------------- |
| id                | string | Identificador único. |
| name              | string | Nome do serviço.     |
| description       | string | Descrição.           |
| price             | number | Preço base.          |
| estimatedDuration | number | Duração estimada.    |
| createdAt         | Date   | Data de cadastro.    |

### Operações

- Cadastrar serviço.
- Consultar serviço por ID.
- Listar serviços.
- Atualizar informações.
- Excluir serviço.

### Regras de negócio

- O preço não pode ser negativo.
- A duração, quando informada, deve ser positiva.
- Não permitir duplicidade de serviços com o mesmo identificador.

---

## 3.5 WorkOrder (Ordem de Serviço)

Representa uma solicitação de manutenção ou reparo de um veículo.

É uma das entidades centrais do sistema.

### Dados recebidos (Input)

| Campo       | Tipo     | Obrigatório | Descrição                                 |
| ----------- | -------- | ----------- | ----------------------------------------- |
| vehicleId   | string   | Sim         | Veículo relacionado.                      |
| mechanicId  | string   | Sim         | Mecânico responsável.                     |
| description | string   | Sim         | Descrição do problema ou solicitação.     |
| services    | string[] | Não         | Identificadores dos serviços adicionados. |

### Dados armazenados

| Campo       | Tipo            | Descrição              |
| ----------- | --------------- | ---------------------- |
| id          | string          | Identificador único.   |
| vehicleId   | string          | Veículo relacionado.   |
| mechanicId  | string          | Mecânico responsável.  |
| description | string          | Descrição do problema. |
| services    | WorkOrderItem[] | Serviços associados.   |
| status      | WorkOrderStatus | Estado atual da ordem. |
| total       | number          | Valor total.           |
| createdAt   | Date            | Data de abertura.      |
| completedAt | Date \| null    | Data de conclusão.     |

### WorkOrderItem

Representa um serviço adicionado à ordem de serviço.

| Campo     | Tipo   | Descrição                                |
| --------- | ------ | ---------------------------------------- |
| serviceId | string | Identificador do serviço original.       |
| name      | string | Nome registrado no momento da inclusão.  |
| unitPrice | number | Preço registrado no momento da inclusão. |
| quantity  | number | Quantidade contratada.                   |
| subtotal  | number | Valor total do item.                     |

**Observação:** nome e preço devem ser registrados como uma cópia dos dados do serviço no momento da inclusão. Assim, alterações futuras no catálogo não modificam ordens de serviço antigas.

### Status da ordem de serviço

```typescript
enum WorkOrderStatus {
  OPEN = "OPEN",
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}
```

### Operações

- Abrir ordem de serviço.
- Consultar ordem por ID.
- Listar ordens de serviço.
- Buscar ordens por veículo.
- Buscar ordens por mecânico.
- Adicionar serviços.
- Remover serviços.
- Alterar mecânico responsável.
- Atualizar status.
- Finalizar ordem.
- Cancelar ordem.

### Regras de negócio

- Toda ordem deve possuir um veículo cadastrado.
- Toda ordem deve possuir um mecânico responsável.
- Uma ordem recém-criada deve possuir status OPEN.
- Não permitir adicionar serviços em ordens finalizadas ou canceladas.
- Não permitir finalizar uma ordem sem serviços.
- Não permitir finalizar uma ordem cancelada.
- O valor total deve ser calculado automaticamente.
- Uma ordem finalizada não pode ser modificada.
- Uma ordem cancelada não pode ser finalizada.

---

# 4. Relacionamentos entre entidades

O sistema terá os seguintes relacionamentos:

| Entidade de origem | Relacionamento | Entidade de destino |
| ------------------ | -------------- | ------------------- |
| Customer           | 1:N            | Vehicle             |
| Vehicle            | 1:N            | WorkOrder           |
| Mechanic           | 1:N            | WorkOrder           |
| WorkOrder          | 1:N            | WorkOrderItem       |
| WorkOrderItem      | N:1            | Service             |

### Representação simplificada

```text
Customer
   |
   | 1:N
   |
 Vehicle
   |
   | 1:N
   |
WorkOrder -------- Mechanic
   |
   | 1:N
   |
WorkOrderItem
   |
   | N:1
   |
 Service
```

---

# 5. Principais fluxos de entrada e saída

Esta seção descreve como as informações percorrem o sistema.

## Fluxo 1 — Cadastro de cliente

**Input:**

```json
{
  "name": "Igor",
  "email": "igor@email.com",
  "phone": "31999999999"
}
```

**Output:**

```json
{
  "id": "generated-uuid",
  "name": "Igor",
  "email": "igor@email.com",
  "phone": "31999999999",
  "createdAt": "2026-12-05T12:00:00.000Z"
}
```

## Fluxo 2 — Cadastro de veículo

**Input:**

```json
{
  "ownerId": "customer-uuid",
  "brand": "Yamaha",
  "model": "MT-03",
  "year": 2022,
  "plate": "ABC1D23",
  "engineCapacity": 321,
  "category": "NAKED"
}
```

**Output:**

```json
{
  "id": "vehicle-uuid",
  "ownerId": "customer-uuid",
  "brand": "Yamaha",
  "model": "MT-03",
  "year": 2022,
  "plate": "ABC1D23",
  "engineCapacity": 321,
  "category": "NAKED",
  "createdAt": "2026-12-05T12:00:00.000Z"
}
```

## Fluxo 3 — Abertura de ordem de serviço

**Input:**

```json
{
  "vehicleId": "vehicle-uuid",
  "mechanicId": "mechanic-uuid",
  "description": "Ruído na suspensão dianteira",
  "services": ["service-uuid-1", "service-uuid-2"]
}
```

**Output:**

```json
{
  "id": "work-order-uuid",
  "vehicleId": "vehicle-uuid",
  "mechanicId": "mechanic-uuid",
  "description": "Ruído na suspensão dianteira",
  "services": [
    {
      "serviceId": "service-uuid-1",
      "name": "Inspeção da suspensão",
      "unitPrice": 80,
      "quantity": 1,
      "subtotal": 80
    },
    {
      "serviceId": "service-uuid-2",
      "name": "Substituição de componentes",
      "unitPrice": 150,
      "quantity": 1,
      "subtotal": 150
    }
  ],
  "status": "OPEN",
  "total": 230,
  "createdAt": "2026-12-05T12:00:00.000Z",
  "completedAt": null
}
```

---

# 6. Tratamento de erros

O sistema deverá identificar situações inválidas e retornar mensagens compreensíveis.

| Situação             | Mensagem esperada                                |
| -------------------- | ------------------------------------------------ |
| Cliente inexistente  | Cliente não encontrado.                          |
| Veículo inexistente  | Veículo não encontrado.                          |
| Mecânico inexistente | Mecânico não encontrado.                         |
| E-mail duplicado     | Já existe um cliente cadastrado com este e-mail. |
| Placa duplicada      | Já existe um veículo cadastrado com esta placa.  |
| Ordem inexistente    | Ordem de serviço não encontrada.                 |
| Ordem finalizada     | Não é possível modificar uma ordem finalizada.   |
| Ordem cancelada      | Não é possível finalizar uma ordem cancelada.    |
| Serviço inexistente  | Serviço não encontrado.                          |

---

# 7. Diretrizes de implementação

1. Os dados recebidos pelo sistema não devem ser confundidos com as entidades completas.
2. Identificadores e datas devem ser gerados internamente quando necessário.
3. As entidades devem proteger seu estado e respeitar suas invariantes.
4. Os serviços devem coordenar os casos de uso.
5. Os repositórios devem ser responsáveis pelo armazenamento e recuperação dos dados.
6. Os controllers devem intermediar a interface CLI e a camada de aplicação.
7. As regras de negócio não devem depender da interface do terminal.
8. Os valores financeiros devem ser tratados com cuidado para evitar problemas de precisão numérica.
9. Os dados de ordens de serviço devem preservar os valores históricos dos serviços contratados.

---

# 8. Escopo inicial

Para evitar complexidade prematura, a primeira versão deve contemplar:

- Cadastro e consulta de clientes.
- Cadastro e consulta de veículos.
- Cadastro e consulta de mecânicos.
- Cadastro e consulta de serviços.
- Abertura e consulta de ordens de serviço.
- Adição e remoção de serviços das ordens.
- Finalização e cancelamento de ordens.
- Armazenamento em memória utilizando Map.

A persistência JSON será implementada em uma etapa posterior, mantendo os mesmos contratos dos repositórios.

**Objetivo final:** compreender como os dados entram, são validados, transformados, armazenados e retornados por uma aplicação estruturada em camadas.
