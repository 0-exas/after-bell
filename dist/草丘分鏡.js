// 首頁草丘的捲動分鏡。意圖寫在 專案文件/分鏡稿.md，這裡是換算後的關鍵幀（百分比）。
// 由草丘工作室「存回專案」寫入。
window.MeadowStoryboard = {
  "version": 1,
  "length": 18,
  "appearance": {
    "meadow": {
      "cameraHeight": 0.9,
      "cameraX": 9,
      "cameraZ": -12,
      "tilt": 13,
      "pan": 2,
      "fov": 54,
      "haze": 0.5,
      "lookStrength": 1.15,
      "hillHeight": 10.3,
      "hillWidth": 38.5,
      "hillX": -25,
      "relief": 0.1,
      "grassDensity": 1,
      "grassLength": 13,
      "signDensity": 3,
      "signOpacity": 50,
      "waveAmplitude": 1.25,
      "wind": 1.05,
      "shadowLevel": 0.76,
      "cloudOffset": 29,
      "cloudDepth": -52,
      "lightPower": 1,
      "lightAngle": -16,
      "sunHeight": 46.5,
      "sunColor": "#fffbed",
      "caseSky": 0.72,
      "caseScatter": 1,
      "starGlare": 1,
      "starStretch": 1.35,
      "terminalColor": "#071676",
      "skyColor": "#1254a1",
      "grassColor": "#72a838",
      "cloudColor": "#ffffff",
      "codeColor": "#e1f7f5",
      "asciiLevel": 0.85,
      "entry": 1.85,
      "load": 2.1,
      "rainDensity": 2.95,
      "growth": 1.25,
      "waveDirection": "away"
    },
    "spirits": {
      "tilt": 0,
      "rate": 1.25,
      "curl": 1.75,
      "blur": 0.7,
      "bloom": 0.75,
      "spin": 0,
      "openingSpeed": 1.35,
      "pixelSize": 38,
      "pixelBend": 125,
      "pixelRadius": 35,
      "lightWidth": 280,
      "lightLength": 0.85,
      "lightHead": 373,
      "markScale": 55,
      "markX": 0,
      "markY": -3,
      "pixelFilter": false,
      "bloomColor": "#4271ff",
      "motion": "pitch",
      "heights": [
        [
          0.1,
          0,
          0,
          0,
          0,
          0
        ],
        [
          0,
          0,
          0,
          0,
          0,
          0
        ],
        [
          0,
          0,
          0,
          0,
          0,
          0
        ],
        [
          0,
          0,
          0,
          0,
          0,
          0,
          0
        ]
      ]
    },
    "grille": "#b3aa94",
    "music": {
      "tracks": {
        "home": {
          "gain": 1.15
        }
      }
    }
  },
  "marks": [
    {
      "label": "頁首",
      "t": 0
    },
    {
      "label": "電腦課",
      "t": 9
    },
    {
      "label": "滿行",
      "t": 36.8
    },
    {
      "label": "消行裂解",
      "t": 37
    },
    {
      "label": "充能",
      "t": 47
    },
    {
      "label": "主機",
      "t": 51
    },
    {
      "label": "亮屏",
      "t": 71
    },
    {
      "label": "出盒",
      "t": 75
    },
    {
      "label": "選片",
      "t": 87
    }
  ],
  "entry": {
    "duration": 5.8,
    "id": "entry",
    "kind": "model",
    "name": "電腦進場",
    "keys": [
      {
        "t": 0,
        "y": 2.4,
        "z": 1.2,
        "ry": -9,
        "opacity": 1
      },
      {
        "t": 40,
        "y": 0.95,
        "z": 0.5,
        "ry": -4,
        "opacity": 1
      },
      {
        "t": 100
      }
    ]
  },
  "tracks": [
    {
      "id": "title",
      "kind": "ui",
      "name": "After Bell",
      "keys": [
        {
          "t": 0,
          "x": 0,
          "y": -1.5,
          "z": 0,
          "scale": 1,
          "rx": 0,
          "ry": 0,
          "rz": 0,
          "bend": 0,
          "opacity": 1,
          "layer": -1,
          "ease": "smooth"
        },
        {
          "t": 4.5,
          "x": 0,
          "y": -31,
          "z": 0,
          "scale": 0.9,
          "rx": 0,
          "ry": 0,
          "rz": 0,
          "bend": 0,
          "opacity": 0,
          "layer": -1
        }
      ]
    },
    {
      "id": "camera",
      "kind": "camera",
      "name": "鏡頭",
      "keys": [
        {
          "t": 0,
          "ry": 2.147,
          "rx": 1.005,
          "ease": "smooth"
        },
        {
          "t": 4.8,
          "ry": 2.147,
          "rx": 1.005,
          "ease": "smooth"
        },
        {
          "t": 9,
          "x": -0.7,
          "y": 0.25,
          "z": 3.3,
          "rx": -10,
          "ry": 32,
          "rz": 30,
          "fov": 18,
          "ease": "hold"
        }
      ]
    },
    {
      "id": "computer",
      "kind": "model",
      "name": "Presario 電腦",
      "keys": [
        {
          "t": 0,
          "x": 9.3,
          "z": -6.795,
          "scale": 4.78,
          "ry": -21,
          "y": 0.6,
          "rx": 12,
          "spin": 0,
          "ease": "smooth"
        },
        {
          "t": 2.3,
          "x": 9.3,
          "z": -6.795,
          "scale": 4.78,
          "ry": -21,
          "y": 0.6,
          "rx": 12,
          "spin": 0,
          "ease": "smooth"
        },
        {
          "t": 8.4,
          "x": 9.3,
          "z": -6.795,
          "scale": 4.78,
          "ry": -21,
          "y": 0.6,
          "rx": 12,
          "spin": 360,
          "ease": "smooth"
        },
        {
          "t": 9,
          "x": 9.3,
          "z": -6.795,
          "scale": 4.78,
          "ry": -21,
          "y": 0.6,
          "rx": 12,
          "spin": 360,
          "ease": "smooth"
        },
        {
          "t": 17,
          "x": 9.3,
          "z": -6.795,
          "scale": 4.78,
          "ry": 0,
          "y": 0.6,
          "rx": 0,
          "spin": 360,
          "ease": "smooth"
        }
      ]
    },
    {
      "id": "keyboard",
      "kind": "model",
      "name": "鍵盤",
      "keys": [
        {
          "t": 0,
          "x": 0,
          "y": 0,
          "z": 0,
          "rx": 0,
          "ry": 0,
          "rz": 0,
          "ease": "hold"
        }
      ]
    },
    {
      "id": "ghost",
      "kind": "effect",
      "name": "其他部件透視",
      "keys": [
        {
          "t": 0,
          "amount": 0,
          "vanish": 0,
          "ease": "smooth"
        },
        {
          "t": 2.6,
          "amount": 0,
          "vanish": 0,
          "ease": "smooth"
        },
        {
          "t": 4.2,
          "amount": 100,
          "vanish": 0,
          "ease": "smooth"
        },
        {
          "t": 5.7,
          "amount": 100,
          "vanish": 100,
          "ease": "smooth"
        },
        {
          "t": 40.4,
          "amount": 100,
          "vanish": 100,
          "ease": "smooth"
        },
        {
          "t": 45,
          "amount": 34,
          "vanish": 0,
          "ease": "smooth"
        },
        {
          "t": 48,
          "amount": 0,
          "vanish": 0
        }
      ]
    },
    {
      "id": "float",
      "kind": "effect",
      "name": "漂浮幅度",
      "keys": [
        {
          "t": 0,
          "amount": 100,
          "ease": "hold"
        },
        {
          "t": 4.5,
          "amount": 100,
          "ease": "smooth"
        },
        {
          "t": 9,
          "amount": 30,
          "ease": "smooth"
        },
        {
          "t": 16,
          "amount": 0
        }
      ]
    },
    {
      "id": "lesson-copy",
      "kind": "effect",
      "name": "電腦課文案",
      "keys": [
        {
          "t": 0,
          "amount": 0,
          "ease": "hold"
        },
        {
          "t": 9,
          "amount": 0,
          "ease": "linear"
        },
        {
          "t": 12.1,
          "amount": 29,
          "ease": "linear"
        },
        {
          "t": 22.9,
          "amount": 68,
          "ease": "linear"
        },
        {
          "t": 33.7,
          "amount": 100,
          "ease": "hold"
        }
      ]
    },
    {
      "id": "lesson",
      "kind": "effect",
      "name": "電腦課",
      "keys": [
        {
          "t": 0,
          "amount": 0,
          "ease": "hold"
        },
        {
          "t": 9,
          "amount": 0,
          "ease": "linear"
        },
        {
          "t": 36.8,
          "amount": 100,
          "ease": "hold"
        }
      ]
    },
    {
      "id": "crt-tray",
      "kind": "effect",
      "name": "光碟托盤",
      "keys": [
        {
          "t": 0,
          "amount": 0
        },
        {
          "t": 85.4,
          "amount": 0
        },
        {
          "t": 87.6,
          "amount": 100
        }
      ]
    },
    {
      "id": "disc-route",
      "kind": "flight",
      "name": "出片路線",
      "keys": [
        {
          "t": 75,
          "gap": 0.3
        },
        {
          "t": 79.8
        },
        {
          "t": 87
        }
      ]
    }
  ],
  "layout": {
    "Breath": [
      4.1211780442156645,
      9.28171921205809,
      -2.2806687585486696,
      -0.11268668529038067,
      0.04554117861989827,
      0.05053552082139208,
      0.9912990835986322
    ],
    "Tower": [
      6.985136859550678,
      1.474008808676789,
      1.313993402261901,
      -0.13638091423451854,
      -0.1467188785614627,
      -0.09110424852086298,
      0.9754864595716706
    ],
    "KeyboardPivot": [
      2.860608203829994,
      12.408527522293578,
      5.963586701052545,
      0.08433491041153288,
      -0.04602687254259162,
      -0.11557676005979524,
      0.988641068550112
    ],
    "MousePlay": [
      27.953834875830857,
      14.221738409584383,
      10.462501766722546,
      0.3879844195551528,
      0.12192043877189987,
      0.051862283922727924,
      0.9120930875181747
    ],
    "SpeakerL": [
      0,
      0,
      0,
      0,
      0,
      0,
      1
    ],
    "SpeakerR": [
      0,
      0,
      0,
      0,
      0,
      0,
      1
    ],
    "cordLengths": {
      "KeyboardLead": 114,
      "MouseLead": 105,
      "VideoLead": 82,
      "AudioLead": 111,
      "Stereo_link": 102,
      "DC_supply": 84
    }
  },
  "opening": {
    "hold": 1,
    "pass": 0.8,
    "accel": 1.65,
    "scan": 15,
    "span": 46,
    "solid": 12,
    "mesh": 0.72,
    "code": 1,
    "ambient": 0.17,
    "mist": 0.85,
    "pulse": 2.3,
    "halo": 1.15,
    "ascii": 32,
    "dawn": 15,
    "wave": 50,
    "focus": 46,
    "charge": 28,
    "flare": 0.9,
    "print": 21,
    "wakeTime": 4.2,
    "pull": 1.65,
    "split": 0.085,
    "defocus": 1.15,
    "prism": 0.2,
    "prismRange": 1,
    "prismColors": [
      "#fd085d",
      "#adfe16",
      "#ffea00"
    ],
    "ripple": "click",
    "inkPrism": 0.45,
    "glassStart": 38,
    "glassEnd": 84,
    "idleCycle": 7.6,
    "idleWidth": 0.86,
    "idleTrail": 19.5,
    "idleReach": 16,
    "idlePrism": 0.7,
    "idleCable": 1.6,
    "idleBlue": 0.215,
    "idleLines": 0.98,
    "idleLamp": 0.75,
    "idleSpill": 3,
    "idleLift": 4.2,
    "hintWait": 3,
    "hintLight": 1,
    "hintRim": 0.3,
    "hintLine": 2.3,
    "hintRough": 1.4,
    "hintSize": 0.85,
    "hintSpan": 1.2,
    "hintPace": 100,
    "hintTextX": 0,
    "hintTextY": 2
  },
  "coverEnd": 4.5,
  "flightPath": 3,
  "composition": {
    "fov": 67.79,
    "base": 29.7,
    "distance": 81.9,
    "lensX": -6,
    "lensY": 7.6,
    "lensYaw": 43.3,
    "lensPitch": -12.3,
    "lensRoll": -11.1
  },
  "compositionTall": {
    "fov": 73.7,
    "base": 29.7,
    "distance": 55.5,
    "lensX": 26,
    "lensY": 4.3,
    "lensYaw": 43.5,
    "lensPitch": -22,
    "lensRoll": -12
  },
  "orbit": {
    "pivot": [
      2,
      20,
      3
    ],
    "shots": [
      {
        "t": 63,
        "yaw": 13,
        "pitch": -10,
        "roll": 0,
        "height": 64,
        "fov": 42,
        "width": 0,
        "aim": 0.12
      },
      {
        "t": 70,
        "yaw": 3,
        "pitch": -8,
        "roll": 0,
        "height": 60,
        "fov": 43,
        "width": 66,
        "aim": 0.8
      },
      {
        "t": 75,
        "yaw": -7,
        "pitch": -5,
        "roll": 0,
        "height": 47,
        "fov": 44,
        "width": 58,
        "aim": 1
      },
      {
        "t": 77.2,
        "yaw": -20,
        "pitch": -10,
        "roll": 2,
        "height": 82,
        "fov": 48,
        "width": 108,
        "aim": 0.6
      },
      {
        "t": 79.8,
        "yaw": -58,
        "pitch": -13,
        "roll": 5,
        "height": 98,
        "fov": 48,
        "width": 128,
        "aim": 0.1
      },
      {
        "t": 82,
        "yaw": -150,
        "pitch": -10,
        "roll": 7,
        "height": 96,
        "fov": 48,
        "width": 128,
        "aim": 0
      },
      {
        "t": 84.2,
        "yaw": -247,
        "pitch": -17,
        "roll": 0,
        "height": 98,
        "fov": 41,
        "width": 132,
        "aim": 0
      }
    ],
    "entry": [
      [
        -12,
        25.7,
        -2
      ],
      [
        -12,
        25.7,
        8
      ],
      [
        -12,
        25.7,
        18
      ],
      [
        -14,
        24.2,
        31
      ],
      [
        -21,
        20.5,
        43
      ],
      [
        -33,
        18.5,
        50
      ]
    ],
    "loop": [
      [
        9.8,
        22.9,
        51.2
      ],
      [
        -25,
        19,
        37
      ],
      [
        -61,
        21,
        9
      ],
      [
        -79,
        29,
        -24
      ],
      [
        -72,
        39,
        -56
      ],
      [
        -42,
        47,
        -79
      ],
      [
        0,
        49,
        -86
      ],
      [
        43,
        44,
        -72
      ],
      [
        76,
        35,
        -40
      ],
      [
        97,
        25,
        4
      ],
      [
        88.4,
        41.6,
        18.1
      ],
      [
        76,
        47.3,
        30.5
      ],
      [
        42.9,
        30.1,
        51.2
      ]
    ],
    "halo": {
      "radius": 63,
      "height": 27,
      "wave": 6,
      "from": 22,
      "step": 57
    },
    "wide": [
      0,
      39,
      80,
      119,
      157,
      197
    ],
    "tall": [
      0,
      50,
      92,
      130,
      164,
      200
    ]
  }
};
