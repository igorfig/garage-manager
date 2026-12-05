export interface WorkOrder {
  vehicleId: string;
  mechanicId: string;
  description: string; // Descrição da ordem de serviço
  services?: string[]; // Serviçoes que serão executados
}
