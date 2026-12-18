/** Minúsculas, sem acento e sem espaços nas pontas: a forma usada para comparar nomes. */
export const normalizar = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/** Só os dígitos (CPF digitado com ou sem pontuação). */
export const digitos = (s: string): string => s.replace(/\D/g, '');
