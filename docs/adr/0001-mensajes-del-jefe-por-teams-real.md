# Mensajes del jefe por el Microsoft Teams real

Los mensajes del jefe (asignaciones de expedientes e interrupciones) llegan al participante por el Microsoft Teams real, no por una ventana de chat simulada dentro de la plataforma. Una ventana simulada sería más precisa y mantendría el navegador siempre en primer plano, pero dejaría fuera del UI log la interacción del participante con Teams (la notificación, el clic, la lectura), que debe quedar registrada como la de cualquier otra aplicación del puesto de trabajo.

## Consecuencias

- El navegador puede pasar a segundo plano mientras el participante usa Teams, así que los relojes de la plataforma deben medir hora real y no contar tics.
- El momento de cada interrupción no lo marca la interfaz, sino un criterio fijo: durante el caso 2 del expediente en curso, justo después de la primera marca de regla.
- Los mensajes los envía el experimentador a mano en Teams, en la secuencia de `messages.py`. Sigue la pantalla del participante desde otro ordenador y usa un cronómetro para los 60 s tras cada NASA-TLX.
- La plataforma no registra la hora de envío de los mensajes. La registra `messages.py`, en el ordenador del experimentador (ver la segunda enmienda).

## Enmienda (19 de noviembre de 2026)

Hasta esta fecha, el ADR pedía registrar la hora de envío de cada mensaje para alinear el UI log con los datos de la plataforma, y preveía que la plataforma enviara los mensajes ella sola desde la cuenta del jefe si el Microsoft 365 de la universidad lo permitía. El investigador decidió no registrar la hora de envío: el experimentador no tiene acceso a la plataforma durante la sesión, y los envía a mano.

Consecuencias de la enmienda:

- Un cambio de expediente que el jefe no pidió no se distingue de uno pedido, porque no hay hora de los mensajes.
- `BOSS_MESSAGE_SENT` sigue reservado en el registro de eventos, sin uso.
- El envío automático por Microsoft Graph queda como mejora futura, en manos de una persona: [Mensajes del jefe enviados por la plataforma a Teams (Microsoft Graph): viabilidad e integración](https://github.com/mgrmanu10/tasks_experiment/issues/29). Si se implementa, este ADR se vuelve a revisar.

## Segunda enmienda (24 de noviembre de 2026)

La hora de envío vuelve a registrarse, pero no en la plataforma: el participante trabaja con la plataforma en su portátil, y el experimentador, desde otro ordenador, ejecuta `messages.py`, que le guía mensaje a mensaje y guarda en su log la hora a la que marca cada uno como enviado, con el reloj de ese ordenador ([#29](https://github.com/mgrmanu10/tasks_experiment/issues/29)). Se descartaron el envío automático por Microsoft Graph y por Power Automate, que dependen de permisos del tenant de la universidad que nadie ha comprobado, y un robot de escritorio sobre Teams, frágil y que además necesita saber cuándo enviar.

Consecuencias de la segunda enmienda:

- Con la hora de cada mensaje, un cambio de expediente que el jefe no pidió se distingue de uno pedido, dentro del margen de la sincronización de los relojes de los dos ordenadores, que se sincronizan antes de cada sesión, y del retraso hasta que el experimentador pulsa Enter.
- `BOSS_MESSAGE_SENT` sigue reservado en el registro de eventos, sin uso: la hora está en el log de `messages.py`, no en la base de datos.
- Fuera de las urgencias, cada mensaje sale 60 s después del NASA-TLX del último expediente terminado, también entre bloques. En el calentamiento y al terminar la línea base no hay espera fija.
