import { DEMO_ASSETS, normalizeCode, readArray, registerReading, summarize, createScanGuard } from "./inventory-core.mjs";

const $ = id => document.getElementById(id);
const input = $("inputPatrimonio");
const lista = $("listaItens");
const feedback = $("feedbackWMS");
const feedbackTexto = $("feedbackTexto");
const status = $("statusLocal");
const btnCamera = $("btnCamera");
const reader = $("reader");
let inventarioLocal = [];
let ativos = [];
let operador = "";
let writable = false;
let scanner = null;
let scannerAtivo = false;
let iniciando = false;
let feedbackTimer;
const scanGuard = createScanGuard();

function showStatus(message) {
    status.textContent = message;
}

function updateCounters() {
    const sum = summarize(ativos, inventarioLocal);
    for (const [id, value] of Object.entries({
        qtdOk: sum.inventariados, qtdNao: sum.naoEncontrados, qtdPendentes: sum.pendentes,
        totalAtivos: sum.total, inventariados: sum.inventariados, naoEncontrados: sum.naoEncontrados,
    })) $(id).textContent = String(value);
}

function render() {
    lista.replaceChildren();
    for (const item of inventarioLocal.slice(-10).reverse()) {
        if (!item || typeof item !== "object") continue;
        const li = document.createElement("li");
        const code = document.createElement("span");
        const detail = document.createElement("strong");
        code.textContent = String(item.patrimonio ?? "");
        detail.textContent = item.status === "OK" ? "✔ OK" : "❌ NÃO ENCONTRADO";
        li.append(code, detail);
        lista.append(li);
    }
    updateCounters();
}

function showFeedback(ok, message) {
    clearTimeout(feedbackTimer);
    feedback.className = `feedback-wms active ${ok ? "ok" : "error"}`;
    feedbackTexto.textContent = message;
    try { navigator.vibrate?.(ok ? 100 : [150, 50, 150]); } catch { /* opcional */ }
    feedbackTimer = setTimeout(() => {
        feedback.className = "feedback-wms ready";
        feedbackTexto.textContent = "";
    }, ok ? 600 : 900);
}

function persist(next) {
    if (!writable) throw new Error("Armazenamento local indisponível.");
    localStorage.setItem("inventario", JSON.stringify(next));
    inventarioLocal = next;
}

function buscar(raw) {
    try {
        const registro = registerReading(raw, ativos, operador);
        persist([...inventarioLocal, registro]);
        render();
        showFeedback(registro.status === "OK", `${registro.status === "OK" ? "✔ OK" : "❌ NÃO ENCONTRADO"} — ${registro.patrimonio}`);
        showStatus("Leitura salva neste navegador. Nenhuma sincronização remota está configurada.");
        return true;
    } catch (error) {
        showStatus("Não foi possível salvar a leitura. Confira o código e o armazenamento local.");
        showFeedback(false, "LEITURA NÃO SALVA");
        return false;
    }
}

function onScanSuccess(decodedText) {
    if (!scanGuard(decodedText)) return;
    input.value = normalizeCode(decodedText);
    buscar(input.value);
}

async function iniciarScanner() {
    if (scannerAtivo || iniciando || !writable) return;
    if (!globalThis.Html5Qrcode) {
        showStatus("Biblioteca de câmera indisponível. Use a leitura manual.");
        return;
    }
    iniciando = true;
    btnCamera.disabled = true;
    try {
        scanner = new Html5Qrcode("reader");
        await scanner.start(
            { facingMode: "environment" },
            { fps: 10, qrbox: 250 },
            onScanSuccess,
            () => {},
        );
        scannerAtivo = true;
        btnCamera.textContent = "⛔ Parar câmera";
    } catch {
        scanner = null;
        showStatus("Não foi possível abrir a câmera. Confira a permissão e o HTTPS.");
    } finally {
        iniciando = false;
        btnCamera.disabled = !writable;
    }
}

async function pararScanner() {
    if (!scannerAtivo || iniciando) return;
    iniciando = true;
    btnCamera.disabled = true;
    try {
        await scanner.stop();
        scannerAtivo = false;
        try { await scanner.clear(); } catch { /* já interrompido */ }
        scanner = null;
        reader.replaceChildren();
        btnCamera.textContent = "📷 Ativar câmera";
    } catch {
        showStatus("Não foi possível parar a câmera. Tente novamente.");
    } finally {
        iniciando = false;
        btnCamera.disabled = !writable;
    }
}

$("btnBuscar").addEventListener("click", () => {
    if (buscar(input.value)) input.value = "";
    input.focus();
});
input.addEventListener("keydown", event => {
    if (event.key === "Enter") $("btnBuscar").click();
});
btnCamera.addEventListener("click", () => scannerAtivo ? pararScanner() : iniciarScanner());

$("btnExportar").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(inventarioLocal, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `inventario-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showStatus("Exportação local preparada. Guarde o arquivo de acordo com as orientações da empresa.");
});

$("btnLimpar").addEventListener("click", () => {
    if (!writable || !window.confirm("Limpar somente o histórico de leituras deste navegador? Exporte uma cópia antes de confirmar.")) return;
    try {
        persist([]);
        render();
        showStatus("Histórico local limpo. A base de ativos foi preservada.");
    } catch {
        showStatus("Não foi possível limpar o histórico.");
    }
});

try {
    const demo = localStorage.getItem("ativos") === null;
    ativos = readArray(localStorage, "ativos", DEMO_ASSETS);
    inventarioLocal = readArray(localStorage, "inventario");
    operador = localStorage.getItem("usuario_id") ||
        (globalThis.crypto?.randomUUID?.() ?? `local-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    localStorage.setItem("usuario_id", operador);
    writable = true;
    showStatus(demo
        ? "Modo demonstração: base fictícia e armazenamento neste navegador."
        : "Modo local: base deste navegador. Nenhuma sincronização remota está configurada.");
} catch {
    showStatus("Armazenamento local indisponível ou inválido. Os dados originais não foram substituídos.");
    for (const id of ["btnBuscar", "btnCamera", "btnExportar", "btnLimpar", "inputPatrimonio"]) $(id).disabled = true;
}
render();
if (writable) input.focus();
