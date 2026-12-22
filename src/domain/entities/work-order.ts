export enum WorkOrderStatus {
    OPEN = "OPEN",
    IN_PROGRESS = "IN_PROGRESS",
    COMPLETED = "COMPLETED",
    CANCELLED = "CANCELLED",
}

export interface WorkOrderItem {
    serviceId: string;
    name: string;
    unitPrice: number;
    quantity: number;
    subtotal: number;
}

export interface WorkOrder {
    readonly id: string;
    vehicleId: string;
    mechanicId: string;
    description: string;
    services: WorkOrderItem[];
    status: WorkOrderStatus;
    totalAmount: number;
    readonly createdAt: Date;
    completedAt: Date | null;
}

export interface NewWorkOrderItem {
    serviceId: string;
    name: string;
    unitPrice: number;
    quantity: number;
}

export interface NewWorkOrder {
    id: string;
    vehicleId: string;
    mechanicId: string;
    description: string;
    services: NewWorkOrderItem[];
    createdAt: Date;
}

/**
 * Cria uma ordem de serviço já válida: status OPEN, sem data de conclusão,
 * subtotal de cada item e total derivados aqui, em um único lugar.
 *
 * O id e a data de criação vêm de fora (quem chama gera), para a função
 * continuar pura e fácil de testar. Quem chama só orquestra: gera id/data,
 * pede a ordem aqui e persiste o resultado.
 */
export function createWorkOrder(data: NewWorkOrder): WorkOrder {
    if (typeof data.id !== "string" || !data.id.trim()) {
        throw new Error("O identificador da ordem de serviço é obrigatório.");
    }

    if (
        typeof data.vehicleId !== "string" ||
        !data.vehicleId.trim() ||
        typeof data.mechanicId !== "string" ||
        !data.mechanicId.trim() ||
        typeof data.description !== "string" ||
        !data.description.trim()
    ) {
        throw new Error("Veículo, mecânico e descrição são obrigatórios.");
    }

    if (
        !(data.createdAt instanceof Date) ||
        !Number.isFinite(data.createdAt.getTime())
    ) {
        throw new Error("A data de criação da ordem de serviço é inválida.");
    }

    if (!Array.isArray(data.services)) {
        throw new Error("A lista de serviços informada é inválida.");
    }

    if (data.services.length === 0) {
        throw new Error(
            "A ordem de serviço deve conter ao menos um serviço.",
        );
    }

    const services = buildWorkOrderItems(data.services);

    return {
        id: data.id,
        vehicleId: data.vehicleId,
        mechanicId: data.mechanicId,
        description: data.description,
        services,
        status: WorkOrderStatus.OPEN,
        totalAmount: sumSubtotals(services),
        createdAt: data.createdAt,
        completedAt: null,
    };
}

/**
 * Total de uma seleção de serviços ainda sem ordem (prévia na tela de
 * revisão). Usa as mesmas validações de item da criação; lista vazia
 * soma zero, porque ainda não é uma ordem de serviço.
 */
export function calculateWorkOrderTotal(
    services: NewWorkOrderItem[],
): number {
    if (!Array.isArray(services)) {
        throw new Error("A lista de serviços informada é inválida.");
    }

    return sumSubtotals(buildWorkOrderItems(services));
}

function buildWorkOrderItems(
    services: NewWorkOrderItem[],
): WorkOrderItem[] {
    const selectedServiceIds = new Set<string>();

    return services.map((service) => {
        if (
            !service ||
            typeof service.serviceId !== "string" ||
            !service.serviceId.trim() ||
            typeof service.name !== "string" ||
            !service.name.trim() ||
            !Number.isFinite(service.unitPrice) ||
            service.unitPrice < 0 ||
            !Number.isInteger(service.quantity) ||
            service.quantity <= 0
        ) {
            throw new Error("Os dados de um dos itens são inválidos.");
        }

        const serviceId = service.serviceId.trim();

        if (selectedServiceIds.has(serviceId)) {
            throw new Error(
                "Não é permitido adicionar o mesmo serviço mais de uma vez.",
            );
        }

        selectedServiceIds.add(serviceId);

        const subtotal = service.unitPrice * service.quantity;

        if (!Number.isFinite(subtotal)) {
            throw new Error("O valor total de um dos itens é inválido.");
        }

        return {
            serviceId,
            name: service.name,
            unitPrice: service.unitPrice,
            quantity: service.quantity,
            subtotal,
        };
    });
}

function sumSubtotals(services: WorkOrderItem[]): number {
    const totalAmount = services.reduce(
        (total, service) => total + service.subtotal,
        0,
    );

    if (!Number.isFinite(totalAmount)) {
        throw new Error("O valor total da ordem de serviço é inválido.");
    }

    return totalAmount;
}
