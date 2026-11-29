// This file is a hot-swappable definition of how all the elements
// work. It is re-run when the user requests it.

"use strict";

// Fill a cell with a solid color, with upper left (px, py).
function drawSolid(color, px, py) {
    ctx.fillStyle = color;
    ctx.fillRect(px, py, cellSize, cellSize);
}

// All known element types.
//
// Functions:
//
// - initialize: Optional initializer, called when a cell is created.
//   Given cell data with type already filled in; expected to mutate
//   the dictionary.
// - draw: Given upper-left pixel coordinates of the cell; expected to
//   completely redraw this cell.
// - act: Given a cell dict representing the current cell, take whatever
//   actions this element will take on a time step. The dictionary
//   contains an [x, y] pair under 'pos' and a data dict under 'data',
//   which should always contain a 'type' string matching the element.
//   If mutating a neighbor's data directly, must request a redraw of
//   that neighbor.
//   This function is optional.
//
// Properties:
//
// - hidden: True if this element should not be displayed in the element
//   selector.
// - textFgColor, textBgColor: Text and background color for the label in
//   the element selector.
elements = {
    // The "edge" element is a synthetic element that is "just beyond" the
    // edge of the world.
    'edge': {
        draw: function(data, px, py) {
            throw Error("'edge' element should not be shown.");
        },
        act: function(me) {
            throw Error("'edge' element should not be run.");
        },
        hidden: true,
    },

    'air': {
        textFgColor: 'black',
        textBgColor: 'white',
        draw: function(data, px, py) {
            drawSolid('white', px, py);
        },
        act: function(me) {
            const r = randomRotateQuarter();
            // Looking in each direction, *specifically* starting with
            // two orthogonal directions. (Needed for corner detection
            // below.)
            const dir_look = [north, east, south, west].map((abstract_dir) => {
                const rd = r(abstract_dir);
                return [rd, look(me.pos, rd)];
            });

            // Air along an edge turns to wall running
            // orthogonally. (Doesn't actually matter which direction
            // as long as it's orthogonal.)
            for (const [dir, found] of dir_look) {
                if (found.data.type == 'edge') {
                    set(me.pos, {type: 'wall', dir: rotateRightDir(dir)});
                    return;
                }
            }

            // Air in a wall-corner turns to corner. This is second
            // since otherwise we might get corner (rather than edge)
            // in the world-corner. This means we don't have to check
            // for edge anywhere.
            if (
                dir_look[0][1].data.type == 'wall' && dir_look[1][1].data.type == 'wall' &&
                    dir_look[2][1].data.type != 'wall' && dir_look[3][1].data.type != 'wall'
            ) {
                set(me.pos, make('corner'));
                return;
            }
        },
    },

    // Wall has a built-in direction 'dir' to grow in.
    'wall': {
        textFgColor: 'black',
        textBgColor: '#999',
        initialize: function(data) {
            // Drawn by the user, grow in a random direction.
            data.dir = randomRotateQuarter()(north);
        },
        draw: function(data, px, py) {
            drawSolid('#666', px, py);
        },
        act: function(me) {
            const other = look(me.pos, me.data.dir);
            if (other.data.type == 'air') {
                set(other.pos, structuredClone(me.data));
            }
        },
    },

    // Corner produces crawlers, then becomes quiescent. Stages:
    //
    // 0: born
    // 1: launched fast crawler
    // 2: launched slow crawler and now quiescent
    'corner': {
        textFgColor: 'black',
        textBgColor: '#fef',
        initialize: function(data) {
            data.stage = 0;
        },
        draw: function(data, px, py) {
            const color = {
                0: '#f0f',
                1: '#f8f',
                2: '#fef',
            }
            drawSolid(color[data.stage], px, py);
        },
        act: function(me) {
            const stage = me.data.stage;
            if (stage === 2) {
                return; // quiescent
            }

            const r = randomRotateQuarter();
            // If we're in a corner, send crawlers along the right-hand wall.
            if (
                look(me.pos, r(south)).data.type == 'wall' &&
                    look(me.pos, r(west)).data.type == 'wall' &&
                    look(me.pos, r(east)).data.type == 'air'
            ) {
                if (stage === 0) {
                    set(
                        follow(me.pos, r(east)),
                        {type: 'crawler-fast', dir: r(east), outbound: true}
                    );
                    me.data.stage = 1; // ready to send slow crawler
                    redrawCell(me.data, me.pos);
                } else if (stage === 1) {
                    set(
                        follow(me.pos, r(east)),
                        {type: 'crawler-slow', dir: r(east)}
                    );
                    me.data.stage = 2; // all done
                    redrawCell(me.data, me.pos);
                }
            }
        },
    },

    'crawler-slow': {
        textFgColor: 'black',
        textBgColor: '#8d8',
        initialize: function(data) {
            // Drawn by the user, crawl in a random direction.
            data.dir = randomRotateQuarter()(north);
        },
        draw: function(data, px, py) {
            drawSolid('#070', px, py);
        },
        act: function(me) {
            const forward = look(me.pos, me.data.dir);
            if (forward.data.type == 'air') {
                // Walk forward through air, but slowly
                if (Math.random() < 0.333) {
                    swap(me.pos, forward.pos);
                }
            } else if (forward.data.type == 'crawler-fast') {
                // If we encounter the fast crawler *coming back*,
                // make wall! If it's still outbound, chill.
                if (forward.data.outbound === false) {
                    set(forward.pos, make('air'));
                    set(me.pos, {type: 'wall', dir: rotateLeftDir(me.data.dir)});
                }
            } else {
                // Ran into something else, dissipate
                set(me.pos, make('air'));
            }
        },
    },

    'crawler-fast': {
        textFgColor: 'black',
        textBgColor: '#afa',
        initialize: function(data) {
            // Drawn by the user, crawl in a random direction.
            data.dir = randomRotateQuarter()(north);
            data.outbound = true;
        },
        draw: function(data, px, py) {
            if (data.outbound) {
                drawSolid('#0f0', px, py);
            } else {
                drawSolid('#066', px, py);
            }
        },
        act: function(me) {
            const forward = look(me.pos, me.data.dir);
            if (forward.data.type == 'air') {
                // Walk forward through air
                swap(me.pos, forward.pos);
            } else if (['wall', 'edge', 'corner'].includes(forward.data.type)) {
                if (me.data.outbound) {
                    // Time to turn around
                    me.data.outbound = false;
                    me.data.dir = oppositeDir(me.data.dir);
                    redrawCell(me.data, me.pos);
                } else {
                    // Didn't find slow crawler, dissipate
                    set(me.pos, make('air'));
                }
            } else if (forward.data.type == 'crawler-slow') {
                // Wait for them to notice me
            } else {
                // Ran into something else, dissipate
                set(me.pos, make('air'));
            }
        },
    },
};

// This is the element to use when clearing the world (or initializing it).
clearElement = 'air';
// This is the element to have selected for drawing, by default.
defaultSelection = 'air';
