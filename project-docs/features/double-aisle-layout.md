# Smart Double-Aisle Layout

A production layout type that renders parking zones on both sides of driving aisles,
with gates, one-way/two-way traffic, a cross driveway, live spot statuses, zone
summaries, and per-spot capabilities. It sits alongside the existing Grid and
U-Shape layouts.

## Layout type

`DOUBLE_AISLE` is a first-class value of the `layout_type` enum (Prisma + GraphQL) and
the frontend `LayoutType`. Migration: `20260717025024_add_double_aisle_layout_type`
(`ALTER TYPE "layout_type" ADD VALUE 'DOUBLE_AISLE'`).

## Default preset

Backend-authoritative preset **"Smart Double-Aisle Layout"** (`generateDefaultLayouts()` in
`backend/src/utils/layout/presets.ts`), exposed via the `layoutPresets` query:

- 4 zones (A–D), 8 spots each → **32 total**
- 2 one-way driving aisles + 1 cross driveway
- Main entry + main exit
- Capabilities: 2 accessible (A), 2 EV (B), 2 recovery-buffer (D)

## Configuration schema (v2)

```
{
  schemaVersion: 2,
  layoutType: "DOUBLE_AISLE",
  zones:  [{ id, name, label, aisleId, side, spots, startNumber, displayPrefix,
             orientation, position, spotCapabilities? }],
  aisles: [{ id, label, direction, position, connectedZoneIds }],
  crossAisles?: [{ id, label?, direction, position }],
  gates:  [{ id, label, type, connectedAisleId, position }],
  features: { compass?, showZoneSummary?, showTrafficArrows?, showSpotCapabilities? }
}
```

Legacy Grid/U-Shape/Custom configs have no `schemaVersion` and are treated as **v1**
`{ sections, features }` — they continue to work unchanged.

## Spot identity & display codes

The database keeps the numeric `spot_number` (and reservations reference it). A display
code such as `A-01` is **derived** from the owning zone (`displayPrefix` + offset) purely
for presentation — `spot_number` is never converted to a string.

## Capabilities

Display-only capabilities (`ACCESSIBLE`, `EV_CHARGING`, `PREMIUM`, `VISITOR`, `STAFF`,
`RECOVERY_BUFFER`) are stored per-zone in the layout JSON. They are shown separately from
the spot's status (a spot can be `AVAILABLE` + `EV_CHARGING`, `RESERVED` + `ACCESSIBLE`,
etc.). No new columns or tables were added.

## Creating & activating a layout

1. **Layouts → Create New Layout** (`/layout-builder`).
2. Pick the **Smart Double-Aisle Layout** preset (preview shows zone/aisle/gate counts and
   the capability summary), name it, and create.
3. Activate it from **Layouts** (`setActiveLayout`). Activation is blocked while the tenant
   has active reservations, as before.

## Backend behaviour

- **Total spots** are computed from the config's spot ranges (`getSpotRanges`), never from a
  client-supplied total. The preset computes to 32.
- **Validation** is backend-authoritative (`validateLayoutConfig` → `validateDoubleAisleConfig`):
  supported version, correct type, ≥1 zone/aisle, unique zone/aisle/gate ids, positive spot
  counts, valid start numbers, non-overlapping ranges, zone/gate→aisle references, valid
  directions, in-range capabilities, and total-vs-ranges agreement.
- **Synchronization** creates a row for every configured spot and blocks removal of any spot
  with an active or upcoming reservation (`UnsafeSpotRemovalError`, HTTP 409, listing the
  affected spots/reservations). `updateLayout` runs update + sync in a `prisma.$transaction`.

## Backward compatibility

- Grid, U-Shape, Custom, and all existing layouts render exactly as before (renderer now
  selects by stored `layout_type`; the extracted Grid/U-Shape renderers are behaviour-preserving).
- Existing reservations are protected — a layout change can no longer silently unlink a
  reserved spot.
- New tenants still default to `U_SHAPE`.

## MVP limitations (deferred)

- The builder selects/previews/creates a preset; it is not a drag-and-drop editor. Zone
  labels, per-zone spot counts, traffic direction, and gate labels are not yet editable.
- Presets remain duplicated frontend/backend (backend is authoritative; frontend copy is an
  offline fallback and does not include the Double-Aisle preset).
- Reservation recovery using zones is intentionally out of scope; the model is designed so it
  can be added later.

## Known pre-existing issues (flagged, not addressed here)

- Layout/spot resolvers scope by a client-supplied `tenant_id` argument; guards assert
  JWT-tenant == header-tenant but not that the argument matches. New code should prefer
  `ctx.tenant.id`. Tracked separately.
- `createTenant` carries a `// REVERT THIS` comment removing the super-admin requirement.
