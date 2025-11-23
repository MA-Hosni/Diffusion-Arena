export class SocketClient {
    private url: string;
    public onMessage: (data: ArrayBuffer) => void;
    public onStatus: (status: string) => void;
    public socket: WebSocket | null;
    private isConnected: boolean;

    constructor(url: string, onMessage: (data: ArrayBuffer) => void, onStatus: (status: string) => void) {
        this.url = url;
        this.onMessage = onMessage;
        this.onStatus = onStatus;
        this.socket = null;
        this.isConnected = false;
    }

    connect(clientId: string) {
        if (this.socket) {
            this.socket.close();
        }

        this.socket = new WebSocket(`${this.url}/${clientId}`);
        this.socket.binaryType = 'arraybuffer';

        this.socket.onopen = () => {
            console.log('Connected to WebSocket');
            this.isConnected = true;
            this.onStatus('Connected');
        };

        this.socket.onmessage = (event: MessageEvent) => {
            if (typeof event.data === 'string') {
                console.log('Received text:', event.data);
                this.onStatus(event.data);
            } else {
                console.log('Received binary data');
                this.onMessage(event.data);
            }
        };

        this.socket.onclose = () => {
            console.log('Disconnected from WebSocket');
            this.isConnected = false;
            this.onStatus('Disconnected');
        };

        this.socket.onerror = (error: Event) => {
            console.error('WebSocket error:', error);
            this.onStatus('Connection Error');
        };
    }

    sendPrompt(prompt: string) {
        if (this.socket && this.isConnected) {
            this.socket.send(prompt);
        } else {
            console.error('Socket not connected');
        }
    }
}
