// Obtenemos el canvas del HTML y el contexto 2D para dibujar.
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Constantes y teclas que controla el juego.
const DURACION_PARTIDA = 60;
const teclas = {
    ArrowLeft: false,
    ArrowRight: false,
    a: false,
    d: false,
    A: false,
    D: false
};

// Estado global de la partida.
let estadoJuego = "JUGANDO";
let puntuacion = 0;
let tiempo = DURACION_PARTIDA;
let frames = 0; // Contador usado para medir segundos y generar objetos.
let objetos = []; // Aquí guardamos todos los objetos que caen.
let mejorPuntuacion = leerRecord();

// El jugador es la barca/cesta que se mueve horizontalmente.
const jugador = {
    x: 360,
    y: 520,
    ancho: 80,
    alto: 34,
    velocidad: 7,
    vidas: 3,
    color: "#f59e0b"
};

// Configuración de cada tipo de objeto.
// Cambiando estos valores se ajusta el equilibrio del juego.
const tiposObjeto = {
    pez: { ancho: 34, alto: 20, color: "#38bdf8", puntos: 10 },
    moneda: { ancho: 24, alto: 24, color: "#facc15", puntos: 25 },
    basura: { ancho: 28, alto: 28, color: "#9ca3af", puntos: -10 },
    bomba: { ancho: 28, alto: 28, color: "#ef4444", puntos: 0 }
};

// Tecla pulsada: la marcamos como activa.
window.addEventListener("keydown", (e) => {
    if (teclas.hasOwnProperty(e.key)) {
        teclas[e.key] = true;
        e.preventDefault();
    }

    if (e.key === "Enter" && estadoJuego !== "JUGANDO") {
        reiniciarJuego();
    }
});

// Tecla soltada: la marcamos como inactiva.
window.addEventListener("keyup", (e) => {
    if (teclas.hasOwnProperty(e.key)) {
        teclas[e.key] = false;
        e.preventDefault();
    }
});

// Evita que una tecla quede activa si la ventana pierde el foco.
window.addEventListener("blur", () => {
    for (let tecla in teclas) {
        teclas[tecla] = false;
    }
});

// Carga el récord guardado en el navegador.
function leerRecord() {
    try {
        const valor = localStorage.getItem("pescaArcadeRecord");
        return valor ? Number(valor) : 0;
    } catch (error) {
        return 0;
    }
}

// Guarda el récord solo si se ha superado.
function guardarRecord() {
    if (puntuacion > mejorPuntuacion) {
        mejorPuntuacion = puntuacion;

        try {
            localStorage.setItem("pescaArcadeRecord", mejorPuntuacion);
        } catch (error) {
            // El juego puede continuar aunque el navegador no permita guardar.
        }
    }
}

// Limita un valor entre mínimo y máximo.
function limitar(valor, minimo, maximo) {
    return Math.max(minimo, Math.min(maximo, valor));
}

// Comprueba si dos rectángulos se están tocando.
function colisionRectangulos(a, b) {
    return (
        a.x < b.x + b.ancho &&
        a.x + a.ancho > b.x &&
        a.y < b.y + b.alto &&
        a.y + a.alto > b.y
    );
}

// Elige al azar qué tipo de objeto va a caer.
function elegirTipoObjeto() {
    const azar = Math.random();

    if (azar < 0.48) return "pez";
    if (azar < 0.68) return "moneda";
    if (azar < 0.88) return "basura";
    return "bomba";
}

// Reduce el tiempo entre objetos según avanza la partida.
function intervaloGeneracion() {
    const segundosJugados = DURACION_PARTIDA - tiempo;
    return Math.max(18, 50 - Math.floor(segundosJugados / 10) * 5);
}

// Deja el juego como al principio para una nueva partida.
function reiniciarJuego() {
    estadoJuego = "JUGANDO";
    puntuacion = 0;
    tiempo = DURACION_PARTIDA;
    frames = 0;
    objetos = [];
    jugador.x = 360;
    jugador.vidas = 3;
}

// Mueve al jugador solo en horizontal.
function moverJugador() {
    if ((teclas.ArrowLeft || teclas.a || teclas.A) && jugador.x > 0) {
        jugador.x -= jugador.velocidad;
    }

    if ((teclas.ArrowRight || teclas.d || teclas.D) && jugador.x + jugador.ancho < canvas.width) {
        jugador.x += jugador.velocidad;
    }

    jugador.x = limitar(jugador.x, 0, canvas.width - jugador.ancho);
}

// Crea un objeto arriba del canvas para que empiece a caer.
function generarObjeto() {
    const tipo = elegirTipoObjeto();
    const datos = tiposObjeto[tipo];
    const dificultad = Math.floor((DURACION_PARTIDA - tiempo) / 10);

    objetos.push({
        x: Math.random() * (canvas.width - datos.ancho),
        y: -datos.alto,
        ancho: datos.ancho,
        alto: datos.alto,
        velocidad: 2.4 + Math.random() * 1.6 + dificultad * 0.35,
        tipo: tipo,
        color: datos.color
    });
}

// Mueve todos los objetos hacia abajo.
function moverObjetos() {
    // Recorremos hacia atrás porque podemos eliminar objetos del array.
    for (let i = objetos.length - 1; i >= 0; i--) {
        objetos[i].y += objetos[i].velocidad;

        if (objetos[i].y > canvas.height + 30) {
            objetos.splice(i, 1);
        }
    }
}

// Aplica el efecto del objeto recogido: puntos, penalización o vida.
function aplicarEfectoObjeto(objeto) {
    if (objeto.tipo === "pez" || objeto.tipo === "moneda") {
        puntuacion += tiposObjeto[objeto.tipo].puntos;
    } else if (objeto.tipo === "basura") {
        puntuacion = Math.max(0, puntuacion + tiposObjeto.basura.puntos);
    } else if (objeto.tipo === "bomba") {
        jugador.vidas--;

        if (jugador.vidas <= 0) {
            estadoJuego = "GAMEOVER";
            guardarRecord();
        }
    }
}

// Comprueba si algún objeto toca al jugador.
function comprobarColisionesObjetos() {
    for (let i = objetos.length - 1; i >= 0; i--) {
        if (colisionRectangulos(jugador, objetos[i])) {
            aplicarEfectoObjeto(objetos[i]);
            objetos.splice(i, 1);
        }
    }
}

// Controla el temporizador y la generación de objetos.
function actualizarTiempo() {
    frames++;

    if (frames % 60 === 0) {
        tiempo--;

        if (tiempo <= 0) {
            tiempo = 0;
            estadoJuego = "FIN";
            guardarRecord();
        }
    }

    if (frames % intervaloGeneracion() === 0) {
        generarObjeto();
    }

    if (frames % 180 === 0 && tiempo < 40) {
        generarObjeto();
    }
}

// Actualiza toda la lógica de un frame.
function actualizar() {
    if (estadoJuego !== "JUGANDO") return;

    actualizarTiempo();
    moverJugador();
    moverObjetos();
    comprobarColisionesObjetos();
}

// Dibuja un fondo con olas simples.
function dibujarFondo() {
    ctx.fillStyle = "#0e7490";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.lineWidth = 3;

    for (let y = 80; y < canvas.height; y += 85) {
        ctx.beginPath();

        for (let x = 0; x <= canvas.width; x += 40) {
            const altura = Math.sin((x + frames * 2) * 0.03 + y) * 6;
            if (x === 0) {
                ctx.moveTo(x, y + altura);
            } else {
                ctx.lineTo(x, y + altura);
            }
        }

        ctx.stroke();
    }
}

// Dibuja la barca del jugador.
function dibujarJugador() {
    ctx.fillStyle = jugador.color;
    ctx.beginPath();
    ctx.moveTo(jugador.x + 6, jugador.y + 10);
    ctx.lineTo(jugador.x + jugador.ancho - 6, jugador.y + 10);
    ctx.lineTo(jugador.x + jugador.ancho - 20, jugador.y + jugador.alto);
    ctx.lineTo(jugador.x + 20, jugador.y + jugador.alto);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(jugador.x + 32, jugador.y, 16, 14);
}

// Cada tipo de objeto tiene su propia función de dibujo.
function dibujarPez(objeto) {
    ctx.fillStyle = objeto.color;
    ctx.beginPath();
    ctx.ellipse(objeto.x + 17, objeto.y + 10, 15, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(objeto.x + 2, objeto.y + 10);
    ctx.lineTo(objeto.x - 8, objeto.y + 2);
    ctx.lineTo(objeto.x - 8, objeto.y + 18);
    ctx.closePath();
    ctx.fill();
}

function dibujarMoneda(objeto) {
    ctx.fillStyle = objeto.color;
    ctx.beginPath();
    ctx.arc(objeto.x + 12, objeto.y + 12, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#a16207";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(objeto.x + 12, objeto.y + 12, 7, 0, Math.PI * 2);
    ctx.stroke();
}

function dibujarBasura(objeto) {
    ctx.fillStyle = objeto.color;
    ctx.fillRect(objeto.x, objeto.y, objeto.ancho, objeto.alto);

    ctx.strokeStyle = "#4b5563";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(objeto.x + 5, objeto.y + 7);
    ctx.lineTo(objeto.x + 23, objeto.y + 21);
    ctx.moveTo(objeto.x + 23, objeto.y + 7);
    ctx.lineTo(objeto.x + 5, objeto.y + 21);
    ctx.stroke();
}

function dibujarBomba(objeto) {
    ctx.fillStyle = objeto.color;
    ctx.beginPath();
    ctx.arc(objeto.x + 14, objeto.y + 16, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#fef3c7";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(objeto.x + 18, objeto.y + 5);
    ctx.lineTo(objeto.x + 25, objeto.y - 4);
    ctx.stroke();
}

// Dibuja cada objeto según su tipo.
function dibujarObjetos() {
    for (let objeto of objetos) {
        if (objeto.tipo === "pez") dibujarPez(objeto);
        if (objeto.tipo === "moneda") dibujarMoneda(objeto);
        if (objeto.tipo === "basura") dibujarBasura(objeto);
        if (objeto.tipo === "bomba") dibujarBomba(objeto);
    }
}

// Dibuja puntos, vidas, tiempo y récord.
function dibujarHUD() {
    ctx.textAlign = "left";
    ctx.fillStyle = "white";
    ctx.font = "20px Arial";
    ctx.fillText("Puntos: " + puntuacion, 20, 30);
    ctx.fillText("Vidas: " + jugador.vidas, 20, 58);

    ctx.textAlign = "right";
    ctx.fillText("Tiempo: " + tiempo, canvas.width - 20, 30);
    ctx.fillText("Record: " + mejorPuntuacion, canvas.width - 20, 58);
}

// Pantalla final al perder o agotar el tiempo.
function dibujarPantallaFinal() {
    if (estadoJuego === "JUGANDO") return;

    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";
    ctx.fillStyle = estadoJuego === "GAMEOVER" ? "#ef4444" : "#22c55e";
    ctx.font = "52px Arial";
    ctx.fillText(estadoJuego === "GAMEOVER" ? "GAME OVER" : "TIEMPO AGOTADO", canvas.width / 2, canvas.height / 2 - 45);

    ctx.fillStyle = "white";
    ctx.font = "28px Arial";
    ctx.fillText("Puntuacion final: " + puntuacion, canvas.width / 2, canvas.height / 2 + 5);

    ctx.font = "20px Arial";
    ctx.fillText("Pulsa Enter para volver a jugar", canvas.width / 2, canvas.height / 2 + 45);
}

// Dibuja todo el frame.
function dibujar() {
    dibujarFondo();
    dibujarObjetos();
    dibujarJugador();
    dibujarHUD();
    dibujarPantallaFinal();
}

// Bucle principal: se repite muchas veces por segundo.
function gameLoop() {
    actualizar();
    dibujar();
    requestAnimationFrame(gameLoop);
}

// Iniciamos la partida y arrancamos el bucle.
reiniciarJuego();
gameLoop();
