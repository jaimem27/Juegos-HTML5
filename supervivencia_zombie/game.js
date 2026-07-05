// Canvas y contexto 2D: todo el juego se dibuja aquí.
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Constantes y teclas que vamos a usar durante la partida.
const MAX_VIDAS = 3;
const teclas = {
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false,
    w: false,
    a: false,
    s: false,
    d: false,
    W: false,
    A: false,
    S: false,
    D: false
};

// Variables de estado. Cambian mientras el juego está funcionando.
let estadoJuego = "JUGANDO";
let puntuacion = 0;
let tiempoSupervivencia = 0; // También es la puntuación: 1 punto por segundo vivo.
let frames = 0; // Contador de frames. Aproximadamente 60 frames = 1 segundo.
let zombies = []; // Array donde guardamos todos los zombies activos.
let botiquines = []; // Array de objetos de curación.
let mejorPuntuacion = leerRecord();

// Datos del jugador: posición, tamaño, velocidad y vidas.
const jugador = {
    x: 385,
    y: 285,
    ancho: 30,
    alto: 30,
    velocidad: 5,
    vidas: MAX_VIDAS,
    color: "#38bdf8",
    invulnerable: 0
};

// Guardamos las teclas pulsadas. Esto permite movimiento continuo.
window.addEventListener("keydown", (e) => {
    if (teclas.hasOwnProperty(e.key)) {
        teclas[e.key] = true;
        e.preventDefault();
    }

    if (e.key === "Enter" && estadoJuego === "GAMEOVER") {
        reiniciarJuego();
    }
});

// Al soltar una tecla, deja de estar activa.
window.addEventListener("keyup", (e) => {
    if (teclas.hasOwnProperty(e.key)) {
        teclas[e.key] = false;
        e.preventDefault();
    }
});

// Si la ventana pierde el foco, limpiamos las teclas para que ninguna quede "atascada".
window.addEventListener("blur", () => {
    for (let tecla in teclas) {
        teclas[tecla] = false;
    }
});

// Lee el récord guardado en el navegador.
// try/catch evita que el juego se rompa si localStorage no está disponible.
function leerRecord() {
    try {
        const valor = localStorage.getItem("supervivenciaZombieRecord");
        return valor ? Number(valor) : 0;
    } catch (error) {
        return 0;
    }
}

// Guarda el récord si la puntuación actual es mejor.
function guardarRecord() {
    if (puntuacion > mejorPuntuacion) {
        mejorPuntuacion = puntuacion;

        try {
            localStorage.setItem("supervivenciaZombieRecord", mejorPuntuacion);
        } catch (error) {
            // El juego puede continuar aunque el navegador no permita guardar.
        }
    }
}

// Devuelve true si cualquiera de las tres teclas indicadas está pulsada.
function teclaPulsada(tecla1, tecla2, tecla3) {
    return teclas[tecla1] || teclas[tecla2] || teclas[tecla3];
}

// Limita un número entre un mínimo y un máximo.
// Sirve para que el jugador no salga del canvas.
function limitar(valor, minimo, maximo) {
    return Math.max(minimo, Math.min(maximo, valor));
}

// Colisión simple entre dos rectángulos.
function colisionRectangulos(a, b) {
    return (
        a.x < b.x + b.ancho &&
        a.x + a.ancho > b.x &&
        a.y < b.y + b.alto &&
        a.y + a.alto > b.y
    );
}

// Calcula cuántos zombies puede haber como máximo según el tiempo sobrevivido.
function cantidadMaximaZombies() {
    const oleada = Math.floor(tiempoSupervivencia / 10);
    return Math.min(2 + oleada * 2, 18);
}

// Reinicia todas las variables importantes para empezar una partida nueva.
function reiniciarJuego() {
    estadoJuego = "JUGANDO";
    puntuacion = 0;
    tiempoSupervivencia = 0;
    frames = 0;
    zombies = [];
    botiquines = [];

    jugador.x = 385;
    jugador.y = 285;
    jugador.vidas = MAX_VIDAS;
    jugador.invulnerable = 0;

    for (let i = 0; i < 2; i++) {
        generarZombie();
    }
}

// Crea un zombie en uno de los bordes del mapa.
function generarZombie() {
    const lado = Math.floor(Math.random() * 4); // 0 izquierda, 1 derecha, 2 arriba, 3 abajo.
    const oleada = Math.floor(tiempoSupervivencia / 10); // Cada 10 segundos sube la oleada.
    const esRapido = oleada >= 2 && Math.random() < 0.25;
    const tamano = esRapido ? 24 : 32;
    const margen = 40;

    let x;
    let y;

    if (lado === 0) {
        x = -margen;
        y = Math.random() * (canvas.height - tamano);
    } else if (lado === 1) {
        x = canvas.width + margen;
        y = Math.random() * (canvas.height - tamano);
    } else if (lado === 2) {
        x = Math.random() * (canvas.width - tamano);
        y = -margen;
    } else {
        x = Math.random() * (canvas.width - tamano);
        y = canvas.height + margen;
    }

    zombies.push({
        x: x,
        y: y,
        ancho: tamano,
        alto: tamano,
        velocidad: (esRapido ? 2.15 : 1.25) + oleada * 0.16,
        color: esRapido ? "#fb7185" : "#ef4444",
        tipo: esRapido ? "rapido" : "normal"
    });
}

// Genera un botiquín solo si el jugador no está ya al máximo de vidas.
function generarBotiquin() {
    if (jugador.vidas >= MAX_VIDAS || botiquines.length > 0) return;

    botiquines.push({
        x: 30 + Math.random() * (canvas.width - 60),
        y: 50 + Math.random() * (canvas.height - 100),
        ancho: 24,
        alto: 24,
        color: "#22c55e"
    });
}

// Mueve al jugador leyendo las teclas.
function moverJugador() {
    let dirX = 0;
    let dirY = 0;

    if (teclaPulsada("ArrowLeft", "a", "A")) dirX--;
    if (teclaPulsada("ArrowRight", "d", "D")) dirX++;
    if (teclaPulsada("ArrowUp", "w", "W")) dirY--;
    if (teclaPulsada("ArrowDown", "s", "S")) dirY++;

    // Si se mueve en diagonal, reducimos la velocidad para que no vaya más rápido.
    if (dirX !== 0 && dirY !== 0) {
        dirX *= 0.707;
        dirY *= 0.707;
    }

    jugador.x = limitar(jugador.x + dirX * jugador.velocidad, 0, canvas.width - jugador.ancho);
    jugador.y = limitar(jugador.y + dirY * jugador.velocidad, 0, canvas.height - jugador.alto);

    if (jugador.invulnerable > 0) {
        jugador.invulnerable--;
    }
}

// Los zombies persiguen al jugador usando un vector dirección.
function moverZombies() {
    const centroJugadorX = jugador.x + jugador.ancho / 2;
    const centroJugadorY = jugador.y + jugador.alto / 2;

    for (let zombie of zombies) {
        const centroZombieX = zombie.x + zombie.ancho / 2;
        const centroZombieY = zombie.y + zombie.alto / 2;
        const dx = centroJugadorX - centroZombieX;
        const dy = centroJugadorY - centroZombieY;
        const distancia = Math.hypot(dx, dy) || 1; // Evita dividir entre 0.

        // Normalizamos dx/dy y multiplicamos por la velocidad del zombie.
        zombie.x += (dx / distancia) * zombie.velocidad;
        zombie.y += (dy / distancia) * zombie.velocidad;
    }
}

// Comprueba si un zombie toca al jugador y le quita vida.
function comprobarColisionesZombies() {
    if (jugador.invulnerable > 0) return;

    for (let zombie of zombies) {
        if (colisionRectangulos(jugador, zombie)) {
            jugador.vidas--;
            jugador.invulnerable = 90;

            // Empujamos el zombie para que no quite todas las vidas en el mismo instante.
            const dx = zombie.x + zombie.ancho / 2 - (jugador.x + jugador.ancho / 2);
            const dy = zombie.y + zombie.alto / 2 - (jugador.y + jugador.alto / 2);
            const distancia = Math.hypot(dx, dy) || 1;

            zombie.x += (dx / distancia) * 85;
            zombie.y += (dy / distancia) * 85;

            if (jugador.vidas <= 0) {
                estadoJuego = "GAMEOVER";
                guardarRecord();
            }

            return;
        }
    }
}

// Comprueba si el jugador recoge un botiquín.
function comprobarColisionesBotiquines() {
    // Recorremos hacia atrás porque podemos borrar botiquines con splice().
    for (let i = botiquines.length - 1; i >= 0; i--) {
        if (colisionRectangulos(jugador, botiquines[i])) {
            jugador.vidas = Math.min(MAX_VIDAS, jugador.vidas + 1);
            botiquines.splice(i, 1);
        }
    }
}

// Controla tiempo, puntuación, aparición de zombies y botiquines.
function actualizarPuntuacion() {
    frames++;

    if (frames % 60 === 0) {
        tiempoSupervivencia++;
        puntuacion = tiempoSupervivencia;

        if (tiempoSupervivencia % 10 === 0) {
            while (zombies.length < cantidadMaximaZombies()) {
                generarZombie();
            }
        }
    }

    if (frames % 120 === 0 && zombies.length < cantidadMaximaZombies()) {
        generarZombie();
    }

    if (frames % 900 === 0) {
        generarBotiquin();
    }
}

// Actualiza la lógica completa de un frame.
function actualizar() {
    if (estadoJuego !== "JUGANDO") return;

    actualizarPuntuacion();
    moverJugador();
    moverZombies();
    comprobarColisionesZombies();
    comprobarColisionesBotiquines();
}

// Dibuja un fondo sencillo con cuadrícula.
function dibujarFondo() {
    ctx.fillStyle = "#292524";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "#3f3a35";
    ctx.lineWidth = 1;

    for (let x = 0; x < canvas.width; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (let y = 0; y < canvas.height; y += 50) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
}

// Dibuja al jugador. Parpadea cuando está invulnerable.
function dibujarJugador() {
    if (jugador.invulnerable > 0 && Math.floor(jugador.invulnerable / 8) % 2 === 0) {
        return;
    }

    ctx.fillStyle = jugador.color;
    ctx.fillRect(jugador.x, jugador.y, jugador.ancho, jugador.alto);

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(jugador.x + 7, jugador.y + 8, 5, 5);
    ctx.fillRect(jugador.x + 18, jugador.y + 8, 5, 5);
}

// Dibuja todos los zombies activos.
function dibujarZombies() {
    for (let zombie of zombies) {
        ctx.fillStyle = zombie.color;
        ctx.fillRect(zombie.x, zombie.y, zombie.ancho, zombie.alto);

        ctx.fillStyle = "#111827";
        ctx.fillRect(zombie.x + zombie.ancho * 0.25, zombie.y + zombie.alto * 0.3, 4, 4);
        ctx.fillRect(zombie.x + zombie.ancho * 0.62, zombie.y + zombie.alto * 0.3, 4, 4);
    }
}

// Dibuja los botiquines con una cruz blanca.
function dibujarBotiquines() {
    for (let botiquin of botiquines) {
        ctx.fillStyle = botiquin.color;
        ctx.fillRect(botiquin.x, botiquin.y, botiquin.ancho, botiquin.alto);

        ctx.fillStyle = "white";
        ctx.fillRect(botiquin.x + 10, botiquin.y + 4, 4, 16);
        ctx.fillRect(botiquin.x + 4, botiquin.y + 10, 16, 4);
    }
}

// Dibuja la información de la partida.
function dibujarHUD() {
    ctx.textAlign = "left";
    ctx.fillStyle = "white";
    ctx.font = "20px Arial";
    ctx.fillText("Tiempo: " + tiempoSupervivencia, 20, 30);
    ctx.fillText("Vidas: " + jugador.vidas, 20, 58);

    ctx.textAlign = "right";
    ctx.fillText("Zombies: " + zombies.length, canvas.width - 20, 30);
    ctx.fillText("Record: " + mejorPuntuacion, canvas.width - 20, 58);
}

// Pantalla que aparece al perder todas las vidas.
function dibujarPantallaFinal() {
    if (estadoJuego !== "GAMEOVER") return;

    ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";
    ctx.fillStyle = "#ef4444";
    ctx.font = "52px Arial";
    ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2 - 45);

    ctx.fillStyle = "white";
    ctx.font = "26px Arial";
    ctx.fillText("Sobreviviste " + puntuacion + " segundos", canvas.width / 2, canvas.height / 2 + 5);

    ctx.font = "20px Arial";
    ctx.fillText("Pulsa Enter para volver a jugar", canvas.width / 2, canvas.height / 2 + 45);
}

// Dibuja todos los elementos en el orden correcto.
function dibujar() {
    dibujarFondo();
    dibujarBotiquines();
    dibujarZombies();
    dibujarJugador();
    dibujarHUD();
    dibujarPantallaFinal();
}

// Bucle principal del juego.
function gameLoop() {
    actualizar();
    dibujar();
    requestAnimationFrame(gameLoop);
}

// Arrancamos la primera partida y después el bucle.
reiniciarJuego();
gameLoop();
