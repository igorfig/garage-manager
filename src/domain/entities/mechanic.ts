export interface Mechanic {
    readonly id: string;
    name: string;
    phone: string;
    specialty?: string;
    readonly createdAt: Date;
}
