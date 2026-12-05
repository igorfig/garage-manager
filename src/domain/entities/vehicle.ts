export abstract class Vehicle {
  constructor(
    readonly id: string,
    public ownerId: string, //Identificador do proprietário
    public brand: string, // Fabricante
    public model: string, // Modelo do veículo
    public year: number, // Ano de fabricação
    public plate: string, // Placa do veículo
  ) {}

  abstract getVehicleType(): string;

  getDescription() {
    return `${this.brand}, ${this.model}, ${this.year}`;
  }
}
