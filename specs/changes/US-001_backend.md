# Backend Implementation Plan: US-001 API versionada y health check

## 1. Header

Fuente: `specs/user-stories/US-001-api-version-health.md`.

## 2. Overview

- **Alcance:** Exponer `GET /api/v1/health` sin autenticacion, respuesta JSON estable (`status`, `service`, `timestamp`), prefijo `/api/v1` como ancla de version para el producto. Opcional: campo `apiVersion: "v1"` en el cuerpo.
- **Fuera de alcance:** readiness con DB/Redis/Keycloak; autenticacion en health.
- **Dominio ATS:** capa transversal de operacion; sin entidades de negocio ni `tenant_id`.

**Estado actual del repo:** el servidor Express en `backend/src/index.ts` puede tener solo `GET /` u otras rutas. Esta US **anade** (o completa) `GET /api/v1/health` con el contrato acordado, **tests** (Jest + supertest recomendado contra `app`) y **documentacion** minima en `README.md` de la raiz o `backend/README` si existe.

## 3. Architecture context

- **Framework:** Express; montar la ruta en `index.ts` o en `routes/health.ts` importado desde el arranque.
- **SRP / casos de uso:** endpoint de **liveness** sin persistencia. Es aceptable un **handler delgado** sin puerto UseCase dedicado; opcional extraer `buildHealthPayload()` o `HealthService` de una sola responsabilidad para testear sin HTTP.
- **Prisma / DTOs:** no.
- **Multi-tenant:** no aplica en este endpoint.

### 3.1 Admin / CRUD entity checklist

No introduce entidad administrada ni ABM. **Omitido** a proposito.

## 4. API contract

| Metodo | Ruta | Auth | Exito |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Ninguna | `200`, `application/json` |

**Cuerpo (minimo):**

```json
{
  "status": "ok",
  "service": "backend",
  "timestamp": "<ISO-8601>"
}
```

**Recomendado en implementacion:** anadir `"apiVersion": "v1"` para alinear con la US enriquecida.

**Errores:** 5xx si el proceso no puede atender (no se exige cuerpo estandar `code`/`traceId` en esta US).

**Convencion futura:** nuevas rutas de negocio bajo `/api/v1/...` (router dedicado o prefijo montado en `app`).

## 5. Implementation steps

### Step 0: Branch (mandatory)

- `git pull origin main` → `git checkout -b feature/US-001-health-api`

### Step 1: Implementar health

- **Archivo:** `backend/src/index.ts` y/o **`backend/src/routes/health.ts`** (si se extrae).
- **Accion:** `app.get('/api/v1/health', ...)` que devuelve JSON con `status`, `service`, `timestamp` (y opcional `apiVersion`).

### Step 2: Tests (Jest) — obligatorio

- **Archivo sugerido:** `backend/src/tests/health.test.ts` (o junto a `app.test.ts`).
- **Accion:** Importar `app` exportado desde `index.ts` (puede requerir exportar `app` sin llamar a `listen` en test) y usar **supertest** para `GET /api/v1/health`.
- **Casos:** 200; cuerpo con `status`, `service`, `timestamp` ISO; si se anade `apiVersion`, assert `"v1"`.

### Step 3: Documentacion

- **Archivo:** `README.md` en la raiz del repo.
- **Accion:** Una linea con URL local del health (ej. `http://localhost:3010/api/v1/health` segun puerto del backend).

### Step 4: Lint y verificacion

- **Comando:** desde **`backend/`**: `npm run lint`, `npm test`, `npm run build` (segun scripts en `package.json`).
- Si existe **`.github/workflows/`**, comprobar que el pipeline sigue en verde.

### Step N+1: Documentation (mandatory)

- **No** requiere cambios en `docs/08.data.md`.
- Opcional: una frase en `docs/07.code_and_technical_design.md` si se formaliza `apiVersion` en el contrato global.

## 6. Testing checklist

- [ ] `npm test` en `backend/` pasa con el spec de health.
- [ ] Manual: `curl -sS http://localhost:<PORT>/api/v1/health | jq` valida JSON.

## 7. Security and compliance

- Endpoint **publico** a proposito (probes/CI). No exponer datos sensibles, stack traces ni variables de entorno en la respuesta.

## 8. Dependencies / migrations

- **supertest** como devDependency si no esta (recomendado para probar Express).

## 9. Verification

- PR a `main`; CI verde cuando exista; sin secretos en el repo.
