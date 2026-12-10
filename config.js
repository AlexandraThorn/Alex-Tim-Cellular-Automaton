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

    'medium': {
        textFgColor: 'black',
        textBgColor: 'white',
        initialize: function(data) {
            data.value = Math.random() / 10 + 0.95;
        },
        draw: function(data, px, py) {
            drawSolid(`hsl(${data.value * 100 + 90} 80% 40%)`, px, py);
        },
        act: function(me) {
            const neighborVals = allDirs.map(d => look(me.pos, d))
                  .filter(cell => cell.data.type === 'medium')
                  .map(cell => cell.data.value);
            const neighborAvg = neighborVals.reduce((a, c) => a + c, 0) / neighborVals.length;

            if (neighborAvg < 0.3 || neighborAvg > 1.3) {
                me.data.value /= 1.2;
            } else {
                me.data.value = Math.min(2, me.data.value * 1.2);
            }

            redrawCell(me.data, me.pos);
        },
    },
};

// This is the element to use when clearing the world (or initializing it).
clearElement = 'medium';
// This is the element to have selected for drawing, by default.
defaultSelection = 'medium';
