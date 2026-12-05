import type { Vehicle } from "./vehicle.js";

export interface Motorcycle extends Vehicle {
  engineCapacity: number; // Cilindrada do motor
  category: string; // Categoria da motocicleta
}
