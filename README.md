# docs-ingestion

**Tu primera memoria persistente para agentes de IA.** Una wiki personal en Markdown que puedes leer, editar y usar con Obsidian. Guarda lo que quieras recuperar en otra sesión, desde una decisión de proyecto hasta un procedimiento que usas a menudo.

## Guarda tu primera memoria

Con el [MCP local](mcp/README.md) conectado, prueba este recorrido con una decisión real:

1. **Guárdala.** Pásale al agente una nota o conversación y pídele «Usa la skill de ingesta para guardar por qué elegimos esta herramienta y enlaza la fuente». También puedes escribir el archivo Markdown tú mismo o partir de notas que ya tengas.
2. **Léela y corrígela.** Abre `index.md` en la carpeta de la wiki. Sigue el enlace a la decisión y edita el archivo en Obsidian o en tu editor.
3. **Recupérala en otra sesión.** Pregunta «¿Por qué elegimos esta herramienta? Busca la decisión en mi wiki y muéstrame el archivo original». El agente puede buscar y leer tu versión editada desde el MCP.

Los archivos Markdown son la fuente de verdad. Puedes usar la wiki para tus decisiones, notas de aprendizaje y procedimientos personales. La misma carpeta sirve para navegar por la documentación y para recuperar contexto en otra sesión.

![Demostración animada de la ingesta y su clasificación por carpetas](docs/ingesta-animada.gif)

[Descargar la demo interactiva](docs/ingesta-animada.html) y abrirla en el navegador para avanzar paso a paso.

- [Wiki](wiki/index.md) y [reglas de clasificación](wiki/labels.md).
- [Skill de ingesta](.agents/skills/docs-ingestion/SKILL.md). En Claude Code, abre este repositorio e invoca `/docs-ingestion` con la fuente. Codex descubre la misma skill desde `.agents/skills/` al trabajar en el clon.
- [MCP local](mcp/README.md) para configurar la wiki, consultar las notas y guardar la ingesta desde un cliente compatible.

La wiki se puede abrir en cualquier editor Markdown. El MCP se ejecuta en tu máquina mediante stdio, sin despliegue. Por defecto, la ingesta escribe en `wiki/` del clon. Puedes elegir otra carpeta local con `wiki_configure`.

![Árbol de carpetas y documentos de la wiki](docs/wiki-tree.svg)

## Usa la wiki con Obsidian

- **Si estás empezando**, abre la carpeta de la wiki con la opción [Abrir carpeta como bóveda](https://obsidian.md/help/vault) y entra en `index.md`.
- **Si ya tienes una bóveda**, crea dentro una carpeta como `Memoria/`, copia allí el contenido de [`wiki/`](wiki/) y configura esa subcarpeta como destino del MCP. La memoria queda al lado de tus notas personales y puedes enlazarlas desde Obsidian.

Obsidian y el agente trabajan con los mismos archivos locales. Una edición en Obsidian queda disponible para la siguiente lectura del agente sin exportar ni importar notas.

## Búsqueda en la wiki

El MCP ya permite buscar texto y abrir la nota original. La evolución propuesta es un portal web local para navegar y leer la wiki y un índice SQLite FTS5 reconstruible para que el portal y el agente busquen sobre los mismos Markdown.

## Elegir la carpeta de la wiki

Una vez conectado el MCP, puedes decirle al agente **«Usa `/ruta/a/mi-wiki` como carpeta de la wiki»**. El agente llama a `wiki_configure` con `action: "set"` y la ruta absoluta de una carpeta local existente. Si partes de una carpeta vacía, copia allí la plantilla de [`wiki/`](wiki/).

Las consultas y las nuevas ingestas usan la carpeta elegida desde la siguiente llamada. La selección se conserva al reiniciar el MCP. Con `action: "get"` puedes consultar la carpeta activa y con `action: "reset"` volver a `wiki/` del clon.

Si tu cliente tenía abierto el MCP antes de actualizar el repo, reinícialo una vez para que cargue las herramientas nuevas.

## Instalar la skill en otro proyecto

Desde la raíz del proyecto de destino, usa la CLI de [skills.sh](https://skills.sh/).

```sh
npx skills add git@github.com:devmasx/docs-ingestion.git --skill docs-ingestion
```

La instalación incorpora la skill y su ejemplo. Conecta el [MCP local](mcp/README.md) en tu cliente para ejecutar la ingesta. Si quieres que escriba en otro proyecto, copia allí la estructura de `wiki/` o elige una wiki existente con `index.md` y `labels.md`, y selecciónala con `wiki_configure`.
