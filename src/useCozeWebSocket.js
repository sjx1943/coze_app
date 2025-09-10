// src/useCozeWebSocket.js
import { useState, useEffect } from 'react';
import socketService from './services/socketService';

const useCozeWebSocket = (conversationId) => {
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);

  useEffect(() => {
    if (!conversationId) return;

    // Connect the service when conversationId is available
    socketService.connect(conversationId);

    const handleConnection = (status) => {
      setIsConnected(status);
    };

    const handleError = (errorMessage) => {
      setError(errorMessage);
    };

    const handleMessage = (data) => {
      if (data.type === 'answer') {
        // 后端现在发送结构化的数据
        const { text, audio } = data;

        const newMessage = {
          role: 'assistant',
          content: text, // 显示 audio_msg 的内容
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, newMessage]);

        if (audio) {
          console.log('Audio URL received:', audio);
          setAudioUrl(audio); // 直接使用 audio_url
        }
        
      } else if (data.type === 'error') {
        setError(`Backend Error: ${data.content}`);
      }
    };

    // Register listeners
    socketService.on('connection', handleConnection);
    socketService.on('error', handleError);
    socketService.on('message', handleMessage);

    // Cleanup: remove listeners when the component unmounts
    return () => {
      socketService.off('connection', handleConnection);
      socketService.off('error', handleError);
      socketService.off('message', handleMessage);
    };
  }, [conversationId]);

  const sendMessage = (text) => {
    const userMessage = {
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMessage]);
    socketService.sendMessage(text);
  };

  const sendAudio = (audioData) => {
    // Optionally, add a placeholder message in the UI for the audio
    const userMessage = {
      role: 'user',
      content: '[Audio message sent]',
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMessage]);
    socketService.sendAudio(audioData);
  };

  return { isConnected, messages, error, audioUrl, sendMessage, sendAudio };
};

export default useCozeWebSocket;