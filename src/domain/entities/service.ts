export interface Service {
  name: string;
  description?: string; // Descrição do serviço
  price: number;
  estimatedDuration?: number; // Tempo estimado do serviço
}
