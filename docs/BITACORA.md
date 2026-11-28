# Bitácora

Diario de avance del proyecto: qué se hizo en cada bloque, decisiones y aprendizajes.

## 2026-09-30 · Arranque

- Repositorio con licencia, plantillas de issues y PR, CODEOWNERS, Dependabot, política de seguridad y guía de contribución.
- ADR 0007 (mapa desde las releases de veni-mapa) y 0008 (ubicación y rutas en el dispositivo); 0003 queda sustituida en parte.
- El mapa se integrará con la release **v0.2.0** de veni-mapa (estilos, PMTiles y grafo de rutas).
- Repositorio público con labels por área, milestones de las cinco fases, tablero y los 23 issues de las fases 0 y 1 con criterios de aceptación.

## 2026-09-30 · Parte 1 · Base técnica

- **#1 integrado:** Laravel 13 con Octane sobre FrankenPHP y Docker Compose (app, worker, scheduler, PostgreSQL + PostGIS, Meilisearch). Un solo `docker-compose.yml` para producción y un override solo para local.
- Las pruebas corren sobre PostgreSQL con PostGIS (base `veni_test`), no sobre SQLite: el mismo motor que producción evita falsos verdes con consultas geográficas.
- `/up` revisa la base y la `APP_KEY`, para que el healthcheck no dé «sano» con la app rota.
- Quedan anotados para el despliegue (#7): HTTPS y proxies de confianza, `php artisan optimize` y un servicio de migración.
- **#2 en revisión:** Inertia + Vue 3 + TypeScript estricto, Tailwind con los tokens de la marca y fuentes autohospedadas. Las correcciones de la revisión siguen en la parte 2.
- Orden: #2 va antes que #3, porque el CI necesita el frontend para correr ESLint y vue-tsc.


## 2026-09-30 · Parte 2 · Frontend y calidad

- **#2 integrado:** Inertia v3 + Vue 3 + TypeScript estricto, Tailwind 4 con los tokens de `brand/` (sin copiar valores), fuentes variables autohospedadas (61 KB) y tema claro/oscuro sin destello que respeta la elección manual y se sincroniza entre pestañas.
- La revisión encontró que las grabaciones de Inertia DevTools (props y cabeceras de cada petición en local) se colaban en la imagen de producción; quedaron fuera y desactivadas. Con datos reales habría sido una fuga de datos personales.
- **#3 integrado:** Pest, Larastan en nivel 10 (empezar en el máximo cuesta poco con poco código), Pint y Vitest. El CI agrega backend, frontend, auditorías, gitleaks y actionlint en un único check `ci-ok`.
- `main` protegida: solo por PR, `ci-ok` obligatorio, historial lineal y sin force push. Agregar jobs nuevos no obliga a tocar la protección, porque todos pasan por `ci-ok`.
- Aprendizaje: una prueba que pasa por casualidad es peor que no tenerla. Las pruebas del tema ahora se escriben primero en rojo y corren en orden aleatorio.
- Anotado para después: nonce de CSP para el script del tema (#7) y fuentes con hash para la caché de la PWA (#5).

## 2026-10-01 · Parte 3 · Datos e idiomas

- **#6 integrado:** modelo de datos de la Fase 1 sobre PostgreSQL + PostGIS (ADR 0009). La integridad vive en la base: FK compuesta plato-sección, CHECK de WhatsApp colombiano y precios en pesos enteros, y `EXCLUDE` con `btree_gist` para que un día no quede «cerrado y abierto».
- Tres revisiones (técnica, seguridad y datos con `EXPLAIN` sobre una base desechable) encontraron 19 observaciones. La más seria: los seeders hijos podían correr en producción y crear un admin con contraseña conocida; ahora todos se niegan fuera de `local` y `testing`.
- Decisiones del modelo: varias categorías por restaurante (pivote), una Policy común para todo el contenido que edita el dueño y anonimización real al borrar una cuenta (trigger que anula `user_id` y `device_hash`).
- **#4 integrado:** español e inglés con el idioma resuelto en el servidor (ADR 0010): `?lang`, cookie, cuenta, `Accept-Language`. Una sola fuente de textos para Laravel y Vue, `t()` tipada y sin dependencias nuevas. Una cuenta sin idioma elegido sigue al dispositivo.
- Aprendizajes: una prueba no debe modificar objetos compartidos de la base (quitaba PostGIS y en CI fallaba; ahora usa una base temporal desde `template0`). Una migración ya publicada no se edita: se corrige con otra.
- Encontrado al levantar una demo: el modo desarrollo en Windows es muy lento con `vendor/` montado (#32). La imagen de producción responde en 0,4 s.
- Nuevo: los íconos de la interfaz saldrán de [colombia-icons](https://github.com/Mteheran/colombia-icons) (MIT), en curso en #34. La PWA (#5) pasa a la parte 4.

## 2026-10-02 · Parte 4 · Íconos, desarrollo rápido y el mapa en la app

- **#34 integrado:** los íconos de la interfaz salen de [colombia-icons](https://github.com/Mteheran/colombia-icons) (MIT, ADR 0011). Se copian solo los que se usan, desde una versión fija, con un manifiesto de sha256 y una lista blanca que valida cada SVG antes de insertarlo.
- **#32 integrado:** el entorno de desarrollo en Windows pasó de 5 s a 1 s por página y de 268 s a 68 s en las pruebas (ADR 0012). La causa era Octane arrancando 24 procesos sobre `vendor/` montado desde Windows. Desarrollo corre en modo clásico; producción sigue con Octane.
- **#8 integrado:** el inicio de la app muestra el mapa de Roldanillo que publica veni-mapa, a pantalla completa, en el tema y el idioma elegidos. El motor del mapa se descarga solo donde hay mapa.
- La revisión del mapa encontró que «Reintentar» no recuperaba el mapa si el archivo de datos fallaba una vez. Se corrigió con una prueba sobre la librería real, no sobre un doble.
- Aprendizajes: una prueba puede pasar en local y fallar en CI por depender de archivos compilados o de cómo se detecta el entorno; conviene correrlas también con `CI=true`. Una URL de configuración mal formada debe detener la compilación, no fallar en silencio.

## 2026-10-07 · Parte 5 · Cierre de las bases

- **#7 integrado:** imagen de producción lista para desplegar, con una prueba de humo en CI que la levanta con Octane (ADR 0013). Versiones con release-please. El despliegue queda preparado y desactivado, sin ninguna clave real.
- **#41 integrado:** seguridad HTTP detrás del proxy (ADR 0014): proxies de confianza cerrados por defecto, cookies seguras, cabeceras y una CSP con nonce sin `'unsafe-inline'`. La revisión encontró que la app aceptaba el host que enviara el cliente en las cabeceras del proxy; ahora solo acepta el de `APP_URL`.
- **#5 integrado:** Vení se instala en el celular y abre sin señal (ADR 0015). Las páginas nunca se guardan en el dispositivo, porque dependen del idioma y de la sesión; sí se guardan el shell, las fuentes, los íconos y el estilo del mapa.
- **#50 integrado:** dos vulnerabilidades nuevas en dependencias de desarrollo frenaron el CI. Una llegaba por una herramienta del esqueleto de Laravel que no se usaba: se quitó.
- Decisión de orden: el issue #7 se partió en dos (entrega y seguridad) para revisarlos por separado.
- Aprendizajes: la auditoría de dependencias dentro del check obligatorio detiene todo cuando se publica un aviso, y eso es lo que se quiere, pero conviene correrla antes de subir. Los archivos de bloqueo en conflicto se regeneran, no se mezclan a mano.
- Con esto quedan cerradas las bases de la Fase 0. Sigue el producto: restaurantes sobre el mapa (#9), ficha (#13), ubicación (#10) y ruta (#11).

## 2026-10-08 · Parte 6 · Restaurantes sobre el mapa

- **Versión 0.1.0 publicada** con las bases de la Fase 0: tag, release e imagen versionada. Nada está desplegado todavía.
- **#9 integrado:** el inicio muestra los restaurantes sobre el mapa, con marcadores de la marca. Tocar uno abre su resumen (categorías, «abierto ahora», domicilios) y «Ver la lista» ofrece lo mismo sin mapa. Los datos son ficticios y llevan el rótulo «Datos de ejemplo».
- **Contrato de capas propias (ADR 0016):** un registro que vuelve a meter las fuentes, capas e imágenes cuando el mapa cambia de tema o de idioma. La ubicación y la ruta se van a sumar como grupos nuevos, sin tocar lo que ya hay.
- **GeoJSON público (ADR 0017):** solo restaurantes publicados y una lista blanca de campos, con caché de un minuto y el idioma explícito en la URL. «Abierto ahora» se calcula en el dispositivo, así una respuesta guardada no envejece.
- La revisión encontró que, con el mapa caído, su aviso tapaba la lista, que es justo la alternativa al mapa. Una prueba sin motor de layout no lo podía ver: se comprobó en Chrome sin WebGL.
- Otra de la revisión: dos cambios de tema seguidos dejaban las capas sin responder, porque MapLibre avisa una sola vez y el registro contaba avisos. El doble de pruebas avisaba dos veces; ahora imita a MapLibre.
- El contrato del GeoJSON se probaba por separado en PHP y en TypeScript. Ahora hay una respuesta de referencia que leen los dos lados.
- Vitest corre en orden aleatorio: apareció una prueba que dependía del orden desde el #8.
- Aprendizajes: un doble de pruebas que no se comporta como la librería esconde el fallo en vez de encontrarlo. Y lo que es de layout se comprueba en un navegador, no en una prueba unitaria.
- Quedan con seguimiento: endurecer la API pública (#54) y la prueba de humo del mapa con navegador real (#40). El enlace del resumen a la ficha pasó a #13.
- Sigue la ficha del restaurante (#13).

## 2026-10-09 · Parte 7 · La ficha del restaurante

- **#13 integrado:** cada restaurante tiene su ficha en `/restaurants/{slug}` (ADR 0018), con el estado abierto o cerrado, la semana con el día de hoy resaltado, los horarios especiales y el menú por secciones con precios y «Agotado hoy». El mapa enlaza a la ficha, y «Ver en el mapa» vuelve al inicio con ese restaurante elegido.
- La dirección quedó en inglés por la convención de rutas del proyecto. Cambiarla solo es barato antes del primer despliegue; se decidió dejarla.
- El botón no dice «Cómo llegar» porque todavía no traza la ruta: eso llega con #11.
- La revisión encontró que, en producción, nadie atendía los errores de una visita entre páginas: sin señal, tocar «Ver la ficha» no hacía nada. Ahora la visita se repite como carga normal y sale la página de error de la app o la de sin conexión. Se comprobó en Chrome ocultando una ficha con el mapa abierto.
- Otras de la revisión: el foco no pasaba al contenido al cambiar de página, y una ficha abierta no se ponía al día («Agotado hoy» seguía al día siguiente). «Agotado» ahora se calcula en el dispositivo, igual que «abierto ahora».
- El contrato de la ficha, como el del mapa, es una respuesta de referencia que leen Pest y Vitest.
- **Dependencias:** se integraron las versiones menores de npm, con MapLibre 6.12 comprobado en el navegador. El salto de Node 24 a 26 en la imagen se cerró: las versiones mayores se suben a mano.
- **Decisión sobre OpenStreetMap:** el mapa base dejó de dibujar los locales de comida (versión 0.2.1 del mapa), porque en la app esos lugares los muestra Vení. Y los que ya están en OpenStreetMap se van a importar como borradores ocultos, para verificarlos en la calle antes de publicarlos (#58). OpenStreetMap lo permite con atribución y guardando la procedencia; Google y TripAdvisor siguen prohibidos.
- Aprendizajes: lo que se probó solo con dobles hay que verlo en un navegador antes de darlo por hecho; las tres correcciones de navegación se confirmaron así. Y cuando dos personas corrigen a la vez sobre el mismo árbol, el reparto de archivos tiene que quedar escrito.
- Quedan con seguimiento: la vista previa al compartir y la URL canónica (#59), el límite de peticiones de la ficha (#54) y «actualizada el…» (#18).
- Sigue «¿Dónde estoy?» (#10).

## 2026-10-20 · Parte 8 · ¿Dónde estoy? y Cómo llegar

- **Versión 0.2.0 publicada**, con los restaurantes sobre el mapa y la ficha.
- **#10 integrado:** «¿Dónde estoy?» con el control de geolocalización de MapLibre (ADR 0019). El permiso se pide solo al tocar el botón, y la posición no sale del dispositivo: ni al servidor, ni a la URL, ni al almacenamiento. Hay pruebas que lo comprueban. Avisos en ES y EN para permiso negado, sin señal, fuera de Roldanillo y navegador sin ubicación.
- La revisión del #10 encontró que, después de negar el permiso y volver a tocar, MapLibre pedía la posición sin precisión alta ni plazo, porque no descuenta un contador interno. Ahora el control se reemplaza; se comprobó en Chrome.
- **#11 integrado:** «Cómo llegar» con la ruta calculada en el teléfono (ADR 0020), a pie y en carro, con el router de veni-mapa v0.2.0. El grafo de calles baja la primera vez (570 ms en la prueba) y queda guardado para usarlo sin señal. Google Maps y Waze por enlace, con solo el destino.
- La revisión del #11 encontró que la siguiente lectura del GPS deshacía el encuadre de la ruta, y que un grafo de otro formato se anunciaba como «sin señal». Las dos quedaron corregidas.
- **Red y tiempos:** desde esta parte se revisan las peticiones de la página y sus tiempos en cada verificación. En la imagen de producción el servidor responde el inicio en unos 30 ms y la lista de restaurantes en unos 60 ms; de 84 peticiones al pedir una ruta, ninguna lleva coordenadas.
- **Dependencias:** las versiones mayores de Node ya no llegan solas (regla en `dependabot.yml`). MapLibre 6.14 cambió cómo empaqueta su worker y se sube a propósito en #70.
- Aprendizajes: una prueba contra una imitación de MapLibre no ve lo que la librería real hace mal; para la ubicación se sumó una prueba de contrato con el control real. Y el peso del arranque ya está al límite: la regla para la próxima vez quedó escrita.
- Sigue el directorio inicial desde OpenStreetMap (#58).

## 2026-10-22 · Parte 9 · Locales de OpenStreetMap y el panel de abajo

- **#58 integrado:** los locales de comida que ya están en OpenStreetMap entran como fichas **ocultas** (ADR 0021), con nombre, tipo y punto, nunca teléfonos, correos ni redes, y con su procedencia guardada en `restaurant_sources`. `veni:osm-import` no duplica ni pisa lo que se editó o verificó; `veni:publish` publica solo lo verificado en la calle y `veni:osm-dismiss` descarta. La atribución y cómo pedir esos datos (ODbL) están en `/credits`.
- La revisión del #58 encontró que el respaldo por recuadro traía locales de los municipios vecinos, que un local descartado volvía en cada corrida y que una respuesta vacía de Overpass marcaba todo como desaparecido. Ahora el recuadro solo actualiza, lo descartado queda descartado y una respuesta vacía se rechaza sin escribir. También se evitó que dos corridas a la vez chocaran.
- **Auditoría de responsive:** con heurísticas de Nielsen, WCAG 2.2 y el patrón de panel inferior se midió cuánto mapa tapaba cada estado. En un celular de 390 px la lista tapaba el 74 % del mapa. Salieron #81, #82 (orden de la ficha) y #83 (lista en escritorio).
- **#81 integrado:** en el celular, la lista, el resumen y la ruta van en un panel de abajo con tres alturas y una manija propia, que se mueve con el dedo y con el teclado (ADR 0022). Con el celular acostado pasa a un panel lateral. La lista ahora tapa el 51 % del mapa y la ruta el 25 %.
- La revisión del #81 encontró que tras arrastrar la manija se perdía el siguiente toque, que el restaurante elegido quedaba tapado por el panel y que la lista abierta se reordenaba bajo el dedo. Las tres quedaron corregidas, y el encuadre ahora espera a que el panel termine de moverse.
- **Peso del arranque:** al sumar el #58, el arranque pasó del límite (83,2 kB de 83). Se aplicó la regla de la parte 8: la capa de restaurantes baja con el mapa y no con el arranque, que quedó en 81,7 kB.
- **Dependencias:** vite 8.3.4 por un aviso de seguridad que frenaba la auditoría de npm en todos los PR.
- Aprendizajes: medir cuánto mapa queda a la vista convirtió una impresión («se ve mal en el celular») en un número que se puede comparar antes y después. Y al probar la ruta en la calle apareció un giro innecesario: el router ajusta el origen y el destino al vértice más cercano, no a la calle (veni-mapa#75).
- Sigue la versión 0.3.0 y el arreglo del router en veni-mapa.

## 2026-10-25 · Parte 10 · La ruta a la calle, el menú y el pedido por WhatsApp

- **Versión 0.3.0 publicada**, con el panel de abajo en el celular.
- **Ruta a la calle (veni-mapa#75 y #86):** el router ajustaba el origen y el destino al vértice más cercano del grafo, y por eso la ruta a El Fogón Azul daba la vuelta a la manzana. Ahora se ajusta al punto más cercano sobre la calle. Salió en la versión 0.2.2 del mapa y la app copió el router desde ese tag. El caso de la Calle 14 con Carrera 5A bajó de 1708 m a 1412 m y termina a 8 m del restaurante.
- La revisión del router lo comparó con una búsqueda por fuerza bruta en unas mil rutas del grafo real: la duración coincide en todas. También encontró que la app decidía «estás lejos» con un criterio que ya no coincidía con el del router, y que el router no terminaba con un punto cerca de un polo (veni-mapa#77, corregido).
- **#14 integrado:** el menú tiene opciones obligatorias, adiciones con precio, ingredientes para quitar y nota (ADR 0023). «Quitar» reutiliza los grupos de opciones con un tipo nuevo, y la base impide que sea obligatorio. Al tocar un plato se abre un selector que valida antes de agregar y recalcula el precio. La revisión encontró que una adición opcional de una sola opción salía como botón de radio y no se podía desmarcar.
- **#15 integrado:** carrito en la ficha y pedido por WhatsApp (ADR 0024). El mensaje se arma en el teléfono, con el total estimado, la entrega, el pago y «¿con cuánto pagás?», y abre `wa.me`. La ubicación solo va si la persona la agrega, dentro del texto que envía. El carrito se guarda un día en el dispositivo y los datos de entrega solo con «Recordar»; nunca la ubicación ni el pago.
- La revisión del #15 encontró que «50,000» se rechazaba en «¿con cuánto pagás?» y trababa el envío, que el carrito no vencía en una pestaña abierta y que la barra fija tapaba el elemento con el foco del teclado (WCAG 2.4.11). Las tres quedaron corregidas.
- **Incidente:** una corrida de pruebas en otra copia del repositorio, sin `.env.testing`, vació la base de desarrollo. Se recuperó con los datos de la demo. Ahora las copias de trabajo apuntan a la base de pruebas y ninguna corrida puede borrar la de desarrollo.
- **Dependencias:** happy-dom, fast-uri y serialize-javascript por avisos de seguridad.
- Aprendizajes: las pruebas de dibujo del mapa que no corrían en local encontraron en CI un punto de prueba que había dejado de estar «lejos»: cambiar el criterio de cercanía cambió qué es lejos. Y un número en otro idioma («50,000») es una entrada válida, no un error de la persona.
- Sigue el panel del dueño (#18).

## 2026-10-28 · Parte 11 · Los paneles del dueño y de administración

- **Versión 0.4.0 publicada**, con el menú con opciones, el carrito y el pedido por WhatsApp.
- **#18 integrado:** panel del dueño con Filament en `/panel/{slug}` (ADR 0025). Cada dueño edita solo su restaurante: ficha, menú con «agotado hoy», opciones, promociones, horarios, horarios especiales y zonas de domicilio, y publica un aviso de demora que vence solo. La ficha pública muestra «Actualizada por el restaurante el…».
- Filament necesita `'unsafe-eval'` en la CSP. Quedó solo en `/panel` y `/admin`, con una prueba de que el sitio público no cambia; la revisión no encontró forma de inyectar código en el panel.
- La revisión del #18 encontró que borrar una sección con platos daba 500, que un grupo podía pedir más opciones de las que tenía y que la lista de platos hacía unas 500 consultas con 30 platos. Ahora avisa, valida y hace un número fijo de consultas.
- **#20 integrado:** «¿Es tu negocio? Reclámalo» y «Pedir que retiren esta ficha» (ADR 0026), sin cuenta. Se revisan a mano: nada cambia solo. Límites por IP y por celular, campo trampa sin CAPTCHA de terceros, aviso de privacidad con responsable y versión aceptada, y las solicitudes resueltas se borran o anonimizan a los seis meses.
- La revisión del #20 encontró que un texto con codificación inválida daba 500 y dejaba el nombre y el celular en el registro de errores, y que el tope por celular dejaba bloquear al dueño real. Las dos quedaron corregidas.
- **#19 integrado:** panel de administración en `/admin` (ADR 0027). Alta y estado de las fichas, borradores de OpenStreetMap, y aprobar o rechazar reclamos y retiros. Aprobar un reclamo crea la cuenta del dueño con una contraseña temporal que se muestra una vez y hay que cambiar al entrar. Si dos personas guardan la misma ficha a la vez, se avisa en vez de pisar.
- La revisión del #19 encontró dos fallas altas y las reprodujo: un dueño podía quedarse con la ficha de otro poniendo el mismo correo con otras mayúsculas, y una ficha retirada volvía a aparecer como borrador y se podía republicar. Ahora no se vincula una cuenta existente, el correo es único sin importar las mayúsculas y una ficha retirada no se republica.
- Aprendizajes: una prueba que pasa en local puede fallar en CI por lo que hay en el disco (los assets compilados). Y las pruebas en el navegador siguen encontrando lo que las unitarias no ven: un 500 en el perfil del panel solo apareció al recorrerlo.
- Siguen el inicio con búsqueda y filtros (#12) y la búsqueda por plato (#17).

## 2026-10-31 · Parte 12 · Búsqueda, páginas legales, estadísticas, guía y libreta: cierre de la Fase 1

- **Versión 0.5.0 publicada**, con los paneles del dueño y de administración.
- **#12 integrado:** el inicio busca por nombre y categoría en el teléfono, sin tildes ni mayúsculas, y filtra por abierto ahora, domicilio, precio y categoría, en la lista y en el mapa a la vez (ADR 0028). Los filtros quedan en la dirección para compartir, nunca la ubicación. Suma «Almuerzos de hoy», que viajan en el mismo GeoJSON, y «Sugerime algo», que elige al azar entre los abiertos.
- **#17 integrado:** búsqueda por plato con Meilisearch (ADR 0029). El navegador nunca habla con Meilisearch: nuestro endpoint pide los ids y la base los confirma, así un índice atrasado no muestra fichas ocultas ni precios viejos. Si Meilisearch se cae, responde «no disponible» y la búsqueda por nombre sigue. La revisión encontró que se mostraban platos que el dueño había sacado de la carta y que una consulta como «...» devolvía cualquier cosa.
- **#23 integrado:** páginas de tratamiento de datos, términos y política de reseñas, en español e inglés, con versión, fecha y aviso de borrador (ADR 0030). Una prueba guarda la huella de cada versión y falla si el texto cambia sin subirla. La revisión comparó cada afirmación con el código: las sesiones vencidas no se borraban cuando decía la política, «Recordarme» dejaba una cookie que no estaba declarada y el formulario guardaba la versión vigente, no la que la persona leyó. Las tres se corrigieron en el código, no en el texto.
- **#22 integrado:** se cuenta el toque en «Enviar pedido por WhatsApp» y el dueño ve sus clics de 7 y 30 días (ADR 0031). Se guarda solo restaurante, hora y si fue a domicilio o para recoger: sin identificador del teléfono. La revisión mostró que otro sitio podía sumar toques con un tipo de contenido disfrazado y que con IPv6 era fácil inflar el conteo.
- **#21 integrado:** guía de 15 platos y bebidas típicos del Valle en `/dishes`, con texto propio, y un enlace por plato a la búsqueda. Conviene que alguien de Roldanillo revise el contenido antes de publicar.
- **#16 integrado:** libreta de direcciones y favoritos guardados solo en el teléfono (ADR 0032). La revisión encontró tres formas de perder una dirección sin pedirlo: la casilla que arrancaba marcada y pisaba «Casa» con cada tecla, la migración de «Recordar» con la libreta llena y un reloj adelantado.
- **Política de datos 0.4.** Antes del piloto falta la revisión jurídica: identidad y domicilio del responsable, alojamiento, plazos y los compromisos de la política de reseñas.
- **Peso del arranque:** quedó a pocos bytes de los 83 kB dos veces. Se acortó el registro de páginas y el mapa de los íconos bajo demanda bajó a su propio chunk. La regla quedó escrita: lo próximo que sume tiene que sacar algo antes o abrir una decisión.
- **Trabajo en paralelo:** las últimas tres piezas se hicieron a la vez en copias separadas del repositorio. Las pruebas del servidor siguieron en serie, porque la base de pruebas es una sola.
- Aprendizajes: una política de datos es una promesa que el código tiene que cumplir; revisarla contra el código encontró más fallas que revisar el código solo. Y un presupuesto de peso con margen de bytes obliga a decidir antes de sumar, no después.
- **Fase 1 completa.** Siguen el piloto (cargar los restaurantes del casco urbano), la revisión jurídica y de contenido, y los pendientes abiertos (#105, #106).

## 2026-11-06 · Parte 13 · Ingredientes, fotos, panel simple y el computador

- **#112 integrado:** un ingrediente agotado hoy puede traer su reemplazo, con o sin recargo (ADR 0033): la carta lo dice y el pedido lleva «sin X» o «Y en lugar de X».
- **#113 integrado:** fotos de los platos (1:1) y de las promociones (16:9), procesadas en la cola con GD, en tres anchos WebP sin metadatos y con el nombre por hash (ADR 0034). Al subir cada foto el dueño declara que es suya y que autoriza publicarla.
- **#114 integrado:** el panel del dueño abre en modo simple (Hoy, Mi carta y Promociones) y «Ver todo» se recuerda por cuenta (ADR 0035).
- **#115 integrado:** íconos de comida e ingredientes por nombre de archivo, bajo demanda, y chips de ingredientes en la carta (ADR 0036).
- **#83, #125, #82, #126 y #127 integrados:** en computador, la lista fija a la izquierda y el mapa al lado (ADR 0037); la ficha en dos columnas con el horario compacto (ADR 0038); la foto grande en el detalle del plato; y el rango de precios de la carta en lugar del nivel 1 a 4 (ADR 0039). #130 corrigió que los filtros abiertos achicaran la lista de la barra.
- **Avisos de seguridad:** Symfony 8.1.11 (#124), por los avisos del 2026-11-04.
- Aprendizajes: un detalle como el aviso de «agotado hoy» se calcula en el dispositivo, con el día de Colombia, y por eso no se desactualiza con la ficha abierta. Y los textos de cada pieza viajan con ella: el arranque tiene un presupuesto de peso que no deja sumar nada que no sea del arranque.

## 2026-11-15 · Parte 14 · El rediseño del celular y la guía con fotos

- **Seis etapas integradas, en estilo iOS 26** (vidrio solo en controles y navegación, contenido sólido, contraste medido, respeto a «Reducir transparencia» y «Reducir movimiento»): la base visual y el movimiento (#138, ADR 0040), la navegación con barra de pestañas y el mapa sin cabecera (#139, ADR 0041; pulida en #147), los controles del mapa y los marcadores (#140, ADR 0044), la ficha (#141, ADR 0042), el pedido en tres pasos (#142, ADR 0043) y la guía de platos (#143, ADR 0045).
- **#140:** botones redondos de vidrio, el zoom oculto solo en el celular (no en una tableta con ratón o teclado), marcadores con el ícono de su comida, y el aviso de ubicación sin tapar el crédito de OpenStreetMap. La revisión encontró que el zoom desaparecía en cualquier pantalla táctil y que un ícono que no bajaba dejaba un círculo vacío. Se midió el contraste contra los colores reales del estilo: el vidrio y los íconos pasan con mucho margen, y el aro del elegido en el tema claro queda entre 2,3 y 3,0:1 (se aceptó como énfasis redundante, anotado en el ADR).
- **#141:** portada con la promoción vigente, pestañas fijas con las secciones de la carta, el plato con la foto a la derecha, los ingredientes en una línea con «+n», un «+» para agregar sin abrir el detalle y el detalle como hoja que se desliza para cerrar. La revisión encontró que el pie de la hoja quedaba bajo el indicador de inicio del iPhone y que las pestañas tapaban el título de «Contacto» al saltar.
- **#142:** «Tu pedido», «Entrega» y «Revisar y enviar», con «Enviar por WhatsApp» solo en el último paso y el mensaje tal como va a salir. Un doble toque en «Continuar» saltaba un paso y marcaba errores de un formulario que nadie había visto: ahora el segundo toque se descarta. El mensaje de WhatsApp y las reglas de producto no cambiaron.
- **#143:** la guía de platos típicos pasa a una portada con fotos y tarjetas grandes, y se muestra en el inicio. Hay fotos de 14 de los 15 platos, de Wikimedia Commons con licencia abierta (dominio público, CC BY o CC BY-SA), con su autor y licencia en cada tarjeta y en `/credits`. Es una excepción nueva a «no copiar fotos de otros sitios» (ADR 0045): solo esa fuente y esas licencias. Queda para la revisión jurídica previa al piloto, junto con la política de datos.
- **#157:** un aviso de seguridad nuevo de `laravel/framework` (menos de 13.40) hizo fallar `composer audit` en los cuatro PR a la vez. Se subió a la 13.42 en un PR aparte. Relanzar los jobs viejos no sirvió: corrían sobre el commit de fusión anterior; hubo que actualizar cada rama con `main`.
- Aprendizajes: lo que la revisión del código no ve, lo ve la pantalla. Mirar la ficha a 320 y 390 px encontró las pestañas debajo de la cabecera chica y chips recortados sin sentido; mirar el mapa mostró que el vidrio al 82 % era casi un círculo blanco. Una optimización sin medir (no precargar la fuente de títulos en el celular) se revirtió al medir que la ficha, a donde llegan los enlaces compartidos, usa esa fuente en cuatro títulos a la vista. Y un cambio de CSS que parece menor puede hacer fallar pruebas que leen el CSS compilado: conviene correr la suite completa antes de subir.
- **Siguen:** el #155 (la «i» del mapa: se ve cinco segundos al abrir, una vez por sesión, y después queda solo el botón, con los términos y los ajustes dentro, según la guía de atribución de la OSMF), el #144 (mapa y lista sin señal), los nombres del pueblo y de las vías sobre los grupos del mapa (toca `veni-mapa`), reemplazar las fotos de la guía por fotos propias, y probar todo en un celular real.


## 2026-11-19 · Parte 15 · El modo Campo, etapa 1: fichas levantadas en el local con dos firmas

- **ADR 0048 y etapa 1 construida** (PR #166, issue #165): `/campo` es una herramienta para el administrador, de celular y por pasos, que levanta la ficha base de un negocio en el local aunque no haya señal. Los borradores viven en el teléfono (IndexedDB) y se envían por un identificador que genera el propio teléfono, así que repetir el envío no duplica. Antes de crear otra ficha busca duplicados (nombre parecido o a menos de 50 m, incluidos los borradores de OpenStreetMap) y ofrece completar la que ya existe.
- **Dos firmas antes de que algo sea público.** La primera es la del administrador en el local. La segunda, la del dueño: `/campo` arma un mensaje de WhatsApp con el resumen y un enlace de un solo uso que vence a los 7 días (solo se guarda su SHA-256); el dueño abre una página sencilla del servidor, sin JavaScript, y toca «Confirmo». Queda la fecha, la versión del aviso de privacidad y la del texto de autorización, el celular al que se mandó el enlace y una huella de lo que vio. En `/admin` solo se aprueba con esa confirmación y de lo mismo que se confirmó; aprobar crea la ficha oculta y verificada, y se publica con la acción de siempre.
- **El arranque no creció.** Una segunda entrada de Vite que compartía Vue con la app subía el arranque unos 7 kB comprimidos, aunque usara casi nada. `/campo` lleva ahora su propia copia de Vue (unos 40 kB, solo la baja quien lo abre) y `bundle.test.ts` fija que el arranque no llega a su código. El service worker guarda el shell de `/campo` como única navegación guardada: es HTML estático, sin sesión ni datos de nadie, y solo si trae su marca.
- **La ubicación es la del negocio**, no la de la persona: se guarda el punto elegido y su origen, nunca un recorrido. La regla de producto 3 no cambia.
- **Revisión y correcciones.** El diseño se pulió primero. Después tres revisiones encontraron 4 altos y varios medios. Los más importantes: la retención de seis meses de capturas devueltas y rechazadas no estaba programada, la API no pasaba por `RequireSameOriginJson` como pedía el ADR, aprobar dos capturas de la misma ficha oculta daba un 500, los borradores del teléfono no se separaban por cuenta y el service worker podía guardar como shell una página de portal cautivo. Los textos de autorización y la regla de que el contacto del dueño no sale en la ficha pública tienen ahora su prueba. Quedaron abiertos a propósito la búsqueda de duplicados sin índice (hasta que haya volumen) y el límite por IP de la página del dueño (verificar en producción que llega la IP real).
- **Pendiente jurídico:** el texto con que el dueño autoriza es provisional (versión 0.1). La etapa 1 no se usa con negocios reales hasta que un abogado lo revise; también falta decidir si el aviso de datos debe mostrarse antes de pedirle al dueño su nombre y celular en persona.
- Aprendizajes: lo que la revisión del código no ve, lo ve la pantalla (el borrador que se volvía a guardar al cerrarse solo apareció al enviar de verdad desde el navegador). Y compartir una librería entre dos entradas no es gratis: medir el arranque antes de dar por buena una entrada nueva.
- **Siguen:** la etapa 2 (menú y catálogo de marcas, con las bebidas alcohólicas y su aviso de mayores de 18) y la etapa 3 (corregir fichas existentes con una propuesta de cambios), el texto de autorización revisado por un abogado y probar `/campo` en un celular real.

## 2026-11-20 · Parte 16 · Preparar la salida de pruebas: primer administrador, `noindex` y correo de privacidad

- **`php artisan veni:make-admin <correo>`:** crea la primera cuenta `admin` en producción, donde `PanelAdminSeeder` no corre y el panel no crea administradores. La lógica está en una acción (`CreateAdminAccount`, que reusa `ActionRefused`) y el comando solo pregunta: la contraseña va por un campo secreto, dos veces, sin pasar por un argumento (quedaría en el historial del shell), nunca se imprime y queda temporal (`must_change_password`). Rechaza un correo que ya tenga cuenta, en otras mayúsculas también, sin vincularla en silencio (ADR 0027), y en producción pide confirmación (`--force` la omite). No se agregó leer la contraseña por la entrada estándar: no hizo falta.
- **`ROBOTS_NOINDEX`:** con `true`, todas las respuestas llevan `X-Robots-Tag: noindex, nofollow, noarchive`. La cabecera la pone `SetSecurityHeaders`, que envuelve a todo (errores incluidos); `PrivateResponse` usa la misma constante y no se duplica. `/robots.txt` no cambia y sigue dejando rastrear, a propósito: con `Disallow: /` el buscador no descargaría las páginas y nunca leería el `noindex` (lo señalaron las dos revisiones). Se lee desde `config/app.php`, nunca con `env()` suelto.
- **Correo de la política de datos:** ya salía de configuración (`VENI_PRIVACY_CONTACT_EMAIL`, con `privacidad@example.test` por defecto y un aviso en el registro de producción si sigue de ejemplo), así que el código no cambió; el plan creía que el valor por defecto era `privacidad@veniroldanillo.co`. Solo faltaba documentarla en la tabla del `.env` de producción de `despliegue.md`. El dominio de pruebas pone ahí un correo real que se lea.
- **Segunda ronda de correcciones:** un `ROBOTS_NOINDEX` mal escrito ya no se lee como `false` (detiene la carga de la configuración), la confirmación de producción se pide después de validar los datos y se escribió el ADR 0049.
- Aprendizajes: antes de «cambiar» algo conviene leer qué hace hoy (el correo ya estaba resuelto). Y el `confirmToProceed` de Laravel usa una pregunta de `laravel/prompts` que `expectsConfirmation` no alcanza a probar: una confirmación propia con `components->confirm` es más simple y probable.
- **Siguen:** el resto del plan de `docs/salida-de-pruebas.md` (Cloudflare, el computador, copias de seguridad) y, cuando ese PR esté integrado, marcar el apartado A como hecho.

## 2026-11-19 · Parte 17 · Mapa y lista sin señal, y un arranque más liviano

- **#144 integrado (PR #164, ADR 0046):** sin señal, el inicio muestra la última lista de restaurantes que llegó a ese teléfono, con «Sin señal: datos de hace 2 horas» y «Reintentar». La lista se guarda en `localStorage` (`veni:restaurants`), vence a los 14 días y es solo la lista pública, nunca la ubicación. La página `/offline` lista sus nombres como texto. Si la copia no se puede reemplazar se borra, una copia en otro idioma no muestra categorías y «Borrar todo lo guardado» la incluye. El service worker sigue sin guardar `/api/` ni el HTML (ADR 0015 y 0017).
- **El arranque pasó de 83,0 a 74,9 kB comprimidos (ADR 0047) y su tope, de 83 a 76.** La lista guardada lo dejó en 83,006 en CI, sobre el tope; en vez de seguir recortando bytes del código propio se midió módulo por módulo y se vio que de los 83 kB, 65 eran la entrada y casi todo de terceros. Se sacó de la entrada lo que Vení no usa: `useForm` de Inertia con su validación en vivo (−3,7 kB), el cliente de `laravel-precognition` (−2,7 kB) y la API de opciones de Vue (−1,7 kB). Lo hacen un plugin de compilación, un alias y un `define` en `vite.config.ts`, y pruebas en `bundle.test.ts` vigilan que nadie use lo que se sacó (`router.form`, componentes con `data()` o `methods`). Las pruebas de Vitest corren con el Vue de desarrollo, que ignora el interruptor: lo comprueban la compilación y una revisión en el navegador con el build de producción.
- **Revisión.** Tres revisiones sobre la lista guardada (BUG-001/002/003, EVA-010/011/012/013/014) y dos sobre el arranque (BUG-006/007/008, EVA-016 a 019) se corrigieron antes de integrar. Quedaron sin corregir BUG-004 (la copia se valida poco), BUG-005 (un 503 con señal también dice «Sin señal»), EVA-015 («Reintentar» sin respuesta visible), DIS-002 y DIS-003. Falta mencionar la copia en la política de datos de la app, no solo en la documentación.
- **Tope subido y revertido.** Durante el #144 el tope se subió un rato a 83,5 kB; se revirtió al medir qué pesaba de verdad. La lección: un presupuesto que se defiende a bytes empuja a estirar el código propio, y casi siempre el peso está en lo de terceros que nadie mira.
- Aprendizajes: lo que las pruebas no ven (el Vue de desarrollo ignora el interruptor de la API de opciones) lo ve la compilación y una pasada por el navegador. Y una suite con una carrera entre una prueba y el `import()` que cae después de ella falla de forma intermitente: se espera a que baje el módulo antes de seguir.
- **Después de integrar:** BUG-005 y EVA-015 se corrigieron en el PR #168 (el aviso dice «Sin señal» solo si no hubo respuesta del servidor, una lista rota no borra la copia y «Reintentar» da respuesta); BUG-004, DIS-002 y DIS-003 van en el PR #169. **Siguen:** el #155 (la «i» del mapa), los nombres del pueblo y de las vías sobre los grupos del mapa (toca `veni-mapa`), las etapas 2 y 3 del modo Campo, y reemplazar las fotos de la guía por fotos propias.

## 2026-11-20 · Parte 18 · El Escritorio de administración deja de estar vacío

- **Tres widgets de solo lectura en `/admin` (ADR 0050)**, para el piloto con restaurantes reales: **estado del catálogo** (publicadas, reclamadas, ocultas y solicitudes pendientes, con enlace a cada recurso), **frescura de los menús** (días desde que cada restaurante tocó su carta o su «Almuerzo de hoy», del más viejo al más reciente) y **toques en «Enviar pedido por WhatsApp»** (7 o 30 días contra el período anterior y un ranking de 10).
- **Nada nuevo sobre las personas:** sin migraciones, cookies ni política nueva; todo sale de tablas que ya existían. Un tablero con visitas o «uso de clientes» se descartó antes de escribir código porque choca con el ADR 0031.
- **Honestidad con las cifras pequeñas:** son toques, no pedidos (la pantalla lo repite), y con menos de 20 toques en el período anterior no se muestra porcentaje, solo los dos números. La frescura es una señal de actividad: marcar un plato agotado también cuenta.
- **Autorización doble:** el panel solo deja entrar al rol admin y cada widget lo exige de nuevo (`AdminWidget::canView`), porque un widget tiene su propia ruta de Livewire. Pruebas: dueño, empleado y anónimo, y por cada widget sin datos, un solo restaurante, cambio de mes y de año, y día de Colombia contra UTC.
- Aprendizaje: la hora de Colombia ya estaba resuelta en `OrderIntentStats`; ampliarla a «todos los restaurantes» costó pocas líneas porque la consulta ya era una sola agregada.

## 2026-11-21 · Parte 19 · El arranque del mapa, medido

- **Medición antes de tocar código (ADR 0051).** Con la compilación de `main` en un contenedor aparte, Lighthouse móvil y un perfil de CPU de V8: el elemento del LCP es el crédito de OpenStreetMap que MapLibre crea en `new Map()` (el LCP es «cuando el mapa termina de montar»); el motor (≈ 320 kB comprimidos) solo empezaba a bajar a 1,5 s; el hilo principal se va en dibujar fotogramas de MapLibre (33 %), montar Vue/Inertia (24 %) y evaluar el motor (14 %); y el CLS del panel sale de abrir `/?r=slug`, donde el panel nace asomado y crece al llegar el resumen.
- **Hecho:** el inicio anuncia el motor con `modulepreload` desde el HTML (después de `@vite`, solo en Home, `App\Support\MapPreload`) y el panel de un enlace compartido nace a media altura y la conserva. Mismo periodo y misma compilación: LCP de 8,07 a 7,04 s (≈ −1 s), CLS del panel de 0,0325 a 0,0037. Un enlace a un restaurante que ya no se ve pasa de 0 a ≈ 0,19: costo aceptado y documentado.
- **Probado y descartado:** crear el formateador de horas de forma perezosa (el CPU total no cambió) y adelantar la lista de restaurantes (el navegador la pedía dos veces). Reservar el alto solo mientras llega el resumen empeoró el CLS a 0,13.
- **Pendiente:** el TBT casi no se movió: es el dibujo de MapLibre (71 capas del estilo de `veni-mapa`). Hay que medir opciones del motor y el estilo antes de decidir.
- **Aprendizajes:** una máquina de pruebas cambia de velocidad entre rondas (el TBT de la base pasó de 2,1 a 4–7 s): solo se comparan pasadas alternadas del mismo periodo. Y un experimento sin tocar código (interceptar el HTML con Playwright) ahorró implementar lo que no servía.

## 2026-11-20 · Parte 20 · El modo Campo, etapa 2: la carta y el catálogo de bebidas

- **ADR 0052 y etapa 2 construida** (rama `feat/campo-etapa-2-menu-y-catalogo`): la captura suma el paso «Carta» (secciones, platos y precios que dicta el dueño) y el paso «Bebidas de marca». Todo va en la misma confirmación del dueño, sin fotos, y al aprobar se crean las secciones y los platos de la ficha oculta.
- **Un catálogo que mantiene administración** (`/admin`): grupos (gaseosas, jugos, aguas, cervezas…), productos con marca y presentaciones, con un seeder de bebidas colombianas comunes que no pisa lo editado. Viaja en `/campo/api/me` para usarse sin señal. En el teléfono se toca la marca, se marcan las presentaciones y se pone el precio de todas las de un tamaño de una vez («todas las de 400 ml: $3.500»), con ajuste fila por fila. El mecanismo sirve para otros empaques repetidos. Solo nombres en texto, nunca logos.
- **Inglés automático** para los platos del catálogo, llenado al aprobar (no al recibir, para que la huella del contenido no cambie).
- **Alcohol con aviso de mayores de 18:** cada plato tiene su marca; la ficha pública muestra «+18» y una nota en la sección, el carrito avisa y el mensaje de WhatsApp lo dice. Las normas aplicables no se pudieron verificar en fuentes oficiales: quedan como pendiente de revisión jurídica, sin citar artículos.
- **Probado a mano** en un celular emulado: capturar, confirmar como dueño y aprobar creó 2 secciones y 6 platos con precios, el inglés de los de catálogo y la marca de alcohol.
- **Revisión y correcciones.** Tres revisiones sin críticos ni altos; se corrigieron siete hallazgos: el servidor ya no deja bajar el +18 de una bebida del catálogo, la página del dueño muestra también el inglés que él firma, una presentación solo vale si ella, su producto y su grupo están activos (validadas con una sola consulta, no 300), una captura sin carta y una con carta vacía tienen la misma huella, y marca, nombre y presentación del catálogo son únicos sin contar mayúsculas ni espacios. Un contrato compartido (`tests/contracts/dish-name.json`) ata el nombre del plato entre PHP y TypeScript, y destapó una divergencia real. Quedan abiertos: el orden de `MENU_EXISTS` (baja) y que aprobar una captura vinculada pisa horarios y categorías de la ficha oculta, a decidir en la etapa 3.
- Aprendizajes: una prueba que espera una excepción de Eloquent no sirve con Filament, que responde 404; probar con la petición real. Y no repetir la marca cuando el producto ya la nombra («Cerveza Águila»), igual en servidor y en teléfono.
- **Siguen:** la revisión del equipo, el texto de autorización 0.2 y las normas del alcohol con un abogado, y la etapa 3 (corregir fichas existentes).

## 2026-11-28 · Parte 21 · El mapa con más lugar: crédito, panel, lista y ubicación aproximada

- **Crédito del mapa:** desde 768 px va abajo a la derecha y se pliega tras 5 segundos **de verse** (no mientras el mapa carga ni bajo la lista). Sobre el #155: no se recuerda por sesión; en cada carga vuelve a verse.
- **Panel:** menos espacio vacío arriba en el celular (la manija baja a 24 px y el asomado a 7,75 rem), bienvenida compacta al costado y lista a pantalla completa a todo el ancho, con el aviso de datos guardados a la vista.
- **«¿Dónde estoy?»:** con más de 100 m de error se oculta el círculo y una nota dice que la ubicación es aproximada (ADR 0019 y 0041, con su precisión posterior).
- Aprendizaje: un plazo para «que se vea» se cuenta desde que se ve, no desde que el elemento se crea.
- **Siguen:** revisar en un navegador y un celular real, y decidir qué mostrar en las distancias de la lista cuando la ubicación es aproximada.

## 2026-11-28 · Parte 22 · Ver solo el mapa

- **#206:** al costado, la bienvenida se puede cerrar para ver solo el mapa y volver con «Mostrar el panel» (precisión del ADR 0022).
- **Correcciones de la revisión:** el foco ya no cae en `<body>` con el panel cerrado, un aviso olvida el cierre, la ✕ va después del título, sigue habiendo un título para el lector de pantalla y el aviso de «¿Dónde estoy?» no tapa «Mostrar el panel».
- **Peso:** el arranque pasó de 75,57 a 75,97 kB comprimidos (tope: 76).
- Aprendizaje: ocultar con CSS un contenedor también quita lo que tenía el foco y el título que leía el lector; las dos cosas necesitan un reemplazo visible en la misma variante.
- **Siguen:** comprobar en un navegador y un celular real el foco, el lector de pantalla y el aviso, en vertical y acostado.
