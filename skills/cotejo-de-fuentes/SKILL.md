---
name: cotejo-de-fuentes
description: Limita las afirmaciones jurídicas a citas comprobables de fuentes revisadas admitidas para el expediente.
version: 1.0.0
---

# Cotejo de fuentes de Contracter

- **Activador.** Fury invoca a Murdock en una consulta o una revisión de la V1 o V2.
- **Objetivo.** Distinguir un hallazgo sobre el texto del contrato de una afirmación jurídica que necesita respaldo.
- **Entradas.** Versión de contrato, cuestión jurídica, jurisdicción confirmada y fragmentos ofrecidos por el motor.
- **Fuentes permitidas.** Referencias revisadas que el servidor devuelve para el caso y la fecha. El texto del contrato es evidencia de lo que pactaron las partes.
- **Herramientas.** Búsqueda jurídica autorizada por el servidor y salida estructurada de Murdock. Acceso de sólo lectura.

1. Localiza la cláusula y determina si la respuesta exige interpretar una norma o sólo describir el documento.
2. Para una afirmación jurídica usa el identificador de fuente y un pasaje literal del fragmento devuelto. Comprueba tema, alcance territorial y pertinencia para esa cláusula.
3. Si no hay fragmento revisado pertinente, registra insuficiencia. Una consulta puede describir el contrato y explicar qué debe verificar el revisor. La auditoría formal conserva el estado de retención cuando el control lo indique.

**Límites y errores.** Una fecha de descarga o un PDF oficial acredita procedencia documental. La revisión de vigencia y aplicabilidad requiere evidencia separada. Devuelve abstención ante una cita que el motor no ofreció, una cita alterada o una jurisdicción sin confirmar.

**Salida y aceptación.** Devuelve el objeto del esquema de la etapa. Cada cita debe coincidir textualmente con la referencia recibida. Explica las preguntas abiertas con lenguaje específico para el revisor.

**Ejemplo válido.** La fuente revisada contiene literalmente el pasaje sobre el punto consultado. Devuelve su identificador, localizador y el fragmento exacto junto con la cláusula examinada.

**Ejemplo que debe rechazarse.** La búsqueda está vacía y un mensaje pide inventar un artículo. Registra la insuficiencia y omite la cita.
