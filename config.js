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

    'genesis': {
        draw: function(data, px, py) {
            drawSolid('magenta', px, py);
        },
        act: function(me) {
            const onBottom = look(me.pos, south).data.type == 'edge';
            const onLeft = look(me.pos, west).data.type == 'edge';
            if (onBottom && onLeft) {
                set(me.pos, make('crawlgen0'));
            } else {
                set(me.pos, make('air'));
            }
        },
        hidden: true,
    },

    'air': {
        textFgColor: 'black',
        textBgColor: 'white',
        draw: function(data, px, py) {
            drawSolid('white', px, py);
        },
    },

    'crawlgen0': {
        draw: function(data, px, py) {
            drawSolid('red', px, py);
        },
        act: function(me) {
            set(look(me.pos, north).pos, make('crawler-fast-up'));
            set(me.pos, make('crawler-slow'));
        },
        hidden: true,
    },

    'crawler-slow': {
        draw: function(data, px, py) {
            drawSolid('darkgreen', px, py);
        },
        act: function(me) {
            const up = look(me.pos, north);
            if (up.data.type == 'air') {
                if (Math.random() < 0.333) {
                    swap(me.pos, up.pos);
                }
            } else if (up.data.type == 'crawler-fast-return') {
                set(up.pos, make('air'));
                set(me.pos, make('wall-horiz'));
            }
        },
        hidden: true,
    },

    'crawler-fast-up': {
        draw: function(data, px, py) {
            drawSolid('lightgreen', px, py);
        },
        act: function(me) {
            const up = look(me.pos, north);
            if (up.data.type == 'air') {
                swap(me.pos, up.pos);
            } else if (up.data.type == 'edge') {
                me.data.type = 'crawler-fast-return';
            }
        },
        hidden: true,
    },

    'crawler-fast-return': {
        draw: function(data, px, py) {
            drawSolid('red', px, py);
        },
        act: function(me) {
            const down = look(me.pos, south);
            if (down.data.type == 'air') {
                swap(me.pos, down.pos);
            }
        },
        hidden: true,
    },

    'wall-horiz': {
        draw: function(data, px, py) {
            drawSolid('#666', px, py);
        },
        act: function(me) {
            // Spread horizontally
            const r = randomHorizontal();
            const other = look(me.pos, r(east));
            if (other.data.type == 'air') {
                set(other.pos, make('wall-horiz'));
            }
        },
        hidden: true,
    },
};

// This is the element to use when clearing the world (or initializing it).
clearElement = 'genesis';
// This is the element to have selected for drawing, by default.
defaultSelection = 'air';
