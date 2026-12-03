---
name: docs-ingestion
description: Incorpora reuniones, tickets, documentos o texto a una wiki Markdown, separa hechos, sucesos, procedimientos y decisiones, resuelve duplicados y elige la nota y carpeta canónicas.
---

# Ingesta de documentación

## Elegir una wiki

En clientes con comandos de barra, usa `/docs-ingestion` con los subcomandos siguientes. Acepta las mismas instrucciones en lenguaje natural. Ejecuta el subcomando y devuelve la ruta resuelta, sin iniciar una ingesta.

- `use <perfil>`: llama a `wiki_configure` con `action: get` y `profile`. Usa ese perfil para las operaciones de esta conversación hasta que el usuario elija otro o cambie de carpeta de trabajo.
- `auto`: vuelve a detectar la wiki desde la carpeta de trabajo. Descarta el perfil elegido en la conversación.
- `where`: consulta y muestra el perfil, si lo hay, y la ruta resuelta para el contexto actual.
- `pull` o `push`: usa la skill `wiki-sync` para sincronizar la wiki de este contexto.
- `list`: muestra los perfiles guardados mediante `wiki_configure` con `action: list`.
- `save <perfil> <ruta absoluta>`: guarda el perfil mediante `wiki_configure` con `action: save`. La carpeta debe existir.

Para detectar la wiki automáticamente, pasa `cwd` con la ruta absoluta de la carpeta de trabajo del usuario, incluso si es un subdirectorio. Usa la carpeta de trabajo que comunica el cliente o aquella a la que el usuario pidió moverse. Si no está disponible, determina la ruta con `pwd` cuando el cliente permita ejecutar comandos en el workspace. Si hay un perfil explícito, pasa `profile`. Usa el mismo selector en `wiki_configure`, `wiki_list`, `wiki_read`, `wiki_search` y `wiki_ingest`. Resuelve de nuevo el contexto al comenzar cada tarea. Si la configuración devuelve `source: default`, indica que se usará la wiki predeterminada antes de guardar. Usa `action: set` solo cuando el usuario pida cambiar esa configuración predeterminada.

En el primer uso de cada wiki durante una conversación, antes de leer o guardar documentación, consulta `wiki_sync_config` con el mismo selector. Si hay sincronización configurada, usa la skill `wiki-sync` para intentar el pull según `pull_on_open`. Si falta la skill o la conexión, indica qué falta y sigue con las notas locales disponibles. Los subcomandos de inspección como `where` y `list` solo muestran información.

## Guardar documentación

1. Lee la fuente completa y resuelve la wiki con `wiki_configure` y `action: get` según el contexto anterior. Conserva el `root` devuelto para todas las escrituras. Lee `index.md` y `labels.md` con `wiki_read`. Si faltan las reglas de clasificación, indica cómo inicializar la carpeta con la plantilla de `wiki/`. Si el MCP no está conectado, explica cómo conectarlo antes de guardar.
2. Extrae afirmaciones por separado. Registra la fuente, fecha del contenido y si cada afirmación describe lo sucedido, algo vigente, un procedimiento, una decisión aprobada o una propuesta. Conserva como pendiente lo que no se pueda verificar.
3. Identifica qué nota es dueña de cada afirmación. Busca por tema con `wiki_search` o `wiki_list` y lee las candidatas con `wiki_read` antes de crear una nota. Lo confirmado se enlaza. Lo nuevo se añade a la nota canónica o crea una nota si cubre un tema nuevo. Si dos fuentes discrepan sobre lo vigente, presenta ambas y conserva el dato existente hasta que se aclare.
4. Si la fuente mezcla memorias, reparte su contenido. Una reunión conserva lo dicho en `History/Meetings/`. Un incidente conserva su cronología en `History/incidents/` y enlaza su procedimiento en `Processes/Runbooks/`. Guarda la necesidad y su evidencia en `Opportunities/`. Si el equipo quiere evaluar una solución transversal, crea una nota `type: decision` con `status: proposed` en `Decisions/` y enlázala a la oportunidad. Si afecta a un solo servicio, enlaza a su ADR cuando exista. Actualiza una nota de arquitectura solo si la fuente respalda que describe el estado actual. Un archivo histórico queda en `History/Records/` hasta que alguien confirme qué sigue vigente.
5. Prepara una nota por tema con `type`, `tags` y `summary` en el frontmatter, fuente trazable y enlaces Markdown relativos. Lee las notas vecinas para seguir su formato. Llama a `wiki_ingest` por cada nota con el `root` inicial, la ruta relativa en `path`, el Markdown completo y `expectedRevision`. Usa `null` para una nota nueva o la revisión que devolvió `wiki_read` para una nota existente. Si cambió el contenido, vuelve a leer y concilia antes de reintentar. Si cambió el destino, confírmalo antes de escribir.
6. Si el índice necesita enlaces nuevos, actualízalo mediante `wiki_ingest` con su revisión. Comprueba los enlaces y resume las escrituras confirmadas por el MCP, los conflictos y lo que quede pendiente.

Consulta el [ejemplo de ingesta](references/example.md) cuando una fuente mezcle un incidente, un procedimiento y una propuesta.
