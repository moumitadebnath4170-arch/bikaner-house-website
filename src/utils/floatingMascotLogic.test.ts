import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { CartItem } from './auditLogic.ts';
import {
  computeMascotTargetPosition,
  deriveMascotBagVisuals,
  getMascotDimensions,
} from './floatingMascotLogic.ts';

const MOCK_CART: CartItem[] = [
  {
    product: {
      id: 46,
      page: 1,
      name: 'Amul Butter 500gm',
      category: 'Dairy & Frozen',
      mrp: 295,
      salePrice: 276.79,
      pdfDiscount: '6.2%',
      flags: [],
    },
    quantity: 1,
  },
  {
    product: {
      id: 2003,
      page: 33,
      name: 'Maggi 6 Pack 420 gm',
      category: 'Groceries, Staples & Cooking',
      mrp: 90,
      salePrice: 84,
      pdfDiscount: '6.7%',
      flags: [],
    },
    quantity: 2,
  },
  {
    product: {
      id: 225,
      page: 4,
      name: 'Bikaji Bikaneri Bhujia 200 gm',
      category: 'Snacks, Namkeen & Sweets',
      mrp: 58,
      salePrice: 58,
      pdfDiscount: '0.0%',
      flags: [],
    },
    quantity: 1,
  },
];

describe('getMascotDimensions', () => {
  it('stays within 75-100px on desktop and 55-70px on mobile', () => {
    const desktop = getMascotDimensions(1440);
    assert.equal(desktop.isMobile, false);
    assert.ok(desktop.height >= 75 && desktop.height <= 100);

    const mobile = getMascotDimensions(390);
    assert.equal(mobile.isMobile, true);
    assert.ok(mobile.height >= 55 && mobile.height <= 70);
  });
});

describe('computeMascotTargetPosition', () => {
  it('stays strictly within safe viewport bounds across desktop scroll zones and waypoints', () => {
    for (const scrollProgress of [0, 0.25, 0.55, 0.92]) {
      for (let wp = 0; wp < 6; wp++) {
        const pose = computeMascotTargetPosition({
          viewportWidth: 1440,
          viewportHeight: 900,
          scrollProgress,
          waypointIndex: wp,
          pageContext: 'products',
          reducedMotion: false,
          chatOpen: false,
        });
        assert.ok(pose.x >= 12, `x=${pose.x} must stay inside left margin`);
        assert.ok(pose.x + pose.width <= 1440 - 12, `x+w must stay inside right margin`);
        assert.ok(pose.y >= 92, `y=${pose.y} must stay below sticky header`);
        assert.ok(pose.y + pose.height <= 900, `y+h must stay inside viewport`);
      }
    }
  });

  it('moves to calm docked pose when chat is open, checkout is active, or reducedMotion is enabled', () => {
    const chatPose = computeMascotTargetPosition({
      viewportWidth: 1440,
      viewportHeight: 900,
      scrollProgress: 0.5,
      waypointIndex: 2,
      pageContext: 'products',
      reducedMotion: false,
      chatOpen: true,
    });
    assert.equal(chatPose.calm, true);
    assert.equal(chatPose.zone, 'docked');

    const checkoutPose = computeMascotTargetPosition({
      viewportWidth: 1440,
      viewportHeight: 900,
      scrollProgress: 0.2,
      waypointIndex: 1,
      pageContext: 'checkout',
      reducedMotion: false,
      chatOpen: false,
    });
    assert.equal(checkoutPose.calm, true);
    assert.equal(checkoutPose.zone, 'checkout');

    const reducedPose = computeMascotTargetPosition({
      viewportWidth: 390,
      viewportHeight: 844,
      scrollProgress: 0.5,
      waypointIndex: 3,
      pageContext: 'products',
      reducedMotion: true,
      chatOpen: false,
    });
    assert.equal(reducedPose.calm, true);
    assert.equal(reducedPose.zone, 'docked');
  });

  it('hovers safely beside a clicked product card without covering it', () => {
    const cardRect = { left: 200, top: 320, width: 320, height: 180 };
    const pose = computeMascotTargetPosition({
      viewportWidth: 1440,
      viewportHeight: 900,
      scrollProgress: 0.4,
      waypointIndex: 0,
      pageContext: 'products',
      reducedMotion: false,
      chatOpen: false,
      focusRect: cardRect,
    });
    assert.equal(pose.zone, 'focus');
    assert.ok(pose.x >= cardRect.left + cardRect.width, 'mascot must hover beside card, never over it');
  });
});

describe('deriveMascotBagVisuals', () => {
  it('returns empty array for empty cart and derives exact product visuals as items are added/removed', () => {
    assert.deepEqual(deriveMascotBagVisuals([]), []);

    const oneItem = deriveMascotBagVisuals([MOCK_CART[0]]);
    assert.equal(oneItem.length, 1);
    assert.equal(oneItem[0].productId, 46);
    assert.equal(oneItem[0].kind, 'dairy');

    const threeItems = deriveMascotBagVisuals(MOCK_CART);
    assert.equal(threeItems.length, 3);
    assert.deepEqual(
      threeItems.map((i) => i.productId),
      [46, 2003, 225]
    );
    assert.equal(threeItems[1].kind, 'grocery');
    assert.equal(threeItems[2].kind, 'snack');

    // After removing item 46, its visual disappears cleanly
    const afterRemove = deriveMascotBagVisuals(MOCK_CART.slice(1));
    assert.deepEqual(
      afterRemove.map((i) => i.productId),
      [2003, 225]
    );
  });
});

describe('free-roaming mascot steering (no fixed position)', () => {
  it('freely traverses multiple viewport regions over time while staying strictly in bounds', async () => {
    const { createInitialRoamingState, stepRoamingMascot } = await import('./floatingMascotLogic');
    let state = createInitialRoamingState(1440, 900, 110, 118, 99123);
    const visitedRegions = new Set<string>();
    let minXSeen = state.x;
    let maxXSeen = state.x;
    let minYSeen = state.y;
    let maxYSeen = state.y;

    for (let i = 0; i < 650; i++) {
      state = stepRoamingMascot({
        state,
        dtSec: 0.05,
        viewportWidth: 1440,
        viewportHeight: 900,
        mascotWidth: 110,
        mascotHeight: 118,
        obstacles: [],
        calmMode: false,
        scrollDeltaY: i % 80 === 0 ? 120 : 0,
      });
      assert.ok(state.x >= 16 && state.x + 110 <= 1440 - 16, `x=${state.x} in bounds`);
      assert.ok(state.y >= 82 && state.y + 118 <= 900 - 24, `y=${state.y} in bounds`);
      visitedRegions.add(state.regionLabel);
      minXSeen = Math.min(minXSeen, state.x);
      maxXSeen = Math.max(maxXSeen, state.x);
      minYSeen = Math.min(minYSeen, state.y);
      maxYSeen = Math.max(maxYSeen, state.y);
    }

    assert.ok(maxXSeen - minXSeen > 420, 'Mascot must travel widely left-to-right (not fixed)');
    assert.ok(maxYSeen - minYSeen > 220, 'Mascot must travel widely top-to-bottom (not fixed)');
    assert.ok(visitedRegions.size >= 3, 'Mascot must roam across at least 3 viewport regions');
    assert.ok(state.spinTriggerCount >= 1, 'Mascot must trigger occasional 360-degree spins');
  });

  it('steers away from interactive obstacle rectangles', async () => {
    const { pickNextFreeRoamingWaypoint } = await import('./floatingMascotLogic');
    const centerObstacle = { left: 450, top: 260, right: 980, bottom: 620 };
    const wp = pickNextFreeRoamingWaypoint({
      currentX: 700,
      currentY: 400,
      viewportWidth: 1440,
      viewportHeight: 900,
      mascotWidth: 110,
      mascotHeight: 118,
      obstacles: [centerObstacle],
      seed: 12345,
    });

    const overlaps =
      wp.targetX < centerObstacle.right &&
      wp.targetX + 110 > centerObstacle.left &&
      wp.targetY < centerObstacle.bottom &&
      wp.targetY + 118 > centerObstacle.top;
    assert.equal(overlaps, false, 'Target waypoint should avoid central interactive obstacle');
  });
});

