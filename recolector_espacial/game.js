// Buscamos el canvas del HTML y pedimos su contexto 2D.
// El contexto es el "pincel" que permite dibujar rectángulos, círculos y texto.
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Estado general del juego.
// Estas variables cambian durante la partida.
let estadoJuego = "JUGANDO"; // JUGANDO, GAMEOVER, VICTORIA
let puntuacion = 0;
let tiempo = 60; // 60 segundos
let frames = 0; // Contador de vueltas del game loop. Aproximadamente 60 frames = 1 segundo.

// Objetos principales del juego.
// El jugador es un rectángulo y los cristales/meteoritos son círculos.
const jugador = { x: 400, y: 300, ancho: 20, alto: 20, velocidad: 5, color: "#38bdf8" };
const cristales = [];
const meteoritos = [];

// Guardamos qué flechas están pulsadas. Así se puede mover de forma continua.
const teclas = { ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false };

// Cuando se pulsa una tecla, la marcamos como true.
window.addEventListener("keydown", (e) => { if (teclas.hasOwnProperty(e.key)) teclas[e.key] = true; });
// Cuando se suelta una tecla, la marcamos como false.
window.addEventListener("keyup", (e) => { if (teclas.hasOwnProperty(e.key)) teclas[e.key] = false; });

// Crea un cristal en una posición aleatoria dentro del canvas.
function generarCristal() {
    cristales.push({
        x: Math.random() * (canvas.width - 20) + 10,
        y: Math.random() * (canvas.height - 20) + 10,
        radio: 8,
        color: "#a78bfa"
    });
}

// Crea un meteorito fuera de uno de los cuatro bordes del mapa.
function generarMeteorito() {
    const radio = 15 + Math.random() * 15;
    const velocidad = 2 + Math.random() * 2;
    const margen = radio + 20;

    let x, y, velX, velY;

    const lado = Math.floor(Math.random() * 4);

    if (lado === 0) {
        // Sale desde la izquierda
        x = -margen;
        y = Math.random() * canvas.height;
        velX = velocidad;
        velY = (Math.random() - 0.5) * 2;
    } else if (lado === 1) {
        // Sale desde la derecha
        x = canvas.width + margen;
        y = Math.random() * canvas.height;
        velX = -velocidad;
        velY = (Math.random() - 0.5) * 2;
    } else if (lado === 2) {
        // Sale desde arriba
        x = Math.random() * canvas.width;
        y = -margen;
        velX = (Math.random() - 0.5) * 2;
        velY = velocidad;
    } else {
        // Sale desde abajo
        x = Math.random() * canvas.width;
        y = canvas.height + margen;
        velX = (Math.random() - 0.5) * 2;
        velY = -velocidad;
    }

    meteoritos.push({
        x: x,
        y: y,
        radio: radio,
        velX: velX,
        velY: velY,
        color: "#ef4444"
    });
}

// Crea varios meteoritos de golpe para aumentar el peligro.
function generarLluviaMeteoritos() {
    // No dejamos que haya demasiados a la vez
    if (meteoritos.length >= 22) return;

    // Cantidad aleatoria por oleada
    let cantidad = 3 + Math.floor(Math.random() * 4);
    // Resultado posible: 3, 4, 5 o 6 meteoritos

    for (let i = 0; i < cantidad; i++) {
        generarMeteorito();
    }
}

// Inicializar la partida con algunos cristales y meteoritos.
for (let i = 0; i < 5; i++) generarCristal();
// Primera lluvia inicial
generarLluviaMeteoritos();
generarLluviaMeteoritos();

// Comprueba si un círculo toca un rectángulo.
// Se usa para cristales/meteoritos contra el jugador.
function colisionCirculoRectangulo(circ, rect) {
    let distX = Math.abs(circ.x - rect.x - rect.ancho / 2);
    let distY = Math.abs(circ.y - rect.y - rect.alto / 2);

    if (distX > (rect.ancho / 2 + circ.radio)) return false;
    if (distY > (rect.alto / 2 + circ.radio)) return false;

    if (distX <= (rect.ancho / 2)) return true;
    if (distY <= (rect.alto / 2)) return true;

    let dx = distX - rect.ancho / 2;
    let dy = distY - rect.alto / 2;
    return (dx * dx + dy * dy <= (circ.radio * circ.radio));
}

// Actualiza la lógica del juego: tiempo, movimiento, colisiones y puntuación.
function actualizar() {
    if (estadoJuego !== "JUGANDO") return;

    frames++;

    // Cada 60 frames pasa 1 segundo
    if (frames % 60 === 0) {
        tiempo--;

        if (tiempo <= 0) {
            estadoJuego = "VICTORIA";
        }
    }

    // Cada 2 segundos cae una pequeña lluvia de meteoritos
    if (frames % 120 === 0 && tiempo > 0) {
        generarLluviaMeteoritos();
    }

    // Mover jugador. Las condiciones evitan que salga del canvas.
    if (teclas.ArrowUp && jugador.y > 0) jugador.y -= jugador.velocidad;
    if (teclas.ArrowDown && jugador.y + jugador.alto < canvas.height) jugador.y += jugador.velocidad;
    if (teclas.ArrowLeft && jugador.x > 0) jugador.x -= jugador.velocidad;
    if (teclas.ArrowRight && jugador.x + jugador.ancho < canvas.width) jugador.x += jugador.velocidad;

    // Mover meteoritos.
    // Recorremos el array hacia atrás porque podemos borrar elementos con splice().
    for (let i = meteoritos.length - 1; i >= 0; i--) {
        let m = meteoritos[i];

        m.x += m.velX;
        m.y += m.velY;

        // Colisión con jugador
        if (colisionCirculoRectangulo(m, jugador)) {
            estadoJuego = "GAMEOVER";
        }

        // Si sale completamente del canvas, lo eliminamos
        if (
            m.x + m.radio < -50 ||
            m.x - m.radio > canvas.width + 50 ||
            m.y + m.radio < -50 ||
            m.y - m.radio > canvas.height + 50
        ) {
            meteoritos.splice(i, 1);
        }
    }

    // Recoger cristales.
    // También recorremos hacia atrás porque al recoger uno se elimina del array.
    for (let i = cristales.length - 1; i >= 0; i--) {
        let c = cristales[i];

        if (colisionCirculoRectangulo(c, jugador)) {
            puntuacion += 10;
            cristales.splice(i, 1);
            generarCristal();
        }
    }
}

// Dibuja todo lo que se ve en pantalla.
function dibujar() {
    // Limpiamos el canvas para no dejar "rastros" del frame anterior.
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Dibujar cristales
    for (let c of cristales) {
        ctx.fillStyle = c.color;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.radio, 0, Math.PI * 2);
        ctx.fill();
    }

    // Dibujar meteoritos
    for (let m of meteoritos) {
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radio, 0, Math.PI * 2);
        ctx.fill();
    }

    // Dibujar jugador
    ctx.fillStyle = jugador.color;
    ctx.fillRect(jugador.x, jugador.y, jugador.ancho, jugador.alto);

    // Interfaz o HUD: información de la partida.
    ctx.fillStyle = "white";
    ctx.font = "20px Arial";
    ctx.fillText("Puntos: " + puntuacion, 20, 30);
    ctx.fillText("Tiempo: " + tiempo, canvas.width - 120, 30);

    if (estadoJuego === "GAMEOVER") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "red";
        ctx.font = "50px Arial";
        ctx.textAlign = "center";
        ctx.fillText("¡GAME OVER!", canvas.width / 2, canvas.height / 2);
        ctx.font = "20px Arial";
        ctx.fillText("Recarga la página para volver a jugar", canvas.width / 2, canvas.height / 2 + 40);
    } else if (estadoJuego === "VICTORIA") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "green";
        ctx.font = "50px Arial";
        ctx.textAlign = "center";
        ctx.fillText("¡TIEMPO AGOTADO!", canvas.width / 2, canvas.height / 2 - 20);
        ctx.fillStyle = "white";
        ctx.font = "30px Arial";
        ctx.fillText("Puntuación Final: " + puntuacion, canvas.width / 2, canvas.height / 2 + 30);
    }
}

// Bucle principal: actualizar, dibujar y pedir al navegador el siguiente frame.
function gameLoop() {
    actualizar();
    dibujar();
    requestAnimationFrame(gameLoop);
}

gameLoop();
