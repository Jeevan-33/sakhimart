import { io } from 'socket.io-client';

// Usage: node src/scripts/socketListen.js [JWT token]
// With a token you also receive private events (order:new / order:updated).
const socket = io('http://localhost:5000', { auth: { token: process.argv[2] } });

socket.on('connect', () => console.log('connected', socket.id));
['stock:updated', 'order:new', 'order:updated'].forEach((ev) =>
  socket.on(ev, (data) => console.log(ev, JSON.stringify(data)))
);