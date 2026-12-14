// 3D asset manifest. A model goes live when public/models/<slug>/motorcycle.glb exists (build it with
// `npm run model -- <slug> <file>`). Nothing here has been purchased or downloaded yet.
export interface ModelAsset { slug: string; name: string; status: 'not-sourced' | 'needs-purchase' | 'installed'
  source: string | null; author: string | null; licence: string | null; year: string | null; price: string | null; notes: string }
export const MODEL_MANIFEST: ModelAsset[] = [
  { slug: '390-duke', name: 'KTM 390 Duke', status: 'needs-purchase', source: 'https://www.cgtrader.com/3d-models/vehicle/motorcycle/ktm-duke-390-gen-3',
    author: 'see listing', licence: 'Royalty Free (no AI), check web/real-time use before buying', year: 'Gen 3 (2024+), matches 2026 India design', price: 'US$74.50',
    notes: 'Rigged; FBX/OBJ/STL/Blender. Recommended first model.' },
  { slug: '250-duke', name: 'KTM 250 Duke', status: 'not-sourced', source: null, author: null, licence: null, year: null, price: null, notes: 'CGTrader lists a "KTM Duke 250", generation unverified.' },
  { slug: '200-duke', name: 'KTM 200 Duke', status: 'not-sourced', source: null, author: null, licence: null, year: null, price: null, notes: 'No current-generation licensed model found.' },
  { slug: 'rc-390', name: 'KTM RC 390', status: 'not-sourced', source: 'https://www.renderhub.com/bikez-3d/ktm-rc390-2014-2020', author: 'see listing', licence: 'see listing', year: '2014–2020 (older generation)', price: 'US$9.99',
    notes: 'GLB available but not the current RC 390; label as previous generation if used.' },
  { slug: '390-adventure-s', name: 'KTM 390 Adventure', status: 'not-sourced', source: 'https://superhivemarket.com/products/base-model-ktm-390-adv-2023', author: 'see listing', licence: 'see listing', year: '2023 (older generation)', price: 'see listing',
    notes: 'Blender "base model"; detail and licence unverified.' },
  { slug: '390-enduro-r', name: 'KTM 390 Enduro R', status: 'not-sourced', source: null, author: null, licence: null, year: null, price: null, notes: 'No licensed model found.' },
]
