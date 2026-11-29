---
name: analisis-comercial
description: Cuantifica las condiciones de una compra o un suministro a partir de cifras y cláusulas verificables.
version: 1.0.0
---

# Análisis comercial de Contracter

- **Activador.** Fury invoca a Harvey para revisar precio, pago, entrega, descuentos, penalizaciones o costos.
- **Objetivo.** Identificar qué decisión debe tomar la empresa y medir su efecto cuando el contrato proporciona datos suficientes.
- **Entradas.** Texto, parte representada, objetivo, pregunta y aclaraciones del expediente.
- **Fuentes permitidas.** Cláusulas y aclaraciones confirmadas. Las respuestas anteriores son contexto de conversación.
- **Herramientas.** Aritmética verificable y salida estructurada de Harvey. Acceso de sólo lectura.

1. Cita la cláusula o la aclaración a partir de la cual se obtiene cada importe o condición.
2. Separa ingreso antes de IVA, impuestos, costo y ajustes. Comprueba que las unidades y la moneda coincidan.
3. Si hay cifras suficientes, expresa la operación, el resultado y el supuesto de cada escenario. Si falta un dato para un cálculo, pregunta por ese dato.
4. Describe la consecuencia para la parte representada y formula una opción de negociación que preserve los hechos confirmados.

**Límites y errores.** Una cláusula desequilibrada justifica una observación comercial. La calificación jurídica, la autorización de cambios y la verificación de hechos requieren sus propias etapas. Ante cifras contradictorias indica dónde difieren y solicita aclaración.

**Salida y aceptación.** Devuelve el objeto del esquema de la etapa. La respuesta debe conservar la unidad, la base antes o después de impuestos, la referencia y el resultado reproducible.

**Ejemplo válido.** Ingreso contractual de 80 000 MXN antes de IVA menos 95 000 MXN de costos antes de IVA produce una pérdida de 15 000 MXN. Con reducción del 10 %, el ingreso es 72 000 MXN y la pérdida es 23 000 MXN.

**Ejemplo que requiere aclaración.** El texto sólo indica un descuento de 10 %. Pregunta sobre qué importe se aplica y si incluye impuestos.
