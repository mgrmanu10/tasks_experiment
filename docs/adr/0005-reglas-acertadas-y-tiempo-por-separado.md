# Reglas acertadas y tiempo por separado

Al terminar, el participante ve dos cifras por separado, en cada expediente y en total: cuántas reglas acertó y cuánto tardó. La clasificación pone primero a quien más reglas acierta; a igualdad, a quien menos tarda en total, y a igualdad, a quien terminó antes. Encaja con la instrucción que ya recibe el participante: «lo más rápido posible sin cometer errores».

- **Reglas acertadas** son las bien juzgadas, aciertos (`HIT`) y rechazos correctos (`CORRECT_REJECTION`): de 3 o de 6 en un caso, de 9 o de 18 en un expediente y de 162 en total, con su porcentaje. Todo se cuenta en reglas, también en el expediente, cuya precisión contaba antes casos enteros (2 de 3 casos, 66,7 %) mientras que la global contaba reglas.
- **Tiempo** es el tiempo activo en los casos: la suma de sus tramos en milisegundos, el mismo que `TimeSpent_Ms` y `Time_Ms` de las exportaciones, así que lo que ve el participante, el PDF y los CSV coinciden. El de un expediente es la suma de sus 3 casos, y el total, la de los 36 casos experimentales, sin el calentamiento. Se muestra como m:ss; en los casos del PDF, en segundos con un decimal.

Hasta el 23 de noviembre de 2026, la puntuación era el «rendimiento»: la precisión de cada caso dividida por sus segundos, con un mínimo de 1 s, y su media en el expediente y en los 36 casos. No se leía de un vistazo, porque es precisión por segundo con cuatro decimales (0,0543 en la prueba simulada de ese día), y premiaba la prisa por encima de la precisión: un caso Fácil hecho en 2 s con 2 de 3 reglas bien puntuaba 0,33; el mismo caso hecho con cuidado, en 12 s y con 3 de 3, 0,083. Y el participante puede ver la clasificación desde la pantalla de inicio. El investigador eligió esta opción entre tres porque se explica fácil y el lector del artículo la entiende.

## Opciones descartadas

- **Puntos con bonus de tiempo**: cada regla acertada da puntos, y terminar antes, un extra. Vuelve a juntar las reglas acertadas y el tiempo en una sola cifra.
- **Reglas acertadas por minuto**: se lee mejor que la precisión por segundo, pero sigue siendo un cociente entre las reglas acertadas y el tiempo.

## Consecuencias

- La base de datos ya no guarda `casePerformance`. En una base existente, `npx prisma db push --accept-data-loss` quita esa columna, y solo esa; después hay que reiniciar la aplicación.
- Las exportaciones pierden `Case_Performance` (`cases.csv`), `Dossier_Performance` (`dossiers.csv`), `Mean_Performance` (`conditions.csv`) y `Global_Performance` (`global.csv`). `dossiers.csv` gana `Correct_Rules`, `Total_Rules` y `Time_Ms`, y `global.csv`, `Correct_Rules`, `Total_Rules` y `Total_Time_Ms`, que sustituye a `Total_Time_Secs`, una suma de segundos truncados. Las cabeceras de esos cuatro ficheros cambian: `npm run aggregate` deja fuera de cada tabla a los participantes cuya cabecera no coincide con la del primero, así que no hay que mezclar exportaciones de antes y de después.
- Para analizar, la precisión y el tiempo ya se exportaban por separado, y los compuestos velocidad–precisión habituales (IES, RCS) siguen en `npm run analysis`.
- La subescala «Rendimiento» (Performance) del NASA-TLX no cambia: es otra cosa.
