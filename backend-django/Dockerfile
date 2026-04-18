# Use a smaller base image for production (slim version)
FROM python:3.10-slim AS base

# Set environment variables to avoid buffering
ENV PYTHONUNBUFFERED=1

# Set the working directory in the container
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libpq-dev \
    libreoffice \
    fonts-dejavu \
    fontconfig \
    && rm -rf /var/lib/apt/lists/*

# Create font directories
RUN mkdir -p /usr/local/share/fonts/noticia /usr/local/share/fonts/benedict

# Copy local fonts from your project
COPY fonts/NoticiaText-Regular.ttf /usr/local/share/fonts/noticia/
COPY fonts/NoticiaText-Bold.ttf /usr/local/share/fonts/noticia/
COPY fonts/NoticiaText-BoldItalic.ttf /usr/local/share/fonts/noticia/
COPY fonts/NoticiaText-Italic.ttf /usr/local/share/fonts/noticia/
COPY fonts/benedict-regular.otf /usr/local/share/fonts/benedict/

# Refresh font cache and verify
RUN fc-cache -fv && \
    echo "=== Installed fonts ===" && \
    fc-list | grep -i -e "Noticia" -e "Benedict"

# Copy only the requirements.txt first to leverage Docker cache for dependencies
COPY requirements.txt .

# Install dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of the application files
COPY . .

# Expose port for the application
EXPOSE 8000

# Use Gunicorn as the application server
CMD ["gunicorn", "freshperience_main.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "3"]