import { init } from 'z3-solver';
import Phaser from 'phaser';
import EasyStar from 'easystarjs';

// ---- Z3 Setup ----
let cowX = 6, cowY = 6; // defaults

// ---- Phaser Scenes ----
var my = { sprite: {} };

class Load extends Phaser.Scene {
    constructor() { super("loadScene"); }

    preload() {
        this.load.setPath("./assets/");
        this.load.image("purple", "purple_townie.png");
        this.load.image("tilemap_tiles", "tilemap_packed.png");
        this.load.tilemapTiledJSON("three-farmhouses", "three-farmhouses.tmj");
    }

    create() {
        this.scene.start("pathfinderScene");
    }
}

class PathfinderScene extends Phaser.Scene {
    constructor() { super("pathfinderScene"); }

    init() {
        this.TILESIZE = 16;
        this.SCALE = 2.0;
        this.TILEWIDTH = 40;
        this.TILEHEIGHT = 25;
    }

    create() {
        this.map = this.add.tilemap("three-farmhouses", this.TILESIZE, this.TILESIZE, this.TILEHEIGHT, this.TILEWIDTH);
        this.tileset = this.map.addTilesetImage("kenney-tiny-town", "tilemap_tiles");

        this.groundLayer = this.map.createLayer("Ground-n-Walkways", this.tileset, 0, 0);
        this.treesLayer  = this.map.createLayer("Trees-n-Bushes",    this.tileset, 0, 0);
        this.housesLayer = this.map.createLayer("Houses-n-Fences",   this.tileset, 0, 0);

        // Place the cow using Z3's computed tile position
        my.sprite.purpleTownie = this.add.sprite(
            cowX * this.TILESIZE,
            cowY * this.TILESIZE,
            "purple"
        ).setOrigin(0, 0);

        this.cameras.main.setBounds(0, 0, this.map.widthInPixels, this.map.heightInPixels);
        this.cameras.main.setZoom(this.SCALE);

        console.log(`Phaser: Sprite rendered at tile (${cowX}, ${cowY})`);
    }

    update() {}
}

// ---- Boot Phaser ----
async function main() {
    const { Context } = await init();
    const { Solver, Int, And } = new Context("main");

    const solver = new Solver();
    const x = Int.const('x');
    const y = Int.const('y');

    solver.add(And(x.gt(5), x.lt(10), y.gt(5), y.lt(20)));

    if (await solver.check() === "sat") {
        const model = solver.model();
        cowX = parseInt(model.eval(x).toString());
        cowY = parseInt(model.eval(y).toString());
        console.log(`Z3: Cow placed at tile x=${cowX}, y=${cowY}`);
    }

    new Phaser.Game({
        parent: 'phaser-game',
        type: Phaser.CANVAS,
        render: { pixelArt: true },
        width: 1280,
        height: 800,
        scene: [Load, PathfinderScene]
    });
}

main().catch((error) => {
    console.error("Failed to start Z3 + Phaser demo:", error);
});
