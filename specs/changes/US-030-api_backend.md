# Backend Implementation Plan: US-030 (ticket 2/2) — API y lógica: directorio de candidatos

## 1. Header

- **Fuente:** `specs/user-stories/US-030-gestionar-candidatos-directorio-abm.md`.
- **Tipo de ticket:** **REST + casos de uso** en **Express** (`backend/`).
- **Dependencia:** esquema y migraciones del ticket **`US-030-database_backend.md`** aplicadas (o misma rama con commits ordenados: primero prisma, después API).
- **Enunciado taller:** *«Desarrollar el backend necesario para procesar la información ingresada en el formulario»*, más **seguridad y privacidad** básicas (tenant, validación, no filtrar datos entre tenants, mensajes de error sin fugas).

## 2. Overview

- **Alcance:** exponer bajo **`/api/v1/candidates`** las operaciones de **ABM + búsqueda paginada** del directorio, con contexto **tenant** en todas las operaciones, validación de entrada, respuestas de error estables (`code`, `message`, `traceId`, `details` cuando aplique). Incluir **POST multipart** si el equipo eligió CV en el alta (opción A en ticket BD); si no, POST JSON y CV en US-031.
- **Fuera de alcance:** UI; Kanban; notificaciones; antivirus de terceros.
- **Dominio:** reclutador gestiona candidatos sin vacante obligatoria (`docs/02.functional_summary.md`).

## 3. Architecture context

- **Modulo:** `candidates` bajo `backend/src/candidates` (o nombre acordado).
- **Capas:** `api` (router), `application` (use cases + ports), `domain` (reglas puras si aplica), `infrastructure` (Prisma adapters, storage de ficheros).
- **Multi-tenant:** resolver `tenantId` desde contexto de request (US-002 / US-010); **prohibido** confiar en `tenant_id` enviado por el cliente en el body.
- **SRP:** un **servicio / implementación por caso de uso**; el router **no** llama a Prisma directamente cuando aplique el perfil admin.

### 3.1 Admin / CRUD entity checklist (obligatorio)

**Entidad:** `Candidate`.

1. **Casos de uso (inbound), una clase por interfaz:**

   | Interfaz | Método | Implementación (ej. nombre clase) |
   | :--- | :--- | :--- |
   | `CreateCandidateUseCase` | `execute(command)` | `CreateCandidateService` |
   | `UpdateCandidateUseCase` | `execute(command)` | `UpdateCandidateService` |
   | `DeleteCandidateUseCase` | `execute(command)` | `DeleteCandidateService` |
   | `FindCandidateByIdUseCase` | `query(q)` | `FindCandidateByIdService` |
   | `SearchCandidatesUseCase` | `query(q)` | `SearchCandidatesService` |

2. **Puertos de salida (ISP, ejemplos de nombres):**

   - `InsertCandidatePort` / `CreateCandidatePort`
   - `UpdateCandidatePort`
   - `DeleteCandidatePort` (soft delete si aplica)
   - `FindCandidateByIdPort`
   - `SearchCandidatesPort`

3. **Una clase de aplicación por caso de uso** implementando solo su puerto de entrada.

4. **Árbol de ficheros orientativo (Express, kebab-case):**

   ```text
   backend/src/candidates/
     api/candidates.routes.ts
     application/ports/in/create-candidate.use-case.ts
     application/ports/in/update-candidate.use-case.ts
     application/ports/in/delete-candidate.use-case.ts
     application/ports/in/find-candidate-by-id.use-case.ts
     application/ports/in/search-candidates.use-case.ts
     application/ports/out/insert-candidate.port.ts
     application/ports/out/update-candidate.port.ts
     application/ports/out/delete-candidate.port.ts
     application/ports/out/find-candidate-by-id.port.ts
     application/ports/out/search-candidates.port.ts
     application/services/create-candidate.service.ts
     application/services/update-candidate.service.ts
     application/services/delete-candidate.service.ts
     application/services/find-candidate-by-id.service.ts
     application/services/search-candidates.service.ts
     domain/... (opcional)
     infrastructure/persistence/prisma-candidate.adapter.ts
     infrastructure/storage/cv-storage.adapter.ts  (si multipart)
   ```

5. **REST → caso de uso:**

   | HTTP | Ruta | Caso de uso |
   | :--- | :--- | :--- |
   | `POST` | `/api/v1/candidates` | `CreateCandidateUseCase` |
   | `GET` | `/api/v1/candidates` | `SearchCandidatesUseCase` |
   | `GET` | `/api/v1/candidates/:id` | `FindCandidateByIdUseCase` |
   | `PATCH` | `/api/v1/candidates/:id` | `UpdateCandidateUseCase` |
   | `DELETE` | `/api/v1/candidates/:id` | `DeleteCandidateUseCase` |

6. **Contrato Search:**

   - **Query params:** `page` (default 1), `pageSize` (default 10, **max 100** — clamp o 400 según US-030), `search` (OR insensible en `first_name`, `last_name`, `email`), `email`, `phone`, `education` (AND entre grupos).
   - **Orden:** recomendado `updated_at DESC`, `id DESC`.
   - **Respuesta:** `{ items, page, pageSize, total, totalPages }`; cada ítem **sin** `cv_storage_path` crudo; usar `hasCv: boolean` o URL firmada futura.

## 4. API contract

Resumen alineado a la US enriquecida (detalle de DTOs en implementación):

| Método | Ruta | Éxitos | Errores relevantes |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/candidates` | `201` + cuerpo con `id` / mensaje | `400` validación; `409` `CANDIDATE_EMAIL_DUPLICATE` |
| `GET` | `/api/v1/candidates` | `200` + lista paginada | `400` params; `500` genérico |
| `GET` | `/api/v1/candidates/:id` | `200` detalle | `404` `CANDIDATE_NOT_FOUND` |
| `PATCH` | `/api/v1/candidates/:id` | `200` | `400`, `404`, `409` email |
| `DELETE` | `/api/v1/candidates/:id` | `204` o `200` | `404`, `409` `CANDIDATE_DELETE_CONFLICT` si hay `application` |

- **CORS:** origen `http://localhost:3000` (o proxy CRA) en desarrollo.
- **Multipart:** `multipart/form-data`; límites MIME **PDF / DOCX** y tamaño máx. acordado con `docs/08.data.md`.

## 5. Implementation steps

### Step 0: Branch (mandatory)

- Misma rama compartida con FE si un solo PR: e.g. `feature/US-030-candidates`.

### Step 1: Wiring modulo y middleware tenant

- Montar `candidates.routes` en `app`; aplicar middleware que exija `tenantId` en contexto donde corresponda.
- Sin `tenantId` válido → **401/403** documentado.

### Step 2: Implementar puertos de salida (Prisma)

- `SearchCandidatesPort`: `findMany` + `count` con `where` tenant + filtros + `skip/take`.
- `FindCandidateByIdPort`: `findFirst` con `id` + `tenant_id`.
- Mutaciones respetando `deleted_at IS NULL` en lecturas de negocio.

### Step 3: Implementar casos de uso (orden sugerido)

1. `SearchCandidates` + `FindCandidateById` (desbloquea listado y detalle en FE).
2. `CreateCandidate` (+ upload CV si aplica).
3. `UpdateCandidate`.
4. `DeleteCandidate` (soft delete recomendado; comprobar FK a `application` si existe — si existe, devolver **409** con `CANDIDATE_DELETE_CONFLICT`).

### Step 4: Router + validación

- Validar con **zod** u otra librería acordada.
- Normalizar **email** (trim + lowercase) antes de unique check.
- Mappear excepciones Prisma `P2002` → `409` con `CANDIDATE_EMAIL_DUPLICATE`.

### Step 5: Archivos (CV)

- Guardar en volumen/disco bajo jerarquía `{tenantId}/{candidateId}/...` (`docs/08.data.md`).
- No servir ficheros como estáticos públicos sin auth.

### Step 6: Tests (Jest)

- Unit: cada servicio con repositorio mock (happy path + email duplicado + not found).
- Integración (opcional): DB de test + supertest con tenant fijo.

### Step N+1: Documentation (mandatory)

- Actualizar **`docs/07`** o README del backend si el contrato público o prefijos cambian.

## 6. Testing checklist

- [ ] `npm run lint`, `npm test`, `npm run build` en **`backend/`**.
- [ ] Manual: `curl` con dos tenants distintos — verificar **aislamiento** (id de otro tenant → 404).
- [ ] POST con email duplicado mismo tenant → 409 con `code` estable.

## 7. Security and compliance

- **AuthN/AuthZ:** roles reclutador/admin según política (US-010); en desarrollo, documentar cabecera dev si aplica.
- **PII:** no loguear emails ni teléfonos en claro en nivel `info` en producción.
- **Upload:** validar MIME y extensión; nombre de fichero sanitizado; límite de tamaño.

## 8. Dependencies / migrations

- Posibles: `multer` para multipart en Express.
- Ninguna migración nueva en **este** ticket si el ticket BD ya mergeó; si no, coordinar orden.

## 9. Verification

- CI verde cuando exista; PR a `main`.

## Referencias

- `specs/changes/US-030-database_backend.md` (ticket previo).
- `docs/07.code_and_technical_design.md` (admin CRUD, errores).
- `docs/02.functional_summary.md`, `docs/08.data.md`.
- `specs/.commands/develop-backend-ticket.md`.
