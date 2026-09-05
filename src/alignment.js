(function(root){
'use strict';

// Geometry is independent of the DOM and never changes its input rectangles.
function snapLayout({ rect, peers = [], mode = 'move', scale = 1, altKey = false,
  previous = {}, thresholdPx = 6, releasePx = 9, board = { width: 1200, height: 700 } }) {
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const zoom = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const minimum = { width: 220, height: 180 };
  const resizing = mode === 'resize';
  // Clamp before finding candidates; never clamp an accepted candidate afterward.
  const result = { ...rect };
  result.width = clamp(result.width, minimum.width, board.width);
  result.height = clamp(result.height, minimum.height, board.height);
  result.x = clamp(result.x, 0, board.width - minimum.width);
  result.y = clamp(result.y, 0, board.height - minimum.height);
  if (resizing) {
    result.width = Math.min(result.width, board.width - result.x);
    result.height = Math.min(result.height, board.height - result.y);
  } else {
    result.x = Math.min(result.x, board.width - result.width);
    result.y = Math.min(result.y, board.height - result.height);
  }
  if (altKey) return { rect: result, guides: [], lock: {} };

  const others = peers.filter(peer => peer.id !== rect.id &&
    ['x', 'y', 'width', 'height'].every(key => Number.isFinite(peer[key])));
  const accepted = [], lock = {};
  for (const axis of ['x', 'y']) {
    const size = axis === 'x' ? 'width' : 'height';
    const cross = axis === 'x' ? 'y' : 'x';
    const crossSize = axis === 'x' ? 'height' : 'width';
    const property = resizing ? size : axis;
    const rawValue = result[property];
    const lower = resizing ? minimum[size] : 0;
    const upper = resizing ? board[size] - result[axis] : board[size] - result[size];
    const candidates = [];

    function add(value, kind, peer, sourceAnchor, targetAnchor, position) {
      if (!Number.isFinite(value) || value < lower || value > upper) return;
      const peerId = peer ? peer.id : 'canvas';
      const key = [axis, mode, peerId, kind, sourceAnchor, targetAnchor].join(':');
      candidates.push({ key, axis, property, value, kind, peer, position,
        sourceAnchor, targetAnchor, distance: Math.abs(value - rawValue) * zoom,
        // A nearby card wins only after equal snapping distance and alignment type.
        separation: peer ? Math.abs(result[cross] + result[crossSize] / 2 - peer[cross] - peer[crossSize] / 2) : 0,
        rank: kind === 'size' ? 2 : kind === 'center' ? 1 : 0 });
    }

    function alignTo(position, kind, peer, targetAnchor) {
      if (resizing) {
        // Compare the handle's displacement, not the center's half displacement.
        const value = kind === 'center' ? 2 * (position - result[axis]) : position - result[axis];
        add(value, kind, peer, kind === 'center' ? 'center' : 'end', targetAnchor, position);
      } else if (kind === 'center') {
        add(position - result[size] / 2, kind, peer, 'center', targetAnchor, position);
      } else {
        for (const [anchor, offset] of [['start', 0], ['end', result[size]]]) {
          add(position - offset, kind, peer, anchor, targetAnchor, position);
        }
      }
    }

    alignTo(0, 'edge', null, 'start');
    alignTo(board[size] / 2, 'center', null, 'center');
    alignTo(board[size], 'edge', null, 'end');
    for (const peer of others) {
      alignTo(peer[axis], 'edge', peer, 'start');
      alignTo(peer[axis] + peer[size] / 2, 'center', peer, 'center');
      alignTo(peer[axis] + peer[size], 'edge', peer, 'end');
      if (resizing) add(peer[size], 'size', peer, 'size', 'size', null);
    }

    // Optional hysteresis: stay attached through 9 screen px, attach within 6 px.
    const held = candidates.find(candidate => candidate.key === previous[axis] && candidate.distance <= releasePx);
    const nearest = candidates.filter(candidate => candidate.distance <= thresholdPx)
      .sort((a, b) => a.distance - b.distance || a.rank - b.rank || a.separation - b.separation ||
        (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))[0];
    const winner = held || nearest;
    if (winner) {
      result[property] = winner.value;
      lock[axis] = winner.key;
      accepted.push(winner);
    }
  }

  const guides = accepted.map(candidate => {
    const { axis, peer, kind } = candidate;
    const cross = axis === 'x' ? 'y' : 'x';
    const size = axis === 'x' ? 'width' : 'height';
    const crossSize = axis === 'x' ? 'height' : 'width';
    if (kind === 'size') {
      return { axis, kind, peerId: peer.id, size: result[size],
        primary: { from: result[axis], to: result[axis] + result[size], cross: result[cross] + result[crossSize] },
        reference: { from: peer[axis], to: peer[axis] + peer[size], cross: peer[cross] + peer[crossSize] } };
    }
    return { axis, kind, peerId: peer?.id || null, at: candidate.position,
      from: peer ? Math.min(result[cross], peer[cross]) : 0,
      to: peer ? Math.max(result[cross] + result[crossSize], peer[cross] + peer[crossSize]) : board[crossSize],
      sourceAnchor: candidate.sourceAnchor, targetAnchor: candidate.targetAnchor };
  });
  return { rect: result, guides, lock };
}

const api={snapLayout};root.ClassBoardLayout=api;if(typeof module!=='undefined')module.exports=api;

})(globalThis);
