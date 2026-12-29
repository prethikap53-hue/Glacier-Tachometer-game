/**
 * 2D Collision Detection utilities (AABB, Circle, Circle-AABB, Point).
 */
export const Collision = {
  /**
   * Axis-Aligned Bounding Box (AABB) overlap test.
   * Rectangles use { x, y, width, height }.
   */
  rectRect(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  },

  /**
   * Circle-Circle overlap test.
   * Circles use { x, y, radius }.
   */
  circleCircle(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const rSum = a.radius + b.radius;
    return dx * dx + dy * dy <= rSum * rSum;
  },

  /**
   * Circle-AABB overlap test.
   */
  circleRect(circle, rect) {
    const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
    const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
    const dx = circle.x - closestX;
    const dy = circle.y - closestY;
    return dx * dx + dy * dy <= circle.radius * circle.radius;
  },

  /**
   * Point inside AABB test.
   */
  pointInRect(px, py, rect) {
    return (
      px >= rect.x &&
      px <= rect.x + rect.width &&
      py >= rect.y &&
      py <= rect.y + rect.height
    );
  },
};
