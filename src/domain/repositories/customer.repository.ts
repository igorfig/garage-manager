import type { Customer } from "../entities/customer.js";

export type CustomerUpdateData = Partial<
    Pick<Customer, "name" | "email" | "phone">
>;

export interface ICustomerRepository {
    update(id: string, customer: CustomerUpdateData): Customer | null;
    create(customer: Customer): void;
    findAll(): Customer[];
    findByEmail(email: string): Customer | null;
    existsByEmail(email: string): string | null;
    delete(id: string): boolean;
}
