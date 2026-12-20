# Entrega (`delivery`)

Retirada x entrega, endereço com CEP, cotação de frete e gestão de zonas. 100% mock (localStorage).

## Uso (storefront)

```vue
<DeliveryStep :tenant-id="tenant.id" :subtotal-cents="subtotal" v-model="delivery" />
```

```ts
import { DeliveryStep, useDeliveryQuote, type DeliverySelection } from '@/features/delivery'
```

`DeliverySelection`: `{ type, address?, reference?, feeCents, etaMinutes?, quote?, valid }`.
Mapeia direto para `CreateOrderInput.delivery` (`type`, `address`, `feeCents`, `etaMinutes`); `reference` não faz parte
do domínio (concatenar em `notes`). Só avance no checkout com `valid === true`. A etapa recota sozinha quando
`subtotalCents` muda (pedido mínimo / frete grátis).

`useDeliveryQuote(tenantId)`: `lookupCep`, `requestQuote(address, subtotal)`, `quote`, `settings`, `loadSettings`,
`loading`, `error`, `cepError`, `feeCents`, `unavailableReason`.

## Rotas

- `/admin/delivery` (owner/staff): CRUD de zonas (nome, bairros, prefixos de CEP, taxa, mínimo, tempo, ativa) e
  configurações (entrega/retirada habilitadas, endereço de retirada, frete grátis acima de R$, tempo de preparo).

## Contratos (aditivos)

`DeliveryService.getSettings/saveSettings` + `DeliverySettings` (domain), campos opcionais em `DeliveryQuote`
(`zoneName`, `minOrderCents`, `freeShipping`). Coleção mock `delivery-settings` em `db.ts`. A cotação soma
`prepMinutes` ao tempo da zona e zera a taxa acima de `freeShippingAboveCents`.

## Backend (o que plugar)

| Método                          | Endpoint sugerido                                                                                                                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lookupCep`                     | `GET /cep/:cep` — proxy do ViaCEP (`https://viacep.com.br/ws/{cep}/json/`); mapear `logradouro/bairro/localidade/uf`, `erro:true` => `null`. Chamando do front, liberar o host em `connect-src` da CSP. |
| `quote`                         | `POST /tenants/:t/delivery/quote` `{ address, subtotalCents }`                                                                                                                                          |
| `listZones/saveZone/deleteZone` | `GET/POST/PUT/DELETE /tenants/:t/delivery/zones[/:id]`                                                                                                                                                  |
| `getSettings/saveSettings`      | `GET/PUT /tenants/:t/delivery/settings`                                                                                                                                                                 |

Tabela sugerida: `delivery_settings(tenant_id pk, pickup_enabled, delivery_enabled, pickup_address, free_shipping_above_cents, prep_minutes)`.

Backend deve reaplicar: zona ativa, mínimo, frete grátis e taxa (nunca confiar no `feeCents` do cliente no pedido).

### Cálculo por distância real (evolução)

Hoje a zona é por bairro/prefixo de CEP. Para raio: geocodificar o endereço (Google/Mapbox/Nominatim) para `lat/lng`
(já existem em `Address`), calcular distância (haversine ou rota via Distance Matrix/OSRM) até a loja e usar faixas
`[{ ateKm, taxaCents, minCents, etaMin }]` no lugar de `neighborhoods/zipPrefixes`; polígonos GeoJSON (PostGIS
`ST_Contains`) permitem zonas desenhadas no mapa. A assinatura de `quote` não muda.
