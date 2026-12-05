import type { Vehicle } from "./vehicle.js";

export interface Car extends Vehicle {
  doors: number; // Quantidade de portas
  transmission: string; // Tipo de transmissão
}
