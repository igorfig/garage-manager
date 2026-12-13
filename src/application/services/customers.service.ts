import type { ICustomerRepository } from "../../domain/repositories/customer.repository.js";
import { randomUUID } from "node:crypto";
import type { CreateCustomerDTO } from "../dtos/customers/create-customer.dto.js";
import { PersistenceError } from "../../shared/errors/persistence.error.js";
import type { UpdateCustomerDTO } from "../dtos/customers/update-customer.dto.js";
import {
    isValidBrazilianPhone,
    normalizeBrazilianPhone,
} from "../../shared/utils/brazilian-data.js";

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
            const isCustomerAlreadyExists =
                this.customerRepository.existsByEmail(normalizedCustomer.email);

            if (isCustomerAlreadyExists)
                throw new Error("Cliente já está cadastrado");

            return this.customerRepository.create({
                id,
                name: normalizedCustomer.name,
                email: normalizedCustomer.email,
                phone: normalizedCustomer.phone,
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
        const normalizedData: UpdateCustomerDTO =
            data.phone === undefined
                ? data
                : {
                      ...data,
                      phone: normalizeBrazilianPhone(data.phone),
                  };

        if (
            normalizedData.phone !== undefined &&
            !isValidBrazilianPhone(normalizedData.phone)
        ) {
            throw new Error(
                "Telefone deve seguir o formato brasileiro (DD) 9 9999-9999.",
            );
        }

        try {
            const existingCustomerId = normalizedData.email
                ? this.customerRepository.existsByEmail(normalizedData.email)
                : null;

            if (existingCustomerId && existingCustomerId !== id) {
                throw new Error(
                    "Já existe um cliente cadastrado com este e-mail.",
                );
            }
            const customer = this.customerRepository.update(id, normalizedData);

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
