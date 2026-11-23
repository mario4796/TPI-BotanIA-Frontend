// Estados del firmware ESP-IDF 3.x. Sin pulsadores externos.
// prettier-ignore
export const DEVICE_LED_GUIDE = [
  {
    "color": "#2563eb",
    "pattern": "Azul: un punto va y vuelve",
    "meaning": "El equipo está buscando o recuperando el Wi-Fi.",
    "action": "Si no conecta, abrí WiFi en el LCD para configurar la red."
  },
  {
    "color": "#2563eb",
    "pattern": "Azul: toda la barra respira",
    "meaning": "El portal de configuración Wi-Fi está abierto.",
    "action": "Conectate a BotanIA-Config, clave botania123, y abrí 192.168.4.1."
  },
  {
    "color": "#9333ea",
    "pattern": "Violeta intermitente",
    "meaning": "Hay Wi-Fi, pero falta la conexión con BotanIA.",
    "action": "Puede estar sincronizando la hora. Revisá Internet y la disponibilidad del servicio."
  },
  {
    "color": "#16803b",
    "pattern": "Verde fijo",
    "meaning": "El equipo está conectado y no informa advertencias activas.",
    "action": "Los envíos al servidor no cambian el brillo. Consultá las lecturas para revisar cada planta."
  },
  {
    "color": "#ad6500",
    "pattern": "Ámbar pulsante",
    "meaning": "Alguna lectura está fuera del perfil configurado o el depósito necesita revisión.",
    "action": "Consultá el LCD para ver qué condición requiere atención."
  },
  {
    "color": "#dc2626",
    "pattern": "Rojo intermitente",
    "meaning": "Hay sensores, calibración o configuración por revisar.",
    "action": "Revisá los mensajes del LCD. Una falla grave de almacenamiento o del depósito también tiene prioridad."
  },
  {
    "color": "#b5b5b5",
    "pattern": "Blanco pulsante",
    "meaning": "Está activo el modo servicio local.",
    "action": "Calibrá solo el depósito desde el LCD. Salí de servicio para recibir asignaciones y reanudar MQTT."
  },
  {
    "color": "#00bcbc",
    "pattern": "Cian en movimiento",
    "meaning": "El controlador activó la salida de riego.",
    "action": "El color no confirma que esté circulando agua."
  },
  {
    "color": "#ad6500",
    "pattern": "Barra de humedad: ámbar o verde",
    "meaning": "La barra muestra durante cinco segundos la humedad consultada.",
    "action": "Tocá una planta en el LCD y elegí Mostrar en la barra. Más LEDs indican mayor humedad."
  },
  {
    "color": "#16803b",
    "pattern": "Un LED por planta",
    "meaning": "Cada LED individual representa una planta asignada: verde en rango, ámbar seco, azul húmedo y rojo sin lectura. Sin asignar queda apagado.",
    "action": "Asigná las plantas desde Configuración. Suelo y luz usan valores orientativos predeterminados. El logo se personaliza aparte."
  }
] as const;
