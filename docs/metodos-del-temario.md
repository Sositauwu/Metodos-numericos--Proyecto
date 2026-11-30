# Métodos de los PDF del curso

La ampliación sigue los apuntes de Josué Miranda proporcionados para el proyecto: **ECUACIONES DIFERENCIALES.pdf** (19 páginas) e **INTEGRACIÓN NUMÉRICA.pdf** (18 páginas). Los documentos originales se conservan fuera del repositorio. Las fórmulas se implementan directamente, sin bibliotecas de integración ni de resolución de EDO.

## Cobertura

| Apunte | Páginas | Implementación |
|---|---|---|
| Euler | Ecuaciones diferenciales, 3–7 | Euler explícito escalar y vectorial, pendientes y estados anteriores en la tabla |
| Runge–Kutta 4 | Ecuaciones diferenciales, 8–17 | RK4 clásico, cuatro evaluaciones vectoriales por paso |
| Trapecio compuesto | Integración, 5–7 | Conserva la integración de datos irregulares y añade muestreo de funciones |
| Simpson 1/3 | Integración, 8–10 | Fórmula independiente con n par y malla uniforme |
| Simpson 3/8 | Integración, 11–13 | Fórmula independiente con n múltiplo de 3 y malla uniforme |

La anterior combinación de Simpson 1/3 y 3/8 permanece como **Simpson combinado**. Su comportamiento sobre mallas irregulares se conserva. La web pasa de once a quince métodos seleccionables.

## Motor numérico

`curriculum-math.js` no depende del DOM. Su analizador de expresiones admite números, variables autorizadas, operadores, constantes y funciones de una lista cerrada. No ejecuta código del usuario ni usa `eval` o `new Function`. Las potencias respetan la precedencia matemática, por ejemplo `-x^2 = -(x^2)`, y `t` se interpreta como la variable independiente `x`.

Las reglas compuestas generan pesos y aportes numéricos completos. El número de subintervalos es uno menos que el número de puntos. Las reglas estrictas no sustituyen una malla irregular, ni cambian silenciosamente n para hacer admisible una regla. Los aportes usan una suma compensada. Las fórmulas clásicas de Simpson y sus órdenes de error se presentan con sus hipótesis de uniformidad y suavidad.

Euler y RK4 resuelven una ecuación o un sistema de dos ecuaciones. En cada etapa vectorial se evalúan ambas pendientes con el mismo estado intermedio. La tabla conserva el inicio de cada paso, su tamaño real, las pendientes y el estado siguiente. El último paso se acorta explícitamente si el intervalo no es múltiplo de h. El sentido lo determina la diferencia entre el final y el inicio.

Se rechazan valores no finitos, pasos nulos o irrepresentables y más de 2000 pasos en la interfaz. Estas validaciones no corrigen la inestabilidad numérica de Euler ni convierten un paso grande en uno pequeño sin avisar. Comprobar evaluaciones finitas de una función no prueba su continuidad en todo el intervalo.

## Integración con el laboratorio

`curriculum-ui.js` reutiliza la cifra principal, el motor de gráficas, las tablas, la validación accesible, los informes y el guardado de experimentos. La fuente de datos se oculta cuando el cálculo parte de una función o de un PVI, sin borrar el archivo cargado. Al volver a un método de datos se recupera esa vista.

Las EDO no heredan las unidades ni la referencia analítica del archivo de una simulación RC. En sistemas, z utiliza un eje independiente. Una referencia y(x) introducida por el usuario se identifica como referencia indicada y no como solución comprobada simbólicamente.

Comparar métodos conserva el problema y el paso. El recorrido de EDO muestra el avance del paso en lugar de un residuo de raíces. La reproducción se cancela al cambiar de parámetros, método o visibilidad. Las series y el lienzo mantienen su identidad y la transición de 400 ms.

Excel y el informe de práctica incluyen las ecuaciones, condiciones iniciales, límites, pasos, valores de referencia y muestras que corresponden al cálculo actual. Las sesiones antiguas sin los campos nuevos siguen siendo restaurables. Los nuevos problemas requieren sus campos activos al restaurarse.

## Ejemplos de los apuntes

- Oscilador: y′ = z, z′ = −4y, y(0) = 0,5, z(0) = 0, final 0,2. Se ofrece 0,5 cos(2x) como referencia para y.
- RLC: y′ = z, z′ = 12−2z−2y, condiciones iniciales cero, final 0,1. y representa carga y z corriente. La referencia para y es 6[1−exp(−x)(cos x+sin x)].
- Caudal: los cinco pares de la página 15 se comparan con 4/3. El polinomio v(x)=x−x²/4 es consistente con los datos y proporciona esa referencia analítica.
- Carga eléctrica: siete muestras de 4t exp(−t²), entre 0 y 1,5, con n=6. La integral exacta es 2[1−exp(−2,25)].
- Compresión: los trece pares de la página 17 conservan su ruido. En el sentido de 1 a 4 L se obtiene Trapecio = 418,3125; Simpson 1/3 = 416,7083333333333; Simpson 3/8 = 417,009375 kPa·L, equivalentes a J. Invertir el recorrido invierte el signo. No se atribuye un error real sin una referencia independiente.

## Verificación

La suite completa suma **270 comprobaciones**: las 201 anteriores, dos nuevas de geometría con Chart.js real, 41 del motor del temario y 26 de integración con la interfaz. Se comprueban exactitud polinómica, órdenes de convergencia, orientación, pesos, fórmulas de los ejemplos, evaluación simultánea de sistemas, estados inválidos, exportaciones y compatibilidad de sesiones. Las siete pruebas de Chart.js usan su motor real con el dibujo de canvas simulado en JSDOM.

La comprobación en navegador del origen local sigue limitada por su permiso guardado. Las pruebas automatizadas no se presentan como una inspección visual del diseño en pantalla.
