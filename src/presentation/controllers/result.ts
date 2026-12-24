/**
 * Contrato de resposta dos controllers para a apresentação: ou a operação
 * deu certo e traz o dado, ou falhou e traz a mensagem para mostrar.
 * Definido uma única vez aqui; antes cada controller redeclarava o tipo
 * e repetia o mesmo try/catch em todos os métodos.
 */
export type Result<T> =
    | { success: true; data: T }
    | { success: false; message: string };

/**
 * Executa a ação e traduz o resultado: retorno vira sucesso, exceção
 * vira falha com a mensagem do erro. É a única tradução de erro dos
 * controllers; mudar esse comportamento agora é mudar um lugar só.
 */
export function toResult<T>(action: () => T): Result<T> {
    try {
        return { success: true, data: action() };
    } catch (error) {
        return {
            success: false,
            message:
                error instanceof Error ? error.message : "Erro inesperado",
        };
    }
}
