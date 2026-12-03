import test from "node:test";
import assert from "node:assert/strict";

test("interface de leitura preserva contagem, histórico e confirmação de limpeza", async () => {
    class Element {
        constructor() { this.children = []; this.listeners = {}; this.textContent = ""; this.value = ""; this.disabled = false; }
        addEventListener(name, fn) { this.listeners[name] = fn; }
        click() { this.listeners.click?.(); }
        append(...items) { this.children.push(...items); }
        replaceChildren(...items) { this.children = items; }
        focus() {}
    }
    const ids = ["inputPatrimonio", "listaItens", "feedbackWMS", "feedbackTexto", "statusLocal",
        "btnCamera", "reader", "qtdOk", "qtdNao", "qtdPendentes", "totalAtivos", "inventariados",
        "naoEncontrados", "btnBuscar", "btnExportar", "btnLimpar"];
    const elements = Object.fromEntries(ids.map(id => [id,new Element()]));
    const storage = new Map();
    globalThis.document = { getElementById: id => elements[id], createElement: () => new Element() };
    globalThis.localStorage = {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, value),
    };
    globalThis.window = { confirm: () => false };
    await import("./app.js");
    assert.match(elements.statusLocal.textContent,/demonstração/);
    for (const code of ["PAT0001","PAT0001","<b>teste</b>"]) {
        elements.inputPatrimonio.value = code;
        elements.btnBuscar.click();
    }
    assert.equal(elements.qtdOk.textContent,"1");
    assert.equal(elements.qtdNao.textContent,"1");
    assert.equal(elements.qtdPendentes.textContent,"2");
    assert.equal(JSON.parse(storage.get("inventario")).length,3);
    assert.equal(elements.listaItens.children[0].children[0].textContent,"<B>TESTE</B>");
    elements.btnLimpar.click();
    assert.equal(JSON.parse(storage.get("inventario")).length,3);
    globalThis.window.confirm = () => true;
    elements.btnLimpar.click();
    assert.equal(JSON.parse(storage.get("inventario")).length,0);
    assert.equal(elements.qtdPendentes.textContent,"3");
    await elements.btnCamera.listeners.click();
    assert.match(elements.statusLocal.textContent,/Biblioteca de câmera indisponível/);
});
