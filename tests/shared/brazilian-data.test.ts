import assert from "node:assert/strict";
import test from "node:test";

import {
    canAppendBrazilianPhoneDigit,
    canAppendMercosulPlateCharacter,
    formatBrazilianPhone,
    formatMercosulPlate,
    isValidBrazilianPhone,
    isValidMercosulPlate,
    maskBrazilianPhone,
    maskMercosulPlate,
    normalizeBrazilianPhone,
    normalizeMercosulPlate,
} from "../../src/shared/utils/brazilian-data.js";

test("mascara e normaliza telefone brasileiro", () => {
    assert.equal(maskBrazilianPhone("31999999999"), "(31) 9 9999-9999");
    assert.equal(
        normalizeBrazilianPhone("(31) 9 9999-9999"),
        "31999999999",
    );
    assert.equal(isValidBrazilianPhone("(31) 9 9999-9999"), true);
    assert.equal(isValidBrazilianPhone("(31) 3333-4444"), false);
    assert.equal(formatBrazilianPhone("31999999999"), "(31) 9 9999-9999");
    assert.equal(formatBrazilianPhone("1199999999"), "1199999999");
    assert.equal(canAppendBrazilianPhoneDigit("31", "9"), true);
    assert.equal(canAppendBrazilianPhoneDigit("31", "8"), false);
});

test("mascara e normaliza placa Mercosul", () => {
    assert.equal(maskMercosulPlate("abc1a11"), "ABC-1A11");
    assert.equal(normalizeMercosulPlate("abc-1a11"), "ABC1A11");
    assert.equal(isValidMercosulPlate("abc-1a11"), true);
    assert.equal(isValidMercosulPlate("ABC1234"), false);
    assert.equal(formatMercosulPlate("ABC1A11"), "ABC-1A11");
    assert.equal(formatMercosulPlate("ABC1234"), "ABC1234");
    assert.equal(canAppendMercosulPlateCharacter("ABC", "1"), true);
    assert.equal(canAppendMercosulPlateCharacter("ABC", "A"), false);
});
