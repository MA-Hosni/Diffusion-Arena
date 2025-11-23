import time
import io
import os
import base64
import torch
from PIL import Image

def dummy_inference(prompt):
    """Generate a dummy image for testing or fallback."""
    print(f"Generating dummy image for: {prompt}")
    time.sleep(2) # Simulate work
    img = Image.new('RGB', (512, 512), color = (73, 109, 137))
    return img

def inference_loop(input_queue, output_queue):
    """
    Main loop for the inference process.
    """
    print("Initializing Inference Process...")
    
    model = None
    try:
        from diffusers import StableDiffusionPipeline
        print("Loading Stable Diffusion Pipeline...")
        # Use float16 if cuda is available for memory efficiency
        if torch.cuda.is_available():
            print("Using CUDA")
            model = StableDiffusionPipeline.from_pretrained("runwayml/stable-diffusion-v1-5", torch_dtype=torch.float16)
            model = model.to("cuda")
        else:
            print("Using CPU (Warning: Slow)")
            model = StableDiffusionPipeline.from_pretrained("runwayml/stable-diffusion-v1-5")
            
        print("Model loaded successfully.")
    except Exception as e:
        print(f"Failed to load model: {e}")
        print("Falling back to dummy inference.")
        model = None

    while True:
        try:
            task = input_queue.get()
            if task is None:
                print("Inference process stopping...")
                break
            
            client_id, prompt = task
            pid = os.getpid()
            print(f"[Process {pid}] Processing request for {client_id}: {prompt}")
            
            # Notify client that processing started (optional, handled by main usually)
            # But here we just do the work
            
            image = None
            if model:
                try:
                    # Run inference
                    with torch.autocast("cuda") if torch.cuda.is_available() else torch.no_grad():
                        image = model(prompt).images[0]
                except Exception as e:
                    print(f"[Process {pid}] Inference error: {e}")
                    # Fallback to dummy if runtime error
                    image = dummy_inference(prompt)
            else:
                image = dummy_inference(prompt)
            
            # Convert image to bytes
            img_byte_arr = io.BytesIO()
            image.save(img_byte_arr, format='PNG')
            img_bytes = img_byte_arr.getvalue()
            
            # Send back result
            output_queue.put((client_id, img_bytes))
            print(f"[Process {pid}] Result sent for {client_id}")
            
        except Exception as e:
            print(f"Error in inference loop: {e}")
