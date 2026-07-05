// Obtenemos el canvas y el contexto 2D para poder dibujar.
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// El laberinto está formado por celdas de 40x40 píxeles.
const TAM_CELDA = 40;
const COLS = canvas.width / TAM_CELDA; // 20
const FILAS = canvas.height / TAM_CELDA; // 15

// Mapa simple:
// 1 = pared, el jugador no puede pasar.
// 0 = camino, el jugador sí puede pasar.
const mapa = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1],
    [1,0,1,0,1,0,1,1,1,0,1,0,1,1,1,1,1,1,0,1],
    [1,0,1,0,0,0,0,0,1,0,0,0,1,0,0,0,0,1,0,1],
    [1,0,1,1,1,1,1,0,1,1,1,0,1,0,1,1,0,1,0,1],
    [1,0,0,0,0,0,1,0,0,0,1,0,1,0,1,0,0,0,0,1],
    [1,1,1,1,1,0,1,1,1,0,1,1,1,0,1,1,1,1,0,1],
    [1,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,0,1],
    [1,0,1,0,1,1,1,1,1,1,1,0,1,1,1,1,0,1,0,1],
    [1,0,1,0,0,0,0,0,0,0,1,0,1,0,0,0,0,1,0,1],
    [1,0,1,1,1,1,1,1,1,0,1,0,1,0,1,1,1,1,0,1],
    [1,0,0,0,0,0,0,0,1,0,1,0,0,0,1,0,0,0,0,1],
    [1,1,1,1,1,1,1,0,1,0,1,1,1,1,1,0,1,1,1,1],
    [1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

// En este juego usamos coordenadas de celda: c = columna, f = fila.
let jugador = { c: 1, f: 1, color: "#38bdf8" }; // Columna y Fila (empieza en 1,1)
let llave = { c: 18, f: 1, recogida: false, color: "#facc15" };
let puerta = { c: 18, f: 13, abierta: false, color: "#22c55e", cerradaColor: "#166534" };

// Cada enemigo tiene posición y dirección.
// dirC mueve en columnas y dirF mueve en filas.
let enemigos = [
    { c: 8, f: 3, dirC: 1, dirF: 0, moviendo: 0 },
    { c: 1, f: 11, dirC: 1, dirF: 0, moviendo: 0 },
    { c: 15, f: 9, dirC: -1, dirF: 0, moviendo: 0 }
];

let estadoJuego = "JUGANDO";

// El jugador se mueve una celda cada vez que pulsa una flecha.
window.addEventListener("keydown", (e) => {
    if (estadoJuego !== "JUGANDO") return;

    // Primero calculamos una posición candidata.
    // Solo se aplicará si la celda es válida.
    let nuevaC = jugador.c;
    let nuevaF = jugador.f;

    if (e.key === "ArrowUp") nuevaF--;
    if (e.key === "ArrowDown") nuevaF++;
    if (e.key === "ArrowLeft") nuevaC--;
    if (e.key === "ArrowRight") nuevaC++;

    // Comprobar colisión con el mapa.
    // Si la celda es camino, se permite mover.
    if (mapa[nuevaF][nuevaC] === 0 || (nuevaF === puerta.f && nuevaC === puerta.c && puerta.abierta)) {
        jugador.c = nuevaC;
        jugador.f = nuevaF;
    }

    // Comprobar si choca con la puerta cerrada.
    // Solo se abre si el jugador ya recogió la llave.
    if (nuevaF === puerta.f && nuevaC === puerta.c && !puerta.abierta) {
        if (llave.recogida) {
            puerta.abierta = true;
            jugador.c = nuevaC;
            jugador.f = nuevaF;
        }
    }

    // Comprobar si recoge la llave
    if (jugador.c === llave.c && jugador.f === llave.f && !llave.recogida) {
        llave.recogida = true;
    }

    // Comprobar victoria
    if (jugador.c === puerta.c && jugador.f === puerta.f && puerta.abierta) {
        estadoJuego = "VICTORIA";
    }
});

let frames = 0;

// Mueve todos los enemigos una celda en su dirección actual.
function moverEnemigos() {
    for (let e of enemigos) {
        let sigC = e.c + e.dirC;
        let sigF = e.f + e.dirF;
        
        // Si choca con pared, cambia dirección.
        if (mapa[sigF][sigC] === 1) {
            e.dirC *= -1;
            e.dirF *= -1;
        } else {
            e.c = sigC;
            e.f = sigF;
        }

        // Comprobar colisión con jugador
        if (e.c === jugador.c && e.f === jugador.f) {
            estadoJuego = "GAMEOVER";
        }
    }
}

// Actualiza la lógica del juego.
function actualizar() {
    if (estadoJuego !== "JUGANDO") return;
    frames++;
    // Los enemigos no se mueven en cada frame para que el juego sea jugable.
    if (frames % 20 === 0) { // Velocidad de enemigos
        moverEnemigos();
    }
}

// Dibuja mapa, objetos, enemigos, jugador y mensajes.
function dibujar() {
    // Limpiar el canvas antes de redibujar.
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Dibujar mapa
    for (let f = 0; f < FILAS; f++) {
        for (let c = 0; c < COLS; c++) {
            if (mapa[f][c] === 1) {
                ctx.fillStyle = "#4338ca"; // Paredes
                ctx.fillRect(c * TAM_CELDA, f * TAM_CELDA, TAM_CELDA, TAM_CELDA);
            }
        }
    }

    // Dibujar llave
    if (!llave.recogida) {
        ctx.fillStyle = llave.color;
        ctx.beginPath();
        ctx.arc(llave.c * TAM_CELDA + TAM_CELDA/2, llave.f * TAM_CELDA + TAM_CELDA/2, 10, 0, Math.PI*2);
        ctx.fill();
    }

    // Dibujar puerta
    ctx.fillStyle = puerta.abierta ? puerta.color : puerta.cerradaColor;
    ctx.fillRect(puerta.c * TAM_CELDA, puerta.f * TAM_CELDA, TAM_CELDA, TAM_CELDA);

    // Dibujar enemigos
    ctx.fillStyle = "#ef4444";
    for (let e of enemigos) {
        ctx.beginPath();
        ctx.arc(e.c * TAM_CELDA + TAM_CELDA/2, e.f * TAM_CELDA + TAM_CELDA/2, 15, 0, Math.PI*2);
        ctx.fill();
    }

    // Dibujar jugador
    ctx.fillStyle = jugador.color;
    ctx.fillRect(jugador.c * TAM_CELDA + 5, jugador.f * TAM_CELDA + 5, TAM_CELDA - 10, TAM_CELDA - 10);

    // Textos de estado.
    if (llave.recogida && estadoJuego === "JUGANDO") {
        ctx.fillStyle = "white";
        ctx.font = "20px Arial";
        ctx.fillText("¡Tienes la llave! Ve a la puerta verde.", 20, 30);
    }

    if (estadoJuego === "GAMEOVER") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "red";
        ctx.font = "50px Arial";
        ctx.textAlign = "center";
        ctx.fillText("¡PILLADO!", canvas.width/2, canvas.height/2);
    } else if (estadoJuego === "VICTORIA") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "green";
        ctx.font = "50px Arial";
        ctx.textAlign = "center";
        ctx.fillText("¡ESCAPASTE!", canvas.width/2, canvas.height/2);
    }
}

// Bucle principal. requestAnimationFrame llama a gameLoop muchas veces por segundo.
function gameLoop() {
    actualizar();
    dibujar();
    requestAnimationFrame(gameLoop);
}

gameLoop();
