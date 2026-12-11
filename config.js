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

    'wall': {
        textFgColor: 'white',
        textBgColor: 'black',
        draw: function(data, px, py) {
            drawSolid('black', px, py);
        },
    },

    'quiescent': {
        textFgColor: 'black',
        textBgColor: '#aaa',
        draw: function(data, px, py) {
            drawSolid('#888', px, py);
        },
        act: function(me) {
            // Become excited if any nearby cell is
            if (cardinalDirs.some(dir => look(me.pos, dir).data.type == 'excited')) {
                set(me.pos, make('excited'));
            }
        },
    },

    'excited': {
        textFgColor: 'black',
        textBgColor: '#5f5',
        draw: function(data, px, py) {
            drawSolid('#5f5', px, py);
        },
        act: function(me) {
            set(me.pos, make('refractory'));
        },
    },

    'refractory': {
        textFgColor: 'black',
        textBgColor: '#6b6',
        draw: function(data, px, py) {
            drawSolid('#8a8', px, py);
        },
        act: function(me) {
            if (Math.random() < 0.17) {
                set(me.pos, make('quiescent'));
            }
        },
    },
};

// This is the element to use when clearing the world (or initializing it).
clearElement = 'quiescent';
// This is the element to have selected for drawing, by default.
defaultSelection = 'excited';
