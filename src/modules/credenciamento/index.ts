// Entrada pública do módulo Credenciamento. Outros módulos importam só daqui (.dependency-cruiser.cjs).
export type { Credenciamento, Participante, Papel } from './domain/credenciamento.js';
export type { Sessao, Participantes, Credenciamentos, Relogio } from './application/portas.js';
export {
  credenciar,
  type PedidoCredenciamento,
  type ResultadoCredenciamento,
} from './application/credenciar.js';
export { cancelar, type ResultadoCancelamento } from './application/cancelar.js';
export { CredenciamentosEmMemoria, ParticipantesEmMemoria } from './adapters/memoria.js';
