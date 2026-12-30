# Estilo: medidas

Medido fotograma a fotograma en dos vídeos de unos 20 minutos del mismo estilo (1.799 cortes en total). El motor ya cumple casi todo; esto sirve para decidir y para comprobar.

## Imagen

- **Contraste de técnicas:** los personajes son dibujo plano con contorno; el mundo es 3D pintado **sin contornos**. Solo llevan línea los personajes y lo que tienen en la mano. Es la firma del estilo: no poner contorno al fondo ni sombreado 3D a los personajes.
- **Personaje:** cabeza = círculo perfecto; altura total ≈ 3 cabezas; tronco pequeño, brazos y piernas como cápsulas; piel blanca con un toque lavanda; ojos ovalados grandes índigo con 2 brillos; cejas gruesas; boca mínima; manos de 3 dedos y pulgar.
- **Tinta:** índigo `#1f0361`, nunca negro. Trazo ≈ 2,5 % del diámetro de la cabeza.
- **Sombra en el personaje:** media luna dura lavanda (`#d2bee4`) en el lado contrario a la luz; brillos cortos en la ropa. De noche todo el personaje se tiñe de lavanda.
- **Mundo:** colores cálidos y saturados, manchas de sol en suelo y paredes, sombras suaves, objetos redondeados y con tamaño de juguete.
- **Lente:** fondo desenfocado en primeros planos (`blur` 10–14), suave en planos medios (5–8), casi nítido en generales (0–4). Viñeta ligera. Sin grano.
- **Luminancia** en interiores: percentiles 5/50/95 ≈ 0,14 / 0,50 / 0,80–0,94.

## Ritmo

| | Vídeo A | Vídeo B |
|---|---|---|
| Duración mediana del plano | 1,24 s | 1,16 s |
| Media | 1,43 s | 1,30 s |
| 5 % – 95 % de los planos | 0,5 – 2,9 s | 0,5 – 2,9 s |

- El corte cae en la **primera sílaba** de la palabra nueva (error mediano 0,04 s). El motor lo hace solo.
- Cortes secos. Ni fundidos ni barridos por sistema: solo ~5 % de los cortes llevan un golpe de sonido.
- Alternar tamaños: general → medio → primer plano → detalle. El remate del chiste, en un plano nuevo y casi quieto.
- Silencios mayores de 0,6 s: unos 10–12 por minuto en total, casi siempre detrás de un remate (`hold`).

## Cámara

- Acercamiento de 4–6 % que frena y **se para al 65 % del plano**. Hasta 16–25 % en momentos de tensión.
- Muchos planos fijos. Cámara que sigue al personaje cuando anda (`to` en cámara y personaje).
- Altura de los ojos del personaje (1,2–1,5 m), no de una persona real. Focal 32–42 en caras, 40–48 en generales.
- `shake` solo para golpes, truenos y sustos.

## Animación

- Poses claras, casi congeladas, con **un** cambio por plano: ceja, mirada, mano. Paso rápido (0,24 s) con un pelo de rebote.
- Siempre vivos: parpadeo, respiración y pequeño balanceo (automáticos).
- Quien habla mueve la boca con el volumen de su voz (automático con `who`).

## Texto en pantalla

Poco: etiqueta subrayada abajo a la izquierda ("6 meses"), contador luminoso, píldora de color, pantalla de móvil, o fondo oscurecido con pegatinas de borde blanco para explicar datos. Nunca subtítulos.

## Sonido

- −16 LUFS, rango 4–5 LU: la voz siempre encima, música continua muy baja que se aparta cuando alguien habla.
- ~33 golpes por minuto contando música y efectos; los efectos marcan **acciones** (gota, puerta, móvil), no cortes.
- Quitar la música (`music: 'off'`) uno o dos segundos justo antes o después del momento más fuerte.
