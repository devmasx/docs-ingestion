# MCP local de la wiki

El servidor arranca en tu máquina como proceso stdio y usa tus archivos locales. No requiere desplegar un servicio ni configurar una base de datos. Cada cliente MCP inicia su propio proceso.

Desde el clon, instala las dependencias con `npm ci --prefix mcp`. Registra un servidor de tipo stdio con el comando `node` y la ruta absoluta a `mcp/server.js` como argumento.

```json
{
  "mcpServers": {
    "docs-ingestion": {
      "command": "node",
      "args": ["/ruta/al/clon/docs-ingestion/mcp/server.js"]
    }
  }
}
```

## Carpeta activa

Por defecto, el backend `filesystem` lee y escribe en `wiki/` junto a `mcp/` en el clon. Para usar otra wiki, pide al cliente que llame a `wiki_configure` con una carpeta local existente y su ruta absoluta.

```json
{
  "action": "set",
  "backend": "filesystem",
  "root": "/ruta/a/mi-wiki"
}
```

La ruta apunta directamente a la carpeta que contiene `index.md` y `labels.md`. Si partes de una carpeta vacía, copia allí el contenido de `wiki/` para conservar la estructura y las reglas de clasificación. Cambiar la carpeta selecciona otra wiki y conserva las notas en sus ubicaciones originales.

La selección persiste en `mcp/.wiki-config.json`, un archivo local ignorado por Git y compartido por los clientes que arrancan el mismo clon. `{"action":"get"}` consulta la selección y `{"action":"reset"}` vuelve a la wiki del clon. El servidor aplica los cambios en la siguiente llamada. Cada operación usa el backend activo. El disponible hoy es `filesystem`.

| Herramienta | Uso |
| --- | --- |
| `wiki_configure` | Consulta y cambia el destino activo, gestiona perfiles o restablece la wiki del clon |
| `wiki_list` | Lista las rutas de las notas, con un prefijo opcional |
| `wiki_read` | Devuelve el Markdown y la revisión de una ruta exacta |
| `wiki_doctor` | Checks wiki selection, required Markdown files, and SQLite FTS5 in memory without writes or sync |
| `wiki_search` | Actualiza el índice SQLite FTS5 y busca en las rutas y el texto de las notas |
| `wiki_sync_config` | Lee el `sync.yml` de la wiki seleccionada para que la skill ejecute la sincronización |
| `wiki_reindex` | Relee todos los Markdown de la wiki seleccionada para reconstruir su índice |
| `wiki_ingest` | Crea o actualiza una nota Markdown en el destino activo |

## Contextos de wiki

El cliente puede enviar `cwd` con la ruta absoluta de su carpeta de trabajo. El MCP busca desde ahí hacia arriba la primera `.wiki/` o `.wiki.json`. En el mismo nivel tiene prioridad `.wiki.json`. Con `{"root":"docs"}` en ese archivo, la wiki es `docs/` dentro del proyecto. La ruta debe ser relativa y quedar dentro de la carpeta del marcador. Si falta toda configuración de proyecto, se usa la wiki predeterminada. Si el marcador es inválido, la llamada falla para que el agente pueda mostrar el problema.

`wiki_configure` con `action: get` y `cwd` indica la ruta, el origen de la selección y la carpeta de proyecto cuando se detecta una wiki. Pasa el mismo `cwd` a `wiki_list`, `wiki_read`, `wiki_search` y `wiki_ingest`. Si el usuario elige un perfil explícito, pasa `profile` en todas esas llamadas. El perfil explícito tiene prioridad sobre `cwd`. Cada cliente puede resolver su propio contexto con el mismo servidor instalado.

| Operación | Argumentos de `wiki_configure` |
| --- | --- |
| Detectar la wiki desde el proyecto | `{"action":"get","cwd":"/ruta/absoluta/cliente/app"}` |
| Guardar un perfil | `{"action":"save","profile":"trabajo","root":"/ruta/absoluta/trabajo"}` |
| Consultar un perfil para una conversación | `{"action":"get","profile":"trabajo"}` |
| Listar perfiles y carpetas | `{"action":"list"}` |
| Establecer el perfil predeterminado | `{"action":"use","profile":"trabajo"}` |
| Restablecer la wiki predeterminada del clon | `{"action":"reset"}` |

Los nombres usan hasta 48 letras minúsculas, dígitos, guiones y guiones bajos, con una letra o un dígito al principio. Los perfiles se guardan en `mcp/.wiki-profiles/`, ignorada por Git. `reset` conserva los perfiles guardados. Las operaciones sin `cwd` ni `profile` mantienen el comportamiento anterior y usan el destino predeterminado.

## Escrituras

La skill prepara el Markdown y llama a `wiki_ingest` una vez por nota. Envía `root` obtenido de `wiki_configure`, una ruta relativa `path`, el `markdown` completo y `expectedRevision`. Usa `null` para crear una nota o la revisión devuelta por `wiki_read` para actualizarla. Si el destino cambió o la revisión ya no coincide, vuelve a leer antes de reintentar. Cada llamada devuelve la ruta, la revisión y si la nota se creó, actualizó o ya tenía ese contenido.

Las rutas usan `/` y terminan en `.md`. Las escrituras crean las subcarpetas necesarias dentro de la wiki y comprueban que la ruta no cruce enlaces simbólicos. El MCP escribe archivos locales. Cada equipo puede revisar y versionar los cambios con su flujo de Git.

## Almacenamiento e índice

Los Markdown locales son la fuente de verdad. La búsqueda usa Node.js 22.13 o posterior con SQLite FTS5. Antes de buscar, el MCP revisa los archivos nuevos, editados, eliminados o movidos. Solo relee el contenido de los archivos que han cambiado. `wiki_reindex` fuerza una lectura completa y acepta los mismos selectores `cwd` y `profile`. Cada combinación de backend y destino tiene su propio archivo de índice en `mcp/.wiki-index/`, ignorado por Git. El índice contiene texto de las notas y se vuelve a crear si se elimina con el servidor detenido.

`storage.js` registra los adaptadores. Cada adaptador resuelve su identificador de destino con `resolveRoot` y abre un almacén con `list`, `read` y `write`. El almacén conserva las rutas relativas y el contrato de revisión de las notas. Puede ofrecer `listIndexEntries` con una marca por archivo para evitar releer contenido sin cambios. La búsqueda usa este contrato independientemente del adaptador. Hoy se incluye el adaptador de archivos locales. La [sincronización](../README.md#sync-across-computers) se ejecuta en el agente mediante las skills de proveedor. `wiki_sync_config` lee la configuración de la wiki local seleccionada. Los MCP de proveedor se conectan por separado y gestionan sus credenciales.
