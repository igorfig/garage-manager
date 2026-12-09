import type { ICustomerRepository } from "../../domain/repositories/customer.repository.js";
import { randomUUID } from "node:crypto";
import type { CreateCustomerDTO } from "../dtos/customers/create-customer.dto.js";
import { PersistenceError } from "../../shared/errors/persistence.error.js";
import type { UpdateCustomerDTO } from "../dtos/customers/update-customer.dto.js";

export class CustomerService {
    constructor(private customerRepository: ICustomerRepository) {}

    findByEmail(email: string) {
        try {
            const customer = this.customerRepository.findByEmail(email);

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

    create(customer: CreateCustomerDTO) {
        const id = randomUUID();
        const date = new Date();

        const hasEmptyValues = Object.entries(customer).find(
            ([_, value]) => value.trim() === "",
        );

        if (hasEmptyValues)
            throw new Error(
                "Informações insuficientes para cadastrar um novo cliente!",
            );

        try {
            const isCustomerAlreadyExists =
                this.customerRepository.existsByEmail(customer.email);

            if (isCustomerAlreadyExists)
                throw new Error("Cliente já está cadastrado");

            return this.customerRepository.create({
                id,
                name: customer.name,
                email: customer.email,
                phone: customer.phone,
                createdAt: date,
            });
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error("Não foi possível cadastrar o cliente", {
                    cause: error,
                });
            }

            throw error;
        }
    }

    update(id: string, data: UpdateCustomerDTO) {
        try {
            const existingCustomerId = data.email
                ? this.customerRepository.existsByEmail(data.email)
                : null;

            if (existingCustomerId && existingCustomerId !== id) {
                throw new Error(
                    "Já existe um cliente cadastrado com este e-mail.",
                );
            }
            const customer = this.customerRepository.update(id, data);

            if (!customer) throw new Error("Cliente não encontrado");

            return customer;
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error("Não foi possível atualizar o cliente", {
                    cause: error,
                });
            }

            throw error;
        }
    }

    delete(id: string) {
        try {
            const deleted = this.customerRepository.delete(id);

            if (!deleted) {
                throw new Error("Cliente não encontrado.");
            }
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error("Não foi possível remover o cliente", {
                    cause: error,
                });
            }
            throw error;
        }
    }
}
