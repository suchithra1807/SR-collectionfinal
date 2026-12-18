# SR FIORA product display

Customers choose a fabric type (Viscose, Satin, Crepe), then a design, then see its products as
photographs. There is no mannequin recolouring.

- **Viscose, satin and crepe**: Designs 01, 02 and 03, four products each.
- Each product is a row in `products` (for the bag, checkout and orders) and a photograph in the design display.
  Prices are ranges: viscose ₹3,550–₹4,050, satin ₹2,845–₹3,204, crepe ₹2,295–₹2,544.

## Where the content lives
- The live site reads designs and products from Supabase (`fiora_designs`, `fiora_products`).
  Sellers add and remove products in the seller dashboard, Designs tab, under SR FIORA.
- If the database cannot be read, the site falls back to `public/assets/fiora/catalog.json`.
- The seed rows in the migration point at the same images in `public/assets/fiora/products/`.

## Rebuilding the images and catalogue
    python3 tools/fiora/build_catalog.py <source-folder> public/assets/fiora

`<source-folder>` holds the original photographs, in the folders named in `products.json`:
`viscose design 1/`, `design no.2 SRF iora/`, `design no.3 SR fiora/`,
`satin_design_01/` to `satin_design_03/`, `crepe_design_01/` to `crepe_design_03/`.
Each image is resized to at most 1400 px and saved as JPG.

## Files
- `products.json`: which products belong to which design, with their names and source files.
- `build_catalog.py`: makes the web images and writes `catalog.json`.
- `source/`: the original satin, crepe and viscose photographs from the first upload.
