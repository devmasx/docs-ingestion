---
name: docs-ingestion
description: Incorpora reuniones, tickets, documentos o texto a una wiki Markdown, separa hechos, sucesos, procedimientos y decisiones, resuelve duplicados y elige la nota y carpeta canónicas.
---

# Ingesta de documentación

1. Lee la fuente completa y consulta `wiki_configure` con `action: get`. Conserva el `root` devuelto para todas las escrituras. Si el usuario elige otra carpeta local, usa `wiki_configure` con `action: set` y su ruta absoluta. Lee `index.md` y `labels.md` con `wiki_read`. Si faltan las reglas de clasificación, indica cómo inicializar la carpeta con la plantilla de `wiki/`. Si el MCP no está conectado, explica cómo conectarlo antes de guardar.
2. Extrae afirmaciones por separado. Registra la fuente, fecha del contenido y si cada afirmación describe lo sucedido, algo vigente, un procedimiento, una decisión aprobada o una propuesta. Conserva como pendiente lo que no se pueda verificar.
3. Identifica qué nota es dueña de cada afirmación. Busca por tema con `wiki_search` o `wiki_list` y lee las candidatas con `wiki_read` antes de crear una nota. Lo confirmado se enlaza. Lo nuevo se añade a la nota canónica o crea una nota si cubre un tema nuevo. Si dos fuentes discrepan sobre lo vigente, presenta ambas y conserva el dato existente hasta que se aclare.
4. Si la fuente mezcla memorias, reparte su contenido. Una reunión conserva lo dicho en `History/Meetings/`. Un incidente conserva su cronología en `History/incidents/` y enlaza su procedimiento en `Processes/Runbooks/`. Guarda la necesidad y su evidencia en `Opportunities/`. Si el equipo quiere evaluar una solución transversal, crea una nota `type: decision` con `status: proposed` en `Decisions/` y enlázala a la oportunidad. Si afecta a un solo servicio, enlaza a su ADR cuando exista. Actualiza una nota de arquitectura solo si la fuente respalda que describe el estado actual. Un archivo histórico queda en `History/Records/` hasta que alguien confirme qué sigue vigente.
5. Prepara una nota por tema con `type`, `tags` y `summary` en el frontmatter, fuente trazable y enlaces Markdown relativos. Lee las notas vecinas para seguir su formato. Llama a `wiki_ingest` por cada nota con el `root` inicial, la ruta relativa en `path`, el Markdown completo y `expectedRevision`. Usa `null` para una nota nueva o la revisión que devolvió `wiki_read` para una nota existente. Si cambió el contenido, vuelve a leer y concilia antes de reintentar. Si cambió el destino, confírmalo antes de escribir.
6. Si el índice necesita enlaces nuevos, actualízalo mediante `wiki_ingest` con su revisión. Comprueba los enlaces y resume las escrituras confirmadas por el MCP, los conflictos y lo que quede pendiente.

Consulta el [ejemplo de ingesta](references/example.md) cuando una fuente mezcle un incidente, un procedimiento y una propuesta.
