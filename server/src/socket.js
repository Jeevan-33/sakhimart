import jwt from 'jsonwebtoken';

// Rooms: every logged-in user joins "user:<id>".
// Later phases: sellers also join "shop:<shopId>" for new-order and low-stock alerts.
export function initSocket(io) {
  io.on('connection', (socket) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        const { id } = jwt.verify(token, process.env.JWT_SECRET);
        socket.join(`user:${id}`);
      } catch {
        /* guests can still receive public events such as stock:updated */
      }
    }
  });
}
