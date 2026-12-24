import type { CreateCustomerDTO } from "../../application/dtos/customers/create-customer.dto.js";
import type { CustomerService } from "../../application/services/customer.service.js";
import type { Customer } from "../../domain/entities/customer.js";
import { toResult, type Result } from "./result.js";

export class CustomerController {
    constructor(private customerService: CustomerService) {}

    findAll(): Result<Customer[]> {
        return toResult(() => this.customerService.findAll());
    }

    findById(id: string): Result<Customer> {
        return toResult(() => this.customerService.findById(id));
    }

    findByEmail(email: string): Result<Customer> {
        return toResult(() => this.customerService.findByEmail(email));
    }

    create(customer: CreateCustomerDTO): Result<Customer> {
        return toResult(() => this.customerService.create(customer));
    }
}
