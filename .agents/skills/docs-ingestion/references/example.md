# Ejemplo de ingesta

Una transcripción ficticia dice que el martes falló una exportación, que se recuperó repitiendo el trabajo y verificando el total de filas, y que el equipo estudiará un botón de reintento.

| Afirmación | Destino |
| --- | --- |
| El martes falló la exportación y después se recuperó | `History/incidents/exportacion-interrumpida.md`, con fecha, impacto conocido y cronología |
| Se repite el trabajo y se compara el total de filas para verificar la recuperación | `Processes/Runbooks/exportaciones/repetir-exportacion.md`, si el procedimiento está verificado |
| El reintento manual cuesta tiempo y requiere intervención | `Opportunities/reintento-de-exportaciones.md`, con el impacto que respalde la fuente |
| Se propuso un botón de reintento | `Decisions/boton-de-reintento.md`, con `status: proposed` y enlazada a la oportunidad |

Si la reunión necesita quedar registrada, su acta en `History/Meetings/` enlaza estas notas. La nota de arquitectura del servicio conserva la descripción vigente hasta que se apruebe y aplique un cambio.
