import { build } from 'vite';

async function run() {
    try {
        await build();
        console.log("Success");
    } catch (err) {
        console.error("CAUGHT VITE BUILD ERROR:");
        console.error(err);
        process.exit(1);
    }
}

run();
