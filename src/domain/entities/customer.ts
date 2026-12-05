export interface Customer {
    readonly id: string;
    name: string;
    email: string;
    phone: string;
    readonly createdAt: Date;
}
