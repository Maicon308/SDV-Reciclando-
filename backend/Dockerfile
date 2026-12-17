FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
WORKDIR /app
COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt \
    && useradd --create-home --uid 10001 sdv
COPY backend /app/backend
COPY content /app/content
COPY public/images /app/public/images
RUN DJANGO_DEBUG=true DATABASE_ENGINE=sqlite DJANGO_SECRET_KEY=build-only-static-assets-no-runtime-secret-000000000000000000000000 \
    python backend/manage.py collectstatic --noinput \
    && mkdir -p /app/backend/media \
    && chown -R sdv:sdv /app/backend/media
WORKDIR /app/backend
USER sdv
EXPOSE 8000
CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "2", "--threads", "2", "--timeout", "60", "--access-logfile", "-", "--error-logfile", "-"]
