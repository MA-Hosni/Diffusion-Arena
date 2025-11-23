import asyncio
import threading
import queue
from typing import Dict
from fastapi import WebSocket

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}

    async def connect(self, client_id: str, websocket: WebSocket):
        await websocket.accept()
        self.active_connections[client_id] = websocket

    def disconnect(self, client_id: str):
        if client_id in self.active_connections:
            del self.active_connections[client_id]

    async def send_personal_message(self, message: str, client_id: str):
        if client_id in self.active_connections:
            await self.active_connections[client_id].send_text(message)
            
    async def send_bytes(self, data: bytes, client_id: str):
        if client_id in self.active_connections:
            await self.active_connections[client_id].send_bytes(data)

class ResultPoller(threading.Thread):
    def __init__(self, output_queue, connection_manager: ConnectionManager):
        super().__init__()
        self.output_queue = output_queue
        self.connection_manager = connection_manager
        self.daemon = True # Daemon thread exits when main program exits
        self.running = True

    def run(self):
        print("ResultPoller thread started.")
        while self.running:
            try:
                # Blocking get with timeout to allow checking self.running
                result = self.output_queue.get(timeout=1.0)
                
                if result is None:
                    break
                    
                client_id, image_data = result
                
                # We need to run the async send method from this synchronous thread.
                # Since we are in a separate thread, we need to schedule it on the 
                # event loop where the websockets were created (the main thread's loop usually).
                # However, FastAPI/Uvicorn manages the loop. 
                # A safe way is to use asyncio.run_coroutine_threadsafe if we have access to the loop,
                # or just use a simple approach if we assume the manager methods are thread-safe enough 
                # (which they aren't strictly for async calls).
                
                # Better approach for this specific architecture:
                # The Poller thread puts items into an asyncio.Queue that the main loop consumes,
                # OR we use run_coroutine_threadsafe.
                
                # Let's try to get the running loop.
                try:
                    loop = asyncio.get_event_loop()
                    # This might fail if called from a thread where no loop is set.
                except RuntimeError:
                    # If we can't get the loop, we might need to pass it in __init__
                    pass
                
                # Actually, passing the loop is safer.
                # For now, let's assume we pass the loop to the poller.
                
            except queue.Empty:
                continue
            except Exception as e:
                print(f"Error in ResultPoller: {e}")

    def set_loop(self, loop):
        self.loop = loop

    def process_result(self, client_id, image_data):
        # This method is called by the loop when scheduled
        asyncio.create_task(self.connection_manager.send_bytes(image_data, client_id))

# Revised ResultPoller to use run_coroutine_threadsafe
class AsyncResultPoller(threading.Thread):
    def __init__(self, output_queue, connection_manager: ConnectionManager, loop):
        super().__init__()
        self.output_queue = output_queue
        self.connection_manager = connection_manager
        self.loop = loop
        self.daemon = True
        self.running = True

    def run(self):
        while self.running:
            try:
                result = self.output_queue.get(timeout=0.5)
                if result is None:
                    break
                
                client_id, data = result
                # Schedule the send task on the main event loop
                if isinstance(data, str):
                     asyncio.run_coroutine_threadsafe(
                        self.connection_manager.send_personal_message(data, client_id),
                        self.loop
                    )
                else:
                    asyncio.run_coroutine_threadsafe(
                        self.connection_manager.send_bytes(data, client_id),
                        self.loop
                    )
            except queue.Empty:
                continue
            except Exception as e:
                print(f"Error in poller: {e}")
