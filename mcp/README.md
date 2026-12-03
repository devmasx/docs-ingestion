# MCP de la wiki

Instala las dependencias con `npm ci` en esta carpeta. Configura un servidor MCP de tipo stdio con el comando `node` y la ruta absoluta a `mcp/server.js` como argumento.

El servidor lee el directorio `wiki/` junto a `mcp/`. Los cambios a un Markdown se ven en la siguiente llamada.

| Herramienta | Uso |
| --- | --- |
| `wiki_list` | Lista las rutas de las notas, con un prefijo opcional |
| `wiki_read` | Devuelve el Markdown de una ruta exacta |
| `wiki_search` | Busca una frase en las rutas y el texto de las notas |
