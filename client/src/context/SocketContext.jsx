import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { ORIGIN } from '../api/axios.js';
import { useAuth } from './AuthContext.jsx';

const SocketContext = createContext({ socket: null, connected: false });
export const useSocket = () => useContext(SocketContext);

export function SocketProvider({ children }) {
  const { user, loading } = useAuth();
  const [state, setState] = useState({ socket: null, connected: false });

  useEffect(() => {
    if (loading) return;
    const token = localStorage.getItem('sakhimart_token');
    const s = io(ORIGIN, { auth: token ? { token } : {} });
    s.on('connect', () => setState({ socket: s, connected: true }));
    s.on('disconnect', () => setState({ socket: s, connected: false }));
    setState({ socket: s, connected: false });
    return () => s.disconnect();
  }, [user?.id, loading]);

  return <SocketContext.Provider value={state}>{children}</SocketContext.Provider>;
}

export function useSocketEvent(event, handler) {
  const { socket } = useSocket();
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!socket) return;
    const fn = (payload) => ref.current(payload);
    socket.on(event, fn);
    return () => socket.off(event, fn);
  }, [socket, event]);
}
