import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { imageViews, shoes } from "../db/catalog";

const tops = [397, 308, 395, 428, 393, 394];

async function main() {
  await Promise.all(shoes.map(async (shoe, index) => {
    const directory = `public/images/shoes/${shoe.slug}`;
    await mkdir(directory, { recursive: true });
    const input = sharp(`docs/concepts/${shoe.slug}.png`);
    for (const view of imageViews) {
      const image = input.clone();
      if (view.name === "overview") image.resize(view.width, view.height);
      else image.extract({
        left: view.name === "upper-detail" ? 200 : 102,
        top: view.name === "upper-detail" ? tops[index] : 675,
        width: view.width,
        height: view.height,
      });
      await image.webp({ quality: 86 }).toFile(`${directory}/${view.name}.webp`);
    }
  }));
}

main().catch(error => { console.error(error); process.exitCode = 1; });
