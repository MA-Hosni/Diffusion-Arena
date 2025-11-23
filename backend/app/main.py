import asyncio
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from app.manager import ConnectionManager, AsyncResultPoller

def create_app(input_queue, output_queue):
    app = FastAPI()

    # Allow CORS for frontend
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    manager = ConnectionManager()
    
    # We will store the poller in the app state to keep it alive
    app.state.poller = None

    @app.on_event("startup")
    async def startup_event():
        # Start the result poller thread
        # We pass the current event loop so the thread can schedule async tasks back to us
        loop = asyncio.get_running_loop()
        poller = AsyncResultPoller(output_queue, manager, loop)
        poller.start()
        app.state.poller = poller
        print("ResultPoller started in background.")

    @app.websocket("/ws/{client_id}")
    async def websocket_endpoint(websocket: WebSocket, client_id: str):
        await manager.connect(client_id, websocket)
        try:
            while True:
                # Wait for data from client (prompt)
                data = await websocket.receive_text()
                print(f"Received prompt from {client_id}: {data}")
                
                # Send acknowledgment
                await manager.send_personal_message("Processing...", client_id)
                
                # Put task in queue for inference process
                input_queue.put((client_id, data))
                
        except WebSocketDisconnect:
            manager.disconnect(client_id)
            print(f"Client {client_id} disconnected")

    @app.get("/")
    async def root():
        return {"message": "Stable Diffusion Backend Running"}

    return app
