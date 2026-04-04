# File: ./parser_service/Dockerfile (For Python Parser)

# 1. Use an official Python image
FROM python:3.9-slim

# 2. Set the working directory
WORKDIR /app

# 3. Install system dependencies required by lxml and other packages (Fixes Exit Code 1 error)
RUN apt-get update && apt-get install -y \
    build-essential \
    libxml2-dev \
    libxslt1-dev \
    pkg-config && \
    rm -rf /var/lib/apt/lists/*

# 4. Copy the requirements file and install Python dependencies
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# 5. Copy the application code
COPY . .

# 6. Define the port the container will listen on
EXPOSE 5000

# 7. Command to start the Flask application
CMD ["flask", "run", "--host=0.0.0.0"]