import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext.jsx';
import { TOKEN_KEY } from '../api/client.js';

const SocketContext = createContext(null);
export const useSocket = () => useContext(SocketContext);

// Opens ONE live connection while someone is logged in, and closes it on logout.
export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!user) return undefined;

    const instance = io(import.meta.env.VITE_SOCKET_URL || '/', {
      auth: { token: localStorage.getItem(TOKEN_KEY) },
    });
    setSocket(instance);

    return () => {
      instance.disconnect();
      setSocket(null);
    };
  }, [user?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}
