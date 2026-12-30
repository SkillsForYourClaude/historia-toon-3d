# Historia toon 3D · skill para Claude Code

Escribe una idea y Claude te hace un vídeo animado completo: guion, personajes, decorados, voces, música, efectos y el MP4 final en 1080p.

![Demo animada](img/demo.gif)

```
/historia-toon-3d ¿y si cada vez que mientes, lloviera solo encima de ti?
```

- Personajes 2D con contorno dentro de un mundo 3D con sol, sombras y desenfoque.
- Un plano nuevo cada 1,2 segundos, narrador en segunda persona y humor seco.
- Formato horizontal 16:9, para YouTube.
- Se crea en tu ordenador, con código. No usa IA de imagen ni de vídeo, ni claves de pago.

![Nueve planos de la demo](img/planos.jpg)

## Qué necesitas

- **[Claude Code](https://claude.com/claude-code)** (aplicación de escritorio o terminal). No funciona en el chat web de claude.ai, porque necesita tu ordenador para dibujar el vídeo.
- **Windows 10 u 11**, con tarjeta gráfica recomendada y 8 GB de memoria o más. En Mac y Linux debería funcionar, pero no está probado.
- Unos **3 GB libres** en el disco.
- **Node.js 18+**, **Python 3.10+** y **ffmpeg**. Si no los tienes, el paso 1 los instala.

## Instalación en Windows

**1. Instala los programas que falten.** Abre PowerShell y copia estas líneas, una a una. Si ya tienes alguno, sáltatelo.

```powershell
winget install -e --id OpenJS.NodeJS.LTS
winget install -e --id Python.Python.3.12
winget install -e --id Gyan.FFmpeg
```

**2. Descarga el zip:** [historia-toon-3d.zip](https://github.com/SkillsForYourClaude/historia-toon-3d/releases/latest/download/historia-toon-3d.zip)

**3. Descomprímelo entero:** clic derecho sobre el zip → *Extraer todo*.

**4. Haz doble clic en `INSTALAR.bat`.** Copia la skill en su sitio, descarga el navegador, las voces y los modelos, y al final hace una prueba. La primera vez tarda entre 5 y 20 minutos, según tu conexión. Si Windows muestra un aviso azul, es porque el archivo no está firmado: puedes abrirlo antes con el Bloc de notas para ver lo que hace, y continuar con *Más información → Ejecutar de todas formas*.

**5. Cuando ponga `LISTO`, cierra y vuelve a abrir Claude Code.**

## Instalación en Mac o Linux (sin probar)

```bash
# Mac:    brew install node python ffmpeg
# Ubuntu: sudo apt install python3 python3-venv ffmpeg   (y Node.js 18+ desde nodejs.org)
bash instalar.sh
```

## Cómo se usa

Abre Claude Code en la carpeta donde quieras guardar el vídeo y escribe:

```
/historia-toon-3d ¿y si no pudieras dormir nunca más?
```

Cuanto más concreto seas, mejor. Ejemplos:

- `/historia-toon-3d ¿y si fueras invisible un día? 1 minuto, ambientado en un instituto`
- `/historia-toon-3d todos creen que ganar la lotería es una suerte. 3 minutos, final triste`
- `/historia-toon-3d usa este guion: ...`

Claude te enseña el guion (en vídeos de más de 2 minutos) y las imágenes de los planos, y al final entrega el MP4. Puedes pedir cambios con palabras normales: «cambia el pelo de Ana», «el plano 12 más cerca», «música más tensa».

**Cuánto tarda:** 31 segundos de vídeo a 1080p necesitaron unos 2 minutos y medio de proceso en un PC con una RX 580 de 2017. A eso se suma el tiempo que Claude dedica a escribir y revisar. Empieza por un vídeo de 30–60 segundos; con vídeos de 20 minutos no se ha probado todavía.

## Consejos

- **Voces:** son sintéticas. En español hay tres, y se varían cambiando el tono. Para un resultado mejor, graba tú las frases: dile a Claude «quiero usar mi voz» y los cortes se ajustan solos.
- **Decorados:** vienen clase, pasillo, calle de día y de noche, campo, dormitorio de día y de noche, cocina y despacho. Si tu historia pasa en otro sitio, pídeselo a Claude: la skill explica cómo crearlo.
- **Haz historias propias.** La skill enseña un estilo. No la uses para copiar personajes, guiones o nombres de otros canales.

## Si algo falla

| Problema | Solución |
|---|---|
| `Falta instalar: ...` | Instala lo que indica, **cierra la ventana**, abre otra y ejecuta `INSTALAR.bat` de nuevo |
| Se corta una descarga | Vuelve a ejecutar `INSTALAR.bat`: conserva lo ya descargado |
| Claude no conoce `/historia-toon-3d` | Cierra y abre Claude Code. Comprueba que existe `C:\Users\TU_USUARIO\.claude\skills\historia-toon-3d\SKILL.md` |
| Va muy lento | Actualiza el controlador de la tarjeta gráfica y cierra juegos y navegadores |
| Se queda sin memoria | Dile a Claude: «usa WORKERS=1» |
| Otro error | Ejecuta `INSTALAR.bat` otra vez y abre un [issue](https://github.com/SkillsForYourClaude/historia-toon-3d/issues) con el texto del error |

**Actualizar:** descarga el zip nuevo y ejecuta `INSTALAR.bat`. La versión anterior se guarda en `.claude\historia-toon-3d-copias`.

**Desinstalar:** borra `C:\Users\TU_USUARIO\.claude\skills\historia-toon-3d`. Las descargas grandes están en `.claude\kit`; bórrala solo si ninguna otra skill la usa.

## English, in short

A Claude Code skill that turns an idea into a finished 16:9 animated story video: 2D outlined characters in a painted 3D world, fast cuts, local text-to-speech, synthesised music and effects. Install Node.js 18+, Python 3.10+ and ffmpeg, unzip the release, run `INSTALAR.bat` (Windows) or `bash instalar.sh` (Mac/Linux, untested), restart Claude Code and type `/historia-toon-3d what if you could never sleep again? in English`. The skill's own docs are in Spanish; Claude reads them fine.

## Licencia

[MIT](LICENSE): puedes usarla, modificarla y compartirla. Los componentes de otros autores están en [CREDITOS.md](CREDITOS.md). La licencia no pone condiciones a los vídeos que hagas.
