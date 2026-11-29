# Build Frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# Backend & Final Runtime
FROM python:3.11-slim
WORKDIR /app

# Install dependencies
COPY backend/requirements.txt ./backend/
RUN pip install --no-cache-dir -r backend/requirements.txt

# Copy backend source
COPY backend/ ./backend/

# Copy built frontend assets
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

# Environment settings - port 7860 is default for HuggingFace Spaces & 8000 for standard
ENV PORT=7860
ENV PYTHONUNBUFFERED=1

EXPOSE 7860 8000

# Start production server
CMD ["python", "backend/main.py"]
