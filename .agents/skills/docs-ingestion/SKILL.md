---
name: docs-ingestion
description: Incorpora reuniones, tickets, documentos o texto a una wiki Markdown, separa hechos, sucesos, procedimientos y decisiones, resuelve duplicados y elige la nota y carpeta canónicas.
---

# Ingesta de documentación

1. Lee la fuente completa. Localiza la wiki de destino en el proyecto o en la ruta indicada por el usuario. Lee `wiki/index.md` y `wiki/labels.md` desde la raíz de ese proyecto. Si hay varias wikis posibles o falta la de destino, confirma la ruta antes de escribir. Si tienes `wiki_search`, `wiki_read` y `wiki_list`, úsalos para descubrir notas. En caso contrario, lee y busca los Markdown directamente.
2. Extrae afirmaciones por separado. Registra la fuente, fecha del contenido y si cada afirmación describe lo sucedido, algo vigente, un procedimiento, una decisión aprobada o una propuesta. Conserva como pendiente lo que no se pueda verificar.
3. Identifica qué nota es dueña de cada afirmación. Busca por tema y lee las candidatas antes de crear una nota. Lo confirmado se enlaza. Lo nuevo se añade a la nota canónica o crea una nota si cubre un tema nuevo. Si dos fuentes discrepan sobre lo vigente, presenta ambas y conserva el dato existente hasta que se aclare.
4. Si la fuente mezcla memorias, reparte su contenido. Una reunión conserva lo dicho en `History/Meetings/`. Un incidente conserva su cronología en `History/incidents/` y enlaza su procedimiento en `Processes/Runbooks/`. Guarda la necesidad y su evidencia en `Opportunities/`. Si el equipo quiere evaluar una solución transversal, crea una nota `type: decision` con `status: proposed` en `Decisions/` y enlázala a la oportunidad. Si afecta a un solo servicio, enlaza a su ADR cuando exista. Actualiza una nota de arquitectura solo si la fuente respalda que describe el estado actual. Un archivo histórico queda en `History/Records/` hasta que alguien confirme qué sigue vigente.
5. Escribe una nota por tema con `type`, `tags` y `summary` en el frontmatter, fuente trazable y enlaces Markdown relativos. Lee las notas vecinas para seguir su formato. Añade al índice las nuevas entradas que ayuden a encontrarlas. Comprueba los enlaces y resume las notas creadas, las actualizadas y las afirmaciones abiertas.

Consulta el [ejemplo de ingesta](references/example.md) cuando una fuente mezcle un incidente, un procedimiento y una propuesta.
