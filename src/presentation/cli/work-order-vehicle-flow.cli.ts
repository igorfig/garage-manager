import type { Car } from "../../domain/entities/car.js";
import type { Motorcycle } from "../../domain/entities/motorcycle.js";
import { VehicleType, type Vehicle } from "../../domain/entities/vehicle.js";
import type { VehicleController } from "../controllers/vehicle.controller.js";
import { sleep } from "../../shared/utils/sleep.js";
import { formatMercosulPlate } from "../../shared/utils/brazilian-data.js";
import { runMenu, type MenuOption, type MenuOptionsResult } from "./menu.js";
import type { Prompt } from "./prompt.js";
import type { CustomerSelection } from "./work-order-customer-flow.cli.js";

type NewVehicleDraft =
    | Omit<Car, "id" | "createdAt" | "ownerId">
    | Omit<Motorcycle, "id" | "createdAt" | "ownerId">;

export type VehicleSelection =
    | { kind: "existing"; vehicle: Vehicle }
    | { kind: "new"; vehicle: NewVehicleDraft };

export class WorkOrderVehicleFlow {
    constructor(
        private readonly vehicleController: VehicleController,
        private readonly prompt: Prompt,
    ) {}

    async selectOrCreate(
        customer: CustomerSelection,
    ): Promise<VehicleSelection | undefined> {
        let vehicles: Vehicle[] = [];

        if (customer.kind === "existing") {
            const result = this.vehicleController.findAll(
                customer.customer.id,
            );

            if (!result.success) {
                console.log(result.message);
                return undefined;
            }

            vehicles = result.data;
        }

        let selectedVehicle: VehicleSelection | undefined;
        const options: MenuOption[] = vehicles.map((vehicle) => ({
            label: `${vehicle.brand} ${vehicle.model} — ${formatMercosulPlate(vehicle.plate)}`,
            action: async () => {
                selectedVehicle = { kind: "existing", vehicle };
            },
        }));

        options.push({
            label: "Cadastrar novo veículo",
            action: async () => {
                selectedVehicle = await this.collectDraft();
            },
        });

        const getOptions = (): MenuOptionsResult => ({
            success: true,
            options,
        });

        await sleep(500);
        await runMenu(
            "=== SELECIONE OU CADASTRE O VEÍCULO ===",
            getOptions,
            this.prompt,
            true,
        );

        return selectedVehicle;
    }

    private async collectDraft(): Promise<VehicleSelection | undefined> {
        const type = await this.selectType();

        if (!type) {
            return undefined;
        }

        const brand = await this.prompt.ask({ text: "Marca: " });
        const model = await this.prompt.ask({ text: "Modelo: " });
        const year = await this.askInteger("Ano: ");
        const plate = await this.prompt.askPlate({ text: "Placa: " });

        let vehicle: NewVehicleDraft;

        if (type === VehicleType.CAR) {
            vehicle = {
                type,
                brand,
                model,
                year,
                plate,
                doors: await this.askInteger("Número de portas: "),
                transmission: await this.prompt.ask({
                    text: "Transmissão: ",
                }),
            };
        } else {
            vehicle = {
                type,
                brand,
                model,
                year,
                plate,
                engineCapacity: await this.askInteger(
                    "Cilindrada (cc): ",
                ),
                category: await this.prompt.ask({ text: "Categoria: " }),
            };
        }

        if (!(await this.prompt.confirm("Usar este veículo na ordem?"))) {
            return undefined;
        }

        return { kind: "new", vehicle };
    }

    private async selectType(): Promise<VehicleType | undefined> {
        let selectedType: VehicleType | undefined;
        const options: MenuOption[] = [
            {
                label: "Carro",
                action: async () => {
                    selectedType = VehicleType.CAR;
                },
            },
            {
                label: "Motocicleta",
                action: async () => {
                    selectedType = VehicleType.MOTORCYCLE;
                },
            },
        ];
        const getOptions = (): MenuOptionsResult => ({
            success: true,
            options,
        });

        await sleep(500);
        await runMenu(
            "=== TIPO DO VEÍCULO ===",
            getOptions,
            this.prompt,
            true,
        );

        return selectedType;
    }

    private async askInteger(question: string): Promise<number> {
        while (true) {
            const answer = await this.prompt.ask({ text: question });
            const value = Number(answer);

            if (Number.isInteger(value)) {
                return value;
            }

            console.log("Informe um número inteiro.");
        }
    }
}
