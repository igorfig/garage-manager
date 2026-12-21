import type { Customer } from "../entities/customer.js";

export interface ICustomerRepository {
    create(customer: Customer): void;
    findAll(): Customer[];
    findById(id: string): Customer | null;
    findByEmail(email: string): Customer | null;
    findIdByEmail(email: string): string | null;
}
