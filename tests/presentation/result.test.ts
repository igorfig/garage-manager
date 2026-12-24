import assert from "node:assert/strict";
import test from "node:test";

import { toResult } from "../../src/presentation/controllers/result.js";

test("retorno da ação vira sucesso com o dado", () => {
    assert.deepEqual(toResult(() => 42), { success: true, data: 42 });
});

test("exceção vira falha com a mensagem do erro", () => {
    assert.deepEqual(
        toResult(() => {
            throw new Error("Cliente não encontrado.");
        }),
        { success: false, message: "Cliente não encontrado." },
    );
});

test("valor lançado que não é Error vira erro inesperado", () => {
    assert.deepEqual(
        toResult(() => {
            throw "falha qualquer";
        }),
        { success: false, message: "Erro inesperado" },
    );
});
