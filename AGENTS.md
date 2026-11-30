# BotanIA - Contexto compartido para agentes de IA

Este archivo es el contrato de contexto del repositorio. Debe permitir que cualquier integrante del equipo trabaje con un agente de IA sin depender de conversaciones anteriores. Leerlo antes de proponer, implementar o revisar cambios.

## 1. Idioma y forma de trabajo

- Comunicarse con el equipo en espanol rioplatense claro.
- Mantener nombres tecnicos, comandos e identificadores de codigo en ingles cuando esa sea la convencion del framework o del codigo existente.
- No asumir que una maqueta ya es una funcionalidad real. Distinguir siempre entre datos reales, datos simulados, prototipos y trabajo pendiente.
- Antes de editar, inspeccionar el codigo actual, el estado de Git y los archivos relacionados. El codigo vigente prevalece sobre documentos o chats antiguos.
- Hacer cambios pequenos y enfocados. No reescribir pantallas completas ni reorganizar carpetas sin una necesidad concreta.
- Preservar trabajo ajeno y no descartar cambios locales que no pertenezcan a la tarea.
- Para decisiones de producto o arquitectura no resueltas, presentar opciones y tradeoffs; no convertir una posibilidad conversada en una decision definitiva.

## 2. Producto y propuesta de valor

BotanIA es una plataforma web inteligente para el cuidado de plantas de hogar y pequenas huertas urbanas. Centraliza:

- registro y fichas individuales de plantas;
- historial de cuidados, observaciones y evolucion;
- recomendaciones contextuales y tareas accionables;
- clima local y su impacto sobre cada planta;
- identificacion y orientacion visual asistidas por IA;
- busqueda de viveros cercanos;
- monitoreo IoT opcional con ESP32 y sensores;
- riego manual o semiautomatico con limites de seguridad, cuando el hardware lo permita.

El problema principal es el cuidado incorrecto por rutinas rigidas, falta de contexto y falta de seguimiento. La experiencia debe ayudar a decidir que hacer y por que, no limitarse a mostrar datos tecnicos.

Publico inicial: personas de aproximadamente 25 a 45 anos, urbanas, inicialmente de Argentina/AMBA, con plantas de interior, exterior o pequenas huertas y sin necesidad de conocimientos tecnicos avanzados.

La diferencia buscada frente a una busqueda en Google, un video o un chat generico es la continuidad: BotanIA conoce la planta registrada, su ubicacion, historial, clima, sensores disponibles y resultado de cuidados anteriores. La IA es orientativa; no reemplaza mediciones, confirmacion humana ni asesoramiento especializado.

## 3. Estado real del repositorio

Este repositorio contiene el frontend Angular de BotanIA. El backend ASP.NET Core se mantiene en el repositorio hermano `TPI-BotanIA-Backend`; ambos forman parte del MVP2 y sus contratos deben revisarse en conjunto cuando cambia una integracion.

```text
TPI-BotanIA/
├── AGENTS.md
└── front/
    ├── public/
    ├── src/app/
    ├── angular.json
    └── package.json
```

Estado tecnico actual:

- Angular 22.1 con componentes standalone.
- TypeScript 6.
- Angular Router con carga diferida por pantalla.
- Angular Signals (`signal`, `computed`) para estado local.
- Formularios basados principalmente en `FormsModule` y `ngModel`.
- OpenNG Optimus UI 2 con tema Aura en algunas vistas.
- CSS global mas CSS por componente.
- Vitest mediante Angular CLI.
- npm 11.19.
- La URL del backend se centraliza en `src/environments/` y Angular consume la API por HTTP.
- Login y registro estan conectados al backend. La autenticacion usa un JWT dentro de la cookie `botania.auth`, marcada `HttpOnly` y `Secure`; Angular no puede leer el token y envia credenciales mediante el interceptor HTTP.
- El perfil minimo del usuario se conserva en `localStorage` al elegir “Recordarme” o en `sessionStorage` para una sesion temporal. Nunca guardar el JWT en Web Storage.
- Plantas integra catalogo, alta, fichas, semillas e identificacion por foto con endpoints del backend. Historial, plan de rescate, observaciones y algunos flujos siguen siendo demostrativos.
- Clima y su impacto sobre plantas consumen datos reales del backend/OpenWeather. El backend aplica la cache del proveedor; Angular mantiene un store de presentacion con refresco controlado.
- Dispositivos integra alta por ID o QR, consultas, historial, configuracion y baja con el backend. Viveros, tienda, gran parte del dashboard, perfil y otras pantallas todavia contienen datos fijos o simulados.
- ESP-IDF 3.x agrega monitoreo en vivo de cuatro suelos y depósito mediante `DeviceDto.state`. La web sincroniza pantalla, indicadores, logo y sonido con el LCD por `PUT /api/devices/{id}/settings`, esperando ACK real y preservando bootId/epoch/revisión. No sobrescribir automáticamente conflictos. El backend persiste `config/state` antes del ACK; revisar migración y ACL en `TPI-BotanIA-Backend/docs/device-protocol.md` antes de desplegar. Solo se usa el contrato actual con `version: 2`; no hay endpoint ni formulario de brillo anterior. Desplegar junto con firmware rc5 y backend.
- El historial de dispositivos usa Chart de Optimus UI con Chart.js y eje temporal numerico. Se refresca al recibir telemetria por SignalR y al reconectar, conservando paginas cargadas y cortes sin mediciones. No mostrar el banner permanente de actualizaciones activas ni botones de actualizacion manual.
- Desde firmware rc10, la asignación sincroniza nombres y activación explícita (`settings.enabled`) de los cuatro canales. Los canales sin planta no muestran porcentajes ni alertas de suelo; suelo y luz usan valores predeterminados orientativos y solo el depósito requiere calibración. La asignación de plantas guarda nombres deseados para el LCD; `DeviceDto.namesSync` distingue pendiente de confirmado y muestra los nombres abreviados que caben en pantalla. La web conserva el nombre completo de la planta. Confirmar solo a partir de configuración reportada por el equipo, no del guardado de la asignación. La sincronización se retoma al reconectar o salir de servicio y no modifica brillo, sonido, perfiles ni riego.
- Dispositivos recibe cambios por SignalR en `/hubs/devices`, con cookie de sesion, reconexion y resincronizacion HTTP. MQTT permanece exclusivamente entre ESP32 y backend.
- El prototipo fisico usa `esp32-botania-01`; el alta manual y QR aceptan IDs `esp32-botania-01` a `esp32-botania-99`. El QR contiene el ID literal. Un equipo sin telemetria propia queda esperando su primera lectura, sin datos simulados. El alta no depende del plan Premium. El depósito y cuatro suelos se muestran en el estado del equipo. Configuración permite asignar una planta a cada sensor 1..4 (`channel` 0..3 en API); `assignments` enumera todas y `plantId` solo la primera. Evitar duplicados en todos los canales. Un dispositivo sin sector admite todo su domicilio; con sector solo las plantas de ese sector. Riego manual/automático y reintento explícito están integrados desde firmware 3.1.0. Ya no se usan pulsadores externos: Wi-Fi, consulta de la barra y servicio se operan desde el LCD.

No describir datos simulados como persistidos ni afirmar que existe telemetria en tiempo real. Distinguir cada flujo real, parcial y demo.

Deuda tecnica conocida al crear este archivo:

- `npm run build` genera los bundles pero falla por los presupuestos maximos de CSS de `create-plant.css` y `recreational-diagnosis.css`; otros estilos tambien superan el umbral de advertencia;
- ESLint todavia no esta instalado ni configurado, aunque es una correccion docente pendiente;
- gran parte del frontend no coincide todavia con el formato de Prettier.

No ocultar estas condiciones ni atribuirlas automaticamente a un cambio nuevo. Corregirlas en tareas enfocadas y evitar un formateo masivo mezclado con cambios funcionales.

### Rutas del MVP1

La configuracion vigente esta en `front/src/app/app.routes.ts`. Las rutas principales son:

- `/`: landing publica.
- `/login` y `/register`: autenticacion y registro conectados al backend.
- `/recuperar-contraseña`: interfaz presente, pero el endpoint correspondiente sigue pendiente en el backend.
- `/inicio`: dashboard.
- `/plantas`: catalogo.
- `/plantas/nueva`, `/plantas/metodo`, `/plantas/crear`: flujo de alta.
- `/ficha-provisoria` y `/ficha/:id`: fichas de planta.
- `/diagnostico`: diagnostico recreativo simulado.
- `/plantas/jazmin-chino/plan-rescate` y `/plantas/jazmin-chino/historial`: flujos demostrativos de seguimiento.
- `/clima`: clima real consultado a traves del backend.
- `/dispositivos`, `/viveros`, `/perfil`, `/tienda`, `/producto`: vistas del producto con integracion parcial o datos demo segun el caso.

Varias rutas contienen ejemplares o IDs fijos para la demostracion. Al integrar datos reales, parametrizarlas sin romper el recorrido visual del MVP1.

## 4. Git y produccion

El equipo usa `main` como produccion en frontend y backend, y `dev` para integrar el desarrollo. El despliegue conjunto obtiene `main` de ambos repositorios.

1. integrar a `main` solamente versiones revisadas y listas para publicar;
2. desarrollar en `dev` o en ramas cortas derivadas de ella, y revisar el PR antes de pasar a `main`;
3. preservar las ramas historicas como `MVP1`, si existen, sin agregarles trabajo nuevo salvo acuerdo del equipo;
4. no hacer merges, rebases, pushes ni crear/eliminar ramas sin pedido explicito del usuario;
5. verificar siempre la rama actual antes de modificar codigo.

Los cambios de contrato entre front y back deben coordinarse: los dos repositorios no tienen un merge atomico. El workflow del backend publica el paquete completo; el workflow del frontend solamente solicita ese despliegue. No publicar el frontend por separado sobre el mismo App Service.

Convencion recomendada para trabajo del equipo:

- una tarea funcional por rama;
- commits pequenos con mensaje descriptivo;
- pull request revisable antes de integrar;
- no versionar `node_modules`, `bin`, `obj`, `dist`, builds de Arduino, salidas de pruebas, claves ni archivos locales del IDE.

## 5. Arquitectura objetivo del MVP2

La direccion acordada es:

```text
ESP32 / sensores / actuadores
          |
          | MQTT
          v
Broker MQTT (Mosquitto)
          |
          | MQTTnet
          v
Backend ASP.NET Core
   |        |        |
   | HTTP   | SignalR| persistencia futura
   v        v        v
Angular   tiempo   PostgreSQL
          real
```

Responsabilidades:

- Angular consume HTTP para consultas, comandos y formularios. Recibe cambios en vivo por SignalR.
- Angular no debe conectarse directamente al broker MQTT.
- El backend .NET valida, autoriza, aplica reglas, persiste y traduce mensajes entre la web y los dispositivos.
- MQTT comunica dispositivos con backend: telemetria, estado, comandos y confirmaciones.
- SignalR comunica backend con navegadores: nuevas mediciones, cambios de conexion, confirmaciones y alertas.
- PostgreSQL sera la persistencia relacional, pero el modelo definitivo todavia no esta decidido.
- El ESP32 debe seguir funcionando con reglas seguras aun si el navegador, SignalR o Internet se desconectan.

No confundir responsabilidades: MQTT y SignalR no compiten; cubren lados distintos del sistema.

## 6. `Prueba_MQTT`: referencia tecnica, no codigo definitivo

Existe un proyecto local historico llamado `Prueba_MQTT`. Fue un laboratorio funcional y su backend es la principal referencia para el MVP2, pero no es la fuente de verdad del producto ni debe copiarse de manera ciega.

Tecnologias y patrones ya probados alli:

- ASP.NET Core sobre .NET 10.
- MQTTnet 5 para conexion con Mosquitto.
- SignalR con un hub para publicar cambios al frontend.
- servicios hospedados para mantener conexiones MQTT y serie.
- `System.IO.Ports` para un puente experimental Arduino USB <-> .NET.
- controladores HTTP separados de servicios y stores.
- interfaces pequenas como `IPlantAnalyzer`, `ILedCommandSender` e `IArduinoStateNotifier`.
- estado en memoria protegido frente a actualizaciones concurrentes.
- Npgsql/Entity Framework Core como experimento de PostgreSQL.
- integracion experimental con LM Studio y un modelo local de vision.
- pruebas de contrato para controladores, parser de IA, concurrencia y mapeos de persistencia.

Flujo validado en el laboratorio:

```text
Angular --HTTP--> .NET --MQTT--> Mosquitto --MQTT/puente--> placa
Angular <--SignalR-- .NET <--MQTT-- Mosquitto <--estado-- placa
```

El laboratorio uso un Arduino UNO sin red y un puente por USB. El producto objetivo usara ESP32 con Wi-Fi y deberia comunicarse directamente con MQTT; no conservar el puente serie salvo para pruebas o simulacion.

### Patrones que conviene reutilizar

- composicion de dependencias en `Program.cs`;
- configuracion tipada con `IOptions<T>`;
- `BackgroundService`/`IHostedService` para MQTT;
- controladores delgados y servicios con responsabilidad unica;
- HTTP `202 Accepted` para un comando aceptado pero aun no confirmado fisicamente;
- actualizar el estado de UI solo cuando llegue la confirmacion real del dispositivo;
- `GET` inicial para snapshot y SignalR para cambios posteriores;
- reconexion con backoff y estados separados de broker, dispositivo y navegador;
- contratos explicitos y validados para respuestas de IA;
- variables de entorno o secretos de usuario para configuracion sensible;
- pruebas sin depender de broker, placa, base o modelo reales cuando sea posible.

### Aspectos que deben redisenarse

- topics `practica/...`, payloads `POT:`/`RGB:` y estados del LED eran de laboratorio;
- el perfil fijo de desarrollo no es autenticacion;
- el store en memoria no reemplaza persistencia;
- CORS limitado a localhost no es configuracion de produccion;
- el LED RGB manual no representa por si mismo estados reales del sistema;
- el esquema PostgreSQL experimental solo cubria perfil y plantas;
- clima, IA y sensores de la prueba no deben prometer precision que no tienen;
- no portar binarios, `output/`, `verify-build/`, credenciales ni configuracion especifica de una PC.

### Seguridad inmediata

El proyecto de prueba contiene al menos una credencial local escrita en un `appsettings.json`. Debe considerarse comprometida y rotarse si sigue activa. Nunca copiar ese valor, una cadena de conexion con contrasena ni ningun token al repositorio BotanIA.

Usar:

- `appsettings.json` solamente para valores no sensibles y placeholders;
- `appsettings.Development.json` sin secretos versionados;
- variables de entorno o .NET User Secrets para desarrollo;
- secretos del proveedor de despliegue en produccion;
- archivos `.example` para documentar las claves necesarias.

## 7. Contratos IoT y reglas de seguridad

El hardware elegido/conversado para el producto es una NodeMCU ESP32-S3-1-N16R8 (16 MB Flash, 8 MB PSRAM), con margen para Wi-Fi, MQTT, OTA y expansion. Los componentes considerados incluyen:

- fuente general de 12 V y step-down a 5 V;
- sensor de humedad de suelo;
- temperatura/humedad ambiente;
- luminosidad/LDR;
- medicion de nivel de deposito;
- rele/electrovalvula de 12 V;
- indicador RGB;
- LCD táctil para configuración y servicio; sin pulsadores externos.

No fijar GPIO, tensiones, divisores, polaridad de rele ni BOM final sin revisar la placa y modulos reales. El firmware del UNO de `Prueba_MQTT` es una referencia de protocolo no bloqueante, no el firmware final del ESP32.

Para el contrato MQTT definitivo, definir antes de implementar:

- identidad estable de usuario, dispositivo y planta;
- version del esquema de mensajes;
- topics separados para telemetria, estado, comandos y confirmaciones;
- payload JSON con unidad, timestamp y calidad de lectura;
- QoS, mensajes retenidos y Last Will;
- autenticacion/autorizacion del broker y TLS para entornos no locales;
- idempotencia y `correlationId` para comandos;
- expiracion de comandos, timeouts y estado offline;
- frecuencia de telemetria y estrategia de almacenamiento;
- calibracion, rango valido y deteccion de lecturas imposibles.

Reglas obligatorias de seguridad para riego:

- la IA nunca abre directamente una electrovalvula;
- un comando remoto debe pasar por validaciones deterministas;
- incluir tiempo maximo de activacion y estado seguro por defecto;
- impedir o detener riego con deposito vacio, sensor invalido o condiciones inseguras;
- registrar solicitud, aceptacion, ejecucion, confirmacion y error como eventos distintos;
- no mostrar exito en Angular hasta tener confirmacion del dispositivo;
- permitir control local seguro aunque backend o red fallen;
- TinyML, si se investiga, sera complementario para anomalías o prediccion, no el control primario.

## 8. PostgreSQL: decision pendiente

PostgreSQL esta elegido como tecnologia general, pero el diseno de base de datos del MVP2 queda pendiente. No implementar ni presentar como definitivo el esquema experimental de `Prueba_MQTT` sin una tarea explicita de diseno.

Cuando se aborde, resolver primero:

- alcance del MVP2 y casos de uso que realmente requieren persistencia;
- usuarios, roles, autenticacion y aislamiento por propietario;
- plantas, especies/catalogo, fotos y resultados de IA;
- dispositivos y vinculacion con plantas;
- lecturas de sensores y politica de retencion/agregacion;
- cuidados, tareas, recomendaciones, feedback y notificaciones;
- comandos y eventos de riego auditables;
- clima cacheado y procedencia del dato;
- estrategia de migraciones, seeds y ambientes;
- almacenamiento de imagenes fuera o dentro de la base;
- fechas en UTC y zona horaria del usuario;
- backups, eliminacion y privacidad.

Evitar JSONB como salida facil para todo. Usarlo solo donde la estructura sea variable y este justificado. Para historicos de sensores, evaluar volumen, indices, particionamiento o una estrategia de agregados antes de crear tablas definitivas.

## 9. IA y servicios externos

La propuesta contempla un modelo local de vision (en el laboratorio se uso Gemma 4 mediante LM Studio), OpenWeather y Google Maps/Places o alternativas. Son decisiones de integracion, no garantias actuales.

Principios:

- las claves y tokens viven solamente en backend;
- validar tipo, tamano y contenido de imagen en servidor;
- conservar una separacion entre identificacion de especie y diagnostico/seguimiento;
- mostrar confianza, incertidumbre y advertencias;
- permitir al usuario confirmar o corregir la especie antes de persistir;
- no inventar valores de sensores a partir de una foto;
- una respuesta de IA debe validarse contra un contrato antes de llegar a la UI;
- conservar trazabilidad de proveedor/modelo/version cuando afecte recomendaciones;
- manejar timeout, rate limit, proveedor caido y respuestas invalidas sin perder datos del usuario;
- no automatizar riego a partir de texto generativo.

## 10. Lenguaje de dominio y UX

Separar claramente tres conceptos:

1. **Estado de la planta:** por ejemplo saludable, estres leve, critico.
2. **Prioridad:** informativa, atencion, urgente.
3. **Accion:** regar, mover, podar, subir una foto, revisar sensor.

No usar `Urgente`, `Atencion`, `Humedad baja`, `Regar` y `Saludable` como si fueran una sola taxonomia. Toda recomendacion debe indicar planta, motivo, evidencia, prioridad, accion sugerida y momento de revision.

Otras reglas de experiencia:

- explicar terminos como luz brillante indirecta, IoT, humedad del sustrato o telemetria en lenguaje cotidiano;
- hacer las vistas mas visuales e intuitivas y menos tecnicas/textuales;
- usar tamanos legibles tambien en proyector y movil;
- diferenciar cuidados manuales de automatizados;
- diferenciar plantas registradas de plantas monitoreadas por sensores;
- usar fotos reales del ejemplar de la persona de forma coherente entre dashboard, catalogo y ficha;
- permitir registrar riego/cuidado manual aunque no exista sensor;
- los calendarios o planes generados deben poder editarse;
- no prometer tiempos exactos como “48 horas” sin una regla que lo justifique;
- informar ubicacion y fecha/hora de actualizacion en clima;
- no mostrar una metrica sin unidad, periodo y una interpretacion util;
- mantener consistente el uso de mayusculas, etiquetas y nombres entre pantallas;
- si un dato es simulado, marcarlo como demostracion.

## 11. Correcciones docentes prioritarias para MVP2

Estas observaciones deben influir en nuevas tareas y revisiones:

- reducir texto y tecnicismo, especialmente en home, dashboard y alta de planta;
- convertir el registro en un paso a paso mas visual y corto;
- revisar contraste del modo oscuro y aumentar texto pequeno;
- explicar beneficios de tener plantas y la propuesta diferencial;
- definir con precision publico, categorias de plantas y alcance geografico;
- aclarar Free vs Premium sin inutilizar el plan gratuito;
- definir si el limite es de plantas registradas, plantas monitoreadas o dispositivos;
- contemplar el tamano de maceta en reglas de cuidado;
- incorporar glosario o ayudas contextuales;
- separar estados, prioridades y acciones;
- mostrar multiples dispositivos y detalle/historial/configuracion por dispositivo;
- explicar reglas de automatizacion y permitir configurarlas;
- sumar notificaciones y feedback posterior a una recomendacion;
- mantener coherencia de fotos de plantas en todas las vistas;
- incluir direccion/ubicacion real y no solo una etiqueta como “Casa”;
- mostrar viveros con ubicacion, valoraciones y fuente de las reseñas;
- usar componentes y precios reales/verificables en tienda antes de presentarlos como oferta;
- asegurar responsive para computadora, tablet y celular;
- contemplar deploy desde el diseno, aunque se implemente en una etapa posterior.

Ideas como avatar, gamificacion, intercambio entre usuarios, plantas nativas/exoticas, consejos caseros, reforestacion y marketplace ampliado pertenecen al roadmap. No agregarlas al MVP2 por iniciativa del agente sin prioridad del equipo.

## 12. Identidad visual y activos

La marca se escribe **BotanIA**, destacando `IA`. Su concepto combina botanica, agua, tecnologia, sensores e inteligencia artificial.

El isotipo actual integra una hoja verde y una gota/circuito cian. Las variantes maestras existentes contemplan:

- horizontal y vertical;
- solo isotipo;
- modo claro y modo oscuro;
- fondo transparente o incluido;
- versiones con area de seguridad/balance.

En este repositorio, los activos usados por la aplicacion estan en:

- `front/public/logos/botania-logo.svg`;
- `front/public/logos/favicon.svg`;
- `front/public/plants/`;
- `front/public/products/`;
- `front/public/login&register/`.

No redibujar ni reemplazar logos por aproximaciones generadas. Si se actualizan, partir de los SVG maestros del equipo y conservar proporcion, area de seguridad, colores y contraste.

Tipografia de marca acordada:

- `Fredoka` para “Botan”;
- `Anta` para “IA”.

La tipografia de interfaz actual es Google Sans con Arial como fallback. No usar Fredoka/Anta como tipografia de cuerpo salvo decision de diseno.

Paleta base actual:

- fondo: `#090f0c`;
- superficie: `#101c17`;
- borde/linea: `#25362b`;
- texto secundario: `#9daea1`;
- verde lima: `#c3ec88`;
- cian: `#47c7da` (el logo maestro tambien usa cian cercano a `#02eef9`);
- ambar: `#e8bd57`.

Reservar lima para acciones/estado positivo, cian para agua/humedad/tecnologia y ambar/tonos calidos para atencion. No depender solo del color para comunicar estado. Verificar contraste WCAG 2.2 AA y reflujo desde 320 px.

## 13. Convenciones del frontend

- Mantener componentes standalone y rutas lazy-loaded.
- Usar Signals para estado local y `computed` para valores derivados; no duplicar estado derivable.
- Mantener I/O en servicios inyectables y logica de presentacion en componentes.
- Organizar cada dominio dentro de `features/<feature>/`, usando `services/`, `models/`, `mappers/`, `components/` y `pages/` solamente cuando aporten una separacion real. No usar una carpeta generica `data-access`.
- Reservar `core/` para infraestructura transversal como guards, interceptores y tema. Un servicio de negocio pertenece a su feature aunque lo consuman varias pantallas.
- Usar servicios API para HTTP, mappers para adaptar DTOs y stores solo cuando exista estado compartido, cache o coordinacion entre pantallas. No crear stores o interfaces vacias por ceremonia.
- Al integrar backend, tipar request/response y centralizar la URL/API por ambiente.
- La autenticacion web usa la cookie `botania.auth` emitida por el backend. Todas las llamadas a la API deben conservar `withCredentials`; no agregar manualmente `Authorization`, no leer cookies desde Angular y no volver a guardar JWT en `localStorage` o `sessionStorage`.
- Ante `401`, limpiar el perfil local y volver al login. El backend sigue siendo la autoridad sobre la validez de la sesion.
- Cancelar suscripciones o conexiones al destruir componentes; no dejar listeners SignalR duplicados.
- Conservar HTML semantico, labels, foco visible, navegacion por teclado y ARIA solo cuando agregue semantica real.
- Reutilizar tokens CSS globales y componentes existentes antes de crear variaciones casi iguales.
- Evitar colores magicos nuevos si el token ya existe.
- No agregar una dependencia pesada para una interaccion sencilla.
- Optimizar imagenes y no versionar recursos enormes sin necesidad.
- Todo boton o enlace visible debe ejecutar una accion real, estar deshabilitado con explicacion o marcarse claramente como demo.

Estilo actual: comillas simples en TypeScript, componentes con archivos `.ts`, `.html` y `.css`, y Prettier como formateador. Respetar `front/.editorconfig` y `front/.prettierrc`.

## 14. Convenciones de integracion con el backend

El backend vigente esta en `TPI-BotanIA-Backend` y sigue Clean Architecture. Al modificar contratos compartidos:

- usar nullable reference types y async de extremo a extremo;
- separar contratos HTTP, entidades de persistencia y mensajes MQTT;
- controladores delgados; reglas en servicios de aplicacion/dominio;
- inyectar interfaces en limites externos que deban simularse en pruebas;
- no crear interfaces vacias o repositorios genericos por ceremonia;
- validar entradas en servidor aunque Angular tambien valide;
- devolver errores consistentes, seguros y accionables;
- propagar `CancellationToken` en I/O;
- usar logging estructurado sin secretos ni datos personales innecesarios;
- agregar health checks separados para API, DB, broker y proveedores externos;
- usar migraciones revisables; no crear/modificar esquema silenciosamente al iniciar produccion;
- autenticar y autorizar por recurso antes de habilitar varios usuarios;
- configurar CORS, HTTPS, rate limits y limites de archivo por ambiente.

## 15. Verificacion y definicion de terminado

Desde `front/`:

```powershell
npm ci
npm test -- --watch=false
npm run build
```

El baseline actual no pasa un `prettier --check` global. En tareas normales, comprobar solamente los archivos modificados con `npx prettier --check <archivos-modificados>` y no reformatear decenas de archivos ajenos. Cuando el equipo haga una normalizacion dedicada, se puede convertir el chequeo global en un script de `package.json`.

Durante desarrollo puede usarse:

```powershell
npm start
```

Para cambios pequenos, ejecutar como minimo las pruebas afectadas y `npm run build`. Antes de integrar una funcionalidad importante, ejecutar toda la bateria disponible.

Una tarea no esta terminada solamente porque compila. Segun el alcance, verificar tambien:

- recorrido feliz y errores;
- estados vacio, carga, sin conexion y reintento;
- responsive en escritorio, tablet y 320 px;
- teclado, foco, labels y contraste;
- que no se introdujeron secretos;
- que datos simulados sigan identificados;
- que comandos IoT esperen confirmacion;
- que una falla externa no destruya datos ya guardados;
- que documentacion y contratos afectados queden actualizados.

Si una prueba exige PostgreSQL, Mosquitto, ESP32, LM Studio, OpenWeather u otro servicio no disponible, no afirmar que se verifico la integracion real. Ejecutar pruebas aisladas y documentar con precision que quedo pendiente.

## 16. Fuente de verdad y mantenimiento

Orden de autoridad para resolver contradicciones:

1. pedido actual del usuario/equipo;
2. codigo y configuracion vigentes de la rama de trabajo;
3. este `AGENTS.md`;
4. documentacion versionada y decisiones tecnicas aprobadas;
5. propuesta academica y correcciones docentes;
6. `Prueba_MQTT`, chats, mockups y conversaciones historicas.

Actualizar este archivo cuando el equipo cierre una decision estructural: estrategia de ramas, arquitectura de backend, esquema PostgreSQL, autenticacion, contrato MQTT, hardware final, proveedores externos o alcance formal del MVP2. No llenarlo con detalles efimeros de una tarea o con una copia completa del backlog.

AHT20 y luminosidad: una lectura común por dispositivo para las cuatro plantas.
Los perfiles de planta no envían parámetros a esos sensores; solo afectan suelo
y riego. No duplicar sensores ambientales por cada asignación.

Firmware 3.1.0: LVGL 9.6.0~1, secuencia visual de 5 s y reposo de iluminación
sin suspender sensores/red/control. Servicio local con PIN 123456 y modales sin
animaciones. Riego: PUT /devices/{id}/watering y POST /watering/start|stop|retry,
propiedad y revisión obligatorias, ACK exacto y estado real por telemetría.
state.settings.watering y state.watering exponen configuración/resultado; no
mostrar agua entregada sin caudalímetro. Reintento explícito y de tiempo restante,
sin saltar bloqueos. Quitar la planta con bomba desarma ese canal. No hay SQL nuevo.

Firmware 3.2.0: el botón Regar también funciona con automático seleccionado;
no cambia el modo y conserva las comprobaciones del equipo. La pausa mínima y
predeterminada es de 10 s. Mantener esta conducta también en dispositivos-demo.
