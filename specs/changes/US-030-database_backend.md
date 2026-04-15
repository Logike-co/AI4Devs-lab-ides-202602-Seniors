# Backend Implementation Plan: US-030 (ticket 1/2) — Base de datos: candidatos en directorio

## 1. Header

- **Fuente:** `specs/user-stories/US-030-gestionar-candidatos-directorio-abm.md`.
- **Tipo de ticket:** solo **persistencia** (Prisma + PostgreSQL). **No** implementar controllers ni REST en este ticket.
- **Encadenamiento:** el ticket **US-030-api_backend.md** (API / casos de uso) debe ejecutarse **después** de que esta migracion este en `main` o en la misma rama compartida **antes** de desplegar endpoints que lean/escriban `candidate`.
- **Taller LIDR (enunciado):** corresponde a la parte *«crear el modelo de datos, lanzar la migración en PostgreSQL»* y prepara la tabla para el backend que procesará el formulario.

## 2. Overview

- **Alcance:** modelo relacional alineado a `docs/08.data.md` para **`candidate`** en contexto **multi-tenant** (`tenant_id` obligatorio). Incluir **unicidad lógica** `(tenant_id, email)` (normalización de email documentada). Soporte a **baja lógica** con `deleted_at` (recomendado) para cumplir AC de US-030. Opcional en el mismo PR: tabla **`candidate_file`** mínima si el equipo decide persistir metadatos de CV en BD en esta fase; si no, el ticket API puede guardar solo ruta en columnas de `candidate` (documentar decisión en Step 1).
- **Fuera de alcance:** endpoints HTTP, validación de JWT, almacenamiento binario del CV en la BD (ficheros en disco/object storage), datos de `application`.
- **Dominio:** talent pool / directorio; sin vacante obligatoria.

## 3. Architecture context

- **Ubicación:** `backend/prisma/` (schema, migraciones).
- **Multi-tenant:** cada fila de `candidate` lleva `tenant_id` (uuid, FK a `tenant`). Índices y `UNIQUE` compuestos deben incluir `tenant_id`.
- **SRP de este ticket:** solo **esquema + migración + generate**; sin lógica de aplicación.

### 3.1 Admin / CRUD entity checklist

No aplica el checklist de cinco casos de uso en **este** fichero (solo BD). El checklist completo está en **US-030-api_backend.md**.

## 4. Modelo físico (contrato para la API)

### Tabla `candidate` (mínimo recomendado)

| Columna | Tipo | Notas |
| :--- | :--- | :--- |
| `id` | `UUID` PK (o serial si el esquema actual usa int; preferir **uuid** alineado a `docs/08.data.md`) | Si se usa `Int`, documentar evolución hacia uuid si aplica. |
| `tenant_id` | `UUID` NOT NULL FK → `tenant.id` | Obligatorio; sin tabla `tenant`, completar **US-002** antes o documentar excepción en ADR. |
| `first_name` | `varchar` | |
| `last_name` | `varchar` | |
| `email` | `varchar` | Normalizar en capa aplicación (lower/trim); unique **compuesto** `(tenant_id, email)`. |
| `phone` | `varchar` nullable | |
| `address` | `text` nullable | |
| `education` | `text` nullable | |
| `work_experience` | `text` nullable | |
| `created_at` | `timestamptz` | |
| `updated_at` | `timestamptz` | |
| `deleted_at` | `timestamptz` nullable | Baja lógica; queries de listado por defecto `deleted_at IS NULL`. |

**Índices sugeridos (PostgreSQL):**

- `UNIQUE (tenant_id, email)` donde `deleted_at IS NULL` — en PG usar **índice único parcial** si el equipo adopta soft delete con reutilización de email posible; si no, unique simple `(tenant_id, email)` y política de no reusar email hasta purge.
- Índice compuesto o GIN según volumen para búsqueda por texto (MVP: `ILIKE` con índices en `(tenant_id)` + filtros; optimizar en ticket posterior si hace falta).

### Tabla `candidate_file` (opcional en este ticket)

Si se alinea estrictamente con `docs/08.data.md` en el mismo sprint:

- `id`, `tenant_id`, `candidate_id`, `file_type` (enum), `storage_path` o `file_url`, `mime_type`, `size_bytes`, `created_at`.

Si se difiere a **US-031**, dejar solo columnas opcionales en `candidate` para MVP (`cv_file_name`, `cv_mime_type`, `cv_storage_path`) **solo** con decisión explícita en el PR.

## 5. Implementation steps

### Step 0: Branch (mandatory)

- `git pull origin main` → `git checkout -b feature/US-030-database-candidates`
- Feature **acoplada** al frontend/taller: preferir **misma rama** que US-030 API si el equipo integra en un solo PR (`workflows/development_workflow.md`).

### Step 1: Decisión MVP CV y tenant

- **Documentar en el PR** una de:
  - **A)** `candidate` + columnas de CV embebidas (lab-friendly), o
  - **B)** `candidate` + `candidate_file` normalizado.
- Confirmar si existe **`tenant`** en BD; si no, este ticket debe **añadir** tabla `tenant` mínima (seed) o referenciar dependencia **US-002** como bloqueante.

### Step 2: Prisma schema

- **Archivos:** `schema.prisma` (+ enums si aplica).
- **Acción:** modelos `Tenant` (si falta), `Candidate` (+ relación opcional `CandidateFile[]`).
- Alinear nombres `@@map` a convención snake_case en BD si el equipo usa camelCase en Prisma.

### Step 3: Migración SQL

- **Comando:** `prisma migrate dev` (local) con nombre descriptivo, e.g. `add_candidate_tenant`.
- Revisar SQL generado: FKs, `ON DELETE` (RESTRICT vs SET NULL según dominio), unique constraints.

### Step 4: Prisma Client

- `npx prisma generate` desde **`backend/`**.
- Sin código de negocio; opcional script de seed: 1 `tenant` + 2 `candidate` de prueba **solo** en `prisma/seed.ts` si el proyecto ya usa seed.

### Step N+1: Documentation (mandatory)

- Actualizar **`docs/08.data.md`** solo si el diccionario difiere (campos nuevos, renombres).
- Si hay decisión estructural (uuid vs int, soft delete, CV embebido vs `candidate_file`), entrada breve en **`docs/13.architecture_decision_records.md`** o comentario en el PR enlazado.

## 6. Testing checklist

- [ ] `prisma migrate deploy` (o equivalente CI) contra PostgreSQL limpio.
- [ ] Verificar constraints: insert duplicado `(tenant_id, email)` falla.
- [ ] (Opcional) test de integración mínimo que use Prisma contra DB de test — solo si el pipeline ya lo soporta.

## 7. Security and compliance

- No commitear `DATABASE_URL` con secretos; usar `.env.example`.
- Datos personales (PII): el esquema debe permitir políticas de borrado/anonimización futuras (`deleted_at` ayuda).

## 8. Dependencies / migrations

- Ninguna dependencia npm nueva obligatoria salvo que el proyecto aún no tenga Prisma.
- Orden: **primero** `tenant` (US-002), **después** `candidate`.

## 9. Verification

- Migración aplicada en entorno local y/o Docker Compose.
- PR a `main`; CI verde si existe job que valide `prisma validate` / migrate.

## Referencias

- `docs/08.data.md` (`candidate`, `candidate_file`).
- `specs/user-stories/US-030-gestionar-candidatos-directorio-abm.md`.
- `specs/changes/US-030-api_backend.md` (siguiente ticket).
