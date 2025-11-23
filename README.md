# Diffusion Arena

A real-time, parallelized AI image generation application using Stable Diffusion, Python (FastAPI), and React.

## Prerequisites

-   **Python 3.8+**
-   **Node.js 16+**
-   **Git**
-   **CUDA-capable GPU** (Optional, but recommended for speed. Defaults to CPU if not available).

## Installation

### 1. Clone the Repository

```bash
git clone https://github.com/MA-Hosni/Diffusion-Arena.git
cd Diffusion-Arena
```

### 2. Backend Setup

1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```

2.  Create a virtual environment (recommended):
    ```bash
    python -m venv venv
    # Windows
    .\venv\Scripts\activate
    # Linux/Mac
    source venv/bin/activate
    ```

3.  Install dependencies:
    ```bash
    pip install -r requirements.txt
    ```

4.  **Download the Model**:
    -   Download the Stable Diffusion model checkpoint (`.ckpt` or SafeTensors) from the following Google Drive link:
    -   **[\[GOOGLE DRIVE LINK CLICK HERE TO DOWNLOAD\]](https://drive.google.com/file/d/1JEsSyF_pLpy3UZscXCxTOwRPKF1f3DNc/view?usp=sharing)**
    -   Place the downloaded file into the `backend/data` folder.
    -   *Note: Ensure the file is named correctly or update the path in `backend/app/inference.py` if necessary.*

### 3. Frontend Setup

1.  Open a new terminal and navigate to the frontend directory:
    ```bash
    cd frontend
    ```

2.  Install dependencies:
    ```bash
    npm install
    ```

## Running the Application

### 1. Start the Backend Server

In your backend terminal (with venv activated):

```bash
python run.py
```

You should see output indicating that worker processes are starting.

### 2. Start the Frontend Client

In your frontend terminal:

```bash
npm run dev
```

### 3. Access the App

Open your browser and navigate to the URL shown in the frontend terminal (usually `http://localhost:5173`).

## Project Structure

-   `backend/`: FastAPI server and Python multiprocessing logic.
-   `frontend/`: React application.
-   `explanation/`: Detailed documentation and presentation guides.