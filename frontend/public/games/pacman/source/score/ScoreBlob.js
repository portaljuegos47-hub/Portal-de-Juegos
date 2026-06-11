/**
 * @extends {Blob}
 * The Score Blob (vidas) Class
 */
class ScoreBlob extends Blob {
    
    /**
     * The ScoreBlob constructor
     * @param {number} number
     */
    constructor(number) {
        super();
        this.init(Board.boardCanvas);
        
        // VIDA POSICIONADA JUNTO A "VIDAS"
        // (posicion original, abajo del tablero)
        this.tile = { x: 20.5 + number * 1.4, y: 31.8 };

        this.x    = Board.getTileCenter(this.tile.x);
        this.y    = Board.getTileCenter(this.tile.y);
        this.dir  = Board.startingDir;
    }
    
    /**
     * Limpia la vida (Pac-Man pequeño)
     */
    clear() {
        this.ctx.clearRect(
            this.x - this.radius,
            this.y - this.radius,
            this.radius * 2,
            this.radius * 2
        );
    }
}
