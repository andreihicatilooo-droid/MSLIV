#!/bin/bash

# Быстрый скрипт для развертывания на Google Cloud Run

set -e

echo "🚀 Развертывание на Google Cloud Run..."

# Проверка gcloud
if ! command -v gcloud &> /dev/null; then
    echo "❌ gcloud CLI не найден. Установите его:"
    echo "https://cloud.google.com/sdk/docs/install"
    exit 1
fi

# Получение PROJECT_ID
PROJECT_ID=$(gcloud config get-value project)
if [ -z "$PROJECT_ID" ]; then
    echo "❌ PROJECT_ID не установлен"
    echo "Выполните: gcloud config set project YOUR_PROJECT_ID"
    exit 1
fi

echo "✓ Project ID: $PROJECT_ID"

# Имя сервиса
SERVICE_NAME="${1:-msliv-app}"
REGION="${2:-us-central1}"

echo "✓ Сервис: $SERVICE_NAME"
echo "✓ Регион: $REGION"

# Развертывание
echo ""
echo "⏳ Разворачиваю приложение..."
gcloud run deploy $SERVICE_NAME \
  --source . \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated \
  --memory 512Mi \
  --cpu 1

echo ""
echo "✅ Развертывание завершено!"
echo ""
echo "📍 URL приложения:"
gcloud run services describe $SERVICE_NAME --region $REGION --format 'value(status.url)'

echo ""
echo "💡 Смотрите логи:"
echo "gcloud run logs read $SERVICE_NAME --limit 50"
