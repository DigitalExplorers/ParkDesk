# ADR 0002: Smart Double-Aisle Parking Layout

| Field | Value |
|---|---|
| Status | Accepted |
| Source | Feature implementation (Smart Double-Aisle Layout) |
| Confidence | High |
| Human review required | Yes |

## Status

Accepted

## Context

ParkDesk supported two section-based layout types (`GRID`, `U_SHAPE`) plus `CUSTOM`.
Both are described by a single weak `LayoutConfig` shape (`{ sections, features }`),
and the dashboard renderer chose Grid vs U-Shape by **inferring from section names**
(`name.startsWith("row")`, `name === "north"`, …). Total-spot calculation and physical
spot synchronization both hard-depended on `config.sections`.

We needed a richer "Smart Double-Aisle" layout (zones on both sides of driving aisles,
gates, traffic direction, a cross driveway, per-spot capabilities) without breaking the
existing layouts, reservations, or numeric spot identity.

## Decision

1. **First-class layout type.** Add `DOUBLE_AISLE` to the Prisma `layout_type` enum, the
   GraphQL `LayoutType` enum, and the backend/frontend TypeScript enums.
2. **Versioned, discriminated config.** Introduce a schema version. Legacy configs (no
   `schemaVersion`) are treated as v1; Double-Aisle is v2 (`schemaVersion: 2`,
   `layoutType: "DOUBLE_AISLE"`, `zones`, `aisles`, `crossAisles?`, `gates`, `features`).
   The union is `ParkingLayoutConfig = LegacyLayoutConfig | DoubleAisleLayoutConfig`.
3. **Common spot-range extraction (Option A).** A single `getSpotRanges(config)` feeds both
   total-spot calculation and spot synchronization, so a new layout type only teaches this
   one function how to enumerate its spots. Legacy totals are unchanged.
4. **Explicit renderer selection.** A `ParkingLayoutRenderer` switches on the stored
   `layout_type` and delegates to `GridLayoutRenderer`, `UShapeLayoutRenderer`,
   `DoubleAisleLayoutRenderer`, or a controlled fallback — no more section-name inference
   (kept only as a legacy CUSTOM/unknown fallback).
5. **Numeric identity, derived display codes.** `parking_spot.spot_number` stays an integer.
   Display codes like `A-01` are derived from zone config for presentation only.
6. **Backend-authoritative validation.** Hand-rolled typed validators (no new dependency;
   the backend has no validation library) enforce the Decision-5 rule set.
7. **Safe synchronization.** Spot removal is blocked when a spot has an active or upcoming
   reservation (structured `UnsafeSpotRemovalError`), and `updateLayout` runs its update +
   sync inside a `prisma.$transaction`.
8. **Capabilities in config.** Display-oriented capabilities are stored per-zone in the
   layout JSON — no new columns or tables. They are separate from the spot's status.

## Consequences

Positive:
- Grid, U-Shape, Custom, existing layouts, and reservations are unaffected (legacy = v1).
- Layout changes can no longer silently delete reserved spots.
- Adding future layout types is localized (types + `getSpotRanges` + a renderer).

Trade-offs:
- Presets remain duplicated frontend/backend (pre-existing); backend stays authoritative.
- The MVP builder selects/previews/creates a preset — it is not a full editor.

## Out of scope

Reservation recovery, sensors/cameras, multi-floor, drag-and-drop editing, dynamic pricing,
and database normalization of capabilities (see the feature spec §13).

## Revisit Conditions

- A layout type needs database-level capability filtering (would justify normalization).
- Editable zone configuration or guest route highlighting is prioritized.
