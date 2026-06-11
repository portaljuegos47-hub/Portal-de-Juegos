(function () {
    "use strict";
    
    var display, demo, animations, sounds, scores,
        score, food, fruit, ghosts, blob,
        animation, startTime, actions, shortcuts,
        soundFiles  = [ "start", "death", "eat1", "eat2", "kill" ],
        specialKeys = {
            "8"  : "BS",
            "13" : "Enter",
            "37" : "Left",
            "65" : "Left",
            "38" : "Up",
            "87" : "Up",
            "39" : "Right",
            "68" : "Right",
            "40" : "Down",
            "83" : "Down",
            "16" : "LeftShift"
        };
    
    /* MODIFICACIÓN: Escala el juego para adaptarse a la pantalla */
    function setupResponsiveScaling() {
        var container = document.getElementById("container");
        if (!container) return;

        var baseRect   = container.getBoundingClientRect();
        var baseWidth  = baseRect.width;
        var baseHeight = baseRect.height;

        function resize() {
            var scaleX = window.innerWidth  / baseWidth;
            var scaleY = window.innerHeight / baseHeight;
            var scale  = Math.min(scaleX, scaleY);

            container.style.transform = "translate(-50%, -50%) scale(" + scale + ")";
        }

        window.addEventListener("resize", resize);
        resize();
    }
    
    function gameOver() {
        display.set("Comienza");
        animations.gameOver(() => {
            food   = null;
            fruit  = null;
            ghosts = null;
            blob   = null;
            
            Board.clearAll();
            display.set("gameOver").show();
            scores.setInput();

            /* MODIFICACIÓN: Sincronización de puntos con servidor Python */
            const puntosFinales = score.getScore();
            const usuarioGuardado = localStorage.getItem('usuarioUPPI');
            
            if (usuarioGuardado && puntosFinales > 0) {
                const usuario = JSON.parse(usuarioGuardado);
                
                // 1. Guardar en PostgreSQL local
                fetch('http://127.0.0.1:8000/api/usuario/sumar-puntos', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        correo: usuario.correo,
                        puntos_ganados: puntosFinales
                    })
                })
                .then(respuesta => respuesta.json())
                .then(data => {
                    // 2. Actualizar sesión local con los nuevos valores
                    usuario.puntos = data.puntos_totales;
                    usuario.rango = data.rango;
                    usuario.monedas = data.monedas_totales;
                    localStorage.setItem('usuarioUPPI', JSON.stringify(usuario));
                })
                .catch(error => console.error("Error al guardar puntos en BD:", error));

                // 3. Sincronizar XP global (Función de main.js)
                if (typeof sincronizarXPBaseDeDatos === 'function') {
                    sincronizarXPBaseDeDatos(puntosFinales);
                }
            }
        });
    }
    
    function createPlayers(newLife) {
        ghosts = new Ghosts(newLife ? ghosts : null);
        blob   = new Blob();
        
        blob.draw();
        ghosts.draw();
        animations.ready(() => display.set("playing"));
    }
    
    function blobEating() {
        let tile   = blob.getTile(),
            atPill = food.isAtPill(tile);
        
        if (atPill) {
            let value = food.eatPill(tile),
                total = food.getLeftPills();
            
            fruit.add(total);
            score.pill(value);
            ghosts.resetPenTimer();
            ghosts.checkElroyDots(total);
            
            if (value === Data.energizerValue) {
                ghosts.frighten(blob);
            }
            sounds[blob.getSound()]();
        
        } else if (fruit.isAtPos(tile)) {
            let text = score.fruit();
            fruit.eat();
            animations.fruitScore(text, Board.fruitTile);
        }
        blob.onEat(atPill, ghosts.areFrighten());
    }
    
    function ghostCrash() {
        ghosts.crash(blob.getTile(), (eyesCounter, tile) => {
            let text = score.kill(eyesCounter);
            animations.ghostScore(text, tile);
            sounds.kill();
        }, () => {
            Board.clearGame();
            animations.death(blob, newLife);
            sounds.death();
        });
    }
    
    function newLife() {
        if (!score.died()) {
            gameOver();
        } else {
            display.set("ready");
            createPlayers(true);
        }
    }
    
    function newLevel() {
        animations.newLevel(score.getLevel(), () => {
            food  = new Food();
            fruit = new Fruit();
            
            Board.clearGame();
            food.draw();
            score.draw();
            createPlayers(false);
        });
    }
    
    function requestAnimation() {
        startTime = new Date().getTime();
        animation = window.requestAnimationFrame(() => {
            let time  = new Date().getTime() - startTime,
                speed = time / 16;
            
            if (speed > 5) {
                return requestAnimation();
            }
            
            if (display.isMainScreen()) {
                demo.animate(time, speed);
            } else if (animations.isAnimating()) {
                animations.animate(time);
            } else if (display.isPlaying()) {
                Board.clearGame();
                food.wink();
                fruit.reduceTimer(time);
                ghosts.animate(time, speed, blob);
                let newTile = blob.animate(speed);
                animations.animate(time);
                
                if (newTile) {
                    ghosts.setTargets(blob);
                    blobEating();
                }
                if (food.getLeftPills() === 0) {
                    score.newLevel();
                    animations.endLevel(newLevel);
                }
                ghostCrash();
            }
            requestAnimation();
        });
    }
    
    function cancelAnimation() {
        window.cancelAnimationFrame(animation);
    }
    
    function newGame() {
        display.set("ready").show();
        cancelAnimation();
        
        score = new Score();
        food  = new Food();
        fruit = new Fruit();
        
        demo.destroy();
        Board.drawBoard();
        food.draw();
        score.draw();
        
        createPlayers(false);
        requestAnimation();
        sounds.start();
    }
    
    function togglePause() {
        if (display.isPaused()) {
            display.set("playing");
            animations.endAll();
        } else {
            display.set("paused");
            animations.paused();
        }
    }
    
    function showHighScores() {
        display.set("highScores").show();
        scores.show();
    }
    
    function saveHighScore() {
        if (scores.save(score.getLevel(), score.getScore())) {
            showHighScores();
        }
    }
    
    function createActionsShortcuts() {
        actions = {
            play       : () => newGame(),
            highScores : () => showHighScores(),
            help       : () => display.set("help").show(),
            sound      : () => sounds.toggle(),
            save       : () => saveHighScore(),
            retore     : () => scores.restore(),
            mainScreen : () => display.set("mainScreen").show()
        };
        
        shortcuts = {
            mainScreen : { Enter: "play", Down: "play", H: "highScores", C: "help", M: "sound" },
            playing    : {
                P     : () => togglePause(),
                M     : () => sounds.toggle(),
                Left  : () => blob.makeTurn({ x: -1, y:  0 }),
                Up    : () => blob.makeTurn({ x:  0, y: -1 }),
                Right : () => blob.makeTurn({ x:  1, y:  0 }),
                Down  : () => blob.makeTurn({ x:  0, y:  1 })
            },
            paused     : { P: () => togglePause() },
            gameOver   : { Enter: () => saveHighScore(), LeftShift: () => display.set("mainScreen").show() },
            highScores : { LeftShift: () => display.set("mainScreen").show(), R: () => scores.restore() },
            help       : { B: () => display.set("mainScreen").show() }
        };
    }
    
    function initDomListeners() {
        document.body.addEventListener("click", (e) => {
            let element = Utils.getTarget(e);
            if (actions[element.dataset.action]) {
                actions[element.dataset.action](element.dataset.data || undefined);
                e.preventDefault();
            }
        });
        
        document.addEventListener("keydown", (e) => {
            var key  = e.keyCode,
                code = specialKeys[key] || String.fromCharCode(key);
            
            if (shortcuts[display.get()] && shortcuts[display.get()][code]) {
                if (typeof shortcuts[display.get()][code] === "string") {
                    actions[shortcuts[display.get()][code]]();
                } else {
                    shortcuts[display.get()][code]();
                }
                e.preventDefault();
            }
        });
    }
    
    function onShow() {
        if (!display.isMainScreen()) {
            demo.destroy();
        }
    }
    
    function main() {
        Board.create();
        display    = new Display(onShow);
        demo       = new Demo();
        animations = new Animations();
        sounds     = new Sounds(soundFiles, "pacman.sound", true);
        scores     = new HighScores();
        
        createActionsShortcuts();
        initDomListeners();
        requestAnimation();
        setupResponsiveScaling();
    }
    
    window.addEventListener("load", main, false);
    
}());