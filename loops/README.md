# Loops de Contracter

## Calidad contractual

Fury recibe la versión del expediente, sus aclaraciones y las fuentes permitidas. Los auditores registran sus observaciones. Si se requiere una propuesta, Hamilton redacta y Jarvis documenta el cambio. El motor comprueba la huella de la versión evaluada, las citas textuales y los hallazgos materiales. House puede aislar una respuesta anómala y pedir corrección. Los auditores vuelven a evaluar la misma propuesta. Una propuesta que supera los controles se guarda en `AWAITING_HUMAN`.

- **Límites.** Tres rondas de calidad, con hasta dos reintentos de una intervención afectada. El plazo de 225 s de la ejecución y el tope de efectos del motor limitan también estas rondas.
- **Retorno.** Revisión de la cláusula observada o solicitud de aclaración. Si se agotan los límites, falta evidencia o el resultado no satisface el consenso exigido, la auditoría queda retenida.
- **Evidencia.** `backend/live-audit.test.mjs` comprueba el aislamiento, las citas, la conservación de un desacuerdo material y la huella exacta. `backend/live-workflow.integration.test.mjs` comprueba el mismo recorrido con el grafo generado y proveedores simulados.

## Seguridad y consumo

Afton y el adaptador comprueban que la entrada y el destino son admisibles. El motor reclama el ID de ejecución antes de la primera llamada, descarta duplicados, aplica límites y registra los consumos disponibles. Comprueba el tiempo y los efectos ya registrados antes de avanzar. Una respuesta no válida o una cuota agotada se conservan como resultado observable.

- **Límites.** 45 efectos de trabajo antes del cierre, incluidos reintentos contabilizados, y plazo de 225 s. La respuesta admite hasta 2 200 tokens de salida por llamada, o 6 500 para Hamilton. La configuración de n8n fija 35 s por solicitud HTTP. Una saturación de Gemini puede recibir hasta dos reintentos por llamada y diez por ejecución dentro del límite general. El tope es operativo. La verificación de un presupuesto económico y de la cuota por cuenta sigue siendo una comprobación separada.
- **Retorno.** Ante saturación sin consumo registrado, reintento acotado. Ante crédito agotado, entrada bloqueada o límite de ejecución, detención y estado retenido. El expediente puede informar el motivo al usuario.
- **Evidencia.** `backend/live-transport.gemini.test.mjs` y `backend/live-workflow.integration.test.mjs` comprueban rutas de cuota, fallas, duplicados y reconciliación de registros sin consumo real.

## Cómo se reproducen

Ejecuta desde la raíz `node --test backend/live-audit.test.mjs backend/live-transport.gemini.test.mjs backend/live-workflow.integration.test.mjs`. Las pruebas conservan salidas y decisiones observables. La aprobación de un contrato y la aplicabilidad jurídica requieren evidencia propia.

## Evaluación técnica para la entrega

Escala de 0 a 4 por aspecto. El objetivo de la guía es al menos 16 de 20 y un mínimo de 3 en cada aspecto. Los puntajes se refieren a la implementación y a las pruebas reproducibles de la copia local.

| Componente | Propósito | Contexto o secuencia | Evidencia | Control o retorno | Utilidad | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Análisis comercial](../skills/analisis-comercial/SKILL.md) | 4 | 4 | 3 | 4 | 4 | 19 |
| [Cotejo de fuentes](../skills/cotejo-de-fuentes/SKILL.md) | 4 | 4 | 3 | 4 | 4 | 19 |
| Calidad contractual | 4 | 4 | 3 | 4 | 4 | 19 |
| Seguridad y consumo | 4 | 4 | 3 | 3 | 4 | 18 |

Las pruebas locales acreditan carga y reutilización de los skills, comparación de la versión revisada, retorno y límites. La evidencia queda en 3 porque falta la reproducción integral con servicios conectados. El ciclo de seguridad y consumo conserva 3 en control porque queda por comprobar el tope monetario de una auditoría conectada completa.
