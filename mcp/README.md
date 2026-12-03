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
| `wiki_configure` | Consulta, cambia o restablece el destino activo |
| `wiki_list` | Lista las rutas de las notas, con un prefijo opcional |
| `wiki_read` | Devuelve el Markdown y la revisión de una ruta exacta |
| `wiki_search` | Busca una frase en las rutas y el texto de las notas |
| `wiki_ingest` | Crea o actualiza una nota Markdown en el destino activo |

## Escrituras

La skill prepara el Markdown y llama a `wiki_ingest` una vez por nota. Envía `root` obtenido de `wiki_configure`, una ruta relativa `path`, el `markdown` completo y `expectedRevision`. Usa `null` para crear una nota o la revisión devuelta por `wiki_read` para actualizarla. Si el destino cambió o la revisión ya no coincide, vuelve a leer antes de reintentar. Cada llamada devuelve la ruta, la revisión y si la nota se creó, actualizó o ya tenía ese contenido.

Las rutas usan `/` y terminan en `.md`. Las escrituras crean las subcarpetas necesarias dentro de la wiki y comprueban que la ruta no cruce enlaces simbólicos. El MCP escribe archivos locales. Cada equipo puede revisar y versionar los cambios con su flujo de Git.
