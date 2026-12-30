---
name: historia-toon-3d
description: Crea vídeos narrados horizontales (16:9, de 30 s a 20 min) con personajes 2D de cabeza redonda, contorno índigo y ojos grandes, metidos en un mundo 3D pintado con sol cálido, sombras suaves y desenfoque. Un plano nuevo cada ~1,2 s, narrador en segunda persona ("¿Y si...?"), diálogos con varias voces, humor seco, música y efectos sincronizados. Todo se genera con código (three.js + Canvas + voz local), sin IA de imagen ni de vídeo. Usar cuando el usuario escriba /historia-toon-3d o pida un vídeo "estilo ¿y si...?", una "historia animada 2D en mundo 3D", un "vídeo largo de YouTube con muñecos", "toon story video" o "2D characters in a 3D world, long form". Solo formato horizontal; no es para shorts verticales ni para monigotes de palo.
---

# Historia toon 3D

Convierte una idea en un vídeo terminado (`.mp4`, 1080p, 25 fps, −16 LUFS). Reproduce **el lenguaje** de un estilo (acabado, ritmo, cámara, forma del guion, sonido), no los personajes, historias, nombres ni frases de nadie: cada vídeo lleva reparto y guion propios.

## Archivos

| Qué | Dónde |
|---|---|
| Medidas del estilo (leer antes del primer vídeo) | `docs/estilo.md` |
| Cómo se escribe el guion | `docs/guion.md` |
| Formato de `story.js`: reparto, poses, decorados, cámara, sonido | `docs/formato.md` |
| Demo completa de 31 s, 26 planos (punto de partida) | `template/story.js` |
| Un plano de cada decorado y luz | `examples/decorados/story.js` |
| Motor | `engine/` (no hace falta tocarlo salvo para añadir decorados u objetos) |

Necesita `ffmpeg` y las dependencias de `~/.claude/kit` (three, playwright, Kokoro, Parakeet). Si falta algo o un paso da error de módulo o de modelo: `node S/instalar.mjs` instala solo lo que falta y lo prueba (descarga hasta ~1,5 GB la primera vez: avisar antes al usuario). Otra ruta: variable `KIT`.

## Cómo trabajar

Carpeta del proyecto: `<carpeta del usuario>/<nombre>/` con un `story.js`. No escribir proyectos dentro de la skill. `S` = carpeta de esta skill.

1. **Idea y guion.** Seguir `docs/guion.md`. Si el usuario solo da un tema, elegir el enfoque y decirlo en una línea. En un vídeo de más de 2 minutos, enseñar el guion antes de animar: es lo más caro de cambiar después.
2. **Reparto.** 2 a 5 personajes principales, distinguibles por silueta (pelo) y color de ropa. `node S/engine/render.mjs <proy> cast` crea `out/cast.png`: mirarla y corregir.
3. **Planos.** Escribir `story.js`: un plano = una idea = 3 a 7 palabras. Los `vo` leídos seguidos son el guion.
4. **Voz.** `node S/engine/make.mjs <proy> voice` crea la voz, busca cada palabra y pone los cortes en su sitio. Avisa de los planos largos (>3,2 s) y cortos (<0,4 s): corregirlos. Mediana buscada: 1,1–1,4 s.
5. **Hoja de planos.** `node S/engine/render.mjs <proy> sheet` crea `out/sheet_01.jpg`... **Mirar todas las hojas** y comprobar la lista de abajo. Repetir solo los planos corregidos: `H=720 node S/engine/render.mjs <proy> stills s4,s9@.2` (`@.2` = al 20 % del plano).
6. **Borrador con sonido.** `DRAFT=1 node S/engine/make.mjs <proy>` (540p). Mirar fotogramas seguidos de los planos con movimiento.
7. **Final.** `node S/engine/make.mjs <proy>` crea `out/<nombre>.mp4` y ejecuta el control: negros, planos congelados, volumen. Si dura más de 2 minutos de proceso, lanzarlo en segundo plano.
8. Entregar el `.mp4` y decir claramente qué no se ha podido comprobar.

Repetir solo una parte: `make.mjs <proy> audio` (música y efectos), `picture` (imagen), `mux`, `qa`. Un tramo: `FROM=12 TO=20 node S/engine/render.mjs <proy> video trozo.mp4`.

## Lista de control de la hoja de planos

- [ ] Se entiende cada plano sin sonido en menos de un segundo; una sola cosa que mirar.
- [ ] Dos planos seguidos nunca tienen el mismo encuadre: cambia el tamaño, el ángulo o el sitio.
- [ ] Ninguna cabeza cortada por accidente, tapada por un objeto o pegada a otra; nadie flota ni atraviesa muebles.
- [ ] La cara cuenta la emoción: cejas, mirada y boca cambian entre planos.
- [ ] Hay fondo con profundidad (algo cerca, algo lejos) y luz de sol o lámpara visible. Nada de paredes vacías.
- [ ] Texto en pantalla: solo etiquetas, números o móviles. Sin subtítulos.
- [ ] Un gag visual al menos cada 3 frases.
- [ ] Ningún personaje, nombre o frase viene de otro vídeo ni de una marca.

## Límites que conviene contar al usuario

- **Voces:** Kokoro en local, correctas pero menos expresivas que un actor. En español hay tres (`ef_dora`, `em_alex`, `em_santa`) y se multiplican cambiando el tono (`ef_dora+4` = niño). Para el mejor resultado, usar grabaciones propias: ver "Voz propia" en `docs/formato.md`. Otro servicio de voz por internet recibiría el guion: preguntar antes.
- **Decorados:** vienen 9. Una historia que pase en otro sitio necesita uno nuevo (`docs/formato.md`, "Añadir un decorado"); hacerlo, no forzar la historia a los que hay.
- **Tiempo:** en el equipo donde se creó (i7-4770, RX 580) 31 s de vídeo a 1080p tardaron 96 s de imagen más ~45 s de voz: unos 3 minutos de proceso por minuto de vídeo; el borrador, menos de la mitad. `render.mjs ... video` imprime los ms por fotograma para calcularlo en otro equipo.
- **Memoria:** `WORKERS=1` si quedan menos de 2 GB libres.
