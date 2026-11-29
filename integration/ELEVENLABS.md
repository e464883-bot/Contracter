# Configuración y prueba de Glenn

Glenn explica cláusulas y el estado de una revisión en español de México. Se identifica como asistente de IA y deriva decisiones y aprobación contractual a revisión humana. [Instrucciones y referencias del agente](elevenlabs_glenn_system.md).

## Recrear la configuración

1. En ElevenLabs crea un agente llamado **Contracter · Glenn**. Selecciona español y una voz autorizada de la cuenta. Una voz distinta puede cambiar la experiencia de la prueba. El saludo puede ser «Soy Glenn, el asistente de IA de Contracter. Puedo explicar una cláusula o el estado disponible de tu expediente».
2. Copia las [instrucciones del agente](elevenlabs_glenn_system.md). Declara `contracter_context` como variable dinámica y usa sólo referencias oficiales de la guía. Una previsualización sin contexto debe reconocer que desconoce el folio.
3. Configura la sesión privada mediante el SDK incluido en `docs/vendor/`. En el servidor guarda `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID`, `ELEVENLABS_AGENT_BRANCH_ID` y `CONTRACTER_DASHBOARD_TOKEN`. Habilita `ELEVENLABS_ENABLED`. Para una demo local usa `CONTRACTER_MODE=mock`. [Autenticación de ElevenLabs](https://elevenlabs.io/docs/eleven-agents/customization/authentication) · [SDK de JavaScript](https://elevenlabs.io/docs/eleven-agents/libraries/java-script).
4. El panel solicita consentimiento y llama a `POST /api/voice/session`. El servidor autentica y limita la sesión al expediente configurado, pide la URL firmada a ElevenLabs y entrega un resumen mínimo al SDK. La consulta de un caso privado requiere también las variables de acceso al registro y al chat indicadas en `.env.example`.

## Conexión y evidencias

| Prueba | Resultado comprobable |
| --- | --- |
| Vista previa en español | Preguntar por el alcance de Contracter. Si no hay contexto, Glenn debe decir que desconoce el estado del caso. |
| Folio y consentimiento | `backend/server.test.mjs` verifica la sesión con dobles. Revisa el alcance de acceso, el resumen minimizado y el rechazo de un folio ajeno. |
| Servicio o micrófono indisponible | El panel comunica el fallo y conserva la alternativa textual o Telegram. Verifica el permiso del navegador en el equipo de evaluación. |
| Herramienta de servidor desde Pages | Pendiente en la instalación evaluada. Requiere una herramienta autenticada de lectura con alcance de un caso de prueba e integración con el mismo registro. El SDK privado sólo recibe contexto de la sesión. [Herramientas webhook de ElevenLabs](https://elevenlabs.io/docs/eleven-agents/customization/tools/webhook-tools). |

Para acreditar la conexión completa, conserva el folio, la llamada autorizada de la herramienta, la respuesta y el evento de consumo de una misma prueba. La página pública de muestra tiene resultados simulados y no transmite contratos al agente.
