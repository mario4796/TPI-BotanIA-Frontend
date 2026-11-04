# Dispositivos: frontend integrado

## Cómo probarlo

1. Iniciar el backend con PostgreSQL y MQTT configurados como indica su documentación. En desarrollo, `environment.apiUrl` usa `/api`; `proxy.conf.json` reenvia `/api` y `/hubs/**` al backend en `http://localhost:5106`. La ruta `/hubs/**` requiere `ws: true` para SignalR. Si cambia el puerto del backend, actualizar ambos destinos y reiniciar `npm start`.
2. Desde `front`, ejecutar `npm ci` si faltan dependencias y `npm start`. Usar el origen autorizado por CORS del backend, normalmente `http://localhost:4200`. El certificado HTTPS local del backend debe estar reconocido por el navegador.
3. Iniciar sesión y entrar a **Dispositivos → Agregar dispositivo**.
4. Escribir `esp32-botania-01` o escanear un QR cuyo contenido sea exactamente ese texto. El servidor valida el ID y si ya está registrado.
5. Seguir la guía Wi-Fi si hace falta. La red del ESP32 es `BotanIA-Config`, contraseña `botania123`, portal `http://192.168.4.1`. Volver a la red habitual para terminar el alta.
6. Elegir nombre y domicilio existente; la planta es opcional. El alta espera la respuesta del servidor y luego muestra “Esperando lectura” hasta que lleguen mediciones reales.

La cámara necesita permiso del navegador y un contexto seguro (HTTPS o localhost). Desde un celular, una IP de la PC por HTTP generalmente no permite cámara: se puede ingresar el ID manualmente. No hay restricciones de Premium en este flujo.

## Alcance

- Listado y detalle reales, búsqueda, estados, fecha de última comunicación y cuatro mediciones: suelo, temperatura, humedad ambiente y luminosidad relativa.
- SignalR en `/hubs/devices`, con la misma cookie HttpOnly del login, reconexión y nueva consulta al recuperar la conexión. HTTP de respaldo cada 30 segundos si el canal en vivo no está conectado.
- Lecturas inválidas o no disponibles se muestran sin valor. Un cero válido se conserva. Un equipo online sin comunicación reciente pasa visualmente a offline.
- Historial real por sensor de 1, 7 o 30 días, gráfico y tabla, con paginación de 200 lecturas y fechas locales. No se inventan eventos ni mediciones.
- Cambios de nombre/domicilio y asignación de planta mediante endpoints separados. Si hay una planta asignada, se debe desvincular antes de cambiar el domicilio.
- Baja permanente con confirmación: el backend conserva el historial, pero ese ID no puede registrarse otra vez. Evitar usarla para reiniciar el prototipo.
- Relé, riego, depósito, localización sonora y control remoto de LEDs no se ofrecen como acciones funcionales. La barra LED sigue las reglas locales del sketch.

El frontend no se conecta a MQTT y no contiene credenciales del broker. Este cambio no requiere modificar el esquema SQL ni el sketch vigente.

## Verificación realizada

- 22 pruebas de dispositivos: valores válidos/inválidos, historial, contratos HTTP, alta real, errores, SignalR, aislamiento de sesión y carreras entre consultas y eventos.
- Build de desarrollo correcto; formato comprobado en los archivos de dispositivos.
- La batería global está bloqueada por un error previo en `plant.service.spec.ts` (usa `createPlantTask`, ausente en `PlantService`).
- El build de producción está bloqueado por presupuestos de CSS existentes en landing, app-shell, plant-sheet, recreational-diagnosis y create-plant. No se aumentaron los límites. Los estilos de dispositivos quedan por debajo del máximo de error.
- La herramienta de navegador no pudo acceder al servidor local de prueba. Falta comprobar visualmente escritorio/celular, permisos y lectura de QR con cámara, y el recorrido completo con sesión, backend, broker y ESP32 reales.
