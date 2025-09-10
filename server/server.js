const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') }); // Load .env from root
const WebSocket = require('ws');
const https = require('https');
const fs = require('fs');
const { spawn } = require('child_process');
const axios = require('axios');

// --- Configuration ---
const COZE_API_ENDPOINT = 'https://api.coze.cn/v1/workflows/chat';
const REGULAR_TALK_WORKFLOW_ID = "7540208844463915047"; // Default workflow for regular chat

// --- State ---
let accessToken = null;
let tokenExpiresAt = 0;

// --- Token Management ---

/**
 * Executes the get_token.py script to fetch a new access token.
 * @returns {Promise<void>}
 */
function refreshToken() {
    return new Promise((resolve, reject) => {
        console.log('Attempting to refresh access token by calling get_token.py...');
        
        // Ensure the Python script is executable
        fs.chmodSync(path.join(__dirname, 'get_token.py'), '755');

        const pythonExecutable = path.join(__dirname, '.venv', 'bin', 'python');
        const pythonProcess = spawn(pythonExecutable, [path.join(__dirname, 'get_token.py')], {
            env: {
                ...process.env, // Pass existing env vars
                // Explicitly add the required variables for Coze
                COZE_CLIENT_ID: process.env.COZE_CLIENT_ID,
                COZE_PRIVATE_KEY: process.env.COZE_PRIVATE_KEY,
                COZE_PUBLIC_KEY_ID: process.env.COZE_PUBLIC_KEY_ID,
                COZE_API_BASE: process.env.COZE_API_BASE,
            }
        });

        let tokenData = '';
        let errorData = '';

        pythonProcess.stdout.on('data', (data) => {
            tokenData += data.toString();
        });

        pythonProcess.stderr.on('data', (data) => {
            errorData += data.toString();
        });

        pythonProcess.on('close', (code) => {
            if (code !== 0) {
                console.error(`get_token.py script exited with code ${code}`);
                console.error('Stderr:', errorData);
                return reject(new Error('Failed to get access token from Python script.'));
            }
            try {
                const parsedData = JSON.parse(tokenData);
                if (parsedData.access_token && parsedData.expires_in) {
                    accessToken = parsedData.access_token;
                    // Set expiration time to be 60 seconds before it actually expires, for safety margin
                    tokenExpiresAt = Date.now() + (parsedData.expires_in - 60) * 1000;
                    console.log('Successfully refreshed access token.');
                    resolve();
                } else {
                    reject(new Error('Invalid token data received from Python script.'));
                }
            } catch (e) {
                console.error('Failed to parse token data:', tokenData);
                reject(e);
            }
        });
    });
}

/**
 * Checks if the token is expired or about to expire, and refreshes it if needed.
 * @returns {Promise<void>}
 */
async function ensureValidToken() {
    if (!accessToken || Date.now() >= tokenExpiresAt) {
        console.log('Access token is missing or expired. Refreshing...');
        await refreshToken();
    }
}

// --- WebSocket Server ---

const httpsServer = https.createServer({
    key: fs.readFileSync(path.join(__dirname, '../localhost+1-key.pem')),
    cert: fs.readFileSync(path.join(__dirname, '../localhost+1.pem')),
});

const wss = new WebSocket.Server({ server: httpsServer });

wss.on('connection', (ws) => {
    console.log('客户端已连接 (wss://)');

    ws.on('message', async (message) => {
        try {
            const clientData = JSON.parse(message);
            console.log('Received from client:', clientData);

            // Ensure we have a valid token before making an API call
            await ensureValidToken();

            // Prepare the request to Coze's HTTP API, matching the correct cURL structure
            const cozePayload = {
                workflow_id: REGULAR_TALK_WORKFLOW_ID,
                app_id: "7539670124228493363",
                conversation_id: clientData.conversation_id || "",
                parameters: {},
                additional_messages: [
                    {
                        content_type: "text",
                        role: "user",
                        type: "question",
                        content: clientData.payload.content,
                    }
                ]
            };

            console.log('Sending payload to Coze API:', JSON.stringify(cozePayload, null, 2));

            const response = await axios.post(COZE_API_ENDPOINT, cozePayload, {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json',
                    'Accept': '*/*',
                    'Connection': 'keep-alive',
                },
                responseType: 'stream', // Handle streaming response
                proxy: false // Explicitly disable proxy to avoid potential issues
            });

            let cozeBuffer = '';
            let currentEvent = null;

            response.data.on('data', (chunk) => {
                cozeBuffer += chunk.toString();
                let eolIndex;

                while ((eolIndex = cozeBuffer.indexOf('\n')) >= 0) {
                    const line = cozeBuffer.substring(0, eolIndex).trim();
                    cozeBuffer = cozeBuffer.substring(eolIndex + 1);

                    if (line.startsWith('event:')) {
                        currentEvent = line.substring(6).trim();
                    } else if (line.startsWith('data:')) {
                        const jsonData = line.substring(5).trim();
                        if (currentEvent === 'conversation.message.delta' && jsonData) {
                            try {
                                const data = JSON.parse(jsonData);
                                if (data.type === 'answer' && data.content) {
                                    // The 'content' is a stringified JSON, parse it again
                                    const content = JSON.parse(data.content);
                                    const { audio_msg, audio_url } = content;

                                    // Construct the simple message format expected by the frontend
                                    const clientMessage = {
                                        type: 'answer',
                                        text: audio_msg,
                                        audio: audio_url
                                    };

                                    // Send the translated, simple message to the client
                                    ws.send(JSON.stringify(clientMessage));
                                }
                            } catch (e) {
                                console.warn('Could not parse Coze data content:', e);
                            }
                        }
                    } else if (line === '') {
                        // Empty line signifies end of an event
                        currentEvent = null;
                    }
                }
            });

            response.data.on('end', () => {
                console.log('--- Coze API Stream Ended ---');
            });

        } catch (error) {
            console.error('Error processing client message or calling Coze API:', error.response ? error.response.data : error.message);
            ws.send(JSON.stringify({ type: 'error', content: 'Failed to communicate with Coze API.' }));
        }
    });

    ws.on('close', (code, reason) => {
        console.log(`Client disconnected: ${code} ${reason}`);
    });

    ws.on('error', (error) => {
        console.error('Error with client WebSocket:', error);
    });
});

// --- Server Startup ---

httpsServer.listen(8080, '0.0.0.0', async () => {
    console.log('Secure WebSocket server started on port 8080 (wss://).');
    try {
        // Get the initial token on startup
        await ensureValidToken();
        console.log('Initial access token obtained. Server is ready.');
    } catch (error) {
        console.error('FATAL: Could not obtain initial access token. Please check Python environment and credentials.', error);
        process.exit(1); // Exit if we can't get a token
    }
});
