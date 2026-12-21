# Photoreal film: plan and status

Decision (Dec 2026): reach the reference level with pre-rendered photoreal frames (Blender, Cycles) that the page plays by scroll position, forward and back. The live 3D scene stays as the current site until the whole film is finished and approved.

Story order (unchanged): trailer, ship, train, aircraft, then the white About section.

## Look (from the two references)
- One clear, realistic object per shot; clean light or deep-blue backgrounds, not whole ports or airports.
- Ship: top-down drone view on deep blue water with a white wake.
- Truck: clean side view on a light background; the trailer is the visual benchmark.
- Scene changes through clouds; the last frame hands over to the white page in one scroll motion.

## Pipeline
- Blender 5.3 as a Python module (`pip install bpy==5.3.1` in a venv).
- Scripts live outside the site; frames are rendered at 540x960 (phone) and 960x540 (desktop), converted to WebP into `docs/assets/film/<scene>-p|l/NNN.webp` (and `dist/`).
- Preview page: `docs/ka/film-preview.html` (not linked from the site, noindex).

## Status
- Ship scene: container ship (CC BY 4.0, RM02, Sketchfab) with a Geo Genesis container on the top tier, ocean with moving waves, V-shaped wake, camera descending. 96 frames per format.
- Next: trailer scene, crane handoff onto the ship, train, aircraft (747-8 model already prepared), cloud transitions, then swap the home film.


## Status 2026-12-21

- Truck scene (phone frames): rendered, on the preview page.
- Ship scene (phone frames): rendered, on the preview page.
- Wide-screen frames: not yet rendered; wide screens show the phone frames centred.
- Next: crane handoff, train, aircraft, cloud transitions, then the hand-off into About.
