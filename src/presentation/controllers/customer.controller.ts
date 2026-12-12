import type { CreateCustomerDTO } from "../../application/dtos/customers/create-customer.dto.js";
import type { UpdateCustomerDTO } from "../../application/dtos/customers/update-customer.dto.js";
import type { CustomerService } from "../../application/services/customers.service.js";
import type { Customer } from "../../domain/entities/customer.js";

type Result<T> =
    | { success: true; data: T }
    | { success: false; message: string };

export class CustomerController {
    constructor(private customerService: CustomerService) {}

    findAll(): Result<Customer[]> {
        try {
            return { success: true, data: this.customerService.findAll() };
        } catch (err) {
            return {
                success: false,
                message: err instanceof Error ? err.message : "Erro inesperado",
            };
        }
    }

    findByEmail(email: string): Result<Customer> {
        try {
            return {
                success: true,
                data: this.customerService.findByEmail(email),
            };
        } catch (err) {
            return {
                success: false,
                message: err instanceof Error ? err.message : "Erro inesperado",
            };
        }
    }

    create(customer: CreateCustomerDTO): Result<void> {
        try {
            this.customerService.create(customer);

            return { success: true, data: undefined };
        } catch (err) {
            return {
                success: false,
                message: err instanceof Error ? err.message : "Erro inesperado",
            };
        }
    }

    update(id: string, customer: UpdateCustomerDTO): Result<Customer> {
        try {
            return {
                success: true,
                data: this.customerService.update(id, customer),
            };
        } catch (err) {
            return {
                success: false,
                message: err instanceof Error ? err.message : "Erro inesperado",
            };
        }
    }

    delete(id: string): Result<null> {
        try {
            this.customerService.delete(id);
            return { success: true, data: null };
        } catch (err) {
            return {
                success: false,
                message: err instanceof Error ? err.message : "Erro inesperado",
            };
        }
    }
}
