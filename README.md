# docs-ingestion

![Demostración animada de la ingesta y su clasificación por carpetas](docs/ingesta-animada.gif)

[Descargar la demo interactiva](docs/ingesta-animada.html) y abrirla en el navegador para avanzar paso a paso.

Una wiki en Markdown y una skill para convertir reuniones, tickets, documentos y notas en conocimiento que se pueda encontrar y mantener.

- [Wiki](wiki/index.md) y [reglas de clasificación](wiki/labels.md).
- [Skill de ingesta](.agents/skills/docs-ingestion/SKILL.md). En Claude Code, abre este repositorio e invoca `/docs-ingestion` con la fuente. Codex descubre la misma skill desde `.agents/skills/` al trabajar en el clon.
- [MCP local](mcp/README.md) para configurar la wiki, consultar las notas y guardar la ingesta desde un cliente compatible.

La wiki se puede abrir en cualquier editor Markdown. El MCP se ejecuta en tu máquina mediante stdio, sin despliegue. Por defecto, la ingesta escribe en `wiki/` del clon. Puedes elegir otra carpeta local con `wiki_configure`.

![Árbol de carpetas y documentos de la wiki](docs/wiki-tree.svg)

## Instalar la skill en otro proyecto

Desde la raíz del proyecto de destino, usa la CLI de [skills.sh](https://skills.sh/).

```sh
npx skills add git@github.com:devmasx/docs-ingestion.git --skill docs-ingestion
```

La instalación incorpora la skill y su ejemplo. Conecta el [MCP local](mcp/README.md) en tu cliente para ejecutar la ingesta. Si quieres que escriba en otro proyecto, copia allí la estructura de `wiki/` o elige una wiki existente con `index.md` y `labels.md`, y selecciónala con `wiki_configure`.
