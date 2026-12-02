'use strict';

function makeNavigation(width, depth, furniture) {
  const radius = .24;
  const byId = Object.fromEntries(furniture.map(item => [item.id,item]));
  const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
  const center = item => {
    const box = byId[item.target];
    return box ? { x: box.x + box.w / 2, y: box.y + box.d / 2 } : { x: item.x, y: item.y };
  };
  const distance = (point, item) => {
    const box = byId[item.target];
    if (!box) return Math.hypot(point.x - item.x, point.y - item.y);
    return Math.hypot(
      Math.max(box.x - point.x, 0, point.x - box.x - box.w),
      Math.max(box.y - point.y, 0, point.y - box.y - box.d),
    );
  };
  const reach = item => item.target ? .93 : .92;
  function canStand(x, y, other) {
    if (x < .27 || y < .27 || x > width - .27 || y > depth - .27) return false;
    if (other && Math.hypot(x - other.x, y - other.y) < .54) return false;
    return !furniture.some(box => Math.hypot(
      Math.max(box.x - x, 0, x - box.x - box.w),
      Math.max(box.y - y, 0, y - box.y - box.d),
    ) < radius);
  }
  function segmentIsOpen(from, to, other, padding, ignored = null) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const lengthSquared = dx * dx + dy * dy;
    if (!lengthSquared) return true;

    const crossesCircle = (x, y, r) => {
      const t = Math.min(1, Math.max(0, ((x - from.x) * dx + (y - from.y) * dy) / lengthSquared));
      return (from.x + dx * t - x) ** 2 + (from.y + dy * t - y) ** 2 < r * r;
    };
    const crossesRectangle = (left, top, right, bottom) => {
      if (!dx && (from.x <= left || from.x >= right)) return false;
      if (!dy && (from.y <= top || from.y >= bottom)) return false;
      const x1 = dx ? (left - from.x) / dx : -Infinity;
      const x2 = dx ? (right - from.x) / dx : Infinity;
      const y1 = dy ? (top - from.y) / dy : -Infinity;
      const y2 = dy ? (bottom - from.y) / dy : Infinity;
      return Math.max(0, Math.min(x1,x2), Math.min(y1,y2)) <
        Math.min(1, Math.max(x1,x2), Math.max(y1,y2));
    };
    if (other && crossesCircle(other.x, other.y, .54)) return false;
    const minX = Math.min(from.x, to.x);
    const maxX = Math.max(from.x, to.x);
    const minY = Math.min(from.y, to.y);
    const maxY = Math.max(from.y, to.y);
    // Inflate the furniture by the player's radius using two strips and four corner circles.
    return !furniture.some(({id,x,y,w,d}) => {
      if (id===ignored) return false;
      const right = x + w;
      const bottom = y + d;
      if (maxX <= x - padding || minX >= right + padding || maxY <= y - padding || minY >= bottom + padding) return false;
      return crossesRectangle(x - padding,y,right + padding,bottom) ||
        crossesRectangle(x,y - padding,right,bottom + padding) ||
        crossesCircle(x,y,padding) || crossesCircle(right,y,padding) ||
        crossesCircle(x,bottom,padding) || crossesCircle(right,bottom,padding);
    });
  }

  function clearSegment(from,to,other) {
    return canStand(to.x,to.y,other) && segmentIsOpen(from,to,other,radius);
  }

  function canInteract(from,item,margin=0) {
    if (distance(from,item)>reach(item)-margin) return false;
    const box=byId[item.target];
    const point=box?{x:clamp(from.x,box.x,box.x+box.w),y:clamp(from.y,box.y,box.y+box.d)}:center(item);
    return segmentIsOpen(from,point,null,.045,item.target);
  }

  function findPath(from, destination, other, interaction = null) {
    if (!interaction && !canStand(destination.x,destination.y,other)) return null;
    const step = .32;
    const cols = Math.ceil(width / step);
    const rows = Math.ceil(depth / step);
    const pointAt = index => ({ x: (index % cols + .5) * step, y: (Math.floor(index / cols) + .5) * step });
    const nearby = point => Math.hypot(point.x - destination.x, point.y - destination.y);
    const goal = point => interaction ? canInteract(point,interaction,.045) : nearby(point) <= .25 && clearSegment(point,destination,other);
    if (!interaction && clearSegment(from, destination, other)) return [destination];
    if (goal(from)) return [];

    const scores = new Float64Array(cols * rows).fill(Infinity);
    const previous = new Int16Array(cols * rows).fill(-1);
    const open = new Set();
    const result = [];
    const startCol = Math.floor(from.x / step);
    const startRow = Math.floor(from.y / step);
    for (let y = Math.max(0, startRow - 2); y <= Math.min(rows - 1, startRow + 2); y++) {
      for (let x = Math.max(0, startCol - 2); x <= Math.min(cols - 1, startCol + 2); x++) {
        const index = y * cols + x;
        const p = pointAt(index);
        if (!clearSegment(from, p, other)) continue;
        scores[index] = Math.hypot(p.x - from.x, p.y - from.y);
        open.add(index);
      }
    }
    while (open.size) {
      let current;
      let best = Infinity;
      for (const index of open) {
        const value = scores[index] + nearby(pointAt(index));
        if (value < best) { current = index; best = value; }
      }
      open.delete(current);
      const p = pointAt(current);
      if (goal(p)) {
        for (let index = current; index !== -1; index = previous[index]) result.push(pointAt(index));
        result.reverse();
        if (!interaction) result.push(destination);
        const waypoints = [];
        let start = from;
        for (let i = 0; i < result.length; i++) {
          let end = i;
          while (end + 1 < result.length && clearSegment(start, result[end + 1], other)) end++;
          start = result[end];
          waypoints.push(start);
          i = end;
        }
        return waypoints;
      }
      for (const [dx, dy] of [[1,0], [-1,0], [0,1], [0,-1], [1,1], [-1,1], [1,-1], [-1,-1]]) {
        const x = current % cols + dx;
        const y = Math.floor(current / cols) + dy;
        if (x < 0 || x >= cols || y < 0 || y >= rows) continue;
        const next = y * cols + x;
        const cost = scores[current] + step * Math.hypot(dx, dy);
        if (cost >= scores[next] || !clearSegment(p, pointAt(next), other)) continue;
        scores[next] = cost;
        previous[next] = current;
        open.add(next);
      }
    }
    return null;
  }

  return { byId, center, distance, reach, canStand, canInteract, clearSegment, findPath };
}

const House = (() => {
  const view = { width: 900, height: 554, x: 430, y: 139, tileX: 27.2, tileY: 13.5 };
  const width = 14;
  const depth = 12;
  const project = (x, y, z = 0) => ({
    x: view.x + (x - y) * view.tileX,
    y: view.y + (x + y) * view.tileY - z,
  });
  const unproject = (x, y) => ({
    x: ((x - view.x) / view.tileX + (y - view.y) / view.tileY) / 2,
    y: ((y - view.y) / view.tileY - (x - view.x) / view.tileX) / 2,
  });
  const furniture = [
    { id: 'bed', type: 'bed', x: .56, y: .58, w: 4.06, d: 2.86 },
    { id: 'bedside', type: 'bedside', x: 4.9, y: .58, w: 1.12, d: 1.16 },
    { id: 'wardrobe', type: 'wardrobe', x: .44, y: 4.02, w: 1.17, d: 1.58 },
    { id: 'divider', type: 'divider', x: .1, y: 5.82, w: 2.12, d: .24 },
    { id: 'sofa', type: 'sofa', x: .52, y: 7.02, w: 1.63, d: 3.54 },
    { id: 'tea-table', type: 'table', x: 2.66, y: 7.78, w: 1.06, d: 1.90 },
    { id: 'radio', type: 'radio', x: .48, y: 10.9, w: 1.12, d: .85 },
    { id: 'living-plant', type: 'plant', x: 2.14, y: 11.1, w: .64, d: .61, color: 'terracotta' },
    { id: 'kitchen-divider', type: 'divider', x: 6.82, y: .04, w: .23, d: 1.84 },
    { id: 'pantry', type: 'pantry', x: 7.22, y: .42, w: 1.17, d: 1.30 },
    { id: 'sink', type: 'sink', x: 8.46, y: .42, w: 2.40, d: 1.30 },
    { id: 'stove', type: 'stove', x: 10.96, y: .42, w: 2.61, d: 1.30 },
    { id: 'dining-table', type: 'dining', x: 10.49, y: 3.51, w: 2.02, d: 1.53 },
    { id: 'trash-bin', type: 'bin', x: 13.05, y: 2.82, w: .66, d: .61 },
    { id: 'dining-stool', type: 'stool', x: 11.48, y: 5.33, w: .75, d: .66 },
    { id: 'drying-rack', type: 'rack', x: 7.42, y: 6.91, w: .94, d: 1.68 },
    { id: 'wash-tub', type: 'wash', x: 10.20, y: 6.26, w: 1.57, d: 1.38 },
    { id: 'fold-table', type: 'fold', x: 12.06, y: 8.70, w: 1.48, d: 1.58 },
    { id: 'house-storage', type: 'chest', x: 9.05, y: 10.64, w: 1.55, d: .94 },
    { id: 'laundry-plant', type: 'plant', x: 12.93, y: 11.01, w: .63, d: .67, color: 'blue' },
  ];
  const chores = [
    { id: 'dust', category:'dust', label: 'Sweep the dust', room: 'Living room', x: 4.44, y: 8.53, tool: 'broom', pose: 'sweep', ms: 1200, energy: CharacterEnergy.costs.house.dust, bubble: 21, line: 'That floor feels lovely underfoot.' },
    { id: 'spill', category:'stain', label: 'Mop the spill', room: 'Kitchen', x: 8.61, y: 3.36, tool: 'mop', pose: 'mop', ms: 1400, energy: CharacterEnergy.costs.house.spill, bubble: 22, line: 'All dry. We can walk through now.' },
    { id: 'rubbish', category:'trash', label: 'Pick up the wrappers', room: 'Bedroom', x: 4.87, y: 4.26, tool: 'hands', pose: 'pick', ms: 900, energy: CharacterEnergy.costs.house.rubbish, bubble: 24, line: 'A little less clutter.' },
    { id: 'dishes', label: 'Wash the dishes', room: 'Kitchen', target: 'sink', tool: 'sponge', pose: 'dishes', ms: 1550, energy: CharacterEnergy.costs.house.dishes, bubble: 80, line: 'Clean dishes, ready for dinner.' },
    { id: 'laundry', label: 'Wash the clothes', room: 'Laundry area', target: 'wash-tub', tool: 'soap', pose: 'wash', ms: 1600, energy: CharacterEnergy.costs.house.laundry, bubble: 56, line: 'The clean clothes are in the basket. Let’s take them to the folding table.' },
    { id: 'fold', label: 'Fold the laundry', room: 'Laundry area', target: 'fold-table', tool: 'hands', pose: 'fold', ms: 1400, energy: CharacterEnergy.costs.house.fold, bubble: 61, line: 'Everything’s folded and ready to put away.' },
    { id: 'bedmake', category:'organize', label: 'Make the bed', room: 'Bedroom', target: 'bed', tool: 'hands', pose: 'fold', ms: 1050, energy: CharacterEnergy.costs.house.bedmake, bubble: 55, line: 'The bed is ready for tonight.' },
    { id: 'wipe', category:'furniture', label: 'Wipe the table', room: 'Living room', target: 'tea-table', tool: 'cloth', pose: 'wipe', ms: 1050, energy: CharacterEnergy.costs.house.wipe, bubble: 53, line: 'Now we can set out the tea.' },
    { id: 'organize', category:'organize', label: 'Put away the books', room: 'Living room', target: 'radio', tool: 'hands', pose: 'pick', ms: 1050, energy: CharacterEnergy.costs.house.organize, bubble: 52, line: 'Everything back in its place.' },
    { id: 'cook', label: 'Cook a meal', room: 'Kitchen', target: 'stove', tool: 'hands', pose: 'cook', ms: 1650, energy: CharacterEnergy.costs.house.cook, bubble: 91, line: 'The curry smells like home.' },
  ];
  const rests = [
    {id:'sit',kind:'rest',label:'Rest on the daybed',target:'sofa',pose:'sit',seat:[.69,.77],marker:[0,.84,44]},
    {id:'chair',kind:'rest',label:'Rest on the kitchen stool',target:'dining-stool',pose:'sit',seat:[.55,.55],marker:[0,0,38]},
    {id:'sleep',kind:'rest',label:'Nap on the bed',target:'bed',pose:'sleep',seat:[.60,.52],marker:[-.43,.52,67]},
  ];
  const tools = [
    { id: 'hands', label: 'Hands', key: '1' },
    { id: 'broom', label: 'Broom', key: '2' },
    { id: 'mop', label: 'Mop', key: '3' },
    { id: 'sponge', label: 'Sponge', key: '4' },
    { id: 'soap', label: 'Laundry soap', key: '5' },
    { id: 'cloth', label: 'Cleaning cloth', key: '6' },
  ];
  const navigation = makeNavigation(width, depth, furniture);
  return { view, width, depth, furniture, chores, rests, tools, project, unproject, ...navigation };
})();
