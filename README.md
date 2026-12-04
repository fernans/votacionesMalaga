# votacionesMalaga

An electronic voting system designed for the assembly hall of the *Diputación de Málaga*. It is a small client/server application built with Node.js (Express + WebSockets) and packaged as a Windows desktop/kiosk app using Nw.js. Tablets identify themselves by seat position, users log in with a DNI and PIN, and a chairperson controls the session through the stages *waiting → voting → end → results*. Votes are counted in real time and persisted to text logs.

> **This project is shared ONLY for educational purposes. Its use, direct or derived, for professional or economic purposes is not permitted.**

For security reasons, some parts of the project may have been edited or removed. Credentials, PIN hashes, private paths and embedded document author metadata have been masked as `XXX-XXX-XXX (type)`.

## Requirements / How to run

- **OS:** Windows (the batch scripts and the bundled Nw.js binaries target Windows).
- **Runtime:** Node.js + npm. Dependencies: `express ^4.13.4` and `nodejs-websocket ^1.5.0` (declared in `dev/package.json`).
- **Desktop runtime:** Nw.js 0.12.3 (bundled under `dev/` and `laucher/bin/`).
- **Ports:** the server uses HTTP on port `80` and WebSocket on port `81`; both must be free.
- **Permissions:** run as Administrator if you want the clock-sync feature (`date`/`time`) to work.

Server (development folder):

```bat
cd dev
npm install
npm start
```

Then open `http://localhost` in a browser. Append `?visor` to open the results viewer (`http://localhost/?visor`).

Launcher (Nw.js shell):

```bat
cd laucher
run.bat
```

Rebuild the launcher package with `laucher\build.bat` and export it with `laucher\export.bat`.

## Repository contents

Build/distribution outputs, runtime logs and backups are intentionally not published: `release/`, `release32/`, `laucher/release/`, `laucher/buildTools/`, `laucher/app.nw`, `dev/output/`, `laucher/data/`, `node_modules/`, and the `*.rar` / `*.zip` / `*.7z` archives. See `.gitignore` for the full list. Reinstall Node dependencies with `npm install` inside `dev/`.

No single file in the published tree exceeds 100 MB, so no external multimedia/asset ZIP release was required.

## Disclaimer

This software is provided "as is", without any warranty of any kind, express or implied, including but not limited to the warranties of merchantability, fitness for a particular purpose and non-infringement. No liability is accepted for any errors or damages resulting from its use.

**AI training**: the use of the content of this repository (code, assets, documentation) to train or fine-tune machine learning models or AI systems is expressly **not permitted**. All of the repository is licensed under CC-BY-NC-4.0 (see the `LICENSE` file).

---

# votacionesMalaga

Sistema de votación electrónica diseñado para el salón de plenos de la *Diputación de Málaga*. Es una pequeña aplicación cliente/servidor construida con Node.js (Express + WebSockets) y empaquetada como aplicación de escritorio/quiosco para Windows mediante Nw.js. Las tablets se identifican por la posición del asiento, los usuarios inician sesión con DNI y PIN, y la presidencia controla la sesión a través de las fases *espera → votación → fin → resultados*. Los votos se contabilizan en tiempo real y se guardan en registros de texto.

> **Este proyecto se comparte SOLO con valor educativo. No está permitido su uso (directo o derivado) para fines profesionales o económicos.**

Por motivos de seguridad, es posible que algunas partes del proyecto se encuentren editadas o eliminadas. Las credenciales, los hashes de PIN, las rutas privadas y los metadatos de autor incrustados en documentos se han enmascarado como `XXX-XXX-XXX (type)`.

## Requisitos / Cómo ejecutar

- **Sistema operativo:** Windows (los scripts por lotes y los binarios de Nw.js incluidos están orientados a Windows).
- **Entorno de ejecución:** Node.js + npm. Dependencias: `express ^4.13.4` y `nodejs-websocket ^1.5.0` (declaradas en `dev/package.json`).
- **Entorno de escritorio:** Nw.js 0.12.3 (incluido en `dev/` y `laucher/bin/`).
- **Puertos:** el servidor usa HTTP en el puerto `80` y WebSocket en el puerto `81`; ambos deben estar libres.
- **Permisos:** ejecutar como Administrador si se desea que funcione la sincronización del reloj (`date`/`time`).

Servidor (carpeta de desarrollo):

```bat
cd dev
npm install
npm start
```

Después, abrir `http://localhost` en un navegador. Añadir `?visor` para abrir el visor de resultados (`http://localhost/?visor`).

Lanzador (shell de Nw.js):

```bat
cd laucher
run.bat
```

Reconstruir el paquete del lanzador con `laucher\build.bat` y exportarlo con `laucher\export.bat`.

## Contenido del repositorio

Los resultados de compilación/distribución, los registros de ejecución y las copias de seguridad no se publican de forma intencionada: `release/`, `release32/`, `laucher/release/`, `laucher/buildTools/`, `laucher/app.nw`, `dev/output/`, `laucher/data/`, `node_modules/`, y los archivos `*.rar` / `*.zip` / `*.7z`. Consultar `.gitignore` para la lista completa. Reinstalar las dependencias de Node con `npm install` dentro de `dev/`.

Ningún archivo individual del árbol publicado supera los 100 MB, por lo que no fue necesario ningún ZIP externo de recursos multimedia.

## Aviso

Este software se proporciona "tal cual", sin ningún tipo de garantía, expresa o implícita, incluidas, entre otras, las garantías de comerciabilidad, idoneidad para un fin concreto y no infracción. No se acepta ningún tipo de responsabilidad por los errores o daños que puedan derivarse de su uso.

**Entrenamiento de IA**: no se permite expresamente el uso del contenido de este repositorio (código, recursos, documentación) para entrenar o ajustar (*fine-tune*) modelos de aprendizaje automático o sistemas de IA. Todo el repositorio se publica con licencia CC-BY-NC-4.0 (ver el archivo `LICENSE`).
