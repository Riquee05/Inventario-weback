import test from "node:test";
import assert from "node:assert/strict";
import { DEMO_ASSETS, normalizeCode, readArray, registerReading, summarize, createScanGuard } from "./inventory-core.mjs";

const operator = "demo";
const time = new Date("2026-01-01T12:00:00Z");
const read = code => registerReading(code, DEMO_ASSETS, operator, time);

test("normaliza o código informado", () => {
    assert.equal(normalizeCode(" pat0001 "), "PAT0001");
    assert.equal(normalizeCode(null), "");
    assert.equal(normalizeCode("a".repeat(121)), "");
    assert.equal(normalizeCode("a\n b"), "");
});
test("registra ativo conhecido", () => {
    assert.equal(read(" pat0001 ").status, "OK");
    assert.equal(read("PAT0001").data, "2026-01-01T12:00:00.000Z");
});
test("registra desconhecido sem alterar a base", () => {
    assert.equal(read("INEXISTENTE").status, "NAO_ENCONTRADO");
    assert.equal(DEMO_ASSETS.length, 3);
});
test("rejeita leitura vazia", () => assert.throws(() => read(" ")));
test("conta patrimônios únicos, sem pendências negativas", () => {
    assert.deepEqual(summarize(DEMO_ASSETS, [read("PAT0001"), read("PAT0001"), read("X"), read("X")]), {
        total: 3, inventariados: 1, naoEncontrados: 1, pendentes: 2,
    });
});
test("ignora registros inconsistentes e base duplicada", () => {
    assert.equal(summarize([...DEMO_ASSETS, DEMO_ASSETS[0]], [null, {patrimonio:"X",status:"OK"}]).total, 3);
    assert.equal(summarize(DEMO_ASSETS, [null, {patrimonio:"X",status:"OK"}]).inventariados, 0);
});
test("scanner limita leituras repetidas mesmo alternando códigos", () => {
    const guard = createScanGuard();
    assert.equal(guard("PAT0001",0), true);
    assert.equal(guard("PAT0002",300), false);
    assert.equal(guard("PAT0002",800), true);
    assert.equal(guard("PAT0001",1200), false);
    assert.equal(guard("PAT0001",1600), true);
});
test("leitura local inválida não é substituída silenciosamente", () => {
    assert.throws(() => readArray({getItem:()=>"{invalid"},"inventario"));
    assert.throws(() => readArray({getItem:()=> "{}"},"inventario"));
});
test("fallback de demonstração gera cópia independente", () => {
    const copy = readArray({getItem:()=>null},"ativos",DEMO_ASSETS);
    copy[0].patrimonio = "ALTERADO";
    assert.equal(DEMO_ASSETS[0].patrimonio, "PAT0001");
});
