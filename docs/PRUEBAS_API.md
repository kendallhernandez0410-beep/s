# Guía Rápida de Pruebas de API — SafeLink AI

## 1. Documentación Interactiva (Swagger)
Abre en tu navegador:
- `http://localhost:5000/api-docs`

## 2. Verificación de Salud y MySQL (PowerShell)
```powershell
Invoke-RestMethod http://localhost:5000/health | ConvertTo-Json
```

## 3. Estado de los 8 Agentes OpenRouter
```powershell
Invoke-RestMethod http://localhost:5000/api/agents/status | ConvertTo-Json -Depth 4
```

## 4. Escaneo y Bloqueo Activo de Phishing (LinkGuard)
```powershell
$body = @{ type = "URL"; content = "http://bac-seguridad-actualizar-cr.com/login"; channel = "API" } | ConvertTo-Json
Invoke-RestMethod -Uri http://localhost:5000/api/analysis/scan -Method POST -ContentType "application/json" -Body $body | ConvertTo-Json -Depth 4
```

## 5. Consumo de APIs Oficiales de Costa Rica (Hacienda y BCCR)
```powershell
Invoke-RestMethod http://localhost:5000/api/external/hacienda/3101012019 | ConvertTo-Json -Depth 4
Invoke-RestMethod http://localhost:5000/api/external/bccr-exchange-rate | ConvertTo-Json
```

## 6. Generación Automática de Documentación con IA (SafeDoc AI)
```powershell
$docBody = @{ reportType = "EJECUTIVO_CIBERSEGURIDAD"; customNotes = "Resumen para Costa Rica" } | ConvertTo-Json
Invoke-RestMethod -Uri http://localhost:5000/api/reports/generate-ai-doc -Method POST -ContentType "application/json" -Body $docBody | ConvertTo-Json -Depth 3
```
