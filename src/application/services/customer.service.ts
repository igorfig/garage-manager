import type { ICustomerRepository } from "../../domain/repositories/customer.repository.js";
import { randomUUID } from "node:crypto";
import type { CreateCustomerDTO } from "../dtos/customers/create-customer.dto.js";
import { PersistenceError } from "../../shared/errors/persistence.error.js";
import type { Customer } from "../../domain/entities/customer.js";
import {
    isValidBrazilianPhone,
    normalizeBrazilianPhone,
} from "../../shared/utils/brazilian-data.js";

export class CustomerService {
    constructor(private customerRepository: ICustomerRepository) {}

    findById(id: string) {
        return this.findBy(() => this.customerRepository.findById(id));
    }

    findByEmail(email: string) {
        return this.findBy(() => this.customerRepository.findByEmail(email));
    }

    private findBy(findCustomer: () => Customer | null): Customer {
        try {
            const customer = findCustomer();

            if (!customer) throw new Error("Cliente não cadastrado!");

            return customer;
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error("Não foi possível encontrar o cliente", {
                    cause: error,
                });
            }

            throw error;
        }
    }

    findAll() {
        try {
            const customers = this.customerRepository.findAll();

            return customers;
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error("Não foi possível encontrar clientes", {
                    cause: error,
                });
            }

            throw error;
        }
    }

    create(customer: CreateCustomerDTO): Customer {
        const id = randomUUID();
        const date = new Date();
        const normalizedCustomer = {
            ...customer,
            phone: normalizeBrazilianPhone(customer.phone),
        };

        if (!isValidBrazilianPhone(normalizedCustomer.phone)) {
            throw new Error(
                "Telefone deve seguir o formato brasileiro (DD) 9 9999-9999.",
            );
        }

        const hasEmptyValues = Object.entries(normalizedCustomer).find(
            ([_, value]) => value.trim() === "",
        );

        if (hasEmptyValues)
            throw new Error(
                "Informações insuficientes para cadastrar um novo cliente!",
            );

        try {
            const existingCustomerId =
                this.customerRepository.findIdByEmail(normalizedCustomer.email);

            if (existingCustomerId)
                throw new Error("Cliente já está cadastrado");

            const customer: Customer = {
                id,
                name: normalizedCustomer.name,
                email: normalizedCustomer.email,
                phone: normalizedCustomer.phone,
                createdAt: date,
            };

            this.customerRepository.create(customer);

            return customer;
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error("Não foi possível cadastrar o cliente", {
                    cause: error,
                });
            }

            throw error;
        }
    }

}
