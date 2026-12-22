import type { CreateCustomerDTO } from "../../application/dtos/customers/create-customer.dto.js";
import type { CustomerService } from "../../application/services/customer.service.js";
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

    findById(id: string): Result<Customer> {
        return this.findBy(() => this.customerService.findById(id));
    }

    findByEmail(email: string): Result<Customer> {
        return this.findBy(() => this.customerService.findByEmail(email));
    }

    private findBy(findCustomer: () => Customer): Result<Customer> {
        try {
            return {
                success: true,
                data: findCustomer(),
            };
        } catch (err) {
            return {
                success: false,
                message: err instanceof Error ? err.message : "Erro inesperado",
            };
        }
    }

    create(customer: CreateCustomerDTO): Result<Customer> {
        try {
            return {
                success: true,
                data: this.customerService.create(customer),
            };
        } catch (err) {
            return {
                success: false,
                message: err instanceof Error ? err.message : "Erro inesperado",
            };
        }
    }

}
