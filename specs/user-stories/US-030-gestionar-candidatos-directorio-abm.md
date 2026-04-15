# US-030: Gestionar candidatos en el directorio (ABM + busqueda)

## Metadata

| Campo | Valor |
| :--- | :--- |
| **Id** | US-030 |
| **Epica** | E3 — Directorio de candidatos (`candidate`, `candidate_file`) |
| **Dependencias** | **US-002** (modelo multi-tenant y `tenant_id` fiable por request). **US-010** recomendada antes de produccion (JWT Keycloak + roles); hasta entonces puede usarse estrategia dev documentada en US-002. |
| **Acoplado BE+FE** | **si** — contrato API + pantallas reclutador en una misma entrega o rama/PR compartido (`workflows/development_workflow.md`). |
| **Estado refinamiento** | listo para planificar |

## Historia

Como **reclutador** quiero **gestionar candidatos en el directorio** (alta, detalle, edicion, baja y listado con **filtros y paginacion**) para **mantener un talent pool sin vacante obligatoria** y poder vincular candidatos a candidaturas mas adelante (`docs/02.functional_summary.md`).

## Alcance

- **Directorio / talent pool:** candidatos pertenecientes al **tenant** del usuario; pueden existir **sin** `application` (`docs/08.data.md`).
- **Perfil tecnico obligatorio** para esta US (pantalla de administracion): los **cinco casos de uso** de entrada — Create, Update, Delete, FindById, Search paginado — con arquitectura alineada a `docs/07.code_and_technical_design.md` (hexagonal, un caso de uso por puerto de entrada).
- **CV / adjuntos:** la politica detallada de ficheros y tipos vive en `docs/08.data.md` y en **US-031**. En MVP, puede aceptarse **CV opcional en el alta** (multipart) **o** solo metadatos de candidato en esta US y subida de CV exclusivamente en US-031; el plan de ticket debe dejar **una** opcion explícita sin ambiguedad.

## Fuera de alcance

- **Tablero Kanban** de candidatos por etapa en una vacante (historia separada; `docs/14.product_backlog.md`).
- **Autocompletado avanzado** de educacion/experiencia desde catalogos historicos masivos (marcado como fuera de primera iteracion en `docs/02.functional_summary.md`); si se desea, **datalist** o sugerencias locales como mejora menor.
- **Antivirus** de terceros en ficheros (no exigido en v1 segun `docs/08.data.md`).

## Criterios de aceptacion

### Reglas transversales

1. **Dado** un reclutador autenticado en un tenant, **cuando** opera sobre candidatos, **entonces** **todas** las lecturas y mutaciones quedan acotadas a `tenant_id` del contexto de request (ningun endpoint filtra por id de candidato sin comprobar tenant).

2. **Dado** un email de candidato, **cuando** se intenta crear o actualizar de forma que colisione con otro candidato **del mismo tenant**, **entonces** la API responde con error de negocio estable (**ej.** codigo `CANDIDATE_EMAIL_DUPLICATE`) y cuerpo alineado al contrato de errores.

3. **Dado** el listado, **cuando** no hay resultados para los filtros, **entonces** la UI muestra estado **vacio** claro y la API devuelve coleccion vacia con metadatos de paginacion coherentes (`total` 0, `totalPages` acordado).

### Create

4. **Dado** el formulario de alta, **cuando** el usuario envia datos validos (minimo: nombre, apellido, email; opcionales: telefono, direccion, educacion, experiencia; CV segun decision US-030 vs US-031), **entonces** se persiste el candidato y la UI confirma el exito.

5. **Dado** el formulario de alta, **cuando** faltan campos obligatorios o el email es invalido, **entonces** la API responde **400** con `details` por campo y la UI muestra errores asociados a controles (accesibilidad: `aria-invalid`, mensajes vinculados).

### Search (listado paginado + filtros)

6. **Dado** el directorio, **cuando** el usuario abre la vista de listado, **entonces** ve una tabla (o lista equivalente) **paginada** con indicacion de pagina actual, tamano de pagina y total (o texto equivalente).

7. **Dado** el listado, **cuando** el usuario aplica filtros acordados (minimo: texto que busque en nombre/apellido/email; filtros adicionales recomendados: fragmento de email, telefono, educacion), **entonces** los resultados se actualizan y la paginacion se reinicia a la primera pagina salvo especificacion contraria documentada.

8. **Dado** la API de busqueda, **cuando** se envian parametros de paginacion invalidos (pagina menor que 1, tamano excesivo), **entonces** la API valida y responde **400** o aplica limites documentados (clamp de `pageSize` maximo).

### FindById

9. **Dado** un candidato existente del tenant, **cuando** el usuario abre el detalle por id, **entonces** ve todos los campos de ficha necesarios para edicion (alineados al modelo de datos) y el estado de documentos (p. ej. si hay CV) sin exponer rutas internas de almacenamiento al cliente.

10. **Dado** un id inexistente o de otro tenant, **cuando** se solicita detalle, **entonces** la API responde **404** (o **403** si la politica de seguridad prefiere no revelar existencia) de forma documentada.

### Update

11. **Dado** la ficha de candidato, **cuando** el usuario modifica campos permitidos y guarda, **entonces** los cambios persisten y la UI muestra confirmacion; las mismas reglas de validacion que en alta aplican salvo campos inmutables acordados (documentar si `email` es editable).

### Delete

12. **Dado** un candidato sin dependencias que bloqueen borrado (o segun regla de dominio), **cuando** el usuario confirma baja, **entonces** se aplica **baja logica** (`deleted_at`) o fisica segun decision del equipo **documentada en ticket/ADR** y la lista refleja el cambio.

13. **Dado** un candidato con **candidaturas** u otras relaciones que impidan borrado, **cuando** se intenta eliminar, **entonces** la API responde con error de negocio estable y mensaje comprensible para el reclutador.

### No funcionales (minimo)

14. **Dado** un fallo de red o **5xx**, **cuando** el usuario usa directorio o formularios, **entonces** la UI muestra mensaje de error adecuado y opcion de reintentar cuando aplique.

15. **Dado** la vista en viewport movil, **cuando** el usuario navega el listado, **entonces** el contenido es utilizable (p. ej. scroll horizontal de tabla o tarjetas apiladas) sin perder acceso a filtros y paginacion.

## Contrato API

Base: rutas bajo **`/api/v1`**, autenticacion y **tenant** segun US-002 / US-010. Cuerpo de error JSON: `code`, `message`, `traceId`, `details` (validacion) alineado a `docs/07.code_and_technical_design.md` y `docs/02.functional_summary.md`.

| Metodo | Ruta | Proposito |
| :--- | :--- | :--- |
| `POST` | `/api/v1/candidates` | Alta. Cuerpo JSON o **multipart** si incluye CV en esta US. |
| `GET` | `/api/v1/candidates` | **Search** paginado. Query recomendadas: `page`, `pageSize` (max documentado, p. ej. 100), `search` (nombre/apellido/email), `email`, `phone`, `education` (contiene, case-insensitive en PG). |
| `GET` | `/api/v1/candidates/{id}` | Detalle por id **en tenant**. |
| `PATCH` | `/api/v1/candidates/{id}` | Actualizacion parcial de campos permitidos. |
| `DELETE` | `/api/v1/candidates/{id}` | Baja logica o fisica segun dominio. |

**Respuesta de listado (ejemplo de forma):**

```json
{
  "items": [ { "id": "…", "firstName": "…", "lastName": "…", "email": "…", "hasCv": true } ],
  "page": 1,
  "pageSize": 10,
  "total": 42,
  "totalPages": 5
}
```

**Codigos de error estables (ejemplos):** `CANDIDATE_EMAIL_DUPLICATE`, `CANDIDATE_NOT_FOUND`, `CANDIDATE_DELETE_CONFLICT`, `VALIDATION_ERROR`.

El contrato canónico usa el prefijo **`/api/v1`**. Hasta implementar **US-001**, el equipo puede documentar en el README del backend el prefijo efectivo si difiere.

## Datos y reglas

- Entidad **`candidate`**: campos y unicidad **`(tenant_id, email_normalizado)`** en `docs/08.data.md`.
- Adjuntos: tabla / entidad **`candidate_file`** y politica de MIME y tamano en `docs/08.data.md`; relacion con **US-031** si el CV no se gestiona en el POST de creacion.
- Auditoria de cambios criticos: si el producto exige trazabilidad en directorio, referenciar epica de auditoria o AC adicional; no bloquea el MVP si queda explicitamente diferido.

## UI / UX

- **Stack:** **Create React App** + React (`docs/07.code_and_technical_design.md`). Rutas orientativas: area reclutador bajo algo como `/recruiter/candidates`, `/new`, `/:id` (ajustar al routing real en `frontend/src`).
- **Textos** de formularios, listado, filtros, confirmaciones y errores en **espanol**.
- Estados: **carga** (skeleton o mensaje), **vacio** (sin candidatos / sin resultados de filtro), **error** con mensaje claro.
- **Accesibilidad:** etiquetas asociadas, orden de foco, mensajes de error vinculados; objetivo razonable WCAG 2.1 en flujos prioritarios (`docs/02.functional_summary.md`).

## Notas tecnicas

- Backend: feature **`candidates`** en **Express** con casos de uso **CreateCandidate**, **UpdateCandidate**, **DeleteCandidate**, **FindCandidateById**, **SearchCandidates** y puertos de salida segregados (`docs/07.code_and_technical_design.md`).
- **No** exponer rutas de disco ni bucket en respuestas publicas; usar flags tipo `hasCv` o URLs firmadas si en el futuro se sirven descargas autorizadas.
- Tras merge, el **Documenter** puede enlazar esta spec desde `docs/14.product_backlog.md` (columna Detalle).

## Referencias

- `docs/14.product_backlog.md` (E3, US-030, US-031, troceo ABM vs Kanban).
- `docs/02.functional_summary.md`, `docs/08.data.md`, `docs/07.code_and_technical_design.md`.
- `workflows/development_workflow.md` (feature acoplado BE+FE, contrato API).
