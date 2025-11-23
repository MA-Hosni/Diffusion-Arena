import multiprocessing
import uvicorn
import os
from app.inference import inference_loop
from app.main import create_app

def main():
    # Create queues for communication between processes
    # input_queue: (client_id, prompt)
    # output_queue: (client_id, image_data)
    input_queue = multiprocessing.Queue()
    output_queue = multiprocessing.Queue()

    # Start the inference process pool
    # We use a list to keep track of processes
    num_workers = 4 # Increased to 4 to maximize hardware utilization!
    # Note: Each worker loads a copy of the model. Watch your VRAM usage.
    
    processes = []
    print(f"Starting {num_workers} inference worker processes...")
    
    for i in range(num_workers):
        p = multiprocessing.Process(
            target=inference_loop,
            args=(input_queue, output_queue),
            name=f"Worker-{i+1}"
        )
        p.start()
        processes.append(p)
        print(f"Worker {i+1} started (PID: {p.pid})")

    try:
        # Create the FastAPI app with access to the queues
        # We pass queues to the app state or via a factory
        # Since uvicorn runs the app by import string or instance, 
        # passing arguments is trickier. We will use a factory pattern 
        # or global/singleton pattern for simplicity in this demo context,
        # but cleaner is to pass it to the app creation function.
        
        # However, uvicorn.run needs an import string for reload=True, 
        # or an app instance. With multiprocessing, we need to be careful.
        # We'll pass the queues to the app instance directly.
        
        app = create_app(input_queue, output_queue)
        
        # Run the web server
        # We run it in the main process (or could be another process)
        # Port 8000 is standard for FastAPI
        uvicorn.run(app, host="0.0.0.0", port=8000)
        
    except KeyboardInterrupt:
        print("Stopping...")
    finally:
        # Cleanup
        print("Shutting down workers...")
        for _ in processes:
            input_queue.put(None) # Sentinel for each worker
            
        for p in processes:
            p.join()
        print("Shutdown complete.")

if __name__ == "__main__":
    # Multiprocessing support for Windows
    multiprocessing.freeze_support()
    main()
