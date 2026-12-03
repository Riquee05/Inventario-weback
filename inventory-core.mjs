// Regras locais, sem dependência de rede ou DOM.
export const DEMO_ASSETS = [
    { patrimonio: "PAT0001", status: "Estoque" },
    { patrimonio: "PAT0002", status: "Locado" },
    { patrimonio: "PAT0003", status: "Manutencao" },
];

export function normalizeCode(value) {
    if (typeof value !== "string") return "";
    const code = value.trim().toUpperCase();
    return code.length <= 120 && !/[\x00-\x1f\x7f]/.test(code) ? code : "";
}

export function readArray(storage, key, fallback = []) {
    const value = storage.getItem(key);
    if (value === null) return fallback.map(item => ({ ...item }));
    const result = JSON.parse(value);
    if (!Array.isArray(result)) throw new Error("Dados locais inválidos.");
    return result;
}

export function registerReading(code, assets, operator, now = new Date()) {
    const patrimonio = normalizeCode(code);
    if (!patrimonio) throw new Error("Informe um patrimônio válido (até 120 caracteres).");
    const asset = assets.find(item => item && normalizeCode(item.patrimonio) === patrimonio);
    return {
        usuario: operator,
        patrimonio,
        data: now.toISOString(),
        status: asset ? "OK" : "NAO_ENCONTRADO",
        ...(asset ? { tipo: asset.status } : {}),
    };
}

export function summarize(assets, readings) {
    const known = new Set(assets.map(asset => normalizeCode(asset?.patrimonio)).filter(Boolean));
    const found = new Set();
    const unknown = new Set();
    for (const reading of readings) {
        const code = normalizeCode(reading?.patrimonio);
        if (!code) continue;
        if (reading.status === "OK" && known.has(code)) found.add(code);
        if (reading.status === "NAO_ENCONTRADO" && !known.has(code)) unknown.add(code);
    }
    return { total: known.size, inventariados: found.size, naoEncontrados: unknown.size, pendentes: known.size - found.size };
}

export function createScanGuard(cooldownMs = 800, duplicateMs = 1500) {
    let lastTime = -Infinity;
    const byCode = new Map();
    return (value, now = Date.now()) => {
        const code = normalizeCode(value);
        if (!code || now - lastTime < cooldownMs) return false;
        for (const [oldCode, seen] of byCode) {
            if (now - seen >= duplicateMs) byCode.delete(oldCode);
        }
        if (byCode.has(code)) return false;
        lastTime = now;
        byCode.set(code, now);
        return true;
    };
}
