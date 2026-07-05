// Canvas y contexto 2D para dibujar la carrera.
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Teclas usadas para moverse a izquierda y derecha.
const teclas = {
    ArrowLeft: false,
    ArrowRight: false,
    a: false,
    d: false,
    A: false,
    D: false
};

// Estado general de la partida.
let estadoJuego = "JUGANDO";
let puntuacion = 0;
let distancia = 0; // Sube con el tiempo y representa lo lejos que ha llegado el jugador.
let frames = 0; // Contador para medir segundos y generar obstáculos.
let dificultad = 0;
let obstaculos = []; // Array de obstáculos activos.
let mejorPuntuacion = leerRecord();

// Datos del jugador/coche.
const jugador = {
    x: 378,
    y: 515,
    ancho: 44,
    alto: 58,
    velocidad: 7,
    vidas: 3,
    color: "#22d3ee",
    invulnerable: 0
};

// Guardamos cuándo se pulsa una tecla.
window.addEventListener("keydown", (e) => {
    if (teclas.hasOwnProperty(e.key)) {
        teclas[e.key] = true;
        e.preventDefault();
    }

    if (e.key === "Enter" && estadoJuego === "GAMEOVER") {
        reiniciarJuego();
    }
});

// Guardamos cuándo se suelta una tecla.
window.addEventListener("keyup", (e) => {
    if (teclas.hasOwnProperty(e.key)) {
        teclas[e.key] = false;
        e.preventDefault();
    }
});

// Si la ventana pierde el foco, limpiamos el estado de teclas.
window.addEventListener("blur", () => {
    for (let tecla in teclas) {
        teclas[tecla] = false;
    }
});

// Lee el récord desde localStorage.
function leerRecord() {
    try {
        const valor = localStorage.getItem("carreraObstaculosRecord");
        return valor ? Number(valor) : 0;
    } catch (error) {
        return 0;
    }
}

// Guarda el récord si esta partida es mejor.
function guardarRecord() {
    if (puntuacion > mejorPuntuacion) {
        mejorPuntuacion = puntuacion;

        try {
            localStorage.setItem("carreraObstaculosRecord", mejorPuntuacion);
        } catch (error) {
            // El juego puede continuar aunque el navegador no permita guardar.
        }
    }
}

// Mantiene un número dentro de un rango.
function limitar(valor, minimo, maximo) {
    return Math.max(minimo, Math.min(maximo, valor));
}

// Comprueba colisión entre dos rectángulos.
function colisionRectangulos(a, b) {
    return (
        a.x < b.x + b.ancho &&
        a.x + a.ancho > b.x &&
        a.y < b.y + b.alto &&
        a.y + a.alto > b.y
    );
}

// Cuanto mayor es la dificultad, menor es el intervalo entre obstáculos.
function intervaloGeneracion() {
    return Math.max(22, 70 - dificultad * 6);
}

// Reinicia la partida.
function reiniciarJuego() {
    estadoJuego = "JUGANDO";
    puntuacion = 0;
    distancia = 0;
    frames = 0;
    dificultad = 0;
    obstaculos = [];

    jugador.x = 378;
    jugador.vidas = 3;
    jugador.invulnerable = 0;
}

// Mueve el jugador solo en horizontal y evita que salga del canvas.
function moverJugador() {
    if ((teclas.ArrowLeft || teclas.a || teclas.A) && jugador.x > 0) {
        jugador.x -= jugador.velocidad;
    }

    if ((teclas.ArrowRight || teclas.d || teclas.D) && jugador.x + jugador.ancho < canvas.width) {
        jugador.x += jugador.velocidad;
    }

    jugador.x = limitar(jugador.x, 0, canvas.width - jugador.ancho);

    if (jugador.invulnerable > 0) {
        jugador.invulnerable--;
    }
}

// Crea un obstáculo en la parte superior del canvas.
function generarObstaculo() {
    const ancho = 34 + Math.random() * 46;
    const alto = 32 + Math.random() * 48;
    const colores = ["#ef4444", "#f97316", "#facc15", "#a855f7"];

    obstaculos.push({
        x: Math.random() * (canvas.width - ancho),
        y: -alto,
        ancho: ancho,
        alto: alto,
        velocidad: 3.2 + dificultad * 0.42 + Math.random() * 1.2,
        color: colores[Math.floor(Math.random() * colores.length)]
    });
}

// Mueve los obstáculos hacia abajo.
function moverObstaculos() {
    // Recorremos hacia atrás porque al salir por abajo se elimina el obstáculo.
    for (let i = obstaculos.length - 1; i >= 0; i--) {
        obstaculos[i].y += obstaculos[i].velocidad;

        if (obstaculos[i].y > canvas.height + 30) {
            obstaculos.splice(i, 1);
            puntuacion += 5;
        }
    }
}

// Si el jugador toca un obstáculo, pierde una vida.
function comprobarColisionesObstaculos() {
    if (jugador.invulnerable > 0) return;

    for (let i = obstaculos.length - 1; i >= 0; i--) {
        if (colisionRectangulos(jugador, obstaculos[i])) {
            jugador.vidas--;
            jugador.invulnerable = 90;
            obstaculos.splice(i, 1);

            if (jugador.vidas <= 0) {
                estadoJuego = "GAMEOVER";
                guardarRecord();
            }

            return;
        }
    }
}

// Cada 10 puntos de distancia sube la dificultad.
function aumentarDificultad() {
    dificultad = Math.floor(distancia / 10);
}

// Suma puntuación/distancia y decide cuándo crear obstáculos.
function actualizarPuntuacion() {
    frames++;

    if (frames % 60 === 0) {
        distancia++;
        puntuacion++;
        aumentarDificultad();
    }

    if (frames % intervaloGeneracion() === 0) {
        generarObstaculo();
    }

    if (frames % 150 === 0 && dificultad >= 2) {
        generarObstaculo();
    }
}

// Actualiza la lógica completa de un frame.
function actualizar() {
    if (estadoJuego !== "JUGANDO") return;

    actualizarPuntuacion();
    moverJugador();
    moverObstaculos();
    comprobarColisionesObstaculos();
}

// Dibuja carretera, carriles y movimiento de líneas.
function dibujarCarretera() {
    ctx.fillStyle = "#166534";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#374151";
    ctx.fillRect(110, 0, canvas.width - 220, canvas.height);

    ctx.fillStyle = "#1f2937";
    ctx.fillRect(110, 0, 12, canvas.height);
    ctx.fillRect(canvas.width - 122, 0, 12, canvas.height);

    ctx.strokeStyle = "#f9fafb";
    ctx.lineWidth = 6;
    ctx.setLineDash([34, 34]);

    const desplazamiento = (frames * (4 + dificultad * 0.4)) % 68;

    for (let x = 282; x <= 518; x += 118) {
        ctx.beginPath();
        ctx.moveTo(x, -68 + desplazamiento);
        ctx.lineTo(x, canvas.height + 68 + desplazamiento);
        ctx.stroke();
    }

    ctx.setLineDash([]);
}

// Dibuja al jugador. Parpadea tras recibir daño.
function dibujarJugador() {
    if (jugador.invulnerable > 0 && Math.floor(jugador.invulnerable / 8) % 2 === 0) {
        return;
    }

    ctx.fillStyle = jugador.color;
    ctx.fillRect(jugador.x, jugador.y, jugador.ancho, jugador.alto);

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(jugador.x + 7, jugador.y + 8, 8, 12);
    ctx.fillRect(jugador.x + jugador.ancho - 15, jugador.y + 8, 8, 12);
    ctx.fillRect(jugador.x + 7, jugador.y + jugador.alto - 20, 8, 12);
    ctx.fillRect(jugador.x + jugador.ancho - 15, jugador.y + jugador.alto - 20, 8, 12);

    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(jugador.x + 12, jugador.y + 18, jugador.ancho - 24, 14);
}

// Dibuja todos los obstáculos activos.
function dibujarObstaculos() {
    for (let obstaculo of obstaculos) {
        ctx.fillStyle = obstaculo.color;
        ctx.fillRect(obstaculo.x, obstaculo.y, obstaculo.ancho, obstaculo.alto);

        ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(obstaculo.x + 6, obstaculo.y + 6);
        ctx.lineTo(obstaculo.x + obstaculo.ancho - 6, obstaculo.y + obstaculo.alto - 6);
        ctx.stroke();
    }
}

// Dibuja puntos, vidas, distancia y récord.
function dibujarHUD() {
    ctx.textAlign = "left";
    ctx.fillStyle = "white";
    ctx.font = "20px Arial";
    ctx.fillText("Puntos: " + puntuacion, 20, 30);
    ctx.fillText("Vidas: " + jugador.vidas, 20, 58);

    ctx.textAlign = "right";
    ctx.fillText("Distancia: " + distancia, canvas.width - 20, 30);
    ctx.fillText("Record: " + mejorPuntuacion, canvas.width - 20, 58);
}

// Pantalla final al perder todas las vidas.
function dibujarPantallaFinal() {
    if (estadoJuego !== "GAMEOVER") return;

    ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";
    ctx.fillStyle = "#ef4444";
    ctx.font = "52px Arial";
    ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2 - 45);

    ctx.fillStyle = "white";
    ctx.font = "28px Arial";
    ctx.fillText("Puntuacion final: " + puntuacion, canvas.width / 2, canvas.height / 2 + 5);

    ctx.font = "20px Arial";
    ctx.fillText("Pulsa Enter para volver a jugar", canvas.width / 2, canvas.height / 2 + 45);
}

// Dibuja el frame completo.
function dibujar() {
    dibujarCarretera();
    dibujarObstaculos();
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

// Inicia la partida y arranca la animación.
reiniciarJuego();
gameLoop();
