# Homepage film source record

All seven sequences are illustrative stock footage, not a record of one shipment or Geo Genesis vehicles. Edits: trims, local H.264 compression without audio, and a subdued grade. No stock media is resold or made available as standalone downloads from the UI.

| Sequence | Source / permitted use |
| --- | --- |
| Arrival from air | [Plane landing on the track in the airport](https://mixkit.co/free-stock-video/plane-landing-on-the-track-in-the-airport-4007/), Mixkit Stock Video Free License |
| Airport unloading | [People Unloading the Cargo on the Airplane](https://www.pexels.com/video/people-unloading-the-cargo-on-the-airplane-5696874/), Pexels license |
| Freight rail | [A Cargo Train Passing by](https://www.pexels.com/video/a-cargo-train-passing-by-8780497/), Pexels license |
| Port transfer | [Cargo ship full of containers](https://mixkit.co/free-stock-video/cargo-ship-full-of-containers-4011/), Mixkit Stock Video Free License |
| Sea passage | [Aerial Footage Of A Cargo Ship At Sea Loaded With Containers](https://www.pexels.com/video/aerial-footage-of-a-cargo-ship-at-sea-loaded-with-containers-2943126/), Pexels license |
| Truck loading | [Loading Cargo on Truck](https://www.pexels.com/video/loading-cargo-on-truck-10472290/), Pexels license |
| Departure by road | [A semi truck is driving down the road](https://www.pexels.com/video/a-semi-truck-is-driving-down-the-road-17899033/), Pexels license |

## 3D models

| Model | Source | License | Changes |
| --- | --- | --- | --- |
| Cargo aircraft (assets/models/cargo-747.glb) | Boeing 747-8 from github.com/kalmykov/fr24-3d-models (models/b748.glb) | GPL-2.0, full text in assets/models/cargo-747.LICENSE.txt | Converted to glTF 2.0, baked to the scene's scale and axis, landing gear and duplicate faces removed, forward cargo-door opening cut, textures to WebP |
| Container ship, trailer, train (rendered into assets/film/ship-*, truck-*, train-*) | Modelled procedurally for Geo Genesis in Blender | Own work | — |
| Aircraft in assets/film/plane-* | Same Boeing 747-8 as above | GPL-2.0 | Rendered in Blender with Geo Genesis titles |
| Truck tractor (rendered into assets/film/truck-*) | "Volvo FH16" by liebherr996litronic, Sketchfab | CC-BY-4.0 | Repainted navy, rendered in Blender with a modelled Geo Genesis trailer |

## Film textures and lighting

| Asset | Source | License |
| --- | --- | --- |
| Sky and studio lighting (kloofendal_48d_partly_cloudy_puresky, studio_small_09) | polyhaven.com | CC0 |
| Surface textures (asphalt_02, aerial_grass_rock, leafy_grass, rocky_trail, concrete_floor_02, rusty_painted_metal) | polyhaven.com | CC0 |
| Cloud sprite (assets/film/cloud.webp) and fallback studio light | npm @pmndrs/assets | CC0 |

## Office map

| Asset | Source | License |
| --- | --- | --- |
| Map library (assets/vendor/maplibre) | MapLibre GL JS 6.23.0 | BSD-3-Clause |
| Satellite imagery (loaded live) | Sentinel-2 cloudless 2016 by EOX IT Services GmbH, s2maps.eu | CC BY 4.0, attribution shown on the map |
| Roads, buildings, place names (loaded live) | OpenFreeMap, data © OpenStreetMap contributors | ODbL, attribution shown on the map |
| Country outlines (assets/film/office-countries.geojson) | Natural Earth via npm world-atlas | Public domain |
