export class IsoUtils {
    static TILE_WIDTH_HALF = 32;
    static TILE_HEIGHT_HALF = 16;

    // Convert Grid (x,y) to Screen (x,y)
    static gridToIso(x: number, y: number): { x: number, y: number } {
        const isoX = (x - y) * this.TILE_WIDTH_HALF;
        const isoY = (x + y) * this.TILE_HEIGHT_HALF;
        return { x: isoX, y: isoY };
    }

    // Convert Screen (x,y) to Grid (x,y)
    static isoToGrid(screenX: number, screenY: number): { x: number, y: number } {
        const y = (screenY / this.TILE_HEIGHT_HALF - screenX / this.TILE_WIDTH_HALF) / 2;
        const x = (screenY / this.TILE_HEIGHT_HALF + screenX / this.TILE_WIDTH_HALF) / 2;
        return { x: Math.floor(x), y: Math.floor(y) };
    }
}
