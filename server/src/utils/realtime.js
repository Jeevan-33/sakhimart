// Emits live events. Wrapped in try/catch so a socket problem can never fail an API request.
const safe = (fn) => {
  try {
    fn();
  } catch (e) {
    console.error('socket emit failed:', e.message);
  }
};

export const emitStock = (req, productId, stock) =>
  safe(() => req.app.get('io').emit('stock:updated', { productId: String(productId), stock }));

export const emitToUser = (req, userId, event, payload) =>
  safe(() => req.app.get('io').to(`user:${userId}`).emit(event, payload));