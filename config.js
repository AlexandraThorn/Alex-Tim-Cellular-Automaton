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
    },

    // Makes thick walls even if you draw a gappy line (nice for making mazes)
    'spread': {
        textFgColor: 'white',
        textBgColor: 'black',
        initialize: function(data) {
            data.remaining = 4;
        },
        draw: function(data, px, py) {
            drawSolid('black', px, py);
        },
        act: function(me) {
            for (const r of randomRotateQuarterAll()) {
                if (me.data.remaining <= 0) return;

                const edge = look(me.pos, r(south));
                if (edge.data.type == 'air') {
                    set(edge.pos, {type: 'spread', remaining: me.data.remaining - 1});
                }
            }
            me.data.remaining = 0;
        },
    },

    'rotahue': {
        textFgColor: 'white',
        textBgColor: 'purple',
        initialize: function(data) {
            data.h = Math.random();
        },
        draw: function(data, px, py) {
            drawSolid(hsv2rgb(data.h, 1, 0.5), px, py);
        },
        act: function(me) {
            var r = randomRotateQuarter();
            const edge = look(me.pos, r(south));
            if (edge.data.type == 'air') {
                // Hue slowly rotates forward
                set(edge.pos, {type: 'rotahue', h: me.data.h + 0.005});
                return;
            }
        },
    },
};

// This is the element to use when clearing the world (or initializing it).
clearElement = 'air';
// This is the element to have selected for drawing, by default.
defaultSelection = 'rotahue';
