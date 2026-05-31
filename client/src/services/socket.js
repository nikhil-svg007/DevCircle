import { io } from 'socket.io-client';

let socket;

const getApiBaseUrl = () => import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

// Singleton socket instance to avoid duplicate connections + duplicate listeners.
export const getSocket = () => {
  if (!socket) {
    socket = io(getApiBaseUrl());
  }
  return socket;
};

