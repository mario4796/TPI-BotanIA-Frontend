export interface PlantTip {
  icon: string;
  title: string;
  text: string;
}

export const PLANT_TIPS: PlantTip[] = [
  {
    icon: 'water_drop',
    title: 'Prueba del palito para el riego',
    text: 'Antes de regar, introducí un palito de madera en el sustrato. Si sale limpio y seco, es momento de regar; si sale con tierra pegada, aún tiene humedad.'
  },
  {
    icon: 'water_damage',
    title: 'El drenaje es fundamental',
    text: 'Asegurate de que tu maceta siempre tenga orificios de salida. El estancamiento de agua en el fondo pudre las raíces rápidamente.'
  },
  {
    icon: 'light_mode',
    title: 'Luz indirecta brillante',
    text: 'La mayoría de las plantas de interior prefieren estar cerca de una ventana con cortina delgada. El sol directo de mediodía puede quemar sus hojas.'
  },
  {
    icon: 'clean_hands',
    title: 'Llimpieza de hojas',
    text: 'El polvo acumulado en las hojas bloquea la luz e impide la fotosíntesis. Limpialas suavemente con un paño húmedo cada dos semanas.'
  },
  {
    icon: 'potted_plant',
    title: 'Evitá el plato con agua estancada',
    text: 'Si usás un plato debajo de la maceta, vacialo 15 minutos después de regar. Dejar la maceta sumergida en agua provoca asfixia radicular.'
  },
  {
    icon: 'humidity_indoor',
    title: 'Humedad ambiental en interiores',
    text: 'En invierno, las calefacciones secan el aire. Agrupá tus plantas o colocá un recipiente con agua cerca para elevar la humedad ambiental.'
  },
  {
    icon: 'thermostat',
    title: 'Cuidado con las corrientes de aire',
    text: 'Evitá ubicar tus plantas cerca de aires acondicionados, estufas o puertas que se abren constantemente. Los cambios bruscos de temperatura las estresan.'
  },
  {
    icon: 'yard',
    title: 'El sustrato correcto',
    text: 'No uses solo tierra de jardín en macetas. Mezclá turba, perlita y humus de lombriz para lograr un sustrato liviano, fértil y esponjoso.'
  },
  {
    icon: 'content_cut',
    title: 'Poda de mantenimiento',
    text: 'Retirá con frecuencia las hojas amarillas o secas. De esta manera, la planta no gasta energía en partes dañadas y la redirige a brotes sanos.'
  },
  {
    icon: 'rotate_right',
    title: 'Girá tu maceta periódicamente',
    text: 'Las plantas crecen buscando la luz (fototropismo). Girá la maceta un cuarto de vuelta cada semana para que crezca de forma simétrica y equilibrada.'
  },
  {
    icon: 'shower',
    title: 'Riego profundo vs. Riego superficial',
    text: 'Es preferible regar de forma profunda hasta que salga agua por los orificios de drenaje y esperar a que se seque, en lugar de dar sorbos pequeños a diario.'
  },
  {
    icon: 'pest_control',
    title: 'Revisión preventiva de plagas',
    text: 'Inspeccioná el revés de las hojas al menos una vez por semana. Detectar conchuelas, cochinillas o arañuelas a tiempo evita plagas severas.'
  }
];