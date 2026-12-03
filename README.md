# docs-ingestion

![Demostración animada de la ingesta y su clasificación por carpetas](docs/ingesta-animada.gif)

[Descargar la demo interactiva](docs/ingesta-animada.html) y abrirla en el navegador para avanzar paso a paso.

Una wiki en Markdown y una skill para convertir reuniones, tickets, documentos y notas en conocimiento que se pueda encontrar y mantener.

- [Wiki](wiki/index.md) y [reglas de clasificación](wiki/labels.md).
- [Skill de ingesta](.agents/skills/docs-ingestion/SKILL.md). En Claude Code, abre este repositorio e invoca `/docs-ingestion` con la fuente. Codex descubre la misma skill desde `.agents/skills/` al trabajar en el clon.
- [MCP de lectura](mcp/README.md) para buscar, listar y leer los mismos archivos desde un cliente compatible con MCP.

La wiki puede abrirse en cualquier editor Markdown. El MCP es opcional para la ingesta.

![Árbol de carpetas y documentos de la wiki](docs/wiki-tree.svg)

## Instalar la skill en otro proyecto

Desde la raíz del proyecto de destino, usa la CLI de [skills.sh](https://skills.sh/).

```sh
npx skills add git@github.com:devmasx/docs-ingestion.git --skill docs-ingestion
```

La instalación incorpora la skill y su ejemplo. Para usar la estructura de este repositorio en otro proyecto, copia también `wiki/` o indica al agente la ruta de una wiki existente con su `index.md` y `labels.md`. El MCP se configura por cliente según las instrucciones de su [README](mcp/README.md).
