# Conectar Claude a Spendly (MCP)

El endpoint `POST /api/mcp` permite cargar y consultar gastos conversando con Claude, a partir de
texto o fotos de tickets. La foto la interpreta Claude: a la API solo llegan datos estructurados.

## Requisitos

- La API publicada en una URL HTTPS pública (Claude se conecta desde los servidores de Anthropic,
  no desde tu teléfono; `localhost` no sirve).
- Node 20 o superior.
- Las tablas `mcp_tokens` y `expense_drafts` se crean solas al arrancar (`synchronize`).

## 1. Generar tu token

```bash
API=https://TU-API/api

# Login con tu cuenta de siempre; copiá data.token de la respuesta
curl -X POST $API/users/login -H 'Content-Type: application/json' \
  -d '{"email":"vos@ejemplo.com","password":"tu-password"}'

# Crear el token para Claude; copiá data.token (empieza con spt_)
curl -X POST $API/mcp-tokens -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <token-del-login>' -d '{"name":"Claude","expiresInDays":90}'
```

El token se muestra **una sola vez** (en la base se guarda su hash). Actúa en tu nombre: no lo
compartas. Solo sirve para `/api/mcp`, no para el resto de la API.

- Ver tus tokens: `GET $API/mcp-tokens`
- Revocar uno: `DELETE $API/mcp-tokens/<id>`

## 2. Agregar el conector en Claude

Desde claude.ai o la app de escritorio: **Settings → Connectors → Add custom connector**.

- URL: `https://TU-API/api/mcp`
- Autenticación por header (request headers / API key): nombre `Authorization`, valor
  `Bearer spt_...` (con el espacio).

El conector queda asociado a tu cuenta de Claude, así que después lo podés usar desde la app del
teléfono (activalo en el chat). El plan gratuito permite un solo conector propio.
[Documentación de Claude](https://claude.com/docs/connectors/building/authentication).

## 3. Usarlo

- "Cargá en el grupo Viaje: cena 30000 pesos, pagué yo, dividido con Ana y Juan"
- Mandá la foto de un ticket: "cargá esto en Casa"
- "¿Quién le debe a quién en Viaje?"
- "Mostrame los últimos gastos de Casa"

Si falta el grupo, quién pagó o a quién aplica, Claude te lo pregunta. Antes de guardar te muestra
un resumen; revisalo, sobre todo los montos leídos de una foto.

## Herramientas

| Herramienta            | Qué hace                                                      |
| ---------------------- | ------------------------------------------------------------- |
| `list_groups`          | Tus grupos                                                    |
| `list_group_members`   | Miembros de un grupo, incluidos invitados                     |
| `list_recent_expenses` | Últimos gastos, con quién pagó y a quién aplica               |
| `get_group_balances`   | Saldo de cada uno y quién le paga a quién, por moneda         |
| `preview_expenses`     | Valida y arma un borrador (vence en 1 hora). No toca el grupo |
| `create_expenses`      | Guarda un borrador. Reintentarlo no duplica gastos            |

La confirmación antes de guardar depende de Claude y del permiso de herramientas del conector: dejá
`create_expenses` en "preguntar siempre".

`get_group_balances` devuelve la forma con menos transferencias para saldar el grupo, por lo que
puede proponer pagos entre personas que no compartieron un gasto puntual.

## Fuera del alcance actual

Editar o borrar gastos, registrar pagos y OAuth (necesario para conectar ChatGPT).
