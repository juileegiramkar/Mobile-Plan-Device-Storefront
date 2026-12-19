# Phone catalog data

`phones.json` holds 1,255 Android and iOS smartphones released 2018–2021, with
their real specifications: display, chipset, memory configurations, battery,
cameras, weight, network support and colors.

## Source

Built by `npm run data:import` (see `scripts/import-phones.ts` and
`src/lib/catalog/parse-phone.ts`) from the open dataset
[ilyasozkurt/mobilephone-brands-and-models](https://github.com/ilyasozkurt/mobilephone-brands-and-models)
at commit `4ba61b2`, which was collected from GSMArena in 2021.

## License

The data in this folder is derived from that dataset and is distributed under
the **GNU General Public License v3.0**; see [`LICENSE`](./LICENSE). The rest of
this repository is under the MIT license in the root `LICENSE` file.

## What was changed

- Kept phones with a release date, a listed price, memory configurations and a
  battery rating. Tablets, watches and feature phones were dropped.
- Prices are the dataset's listed price, converted to US dollars with 2021
  exchange rates when no dollar price was listed, then rounded up to `.99`.
- The dataset lists one price per model. Prices for larger storage or RAM
  configurations are estimated with typical step-ups (see `priceVariants`).
- `mainCameraMp` is the highest-resolution rear camera, as the source lists it.
- Color names are kept as listed and mapped to a 20-color palette for the
  generated product images. Product photos from the source are not used.
- `featuredScore` is an editorial ranking for the "Featured" sort (recency,
  brand, 5G and price tier), not sales data.
