/**
 * @extends {Animation}
 * The New Level Animation
 */
class NewLevelAnimation extends Animation {

    constructor(canvas, level, callback) {
        super();
        
        this.canvas     = canvas;
        this.level      = level;
        this.callback   = callback;
        
        this.blinks     = 0;
        this.blocksGame = true;
        this.blinkTimer = 150;
        this.endTime    = 2000;
        this.clearAll   = true;
    }

    animate() {
        let calc  = Math.round(this.time * 0.03),
            pos   = calc < 17.15 ? calc - 2 : 15;

        this.canvas.clear();
        this.canvas.fill(0.8);

        // 🔹 SOLO el nombre del nivel
        this.canvas.drawText({
            text : Data.getLevelName(this.level),
            size : 2.5,
            pos  : { x: pos, y: 17.3 }
        });

        // ❌ Número amarillo eliminado
    }
}
