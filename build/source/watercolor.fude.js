// 水彩：縁の揺れた薄い面を何枚も重ね、縁に絵の具をためる
// inside を true にすると、囲んだ内側を塗る
const POINTS = [[0, 0, 0.3], [120, -50, 1], [240, 30, 0.6], [360, -20, 0.1]];
const rad = a => a * Math.PI / 180;

// 縁を内と外になめらかに揺らす。edge の点は [x, y, 濃さ, 縁の向き]
const ragged = (edge, amount) => {
  let w = 0;
  return edge.map(([x, y, p, a]) => {
    w = w * 0.7 + (Math.random() - 0.5) * amount;
    return [x - Math.sin(rad(a)) * w, y + Math.cos(rad(a)) * w, p, a];
  });
};
// 濃さに、場所によるむらを付ける。縁の濃さは、面の内側へなめらかに広がる
const uneven = edge => {
  const [turns, start] = [1 + Math.floor(Math.random() * 4), Math.random() * 360];
  return edge.map(([x, y, p], i) => {
    const wave = 0.5 + 0.5 * Math.sin(rad(start + 360 * turns * i / edge.length));
    return [x, y, (0.35 + 0.65 * p) * wave * wave];
  });
};

const wash = (edge, amount, color, opacity) => {
  const base = ragged(edge, amount);
  return [
    fill({ brush: 'plain', points: base.map(([x, y, p]) => [x, y, 0.35 + 0.65 * p]), color, opacity: opacity * 0.5, curve: true }),
    range(5).map(() => fill({ brush: 'plain', points: uneven(ragged(edge, amount * 1.5)), color, opacity: opacity * 0.45, curve: true })),
    stroke({ brush: 'plain', points: [...base, base[0]].map(([x, y, p]) => [x, y, 0.3 + 0.7 * p * Math.random()]), color, width: 4, opacity: opacity * 0.5, curve: true }),
  ];
};

const watercolor = ({ points = POINTS, color = '#333333', width = 50, opacity = 0.8, curve = true, inside = false } = {}) => {
  if (inside) return wash(along({ points: [...points, points[0]], step: 10, curve }).slice(1), 7, color, opacity);
  // 線の両側をたどって、細長い面にする
  const path = along({ points, step: Math.max(5, width / 5), curve });
  const border = ([x, y, p, a], turn) => {
    const h = width / 2 * Math.max(0.1, p) ** 0.5;
    return [x + Math.cos(rad(a + turn)) * h, y + Math.sin(rad(a + turn)) * h, p, a + turn - 90];
  };
  const [first, last] = [path[0], path[path.length - 1]];
  return wash([
    ...path.map(q => border(q, -90)), ...[-45, 0, 45].map(t => border(last, t)),
    ...path.map(q => border(q, 90)).reverse(), ...[135, 180, 225].map(t => border(first, t)),
  ], Math.min(7, width / 7), color, opacity);
};
