const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { JSDOM } = require("jsdom");
const dom = new JSDOM(fs.readFileSync(path.join(__dirname, "index.html"), "utf8"), { runScripts: "outside-only", pretendToBeVisual: true, url: "https://numerical.test" });
const w = dom.window, $ = (id) => w.document.getElementById(id), errors = [];
w.addEventListener("error", (event) => errors.push(event.error));
w.matchMedia = () => ({ matches: false, addEventListener() {} }); w.scrollTo = () => {}; w.alert = () => {};
w.HTMLCanvasElement.prototype.getContext = function () { return { canvas: this, fillRect() {}, drawImage() {} }; };
w.HTMLCanvasElement.prototype.toDataURL = () => "data:image/png;base64,AAAA";
w.Chart = function (context, config) { this.canvas = context.canvas; this.data = config.data; this.options = config.options; this.update = () => {}; this.stop = () => {}; };
let workbook = null;
w.XLSX = { utils: { book_new: () => ({}), aoa_to_sheet: (values) => values, book_append_sheet: (book, sheet, name) => { book[name] = sheet; } }, writeFile: (book) => { workbook = book; } };
for (const file of ["theme.js", "curriculum-math.js", "curriculum-ui.js", "app.js", "workbench.js", "report.js"]) {
  new vm.Script(fs.readFileSync(path.join(__dirname, file), "utf8"), { filename: file }).runInContext(dom.getInternalVMContext(), { timeout: 5000 });
}
const lab = w.NumericalLab;
let count = 0;
function test(name, fn) { fn(); count++; console.log("OK   " + name); }
const near = (a, b, tolerance = 1e-8) => assert(Math.abs(a - b) < tolerance, `${a} != ${b}`);
function set(values) { for (const [id, value] of Object.entries(values)) $(id).value = String(value); }
function run(method, values = {}) { set(values); w.runMethod(method); return lab.state(); }

test("Los quince métodos están presentes en la navegación", () => assert.equal(w.document.querySelectorAll(".method-btn").length, 15));
test("Euler funciona sin usar el archivo cargado ni su unidad", () => {
  const s = run("euler"); assert(s.valid); near(s.primary.value, 1.1 ** 10); assert.equal(s.primary.unit, "");
  assert(w.document.querySelector(".data-section").hidden); assert($("rawTableCard").hidden); assert(!$("stepPanel").hidden);
});
test("La gráfica y las tablas incluyen la condición inicial y todos los pasos", () => {
  const report = lab.report(); assert.equal(report.data.length, 12); assert.equal(report.calculations.length, 11);
  near(report.data[1][0], 0); near(report.data[1][1], 1); assert.equal(lab.state().chart.data.datasets.find((s) => s.id === "approximation").data.length, 11);
});
test("La comparación Euler y RK4 utiliza el mismo PVI", () => {
  $("comparePanel").open = true; w.LabWorkbench.onResult(); $("compareMethod").value = "rk4"; $("compareMethod").dispatchEvent(new w.Event("change"));
  const a = lab.compare("euler"), b = lab.compare("rk4"); assert(b.value > a.value); assert(Math.abs(b.value - Math.E) < 3e-6);
  assert($("comparisonResult").textContent.includes("Runge"));
});
test("El oscilador del profesor carga las dos ecuaciones y las condiciones correctas", () => {
  $("odeExample").value = "oscillator"; $("loadOdeExample").click();
  assert.equal($("odeF").value, "z"); assert.equal($("odeG").value, "-4*y");
  near(lab.state().primary.value, 0.48); assert.equal(lab.state().iterations[1].z, -0.4);
  assert(lab.state().chart.options.scales.y2.title.text.includes("z(x)"));
});
test("El recorrido de pasos EDO no muestra residuos de raíces", () => {
  $("stepPanel").open = true; $("stepPanel").dispatchEvent(new w.Event("toggle"));
  assert($("iterationDescription").textContent.includes("Paso 1")); assert(!$("iterationDescription").textContent.includes("Residuo"));
  assert(lab.state().chart.data.datasets.some((s) => s.id === "tool-step-line"));
  $("nextIteration").click(); assert($("iterationDescription").textContent.includes("z = -0.4"));
});
test("RK4 conserva el lienzo y actualiza las soluciones de un sistema", () => {
  const chart = lab.state().chart; run("rk4"); assert.equal(lab.state().chart, chart);
  assert(Math.abs(lab.state().primary.value - 0.5 * Math.cos(0.4)) < 4e-6);
  assert($("methodTable").textContent.includes("k₄ z"));
});
test("El ejemplo RLC expone carga y corriente sin inventar unidades del archivo", () => {
  $("odeExample").value = "rlc"; $("loadOdeExample").click(); assert(lab.state().valid);
  assert(Math.abs(lab.state().primary.value - 6 * (1 - Math.exp(-0.1) * (Math.cos(0.1) + Math.sin(0.1)))) < 1e-6);
  assert(lab.state().primary.context.includes("z(")); assert.equal(lab.state().primary.unit, "");
});
test("Los experimentos EDO restauran ecuaciones, sistema y paso", () => {
  const saved = lab.capture(); run("lagrange"); lab.restore(saved);
  assert.equal(lab.state().method, "rk4"); assert.equal($("odeG").value, "12-2*z-2*y"); assert.equal($("odeH").value, "0.05"); assert(lab.state().valid);
});
test("Las exportaciones EDO contienen sus datos y parámetros reales", () => {
  w.downloadResultsExcel(); assert(workbook.Resumen.some((r) => r[0].includes("z′") && r[1] === "12-2*z-2*y"));
  assert.equal(workbook.Datos[0][1], "y(x)");
  const html = w.LabReport.build().html; assert(html.includes("Problema de valor inicial")); assert(!html.includes("Tiempo (s)</th><th>Voltaje"));
});
test("Una ecuación inválida bloquea cálculo, exportación y guardado", () => {
  run("rk4", { odeF: "window.alert(1)" }); assert(!lab.state().valid); assert($("odeF").hasAttribute("aria-invalid"));
  assert($("downloadReport").disabled); assert($("saveExperiment").disabled); assert.throws(() => lab.capture());
});
test("Una pendiente infinita no deja el resultado anterior como válido", () => {
  run("rk4", { odeSystem: "scalar", odeF: "1/(x-0.5)", odeX0: 0, odeY0: 0, odeEnd: 1, odeH: 1, odeExact: "" });
  assert(!lab.state().valid); assert.equal(lab.state().primary.value, null); assert($("methodSummary").textContent.includes("no finita"));
});
test("Los errores de paso son recuperables y señalan el campo", () => {
  run("euler", { odeF: "y", odeH: 0 }); assert($("odeH").hasAttribute("aria-invalid"));
  lab.update("odeH", "0.3"); assert(lab.state().valid); assert($("methodSummary").textContent.includes("acortó"));
});
test("Simpson 1/3 genera la tabla del ejercicio de corriente del PDF", () => {
  run("simpson13", { integrationSource: "funcion", integrandExpr: "4*x*exp(-x^2)", integrationA: 0, integrationB: 1.5, integrationN: 6, integralReference: 2 * (1 - Math.exp(-2.25)) });
  assert(lab.state().valid); assert(Math.abs(lab.state().primary.value - 2 * (1 - Math.exp(-2.25))) < 0.003);
  assert.equal(lab.report().data.length, 8); assert($("methodSummary").textContent.includes("Error relativo"));
});
test("Simpson 3/8 se compara con la misma función y n", () => {
  const a = lab.compare("simpson13"), b = lab.compare("simpson38"); assert(Number.isFinite(b.value)); assert.notEqual(a.value, b.value);
  near(a.exact, b.exact); run("simpson38"); assert(lab.state().valid);
  assert.deepEqual(Array.from(lab.report().calculations.slice(1), (row) => row[3]), [1, 3, 3, 2, 3, 3, 1]);
});
test("El error relativo se omite correctamente si la referencia es cero", () => {
  run("simpson38", { integrandExpr: "x", integrationA: -1, integrationB: 1, integralReference: 0 });
  near(lab.state().primary.value, 0); assert($("methodSummary").textContent.includes("referencia cero"));
});
test("No se cambia silenciosamente n para que Simpson funcione", () => {
  run("simpson38", { integrationN: 4 }); assert(!lab.state().valid); assert.equal($("integrationN").value, "4");
  assert($("integrationN").hasAttribute("aria-invalid"));
});
test("Las reglas estrictas rechazan datos irregulares y trapecio los conserva", () => {
  set({ integrationSource: "datos", integralReference: "" });
  w.processRawRows([["x", "y"], [0, 0], [0.1, 0.01], [0.7, 0.49], [1, 1]], { resetColumns: true, analytic: null, source: "Datos irregulares" });
  run("simpson13"); assert(!lab.state().valid); assert($("paramWarn").textContent.includes("equiespaciados"));
  run("trapecio"); assert(lab.state().valid); near(lab.state().primary.value, 0.374);
  assert(!w.document.querySelector(".data-section").hidden);
});
test("Los límites invertidos cambian el signo de una integral de función", () => {
  run("simpson38", { integrationSource: "funcion", integrationA: 1, integrationB: 0, integrationN: 6, integrandExpr: "x^2", integralReference: "" });
  assert(lab.state().valid); near(lab.state().primary.value, -1 / 3);
});
test("Los experimentos de integración conservan función, n y referencia", () => {
  const saved = lab.capture(); run("euler"); lab.restore(saved); assert(lab.state().valid); assert.equal($("integrationB").value, "0"); near(lab.state().primary.value, -1 / 3);
});
test("Se restauran los experimentos antiguos sin los campos del temario", () => {
  run("trapecio", { integrationSource: "datos" }); const saved = lab.capture();
  for (const id of w.LabCurriculumUI.ids) delete saved.params[id];
  lab.restore(saved); assert(lab.state().valid); assert.equal($("integrationSource").value, "datos");
});
test("Un cambio de tema conserva el valor y la instancia de gráfica", () => {
  const value = lab.state().primary.value, chart = lab.state().chart;
  $("themeToggle").click(); assert.equal(lab.state().chart, chart); assert.equal(lab.state().primary.value, value);
});
test("El ejemplo de caudal del PDF distingue Trapecio y Simpson 1/3", () => {
  $("demoSelect").value = "course_flow"; w.loadDemoCircuitData();
  assert(lab.state().valid); near(lab.state().primary.value, 4 / 3);
  near(lab.compare("trapecio").value, 1.3125);
  assert.throws(() => lab.compare("simpson38"), /múltiplo/);
});
test("El ejemplo de corriente del PDF incluye siete muestras y su referencia", () => {
  $("demoSelect").value = "course_current"; w.loadDemoCircuitData();
  assert(lab.state().valid); near(lab.compare("simpson38").exact, 2 * (1 - Math.exp(-2.25)));
  assert.equal(lab.state().xs.length, 7); assert.equal($("integrationSource").value, "datos");
});
test("Los datos ruidosos de compresión conservan los resultados de las tres reglas", () => {
  $("demoSelect").value = "course_compression"; w.loadDemoCircuitData();
  assert(lab.state().valid); near(lab.compare("trapecio").value, 418.3125);
  near(lab.compare("simpson13").value, 416.7083333333333); near(lab.state().primary.value, 417.009375);
  assert.equal(lab.compare("simpson38").exact, null); assert.equal(lab.state().primary.unit, "kPa·L");
});
test("La navegación vuelve a mostrar datos y los once métodos previos funcionan", () => {
  $("demoSelect").value = "rc_carga"; w.loadDemoCircuitData();
  for (const method of ["lagrange", "newton_dd", "matricial", "splines", "derivadas", "trapecio", "simpson", "grafico", "biseccion", "newton_raphson", "secante"]) {
    run(method); assert(lab.state().valid, method); assert(Number.isFinite(lab.state().primary.value), method);
  }
  assert(!w.document.querySelector(".data-section").hidden); assert(!$("rawTableCard").hidden);
});
assert.deepEqual(errors, []);
console.log(`\n${count} comprobaciones de integración del temario correctas.`);
dom.window.close();
