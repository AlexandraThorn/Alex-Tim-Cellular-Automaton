// This file is a hot-swappable definition of how all the elements
// work. It is re-run when the user requests it.

"use strict";

// Fill a cell with a solid color, with upper left (px, py).
function drawSolid(color, px, py) {
    ctx.fillStyle = color;
    ctx.fillRect(px, py, cellSize, cellSize);
}

// Check if this is a corner.
//
// If two directions are wallTypes, return array of those two. Else, undefined.
function checkCorner(pos, wallTypes) {
    const wallDirs = [north, east, south, west].filter(function(lookDir) {
        const found = look(pos, lookDir);
        return wallTypes.includes(found.data.type);
    });
    if (wallDirs.length == 2) {
        if (dirsEqual(wallDirs[0], oppositeDir(wallDirs[1]))) {
            // Not a corner, we're between two walls
        } else {
            return wallDirs;
        }
    }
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

    // Becomes crawlers if at a corner. Can be given a `wait`
    // countdown before activation.
    'genesis': {
        init: function(me) {
            me.data.wait = 0;
        },
        draw: function(data, px, py) {
            drawSolid('magenta', px, py);
        },
        act: function(me) {
            if (me.data.wait > 0) {
                me.data.wait -= 1;
                return;
            }

            const wallDirs = checkCorner(me.pos, ['edge', 'wall']);
            if (wallDirs) {
                for (const wallDir of wallDirs) {
                    const crawlDir = oppositeDir(wallDir);
                    set(follow(me.pos, crawlDir), {type: 'crawler', dir: crawlDir});
                }
            }

            // Destroy self... but air will quickly create a fresh
            // genesis cell here.
            set(me.pos, make('air'));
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
            // If a new corner has appeared, spawn a genesis (with a countdown).
            const wallDirs = checkCorner(me.pos, ['edge', 'wall']);
            if (wallDirs) {
                const wait = 100 + Math.random() * 20;
                set(me.pos, {type: 'genesis', wait: wait});
            }
        },
    },

    // Expected to be initialized with {dir: direction}
    'crawler': {
        textFgColor: 'red',
        textBgColor: 'black',
        draw: function(data, px, py) {
            drawSolid('red', px, py);
        },
        act: function(me) {
            const forward = look(me.pos, me.data.dir);

            // Walk forward, if possible
            if (forward.data.type == 'air') {
                swap(me.pos, forward.pos);
                return;
            }

            // If we meet an opposing crawler, create an orthogonal wall
            if (forward.data.type == 'crawler') {
                // Is it opposing?
                const isOpposing = (me.data.dir[0] == -forward.data.dir[0])
                      && (me.data.dir[1] == -forward.data.dir[1]);
                if (isOpposing) {
                    set(forward.pos, make('air'));
                    // Wall goes in orthogonal direction
                    set(me.pos, {type: 'wall', dir: [me.data.dir[1], me.data.dir[0]]});
                }
            } else if (forward.data.type != 'air') {
                // Ran into something else! Something's wrong, destroy self.
                set(me.pos, make('air'));
            }
        },
        hidden: true, // can't be placed without a dir value
    },

    'wall': {
        textFgColor: 'black',
        textBgColor: '#aaa',
        draw: function(data, px, py) {
            drawSolid('#555', px, py);
        },
        act: function(me) {
            const found = look(me.pos, me.data.dir);
            if (['wall', 'edge'].includes(found.data.type)) {
                // We've either reached the end of our growth line or
                // we were spawned facing the wrong way! Correct for
                // the latter.
                me.data.dir = oppositeDir(me.data.dir);
            } else if (found.data.type == 'air') {
                set(found.pos, structuredClone(me.data));
            }
        },
        hidden: true, // can't be placed without a dir value
    },
};

// This is the element to use when clearing the world (or initializing it).
clearElement = 'genesis';
// This is the element to have selected for drawing, by default.
defaultSelection = 'air';
