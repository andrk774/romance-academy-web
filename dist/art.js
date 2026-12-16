// Draw the desktop and room backdrops on a low-resolution pixel grid.
function paint(canvas, room, phase = 0, weather = 0, decor = 0) {
  const c = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height;
  const box = (x, y, a, b, color) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), a, b);
  };
  const pal = [
    ["#70c9ff", "#e1d9ff", "#ffdae7"],
    ["#599cff", "#c1eaff", "#fff0d6"],
    ["#946ac9", "#fa99b2", "#ffcd86"],
    ["#191647", "#403282", "#aa66ae"],
  ][phase];
  let seed = 447;
  const rand = (n) => {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((seed / 2147483647) * n);
  };
  const skyline = (start, end, base) => {
    for (let x = 0; x < w;) {
      const size = 9 + rand(18),
        y = base - rand(43);
      box(x, y, size, h, start);
      box(x + 3, y - 3, size - 6, 4, start);
      for (let j = y + 5; j < base; j += 7)
        for (let k = x + 2; k < x + size - 3; k += 5)
          if (rand(3)) box(k, j, 3, 3, end);
      x += size + 2;
    }
  };
  const cloud = (x, y, size) => {
    for (let i = 0; i < 9; i++) {
      let r = (3 + rand(10)) * size;
      box(x + i * 6 * size, y - r, 12 * size, r, "#fff5ffd9");
      box(x + i * 6 * size, y, 10 * size, 3 * size, "#decfffaa");
    }
  };
  const gradient = c.createLinearGradient(0, 0, 0, h);
  pal.forEach((p, i) => gradient.addColorStop(i / 2, p));
  box(0, 0, w, h, gradient);
  for (let i = 0; i < 60; i++) {
    let x = rand(w),
      y = rand(h);
    box(x, y, 1, 1, "white");
    if (i % 7 === 0) {
      box(x - 2, y, 5, 1, "white");
      box(x, y - 3, 1, 7, "white");
    }
  }
  for (let i = 0; i < 14; i++)
    cloud(rand(w) - 30, rand(h * 0.68) + 10, 1 + rand(2));
  if (phase === 3) box(0, 0, w, h, "#24175899");
  skyline("#977accaa", "#fdd6ee", h - 24);
  skyline("#644d9ccc", "#ffcfe8", h + 10);
  function tree(x, y) {
    box(x, y, 5, 72, "#724778");
    box(x - 11, y + 8, 13, 4, "#724778");
    for (let k = 0; k < 30; k++) {
      let a = x + rand(54) - 29,
        b = y + rand(25) - 18;
      box(a, b, 14, 10, "#d96baf");
      box(a - 2, b - 4, 16, 9, "#ff9acf");
      box(a + 1, b - 5, 9, 4, "#ffd2ec");
    }
  }
  if (room === "sky") {
    tree(4, h - 47);
    tree(w - 16, h - 50);
    return;
  }
  if (room === 0) {
    return;
  }
  if ([5, 6, 9].includes(room)) {
    box(0, 155, w, 45, "#bc9cba");
    for (let i = 0; i < w; i += 40) box(i, 155, 1, 45, "#896a98");
    if (room === 5) {
      for (let i = 0; i < w; i += 9) box(i, 113, 2, 44, "#595892");
      box(0, 111, w, 4, "#484873");
      box(0, 147, w, 3, "#726797");
    }
    if (room === 6) {
      tree(39, 85);
      tree(260, 88);
      box(75, 132, 100, 15, "#934376");
      box(70, 146, 110, 5, "#ffc89a");
      for (let x of [78, 166]) box(x, 151, 5, 12, "#6b406c");
    }
    if (room === 9) {
      for (let i = 0; i < 4; i++) {
        let x = i * 81;
        box(
          x,
          65 + rand(30),
          79,
          90,
          ["#7065ab", "#9572bb", "#dc859e", "#7c5b92"][i],
        );
        box(x + 6, 108, 66, 44, "#38375a");
        for (let j = x; j < x + 80; j += 10)
          box(j, 101, 10, 10, j % 20 < 10 ? "#fff3c9" : "#eb6688");
        box(x + 15, 84, 48, 14, "#ffe4a8");
        c.fillStyle = "#69385e";
        c.font = "bold 9px monospace";
        c.fillText(["CAFE", "CINEMA", "ROKKO", "BOOKS"][i], x + 19, 94);
      }
    }
  } else {
    const colors = [
      "",
      "#ffe4c4",
      "#ffe6ee",
      "#ecd4ad",
      "#bce1dc",
      "",
      "",
      "#97abc4",
      "#ddbde8",
    ];
    box(0, 0, w, 130, colors[room]);
    box(0, 124, w, 76, "#b98182");
    for (let y = 130; y < 200; y += 12) box(0, y, w, 1, "#885a75");
    for (let x = 10; x < 320; x += 63) {
      box(x, 9, 53, 65, "#835e85");
      box(x + 2, 11, 49, 60, pal[0]);
      box(x + 3, 46, 46, 24, pal[1]);
      box(x + 24, 11, 3, 60, "#fff1ec");
      box(x, 30, 53, 3, "#fff1ec");
    }
    function desk(x, y) {
      box(x + 3, y, 4, 30, "#694775");
      box(x + 64, y, 4, 30, "#694775");
      box(x, y, 72, 9, "#8d5669");
      box(x, y - 3, 72, 5, "#ffcd9c");
    }
    function shelf(x) {
      box(x, 20, 66, 116, "#835563");
      for (let y = 24; y < 132; y += 22) {
        box(x + 3, y, 60, 18, "#493953");
        for (let j = 4; j < 57; j += 6) {
          let a = 10 + rand(8);
          box(
            x + j,
            y + 18 - a,
            5,
            a,
            ["#ee9d9c", "#819cb7", "#dc7c95", "#f9e4ba"][rand(4)],
          );
        }
      }
    }
    switch (room) {
      case 1:
        box(0, 85, w, 40, "#8f5061");
        box(14, 26, 60, 44, "#fff9da");
        box(26, 32, 36, 30, "#c76561");
        box(29, 35, 30, 24, "#fff9da");
        box(29, 60, 30, 4, "#e04f50");
        for (let i = 0; i < 5; i++) box(33 + i * 5, 64, 2, 13, "white");
        box(0, 168, w, 3, "white");
        box(158, 125, 4, 75, "white");
        break;
      case 2:
        shelf(242);
        desk(13, 109);
        desk(125, 130);
        box(24, 95, 32, 11, "#80a090");
        box(20, 89, 32, 6, "#fffcec");
        break;
      case 3:
        for (let x of [0, 68, 186, 254]) shelf(x);
        desk(100, 134);
        break;
      case 4:
        for (let x of [4, 82, 190, 240]) {
          desk(x, 111 + (x % 35));
          box(x + 12, 98 + (x % 35), 9, 10, "#fff4cc");
          box(x + 9, 96 + (x % 35), 15, 2, "#ae5648");
        }
        break;
      case 7:
        for (let x of [3, 82, 164, 244]) {
          desk(x, 110);
          box(x + 8, 65, 52, 43, "#dfd3cb");
          box(x + 13, 70, 42, 29, "#1f3049");
          for (let j = 0; j < 4; j++)
            box(x + 17, 74 + j * 5, rand(25) + 5, 2, "#72ffc6");
          box(x + 43, 102, 5, 2, "#40ce90");
        }
        break;
      case 8:
        box(5, 100, 165, 51, "#875e86");
        box(7, 91, 162, 44, decor ? "#9474c4" : "#e897a3");
        box(10, 85, 52, 18, "#fffae4");
        desk(225, 102);
        box(241, 66, 8, 32, "#705066");
        box(228, 55, 34, 19, decor ? "#fff683" : "#ee9aad");
        if (decor) {
          for (let j = 0; j < 12; j++)
            box(j * 28, 7 + rand(12), 6, 6, "#fff470");
        }
        break;
    }
  }
  if (phase > 1) box(0, 0, w, h, phase === 3 ? "#1a11588c" : "#e458512e");
  if (weather === 1) box(0, 0, w, h, "#56558433");
}
function icon(id) {
  const patterns = {
    chat: [
      "01111110",
      "13333331",
      "13131331",
      "13333331",
      "12222221",
      "01121110",
      "00110000",
      "01000000",
    ],
    play: [
      "01000000",
      "01210000",
      "01221000",
      "01322100",
      "01322210",
      "01221100",
      "01210000",
      "01100000",
    ],
    gear: [
      "00011000",
      "01122110",
      "01233210",
      "12311321",
      "12311321",
      "01233210",
      "01122110",
      "00011000",
    ],
    heart: [
      "01100110",
      "12211221",
      "13222221",
      "12222221",
      "01222210",
      "00122100",
      "00011000",
    ],
    disk: [
      "11111111",
      "12333321",
      "12331321",
      "12222221",
      "12333321",
      "12311321",
      "12333321",
      "11111111",
    ],
    mail: [
      "00000000",
      "11111111",
      "13333331",
      "12133121",
      "13211231",
      "13322331",
      "11111111",
    ],
    book: [
      "01111110",
      "12222210",
      "12333210",
      "12222210",
      "12333210",
      "12222210",
      "13333310",
      "01111110",
    ],
    star: [
      "00011000",
      "00122100",
      "11122111",
      "12322221",
      "01222210",
      "01222210",
      "12211221",
      "01100110",
    ],
    bag: [
      "00111100",
      "00100100",
      "01111110",
      "12222221",
      "12322321",
      "12222221",
      "12222221",
      "11111111",
    ],
    pad: [
      "00000000",
      "01100110",
      "12211221",
      "13122231",
      "11123121",
      "13122221",
      "12011021",
      "11000011",
    ],
    note: [
      "00011111",
      "00012221",
      "00012111",
      "00012001",
      "01112011",
      "12212121",
      "12210110",
      "01100000",
    ],
    pc: [
      "11111111",
      "13333331",
      "13222231",
      "13222231",
      "13333331",
      "11111111",
      "00133100",
      "01111110",
    ],
    folder: [
      "01110000",
      "12221110",
      "11111111",
      "13333321",
      "12222221",
      "12222221",
      "12222221",
      "11111111",
    ],
    map: [
      "00001100",
      "00112210",
      "11221221",
      "12122211",
      "12312131",
      "12331331",
      "11231111",
      "00110000",
    ],
  };
  const [shape, tint] = id.split(":");
  let rects = "";
  (patterns[shape] || patterns.star).forEach((row, y) =>
    [...row].forEach((v, x) => {
      if (+v)
        rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${["", "#402661", tint ? "#" + tint : "#ff68aa", "#fffddd"][v]}"/>`;
    }),
  );
  return (
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" shape-rendering="crispEdges">${rects}</svg>`,
    )
  );
}

// Extra costume and eyelid layers are drawn in the original sprite coordinate space.
function costume(actor, layer, id, style, blink) {
  if (!actor.naturalWidth) return;
  const width = actor.naturalWidth,
    height = actor.naturalHeight;
  const scale = Math.min(
    actor.clientWidth / width,
    actor.clientHeight / height,
  );
  layer.width = width;
  layer.height = height;
  layer.style.width = width * scale + "px";
  layer.style.height = height * scale + "px";
  const ctx = layer.getContext("2d");
  const polygon = (pts, color) => {
    ctx.beginPath();
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#562057";
    ctx.stroke();
  };
  const file = actor.src.split("/").pop(),
    books = /carry/.test(file);
  const eyes =
    id === "sully"
      ? [31, 51, 50, 9]
      : id === "monika"
        ? [67, 80, 68, 7]
        : books
          ? [76, 92, 64, 9]
          : null;
  if (blink && eyes) {
    const [a, b, y, d] = eyes;
    for (const x of [a, b]) {
      ctx.fillStyle = "#ffb299";
      ctx.fillRect(x - d / 2 - 1, y - d / 2 - 1, d + 2, d + 3);
      ctx.fillStyle = "#64244f";
      ctx.fillRect(x - d / 2, y, d, 2);
    }
  }
  if (!style) return;
  const color = style === 1 ? "#54dfc9" : "#ed6989",
    trim = style === 1 ? "#efffe7" : "#ffdf95";
  if (id === "sully") {
    polygon(
      [
        [27, 76],
        [36, 76],
        [41, 86],
        [48, 76],
        [55, 76],
        [60, 97],
        [58, 113],
        [24, 113],
        [22, 96],
      ],
      color,
    );
    ctx.fillStyle = trim;
    ctx.font = "bold 18px monospace";
    ctx.fillText("7", 36, 105);
  } else if (id === "monika") {
    polygon(
      [
        [55, 126],
        [92, 126],
        [106, 168],
        [77, 176],
        [38, 164],
      ],
      color,
    );
    polygon(
      [
        [54, 157],
        [103, 158],
        [104, 162],
        [49, 161],
      ],
      trim,
    );
  } else if (books) {
    polygon(
      [
        [59, 128],
        [89, 135],
        [111, 151],
        [124, 163],
        [96, 170],
        [65, 169],
        [47, 159],
      ],
      color,
    );
    polygon(
      [
        [51, 154],
        [78, 162],
        [117, 158],
        [120, 161],
        [79, 165],
        [50, 157],
      ],
      trim,
    );
  }
}
