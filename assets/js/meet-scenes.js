// Four schematic tasks in a 640 x 280 workspace. The paths are illustrations,
// independent of the recordings linked from each scene.
export function illustrator(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  canvas.width = 1280;
  canvas.height = 560;
  ctx.scale(2, 2);
  ctx.lineCap = ctx.lineJoin = "round";
  const palette = getComputedStyle(canvas);
  let blue, paper, accent, ink;

  function path(points, color = blue, weight = 2, fill = null) {
    ctx.beginPath();
    points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
    ctx.lineWidth = weight;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function joint(x, y, radius, color) {
    ctx.beginPath();
    ctx.arc(x,y,radius,0,2*Math.PI);
    ctx.fillStyle = paper;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x,y,radius*.38,0,2*Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Two equal links: the elbow lies on the perpendicular bisector of base to wrist.
  function arm(base, x, y, direction, length = 133) {
    const wrist = x - direction * 30;
    const dx = wrist - base, dy = y - 219;
    const distance = Math.hypot(dx,dy);
    const offset = direction * Math.sqrt(Math.max(0, length**2 - (distance/2)**2)) / distance;
    const elbow = [base + dx/2 + dy*offset, 219 + dy/2 - dx*offset];
    const chain = [[base,219],elbow,[wrist,y]];
    path([[base-31,242],[base-19,217],[base+19,217],[base+31,242]], ink, 3, paper);
    path(chain, blue, 21);
    path(chain, paper, 15);
    for (const s of [-1,1]) {
      path([[wrist,y],[x-13*direction,y+s*14],[x,y+s*14]],ink,5);
    }
    joint(base,219,16,ink);
    joint(...elbow,15,blue);
    joint(wrist,y,10,ink);
  }

  function trace(point) {
    ctx.save();
    ctx.setLineDash([2,7]);
    ctx.globalAlpha = .55;
    path(Array.from({length: 65}, (_,i) => point(i/64)),accent,2);
    ctx.restore();
  }

  const scenes = {
    arms(t) {
      const center = u => [320-43*Math.cos(u*2*Math.PI),154-42*Math.sin(u*2*Math.PI)];
      trace(center);
      const [x,y] = center(t);
      path([[x-54,y-20],[x+54,y-20],[x+54,y+20],[x-54,y+20]],accent,3,paper);
      joint(x,y,9,accent);
      arm(96,x-54,y,1);
      arm(544,x+54,y,-1);
    },
    sample(t) {
      const arc = u => [237+177*u,182-94*Math.sin(Math.PI*u)];
      const [x,y] = arc(t);
      trace(arc);
      for (const slot of [237,414]) {
        path([[slot-28,211],[slot-28,241],[slot+28,241],[slot+28,211]],blue,3);
      }
      path([[x-13,y-22],[x+13,y-22],[x+13,y+40],[x-13,y+40]],accent,3,paper);
      path([[x-16,y-25],[x+16,y-25]],accent,7);
      path([[x-5,y+24],[x+5,y+24]],accent,13);
      arm(116,x-13,y,1,145);
    },
    drawer(t) {
      const open = Math.min(1,t*2);
      const lift = Math.max(0,t*2-1);
      const front = 370-135*open;
      path([[369,241],[369,67],[555,67],[555,241]],ink,3,paper);
      path([[front,168],[503,168],[503,224],[front,224]],blue,3,paper);
      path([[front,156],[front,234]],blue,7);
      path([[front-15,181],[front,181],[front,210],[front-15,210]],ink,3,paper);
      const x = front+77, y = 145-82*lift;
      path([[x-21,y-21],[x+21,y-21],[x+21,y+21],[x-21,y+21]],accent,3,paper);
      path([[369,67],[555,67],[555,239],[369,239]],ink,3,paper);
      arm(98,front-15,196,1,126);
      arm(550,333,145-82*lift,-1,140);
    },
    fold(t) {
      // Orthographic projection of the two sleeves rotating about the seams.
      const turn = Math.PI*t;
      for (const side of [-1,1]) {
        const seam = 320+side*65;
        const x = seam+side*61*Math.cos(turn), rise = Math.sin(turn)*55;
        path([[seam,72],[x,102-rise],[x-side*16,142-rise],[seam,129]],accent,3,paper);
        arm(side < 0 ? 91 : 549,x,121-rise,-side,148);
      }
      path([[255,72],[296,63],[307,78],[333,78],[344,63],[385,72]],accent,3);
      path([[255,72],[255,224],[385,224],[385,72]],accent,3);
      path([[266,214],[374,214]],accent,1);
    }
  };

  return (scene, fraction) => {
    blue = palette.getPropertyValue("--drawing");
    paper = palette.getPropertyValue("--paper");
    accent = palette.getPropertyValue("--detail");
    ink = palette.getPropertyValue("--ink");
    ctx.clearRect(0,0,640,280);
    ctx.globalAlpha = .13;
    ctx.fillStyle = blue;
    for (let x=20; x<640; x+=20) for (let y=22; y<250; y+=20) ctx.fillRect(x,y,2,2);
    ctx.globalAlpha = .38;
    path([[35,243],[605,243]],ink,1);
    ctx.globalAlpha = 1;
    scenes[scene](.5-.5*Math.cos(fraction*Math.PI));
  };
}
