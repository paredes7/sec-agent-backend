# Guía de Endpoints y Pruebas en Postman — `sec-agent-backend`

Base URL local del Gateway NestJS: **`http://localhost:3001`**  
Swagger interactivo: **`http://localhost:3001/docs`**  
Motor Python requerido para ejecutar auditorías en vivo: **`http://127.0.0.1:8000`** (`sec-agent-engine`)

---

## Prerrequisitos antes de probar en Postman

Levanta ambos servicios en **2 terminales** desde `C:\Users\HP\MyWord\Sec-agent`:

1. **Terminal 1 — Motor de auditoría (`sec-agent-engine` en `:8000`)**:
```powershell
cd sec-agent-engine
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

2. **Terminal 2 — Backend Gateway + Neon PostgreSQL (`sec-agent-backend` en `:3001`)**:
```powershell
cd sec-agent-backend
npm run start:dev
```

---

## Resumen rápido de Endpoints

| # | Método | Ruta | Módulo | Código esperado | Requiere motor `:8000` |
|---|---|---|---|---|---|
| 1 | `GET` | `/api/health` | `HealthModule` | `200 OK` | Opcional (reporta `up`/`down`) |
| 2 | `POST` | `/api/scans/upload` | `ScansModule` | `202 Accepted` | Sí |
| 3 | `POST` | `/api/scans` | `ScansModule` | `202 Accepted` | Sí |
| 4 | `GET` | `/api/scans` | `ScansModule` | `200 OK` | No (lee Neon) |
| 5 | `GET` | `/api/scans/:id` | `ScansModule` | `200 OK` | Mientras está `PENDING`/`RUNNING` |
| 6 | `POST` | `/api/scans/:id/cancel` | `ScansModule` | `201 Created` | Sí |
| 7 | `GET` | `/api/findings` | `FindingsModule` | `200 OK` | No (lee Neon) |
| 8 | `GET` | `/api/findings/:id` | `FindingsModule` | `200 OK` | No (lee Neon) |

---

## Orden recomendado de prueba en Postman

### 1. Verificar salud del sistema (`GET /api/health`)

- **URL:** `http://localhost:3001/api/health`
- **Qué envía:** Sin body ni parámetros.
- **Qué devuelve (`200 OK` — `HealthResponseDto`):**

```json
{
  "status": "ok",
  "gateway": "sec-agent-backend",
  "database": "up",
  "engine": {
    "status": "ok",
    "service": "sec-agent-engine",
    "version": "0.1.0"
  }
}
```

> Si el motor Python está apagado, `status` sigue siendo `"ok"` mientras Neon responda (`database: "up"`), y `engine.status` aparecerá como `"down"`.

---

### 2. Iniciar auditoría subiendo archivo (`POST /api/scans/upload`)

- **URL:** `http://localhost:3001/api/scans/upload`
- **Body en Postman:** `form-data` (`multipart/form-data`)

| Campo (`Key`) | Tipo | Requerido | Valor / Regla (`UploadScanMultipartDto`) |
|---|---|---|---|
| `file` | `File` | **Sí** | Archivo `.yaml`, `.yml`, `.json` o `.md` (ej. `sec-agent-engine/demo/demo_testfire.yaml`) |
| `targetUrl` | `Text` | No | URL http/https válida (ej. `https://demo.testfire.net`). Anula el host del archivo si se envía |
| `useHeuristic` | `Text` | No | `"true"` o `"false"` (default: `true`) |
| `enableTimeBased` | `Text` | No | `"true"` o `"false"` (default: `false`) |
| `usePlaywright` | `Text` | No | `"true"` o `"false"` (default: `false`) |

- **Qué devuelve (`202 Accepted` — `ScanResponseDto`):**

```json
{
  "id": "8c5d9c60-9b48-4e21-9b82-6c0e8b3d1f10",
  "engineScanId": "09f3c14427c149d4a335d0f3ecec5793",
  "apiTitle": "demo_testfire.yaml",
  "targetUrl": "https://demo.testfire.net",
  "sourceFormat": "openapi",
  "status": "RUNNING",
  "progressPercentage": 0,
  "currentEndpoint": null,
  "endpointsTotal": 3,
  "endpointsCompleted": 0,
  "totalProbesSent": 0,
  "detectedDbms": null,
  "wafDetected": false,
  "wafVendor": null,
  "reasoningTrace": null,
  "error": null,
  "createdAt": "2026-12-08T13:40:00.000Z",
  "updatedAt": "2026-12-08T13:40:00.000Z",
  "findings": []
}
```

> Guarda el valor de `id` (UUID) para usarlo en los endpoints `:id`.

---

### 3. Iniciar auditoría enviando contrato en JSON (`POST /api/scans`)

- **URL:** `http://localhost:3001/api/scans`
- **Headers:** `Content-Type: application/json`
- **Body (`raw -> JSON` — `CreateScanJsonDto`):**

```json
{
  "specContent": "# Altoro Mutual Demo\nBase URL: https://demo.testfire.net\n- GET /search.jsp (query: string)\n- POST /doLogin (uid: string, passw: string)",
  "sourceFormat": "markdown",
  "targetUrl": "https://demo.testfire.net",
  "useHeuristic": true,
  "enableTimeBased": false,
  "usePlaywright": false
}
```

| Campo | Tipo | Requerido | Regla de validación |
|---|---|---|---|
| `specContent` | `string` | **Sí** | No vacío |
| `sourceFormat` | `string` | No | `"openapi"` o `"markdown"` (default: `"openapi"`) |
| `targetUrl` | `string` | No | URL http/https válida |
| `useHeuristic` | `boolean` | No | Default: `true` |
| `enableTimeBased` | `boolean` | No | Default: `false` |
| `usePlaywright` | `boolean` | No | Default: `false` |

- **Qué devuelve:** `202 Accepted` con la misma estructura `ScanResponseDto`.

---

### 4. Consultar progreso en vivo y guardar hallazgos (`GET /api/scans/:id`)

- **URL:** `http://localhost:3001/api/scans/{{scanId}}`
- **Path Param (`ScanIdParamDto`):** `id` debe ser un **UUID v4 válido**.
- **Comportamiento:**
  - Mientras `status` sea `PENDING` o `RUNNING`, consulta en vivo a FastAPI y actualiza el progreso en Neon.
  - En cuanto `status` pasa a `COMPLETED`, descarga el reporte consolidado desde FastAPI y guarda transaccionalmente todos los `Finding` en la tabla `findings` de Neon.
  - En consultas posteriores devuelve directamente el registro persistido en Neon.

- **Qué devuelve al completar (`200 OK` — `ScanResponseDto`):**

```json
{
  "id": "8c5d9c60-9b48-4e21-9b82-6c0e8b3d1f10",
  "engineScanId": "09f3c14427c149d4a335d0f3ecec5793",
  "apiTitle": "Altoro Mutual API",
  "targetUrl": "https://demo.testfire.net",
  "sourceFormat": "openapi",
  "status": "COMPLETED",
  "progressPercentage": 100,
  "currentEndpoint": null,
  "endpointsTotal": 3,
  "endpointsCompleted": 3,
  "totalProbesSent": 18,
  "detectedDbms": null,
  "wafDetected": false,
  "wafVendor": null,
  "reasoningTrace": [
    {
      "step": 1,
      "thought": "...",
      "action": "verify_xss_parameter"
    }
  ],
  "error": null,
  "createdAt": "2026-12-08T13:40:00.000Z",
  "updatedAt": "2026-12-08T13:40:12.000Z",
  "findings": [
    {
      "id": "2c90b6fa-5d47-4a7d-9b34-18db2c4b9120",
      "scanId": "8c5d9c60-9b48-4e21-9b82-6c0e8b3d1f10",
      "title": "Reflected XSS en parámetro query",
      "vulnerabilityType": "XSS",
      "cweId": "CWE-79",
      "severity": "HIGH",
      "cvssScore": 7.4,
      "confidenceLevel": "CONFIRMED",
      "confidenceScore": 95,
      "justification": "Canary token reflected unencoded inside HTML response.",
      "operationKey": "GET /search.jsp",
      "path": "/search.jsp",
      "method": "GET",
      "parameterName": "query",
      "location": "query",
      "technique": "reflected_html_canary",
      "payload": "<secagent...>",
      "detectedDbms": null,
      "statusCode": 200,
      "reproductionCurl": "curl -i 'https://demo.testfire.net/search.jsp?query=...'",
      "details": {},
      "remediation": "Aplicar HTML output encoding dependiente del contexto.",
      "createdAt": "2026-12-08T13:40:12.000Z"
    }
  ]
}
```

---

### 5. Listar historial de auditorías (`GET /api/scans`)

- **URL:** `http://localhost:3001/api/scans`
- **Query Params opcionales (`ListScansQueryDto`):**
  - `status`: `PENDING` | `RUNNING` | `COMPLETED` | `FAILED` | `CANCELLED`
  - `limit`: entero entre `1` y `100` (default: `50`)
  - Ejemplo: `http://localhost:3001/api/scans?status=COMPLETED&limit=10`

- **Qué devuelve (`200 OK` — `ScanListItemDto[]`):**

```json
[
  {
    "id": "8c5d9c60-9b48-4e21-9b82-6c0e8b3d1f10",
    "engineScanId": "09f3c14427c149d4a335d0f3ecec5793",
    "apiTitle": "Altoro Mutual API",
    "targetUrl": "https://demo.testfire.net",
    "sourceFormat": "openapi",
    "status": "COMPLETED",
    "progressPercentage": 100,
    "endpointsTotal": 3,
    "endpointsCompleted": 3,
    "findingsCount": 1,
    "_count": {
      "findings": 1
    },
    "createdAt": "2026-12-08T13:40:00.000Z",
    "updatedAt": "2026-12-08T13:40:12.000Z"
  }
]
```

---

### 6. Cancelar auditoría en ejecución (`POST /api/scans/:id/cancel`)

- **URL:** `http://localhost:3001/api/scans/{{scanId}}/cancel`
- **Body:** Vacío.
- **Path Param (`ScanIdParamDto`):** `id` UUID v4 válido.
- **Qué devuelve (`201 Created` — `ScanResponseDto`):** el objeto del escaneo actualizado con `status: "CANCELLED"`.

---

### 7. Listar y filtrar hallazgos globales (`GET /api/findings`)

- **URL:** `http://localhost:3001/api/findings`
- **Query Params opcionales (`ListFindingsQueryDto`):**
  - `scanId`: UUID v4 de una auditoría específica
  - `severity`: `CRITICAL` | `HIGH` | `MEDIUM` | `LOW` | `INFO`
  - `cweId`: ej. `CWE-79`, `CWE-89`
  - `limit`: entero entre `1` y `100` (default: `50`)
  - Ejemplo: `http://localhost:3001/api/findings?severity=HIGH&cweId=CWE-79&limit=20`

- **Qué devuelve (`200 OK` — `FindingResponseDto[]`):** lista de objetos `FindingResponseDto` ordenados del más reciente al más antiguo.

---

### 8. Consultar detalle de un hallazgo (`GET /api/findings/:id`)

- **URL:** `http://localhost:3001/api/findings/{{findingId}}`
- **Path Param (`FindingIdParamDto`):** `id` UUID v4 del hallazgo obtenido en `/api/scans/:id` o `/api/findings`.
- **Qué devuelve (`200 OK` — `FindingResponseDto`):** objeto individual del hallazgo con `cweId`, `cvssScore`, `confidenceLevel`, `payload`, `reproductionCurl`, `details` y `remediation`.

---

## Pruebas negativas útiles para validar DTOs en Postman

| Caso de prueba | Petición | Respuesta esperada |
|---|---|---|
| UUID mal formado en `:id` | `GET /api/scans/no-es-uuid` | `400 Bad Request` (`"El parámetro id debe ser un UUID v4 válido."`) |
| UUID inexistente válido | `GET /api/findings/11111111-1111-4111-8111-111111111111` | `404 Not Found` |
| Subida sin archivo | `POST /api/scans/upload` sin campo `file` | `400 Bad Request` (`"Debes adjuntar un archivo OpenAPI (.yaml/.json) o Markdown (.md)."`) |
| `targetUrl` inválida | `POST /api/scans` con `"targetUrl": "no-url"` | `400 Bad Request` (`"targetUrl debe ser una URL http/https válida."`) |
| Filtro fuera de rango | `GET /api/findings?limit=999` | `400 Bad Request` |
