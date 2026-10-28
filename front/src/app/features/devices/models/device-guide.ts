// Estados del firmware BotanIA 1.2.1. JSON conservado para generar la guía PDF.
// prettier-ignore
export const DEVICE_LED_GUIDE = [
  { "color": "#16803b", "pattern": "Dos ondas verdes del centro a los extremos", "meaning": "El ESP32 acaba de conectar con MQTT.", "action": "La conexión está lista; las lecturas aparecen cuando BotanIA las recibe." },
  {
    "color": "#777777",
    "pattern": "Blanco progresivo",
    "meaning": "La barra se enciende por segmentos durante el arranque (1,2 segundos).",
    "action": "Esperá a que termine de iniciar."
  },
  {
    "color": "#2563eb",
    "pattern": "Azul: un punto va y vuelve",
    "meaning": "Está buscando o recuperando la conexión Wi-Fi.",
    "action": "Si no conecta, el portal se abre luego de 15 segundos sin red desde el encendido."
  },
  {
    "color": "#2563eb",
    "pattern": "Azul: toda la barra respira",
    "meaning": "El portal de configuración Wi-Fi está abierto.",
    "action": "Conectate a BotanIA-Config y abrí 192.168.4.1."
  },
  {
    "color": "#9333ea",
    "pattern": "Violeta: dos pulsos suaves",
    "meaning": "Tiene Wi-Fi, pero todavía no conecta al broker MQTT.",
    "action": "Revisá Internet y la disponibilidad del servicio. Puede estar sincronizando la hora."
  },
  {
    "color": "#16803b",
    "pattern": "Toda la barra verde fija",
    "meaning": "Wi-Fi y MQTT conectados, sin falla del AHT y sin alerta de suelo seco.",
    "action": "El equipo está monitoreando. No garantiza que la planta esté saludable."
  },
  {
    "color": "#16803b",
    "pattern": "Verde con un pulso breve de brillo",
    "meaning": "El ESP32 acaba de enviar una publicación al broker: el verde aumenta suavemente y vuelve en 240 ms.",
    "action": "La app se actualiza cuando el backend recibe y guarda la medición."
  },
  {
    "color": "#ad6500",
    "pattern": "Ámbar / naranja pulsante",
    "meaning": "Humedad del suelo menor al 30 % según la calibración actual.",
    "action": "Comprobá el sustrato antes de regar. Este umbral es provisional."
  },
  {
    "color": "#ad6500",
    "pattern": "Barra de humedad: ámbar o verde",
    "meaning": "Al pulsar el botón de humedad, entre 1 y 8 LEDs muestran el porcentaje durante 5 segundos.",
    "action": "Más LEDs indican mayor humedad. Si es menor al 30 %, el nivel se muestra en ámbar. La consulta funciona también sin conexión."
  },
  {
    "color": "#dc2626",
    "pattern": "Rojo: dos destellos cortos repetidos",
    "meaning": "El sensor AHT de temperatura y humedad no está respondiendo.",
    "action": "Revisá alimentación, GND, SDA y SCL. La consulta por botón y el portal Wi-Fi tienen prioridad temporal."
  },
  {
    "color": "#dc2626",
    "pattern": "Rojo progresivo y luego tres destellos",
    "meaning": "Se está manteniendo pulsado el botón Wi-Fi. Al llegar a 5 segundos se borra la red y se reinicia.",
    "action": "Soltá antes de los 5 segundos para evitar el borrado. Después del reinicio configurá la red nuevamente."
  }
] as const;
