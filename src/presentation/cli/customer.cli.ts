import type { Customer } from "../../domain/entities/customer.js";
import type { UpdateCustomerDTO } from "../../application/dtos/customers/update-customer.dto.js";
import type { CustomerController } from "../controllers/customer.controller.js";
import { runMenu, type MenuOption, type MenuOptionsResult } from "./menu.js";
import { Prompt } from "./prompt.js";
import { formatBrazilianPhone } from "../../shared/utils/brazilian-data.js";

export class CustomerCLI {
    mainTitle = `================================
        GERENCIAR CLIENTES
================================
`;

    updateCustomerTitle = `================================
        ATUALIZAR CLIENTE
================================`;

    deleteCustomerTitle = `================================
        DELETAR CLIENTE
================================`;

    constructor(
        private customerController: CustomerController,
        private prompt: Prompt,
    ) {}

    async init() {
        const menuOptions: MenuOption[] = [
            {
                label: "Cadastrar cliente",
                action: async () => await this.createCustomer(),
            },
            {
                label: "Buscar cliente",
                action: async () => await this.findCustomer(),
            },
            {
                label: "Listar clientes",
                action: async () => await this.listCustomers(),
            },
            {
                label: "Atualizar cliente",
                action: async () => await this.updateCustomer(),
            },
            {
                label: "Remover cliente",
                action: async () => await this.deleteCustomer(),
            },
        ];

        const getOptions = (): MenuOptionsResult => {
            return {
                success: true,
                options: menuOptions,
            };
        };

        await runMenu(this.mainTitle, getOptions, this.prompt);
    }

    async createCustomer() {
        const name = await this.prompt.ask({ text: "Nome: " });
        const email = await this.prompt.ask({ text: "E-mail: " });
        const phone = await this.prompt.askPhone({ text: "Telefone: " });

        const confirm = await this.prompt.confirm("Cadastrar novo cliente?");

        const customer = { name, email, phone };

        if (confirm) {
            const response = this.customerController.create(customer);
            const message = response.success
                ? "Usuário cadastrado com sucesso"
                : response.message;

            console.log(message);
        }
    }

    async findCustomer() {
        const email = await this.prompt.ask({
            text: "Informe o e-mail cadastrado: ",
        });

        const response = this.customerController.findByEmail(email);
        const message = response.success
            ? `[ ${response.data.id.slice(0, 7)} ] ${response.data.name} ${response.data.email} ${formatBrazilianPhone(response.data.phone)}
        `
            : response.message;

        console.log(message);
    }

    async listCustomers() {
        const response = this.customerController.findAll();

        if (response.success) {
            const data = response.data
                .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
                .map((customer) => {
                    return `[ ${customer.id.slice(0, 7)} ] ${customer.name} ${customer.email} ${formatBrazilianPhone(customer.phone)}`;
                });
            data.length > 0
                ? data.forEach((value) => console.log(value))
                : console.log("Nenhum cliente encontrado.");
        } else {
            console.log(response.message);
        }
    }

    async updateCustomer() {
        const getOptions = (): MenuOptionsResult => {
            const response = this.customerController.findAll();

            if (!response.success) {
                return response;
            }

            return {
                success: true,
                options: response.data.map((customer) =>
                    this.createUpdateOption(customer),
                ),
            };
        };

        await runMenu(this.updateCustomerTitle, getOptions, this.prompt);
    }

    private createUpdateOption(customer: Customer): MenuOption {
        return {
            label: `${customer.name}, ${customer.email}, ${formatBrazilianPhone(customer.phone)}`,
            action: () => this.updateSelectedCustomer(customer),
        };
    }

    private async updateSelectedCustomer(customer: Customer) {
        const customerDTO = await this.askForCustomerChanges();

        if (Object.keys(customerDTO).length === 0) {
            console.log("Não houve alterações");
            return;
        }

        const confirm = await this.prompt.confirm(
            "Atualizar dados do cliente?",
        );

        if (!confirm) return;

        const response = this.customerController.update(
            customer.id,
            customerDTO,
        );

        const message = response.success
            ? `Cliente atualizado: [ ${response.data.id.slice(0, 7)} ]
            ${response.data.name} ${response.data.email}
            ${formatBrazilianPhone(response.data.phone)}`
            : response.message;

        console.log(message);
    }

    private async askForCustomerChanges(): Promise<UpdateCustomerDTO> {
        const name = await this.prompt.ask({ text: "Nome: ", optional: true });
        const email = await this.prompt.ask({
            text: "E-mail: ",
            optional: true,
        });
        const phone = await this.prompt.askPhone({
            text: "Telefone: ",
            optional: true,
        });

        const customerDTO: UpdateCustomerDTO = {};

        if (name) customerDTO.name = name;
        if (email) customerDTO.email = email;
        if (phone) customerDTO.phone = phone;

        return customerDTO;
    }

    async deleteCustomer() {
        const getOptions = (): MenuOptionsResult => {
            const response = this.customerController.findAll();

            if (!response.success) {
                return response;
            }

            return {
                success: true,
                options: response.data.map((customer) =>
                    this.createDeleteOption(customer),
                ),
            };
        };

        await runMenu(this.deleteCustomerTitle, getOptions, this.prompt);
    }

    private createDeleteOption(customer: Customer): MenuOption {
        return {
            label: `${customer.name}, ${customer.email}, ${formatBrazilianPhone(customer.phone)}`,
            action: () => this.deleteSelectedCustomer(customer),
        };
    }

    private async deleteSelectedCustomer(customer: Customer) {
        console.log(
            `Cliente: ${customer.name} ${customer.email} ${formatBrazilianPhone(customer.phone)}`,
        );
        const confirm = await this.prompt.confirm("Deletar dados do cliente?");

        if (!confirm) return;

        const response = this.customerController.delete(customer.id);

        if (!response.success) {
            console.log(response.message);
            return;
        }

        console.log("Cliente deletado com sucesso.");
    }
}
