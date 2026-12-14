Quick start: put the bought model file (FBX, glTF or GLB) in this folder, then run:  npm run model
That converts and compresses it into bike.glb, which the site loads automatically.

Drop a licensed motorcycle model here as bike.glb (glTF binary, ideally under 10 MB, Draco/meshopt compressed).
The showroom and scroll tour load it automatically and fall back to the built-in stylised bike if it is missing.
The model is auto-scaled to ~1.95 units long, centred and placed on the floor; materials named like
paint/body/tank/fairing/plastic get recoloured by the colour swatches. Hotspot dots are positioned for a bike
facing +X (front wheel to the right in the Side view) and may need tweaking in Showroom3D.tsx (SPOTS).
Only use a model whose licence allows web use, and credit the author in the site footer if required (e.g. CC BY).
