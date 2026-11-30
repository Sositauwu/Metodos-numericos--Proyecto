/* Course methods share the existing result, chart, exports and experiment controls. */
(() => {
  "use strict";
  const math = window.LabCurriculumMath;
  const odeMethods = ["euler", "rk4"], integrationMethods = ["trapecio", "simpson13", "simpson38"];
  const defaults = { integrationSource: "datos", integrandExpr: "4*x*exp(-x^2)", integrationA: "0", integrationB: "1.5", integrationN: "6", integralReference: "",
    odeSystem: "scalar", odeF: "y", odeG: "-4*y", odeX0: "0", odeY0: "1", odeZ0: "0", odeEnd: "1", odeH: "0.1", odeExact: "" };
  const ids = Object.keys(defaults), el = (id) => document.getElementById(id);
  const number = (value) => Number.isFinite(value) ? String(Number(value.toPrecision(8))) : "—";
  let result = null;
  const isOde = (method) => odeMethods.includes(method);
  const handles = (method) => [...odeMethods, ...integrationMethods].includes(method);
  function paramIds(method, saved = null) {
    const read = (id) => saved ? saved[id] ?? defaults[id] : el(id).value;
    if (isOde(method)) return ["odeSystem", "odeF", ...(read("odeSystem") === "system" ? ["odeG", "odeZ0"] : []), "odeX0", "odeY0", "odeEnd", "odeH", "odeExact"];
    return ["integrationSource", ...(read("integrationSource") === "funcion" ? ["integrandExpr", "integrationA", "integrationB", "integrationN"] : []), "integralReference"];
  }
  function visibility(method) {
    return { ode: isOde(method), odeSecond: isOde(method) && el("odeSystem").value === "system",
      quadrature: integrationMethods.includes(method), quadratureFunction: integrationMethods.includes(method) && el("integrationSource").value === "funcion" };
  }
  function surface(method) {
    const generated = isOde(method) || integrationMethods.includes(method) && el("integrationSource").value === "funcion";
    document.querySelector(".data-section").hidden = generated;
    el("rawTableCard").hidden = generated;
    if (isOde(method)) el("methodCategory").textContent = "Ecuaciones diferenciales";
    document.querySelector('label[for="odeF"]').textContent = el("odeSystem").value === "system" ? "y′ = f(x,y,z)" : "y′ = f(x,y)";
  }
  function clearErrors() {
    document.querySelectorAll("#parameterPanel .field-error").forEach((item) => item.remove());
    document.querySelectorAll("#parameterPanel [aria-invalid]").forEach((item) => item.removeAttribute("aria-invalid"));
    for (const id of [...ids, "evalX", "nNodes", "targetY", "rootTol", "rootA", "rootB", "fExpr"]) {
      const input = el(id);
      const described = (input.getAttribute("aria-describedby") || "").split(/\s+/).filter((part) => part && !part.endsWith("Error"));
      if (described.length) input.setAttribute("aria-describedby", described.join(" ")); else input.removeAttribute("aria-describedby");
    }
  }
  function fieldError(id, message) {
    const input = el(id); input.setAttribute("aria-invalid", "true");
    const hint = document.createElement("small"); hint.id = id + "Error"; hint.className = "field-error"; hint.textContent = message;
    el(hint.id)?.remove(); input.insertAdjacentElement("afterend", hint);
    input.setAttribute("aria-describedby", [input.getAttribute("aria-describedby"), hint.id].filter(Boolean).join(" "));
  }
  function params(method) {
    clearErrors(); result = null;
    const errors = [];
    const reject = (id, message) => { errors.push(message); fieldError(id, message); };
    const read = (id, label) => {
      const value = el(id).value.trim(), parsed = Number(value);
      if (!value || !Number.isFinite(parsed)) { reject(id, label + ": introduce un número finito."); return NaN; }
      return parsed;
    };
    const compile = (id, variables, optional = false) => {
      if (optional && !el(id).value.trim()) return null;
      try { return math.expression(el(id).value, variables); }
      catch (error) { reject(id, error.message); return null; }
    };
    const p = { xEval: xData[0], nNodes: 0, rA: xData[0], rB: xData.at(-1), yRef: 0, tol: 0.0001, userF: null, warnings: errors, valid: false };
    if (isOde(method)) {
      const type = el("odeSystem").value;
      if (!["scalar", "system"].includes(type)) reject("odeSystem", "Elige una ecuación o un sistema de dos ecuaciones.");
      const variables = type === "system" ? ["x", "y", "z"] : ["x", "y"];
      p.f = compile("odeF", variables); p.g = type === "system" ? compile("odeG", variables) : null;
      p.x0 = read("odeX0", "Inicio"); p.y0 = read("odeY0", "Valor inicial y"); p.z0 = type === "system" ? read("odeZ0", "Valor inicial z") : 0;
      p.end = read("odeEnd", "Final"); p.h = read("odeH", "Paso"); p.exactFn = compile("odeExact", ["x"], true);
      p.xEval = p.x0;
      if (p.end === p.x0) reject("odeEnd", "El final debe ser distinto del inicio. También puedes integrar hacia atrás.");
      if (Number.isFinite(p.h) && (p.h <= 0 || Math.abs(p.end - p.x0) / p.h > 2000 + 1e-9)) reject("odeH", "Usa un paso positivo que produzca como máximo 2000 pasos.");
      if (!Number.isFinite(p.end - p.x0)) reject("odeEnd", "El intervalo excede el rango numérico.");
    } else {
      p.quadSource = el("integrationSource").value;
      if (!["datos", "funcion"].includes(p.quadSource)) reject("integrationSource", "Elige datos cargados o una función.");
      if (p.quadSource === "funcion") {
        p.integrand = compile("integrandExpr", ["x"]);
        p.a = read("integrationA", "Límite a"); p.b = read("integrationB", "Límite b"); p.n = read("integrationN", "Subintervalos");
        if (p.a === p.b || !Number.isFinite(p.b - p.a)) reject("integrationB", "Usa dos límites finitos distintos. Invertirlos cambia el signo de la integral.");
        if (!Number.isInteger(p.n) || p.n < 1 || p.n > 2000) reject("integrationN", "Usa un entero entre 1 y 2000 subintervalos.");
        if (method === "simpson13" && Number.isInteger(p.n) && p.n % 2) reject("integrationN", "Simpson 1/3 requiere un número par de subintervalos.");
        if (method === "simpson38" && Number.isInteger(p.n) && p.n % 3) reject("integrationN", "Simpson 3/8 requiere un múltiplo de 3 subintervalos.");
      }
      p.reference = el("integralReference").value.trim() ? read("integralReference", "Integral de referencia") : null;
    }
    p.valid = !errors.length; return p;
  }
  function inputData(p) { return p.quadSource === "funcion" ? math.sample(p.integrand, p.a, p.b, p.n) : { xs: xData, ys: yData }; }
  function integration(method, p) {
    const { xs, ys } = inputData(p);
    let value, n = xs.length - 1, h = (xs.at(-1) - xs[0]) / n, rows, points = [];
    if (method === "trapecio" && p.quadSource !== "funcion") {
      const answer = computeTrapezoidalRule(xs, ys); value = answer.totalArea;
      rows = answer.segments.map((segment, i) => [segment.idx, segment.x0, segment.x1, ys[i], ys[i + 1], segment.h, segment.area]);
    } else if (method === "simpson") {
      value = computeSimpson(xs, ys, buildNaturalCubicSplines(xs, ys)).discreteIntegral;
    } else {
      const answer = math.quadrature(method, xs, ys); value = answer.value; rows = answer.rows; h = answer.h;
    }
    if (method === "trapecio") points = xs.map((x, i) => ({ x, y: ys[i] }));
    else {
      const stride = method === "simpson38" ? 3 : method === "simpson13" ? 2 : 0;
      if (stride) for (let i = 0; i < n; i += stride) {
        const xn = xs.slice(i, i + stride + 1), yn = ys.slice(i, i + stride + 1);
        const resolution = Math.max(1, Math.min(18, Math.floor(1500 / Math.ceil(n / stride))));
        for (let j = 0; j <= resolution; j++) {
          const x = xn[0] + (xn.at(-1) - xn[0]) * j / resolution;
          points.push({ x, y: evaluateLagrange(x, xn, yn) });
        }
      }
    }
    let exact = p.reference ?? null;
    if (exact === null && p.quadSource !== "funcion" && currentAnalytic) exact = currentAnalytic.F(xs.at(-1)) - currentAnalytic.F(xs[0]);
    if (!Number.isFinite(value)) throw new Error("La integral excede el rango numérico.");
    return { value, n, h, rows, points, xs, ys, exact, referenceLabel: p.reference !== null && p.reference !== undefined ? "referencia indicada" : "solución analítica de la demo" };
  }
  function solve(method, p) {
    const answer = math.ode(method, { ...p, maxSteps: 2000 });
    if (p.exactFn) {
      answer.reference = answer.points.map((point) => {
        const y = p.exactFn(point.x);
        if (!Number.isFinite(y)) throw new Error("La referencia no es finita en x = " + point.x + ".");
        return { x: point.x, y };
      });
      answer.exact = answer.reference.at(-1).y;
    } else { answer.exact = null; answer.reference = []; }
    return answer;
  }
  function comparisonGroup(method) {
    if (isOde(method)) return odeMethods;
    if ([...integrationMethods, "simpson"].includes(method)) return P?.quadSource === "funcion" ? integrationMethods : [...integrationMethods, "simpson"];
    return null;
  }
  function compare(method) {
    if (!comparisonGroup(currentMethod)?.includes(method)) throw new Error("Elige un método de la misma familia.");
    const answer = isOde(method) ? solve(method, P) : integration(method, P);
    return { method, label: METHOD_NAMES[method], value: answer.value, points: isOde(method) ? answer.points.map(({ x, y }) => ({ x, y })) : answer.points,
      exact: answer.exact, error: answer.exact === null ? null : Math.abs(answer.value - answer.exact), iterations: null, residual: null,
      referenceLabel: isOde(method) ? "referencia y(x) indicada" : answer.referenceLabel };
  }
  function errorText(value, exact) {
    if (exact === null) return "Sin referencia para calcular el error real.";
    const error = Math.abs(value - exact);
    return "Error absoluto frente a la referencia: " + number(error) + (exact === 0 ? ". La referencia cero no admite error relativo porcentual." : ". Error relativo: " + number(100 * error / Math.abs(exact)) + " %.");
  }
  function unit(method) {
    if (isOde(method) || el("integrationSource").value === "funcion") return "";
    const of = (name) => /\(([^)]+)\)/.exec(name)?.[1] || "";
    return of(colXName) && of(colYName) ? of(colYName) + "·" + of(colXName) : "";
  }
  function run(method, p) {
    el("methodTitle").textContent = METHOD_NAMES[method];
    try {
      result = isOde(method) ? solve(method, p) : integration(method, p);
      if (isOde(method)) {
        lastIterations = result.steps;
        setPrimaryResult(result.value, "y(" + number(p.end) + ")", result.steps.length + " pasos" + (p.g ? " · z(" + number(p.end) + ") = " + number(result.z) : ""));
        el("methodSummary").textContent = "Solución del problema de valor inicial con " + METHOD_NAMES[method] + ". " + errorText(result.value, result.exact)
          + (result.shortened ? " El último paso se acortó a |h| = " + number(Math.abs(result.steps.at(-1).h)) + " para llegar al final." : "")
          + " Un paso grande puede introducir errores o inestabilidad; compáralo reduciendo h.";
        el("methodTableTitle").textContent = "Pasos y pendientes calculadas";
        const headers = ["Paso", "xᵢ", "yᵢ", ...(p.g ? ["zᵢ"] : []), "hᵢ", "k₁ y", ...(method === "rk4" ? ["k₂ y", "k₃ y", "k₄ y"] : []), ...(p.g ? ["k₁ z", ...(method === "rk4" ? ["k₂ z", "k₃ z", "k₄ z"] : [])] : []), "xᵢ₊₁", "yᵢ₊₁", ...(p.g ? ["zᵢ₊₁"] : [])];
        setTable(headers, result.steps.map((s) => [s.k, s.x0, s.y0, ...(p.g ? [s.z0] : []), s.h, s.k1[0], ...(method === "rk4" ? [s.k2[0], s.k3[0], s.k4[0]] : []), ...(p.g ? [s.k1[1], ...(method === "rk4" ? [s.k2[1], s.k3[1], s.k4[1]] : [])] : []), s.x, s.y, ...(p.g ? [s.z] : [])]));
        drawChart({ hideRawY: true, curveLabel: "y(x) · " + METHOD_NAMES[method], curvePoints: result.points.map(({ x, y }) => ({ x, y })), xTitle: "x (variable independiente)", yTitle: "y(x)",
          secondaryPoints: p.g ? result.points.map(({ x, z }) => ({ x, y: z })) : null, secondaryCurveLabel: "z(x)", secondaryAxis: !!p.g, secondaryAxisTitle: "z(x)",
          extraCurves: result.reference.length ? [{ label: "Referencia y(x) indicada", points: result.reference, dash: [5, 4] }] : [],
          highlightPoint: { x: p.end, y: result.value, label: "Valor final y" } });
      } else {
        setPrimaryResult(result.value, "Integral aproximada", result.n + " subintervalos · " + result.xs.length + " puntos", "integral");
        el("methodSummary").textContent = "Área con signo entre " + number(result.xs[0]) + " y " + number(result.xs.at(-1)) + ". "
          + (method === "trapecio" && p.quadSource !== "funcion" ? "Cada trapecio utiliza el ancho real entre sus datos. " : "Malla uniforme con h = " + number(result.h) + ". ")
          + errorText(result.value, result.exact) + (p.quadSource === "funcion" ? " El cálculo supone una función continua en el intervalo; comprobar valores finitos en los nodos no demuestra continuidad." : "");
        if (method === "trapecio" && p.quadSource !== "funcion") {
          el("methodTableTitle").textContent = "Áreas de los trapecios";
          setTable(["Tramo", "xᵢ", "xᵢ₊₁", "fᵢ", "fᵢ₊₁", "Ancho", "Área"], result.rows);
        } else {
          el("methodTableTitle").textContent = "Pesos y aportes de la fórmula compuesta";
          setTable(["i", "xᵢ", "f(xᵢ)", "Peso", "Aporte ponderado"], result.rows);
        }
        drawChart({ rawPoints: result.xs.map((x, i) => ({ x, y: result.ys[i] })), rawLabel: "Muestras utilizadas", curveLabel: METHOD_NAMES[method], curvePoints: result.points,
          fillArea: true, verticals: result.xs.map((x, i) => ({ x, y: result.ys[i] })), verticalsLabel: "Nodos de integración",
          xTitle: p.quadSource === "funcion" ? "x" : colXName, yTitle: p.quadSource === "funcion" ? "f(x)" : colYName });
      }
      el("methodFormula").textContent = formulas[method]; el("methodFormula").style.display = "block";
      lastRunValid = true; return true;
    } catch (error) {
      result = null; lastTable = null; lastIterations = []; p.valid = false; p.warnings = [error.message];
      const id = isOde(method) ? error.message.includes("referencia") ? "odeExact" : /paso|supera|representar|rango/.test(error.message) ? "odeH" : "odeF" : p.quadSource === "funcion" ? error.message.includes("función") ? "integrandExpr" : "integrationN" : "integrationSource";
      fieldError(id, error.message); showParamWarnings(p.warnings);
      el("methodSummary").textContent = "No se pudo completar el cálculo. " + error.message;
      el("methodTable").replaceChildren();
      document.querySelector(".chart-panel").dataset.stale = "true";
      document.querySelectorAll(".export-bar button").forEach((button) => { button.disabled = true; });
      return false;
    }
  }
  const formulas = {
    euler: "yᵢ₊₁ = yᵢ + hᵢ f(xᵢ,yᵢ)",
    rk4: "yᵢ₊₁ = yᵢ + (hᵢ/6)(k₁ + 2k₂ + 2k₃ + k₄)",
    trapecio: "T = Σ [(xᵢ₊₁ − xᵢ)/2] · [f(xᵢ) + f(xᵢ₊₁)]",
    simpson13: "S₁/₃ = (h/3)[f₀ + 4f₁ + 2f₂ + … + 4fₙ₋₁ + fₙ]",
    simpson38: "S₃/₈ = (3h/8)[f₀ + 3f₁ + 3f₂ + 2f₃ + … + fₙ]",
  };
  const guides = {
    euler: "Avanza desde la condición inicial usando la pendiente de la ecuación en el comienzo de cada paso. Es sencillo, pero un paso grande puede acumular error o producir inestabilidad.",
    rk4: "Consulta cuatro pendientes por paso y las combina para avanzar. Suele ser más preciso que Euler con un mismo paso, aunque no garantiza estabilidad para cualquier ecuación o tamaño de paso.",
    trapecio: "Une los puntos con rectas y suma las áreas con signo de los trapecios. Puedes integrar tus datos o generar puntos equiespaciados de una función.",
    simpson13: "Agrupa los datos de tres en tres y aproxima cada grupo con una parábola. Necesita una malla uniforme y un número par de subintervalos. No completa tramos con otra regla.",
    simpson38: "Agrupa los datos de cuatro en cuatro y aproxima cada grupo con una cúbica. Necesita una malla uniforme y un número de subintervalos múltiplo de tres.",
  };
  const details = {
    euler: "<p>Para y′ = f(x,y), Euler explícito usa la pendiente al inicio. El error de truncamiento local es O(h²) y el error global O(h), bajo las hipótesis usuales de suavidad y estabilidad. En sistemas se actualizan todas las componentes con el mismo estado anterior.</p>",
    rk4: "<p>k₁ = f(xᵢ,yᵢ), k₂ = f(xᵢ+h/2,yᵢ+hk₁/2), k₃ = f(xᵢ+h/2,yᵢ+hk₂/2), k₄ = f(xᵢ+h,yᵢ+hk₃). El error local es O(h⁵) y el global O(h⁴), bajo las hipótesis de suavidad y estabilidad. Para dos ecuaciones, cada etapa evalúa simultáneamente ambas componentes.</p>",
    trapecio: "<p>En una malla uniforme el error global clásico es O(h²) para funciones suficientemente suaves. Para datos con separaciones distintas se usa el ancho de cada tramo. La integral es un área con signo y sus unidades son las de Y multiplicadas por las de X.</p>",
    simpson13: "<p>h = (b−a)/n, con n par. Los pesos son 1,4,2,4,…,2,4,1. Es exacta para polinomios hasta grado 3 en malla uniforme y tiene error global O(h⁴) bajo suavidad suficiente. El número de subintervalos es uno menos que el número de puntos.</p>",
    simpson38: "<p>h = (b−a)/n, con n múltiplo de 3. Los pesos son 1 en los extremos, 2 en los nodos interiores cuyo índice es múltiplo de 3 y 3 en los demás. Es exacta para polinomios hasta grado 3 y tiene error global O(h⁴) bajo las hipótesis habituales. Un orden mayor no asegura menor error en datos ruidosos.</p>",
  };
  function theory(method) {
    el("howText").innerHTML = '<p class="simple-explanation">' + guides[method] + "</p><h4>Detalle matemático</h4>" + details[method]
      + (isOde(method) ? "<p>Una EDO de segundo orden y″ = G(x,y,y′) se escribe como y′ = z y z′ = G(x,y,z). La referencia opcional permite comparar valores, pero la aplicación no verifica simbólicamente que resuelva la ecuación. El último paso puede ser menor que h para alcanzar el final indicado.</p>" : "");
  }
  function report() {
    const ode = isOde(currentMethod);
    return { method: currentMethod, title: el("methodTitle").textContent,
      source: ode ? "Problema de valor inicial definido por ecuaciones y condiciones iniciales" : P.quadSource === "funcion" ? "Función f(x) = " + el("integrandExpr").value : el("sourceName").textContent,
      observation: ode ? "El archivo de datos no interviene en esta solución. La tabla de datos contiene la solución numérica, incluida la condición inicial." : P.quadSource === "funcion" ? "Muestras generadas de la función. Los límites invertidos producen una integral con signo contrario." : el("demoObservation").textContent,
      primary: { ...primaryResult }, summary: el("methodSummary").textContent,
      params: paramIds(currentMethod).map((id) => [document.querySelector('label[for="' + id + '"]')?.textContent || id, el(id).tagName === "SELECT" ? el(id).selectedOptions[0]?.textContent || el(id).value : el(id).value || "Sin referencia indicada"]),
      calculations: lastTable.map((row) => [...row]), dataHeading: ode ? "Solución numérica y condición inicial" : P.quadSource === "funcion" ? "Muestras de la función" : "Datos originales",
      data: ode ? [["x", "y(x)", ...(P.g ? ["z(x)"] : [])], ...result.points.map((point) => [point.x, point.y, ...(P.g ? [point.z] : [])])]
        : [[P.quadSource === "funcion" ? "x" : colXName, P.quadSource === "funcion" ? "f(x)" : colYName], ...result.xs.map((x, i) => [x, result.ys[i]])],
      chart: chartInstance, convergence: null };
  }
  const examples = {
    exponential: { odeSystem: "scalar", odeF: "y", odeX0: "0", odeY0: "1", odeEnd: "1", odeH: "0.1", odeExact: "exp(x)" },
    oscillator: { odeSystem: "system", odeF: "z", odeG: "-4*y", odeX0: "0", odeY0: "0.5", odeZ0: "0", odeEnd: "0.2", odeH: "0.1", odeExact: "0.5*cos(2*x)" },
    rlc: { odeSystem: "system", odeF: "z", odeG: "12-2*z-2*y", odeX0: "0", odeY0: "0", odeZ0: "0", odeEnd: "0.1", odeH: "0.05", odeExact: "6*(1-exp(-x)*(cos(x)+sin(x)))" },
    rc: { odeSystem: "scalar", odeF: "(5-y)/1.2", odeX0: "0", odeY0: "0", odeEnd: "6", odeH: "0.2", odeExact: "5*(1-exp(-x/1.2))" },
  };
  el("loadOdeExample").addEventListener("click", () => {
    const values = examples[el("odeExample").value]; if (!values) return;
    clearTimeout(debounceTimer);
    Object.entries(values).forEach(([id, value]) => { el(id).value = value; });
    runMethod(currentMethod);
  });
  window.LabCurriculumUI = { ids, defaults, handles, paramIds, visibility, surface, params, run, theory, unit, comparisonGroup, compare, report };
})();
