import React from 'react';
import { Navigate } from 'react-router-dom';

// Unified AI Tutor entry: automatically opens UzFPS AI (@uzfps) inside Chats (Suhbat)
export function AiChatPage() {
  return <Navigate to="/suhbat?to=uzfps" replace />;
}
