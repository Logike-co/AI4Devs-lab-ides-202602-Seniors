# Frontend Implementation Plan: US-030 Directorio de candidatos (ABM + búsqueda)

## 1. Header

- **Fuente:** `specs/user-stories/US-030-gestionar-candidatos-directorio-abm.md`.
- **Acoplado BE+FE:** **sí** — coordinar con `specs/changes/US-030-database_backend.md` y `specs/changes/US-030-api_backend.md`; **misma rama y PR único** si el equipo entrega el feature junto (`workflows/development_workflow.md`).
- **Id backlog:** **US-030** (referencia “US-30” = misma historia).

## 2. Overview

- **Comportamiento:** el **reclutador** gestiona el **directorio de candidatos** sin vacante obligatoria: **listado paginado** con **filtros**, **alta** (formulario + CV opcional según contrato API), **detalle/ficha** para lectura y **edición**, y **baja** con confirmación. Mensajes de éxito y error en **español**, tono claro y operativo.
- **Copy:** formularios, filtros, tabla, paginación, confirmaciones, errores de validación y de red en español; **código** (nombres de variables, componentes) en inglés.
- **Fuera de alcance FE:** Kanban de candidaturas; portal del candidato; autocompletado masivo desde catálogos históricos (datalist local opcional).

## 3. Architecture context

### `frontend/` — Create React App

- **Estructura sugerida:** paginas o vistas bajo `frontend/src/` con **React Router** si el proyecto ya lo usa, o una app de flujo por pasos (listado → formulario) según el estado del repo.

  | Vista / ruta (ejemplo) | Propósito |
  | :--- | :--- |
  | `/candidates` o `/recruiter/candidates` | Listado + filtros + paginación |
  | `.../new` | Alta |
  | `.../:id` | Detalle + edición |

- **Componentes:** filtros con debounce, paginación, formularios controlados, subida de fichero, diálogo de borrado, mensajes de éxito/error.
- **Data fetching:** `fetch` hacia la API; URL base desde **`REACT_APP_API_URL`** o **proxy** en `package.json` de CRA hacia el backend (p. ej. `localhost:3010`).
- **Tipos:** `frontend/src/types/candidate.ts` (o similar) alineados al contrato backend u OpenAPI cuando exista.

- **SRP (componentes / módulos sugeridos)**

  | Pieza | Responsabilidad |
  | :--- | :--- |
  | `CandidateFilters` | Solo UI + estado local de filtros; emite `onChange` o recibe props controladas |
  | `CandidatesTable` | Presentación de filas + acciones (editar / eliminar) |
  | `PaginationControls` | Página actual, tamaño, callbacks |
  | `CandidateForm` | Campos comunes alta/edición; validación zod; submit multipart o JSON |
  | `useCandidatesList` hook (opcional) | Construir query string, `page`/`pageSize`, manejo loading/error |
  | `api/candidatesClient.ts` | Funciones `search`, `getById`, `create`, `update`, `remove` |

  Evitar un único componente monolítico de cientos de líneas; extraer según `docs/05.design_principles.md` y `specs/.agents/rules/frontend-standards.mdc`.

## 4. Implementation steps

### Step 0: Branch

- `git pull origin main` → `git checkout -b feature/US-030-candidates-frontend` (**mismo nombre de rama** que backend si PR acoplado).

### Step 1: Capa API cliente

- **Archivo:** `src/api/candidates.ts` (o equivalente bajo `frontend/src`).
- **Acción:** funciones tipadas que llamen a:
  - `GET /api/v1/candidates?...` (search)
  - `GET /api/v1/candidates/:id`
  - `POST /api/v1/candidates` (JSON o `FormData` si multipart)
  - `PATCH /api/v1/candidates/:id`
  - `DELETE /api/v1/candidates/:id`
- Mapear cuerpos de error `{ code, message, details }` a mensajes UI en español cuando sea posible.
- Si el prefijo aun no es `/api/v1`, usar la base URL documentada en el README del backend hasta US-001.

### Step 2: Esquemas zod

- **Archivo:** `src/validation/candidate.ts` (o junto al formulario).
- Campos: `firstName`, `lastName`, `email` (obligatorios + formato email), opcionales `phone`, `address`, `education`, `workExperience`; archivo CV opcional con validación de tipo/tamaño en cliente.

### Step 3: Página listado

- Filtros: búsqueda global (nombre/correo), fragmento email, teléfono, educación (alineado a query params del backend).
- Debounce en búsqueda (~300–400 ms).
- Al cambiar filtros, resetear a **página 1**.
- Selector **tamaño de página** (10 / 25 / 50) si el backend lo soporta.
- Estados: **loading**, **vacío**, **error** con **Reintentar**.
- Tabla semántica `<table>`; en móvil scroll horizontal o tarjetas apiladas.
- Botón o enlace **muy visible** “Añadir candidato”.

### Step 4: Página alta

- Formulario con todos los campos de la US; **CV** input file `accept` PDF/DOCX; hint de tamaño máximo.
- Tras **201**, mensaje de éxito y navegación al directorio o toast.
- Errores **400** / **409** según contrato.

### Step 5: Página detalle / edición

- Carga inicial: si **404**, pantalla “Candidato no encontrado”.
- Formulario reutilizando `CandidateForm` en modo `edit`.
- **PATCH** parcial; alinear editabilidad del **email** con el ticket API.

### Step 6: Eliminación

- Modal o confirmación; **DELETE**; manejo de **409** `CANDIDATE_DELETE_CONFLICT`.

### Step 7: Accesibilidad

- `label` + `htmlFor`, `aria-invalid`, `aria-describedby`, `aria-live` en alertas.

### Step N+1: Documentation

- **README** del frontend o raiz: rutas y variable de entorno de API.

## 5. Testing

- **Jest** + Testing Library: funciones puras (query params, mapeo de errores, zod) en `*.test.ts`.
- **Playwright** si existe en el repo: flujo mínimo listado + crear candidato.
- **Manual:** checklist de la US (listado, filtros, alta, edición, borrado, móvil).

## 6. API integration

| Acción UI | Método | Ruta | Notas |
| :--- | :--- | :--- | :--- |
| Listar / filtrar | `GET` | `/api/v1/candidates` | Query: `page`, `pageSize`, `search`, `email`, `phone`, `education` |
| Detalle | `GET` | `/api/v1/candidates/:id` | |
| Alta | `POST` | `/api/v1/candidates` | `multipart/form-data` o JSON según backend |
| Editar | `PATCH` | `/api/v1/candidates/:id` | |
| Borrar | `DELETE` | `/api/v1/candidates/:id` | |

- **Auth:** cuando US-011 esté activa, adjuntar Bearer u otra cabecera según diseño OIDC; hasta entonces, seguir estrategia dev documentada en US-002 si aplica.

## 7. Verification

- `npm run lint`, `npm test`, `npm run build` en **`frontend/`** (segun `package.json`).
- PR a **`main`**; CI verde cuando exista workflow.

## Referencias

- `specs/user-stories/US-030-gestionar-candidatos-directorio-abm.md`
- `specs/changes/US-030-api_backend.md`
- `specs/.agents/frontend-developer.md`, `specs/.agents/rules/frontend-standards.mdc`
- `workflows/development_workflow.md`
- `specs/.commands/develop-frontend-ticket.md`
