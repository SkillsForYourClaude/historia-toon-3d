# Formato de `story.js`

`story.js` exporta un objeto. Partir de `template/story.js`, que usa casi todo lo de aquí.

```js
import { shape, line, crowd } from '/src/rig.js';      // solo si se dibujan objetos propios o hay figurantes
export default {
  title: 'La nube', lang: 'es', speed: 1.34, fps: 25,
  voices: { narrator: 'em_alex', nico: 'em_santa', nina: 'ef_dora+4' },
  cast: { nico: {...}, nina: {...} },
  shots: [ {...}, {...} ],
};
```

`lang`: es, fr, en, it, pt. `speed`: 1,3–1,4 en español. Mantener `fps: 25`: la voz y los cortes usan esa rejilla.

## Plano

```js
{ id: 's5', set: 'classroom', who: 'nico', vo: 'Claro que sí.', hold: .3,
  cam: { p: [.55, 1.22, -.1], look: [-.12, 1.1, 1.35], fov: 36, blur: 12 },
  cast: { nico: { at: [-.15, 1.35], pose: [[0, { sit: .55, L: 'table', R: 'table', expr: 'smile' }], [.15, { R: 'thumb', expr: 'joy' }]] } },
  sfx: [['ding', .25]] }
```

| Campo | Qué hace |
|---|---|
| `id` | único |
| `vo`, `who` | texto y quién lo dice (sin `who` = narrador). `who` mueve la boca de ese personaje si está en el plano |
| `hold` | segundos de silencio después de la frase (remates: 0,2–0,7) |
| `rate` | velocidad de la frase que empieza en este plano: `.84` más lenta (gancho, frase emotiva), `1.1` más rápida |
| `len` | duración de un plano **sin** `vo` |
| `set`, `light` | decorado y luz. Sin `light` usa la del decorado |
| `cam` | ver abajo |
| `cast` | quién sale y cómo |
| `label` | etiqueta subrayada abajo a la izquierda |
| `music` | `playful`, `tense`, `warm`, `night`, `off`. Vale hasta el siguiente cambio |
| `sfx` | `[['nombre', segundos_desde_el_corte, volumen?]]` |
| `over(c, t, k, G)` | dibujar encima, en 1920×1080. `t` segundos, `k` 0–1, `G.O` = textos y efectos |
| `under(c, t, k, G)` | igual, antes que `over` |
| `props(grupo, W3)`, `live(grupo, t, k, G)` | objetos 3D solo de este plano, y su movimiento |
| `trans` | `'flash'` o `'fade'`. Usarlo muy poco |
| `fadeOut` | segundos de fundido final |
| `exp`, `vig`, `lamps`, `reflect` | exposición, viñeta, luces `[x, y, z, color, fuerza, alcance]`, reflejo del suelo 0–1 |

Frases partidas en varios planos seguidos con el mismo `who` se graban de una vez y se cortan por palabras: escribirlas como una frase normal, con la puntuación solo donde toca.

## Cámara

`p` posición y `look` punto de mira, en metros (`x` derecha, `y` arriba, `z` hacia la cámara). Un personaje mide ~1,65 m; ojos a ~1,4 m de pie y ~1,2 m sentado.

- `fov` 32–36 primer plano, 38–42 medio, 44–50 general. `blur` 10–14, 5–8, 0–4.
- `push` acercamiento (0,05 por defecto = 5 %; `0` = fijo; negativo = alejarse).
- `to: { p, look, roll }` mueve la cámara; `ease`: `'out'` (se para al 65 %), `'inout'`, `'linear'` (seguir a alguien andando).
- `shake` + `shakeAt`: golpe. `hand`: cámara en mano. `roll`: inclinar.
- `focus`: distancia de enfoque en metros si no debe enfocar al personaje.

Distancias útiles: primer plano 1,3–1,7 m; medio 2–2,8 m; general 4–6 m. Plano por encima del hombro: otro personaje con `back: true` cerca de la cámara.

## Personajes en el plano

`cast: { clave: { at, pose, to?, walk?, spec?, as?, noShadow?, rot? } }`

- `at: [x, z]` pies en el suelo (el bordillo se suma solo). `[x, y, z]` para flotar, saltar o subirse a algo.
- `to: [x, z]` se desplaza durante el plano. Con `pose.walk: true` anda.
- `as: 'nico'` usa ese aspecto con otra clave (dos veces el mismo personaje). `spec` = aspecto escrito ahí mismo.
- **Figurantes:** `...crowd({ n: 8, x: [-3, 3], z: [-5, -4], seed: 5, look: 'cam', expr: 'shock', walk: 1.5 })` inventa gente distinta por `seed`. `look`: `'cam'` o un giro −1..1.

### Pose

`pose` puede ser un objeto (quieto), claves `[[k, {...}, duración?], ...]` con `k` de 0 a 1 (cada clave **añade** cambios a la anterior) o una función `(t, k, G) => ({...})`.

| Campo | Valores |
|---|---|
| `expr` | neutral, smile, smirk, happy, joy, serious, angry, worried, sad, shock, bored, squeeze, proud, sleepy, think, scared |
| `turn` | giro de la cabeza −1..1 |
| `body` | giro del cuerpo −1..1 (0,8 andando de lado) |
| `back` | de espaldas |
| `look` | mirada `[x, y]` −1..1 (`y` negativo = arriba) |
| `L`, `R` | brazo izquierdo / derecho **de la pantalla**: down, hip, chest, chin, point, pointup, wave, open, up, fists, table, clasp, hold, phone (con teléfono), shrug, cross, face, thumb, reach, steer, head |
| `tilt`, `lean` | ladear cabeza, inclinar cuerpo (radianes, ±0,05–0,3) |
| `sit` | 0,55 en silla de clase, 0,45 en banco |
| `walk`, `pace`, `stride` | andar, pasos por segundo, zancada |
| `flush`, `tears`, `sweat`, `dirt` | 0–1 |
| `sq` | aplastar (+) o estirar (−) |
| `front: c => {...}` | dibujar pegado al personaje |

Brazo a medida: `{ t: [x, y], hand, ang, prop }`. `t` en diámetros de cabeza (pies `y=0`, cadera −1, hombro −1,78, barbilla −2, coronilla −2,93); `hand`: relax, fist, open, point, thumb, flat, hold; `ang` ángulo de la mano; `prop: c => {...}` objeto en la mano, dibujado en la palma.

Objetos en la mano o encima del personaje: `shape(c, camino, color, grosor, detalles)` y `line(c, puntos, grosor, color)`, siempre con contorno `#1f0361` y grosor ~0,022. Ver `cloud` y `umbrella` en la demo.

## Aspecto (`cast`)

```js
nico: { size: .54, hair: { style: 'messy', col: '#2f2a55' },
  top: { col: '#f6bd2c', collar: 'hood', cord: '#e2573a', pocket: 'slash', buttons: '#fff3d0' },
  bottom: { col: '#2f6f78' }, shoe: { col: '#e2573a' } }
```

- `size` diámetro de la cabeza en metros: adulto 0,56, adolescente 0,53, niño 0,40 con `leg: .8`.
- `hair.style`: short, messy, spiky, quiff, flat, bowl, bob, long, straight, curly, afro, bun, pony, pigtails, braids, tonsure. Sin `hair` = calvo.
- `top`: `col`, `collar` (hood, shirt, lapel, turtle, crew), `inner`, `zip`, `buttons`, `cord`, `pocket` (kangaroo, slash, patch), `stripes: [[y, alto, color]]`, `dots`, `knit`, `puffer`, `apron`, `bib`, `scarf`, `tie`, `sleeve` (short, none).
- Cara: `lash`, `iris`, `glasses: { kind: 'round'|'square'|'sun', col }`, `beard: { kind: 'stubble'|'full'|'mustache', col }`, `blush`, `earring`, `browW`.
- Extras: `hat: { kind: 'cap'|'beanie'|'fedora'|'helmet'|'police', col }`, `pack` (mochila), `skirt`, `cape`, `slim`, `pencil`, `clip`, `skin`.

El protagonista lleva el color más vivo y nadie más lo repite.

## Decorados y luces

| Decorado | Dónde colocar | Notas |
|---|---|---|
| `classroom` 9×8 m | pupitres x −2,5 / −0,15 / 2,2, z de la silla −0,2 / 1,35 / 2,9; profesor `[-.3, -3.1]` | pizarra en −z, ventanas en −x |
| `corridor` 30 m | a lo largo de −z, x −1,3..1,3 | taquillas a la izquierda, sol a la derecha |
| `street` | acera z −6..−2,6; calzada z −2,6..3,4; banco sentado `[.75 / 1.75, -4.72]` | tiendas al fondo |
| `streetNight` | igual | farolas y escaparates encendidos |
| `country` | carretera z −3..1; campo detrás | cielo grande |
| `bedroom`, `bedroomNight` 5×4,6 m | centro `[-.3, .3]`; cama a la derecha | ventana en −x |
| `kitchen` 5,6×4,8 m | mesa redonda `[.1, .75]`; taburetes `[-.75, .75]` y `[.95, .8]` (`sit: .5`); de pie junto a la encimera z −1,3 | ventana sobre el fregadero, nevera a la derecha |
| `office` 9×7 m | escritorio `[0, -1.7]`; de pie delante z ≥ −0,6 | ventanal a la ciudad de noche |

Luces: `morning`, `day`, `golden`, `goldenIn` (interior), `sunset`, `night`, `indoorNight`. El cielo cambia con la luz. `render.mjs S/examples/decorados sheet <carpeta de salida>` los enseña todos.

### Añadir un decorado

En `engine/src/sets.js`, dentro de `SETS`:

Ejemplo mínimo (el `kitchen` incluido es la versión terminada: copiarlo como modelo):

```js
bano: { light: 'morning', floor: (x, z) => 0, lamps: [], build(r) {
  room(r, 5, 4.4, 2.7, '#f0d9a8', M('#fff', { map: TEX.tiles('#f4ead2', '#d98a5a', 4), rep: [2, 2], rough: .4 }), { wains: '#5fa89a', holes: { left: [[0, 1.6, 1.4, 1.3]] } });
  P.window(r, -2.52, 1.6, 0, Math.PI / 2, 1.4, 1.3);
  box(r, 2.6, .9, .6, '#4a9a8a', .6, .45, -1.85, .03);          // mueble: ancho, alto, fondo, color, x, y, z, redondeo
  const o = group(r, -8, -3, 0, Math.PI / 2); town(o, { z: -3 }); sky(r, 'day', 3);   // lo que se ve por la ventana
} },
```

- Piezas: `box`, `cyl`, `ball`, `plane`, `rod`, `lathe`, `extrude`, `group`. Objetos hechos (`P`): desk, chair, lockers, door, window, curtain, board, poster, cabinet, plant, lamp, bed, sofa, shelf, books, notebook, leaves, tree, cypress, bush, hedge, grass, facade, car, streetlamp, bench, fence, bulbs. Texturas (`TEX`): wood, tiles, brick, asphalt, paving, grass, stripes, wallpaper, plaster.
- Regla de acabado: tres capas (algo cerca, el sitio, algo lejos por una ventana o puerta), 15 objetos o más, cantos redondeados, 4–5 colores cálidos y uno frío, el sol entrando por un lado.
- Nada de contornos ni texto diminuto en el fondo.
- Probarlo con dos o tres `stills` desde lados opuestos antes de escribir la escena.

## Encima de la imagen (`G.O` en `over`)

`label`, `pill(c, texto, t, {x, y, size, bg})`, `counter(c, desde, hasta, t, {x, y, size, unit})`, `dim(c, a)`, `phone(c, (q, w, h) => {...}, {x, y, h, rot, sleeve})`, `hand(c, x, y, tamaño, ángulo, gesto)`, `sticker(c, q => {...}, t, {x, y, s})`, `mark(c, '!', x, y, t)`, `burst`, `speed`, `dust`, `rays`, `fade`.

Infografía: `dim(c)` y encima `sticker` y `counter`. Móvil en primer plano: decorado con `blur: 22, focus: .6`, sin personajes, y `phone`.

## Sonido

Efectos: pop, ding, drip, tick, click, fwip, whoosh, thud, boom, rain, thunder, steps, boing, riser, shimmer, door, crack, heart, scratch, phone. `python engine/audio.py <proy> test` los comprueba. Uno nuevo se añade en `SFX` de `engine/audio.py`.

Voces de Kokoro en español: `ef_dora`, `em_alex`, `em_santa`, con `+n` / `-n` semitonos.

### Voz propia

1. `node S/engine/make.mjs <proy> voice` una vez: crea `audio/takes.txt` con la lista numerada de frases.
2. Grabar cada frase y guardarla como `audio/takes/00.wav`, `01.wav`... y borrar el `.wav.txt` del mismo número.
3. `node S/engine/make.mjs <proy>`: usa esas grabaciones y recoloca los cortes solos.

Música propia: mezclarla sobre `audio/mix.wav` y ejecutar `make.mjs <proy> mux`.
