// Vertex buffers, camera and material offsets. Rebuild with pack.py.
window.geometry = {
  "url": "./scene.bin?v=c075cffd2f",
  "items": {
    "fracture": {
      "start": 0,
      "size": 2297010,
      "codec": "zip",
      "kind": "mesh",
      "vertices": 785731,
      "indices": 910362,
      "origin": [
        -1.937000036239624,
        -8.0032958984375,
        -0.30300000309944153
      ],
      "span": [
        3.874000072479248,
        10.774295806884766,
        1.3029999732971191
      ]
    },
    "iron": {
      "start": 2297010,
      "size": 1451702,
      "codec": "zip",
      "kind": "mesh",
      "vertices": 798828,
      "indices": 1020756,
      "origin": [
        -1.7605900764465332,
        -12.079999923706055,
        -0.30300000309944153
      ],
      "span": [
        3.5211801528930664,
        14.85099983215332,
        1.3029999732971191
      ]
    },
    "lake": {
      "start": 3748712,
      "size": 2854249,
      "codec": "zip",
      "kind": "mesh",
      "vertices": 658845,
      "indices": 753984,
      "origin": [
        -1360.0,
        -24.182588577270508,
        -1360.0
      ],
      "span": [
        2720.0,
        25.62175178527832,
        2720.0
      ]
    },
    "keys": {
      "start": 6602961,
      "size": 152177,
      "codec": "zip",
      "kind": "camera"
    },
    "relics": {
      "start": 6755138,
      "size": 32007,
      "codec": "zip",
      "kind": "table",
      "width": 2228
    },
    "turbulence": {
      "start": 6787145,
      "size": 982542,
      "codec": "zip",
      "kind": "volume",
      "width": 64
    }
  }
}
Object.assign(window.geometry.items, window.materials)
