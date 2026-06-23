# Развертывание на Google Cloud Run

## Шаг 1: Установите Google Cloud CLI

```bash
# macOS
brew install google-cloud-sdk

# Windows
# Скачайте с https://cloud.google.com/sdk/docs/install

# Linux
curl https://sdk.cloud.google.com | bash
exec -l $SHELL
gcloud init
```

## Шаг 2: Аутентифицируйтесь в Google Cloud

```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
```

Замените `YOUR_PROJECT_ID` на ID вашего Google Cloud проекта.

## Шаг 3: Настройте Docker (если используете локально)

```bash
gcloud auth configure-docker gcr.io
```

## Шаг 4: Разверните приложение на Cloud Run

### Вариант A: Прямое развертывание (рекомендуется)

```bash
gcloud run deploy msliv-app \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

### Вариант B: Через Container Registry

```bash
# Соберите образ
docker build -t gcr.io/YOUR_PROJECT_ID/msliv-app:latest .

# Загрузите в Container Registry
docker push gcr.io/YOUR_PROJECT_ID/msliv-app:latest

# Разверните на Cloud Run
gcloud run deploy msliv-app \
  --image gcr.io/YOUR_PROJECT_ID/msliv-app:latest \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

## Шаг 5: Получите публичный URL

После развертывания вы увидите URL:

```
Service [msliv-app] revision [msliv-app-xxxxx] has been deployed and is serving 100 percent of traffic.
Service URL: https://msliv-app-xxxxx-uc.a.run.app
```

## Что это даст вам?

✓ Публичный HTTPS URL  
✓ Автоматическое масштабирование  
✓ Платишь только за использование  
✓ Бесплатный tier: ~180k requests/месяц  

## Окружение переменных

Если нужен GEMINI_API_KEY, добавьте при развертывании:

```bash
gcloud run deploy msliv-app \
  --source . \
  --set-env-vars GEMINI_API_KEY=your_key \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

## Мониторинг

Смотрите логи:
```bash
gcloud run logs read msliv-app --limit 100
```

Управляйте сервисом:
```bash
gcloud run services describe msliv-app
```
