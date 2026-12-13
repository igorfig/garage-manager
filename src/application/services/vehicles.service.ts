import { randomUUID } from "node:crypto";
import type { Car } from "../../domain/entities/car.js";
import type { Motorcycle } from "../../domain/entities/motorcycle.js";
import {
    VehicleType,
    type Vehicle,
    type VehicleBase,
} from "../../domain/entities/vehicle.js";
import type { IVehicleRepository } from "../../domain/repositories/vehicle.repository.js";
import type { CreateVehicleDTO } from "../dtos/vehicles/create-vehicle.dto.js";
import type { UpdateVehicleDTO } from "../dtos/vehicles/update-vehicle.dto.js";
import { PersistenceError } from "../../shared/errors/persistence.error.js";
import {
    isValidMercosulPlate,
    normalizeMercosulPlate,
} from "../../shared/utils/brazilian-data.js";

export class VehicleService {
    constructor(private vehicleRepository: IVehicleRepository) {}

    findAll(ownerId: string): Vehicle[] {
        if (!ownerId.trim()) {
            throw new Error("O identificador do cliente é obrigatório.");
        }

        try {
            return this.vehicleRepository.findAll(ownerId);
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error("Não foi possível encontrar os veículos.", {
                    cause: error,
                });
            }

            throw error;
        }
    }

    findById(id: string): Vehicle {
        if (!id.trim()) {
            throw new Error("O identificador do veículo é obrigatório.");
        }

        try {
            const vehicle = this.vehicleRepository.findById(id);

            if (!vehicle) {
                throw new Error("Veículo não encontrado.");
            }

            return vehicle;
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error("Não foi possível encontrar o veículo.", {
                    cause: error,
                });
            }

            throw error;
        }
    }

    create(data: CreateVehicleDTO): Vehicle {
        const normalizedData: CreateVehicleDTO = {
            ...data,
            plate: normalizeMercosulPlate(data.plate),
        };
        this.validateVehicleData(normalizedData);

        const vehicle: Vehicle =
            normalizedData.type === VehicleType.CAR
                ? {
                      ...normalizedData,
                      id: randomUUID(),
                      createdAt: new Date(),
                  }
                : {
                      ...normalizedData,
                      id: randomUUID(),
                      createdAt: new Date(),
                  };

        try {
            const existingVehicleId = this.vehicleRepository.existsByPlate(
                normalizedData.plate,
            );

            if (existingVehicleId) {
                throw new Error("Já existe um veículo cadastrado com esta placa.");
            }

            this.vehicleRepository.create(vehicle);
            return vehicle;
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error("Não foi possível cadastrar o veículo.", {
                    cause: error,
                });
            }

            throw error;
        }
    }

    update(id: string, data: UpdateVehicleDTO): Vehicle {
        if (!id.trim()) {
            throw new Error("O identificador do veículo é obrigatório.");
        }

        if (Object.keys(data).length === 0) {
            throw new Error("Nenhuma alteração foi informada.");
        }

        const normalizedData: UpdateVehicleDTO =
            data.plate === undefined
                ? data
                : {
                      ...data,
                      plate: normalizeMercosulPlate(data.plate),
                  };

        try {
            const existingVehicle = this.vehicleRepository.findById(id);

            if (!existingVehicle) {
                throw new Error("Veículo não encontrado.");
            }

            this.validateUpdateData(existingVehicle, normalizedData);

            if (normalizedData.plate) {
                const existingPlateOwner =
                    this.vehicleRepository.existsByPlate(
                        normalizedData.plate,
                    );

                if (existingPlateOwner && existingPlateOwner !== id) {
                    throw new Error(
                        "Já existe um veículo cadastrado com esta placa.",
                    );
                }
            }

            const updatedVehicle = this.mergeVehicle(
                existingVehicle,
                normalizedData,
            );
            const vehicle = this.vehicleRepository.update(id, updatedVehicle);

            if (!vehicle) {
                throw new Error("Veículo não encontrado.");
            }

            return vehicle;
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error("Não foi possível atualizar o veículo.", {
                    cause: error,
                });
            }

            throw error;
        }
    }

    delete(id: string): void {
        if (!id.trim()) {
            throw new Error("O identificador do veículo é obrigatório.");
        }

        try {
            const deleted = this.vehicleRepository.delete(id);

            if (!deleted) {
                throw new Error("Veículo não encontrado.");
            }
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error(
                    "Não foi possível remover o veículo. Verifique se há ordens de serviço vinculadas.",
                    { cause: error },
                );
            }

            throw error;
        }
    }

    private validateVehicleData(data: CreateVehicleDTO): void {
        if (
            !data.ownerId.trim() ||
            !data.brand.trim() ||
            !data.model.trim() ||
            !Number.isInteger(data.year)
        ) {
            throw new Error("Os dados obrigatórios do veículo são inválidos.");
        }

        if (!isValidMercosulPlate(data.plate)) {
            throw new Error("A placa deve seguir o padrão Mercosul AAA-1A11.");
        }

        if (data.type === VehicleType.CAR) {
            if (
                !Number.isInteger(data.doors) ||
                data.doors <= 0 ||
                !data.transmission.trim()
            ) {
                throw new Error("Os dados do carro são inválidos.");
            }

            return;
        }

        if (
            !Number.isInteger(data.engineCapacity) ||
            data.engineCapacity <= 0 ||
            !data.category.trim()
        ) {
            throw new Error("Os dados da motocicleta são inválidos.");
        }
    }

    private validateUpdateData(
        vehicle: Vehicle,
        data: UpdateVehicleDTO,
    ): void {
        if (
            (data.brand !== undefined && !data.brand.trim()) ||
            (data.model !== undefined && !data.model.trim()) ||
            (data.year !== undefined && !Number.isInteger(data.year))
        ) {
            throw new Error("Os dados informados para atualização são inválidos.");
        }

        if (
            data.plate !== undefined &&
            !isValidMercosulPlate(data.plate)
        ) {
            throw new Error("A placa deve seguir o padrão Mercosul AAA-1A11.");
        }

        if (vehicle.type === VehicleType.CAR) {
            if (
                data.engineCapacity !== undefined ||
                data.category !== undefined
            ) {
                throw new Error(
                    "Os campos de motocicleta não podem ser usados em um carro.",
                );
            }

            if (
                (data.doors !== undefined &&
                    (!Number.isInteger(data.doors) || data.doors <= 0)) ||
                (data.transmission !== undefined &&
                    !data.transmission.trim())
            ) {
                throw new Error("Os dados do carro são inválidos.");
            }

            return;
        }

        if (data.doors !== undefined || data.transmission !== undefined) {
            throw new Error(
                "Os campos de carro não podem ser usados em uma motocicleta.",
            );
        }

        if (
            (data.engineCapacity !== undefined &&
                (!Number.isInteger(data.engineCapacity) ||
                    data.engineCapacity <= 0)) ||
            (data.category !== undefined && !data.category.trim())
        ) {
            throw new Error("Os dados da motocicleta são inválidos.");
        }
    }

    private mergeVehicle(
        vehicle: Vehicle,
        data: UpdateVehicleDTO,
    ): Vehicle {
        const commonFields: VehicleBase = {
            id: vehicle.id,
            ownerId: vehicle.ownerId,
            brand: data.brand ?? vehicle.brand,
            model: data.model ?? vehicle.model,
            year: data.year ?? vehicle.year,
            plate: data.plate ?? vehicle.plate,
            createdAt: vehicle.createdAt,
        };

        if (vehicle.type === VehicleType.CAR) {
            const car: Car = {
                ...commonFields,
                type: VehicleType.CAR,
                doors: data.doors ?? vehicle.doors,
                transmission: data.transmission ?? vehicle.transmission,
            };

            return car;
        }

        const motorcycle: Motorcycle = {
            ...commonFields,
            type: VehicleType.MOTORCYCLE,
            engineCapacity: data.engineCapacity ?? vehicle.engineCapacity,
            category: data.category ?? vehicle.category,
        };

        return motorcycle;
    }
}
