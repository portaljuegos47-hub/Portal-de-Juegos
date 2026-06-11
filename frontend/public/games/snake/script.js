const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const box = 20; 
const cafe = new Image();
cafe.src = 'cafe.png';

let score, snake, food, direction, game;
let isMoving = false; 
let mejorPuntaje = localStorage.getItem('mejorPuntaje') || 0;

document.getElementById('mejor').textContent = mejorPuntaje;

function starGame() {
    score = 0;
    isMoving = false;
    document.getElementById('puntaje').textContent = score;
    snake = [{ x: 10 * box, y: 10 * box }];
    direction = null;
    generarComida();
}

function generarComida() {
    food = {
        x: Math.floor(Math.random() * (canvas.width / box)) * box,
        y: Math.floor(Math.random() * (canvas.height / box)) * box
    };

    for (let part of snake) {
        if (part.x === food.x && part.y === food.y) {
            generarComida();
        }
    }
}

document.addEventListener('keydown', changeDirection);

function changeDirection(event) {
    const key = event.key;

    if (!isMoving && (key.startsWith('Arrow') || ['w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(key))) {
        isMoving = true;
    }

    if ((key === 'ArrowUp' || key === 'w' || key === 'W') && direction !== 'DOWN') direction = 'UP';
    else if ((key === 'ArrowDown' || key === 's' || key === 'S') && direction !== 'UP') direction = 'DOWN';
    else if ((key === 'ArrowLeft' || key === 'a' || key === 'A') && direction !== 'RIGHT') direction = 'LEFT';
    else if ((key === 'ArrowRight' || key === 'd' || key === 'D') && direction !== 'LEFT') direction = 'RIGHT';
}

function fondo() {
    ctx.fillStyle = '#8DB89E';
    ctx.fillRect(0, 0, canvas.width, canvas.height); 
}

function drawGame() {
    fondo();
    ctx.drawImage(cafe, food.x, food.y, box, box);

    if (!isMoving || !direction) {
        dibujarSerpiente();
        return;
    }

    let headX = snake[0].x;
    let headY = snake[0].y;

    if (direction === 'UP') headY -= box;
    if (direction === 'DOWN') headY += box;
    if (direction === 'LEFT') headX -= box;
    if (direction === 'RIGHT') headX += box;

    const newHead = { x: headX, y: headY };

    /* MODIFICACIÓN: Game Over y sincronización de puntos con Python */
    if (
        headX < 0 || headY < 0 ||
        headX >= canvas.width || headY >= canvas.height ||
        collision(headX, headY) 
    ) {
        clearInterval(game);

        if (score > mejorPuntaje) {
            mejorPuntaje = score;
            localStorage.setItem('mejorPuntaje', mejorPuntaje);
            document.getElementById('mejor').textContent = mejorPuntaje;
        }

        document.getElementById('mensaje').innerHTML = ' <br> Puntaje final: ' + score;
        document.getElementById('gameover').style.display = 'flex';

        const usuarioGuardado = localStorage.getItem('usuarioUPPI');
        
        if (usuarioGuardado && score > 0) {
            const usuario = JSON.parse(usuarioGuardado);
            const xpGanada = score * 10; // 1 café = 10 XP
            
            fetch('http://127.0.0.1:8000/api/usuario/sumar-puntos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    correo: usuario.correo,
                    puntos_ganados: xpGanada
                })
            })
            .then(respuesta => respuesta.json())
            .then(data => {
                usuario.puntos = data.puntos_totales;
                usuario.rango = data.rango;
                usuario.monedas = data.monedas_totales;
                localStorage.setItem('usuarioUPPI', JSON.stringify(usuario));
            })
            .catch(error => console.error("Error al enviar XP a PostgreSQL:", error));

            if (typeof sincronizarXPBaseDeDatos === 'function') {
                sincronizarXPBaseDeDatos(xpGanada);
            }
        }

        return; 
    }

    if (headX === food.x && headY === food.y) {
        score++;
        document.getElementById('puntaje').textContent = score;
        generarComida();
    } else {
        snake.pop(); 
    }

    snake.unshift(newHead);
    dibujarSerpiente();
}

function dibujarSerpiente() {
    snake.forEach((part, index) => {
        ctx.fillStyle = (index === 0) ? '#D2691E' : '#F5DEB3';

        ctx.shadowBlur = 5;
        ctx.shadowColor = 'rgba(0,0,0,0.5)';

        drawRoundedRect(part.x, part.y, box, box, 4);

        ctx.shadowBlur = 0;
    });
}

function collision(x, y) {
    for (let i = 1; i < snake.length; i++) {
        if (snake[i].x === x && snake[i].y === y) return true;
    }
    return false;
}

function drawRoundedRect(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
}

document.getElementById('btnAceptar').addEventListener('click', () => {
    document.getElementById('gameover').style.display = 'none';
    clearInterval(game);
    starGame();
    game = setInterval(drawGame, 100);
});

document.getElementById('bienvenida').style.display = 'flex';

document.getElementById('btnJugar').addEventListener('click', () => {
    document.getElementById('bienvenida').style.display = 'none';
    starGame();
    clearInterval(game); 
    game = setInterval(drawGame, 100);
});

starGame();
drawGame();