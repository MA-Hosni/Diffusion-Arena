import asyncio
import websockets
import sys

async def test_backend():
    uri = "ws://localhost:8000/ws/test_client"
    try:
        async with websockets.connect(uri) as websocket:
            print("Connected to WebSocket")
            
            prompt = "A beautiful sunset"
            print(f"Sending prompt: {prompt}")
            await websocket.send(prompt)
            
            while True:
                message = await websocket.recv()
                if isinstance(message, str):
                    print(f"Received status: {message}")
                else:
                    print(f"Received image data: {len(message)} bytes")
                    if len(message) > 0:
                        print("Test Passed!")
                        return
                    else:
                        print("Test Failed: Empty image data")
                        sys.exit(1)
                        
    except Exception as e:
        print(f"Test Failed: {e}")
        sys.exit(1)

if __name__ == "__main__":
    # Install websockets if needed: pip install websockets
    try:
        asyncio.run(test_backend())
    except KeyboardInterrupt:
        pass
