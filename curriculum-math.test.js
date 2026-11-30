const assert = require("node:assert/strict");
const M = require("./curriculum-math.js");
let count = 0;
function test(name, fn) { fn(); count++; console.log("OK   " + name); }
const near = (a, b, tol = 1e-11) => assert(Math.abs(a - b) <= tol, `${a} != ${b}`);
test("Las potencias respetan asociación y precedencia matemática", () => {
  near(M.expression("-x^2")(3), -9); near(M.expression("2^-2")(), 0.25); near(M.expression("2^3^2")(), 512);
  near(M.expression("4*t*exp(-t^2)")(1.5), 6 * Math.exp(-2.25));
});
test("Las expresiones admiten funciones, notación científica y variables de sistemas", () => {
  near(M.expression("SIN(pi/2)+ln(e)+1e-3")(), 2.001);
  near(M.expression("x+2*y-z", ["x", "y", "z"])(1, 3, 2), 5);
});
for (const source of ["window", "Math.sin(x)", "x.constructor", "x=1", "(()=>1)()", "alert(x)", "[1]", "x;y", "sin(x,y)", "", "2x", "x+", "z"]) {
  test("Se rechaza la expresión ajena al lenguaje: " + JSON.stringify(source), () => assert.throws(() => M.expression(source)));
}
for (const method of ["trapecio", "simpson13", "simpson38"]) {
  test(method + " integra constantes y rectas con orientación y escala", () => {
    for (const [a, b] of [[-2, 3], [3, -2], [10, 12]]) {
      const d = M.sample((x) => 2 * x + 3, a, b, 12);
      near(M.quadrature(method, d.xs, d.ys).value, b * b + 3 * b - (a * a + 3 * a));
    }
  });
}
for (const method of ["simpson13", "simpson38"]) {
  test(method + " es exacto en cúbicas sobre malla uniforme", () => {
    const d = M.sample((x) => x ** 3 - 2 * x + 1, -1, 2, 12);
    near(M.quadrature(method, d.xs, d.ys).value, 3.75);
  });
  test(method + " rechaza una malla irregular sin transformarla", () => assert.throws(() => M.quadrature(method, [0, 0.2, 0.7, 1], [0, 1, 2, 3]), /equiespaciados/));
}
test("Simpson 1/3 exige n par", () => assert.throws(() => M.quadrature("simpson13", [0, 1, 2, 3], [0, 1, 4, 9]), /par/));
test("Simpson 3/8 exige n múltiplo de tres", () => assert.throws(() => M.quadrature("simpson38", [0, 1, 2], [0, 1, 4]), /múltiplo/));
test("Trapecio distingue puntos de intervalos", () => near(M.quadrature("trapecio", [0, 2], [1, 3]).value, 4));
test("Se rechazan valores no finitos y nodos repetidos", () => {
  assert.throws(() => M.quadrature("trapecio", [0, 0], [1, 1]));
  assert.throws(() => M.sample((x) => 1 / x, 0, 1, 6));
  assert.throws(() => M.quadrature("simpson13", [0, 1, 2], [0, Infinity, 2]));
});
test("Los aportes ponderados suman la integral y los extremos tienen peso uno", () => {
  const d = M.sample((x) => x ** 2, 0, 2, 6), r = M.quadrature("simpson38", d.xs, d.ys);
  near(r.rows.reduce((s, row) => s + row[4], 0), r.value);
  assert.deepEqual(r.rows.map((row) => row[3]), [1, 3, 3, 2, 3, 3, 1]);
});
const expOptions = (h) => ({ f: (x, y) => y, x0: 0, y0: 1, end: 1, h });
test("Euler reproduce una recurrencia manual", () => {
  const r = M.ode("euler", expOptions(0.5)); near(r.value, 2.25); assert.equal(r.steps.length, 2);
});
test("RK4 reproduce sus cuatro pendientes en un paso", () => {
  const r = M.ode("rk4", { ...expOptions(1), end: 1 });
  near(r.value, 65 / 24); assert.deepEqual([r.steps[0].k1[0], r.steps[0].k2[0], r.steps[0].k3[0], r.steps[0].k4[0]], [1, 1.5, 1.75, 2.75]);
});
test("La convergencia de Euler tiene el orden global esperado", () => {
  const e1 = Math.abs(M.ode("euler", expOptions(0.1)).value - Math.E), e2 = Math.abs(M.ode("euler", expOptions(0.05)).value - Math.E);
  assert(e1 / e2 > 1.8 && e1 / e2 < 2.1);
});
test("La convergencia de RK4 tiene el orden global esperado", () => {
  const e1 = Math.abs(M.ode("rk4", expOptions(0.2)).value - Math.E), e2 = Math.abs(M.ode("rk4", expOptions(0.1)).value - Math.E);
  assert(e1 / e2 > 14 && e1 / e2 < 17);
});
test("RK4 evalúa x e y en cada etapa", () => near(M.ode("rk4", { f: (x, y) => x + y, x0: 0, y0: 1, end: 1, h: 0.01 }).value, 2 * Math.E - 2, 5e-10));
test("Euler actualiza las componentes simultáneamente en el oscilador del PDF", () => {
  const r = M.ode("euler", { f: (x, y, z) => z, g: (x, y) => -4 * y, x0: 0, y0: 0.5, z0: 0, end: 0.2, h: 0.1 });
  near(r.value, 0.48); near(r.z, -0.4);
});
test("RK4 resuelve el oscilador del PDF sin actualizar etapas por separado", () => {
  const r = M.ode("rk4", { f: (x, y, z) => z, g: (x, y) => -4 * y, x0: 0, y0: 0.5, z0: 0, end: 0.2, h: 0.01 });
  near(r.value, 0.5 * Math.cos(0.4), 2e-9); near(r.z, -Math.sin(0.4), 2e-9);
});
test("RK4 resuelve carga y corriente del RLC del PDF", () => {
  const r = M.ode("rk4", { f: (x, y, z) => z, g: (x, y, z) => 12 - 2 * z - 2 * y, x0: 0, y0: 0, z0: 0, end: 0.1, h: 0.005 });
  near(r.value, 6 * (1 - Math.exp(-0.1) * (Math.cos(0.1) + Math.sin(0.1))), 1e-9);
  near(r.z, 12 * Math.exp(-0.1) * Math.sin(0.1), 1e-9);
});
test("El último paso llega exactamente al final y se identifica como reducido", () => {
  const r = M.ode("rk4", expOptions(0.3)); assert.equal(r.points.at(-1).x, 1); near(r.steps.at(-1).h, 0.1); assert(r.shortened);
});
test("No se añade un paso residual por redondeo", () => {
  const r = M.ode("euler", { ...expOptions(0.1), end: 0.3 }); assert.equal(r.steps.length, 3); assert(!r.shortened);
});
test("Se integra hacia atrás con la dirección correcta", () => near(M.ode("rk4", { f: (x, y) => y, x0: 1, y0: Math.E, end: 0, h: 0.01 }).value, 1, 1e-9));
test("No se oculta la inestabilidad de Euler con un paso grande", () => {
  const r = M.ode("euler", { f: (x, y) => -10 * y, x0: 0, y0: 1, end: 2, h: 0.5 }); assert.equal(r.value, 256);
});
test("RK4 rechaza una singularidad en una etapa intermedia", () => assert.throws(() => M.ode("rk4", { f: (x) => 1 / (x - 0.5), x0: 0, y0: 0, end: 1, h: 1 }), /no finita/));
test("La validación evita pasos nulos, excesivos e irrepresentables", () => {
  assert.throws(() => M.ode("euler", expOptions(0)));
  assert.throws(() => M.ode("euler", { ...expOptions(1e-10), maxSteps: 2000 }), /supera/);
  assert.throws(() => M.ode("euler", { f: () => 1, x0: 1e16, y0: 0, end: 1e16 + 10, h: 0.1 }), /representar/);
});
console.log(`\n${count} comprobaciones del motor del temario correctas.`);
