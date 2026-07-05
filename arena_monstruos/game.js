// Canvas y contexto 2D: todo lo que se ve en el juego se dibuja aquí.
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Constantes y teclas usadas por el juego.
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
    D: false,
    " ": false
};

// Estado global de la partida.
let estadoJuego = "JUGANDO";
let puntuacion = 0;
let tiempoSupervivencia = 0; // Segundos sobrevividos.
let frames = 0; // Contador para medir tiempo y oleadas.
let enemigos = []; // Monstruos activos.
let proyectiles = []; // Disparos activos.
let mejorPuntuacion = leerRecord();

// Datos principales del jugador.
const jugador = {
    x: 385,
    y: 285,
    ancho: 30,
    alto: 30,
    velocidad: 5,
    vidas: MAX_VIDAS,
    color: "#22d3ee",
    direccion: "derecha", // Indica hacia dónde mira y hacia dónde dispara.
    cooldownDisparo: 0, // Impide disparar demasiados proyectiles por segundo.
    invulnerable: 0 // Frames durante los que no recibe daño tras ser golpeado.
};

// Cuando una tecla se pulsa, la marcamos como activa.
window.addEventListener("keydown", (e) => {
    if (teclas.hasOwnProperty(e.key)) {
        teclas[e.key] = true;
        e.preventDefault();
    }

    if (e.key === "Enter" && estadoJuego === "GAMEOVER") {
        reiniciarJuego();
    }
});

// Cuando una tecla se suelta, deja de estar activa.
window.addEventListener("keyup", (e) => {
    if (teclas.hasOwnProperty(e.key)) {
        teclas[e.key] = false;
        e.preventDefault();
    }
});

// Si se cambia de ventana, limpiamos teclas para evitar movimientos atascados.
window.addEventListener("blur", () => {
    for (let tecla in teclas) {
        teclas[tecla] = false;
    }
});

// Lee el récord guardado en el navegador.
function leerRecord() {
    try {
        const valor = localStorage.getItem("arenaMonstruosRecord");
        return valor ? Number(valor) : 0;
    } catch (error) {
        return 0;
    }
}

// Guarda el récord si la puntuación actual es mayor.
function guardarRecord() {
    if (puntuacion > mejorPuntuacion) {
        mejorPuntuacion = puntuacion;

        try {
            localStorage.setItem("arenaMonstruosRecord", mejorPuntuacion);
        } catch (error) {
            // El juego puede continuar aunque el navegador no permita guardar.
        }
    }
}

// Mantiene un número dentro de un rango.
function limitar(valor, minimo, maximo) {
    return Math.max(minimo, Math.min(maximo, valor));
}

// Comprueba si dos rectángulos se solapan.
function colisionRectangulos(a, b) {
    return (
        a.x < b.x + b.ancho &&
        a.x + a.ancho > b.x &&
        a.y < b.y + b.alto &&
        a.y + a.alto > b.y
    );
}

// Comprueba tres posibles teclas para la misma acción.
function teclaPulsada(tecla1, tecla2, tecla3) {
    return teclas[tecla1] || teclas[tecla2] || teclas[tecla3];
}

// Devuelve el juego a su estado inicial.
function reiniciarJuego() {
    estadoJuego = "JUGANDO";
    puntuacion = 0;
    tiempoSupervivencia = 0;
    frames = 0;
    enemigos = [];
    proyectiles = [];

    jugador.x = 385;
    jugador.y = 285;
    jugador.vidas = MAX_VIDAS;
    jugador.direccion = "derecha";
    jugador.cooldownDisparo = 0;
    jugador.invulnerable = 0;

    generarOleada();
}

// Cada 15 segundos sube la dificultad.
function nivelDificultad() {
    return Math.floor(tiempoSupervivencia / 15);
}

// Mueve al jugador y actualiza la dirección hacia la que mira.
function moverJugador() {
    let dirX = 0;
    let dirY = 0;

    if (teclaPulsada("ArrowLeft", "a", "A")) {
        dirX--;
        jugador.direccion = "izquierda";
    }

    if (teclaPulsada("ArrowRight", "d", "D")) {
        dirX++;
        jugador.direccion = "derecha";
    }

    if (teclaPulsada("ArrowUp", "w", "W")) {
        dirY--;
        jugador.direccion = "arriba";
    }

    if (teclaPulsada("ArrowDown", "s", "S")) {
        dirY++;
        jugador.direccion = "abajo";
    }

    // Normalizamos la diagonal para que no sea más rápida que moverse recto.
    if (dirX !== 0 && dirY !== 0) {
        dirX *= 0.707;
        dirY *= 0.707;
    }

    jugador.x = limitar(jugador.x + dirX * jugador.velocidad, 0, canvas.width - jugador.ancho);
    jugador.y = limitar(jugador.y + dirY * jugador.velocidad, 0, canvas.height - jugador.alto);

    if (jugador.cooldownDisparo > 0) {
        jugador.cooldownDisparo--;
    }

    if (jugador.invulnerable > 0) {
        jugador.invulnerable--;
    }
}

// Crea un proyectil en el centro del jugador.
function disparar() {
    if (jugador.cooldownDisparo > 0 || estadoJuego !== "JUGANDO") return;

    let velX = 0;
    let velY = 0;

    // La dirección del disparo depende de la última dirección del jugador.
    if (jugador.direccion === "derecha") velX = 8;
    if (jugador.direccion === "izquierda") velX = -8;
    if (jugador.direccion === "arriba") velY = -8;
    if (jugador.direccion === "abajo") velY = 8;

    proyectiles.push({
        x: jugador.x + jugador.ancho / 2 - 5,
        y: jugador.y + jugador.alto / 2 - 5,
        ancho: 10,
        alto: 10,
        velocidad: 8,
        velX: velX,
        velY: velY,
        direccion: jugador.direccion,
        color: "#facc15"
    });

    jugador.cooldownDisparo = 14;
}

// Mueve los proyectiles y borra los que salen de la pantalla.
function moverProyectiles() {
    // Recorremos hacia atrás porque podemos eliminar proyectiles con splice().
    for (let i = proyectiles.length - 1; i >= 0; i--) {
        proyectiles[i].x += proyectiles[i].velX;
        proyectiles[i].y += proyectiles[i].velY;

        if (
            proyectiles[i].x > canvas.width + 20 ||
            proyectiles[i].x + proyectiles[i].ancho < -20 ||
            proyectiles[i].y > canvas.height + 20 ||
            proyectiles[i].y + proyectiles[i].alto < -20
        ) {
            proyectiles.splice(i, 1);
        }
    }
}

// Decide qué tipo de enemigo se va a crear según el tiempo de partida.
function crearDatosEnemigo() {
    const dificultad = nivelDificultad();
    const aparecenFuertes = tiempoSupervivencia >= 45;
    const aparecenRapidos = tiempoSupervivencia >= 30;

    if (aparecenFuertes && Math.random() < 0.35) {
        return {
            ancho: 42,
            alto: 42,
            velocidad: 1.25 + dificultad * 0.12,
            vida: 3,
            vidaMaxima: 3,
            puntos: 25,
            color: "#a855f7",
            tipo: "fuerte"
        };
    }

    if (aparecenRapidos && Math.random() < 0.3) {
        return {
            ancho: 24,
            alto: 24,
            velocidad: 2.45 + dificultad * 0.18,
            vida: 1,
            vidaMaxima: 1,
            puntos: 15,
            color: "#f97316",
            tipo: "rapido"
        };
    }

    return {
        ancho: 30,
        alto: 30,
        velocidad: 1.55 + dificultad * 0.16,
        vida: 1,
        vidaMaxima: 1,
        puntos: 10,
        color: "#22c55e",
        tipo: "normal"
    };
}

// Crea un enemigo en uno de los cuatro bordes del canvas.
function generarEnemigo() {
    const datos = crearDatosEnemigo();
    const lado = Math.floor(Math.random() * 4);
    const margen = 45;

    let x;
    let y;

    if (lado === 0) {
        x = -margen;
        y = Math.random() * (canvas.height - datos.alto);
    } else if (lado === 1) {
        x = canvas.width + margen;
        y = Math.random() * (canvas.height - datos.alto);
    } else if (lado === 2) {
        x = Math.random() * (canvas.width - datos.ancho);
        y = -margen;
    } else {
        x = Math.random() * (canvas.width - datos.ancho);
        y = canvas.height + margen;
    }

    enemigos.push({
        x: x,
        y: y,
        ancho: datos.ancho,
        alto: datos.alto,
        velocidad: datos.velocidad,
        vida: datos.vida,
        vidaMaxima: datos.vidaMaxima,
        puntos: datos.puntos,
        color: datos.color,
        tipo: datos.tipo
    });
}

// Genera una oleada de varios enemigos.
function generarOleada() {
    const cantidad = Math.min(3 + nivelDificultad(), 8);

    for (let i = 0; i < cantidad; i++) {
        generarEnemigo();
    }
}

// Hace que todos los enemigos persigan al jugador.
function moverEnemigos() {
    const centroJugadorX = jugador.x + jugador.ancho / 2;
    const centroJugadorY = jugador.y + jugador.alto / 2;

    for (let enemigo of enemigos) {
        const centroEnemigoX = enemigo.x + enemigo.ancho / 2;
        const centroEnemigoY = enemigo.y + enemigo.alto / 2;
        const dx = centroJugadorX - centroEnemigoX;
        const dy = centroJugadorY - centroEnemigoY;
        const distancia = Math.hypot(dx, dy) || 1; // Evita dividir entre 0.

        // Normalizamos el vector para mover siempre a la velocidad indicada.
        enemigo.x += (dx / distancia) * enemigo.velocidad;
        enemigo.y += (dy / distancia) * enemigo.velocidad;
    }
}

// Comprueba impactos entre disparos y enemigos.
function comprobarColisionProyectilEnemigo() {
    // Dos bucles: cada proyectil se compara contra cada enemigo.
    for (let i = proyectiles.length - 1; i >= 0; i--) {
        let proyectilEliminado = false;

        for (let j = enemigos.length - 1; j >= 0; j--) {
            if (colisionRectangulos(proyectiles[i], enemigos[j])) {
                enemigos[j].vida--;
                proyectiles.splice(i, 1);
                proyectilEliminado = true;

                if (enemigos[j].vida <= 0) {
                    puntuacion += enemigos[j].puntos;
                    enemigos.splice(j, 1);
                }

                break;
            }
        }

        if (proyectilEliminado) {
            continue;
        }
    }
}

// Comprueba si un enemigo toca al jugador y le quita vida.
function comprobarColisionJugadorEnemigo() {
    if (jugador.invulnerable > 0) return;

    for (let enemigo of enemigos) {
        if (colisionRectangulos(jugador, enemigo)) {
            jugador.vidas--;
            jugador.invulnerable = 90;

            // Empujamos el enemigo para que no quite varias vidas instantáneamente.
            const dx = enemigo.x + enemigo.ancho / 2 - (jugador.x + jugador.ancho / 2);
            const dy = enemigo.y + enemigo.alto / 2 - (jugador.y + jugador.alto / 2);
            const distancia = Math.hypot(dx, dy) || 1;

            enemigo.x += (dx / distancia) * 75;
            enemigo.y += (dy / distancia) * 75;

            if (jugador.vidas <= 0) {
                estadoJuego = "GAMEOVER";
                guardarRecord();
            }

            return;
        }
    }
}

// Controla el paso del tiempo y la aparición de oleadas.
function actualizarTiempoYOleadas() {
    frames++;

    if (frames % 60 === 0) {
        tiempoSupervivencia++;
    }

    if (frames % 180 === 0) {
        generarOleada();
    }
}

// Actualiza toda la lógica de un frame.
function actualizar() {
    if (estadoJuego !== "JUGANDO") return;

    actualizarTiempoYOleadas();
    moverJugador();

    if (teclas[" "]) {
        disparar();
    }

    moverProyectiles();
    moverEnemigos();
    comprobarColisionProyectilEnemigo();
    comprobarColisionJugadorEnemigo();
}

// Dibuja el suelo de la arena y su borde.
function dibujarFondo() {
    ctx.fillStyle = "#1f2937";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "#374151";
    ctx.lineWidth = 1;

    for (let x = 50; x < canvas.width; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (let y = 50; y < canvas.height; y += 50) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    ctx.strokeStyle = "#6b7280";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
}

// Dibuja al jugador y un pequeño cañón según la dirección.
function dibujarJugador() {
    if (jugador.invulnerable > 0 && Math.floor(jugador.invulnerable / 8) % 2 === 0) {
        return;
    }

    ctx.fillStyle = jugador.color;
    ctx.fillRect(jugador.x, jugador.y, jugador.ancho, jugador.alto);

    ctx.fillStyle = "#0f172a";

    if (jugador.direccion === "derecha") {
        ctx.fillRect(jugador.x + jugador.ancho - 4, jugador.y + 11, 9, 8);
    } else if (jugador.direccion === "izquierda") {
        ctx.fillRect(jugador.x - 5, jugador.y + 11, 9, 8);
    } else if (jugador.direccion === "arriba") {
        ctx.fillRect(jugador.x + 11, jugador.y - 5, 8, 9);
    } else {
        ctx.fillRect(jugador.x + 11, jugador.y + jugador.alto - 4, 8, 9);
    }
}

// Dibuja todos los proyectiles.
function dibujarProyectiles() {
    for (let proyectil of proyectiles) {
        ctx.fillStyle = proyectil.color;
        ctx.fillRect(proyectil.x, proyectil.y, proyectil.ancho, proyectil.alto);
    }
}

// Dibuja enemigos y, si tienen más vida, su barra de vida.
function dibujarEnemigos() {
    for (let enemigo of enemigos) {
        ctx.fillStyle = enemigo.color;
        ctx.fillRect(enemigo.x, enemigo.y, enemigo.ancho, enemigo.alto);

        ctx.fillStyle = "#111827";
        ctx.fillRect(enemigo.x + enemigo.ancho * 0.25, enemigo.y + enemigo.alto * 0.28, 5, 5);
        ctx.fillRect(enemigo.x + enemigo.ancho * 0.62, enemigo.y + enemigo.alto * 0.28, 5, 5);

        if (enemigo.vidaMaxima > 1) {
            ctx.fillStyle = "#111827";
            ctx.fillRect(enemigo.x, enemigo.y - 8, enemigo.ancho, 4);
            ctx.fillStyle = "#ef4444";
            ctx.fillRect(enemigo.x, enemigo.y - 8, enemigo.ancho * (enemigo.vida / enemigo.vidaMaxima), 4);
        }
    }
}

// Dibuja información útil para el jugador.
function dibujarHUD() {
    ctx.textAlign = "left";
    ctx.fillStyle = "white";
    ctx.font = "20px Arial";
    ctx.fillText("Puntos: " + puntuacion, 20, 30);
    ctx.fillText("Vidas: " + jugador.vidas, 20, 58);

    ctx.textAlign = "right";
    ctx.fillText("Tiempo: " + tiempoSupervivencia, canvas.width - 20, 30);
    ctx.fillText("Record: " + mejorPuntuacion, canvas.width - 20, 58);

    ctx.textAlign = "center";
    ctx.font = "16px Arial";
    ctx.fillStyle = "#d1d5db";
    ctx.fillText("Dificultad: " + nivelDificultad() + " | Enemigos: " + enemigos.length, canvas.width / 2, 30);
}

// Pantalla que aparece cuando se pierden todas las vidas.
function dibujarPantallaFinal() {
    if (estadoJuego !== "GAMEOVER") return;

    ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";
    ctx.fillStyle = "#ef4444";
    ctx.font = "52px Arial";
    ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2 - 55);

    ctx.fillStyle = "white";
    ctx.font = "26px Arial";
    ctx.fillText("Puntos: " + puntuacion, canvas.width / 2, canvas.height / 2 - 5);
    ctx.fillText("Tiempo: " + tiempoSupervivencia + " segundos", canvas.width / 2, canvas.height / 2 + 30);

    ctx.font = "20px Arial";
    ctx.fillText("Pulsa Enter para volver a jugar", canvas.width / 2, canvas.height / 2 + 70);
}

// Dibuja todos los elementos de la escena.
function dibujar() {
    dibujarFondo();
    dibujarProyectiles();
    dibujarEnemigos();
    dibujarJugador();
    dibujarHUD();
    dibujarPantallaFinal();
}

// Bucle principal.
function gameLoop() {
    actualizar();
    dibujar();
    requestAnimationFrame(gameLoop);
}

// Empezamos una partida y arrancamos la animación.
reiniciarJuego();
gameLoop();
