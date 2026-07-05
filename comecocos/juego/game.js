const canvas = document.getElementById("gameCanvas"); //busco mi lienzo canvas en el html por su id
const ctx = canvas.getContext("2d"); // indicamos 2d para trabajar en dos dimensiones (x,y)

// Ruta base donde están guardadas las imágenes y sonidos del juego.
// Así no repetimos "../datos/asset/" en cada asset.
const ruta = "../datos/asset/"

// Bloque de imágenes.
// new Image() crea un objeto imagen y .src indica qué archivo debe cargar.
const imagenJugador = new Image();
imagenJugador.src = ruta + "jugador.png";

const imagenJugadorCerrado = new Image();
imagenJugadorCerrado.src = ruta + "jugadorCerrado.png";

const imagenGema = new Image();
imagenGema.src = ruta + "gema.png";

const imagenGemaRara = new Image();
imagenGemaRara.src = ruta + "gemaRara.png"

const imagenEnemigo = new Image();
imagenEnemigo.src = ruta + "enemigo.png";

const imagenEnemigoFisico = new Image();
imagenEnemigoFisico.src = ruta + "enemigoFisico.png";

const imagenEnemigoIA = new Image();
imagenEnemigoIA.src = ruta + "enemigoIA.png"

const imagenEnemigoIAAlerta = new Image();
imagenEnemigoIAAlerta.src = ruta + "enemigoIAAlerta.png"

const imagenEnemigoIAAsustado = new Image();
imagenEnemigoIAAsustado.src = ruta + "enemigoIAAsustado.png"

const imagenJefe = new Image();
imagenJefe.src = ruta + "enemigoJefe.png";

const imagenFondo = new Image();
imagenFondo.src = ruta + "fondo.jpg";

// Bloque de música de fondo.
// Audio permite cargar y reproducir archivos mp3 desde JavaScript.
const musicaFondo = new Audio(ruta + "musica.mp3");
const musicaJefe = new Audio(ruta + "musicaJefe.mp3");

// Bloque de efectos de sonido.
// Cada constante representa un sonido corto que se reproduce en una acción.
const sonidoGema = new Audio(ruta + "gema.mp3");
const sonidoGemaRara = new Audio(ruta + "gemaRara.mp3");
const sonidoGolpe = new Audio(ruta + "golpe.mp3");
const sonidoGameOver = new Audio(ruta + "gameover.mp3");
const sonidoJefe = new Audio(ruta + "jefe.mp3");
const sonidoCargaJefe = new Audio(ruta + "cargaJefe.mp3");

musicaFondo.loop = true;
musicaFondo.volume = 0.4;

musicaJefe.loop = true;
musicaJefe.volume = 0.4;

sonidoGema.volume = 0.6;
sonidoGemaRara.volume = 0.6;
sonidoGolpe.volume = 0.6;
sonidoGameOver.volume = 0.8;
sonidoJefe.volume = 0.6;
sonidoCargaJefe.volume = 0.6;

// Reinicia el sonido y lo reproduce desde el principio.
// Sirve para que un efecto pueda sonar varias veces seguidas.
function reproducirSonido(sonido) {
    sonido.currentTime = 0;
    sonido.play();
}

// Reproduce una música desde el inicio.
function reproducirMusica(musica) {
    musica.currentTime = 0;
    musica.play();
}

// Detiene una música y la deja preparada para reproducirse otra vez desde 0.
function pararMusica(musica) {
    musica.pause();
    musica.currentTime = 0;
}

// Cambia de la música normal a la música del jefe.
function reproducirMusicaJefe() {
    pararMusica(musicaFondo);
    reproducirMusica(musicaJefe);
    reproducirSonido(sonidoJefe);
}

// Vuelve de la música del jefe a la música normal.
function pararMusicaJefe() {
    pararMusica(musicaJefe);
    reproducirMusica(musicaFondo);
}

// Bloque de Socket(multiplayer).
// socket será la conexión con el servidor WebSocket.
let socket = null;
let miId = null;
let jugadoresOnline = {}; // Objeto con los otros jugadores conectados.
let ultimoEnvioJugador = 0; // Controla cada cuánto enviamos la posición al servidor.


// Escena actual.
// El juego puede estar en menú, partida o pantalla de game over.
let escenaActual = "menu";

// Puntos en los que empieza y termina la fase del jefe.
const puntos_aparece_jefe = 600;
const puntos_desaparezca_jefe = 800;

// Flags para saber si el jefe está activo o ya fue superado.
let faseJefe = false;
let jefeSuperado = false;

// Evita guardar la misma puntuación varias veces al morir.
let puntuacionGuardada = false;

// Hito de dificultad: controla qué mejoras de enemigos ya se aplicaron.
let hitoDificiltad = 0;

// Contadores para gema rara y animación del jugador.
let contadorGemaRara = 0;

let contadorAnimacion = 0;
let frameJugador = 0;
let direcionJugador = "derecha";

// Devuelve true si alguna tecla de movimiento está pulsada.
function jugadorSeEstaMoviendo() {
    return teclas.w || teclas.s || teclas.a || teclas.d;
}

// Alterna entre dos imágenes del jugador para simular animación.
function actualizarAnimacionJugador() {
    if (jugadorSeEstaMoviendo()) {
        contadorAnimacion++;

        if (contadorAnimacion > 8) {
            if (frameJugador === 0) {
                frameJugador = 1;
            } else {
                frameJugador = 0;
            }

            contadorAnimacion = 0;
        }

    } else {
        frameJugador = 0;
        contadorAnimacion = 0;
    }
}

// Récord guardado en el navegador.
let record = localStorage.getItem("record");

if (record === null) {
    record = 0;
} else {
    record = Number(record);
}

let ranking = JSON.parse(localStorage.getItem("ranking")) || [];

// Permite pasar el nombre por URL: index.html?nombre=Ana
const parametrosURL = new URLSearchParams(window.location.search);
const nombreDesdeURL = parametrosURL.get("nombre");

let nombreJugador = nombreDesdeURL || localStorage.getItem("nombreJugador");

if (nombreJugador === null) {
    nombreJugador = prompt("Introduce tu nombre: ");
}

if (nombreJugador === "" || nombreJugador === null) {
    nombreJugador = "Anonimo";
}

if (!nombreDesdeURL) {
    localStorage.setItem("nombreJugador", nombreJugador);
}

// Elementos jugables.
// Cada objeto guarda posición, tamaño y datos propios.
let jugador = {
    x: 100,
    y: 100,
    ancho: 40,
    alto: 40,
    velocidad: 5,
    vidas: 5,
    puntuacion: 0,
};

let gema = {
    x: 400,
    y: 200,
    ancho: 20,
    alto: 20
};

let gemaRara = {
    x: 0,
    y: 0,
    ancho: 30,
    alto: 30,
    puntos: 50,
    activado: false
}

let trampolin = {
    x: 250,
    y: 260,
    ancho: 300,
    alto: 10,
    fuerza: numeroAleatorio(-10, -2)
}

let jefe = {
    x: 300,
    y: 80,
    ancho: 80,
    alto: 90,
    activado: false,

    velocidadNormal: 3,
    velocidadCarga: 9,

    estado: "esperando", // persiguiendo, cargando, preparando carga, descanso

    direccionX: 0,
    direccionY: 0,

    contador: 0,
    tiempoPreparacionCarga: 90,
    duracionCarga: 35,
    tiempoDescanso: 45,
}

// Esta función es una "fábrica" de enemigos.
// En vez de escribir muchos objetos a mano, llamamos a crearEnemigo().
function crearEnemigo(x, y, activado, fisico, tipoIA = "normal") {
    return {
        x: x,
        y: y,
        ancho: 40,
        alto: 40,
        velocidadX: numeroAleatorio(1, 6),
        velocidadY: numeroAleatorio(1, 4),
        activado: activado,

        fisico: fisico,
        gravedad: fisico ? 0.1 : 0,
        rebote: 1,

        tipoIA: tipoIA,
        estadoIA: "tranquilo",
        rangoVision: 150,
        velocidadIA: numeroAleatorio(1, 3),

        mirarIzquierda: false,

        puntosRobados: 10,
    }

}

// Vector de enemigos -> "guarida" de enemigos.
// Al principio solo algunos están activos. Otros aparecen al subir puntuación.
let enemigos = [
    crearEnemigo(500, 100, true, false, "normal"), //500 = posicion en el eje x ,  100 = posicion en el eje y , true/false si esta activo o no
    crearEnemigo(100, 300, false, true, "normal"),
    crearEnemigo(400, 200, false, false, "perseguidor"),
    crearEnemigo(350, 500, false, false, "asustadizo"),
]

// Comprueba si hay nuevo récord y guarda el ranking una sola vez.
function comprobarRecord() {
    if (jugador.puntuacion > record) {
        record = jugador.puntuacion;
        localStorage.setItem("record", record);
    }

    if (!puntuacionGuardada) {
        guardarRanking();
        puntuacionGuardada = true;
    }

}

// Añade la puntuación actual al ranking y se queda con los 10 mejores.
function guardarRanking() {
    ranking.push({
        nombre: nombreJugador,
        puntos: jugador.puntuacion
    });

    ranking.sort(function (a, b) {
        return b.puntos - a.puntos;
    });

    ranking = ranking.slice(0, 10);

    localStorage.setItem("ranking", JSON.stringify(ranking));
}

// Devuelve todo a sus valores iniciales tras morir o volver al menú.
function reiniciarJuego() {
    jugador.puntuacion = 0;
    jugador.vidas = 3;
    jugador.x = 400;
    jugador.y = 300;
    gema.x = 400;
    gema.y = 200;

    enemigos = [
        crearEnemigo(500, 100, true, false, "normal"),
        crearEnemigo(100, 300, false, true, "normal"),
        crearEnemigo(400, 200, false, false, "perseguidor"),
        crearEnemigo(350, 500, false, false, "asustadizo")];

    puntuacionGuardada = false;
    hitoDificiltad = 0;

    gemaRara.activado = false;


    faseJefe = false;
    jefeSuperado = false;

    jefe.activado = false;
    jefe.estado = "esperando";
    jefe.contador = 0;

}

// Teclas que queremos escuchar.
// true significa pulsada; false significa no pulsada.
const teclas = {
    w: false,
    s: false,
    d: false,
    a: false,
    Enter: false,
    r: false,
    n: false,
    b: false,
};

// Eventos de teclado.
// keydown = se pulsa, keyup = se suelta.
window.addEventListener("keydown", function (evento) {
    if (teclas.hasOwnProperty(evento.key)) {
        teclas[evento.key] = true;
    }
});

window.addEventListener("keyup", function (evento) {
    if (teclas.hasOwnProperty(evento.key)) {
        teclas[evento.key] = false;
    }
});

// Activa la fase del jefe: oculta enemigos normales y coloca el jefe.
function activarFaseJefe() {
    faseJefe = true;

    desactivarTodosLosEnemigos();

    jefe.activado = true;
    jefe.estado = "siguiendo";
    jefe.contador = 0;

    jefe.x = canvas.width / 2 - jefe.ancho / 2;
    jefe.y = 80;

    reproducirMusicaJefe();
}

// Termina la fase del jefe y devuelve los enemigos normales.
function terminarFaseJefe() {
    faseJefe = false;
    jefeSuperado = true;

    jefe.activado = false;
    jefe.estado = "esperando";

    activarEnemigosPuntuacion();

    pararMusicaJefe();
}

// Decide cuándo empieza o acaba la fase del jefe según la puntuación.
function comprobarFaseJefe() {
    if (jugador.puntuacion >= puntos_aparece_jefe && !faseJefe && !jefeSuperado) {
        activarFaseJefe();
    }

    if (jugador.puntuacion >= puntos_desaparezca_jefe && faseJefe) {
        terminarFaseJefe();
    }
}

// Movimiento del jefe: seguir, cargar o descansar.
function moverJefe() {
    if (!jefe.activado) return;

    jefe.contador++;

    if (jefe.estado === "siguiendo") {
        moverHaciaObjetivo(jefe, jugador, jefe.velocidadNormal);

        if (jefe.contador >= jefe.tiempoPreparacionCarga) {
            prepararCargaJefe();
        }
    } else if (jefe.estado === "cargando") {
        jefe.x += jefe.direccionX * jefe.velocidadCarga;
        jefe.y += jefe.direccionY * jefe.velocidadCarga;

        limitarDentroCanvas(jefe);

        if (jefe.contador >= jefe.duracionCarga) {
            jefe.estado = "descansando";
            jefe.contador = 0;
        }
    } else if (jefe.estado === "descansando") {
        if (jefe.contador >= jefe.tiempoDescanso) {
            jefe.estado = "siguiendo";
            jefe.contador = 0;
        }
    }

}


// Calcula hacia dónde debe cargar el jefe antes de lanzarse.
function prepararCargaJefe() {
    let centroJefeX = jefe.x + jefe.ancho / 2;
    let centroJefeY = jefe.y + jefe.alto / 2;

    let centroJugadorX = jugador.x + jugador.ancho / 2;
    let centroJugadorY = jugador.y + jugador.alto / 2;

    let dx = centroJugadorX - centroJefeX;
    let dy = centroJugadorY - centroJefeY;

    let distancia = Math.sqrt(dx * dx + dy * dy);

    if (distancia > 0) {
        jefe.direccionX = dx / distancia;
        jefe.direccionY = dy / distancia;
    }

    reproducirSonido(sonidoCargaJefe);

    jefe.estado = "cargando";
    jefe.contador = 0;

}

// Dibuja el jefe y su estado actual.
function dibujarJefe() {
    if (!jefe.activado) return;

    dibujaEnemigoAnimado(imagenJefe, jefe);

    ctx.strokeStyle = "black";
    ctx.lineWidth = 4;
    ctx.font = "18px Arial";
    ctx.strokeText("Jefe : " + jefe.estado, jefe.x - 20, jefe.y - 10);

    ctx.fillStyle = "red";
    ctx.fillText("Jefe : " + jefe.estado, jefe.x - 20, jefe.y - 10);

}

// Comprueba si el jefe golpea al jugador.
function comprobarColisionJefe() {
    if (!jefe.activado) return;

    if (hayColision(jugador, jefe)) {
        jugador.vidas--;

        jugador.x = numeroAleatorio(jugador.ancho * 2, canvas.width - jugador.ancho);
        jugador.y = numeroAleatorio(jugador.alto * 2, canvas.height - jugador.alto);


        jefe.estado = "descansando";
        jefe.contador = 0;

        if (jugador.vidas <= 0) {
            comprobarRecord();
            escenaActual = "gameover";
            pararMusicaJefe();
            pararMusica(musicaFondo);
        }
    }
}

// Calcula la distancia entre los centros de 2 objetos.
function calcularDistanciaObjetos(a, b) {
    let centroAX = a.x + a.ancho / 2;
    let centroAY = a.y + a.alto / 2;

    let centroBX = b.x + b.ancho / 2;
    let centroBY = b.y + b.alto / 2;

    let dx = centroBX - centroAX;
    let dy = centroBY - centroAY;

    return Math.sqrt(dx * dx + dy * dy);
}

// Genera un número aleatorio entre min y max.
function numeroAleatorio(min, max) {
    return Math.random() * (max - min) + min;
}

// Función de dibujo global.
// Según la escena actual, llama a una función de dibujo distinta.
function dibujar() {
    // Limpiar toda la pantalla antes de volver a dibujar
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (escenaActual == "menu") dibujarMenu();
    if (escenaActual == "juego") dibujarJuego();
    if (escenaActual == "gameover") dibujarFinal();
}

// Dibuja solo la pantalla de game over.
function dibujarFinal() {
    musicaFondo.pause();
    dibujarFondoJuego();
    dibujarRanking();

    ctx.strokeStyle = "black";
    ctx.lineWidth = 4;
    ctx.font = "50px Arial";
    ctx.strokeText("Game Over", 80, 100);

    ctx.fillStyle = "#ff0000";
    ctx.font = "50px Arial";
    ctx.fillText("Game Over", 80, 100);

    if (teclas.r) {
        escenaActual = "menu";
        reiniciarJuego();
        pararMusicaJefe();
        pararMusica(musicaFondo);
    }
}

// Dibuja el trampolín físico.
function dibujarTrampolin() {
    ctx.fillStyle = "white";
    ctx.fillRect(trampolin.x, trampolin.y, trampolin.ancho, trampolin.alto);
}

// Dibuja el fondo del juego.
function dibujarFondoJuego() {
    ctx.drawImage(imagenFondo, 0, 0, canvas.width, canvas.height);
}

// Dibuja la imagen del jugador girada según su dirección.
function dibujarPersonaje() {
    let imagenActual;

    if (frameJugador === 0) {
        imagenActual = imagenJugador;
    } else {
        imagenActual = imagenJugadorCerrado;
    }

    ctx.save();

    ctx.translate(
        jugador.x + jugador.ancho / 2,
        jugador.y + jugador.alto / 2
    );

    if (direcionJugador === "izquierda") {
        ctx.rotate(Math.PI);
    }

    if (direcionJugador === "arriba") {
        ctx.rotate(-Math.PI / 2);
    }

    if (direcionJugador === "abajo") {
        ctx.rotate(Math.PI / 2);
    }

    if (direcionJugador === "derecha-arriba") {
        ctx.rotate(-Math.PI / 4);
    }

    if (direcionJugador === "derecha-abajo") {
        ctx.rotate(Math.PI / 4);
    }

    if (direcionJugador === "izquierda-arriba") {
        ctx.rotate(-3 * Math.PI / 4);
    }

    if (direcionJugador === "izquierda-abajo") {
        ctx.rotate(3 * Math.PI / 4);
    }

    ctx.drawImage(
        imagenActual,
        -jugador.ancho / 2,
        -jugador.alto / 2,
        jugador.ancho,
        jugador.alto
    );

    ctx.restore();
}

// Dibuja la gema normal.
function dibujarGema() {
    ctx.drawImage(imagenGema, gema.x, gema.y, gema.ancho, gema.alto);
}

// Dibuja la gema rara si está activa.
function dibujaGemaRara() {
    ctx.drawImage(imagenGemaRara, gemaRara.x, gemaRara.y, gemaRara.ancho, gemaRara.alto);
}

// Intenta hacer aparecer una gema rara de forma aleatoria.
function aparecerGemaRara() {
    let probabilidad = numeroAleatorio(0, 1);

    if (!gemaRara.activado && probabilidad < 0.1) {// 1% de probrabilidad de aparecer

        gemaRara.x = Math.random() * (canvas.width - gemaRara.ancho);
        gemaRara.y = Math.random() * (canvas.height - gemaRara.alto);
        gemaRara.activado = true;

    }
}

// Dibuja un enemigo con una pequeña animación de escala.
function dibujaEnemigoAnimado(imagen, enemigo) {
    let tiempo = Date.now() / 150;

    let escalaX = 1 + Math.sin(tiempo) * 0.08;
    let escalaY = 1 + Math.sin(tiempo) * 0.08;

    let mirarIzquierda = enemigo.mirarIzquierda;
    ctx.save();

    ctx.translate(
        enemigo.x + enemigo.ancho / 2,
        enemigo.y + enemigo.alto / 2
    );

    if (mirarIzquierda) {
        ctx.scale(-1, 1);
    }

    ctx.scale(escalaX, escalaY);

    ctx.drawImage(imagen, -enemigo.ancho / 2, -enemigo.alto / 2, enemigo.ancho, enemigo.alto);

    ctx.restore();

}

// Elige qué imagen usar para cada enemigo según su tipo.
function dibujarEnemigo(enemigo) {
    if (enemigo.fisico) {
        dibujaEnemigoAnimado(imagenEnemigoFisico, enemigo);
    } else if (enemigo.tipoIA === "perseguidor") {
        if (enemigo.estadoIA === "tranquilo") {
            dibujaEnemigoAnimado(imagenEnemigoIA, enemigo);
        } else {
            dibujaEnemigoAnimado(imagenEnemigoIAAlerta, enemigo);
        }
        dibujarRangoIA(enemigo);
        dibujarEstadoIA(enemigo);
    } else if (enemigo.tipoIA === "asustadizo") {
        dibujaEnemigoAnimado(imagenEnemigoIAAsustado, enemigo);
        dibujarRangoIA(enemigo);
        dibujarEstadoIA(enemigo);
    }
    else {
        dibujaEnemigoAnimado(imagenEnemigo, enemigo);
    }

}

// Hace que los fantasmas no aparezcan en el juego.
function desactivarTodosLosEnemigos() {
    for (let enemigo of enemigos) {
        enemigo.activado = false;
    }
}

// Recorre toda la guarida de enemigos.
// Si un enemigo está activo, lo dibuja.
function dibujarEnemigos() {
    for (let enemigo of enemigos) {
        if (enemigo.activado) {
            dibujarEnemigo(enemigo);
        }
    }
}

// Dibuja el TOP 10 de puntuaciones en la pantalla final.
function dibujarRanking() {
    ctx.strokeStyle = "black";
    ctx.lineWidth = 4;
    ctx.font = "20px Arial";
    ctx.textAlign = "left";
    ctx.strokeText("Ranking TOP 10: ", 80, 200);

    ctx.fillStyle = "orange";
    ctx.fillText("Ranking TOP 10: ", 80, 200);

    if (ranking.length === 0) {
        ctx.strokeText("No hay puntuaciones todavía", 80, 235);
        ctx.fillText("No hay puntuaciones todavía", 80, 235);
        return;
    }

    let cantidad = Math.min(10, ranking.length);

    for (let i = 0; i < cantidad; i++) {
        ctx.strokeText(
            (i + 1) + ". " + ranking[i].nombre + " - " + ranking[i].puntos,
            80,
            235 + i * 25
        );

        ctx.fillText(
            (i + 1) + ". " + ranking[i].nombre + " - " + ranking[i].puntos,
            80,
            235 + i * 25
        );
    }
}

// Dibuja el menú inicial.
function dibujarMenu() {
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "white";
    ctx.font = "50px Arial";

    ctx.fillText("Recolector de Gemas", 80, 100);

    ctx.font = "24px Arial";
    ctx.fillText("Pulsa Enter para empezar.", 80, 350);

    if (teclas.Enter) {
        escenaActual = "juego";
        reproducirMusica(musicaFondo);
    }

}

// Dibuja vidas, puntuación, récord y nombre del jugador.
function dibujarVida() {
    ctx.strokeStyle = "black";
    ctx.lineWidth = 4;
    ctx.strokeText("Vidas: " + jugador.vidas, 20, 35);

    ctx.fillStyle = "orange";
    ctx.font = "18px Arial";
    ctx.fillText("Vidas: " + jugador.vidas, 20, 35);


    ctx.strokeStyle = "black";
    ctx.lineWidth = 4;
    ctx.strokeText("Puntuacion : " + jugador.puntuacion, 20, 55);
    ctx.fillStyle = "orange";
    ctx.font = "18px Arial";
    ctx.fillText("Puntuacion: " + jugador.puntuacion, 20, 55);

    ctx.strokeStyle = "black";
    ctx.lineWidth = 4;
    ctx.strokeText("Record : " + record, 20, 75);

    ctx.fillStyle = "orange";
    ctx.font = "18px Arial";
    ctx.fillText("Record : " + record, 20, 75);

    ctx.strokeStyle = "black";
    ctx.lineWidth = 4;
    ctx.strokeText("Nombre : " + nombreJugador, 20, 95);

    ctx.fillStyle = "orange";
    ctx.font = "18px Arial";
    ctx.fillText("Nombre : " + nombreJugador, 20, 95);

}

// Dibuja el rango de visión de los enemigos con IA.
function dibujarRangoIA(enemigo) {
    if (enemigo.tipoIA === "normal") {
        return;
    }

    if (enemigo.tipoIA === "perseguidor") {
        ctx.beginPath();
        ctx.arc(
            enemigo.x + enemigo.ancho / 2,
            enemigo.y + enemigo.alto / 2,
            enemigo.rangoVision,
            0,
            Math.PI * 2
        );

        ctx.strokeStyle = "rgba(255, 0, 0, 0.77)";
        ctx.lineWidth = 4;
        ctx.stroke();
    }

    if (enemigo.tipoIA === "asustadizo") {
        ctx.beginPath();
        ctx.arc(
            enemigo.x + enemigo.ancho / 2,
            enemigo.y + enemigo.alto / 2,
            enemigo.rangoVision,
            0,
            Math.PI * 2
        );

        ctx.strokeStyle = "rgba(0, 182, 0, 0.8)";
        ctx.lineWidth = 4;
        ctx.stroke();
    }


}

// Escribe sobre el enemigo su estado de IA: tranquilo, persiguiendo o huyendo.
function dibujarEstadoIA(enemigo) {
    if (enemigo.tipoIA === "normal") return;


    ctx.strokeStyle = "black";
    ctx.lineWidth = 3;
    ctx.font = "12px Arial";
    ctx.strokeText(enemigo.estadoIA, enemigo.x - 15, enemigo.y - 8);

    ctx.fillStyle = "white";
    ctx.fillText(enemigo.estadoIA, enemigo.x - 15, enemigo.y - 8);
}

// Dibuja todos los elementos de la partida.
function dibujarJuego() {
    dibujarFondoJuego();
    dibujarGema();
    dibujarPersonaje();
    dibujarJugadorOnline();
    dibujarVida();
    dibujarEnemigos();
    dibujarJefe();
    dibujarTrampolin();

    if (gemaRara.activado) {
        dibujaGemaRara();
    }

}

// Permite cambiar el nombre con la tecla N.
function cambiarNombre() {
    if (teclas.n) {
        nombreJugador = prompt("Nuevo nombre : ");
    }

    if (nombreJugador === "" || nombreJugador === null) {
        nombreJugador = "Jugador";
    }

    localStorage.setItem("nombreJugador", nombreJugador);
    teclas.n = false;
}

// Evita que cualquier objeto salga del canvas.
function limitarDentroCanvas(objeto) {
    if (objeto.x < 0) {
        objeto.x = 0;
    }

    if (objeto.y < 0) {
        objeto.y = 0;
    }

    if (objeto.x + objeto.ancho > canvas.width) {
        objeto.x = canvas.width - objeto.ancho;
    }
    if (objeto.y + objeto.alto > canvas.height) {
        objeto.y = canvas.height - objeto.alto;
    }
}

// Hace que el enemigo se aleje del jugador.
function moverLejosObjetivo(enemigo, jugador, velocidad) {
    let centroEnemigoX = enemigo.x + enemigo.ancho / 2;
    let centroEnemigoY = enemigo.y + enemigo.alto / 2;

    let centroObjetivoX = jugador.x + jugador.ancho / 2;
    let centroObjetivoY = jugador.y + jugador.alto / 2;

    let dx = centroObjetivoX - centroEnemigoX;
    let dy = centroObjetivoY - centroEnemigoY;

    let distancia = Math.sqrt(dx * dx + dy * dy);

    if (dx < 0) {
        enemigo.mirarIzquierda = true;
    } else {
        enemigo.mirarIzquierda = false;
    }

    if (distancia > 0) {
        enemigo.x -= (dx / distancia) * velocidad;
        enemigo.y -= (dy / distancia) * velocidad;
    }

}

// Hace que el enemigo vaya hacia un objetivo persiguiéndolo.
function moverHaciaObjetivo(enemigo, jugador, velocidad) {
    let centroEnemigoX = enemigo.x + enemigo.ancho / 2;
    let centroEnemigoY = enemigo.y + enemigo.alto / 2;

    let centroObjetivoX = jugador.x + jugador.ancho / 2;
    let centroObjetivoY = jugador.y + jugador.alto / 2;

    let dx = centroObjetivoX - centroEnemigoX;
    let dy = centroObjetivoY - centroEnemigoY;

    let distancia = Math.sqrt(dx * dx + dy * dy);

    if (dx < 0) {
        enemigo.mirarIzquierda = true;
    } else {
        enemigo.mirarIzquierda = false;
    }

    if (distancia > 0) {
        enemigo.x += (dx / distancia) * velocidad;
        enemigo.y += (dy / distancia) * velocidad;
    }
}

// Mueve un enemigo según su tipo: físico, IA o básico.
function moverEnemigo(enemigo) {
    if (!enemigo.activado) {
        return;
    }

    if (enemigo.fisico) {
        moverEnemigoFisico(enemigo);
        comprobarColisionTrampolin(enemigo);
    }
    else if (enemigo.tipoIA !== "normal") {
        moverEnemigoIA(enemigo);
    } else {
        moverEnemigoBasico(enemigo);
    }

}


// Movimiento básico: el enemigo rebota contra los bordes del canvas.
function moverEnemigoBasico(enemigo) {

    enemigo.x += enemigo.velocidadX;
    enemigo.y += enemigo.velocidadY;

    if (enemigo.velocidadX < 0) {
        enemigo.mirarIzquierda = true;
    } else {
        enemigo.mirarIzquierda = false;
    }

    if (enemigo.x < 0) {
        enemigo.x = 0;
        enemigo.velocidadX *= -enemigo.rebote;
    }

    if (enemigo.x + enemigo.ancho > canvas.width) {
        enemigo.x = canvas.width - enemigo.ancho;
        enemigo.velocidadX *= -enemigo.rebote;
    }

    if (enemigo.y < 0) {
        enemigo.y = 0;
        enemigo.velocidadY *= -enemigo.rebote;
    }

    if (enemigo.y + enemigo.alto > canvas.height) {
        enemigo.y = canvas.height - enemigo.alto;
        enemigo.velocidadY *= -enemigo.rebote;
    }
}

// Movimiento de enemigos según el tipo de IA.
function moverEnemigoIA(enemigo) {
    let distancia = calcularDistanciaObjetos(enemigo, jugador);

    if (enemigo.tipoIA === "perseguidor") {
        if (distancia <= enemigo.rangoVision) {
            enemigo.estadoIA = "persiguiendo";
            moverHaciaObjetivo(enemigo, jugador, enemigo.velocidadIA);
        } else {
            enemigo.estadoIA = "tranquilo";
            moverEnemigoBasico(enemigo);
        }
    } else if (enemigo.tipoIA === "asustadizo") {
        if (distancia <= enemigo.rangoVision) {
            enemigo.estadoIA = "huyendo";
            moverLejosObjetivo(enemigo, jugador, enemigo.velocidadIA);
        } else {
            enemigo.estadoIA = "tranquilo";
            moverEnemigoBasico(enemigo);
        }
    } else {
        enemigo.estadoIA = "tranquilo";
        moverEnemigoBasico(enemigo);
    }

    limitarDentroCanvas(enemigo);
}

// Movimiento para enemigos con gravedad y rebote.
function moverEnemigoFisico(enemigo) {
    enemigo.velocidadY += enemigo.gravedad;

    moverEnemigoBasico(enemigo);
}


// Función para mover el personaje con WASD.
function moverJugador() {
    let movX = 0;
    let movY = 0;

    if (teclas.w) {
        movY -= 1;
    }

    if (teclas.s) {
        movY += 1;
    }

    if (teclas.a) {
        movX -= 1;
    }

    if (teclas.d) {
        movX += 1;
    }

    // Si se está moviendo
    if (movX !== 0 || movY !== 0) {

        // Normalizamos para que en diagonal no vaya más rápido
        let distancia = Math.sqrt(movX * movX + movY * movY);

        jugador.x += (movX / distancia) * jugador.velocidad;
        jugador.y += (movY / distancia) * jugador.velocidad;

        // Dirección visual
        if (movX === 0 && movY === -1) {
            direcionJugador = "arriba";
        }

        if (movX === 0 && movY === 1) {
            direcionJugador = "abajo";
        }

        if (movX === -1 && movY === 0) {
            direcionJugador = "izquierda";
        }

        if (movX === 1 && movY === 0) {
            direcionJugador = "derecha";
        }

        if (movX === 1 && movY === -1) {
            direcionJugador = "derecha-arriba";
        }

        if (movX === 1 && movY === 1) {
            direcionJugador = "derecha-abajo";
        }

        if (movX === -1 && movY === -1) {
            direcionJugador = "izquierda-arriba";
        }

        if (movX === -1 && movY === 1) {
            direcionJugador = "izquierda-abajo";
        }
    }

    limitarDentroCanvas(jugador);
    actualizarAnimacionJugador();
    enviarJugadorServidor();

    if (teclas.b) {
        localStorage.clear();
        location.reload();
    }
}

// Busca qué enemigos están activos y los mueve.
function moverEnemigos() {
    for (let enemigo of enemigos) {
        if (enemigo.activado) {
            moverEnemigo(enemigo);
        }
    }
}

// Comprueba si el enemigo físico golpea el trampolín.
function comprobarColisionTrampolin(enemigo) {
    let tocaEnX = enemigo.x + enemigo.ancho > trampolin.x &&
        enemigo.x < trampolin.x + trampolin.ancho;

    if (!tocaEnX) {
        return;
    }

    let parteAbajoEnemigo = enemigo.y + enemigo.alto;
    let parteArribaEnemigo = enemigo.y;

    let parteArribaTrampolin = trampolin.y;
    let parteAbajoTrampolin = trampolin.y + trampolin.alto;

    if (enemigo.velocidadY > 0 && parteAbajoEnemigo >= parteArribaTrampolin
        && parteAbajoEnemigo <= parteAbajoTrampolin + Math.abs(enemigo.velocidadY)) {
        enemigo.y = trampolin.y - enemigo.alto;
        enemigo.velocidadY = trampolin.fuerza;

    }

    if (enemigo.velocidadY < 0 && parteArribaEnemigo <= parteAbajoTrampolin
        && parteArribaEnemigo >= parteArribaTrampolin - Math.abs(enemigo.velocidadY)) {
        enemigo.y = trampolin.y + trampolin.alto;
        enemigo.velocidadY *= -1;
    }

}

// Cambia la velocidad de un enemigo cuando sube la dificultad.
function cambiarVelocidadEnemigos(enemigo, velocidadMinima, VelocidadMax) {
    enemigo.velocidadX = numeroAleatorio(velocidadMinima, VelocidadMax);

    if (!enemigo.fisico) {
        enemigo.velocidadY = numeroAleatorio(velocidadMinima, VelocidadMax);
    } else {
        enemigo.velocidadY = numeroAleatorio(velocidadMinima, VelocidadMax)
            + cambiarGravedadEnemigos(enemigo);
    }

}

// Cambia la gravedad de un enemigo físico.
function cambiarGravedadEnemigos(enemigo, gravedadMin, gravedadMax) {
    enemigo.gravedad = numeroAleatorio(gravedadMin, gravedadMax);
}


// Aplica cambios de dificultad al alcanzar ciertas puntuaciones.
function aumentarHitosDificultad() {
    if (jugador.puntuacion >= 100 && hitoDificiltad < 1) {

        cambiarVelocidadEnemigos(enemigos[0], 3, 7);

        hitoDificiltad++;
    }

    if (jugador.puntuacion >= 200 && hitoDificiltad < 2) {

        cambiarVelocidadEnemigos(enemigos[1], 4, 6);
        cambiarGravedadEnemigos(enemigos[1], 0.3, 0.4);

        cambiarVelocidadEnemigos(enemigos[0], 4, 7);

        hitoDificiltad++;

    }

    if (jugador.puntuacion >= 300 && hitoDificiltad < 3) {

        cambiarVelocidadEnemigos(enemigos[1], 5, 7);
        cambiarGravedadEnemigos(enemigos[1], 0.2, 0.3);

        cambiarVelocidadEnemigos(enemigos[0], 4, 7);
        cambiarGravedadEnemigos(enemigos[0], 0.2, 0.3);
        cambiarVelocidadEnemigos(enemigos[2], 4, 7);

        hitoDificiltad++;
    }

    if (jugador.puntuacion >= 350 && hitoDificiltad < 4) {

        cambiarVelocidadEnemigos(enemigos[0], 6, 8);
        cambiarVelocidadEnemigos(enemigos[1], 7, 8);
        cambiarGravedadEnemigos(enemigos[1], 0.1, 0.2);
        cambiarVelocidadEnemigos(enemigos[2], 5, 7);
        cambiarVelocidadEnemigos(enemigos[3], 4, 7);

        hitoDificiltad++;

    }

    if (jugador.puntuacion >= 400 && hitoDificiltad < 5) {

        hitoDificiltad++;
    }
}

// Activa enemigos según la puntuación del jugador.
function activarEnemigosPuntuacion() {
    if (jugador.puntuacion >= 0) {
        enemigos[0].activado = true;
    }

    if (jugador.puntuacion >= 100) {
        enemigos[1].activado = true;
    }

    if (jugador.puntuacion >= 200) {
        enemigos[2].activado = true;
    }

    if (jugador.puntuacion >= 300) {
        enemigos[3].activado = true;
    }
    if (jugador.puntuacion >= 400) {
        enemigos[2].rangoVision = 400;
        enemigos[2].velocidadIA = 2.4;
    }

    if (jugador.puntuacion >= 600) {
        enemigos[3].velocidadIA = 5;
        enemigos[3].puntosRobados = 20;
    }

}

// Hace que la gema aparezca en una zona aleatoria después de recogerla.
function reposicionarGema() {
    gema.x = numeroAleatorio(gema.ancho, canvas.width - gema.ancho);
    gema.y = numeroAleatorio(gema.alto, canvas.height - gema.alto);

}

// El enemigo asustadizo también puede tocar gemas y robar puntos.
function comprobarAsustadizoGema() {
    let enemigo = enemigos[3];

    if (!enemigo.activado) return;

    if (enemigo.tipoIA !== "asustadizo") return;

    if (hayColision(enemigo, gema)) {
        jugador.puntuacion -= enemigo.puntosRobados;

        if (jugador.puntuacion < 0) {
            jugador.puntuacion = 0;
        }

        reposicionarGema();
    }

    if (hayColision(enemigo, gemaRara) && gemaRara.activado) {
        jugador.puntuacion -= enemigo.puntosRobados * 5;

        if (jugador.puntuacion < 0) {
            jugador.puntuacion = 0;
        }

        gemaRara.activado = false;
    }

}

// Controla qué pasa si el jugador toca una gema.
function colisionGema() {
    if (hayColision(jugador, gema)) {
        jugador.puntuacion += 10;
        reposicionarGema();
        reproducirSonido(sonidoGema);
    }

    if (hayColision(jugador, gemaRara) && gemaRara.activado) {

        gemaRara.activado = false;
        jugador.puntuacion += gemaRara.puntos;
        reproducirSonido(sonidoGemaRara);
    }
}

// Colisión básica entre dos rectángulos.
function hayColision(a, b) {
    return (
        a.x < b.x + b.ancho &&
        a.x + a.ancho > b.x &&
        a.y < b.y + b.alto &&
        a.y + a.alto > b.y
    );
}


// Comprueba si algún enemigo toca al jugador.
function comprobarColisionEnemigos() {
    for (let enemigo of enemigos) {
        if (enemigo.activado && hayColision(jugador, enemigo)) {
            jugador.vidas--;
            reproducirSonido(sonidoGolpe);

            jugador.x = numeroAleatorio(jugador.ancho * 2, canvas.width);
            jugador.y = numeroAleatorio(jugador.alto * 2, canvas.height);

            if (jugador.vidas <= 0) {
                comprobarRecord();
                escenaActual = "gameover";
                pararMusica(musicaFondo);
                reproducirSonido(sonidoGameOver);

            }
        }
    }
}

// Actualiza toda la lógica de una partida.
function actualizar() {
    cambiarNombre();

    moverJugador();
    colisionGema();

    comprobarFaseJefe();

    if (faseJefe) {
        moverJefe();
        comprobarColisionJefe();
    } else {
        activarEnemigosPuntuacion();
        moverEnemigos();

        comprobarColisionEnemigos();
        comprobarAsustadizoGema();
    }


    contadorGemaRara++;
    if (contadorGemaRara > 300) {
        aparecerGemaRara();
        contadorGemaRara = 0;
    }

}

// Bucle principal del juego: dibuja, actualiza y pide el siguiente frame.
function gameLoop() {
    if (escenaActual === "menu") {
        dibujarMenu();
    }
    else if (escenaActual === "juego") {
        dibujar();
        actualizar();
    } else if (escenaActual === "gameover") {
        dibujarFinal();
    }


    requestAnimationFrame(gameLoop);
}


prepararChat();
conectarServidor();



gameLoop();



//Funciones Socket(Multiplayer)
// Abre la conexión con el servidor WebSocket local.
function conectarServidor() {
    socket = new WebSocket("ws://localhost:3000");

    socket.onopen = function () {
        console.log("Conectando al servidor WebSocket");
        cambiarEstadoConexion(true);
    }

    socket.onmessage = function (evento) {
        const datos = JSON.parse(evento.data);

        if (datos.tipo === "conexion") {
            miId = datos.id;
            jugadoresOnline = datos.jugadores;

            cargarHistorialChat(datos.mensajesChat || []);
            actualizarTextoJugadorOnline();

            enviarJugadorServidor(true);

            console.log("Mi ID : ", miId);

        }

        if(datos.tipo === "actualizarJugador"){
            jugadoresOnline[datos.jugador.id] = datos.jugador;
            actualizarTextoJugadorOnline();
        }

        if (datos.tipo === "nuevoJugador") {
            jugadoresOnline[datos.jugador.id] = datos.jugador;
            actualizarTextoJugadorOnline();
        }

        if (datos.tipo === "eliminarJugador") {
            delete jugadoresOnline[datos.id];
            actualizarTextoJugadorOnline();
        }

        if (datos.tipo === "chat") {
            mostrarMensajeChat(datos.mensaje);
        }

    };

    socket.onerror = function () {
        console.log("Error de conexion con el servidor");
        cambiarEstadoConexion(false);
    }

}

// Envía al servidor la posición y puntuación del jugador.
function enviarJugadorServidor(forzar = false) {
    if (!socket) return;

    if (socket.readyState !== WebSocket.OPEN) return;

    if (miId === null) return;

    const ahora = Date.now();

    if (!forzar && ahora - ultimoEnvioJugador < 40) {
        return;
    }

    ultimoEnvioJugador = ahora;

    console.log("Enviando J: ", jugador.x, jugador.y);

    socket.send(JSON.stringify({
        tipo: "actualizarJugador",
        nombre: nombreJugador,
        x: jugador.x,
        y: jugador.y,
        puntuacion: jugador.puntuacion
    }));
}

// Cambia visualmente el estado de conexión del panel de chat.
function cambiarEstadoConexion(conectado) {
    const estado = document.getElementById("estadoConexion");

    if (!estado) return;

    if (conectado) {
        estado.textContent = "Conectado al servidor";
        estado.classList.add("conectado");
    } else {
        estado.textContent = "Desconectado";
        estado.classList.remove("conectado");
    }
}

// Actualiza el texto con el número de jugadores conectados.
function actualizarTextoJugadorOnline() {
    const texto = document.getElementById("jugadoresOnline");

    if (!texto) return;

    const total = Object.keys(jugadoresOnline).length;
    texto.textContent = "Jugadores Online: " + total;
}


// Dibuja en el canvas a los otros jugadores recibidos por WebSocket.
function dibujarJugadorOnline() {
    for (let id in jugadoresOnline) {
        if (id === miId) continue;

        let otroJugador = jugadoresOnline[id];

        ctx.save();

        ctx.fillStyle = "cyan";
        ctx.fillRect(otroJugador.x, otroJugador.y, 40, 40);

        ctx.globalAlpha = 1;

        ctx.strokeStyle = "black";
        ctx.lineWidth = 3;
        ctx.font = "14px Arial";
        ctx.textAlign = "center";

        ctx.strokeText(
            otroJugador.nombre,
            otroJugador.x + jugador.ancho / 2,
            otroJugador.y - 8
        );

        ctx, fillStyle = "white";
        ctx.fillText(
            otroJugador.nombre,
            otroJugador.x + jugador.ancho / 2,
            otroJugador - 8
        );

        ctx.restore();

    }
}

// Prepara el formulario del chat para enviar mensajes sin recargar la página.
function prepararChat() {
    const formChat = document.getElementById("formChat");
    const inputChat = document.getElementById("inputChat");

    if (!formChat || !inputChat) return;

    formChat.addEventListener("submit", function (evento) {
        evento.preventDefault();

        const texto = inputChat.value.trim();

        if (texto === "") return;

        enviarMensajeChat(texto);

        inputChat.value = "";
    });
}

// Envía un mensaje de chat al servidor.
function enviarMensajeChat(mensaje) {
    if (!socket) return;

    if (socket.readyState !== WebSocket.OPEN) return;

    socket.send(JSON.stringify({
        tipo: "chat",
        nombre: nombreJugador,
        texto: mensaje
    }));

}

// Añade un mensaje de chat al panel lateral.
function mostrarMensajeChat(mensaje){
    const cajaMensajes = document.getElementById("mensajesChat");

    if(!cajaMensajes) return;

    const div = document.createElement("div");
    div.classList.add("mensaje-chat");

    div.innerHTML = `
        <strong>${mensaje.nombre}</strong>
        <span>${mensaje.hora}</span><br>
        ${mensaje.texto}
    `;

    cajaMensajes.appendChild(div);
    cajaMensajes.scrollTop = cajaMensajes.scrollHeight;

}

// Carga mensajes antiguos al conectar con el servidor.
function cargarHistorialChat(mensajes){
    const cajaMensajes = document.getElementById("mensajesChat");

    if(!cajaMensajes) return;

    cajaMensajes.innerHTML = "";

    for(let mensaje of mensajes){
        mostrarMensajeChat(mensaje);
    }

}
