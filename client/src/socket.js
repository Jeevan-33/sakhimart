import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { ORIGIN } from './api/axios.js';

let socket;
let usedToken;

// One shared connection. It is recreated when the signed-in user changes, so private events reach the right person.
export function getSocket() {
  const token = localStorage.getItem('sakhimart_token') || '';
  if (!socket || usedToken !== token) {
    socket?.disconnect();
    socket = io(ORIGIN, { auth: { token } });
    usedToken = token;
  }
  return socket;
}

// Listen to a live event while the component is on screen
export function useSocketEvent(event, handler) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const s = getSocket();
    const fn = (data) => ref.current(data);
    s.on(event, fn);
    return () => s.off(event, fn);
  }, [event]);
}
