# Garage Manager — Architecture

## 1. Visão geral

O Garage Manager utiliza uma arquitetura em camadas inspirada na Clean Architecture.

O objetivo é separar as responsabilidades do sistema, facilitando a manutenção, os testes e futuras mudanças, como substituir o armazenamento em memória por arquivos JSON.

### Estrutura de pastas

```text
garage-manager/
│
├── src/
│   │
│   ├── domain/
│   │   ├── entities/
│   │   │   ├── customer.ts
│   │   │   ├── vehicle.ts
│   │   │   ├── car.ts
│   │   │   ├── motorcycle.ts
│   │   │   ├── mechanic.ts
│   │   │   ├── service.ts
│   │   │   └── work-order.ts
│   │   │
│   │   └── repositories/
│   │       ├── customer.repository.ts
│   │       ├── vehicle.repository.ts
│   │       ├── mechanic.repository.ts
│   │       └── work-order.repository.ts
│   │
│   ├── application/
│   │   └── services/
│   │       ├── customer.service.ts
│   │       ├── vehicle.service.ts
│   │       ├── mechanic.service.ts
│   │       └── work-order.service.ts
│   │
│   ├── infrastructure/
│   │   └── repositories/
│   │       ├── in-memory/
│   │       │   ├── customer.repository.ts
│   │       │   ├── vehicle.repository.ts
│   │       │   ├── mechanic.repository.ts
│   │       │   └── work-order.repository.ts
│   │       │
│   │       └── json/
│   │           └── (implementações futuras)
│   │
│   ├── presentation/
│   │   ├── cli/
│   │   │   ├── menu.ts
│   │   │   └── prompts.ts
│   │   │
│   │   └── controllers/
│   │       ├── customer.controller.ts
│   │       ├── vehicle.controller.ts
│   │       ├── mechanic.controller.ts
│   │       └── work-order.controller.ts
│   │
│   ├── shared/
│   │   ├── errors/
│   │   └── types/
│   │
│   └── main.ts
│
├── database/
│   └── data/
│       ├── customers.json
│       ├── vehicles.json
│       ├── mechanics.json
│       └── work-orders.json
│
├── package.json
└── tsconfig.json
```

---

# 2. Responsabilidade de cada camada

## Domain — Regras e conceitos do negócio

É o núcleo do sistema.

Contém os conceitos fundamentais da oficina, sem depender de terminal, arquivos ou mecanismos de armazenamento.

### entities/

Contém as entidades do sistema.

Exemplos:

- `Customer`: representa um cliente.
- `Vehicle`: classe abstrata que representa um veículo.
- `Car`: representa um carro.
- `Motorcycle`: representa uma motocicleta.
- `Mechanic`: representa um mecânico.
- `Service`: representa um serviço oferecido pela oficina.
- `WorkOrder`: representa uma ordem de serviço.

As entidades podem conter propriedades, métodos e regras relacionadas ao próprio objeto.

### repositories/

Contém os contratos (interfaces) que definem como os dados devem ser acessados.

Exemplo:

```ts
export interface CustomerRepository {
  create(customer: Customer): Promise<void>;

  findById(id: string): Promise<Customer | null>;

  findAll(): Promise<Customer[]>;

  update(id: string, customer: Customer): Promise<void>;

  delete(id: string): Promise<void>;
}
```

Observe que essa interface não sabe onde os dados serão armazenados.

Ela apenas define as operações necessárias.

**Responsabilidade:** determinar quais operações de persistência o sistema precisa.

---

## Application — Casos de uso

Contém os serviços responsáveis por executar as operações do sistema.

### services/

Os serviços coordenam as operações e aplicam regras de negócio que envolvem diferentes entidades ou dependências.

Exemplo:

```ts
export class CustomerService {
  constructor(private customerRepository: CustomerRepository) {}

  async createCustomer(data: CreateCustomerInput) {
    const customer = new Customer(data);

    await this.customerRepository.create(customer);

    return customer;
  }
}
```

O serviço:

1. Recebe os dados necessários.
2. Cria a entidade.
3. Utiliza o repositório para armazená-la.
4. Retorna o resultado.

**Responsabilidade:** executar os casos de uso da aplicação.

---

## Infrastructure — Implementações técnicas

Contém os detalhes técnicos necessários para o funcionamento do sistema.

### repositories/

Aqui implementamos os contratos definidos em `domain/repositories`.

Podemos ter diferentes mecanismos de armazenamento.

#### in-memory/

Implementações que utilizam estruturas de dados em memória, como `Map`.

Exemplo:

```ts
export class InMemoryCustomerRepository implements CustomerRepository {
  private customers = new Map<string, Customer>();

  async create(customer: Customer): Promise<void> {
    this.customers.set(customer.id, customer);
  }

  async findById(id: string): Promise<Customer | null> {
    return this.customers.get(id) ?? null;
  }

  async findAll(): Promise<Customer[]> {
    return Array.from(this.customers.values());
  }

  async update(id: string, customer: Customer): Promise<void> {
    this.customers.set(id, customer);
  }

  async delete(id: string): Promise<void> {
    this.customers.delete(id);
  }
}
```

#### json/

Futuramente, podemos implementar os mesmos contratos utilizando arquivos JSON.

A vantagem é que os serviços não precisam conhecer a diferença entre essas implementações.

**Responsabilidade:** implementar tecnicamente o acesso e a persistência dos dados.

---

## Presentation — Interação com o usuário

É a camada responsável pela comunicação entre o usuário e a aplicação.

### cli/

Contém os elementos da interface de terminal.

Exemplos:

- `menu.ts`: apresenta os menus e opções.
- `prompts.ts`: recebe informações digitadas pelo usuário.

Essa camada não deve conter regras de negócio.

### controllers/

Recebe as informações da interface e encaminha as operações para os serviços.

Exemplo:

```ts
export class CustomerController {
  constructor(private customerService: CustomerService) {}

  async create(data: CreateCustomerInput) {
    const customer = await this.customerService.createCustomer(data);

    console.log("Cliente cadastrado:", customer);
  }
}
```

**Responsabilidade:** conectar a interface aos casos de uso e apresentar os resultados.

---

## Shared — Recursos compartilhados

Contém recursos utilizados por diferentes partes do sistema.

### errors/

Classes de erros personalizados.

Exemplos:

- `AppError`
- `NotFoundError`
- `ValidationError`

### types/

Tipos e definições compartilhados que não pertencem exclusivamente a uma entidade ou camada específica.

Evite transformar essa pasta em um local para armazenar qualquer tipo sem uma justificativa clara.

---

## main.ts — Composition Root

É o ponto de entrada e composição da aplicação.

Sua responsabilidade é instanciar as implementações concretas e conectar as dependências.

Exemplo:

```ts
const customerRepository = new InMemoryCustomerRepository();

const customerService = new CustomerService(customerRepository);

const customerController = new CustomerController(customerService);
```

É aqui que decidimos qual implementação será utilizada.

Se futuramente substituirmos o armazenamento em memória por JSON, poderemos alterar essa composição sem precisar modificar os serviços.

Esse conceito está relacionado à **Dependency Injection (DI)**.

---

# 3. Por que existem repositories em duas camadas?

Essa é uma das separações mais importantes da arquitetura.

| Localização                   | O que contém      | Responsabilidade        |
| ----------------------------- | ----------------- | ----------------------- |
| `domain/repositories`         | Interfaces        | Define os contratos     |
| `infrastructure/repositories` | Classes concretas | Implementa os contratos |

Imagine que o sistema precise cadastrar clientes.

O Domain define:

```ts
export interface CustomerRepository {
  create(customer: Customer): Promise<void>;
}
```

A Infrastructure implementa:

```ts
export class InMemoryCustomerRepository implements CustomerRepository {
  async create(customer: Customer): Promise<void> {
    // Armazenamento utilizando Map.
  }
}
```

A Application utiliza apenas a interface:

```ts
export class CustomerService {
  constructor(private customerRepository: CustomerRepository) {}
}
```

Assim, a Application não precisa saber se os dados estão em um `Map`, JSON ou SQLite.

---

# 4. Como as camadas se comunicam?

Vamos utilizar o cadastro de um cliente como exemplo.

```text
             USUÁRIO
                |
                v
          CLI / PROMPTS
                |
                v
       CUSTOMER CONTROLLER
                |
                v
        CUSTOMER SERVICE
                |
                v
      CUSTOMER REPOSITORY
           (Interface)
                |
                v
   IN-MEMORY CUSTOMER REPOSITORY
                |
                v
              MAP
```

O fluxo acontece da seguinte maneira:

1. O usuário escolhe cadastrar um cliente.
2. A CLI solicita as informações.
3. O Controller recebe os dados.
4. O Controller chama o CustomerService.
5. O Service executa as regras necessárias.
6. O Service utiliza o CustomerRepository.
7. A implementação concreta armazena os dados.
8. O resultado retorna para a interface.

---

# 5. Regras de dependência

Para manter a arquitetura organizada, siga estas diretrizes:

| Camada         | Pode depender de                                                       |
| -------------- | ---------------------------------------------------------------------- |
| Domain         | Recursos fundamentais da linguagem e bibliotecas realmente necessárias |
| Application    | Domain                                                                 |
| Infrastructure | Domain e recursos técnicos                                             |
| Presentation   | Application                                                            |
| Main           | Todas as camadas necessárias para conectar a aplicação                 |

Algumas regras importantes:

- Domain não deve conhecer a Infrastructure.
- Entidades não devem acessar diretamente o terminal.
- Services não devem manipular diretamente arquivos JSON ou Maps.
- Controllers não devem concentrar regras de negócio.
- Repositórios concretos devem implementar os contratos definidos pelo Domain.
- Main deve ser responsável por conectar as dependências.

---

# 6. Quando criar novos arquivos?

Não crie arquivos apenas porque existe uma pasta disponível.

Crie-os conforme as necessidades do projeto.

Por exemplo:

- Criou uma nova entidade? Avalie se ela precisa de um repositório.
- Criou uma nova operação de negócio? Avalie se precisa de um método no Service.
- Criou uma nova interação com o usuário? Avalie se precisa de um método no Controller.
- Criou uma nova forma de persistência? Implemente os contratos existentes na Infrastructure.

A arquitetura deve ajudar a organizar o código, não dificultar o desenvolvimento.

---

# 7. Princípio fundamental

A ideia central dessa arquitetura é separar:

- **O que o sistema é:** Domain.
- **O que o sistema faz:** Application.
- **Como o sistema funciona tecnicamente:** Infrastructure.
- **Como o usuário interage:** Presentation.
- **Como tudo é conectado:** Main.

Não é necessário implementar todas essas pastas imediatamente.

Desenvolva o Garage Manager progressivamente, entendendo a responsabilidade de cada componente antes de adicionar novas abstrações.
