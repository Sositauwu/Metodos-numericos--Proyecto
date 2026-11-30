/* Numerical routines for the course handouts. No DOM or external dependencies. */
((root) => {
  "use strict";
  const functions = { sin: Math.sin, sen: Math.sin, cos: Math.cos, tan: Math.tan,
    asin: Math.asin, acos: Math.acos, atan: Math.atan, sinh: Math.sinh,
    cosh: Math.cosh, tanh: Math.tanh, exp: Math.exp, ln: Math.log,
    log: Math.log10, sqrt: Math.sqrt, abs: Math.abs };
  function expression(source, variables = ["x"]) {
    const input = String(source).trim().toLowerCase();
    if (!input || input.length > 1000) throw new Error("Escribe una expresión de hasta 1000 caracteres.");
    const tokens = []; let offset = 0;
    const pattern = /\s+|(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[a-z_]\w*|\*\*|[-+*/^(),]/y;
    while (offset < input.length) {
      pattern.lastIndex = offset;
      const match = pattern.exec(input);
      if (!match) throw new Error("Carácter no permitido en la posición " + (offset + 1) + ".");
      offset = pattern.lastIndex;
      if (match[0].trim()) tokens.push(match[0]);
    }
    if (tokens.length > 500) throw new Error("La expresión es demasiado extensa.");
    let cursor = 0, depth = 0;
    const take = () => tokens[cursor++];
    function primary() {
      if (++depth > 64) throw new Error("Reduce los paréntesis anidados de la expresión.");
      const token = take(); let node;
      if (token === "(") {
        node = add();
        if (take() !== ")") throw new Error("Falta cerrar un paréntesis.");
      } else if (token && /^(?:\d|\.)/.test(token)) {
        const value = Number(token);
        if (!Number.isFinite(value)) throw new Error("La expresión contiene un número fuera de rango.");
        node = () => value;
      } else if (token === "pi" || token === "e") {
        const value = token === "pi" ? Math.PI : Math.E; node = () => value;
      } else if (variables.includes(token) || token === "t" && variables.includes("x")) {
        const index = variables.indexOf(token === "t" ? "x" : token); node = (args) => args[index];
      } else if (Object.hasOwn(functions, token || "")) {
        if (take() !== "(") throw new Error("Usa paréntesis después de " + token + ".");
        const inner = add();
        if (take() !== ")") throw new Error(token + " admite un argumento entre paréntesis.");
        node = (args) => functions[token](inner(args));
      } else throw new Error('Símbolo no reconocido: "' + (token || "fin de expresión") + '".');
      depth--; return node;
    }
    function power() {
      const left = primary();
      if (["^", "**"].includes(tokens[cursor])) { take(); const right = unary(); return (args) => left(args) ** right(args); }
      return left;
    }
    function unary() {
      if (tokens[cursor] === "+") { take(); return unary(); }
      if (tokens[cursor] === "-") { take(); const inner = unary(); return (args) => -inner(args); }
      return power();
    }
    function multiply() {
      let left = unary();
      while (["*", "/"].includes(tokens[cursor])) {
        const op = take(), a = left, b = unary();
        left = op === "*" ? (args) => a(args) * b(args) : (args) => a(args) / b(args);
      }
      return left;
    }
    function add() {
      let left = multiply();
      while (["+", "-"].includes(tokens[cursor])) {
        const op = take(), a = left, b = multiply();
        left = op === "+" ? (args) => a(args) + b(args) : (args) => a(args) - b(args);
      }
      return left;
    }
    const tree = add();
    if (cursor !== tokens.length) throw new Error("Revisa los operadores y usa * para multiplicar.");
    return (...args) => tree(args);
  }
  function quadrature(method, xs, ys) {
    if (!Array.isArray(xs) || !Array.isArray(ys) || xs.length !== ys.length || xs.length < 2 || xs.length > 20001 || !xs.every(Number.isFinite) || !ys.every(Number.isFinite))
      throw new Error("Se necesitan entre 2 y 20001 pares numéricos finitos.");
    if (!["trapecio", "simpson13", "simpson38"].includes(method)) throw new Error("Regla de integración desconocida.");
    const n = xs.length - 1, h = (xs.at(-1) - xs[0]) / n;
    if (!Number.isFinite(h) || h === 0) throw new Error("El intervalo debe tener longitud distinta de cero.");
    const tolerance = Math.abs(h) * 1e-8 + 8 * Number.EPSILON * Math.max(...xs.map(Math.abs));
    for (let i = 1; i <= n; i++) {
      const delta = xs[i] - xs[i - 1];
      if (Math.sign(delta) !== Math.sign(h) || Math.abs(delta - h) > tolerance)
        throw new Error("Esta regla compuesta requiere puntos equiespaciados. Ajusta la malla o usa el trapecio sobre los datos.");
    }
    if (method === "simpson13" && n % 2) throw new Error("Simpson 1/3 necesita un número par de subintervalos (n = puntos − 1).");
    if (method === "simpson38" && n % 3) throw new Error("Simpson 3/8 necesita un número de subintervalos múltiplo de 3 (n = puntos − 1).");
    const factor = method === "trapecio" ? h / 2 : method === "simpson13" ? h / 3 : 3 * h / 8;
    let sum = 0, compensation = 0;
    const rows = xs.map((x, i) => {
      const weight = i === 0 || i === n ? 1 : method === "trapecio" ? 2 : method === "simpson13" ? i % 2 ? 4 : 2 : i % 3 ? 3 : 2;
      const contribution = factor * weight * ys[i];
      const corrected = contribution - compensation, next = sum + corrected;
      compensation = (next - sum) - corrected; sum = next;
      if (!Number.isFinite(contribution) || !Number.isFinite(sum)) throw new Error("La suma excede el rango numérico. Revisa la función y el intervalo.");
      return [i, x, ys[i], weight, contribution];
    });
    return { value: sum, n, h, factor, rows };
  }
  function sample(fn, a, b, n) {
    if (![a, b].every(Number.isFinite) || !Number.isFinite(b - a) || a === b) throw new Error("Usa dos límites finitos distintos.");
    if (!Number.isInteger(n) || n < 1 || n > 20000) throw new Error("Usa entre 1 y 20000 subintervalos.");
    const xs = Array.from({ length: n + 1 }, (_, i) => i === n ? b : a + (b - a) * i / n);
    const ys = xs.map((x) => { const y = fn(x); if (!Number.isFinite(y)) throw new Error("La función no es finita en x = " + x + "."); return y; });
    return { xs, ys };
  }
  function ode(method, { f, g = null, x0, y0, z0 = 0, end, h, maxSteps = 20000 }) {
    if (!["euler", "rk4"].includes(method)) throw new Error("Método de EDO desconocido.");
    if (typeof f !== "function" || g !== null && typeof g !== "function") throw new Error("Define las funciones del problema.");
    if (![x0, y0, z0, end, h, end - x0].every(Number.isFinite) || h <= 0 || x0 === end) throw new Error("Usa valores finitos, un paso positivo y un final distinto del inicio.");
    const span = Math.abs(end - x0), ratio = span / h, nearest = Math.round(ratio);
    const count = Math.abs(ratio - nearest) <= 32 * Number.EPSILON * Math.max(1, ratio) ? Math.max(1, nearest) : Math.ceil(ratio);
    if (!Number.isFinite(count) || count > maxSteps) throw new Error("El cálculo supera " + maxSteps + " pasos. Aumenta h o reduce el intervalo.");
    const direction = Math.sign(end - x0), points = [{ x: x0, y: y0, z: g ? z0 : null }], steps = [];
    const slope = (x, u) => {
      const values = g ? [f(x, u[0], u[1]), g(x, u[0], u[1])] : [f(x, u[0])];
      if (!values.every(Number.isFinite)) throw new Error("Pendiente no finita en x = " + x + ". Revisa la ecuación, el dominio o el paso.");
      return values;
    };
    const advance = (u, k, scale) => u.map((v, j) => v + scale * k[j]);
    let x = x0, u = g ? [y0, z0] : [y0];
    for (let i = 0; i < count; i++) {
      const nextX = i === count - 1 ? end : x0 + direction * Math.min((i + 1) * h, span), dt = nextX - x;
      if (!dt || Math.sign(dt) !== direction) throw new Error("El paso no se puede representar a esta escala. Aumenta h.");
      const k1 = slope(x, u); let k2 = null, k3 = null, k4 = null, next;
      if (method === "euler") next = advance(u, k1, dt);
      else {
        k2 = slope(x + dt / 2, advance(u, k1, dt / 2));
        k3 = slope(x + dt / 2, advance(u, k2, dt / 2));
        k4 = slope(nextX, advance(u, k3, dt));
        next = u.map((v, j) => v + dt / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
      }
      if (!next.every(Number.isFinite)) throw new Error("La solución excede el rango numérico. Revisa la ecuación o reduce h.");
      steps.push({ kind: "ode", k: i + 1, x0: x, y0: u[0], z0: g ? u[1] : null, x: nextX, y: next[0], z: g ? next[1] : null, h: dt, k1, k2, k3, k4 });
      x = nextX; u = next; points.push({ x, y: u[0], z: g ? u[1] : null });
    }
    return { points, steps, value: u[0], z: g ? u[1] : null, shortened: Math.abs(steps.at(-1).h) < h * (1 - 1e-10) };
  }
  const api = { expression, quadrature, sample, ode };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.LabCurriculumMath = api;
})(typeof window !== "undefined" ? window : globalThis);
