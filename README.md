# Métodos Numéricos · FIEE UNMSM

Laboratorio web para analizar datos X/Y de Excel o CSV y estudiar métodos numéricos con gráficas, tablas de cálculo y soluciones analíticas de circuitos. Funciona sin servidor y procesa los archivos en el navegador.

## Abrir el laboratorio

Abre `index.html` en un navegador moderno. No necesitas instalar dependencias para utilizarlo; Chart.js, SheetJS, GSAP y la tipografía se incluyen localmente.

También puedes servir la carpeta con Python:

```sh
python -m http.server 4173
```

Visita `http://localhost:4173`.

## Uso

1. Al abrir se muestra una **simulación de carga RC**, identificada en Datos de entrada.
2. Pulsa **Cambiar datos** para subir o arrastrar un `.xlsx`, `.xls` o `.csv`, o cargar otra simulación. Puedes elegir el modo de encabezado y, si hay más de dos columnas, las columnas X/Y.
3. Elige un método en la navegación. En móvil, abre **Elegir método**.
4. Ajusta los parámetros disponibles. El cálculo se actualiza al editarlos; **Recalcular** lo ejecuta inmediatamente.
5. Los puntos y las curvas se desplazan suavemente entre cálculos de forma automática y permanente, sin necesidad de activar ninguna opción.
6. Consulta la gráfica, los cálculos, **Cómo funciona este método** y **Datos originales**. Exporta el resultado a Excel o guarda la gráfica en PNG.

Los archivos CSV pueden usar coma, punto y coma o tabulación como separador. Se ordenan los datos por X y se informa de filas no numéricas y valores X repetidos.

## Métodos

- **Interpolación:** Lagrange, diferencias divididas de Newton, método matricial de Vandermonde y splines cúbicos naturales.
- **Derivación:** diferencias finitas centradas de orden O(h²), con fórmulas unilaterales en los extremos.
- **Integración:** trapecio compuesto, Simpson combinado, Simpson 1/3 compuesto y Simpson 3/8 compuesto. Las reglas independientes de Simpson requieren una malla uniforme y el número de intervalos apropiado.
- **Ecuaciones diferenciales:** Euler explícito y Runge–Kutta clásico de cuarto orden (RK4), para una ecuación o un sistema de dos ecuaciones de primer orden.
- **Raíces de f(x) − Yref = 0:** gráfico, bisección, Newton-Raphson y secante.

Para raíces se puede introducir una función exacta, por ejemplo `5*(1-exp(-x/1.2))`. Si se deja vacía, se utiliza el spline de los datos. El dominio sigue siendo el intervalo X de los datos.

Las simulaciones incluyen carga RC, descarga RC, circuito RLC subamortiguado y RC con ruido. Los resultados muestran la comparación analítica cuando está disponible.

## Desarrollo y pruebas

GSAP es una dependencia de la interfaz y se distribuye también como copia local. jsdom se utiliza solo para las pruebas. Usa Node.js compatible con jsdom 30 (`^22.22.2`, `^24.15.0` o `>=26`).

```sh
npm install
npm run check
npm test
```

También puedes usar `pnpm install --frozen-lockfile`, `pnpm check` y `pnpm test`; se incluye `pnpm-lock.yaml`.

Las 270 comprobaciones cubren los quince métodos, validación de expresiones y parámetros, conservación de resultados, sesiones e informes. Siete pruebas usan Chart.js real para verificar coordenadas, transiciones, comparación y ejes. Las nuevas pruebas contrastan Euler y RK4 con soluciones analíticas y con los ejemplos del curso, comprueban su orden de convergencia y conservan los casos de inestabilidad o falta de convergencia que forman parte del aprendizaje.

## Estructura

```text
index.html       Interfaz y contenido institucional
style.css        Sistema visual y adaptación a móvil
app.js           Métodos numéricos, importación, gráficas y controles
curriculum-math.js Expresiones matemáticas, fórmulas compuestas y Euler/RK4
curriculum-ui.js   Parámetros, ejemplos y presentación de los métodos del temario
motion.js        Transiciones GSAP y accesibilidad del movimiento
libs/            Chart.js y SheetJS locales
assets/          Escudos, favicon y tipografía con licencia
test.js         Pruebas numéricas (en la raíz)
docs/diseno.md   Decisiones y verificación del rediseño
```

## Créditos

**Curso:** Métodos Numéricos. **Docente:** Josué Miranda.

Haniel Castellano Guarachi, Jahzeel Sosa Gómez y Jeanpier Chavez Campos.

Facultad de Ingeniería Electrónica y Eléctrica, Universidad Nacional Mayor de San Marcos · 2026.

El botón de sol/luna cambia entre modo claro y oscuro y recuerda la elección en el navegador. En escritorio está al pie de la barra lateral y en móvil junto a «Elegir método».

El modo oscuro usa la combinación definitiva de grafito con azul hielo. «Cómo funciona este método» presenta primero una explicación sencilla y conserva debajo el detalle matemático.


## Herramientas interactivas

- Abre **Explorar gráfica**, mueve el deslizador o pulsa sobre el área de trazado para elegir X. La entrada numérica sigue disponible para valores exactos.
- En los métodos polinómicos, ajusta **Nodos cercanos** con el deslizador o selecciona **Usar todos**. La gráfica destaca los nodos elegidos.
- Abre **Comparar métodos** para contrastar dos métodos compatibles con los mismos datos y parámetros. La diferencia entre sus resultados no equivale al error real.
- En Bisección, Newton-Raphson o Secante, abre **Ver paso a paso** y usa anterior/siguiente, el deslizador o reproducir/pausar. El resultado destacado mantiene la solución final.
- En **Experimentos**, guarda hasta cinco sesiones en este navegador, restaura una o elimínala. Se incluyen los datos y parámetros, y el guardado es explícito. Borrar los datos del sitio en el navegador elimina también estas sesiones.
- Los parámetros inválidos se señalan junto al campo y deben corregirse antes de calcular. **Restablecer parámetros** recupera valores sugeridos para los datos actuales.


## Ejemplos didácticos e informe de práctica

En **Cambiar datos → Ejemplos didácticos** puedes cargar:

- **Runge con nodos uniformes:** 21 nodos y un polinomio de grado 20. Las oscilaciones se conservan para observar el comportamiento del método.
- **Runge con nodos de Chebyshev-Lobatto:** la misma función y el mismo grado, cambiando la distribución de nodos.
- **Integración en malla irregular:** compara Trapecio y Simpson sobre x³ con su integral exacta.
- **Ciclo de Newton:** recorre el ciclo entre 0 y 1 y contrástalo con Bisección. Aquí la no convergencia es el resultado esperado.

**Informe de práctica** descarga un HTML autónomo con fuente de datos, parámetros activos, resultados, comparación, gráficas y tablas con precisión numérica. Ábrelo y pulsa **Imprimir / guardar como PDF** para obtener una copia en papel o PDF. No necesita conexión ni servicios externos. Si estabas recorriendo una iteración, el informe identifica ese paso y conserva por separado el resultado final.

Puedes **deshacer la última eliminación** de un experimento. **Restablecer parámetros del método** modifica únicamente los campos que ese método utiliza. La lectura de archivos muestra su estado, conserva el análisis anterior cuando un archivo es inválido y respeta la última selección.

La suite `pnpm test` incluye las 121 comprobaciones numéricas de la auditoría y los casos de regresión de raíces, selección de nodos, ejemplos, guardado e informes.

## Métodos de los PDF del curso

En **Integración**, Trapecio, Simpson 1/3 compuesto y Simpson 3/8 compuesto permiten elegir entre los datos cargados y una función escrita. Con una función, indica límites y número de subintervalos `n`; la aplicación genera `n + 1` muestras uniformes. Puedes invertir los límites para obtener la integral con el signo contrario. La referencia numérica opcional permite comparar errores absolutos y relativos. La versión anterior permanece disponible como **Simpson combinado** y admite su tratamiento de mallas irregulares.

En **Ecuaciones diferenciales**, define `y′ = f(x,y)`, la condición inicial, el final y un paso positivo. Para una EDO de segundo orden, selecciona **Sistema de dos ecuaciones**, escribe `y′ = z` y la ecuación para `z′`. Todas las componentes se actualizan simultáneamente. El último paso se reduce, si es necesario, para llegar exactamente al final. Se admiten hasta 2000 pasos y también integración hacia atrás.

Puedes cargar el oscilador y el circuito RLC del PDF desde esa sección. La gráfica muestra `y` y, cuando corresponde, `z` en un eje independiente. **Comparar métodos** contrasta Euler con RK4 sobre el mismo problema. **Ver paso a paso** recorre las etapas registradas y sus pendientes, mientras el resultado principal conserva el valor final. Una referencia `y(x)` opcional permite estudiar el error, sin afirmar una verificación simbólica de la ecuación.

Los ejemplos de datos incluyen el caudal, la carga eléctrica y la compresión de la bomba del PDF de integración. Las exportaciones y los experimentos guardados incluyen los parámetros nuevos. Consulta [el detalle de implementación y verificación](docs/metodos-del-temario.md).
