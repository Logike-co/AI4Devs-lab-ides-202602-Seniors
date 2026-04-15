# Prompts iniciales y trazabilidad del taller LTI (candidatos / US-030)

Este fichero sirve como **punto de entrada** para quien revise la entrega: resume el **flujo seguido** (alineado con el agente [Documenter](specs/.agents/documenter.md)), desde la **documentación de arquitectura** (Simon Brown) y el **backlog de producto**, pasando por la **US enriquecida**, los **planes/tickets**, los **comandos** en `specs/.commands/` y el **workflow** de desarrollo.

---

## Navegación rápida

| Qué | Enlace |
| :--- | :--- |
| Agente **Documenter** (trazabilidad docs / diagramas) | [specs/.agents/documenter.md](specs/.agents/documenter.md) |
| Agente **Software architect** (coherencia `docs/`, ADRs, SRP) | [specs/.agents/software-architect.md](specs/.agents/software-architect.md) |
| Agente **Project Manager** (backlog, US, troceo) | [specs/.agents/project-manager.md](specs/.agents/project-manager.md) |
| Índice documentación arquitectura (`docs/` — 13 temas) | [docs/00.index.md](docs/00.index.md) |
| Guía Simon Brown (metodología) | [guides/guia_simon_brown.md](guides/guia_simon_brown.md) |
| Plantilla documentación arquitectura Simon Brown | [guides/template_architecture_documentation_simon_brown.md](guides/template_architecture_documentation_simon_brown.md) |
| Flujo de desarrollo (trunk-based, PR, CI, roles) | [workflows/development_workflow.md](workflows/development_workflow.md) |
| Historia enriquecida **US-030** (directorio / ABM) | [specs/user-stories/US-030-gestionar-candidatos-directorio-abm.md](specs/user-stories/US-030-gestionar-candidatos-directorio-abm.md) |
| Índice de backlog (fila US-030 en épica E3) | [docs/14.product_backlog.md](docs/14.product_backlog.md) |
| Ticket backend — base de datos | [specs/changes/US-030-database_backend.md](specs/changes/US-030-database_backend.md) |
| Ticket backend — API / casos de uso | [specs/changes/US-030-api_backend.md](specs/changes/US-030-api_backend.md) |
| Ticket frontend | [specs/changes/US-030_frontend.md](specs/changes/US-030_frontend.md) |
| Comando: enriquecer historia | [specs/.commands/enrich-us.md](specs/.commands/enrich-us.md) |
| Comando: plan backend | [specs/.commands/plan-backend-ticket.md](specs/.commands/plan-backend-ticket.md) |
| Comando: plan frontend | [specs/.commands/plan-frontend-ticket.md](specs/.commands/plan-frontend-ticket.md) |
| Comando: implementar backend | [specs/.commands/develop-backend-ticket.md](specs/.commands/develop-backend-ticket.md) |
| Comando: implementar frontend | [specs/.commands/develop-frontend-ticket.md](specs/.commands/develop-frontend-ticket.md) |

---

## Flujo seguido (resumen)

Se siguió el flujo descrito en [**development_workflow.md**](workflows/development_workflow.md): **Fase 0** (arquitectura y backlog de producto con agentes), **Fase 1** (historia enriquecida y planes técnicos), **Fase 2** (implementación acoplada BE+FE donde aplica). Los commits siguen Conventional Commits (ver [commit-message-standards](specs/.agents/rules/commit-message-standards.mdc)).

### Fase 0 — Documentación de arquitectura y product backlog (agentes)

Antes del trabajo sobre la US del directorio de candidatos, se estableció la **línea base documental** del producto LTI ATS:

1. **[Software architect](specs/.agents/software-architect.md)** — Generación y estructuración de la carpeta **[`docs/`](docs/00.index.md)** según el enfoque **C4 / Simon Brown** (trece temas del índice: contexto, funcional, calidad, restricciones, principios, arquitectura de software, diseño técnico, datos, infraestructura, despliegue, operación, desarrollo, ADRs, etc.). Referencias metodológicas: [guía Simon Brown](guides/guia_simon_brown.md) y [plantilla](guides/template_architecture_documentation_simon_brown.md). El arquitecto alinea el contenido con dominio multi-tenant, stack objetivo y principios en `docs/05`–`docs/08` y `docs/07` (SRP, perfil CRUD admin cuando aplique).

2. **[Project Manager](specs/.agents/project-manager.md)** — A partir de esa documentación (`docs/01`–`docs/13`, en especial contexto funcional y datos), elaboración del **[Product Backlog](docs/14.product_backlog.md)**: épicas, historias de usuario de referencia (p. ej. **US-030** en E3), dependencias entre dominios, ondas de ejecución y reglas de troceo (ABM frente a Kanban). El PM mantiene `docs/14` como **índice**; el detalle enriquecido de cada US vive en `specs/user-stories/` y se enlaza desde la columna **Detalle** (véase [README de user-stories](specs/user-stories/README.md)).

Esta fase proporciona el **contexto** que alimenta después **[enrich-us](specs/.commands/enrich-us.md)** (criterios y contrato API alineados a `docs/02`, `docs/07`, `docs/08`).

### Fase 1 — Definición y planificación (comandos)

3. **[enrich-us.md](specs/.commands/enrich-us.md)** — Enriquecimiento de la historia **US-030** alineada al backlog y a `docs/` (criterios, contrato API, datos, UI). Resultado persistido en la [spec US-030](specs/user-stories/US-030-gestionar-candidatos-directorio-abm.md) y enlace desde [docs/14](docs/14.product_backlog.md).

4. **[plan-backend-ticket.md](specs/.commands/plan-backend-ticket.md)** — Generación de **dos** planes backend para el desarrollador backend:
   - [US-030-database_backend.md](specs/changes/US-030-database_backend.md) (Prisma / PostgreSQL / migraciones).
   - [US-030-api_backend.md](specs/changes/US-030-api_backend.md) (REST, casos de uso, tenant, multipart donde aplique).

5. **[plan-frontend-ticket.md](specs/.commands/plan-frontend-ticket.md)** — Plan frontend: [US-030_frontend.md](specs/changes/US-030_frontend.md) (rutas, componentes, integración API, accesibilidad; variante CRA para el laboratorio).

### Fase 2 — Implementación (comandos)

Tras tener la **US enriquecida** y los **planes** en `specs/changes/`, se utilizaron:

6. **[develop-backend-ticket.md](specs/.commands/develop-backend-ticket.md)** — Implementación backend según los planes (esquema, endpoints, validación, listado/filtros/paginación cuando corresponda al alcance del taller y de US-030).

7. **[develop-frontend-ticket.md](specs/.commands/develop-frontend-ticket.md)** — Implementación frontend (panel / directorio, formulario de alta, UX del enunciado del taller y criterios de la US).

Orden recomendado del **workflow**: contrato API acordado entre BE y FE, rama corta desde `main`, PR único si el feature está acoplado (véase diagrama de secuencia en [development_workflow.md](workflows/development_workflow.md)).

---

## Relación con el enunciado del taller LIDR

El taller pedía **tres tareas técnicas** (interfaz, backend, base de datos) sobre **añadir candidato** al ATS. La línea de producto se alineó con **US-030** (directorio completo: ABM + búsqueda). Los **prompts en bruto** del troceo inicial del taller siguen en el [Anexo](#anexo-prompts-en-bruto-del-taller-inicial); la **fuente canónica** de requisitos para planificar es la [spec US-030](specs/user-stories/US-030-gestionar-candidatos-directorio-abm.md).

---

## Notas para la entrega LIDR

- Rama sugerida: `solved-iniciales` (o la acordada con el curso).
- Incluir en el PR este fichero, cambios en `backend/`, `frontend/` (y migraciones Prisma) según el alcance implementado.
- Antes de la demo: `docker compose up -d`, `cd backend && npx prisma migrate deploy && npx prisma generate`, backend en **3010** y frontend en **3000** (ajustar si tu `.env` difiere).
