// FudeScript  ──  走り書き
// ファイル全体を FudeScript.render() に渡す。外部フォント・画像・筆登録は不要。
canvas({ width: 1920, height: 520 });
const ink = '#151617';
const dry = 1.1;  // かすれ。0.7 で濃墨、1.3 で乾いた筆

// 進行方向に対して筆を少し寝かせる。筆圧と向きに応じて穂先が開く。
const sumi = (points, width, dry = 1) => {
  const min = Math.min, max = Math.max;
  const clamp = x => max(0, min(1, x));
  const rand = () => Math.random() - .5;
  const N = points.length;
  let len = 0, curl = 0;
  const path = points.map(([x, y, p], j) => {
    const a = points[max(0, j-2)], b = points[min(j+2, N-1)];
    const dx = b[0]-a[0], dy = b[1]-a[1], s = Math.hypot(dx, dy) || 1;
    const u = dx/s, v = dy/s;
    if (j > 0) len += Math.hypot(points[j-1][0]-x, points[j-1][1]-y);
    curl = curl*.87 + rand();
    const q = p*(1 + curl*.017 - .15*Math.abs(u*.77 + v*.64));
    const w = width*.5*q, k = .29*Math.sin(len*.013) + .43;
    const swell = curl*.54*dry;
    return [x-v*swell, y+u*swell, q, w*(-v+u*k), w*(u+v*k), len];
  });

  // 毛束ごとに墨の含みを変える。長い払いでは、穂の外側から墨が切れていく。
  const count = 38;
  const bunch = range(count+1).map(i => {
    const r = (i+rand()*.5)/count*2-1, fringe = Math.abs(r);
    const size = width*1.66/count*(1+.85*rand());
    const load = .68+rand()*.74;
    const inkiness = clamp(1.22 - fringe**8*.36 + rand()*.5);
    let flow = 0;
    return stroke({
      brush: 'plain', color: ink, width: size, opacity: inkiness,
      points: path.map(([x,y,p,ox,oy,s]) => {
        const t = s/len;
        flow = flow*.945 + rand()*.118;
        const slip = (flow*.22 + rand()*.025)*dry;
        const f = r + slip + .045*Math.sin(s*.032+r)*fringe**3;
        const contact = load + flow*1.28 + rand()*.4 + p*.64 - (t*.58+.12+fringe**4*.25)*dry;
        return [x+ox*f, y+oy*f, clamp(contact*1.43)*Math.pow(p,.47)];
      })
    });
  });
  const center = stroke({
    brush: 'plain', color: ink, width: width*.74,
    points: path.map(([x,y,p,ox,oy,s]) => [
      x, y, p*clamp((1.25*p+.75-(s/len+.24)*dry*dry)*.93)
    ])
  });
  return [center, bunch];
};

// 軌跡と筆圧を同じ曲線で補間する。始点は [x, y, 筆圧]。
// 各区間は [制御点1のx,y, 制御点2のx,y, 終点のx,y, 制御点1・2と終点の筆圧]。
const swing = (width, a, segments, grain = 1) => {
  const path = [a];
  for (const [x1,y1,x2,y2,x3,y3,p1,p2,p3] of segments) {
    const [x0,y0,p0] = path.at(-1);
    const d = (x,y,u,v) => Math.hypot(x-u, y-v);
    const n = Math.max(5, Math.ceil((d(x0,y0,x1,y1)+d(x1,y1,x2,y2)+d(x2,y2,x3,y3))/3.5));
    for (let j=1; j<=n; j++) {
      const t = j/n, u = 1-t;
      const c = (a,b,c,d) => a*u*u*u + 3*b*u*u*t + 3*c*u*t*t + d*t*t*t;
      path.push([c(x0,x1,x2,x3), c(y0,y1,y2,y3), c(p0,p1,p2,p3)]);
    }
  }
  return sumi(path, width, grain*dry);
};

// 10 文字を 16 画で書く。swing(筆幅, 始点, 曲線の列, 画ごとのかすれ)。
const letters = [
  // F
  swing(76,[295,124,.22],[
    [287,163,225,220,195,270, .91,.98,.94],
    [158,332,100,423,68,446, .98,.55,0]
  ],1.14),
  swing(79,[67,149,.11],[
    [93,213,256,99,473,91, .98,1,.82],
    [537,89,574,83,628,76, .7,.31,.1]
  ],1.09),
  swing(49,[56,309,.12],[
    [114,259,255,233,370,203, .87,.98,0]
  ],1.17),
  // u
  swing(52,[352,242,.23],[
    [352,260,204,408,296,364, .94,.93,.52],
    [344,341,410,241,440,216, .15,.04,.19],
    [454,204,315,429,416,342, .61,.99,.4],
    [452,312,465,288,486,267, .13,.05,0]
  ],.94),
  // d
  swing(57,[573,253,.08],[
    [608,172,521,216,472,298, .23,.78,.98],
    [419,385,481,372,573,253, .74,.22,.03]
  ],.97),
  swing(62,[721,60,.08],[
    [700,98,474,391,573,345, .86,1,.41],
    [604,331,628,299,657,261, .21,.11,.01]
  ],.98),
  // e
  swing(50,[640,299,.11],[
    [741,253,766,163,695,213, .17,.35,.65],
    [626,266,567,415,729,305, .91,1,.55],
    [748,292,762,279,781,267, .29,.14,0]
  ],1.04),
  // S
  swing(80,[953,188,.03],[
    [1126,46,1050,40,955,96, .22,.47,.7],
    [842,161,758,226,879,237, .97,.96,.92],
    [969,245,959,306,870,350, .76,.53,.61],
    [742,413,495,484,839,295, .92,.27,0]
  ],1.07),
  // c
  swing(55,[1112,241,.06],[
    [1198,153,1073,165,1022,282, .25,.81,.96],
    [972,395,1127,302,1206,213, .79,.45,.12]
  ],.91),
  // r
  swing(55,[1118,302,.01],[
    [1153,266,1239,140,1196,183, .16,.32,.56],
    [1157,222,1219,224,1291,170, .97,.43,.12],
    [1218,285,1154,410,1350,224, .82,.93,0]
  ],1),
  // i
  swing(54,[1391,163,.07],[
    [1381,196,1250,379,1354,283, 1,.93,.53],
    [1396,248,1447,191,1482,178, .28,.1,.07]
  ],.93),
  swing(59,[1454,64,.13],[
    [1474,84,1418,110,1394,134, .86,.93,0]
  ],1.1),
  // p
  swing(67,[1482,178,.23],[
    [1473,230,1343,410,1262,467, .93,.91,.01]
  ],1.06),
  swing(57,[1436,244,.14],[
    [1547,147,1614,146,1528,246, .29,.72,.98],
    [1487,305,1345,333,1467,266, .63,.27,0]
  ],.94),
  // t
  swing(67,[1765,47,.14],[
    [1744,117,1446,419,1668,285, .95,.92,.73],
    [1737,244,1815,190,1871,173, .48,.21,0]
  ],1.1),
  swing(53,[1518,133,.12],[
    [1597,90,1780,85,1867,101, .96,.8,.03]
  ],1.13)
];
draw(letters);
