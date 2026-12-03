# 🛡️ SafeLink Shield — Extensión de Chrome (Manifest V3)

Extensión oficial del proyecto **SafeLink AI** (*"Antes de confiar, verifica"* · Costa Rica) que se conecta en tiempo real a tu backend (`http://localhost:5000/api/analysis/scan`) para **detectar y bloquear directamente** mensajes fraudulentos y enlaces de phishing en cualquier sitio web (WhatsApp Web, Gmail, Facebook Marketplace, etc.).

---

## Cómo instalarla en Google Chrome o Microsoft Edge (10 segundos)

1. Abre **`chrome://extensions`** (o **`edge://extensions`**) en tu navegador.
2. Activa el interruptor **"Modo de desarrollador"** (esquina superior derecha).
3. Haz clic en **"Cargar descomprimida"** (*Load unpacked*).
4. Selecciona la carpeta **`extension`** dentro de tu proyecto (`proyecto graduacion/extension`).

---

## Cómo demostrar el bloqueo activo en vivo

Asegúrate de tener encendido tu backend (`http://localhost:5000`). Luego puedes probar **3 formas**:

1. **Desde el Popup de la extensión:**
   - Haz clic en el ícono **SafeLink Shield** en la barra de Chrome.
   - Pega un texto de estafa (ej: *"Buenas le hablo del OIJ para una llamada tripartita con el contador por la firma digital y le pagué de más por SINPE Móvil"*) y pulsa **Analizar y bloquear si es estafa**.
   - Si el riesgo supera el umbral (`isBlocked: true`), se inyectará automáticamente la **pantalla roja de bloqueo** sobre la pestaña activa y el bloqueo quedará auditado en MySQL (`audit_logs`).
2. **Clic derecho en cualquier página (WhatsApp Web, Gmail, etc.):**
   - Selecciona cualquier texto o haz clic derecho sobre un enlace sospechoso → elige **`🛡️ Analizar texto con SafeLink AI`** o **`🛡️ Verificar enlace con SafeLink AI`**.
3. **Auto-protección de URLs:**
   - Al navegar hacia dominios no oficiales que intenten suplantar bancos o instituciones de Costa Rica (`bac`, `bncr`, `hacienda`, `sinpe`), la extensión consulta automáticamente a LinkGuard y despliega el escudo protector si detecta phishing.
