# Mensajes del jefe por el Microsoft Teams real

Los mensajes del jefe (asignaciones de expedientes e interrupciones) llegan al participante por el Microsoft Teams real, no por una ventana de chat simulada dentro de la plataforma. Una ventana simulada sería más precisa y mantendría el navegador siempre en primer plano, pero dejaría fuera del UI log la interacción del participante con Teams (la notificación, el clic, la lectura), que debe quedar registrada como la de cualquier otra aplicación del puesto de trabajo.

## Consecuencias

- El navegador puede pasar a segundo plano mientras el participante usa Teams, así que los relojes de la plataforma deben medir hora real y no contar tics.
- El momento de cada interrupción no lo marca la interfaz, sino un criterio fijo: durante el caso 2 del expediente en curso, justo después de la primera marca de regla. La hora de envío de cada mensaje tiene que quedar registrada para poder alinear el UI log con los datos de la plataforma.
- Si el Microsoft 365 de la universidad lo permite, la plataforma envía los mensajes ella sola desde la cuenta del jefe. Si no, los envía el experimentador. Ver la incidencia [Mensajes del jefe enviados por la plataforma a Teams (Microsoft Graph): viabilidad e integración](https://github.com/mgrmanu10/tasks_experiment/issues/29).
