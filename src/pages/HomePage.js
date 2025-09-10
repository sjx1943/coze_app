import React, { useState, useEffect, useRef } from 'react';
import styles from './HomePage.module.css';
import useCozeWebSocket from '../useCozeWebSocket'; // Adjusted path
import { Link } from 'react-router-dom'; // For navigation

const HomePage = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [currentConversationId, setCurrentConversationId] = useState(`conv_${Date.now()}`);
  
  const { messages, isConnected, error, audioUrl, sendMessage, sendAudio } = useCozeWebSocket(currentConversationId);
  
  const messagesEndRef = useRef(null);
  const audioPlayerRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (audioUrl && audioPlayerRef.current) {
      audioPlayerRef.current.src = audioUrl;
      audioPlayerRef.current.play().catch(e => console.error("Audio playback failed:", e));
    }
  }, [audioUrl]);

  const handleToggleRecording = async () => {
    if (isRecording) {
      // Stop recording
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
    } else {
      // Start recording
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorderRef.current = new MediaRecorder(stream);
        audioChunksRef.current = [];

        mediaRecorderRef.current.ondataavailable = (event) => {
          audioChunksRef.current.push(event.data);
        };

        mediaRecorderRef.current.onstop = () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const reader = new FileReader();
          reader.readAsDataURL(audioBlob);
          reader.onloadend = () => {
            const base64Audio = reader.result.split(',')[1]; // Get base64 part
            sendAudio(base64Audio); // Send audio data via WebSocket
          };
           // Stop all tracks to release the microphone
          stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorderRef.current.start();
        setIsRecording(true);
      } catch (err) {
        console.error("Error accessing microphone:", err);
        alert("无法访问麦克风。请检查您的浏览器权限。");
      }
    }
  };

  const handleSendMessage = () => {
    if (!textInput.trim()) return;
    sendMessage(textInput, currentConversationId); // Pass conversationId
    setTextInput('');
  };

  return (
    <div className={styles.appContainer}>
      {/* Sidebar */}
      <div className={styles.sidebar}>
        <div className={styles.logo}>
          <i className={`ri-voiceprint-fill ${styles.logoIcon}`}></i>
          <span className={styles.logoText}>Voice AI</span>
        </div>
        <div className={styles.navItems}>
          <div className={`${styles.navItem} ${styles.active}`}>
            <i className="ri-mic-line"></i>
            <span className={styles.navItemText}>切换练习</span>
          </div>
          <div className={styles.navItem}>
            <i className="ri-upload-cloud-line"></i>
            <span className={styles.navItemText}>练习素材上传</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className={styles.mainContent}>
        <div className={styles.header}>
          <Link to="/account" className={styles.headerButton}>
            <span>我的</span>
            <div className={styles.avatar}>U</div>
          </Link>
        </div>

        <div className={styles.conversationArea}>
          <div className={styles.messages}>
            {messages.map((msg, index) => (
              <div key={index} className={`${styles.message} ${msg.role === 'user' ? styles.sent : styles.received}`}>
                <div className={styles.messageAvatar}>
                  <i className={msg.role === 'user' ? 'ri-user-line' : 'ri-robot-line'}></i>
                </div>
                <div className={styles.messageContent}>
                  <p>{msg.content}</p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div className={`${styles.subtitleArea} ${styles.glassCard}`}>
            <div className={styles.subtitleText}>
              {isConnected ? 'Connected. Type or record.' : 'Connecting...'}
              {error && `Error: ${error}`}
            </div>
          </div>

          <div className={styles.controlsArea}>
            <div className={styles.recordButton} onClick={handleToggleRecording}>
              <i className={isRecording ? 'ri-stop-fill' : 'ri-mic-line'}></i>
            </div>
            <div className={styles.inputArea}>
              <input
                type="text"
                className={styles.textInput}
                placeholder="输入文字消息..."
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              />
              <div className={styles.sendButton} onClick={handleSendMessage}>
                <i className="ri-send-plane-fill"></i>
              </div>
            </div>
          </div>
        </div>
      </div>
      <audio ref={audioPlayerRef} style={{ display: 'none' }} />
    </div>
  );
};

export default HomePage;
