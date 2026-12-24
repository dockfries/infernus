# @infernus/colandreas — API Reference

> All API calls must be inside event callbacks (`GameMode.onInit`, etc.). Module-level calls silently fail.

Wraps [SA-MP ColAndreas plugin](https://github.com/dockfries/ColAndreas). Collision detection and raycasting.

```bash
pnpm add @infernus/core @infernus/colandreas
```

## Init

```typescript
import { init } from "@infernus/colandreas";

GameMode.onInit(({ next }) => {
  init();
  return next();
});
```

## Raycasting (natives)

```typescript
import {
  rayCastLine, // → { ret, x, y, z } | null
  rayCastLineID, // → { ret, x, y, z } | null (NO object ID despite the name)
  rayCastLineExtraID, // → (type, ...) → { ret, x, y, z } | null
  rayCastLineAngle, // → { x, y, z, rx, ry, rz } | null
  rayCastLineAngleEx, // → { ret, x, y, z, rx, ry, rz, ocx, ocy, ocz, orx, ory, orz } | null
  rayCastLineNormal, // → { x, y, z, nx, ny, nz } | null
  rayCastReflectionVector, // → { x, y, z, nx, ny, nz } | null
  rayCastLineEx, // → { ret, x, y, z, rx, ry, rz, rw, cx, cy, cz } | null
  rayCastMultiLine, // → { collisions, x[], y[], z[], dist[], modelIds[] }
  contactTest, // → boolean
} from "@infernus/colandreas";
```

## Building Manipulation

```typescript
import { removeBuilding, restoreBuilding } from "@infernus/colandreas";

removeBuilding(modelId, x, y, z, radius);
restoreBuilding(modelId, x, y, z, radius);
```

## Helper Functions

```typescript
import {
  findZ_For2DCoord, // → number | undefined
  rayCastExplode, // → { x, y, z }[] — explosion ray fragmentation
  isPlayerInWater, // → false | { depth, playerDepth }
  isVehicleInWater, // → false | { depth, vehicleDepth }
  isPlayerOnSurface, // → (player, tolerance = 1.5) → boolean
  isVehicleOnSurface, // → (vehicle, tolerance = 1.5) → boolean
  isPlayerNearWater, // → (player, dist = 3.0, height = 3.0) → boolean
  isVehicleNearWater, // → (vehicle, dist = 3.0, height = 3.0) → boolean
  isPlayerFacingWater, // → (player, dist = 3.0, height = 3.0) → boolean
  isVehicleFacingWater, // → (vehicle, dist = 3.0, height = 3.0) → boolean
  isPlayerBlocked, // → (player, dist = 1.5, height = 0.5) → boolean
  isVehicleBlocked, // → (vehicle, dist = 1.5, height = 0.5) → boolean
  removeBarriers, // → boolean
  removeBreakableBuildings, // → boolean
  getRoomHeight, // → number
  getRoomCenter, // → -1 | { size, m_x, m_y }
} from "@infernus/colandreas";
```

## Model Utilities

```typescript
import {
  eulerToQuat, // → { x, y, z, w, ret }
  quatToEuler, // → { rx, ry, rz, ret }
  getModelBoundingBox, // → { minX, minY, minZ, maxX, maxY, maxZ } | null
  getModelBoundingSphere, // → { offX, offY, offZ, radius } | null
  loadFromDff, // → number
} from "@infernus/colandreas";
```

## CA_Object

Collision object attached to a DynamicObject.

```typescript
import { CA_Object } from "@infernus/colandreas";

const obj = new CA_Object(dynamicObject, dc?, newObject?);
obj.setPos(x, y, z);           // → boolean
obj.setRot(rx, ry, rz);         // → boolean
obj.setExtraID(type, data);     // → boolean
obj.getExtraID(type);           // → number
obj.isValid();                  // → boolean
obj.getCollisionID();           // → number
obj.getObjectId();              // → number
obj.destroy();

CA_Object.destroyAll();
```

`dc` defaults to `false` (static collision without a managed ColAndreas slot). Pass `dc = true` when you need a movable/destroyable managed collision; `newObject = false` creates only the collision, without a visual streamer object.

## Defines

```typescript
MAX_CA_OBJECTS = 50000;
WATER_OBJECT = 20000;
FLOAT_INFINITY = Infinity;
MAX_MULTICAST_SIZE = 99;
INVALID_CA_ID = -1;
```
