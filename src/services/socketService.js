const COZE_WORKFLOW_ID = "7540208844463915047";
const COZE_APP_ID = "7539670124228493363";

// --- Dynamic WebSocket URL ---
// In development (localhost), connect directly to the backend WSS server.
// In production, connect via the same host/port (expecting a reverse proxy).
const isDevelopment = window.location.hostname === 'localhost';
const WEBSOCKET_PROTOCOL = window.location.protocol === 'https:' ? 'wss' : 'ws';
const WEBSOCKET_URL = isDevelopment
  ? 'wss://localhost:8080'
  : `${WEBSOCKET_PROTOCOL}://${window.location.host}/api/ws`; // For production proxy

console.log(`WebSocket URL set to: ${WEBSOCKET_URL}`);
// --- End of Dynamic URL ---

class SocketService {
  socket = null;
  listeners = new Map();

  connect(conversationId) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      console.log('WebSocket is already connected.');
      return;
    }

    const fullUrl = `${WEBSOCKET_URL}?workflow_id=${COZE_WORKFLOW_ID}&app_id=${COZE_APP_ID}&conversation_id=${conversationId}`;
    this.socket = new WebSocket(fullUrl);

    this.socket.onopen = () => {
      console.log('SocketService: Connection established.');
      this.emit('connection', true);
    };

    this.socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      this.emit('message', data);
    };

    this.socket.onerror = (error) => {
      console.error('SocketService: WebSocket error:', error);
      this.emit('error', 'WebSocket connection error.');
    };

    this.socket.onclose = () => {
      console.log('SocketService: Connection closed.');
      this.socket = null;
      this.emit('connection', false);
    };
  }

  sendMessage(message, conversationId) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      // Format the message for the Coze WebSocket API
      const cozeMessage = {
        type: 'chat',
        payload: {
          content: message,
        },
        conversation_id: conversationId, // Include conversation_id
      };
      this.socket.send(JSON.stringify(cozeMessage));
    } else {
      console.error('SocketService: Cannot send message, socket is not open.');
    }
  }

  sendAudio(audioData) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      // Send audio data with a specific type
      this.socket.send(JSON.stringify({ type: 'audio', content: audioData }));
    } else {
      console.error('SocketService: Cannot send audio, socket is not open.');
    }
  }

  // Custom event emitter
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      const eventListeners = this.listeners.get(event).filter(cb => cb !== callback);
      this.listeners.set(event, eventListeners);
    }
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => callback(data));
    }
  }
}

// Export a singleton instance
const socketService = new SocketService();
export default socketService;
