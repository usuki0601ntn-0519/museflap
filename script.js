    (function () {
      "use strict";
      var NS = "http://www.w3.org/2000/svg";
      var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      function el(name, attrs, parent) {
        var n = document.createElementNS(NS, name);
        if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
        if (parent) parent.appendChild(n);
        return n;
      }
      function polar(cx, cy, r, deg) {
        var a = (deg * Math.PI) / 180;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      }
      function rnd(seedObj) { // deterministic pseudo-random so the art is stable
        seedObj.s = (seedObj.s * 16807) % 2147483647;
        return (seedObj.s - 1) / 2147483646;
      }
      function spiralD(cx, cy, rMax, turns, dir) {
        // square spiral : precise right-angle polyline, no curves anywhere
        var pts = ["M" + cx + "," + cy], x = cx, y = cy;
        var legs = Math.max(4, Math.round(turns * 4)), step = rMax / (legs / 2), len = step, i, d;
        var dirs = dir > 0 ? [[1, 0], [0, 1], [-1, 0], [0, -1]] : [[1, 0], [0, -1], [-1, 0], [0, 1]];
        for (i = 0; i < legs; i++) {
          d = dirs[i % 4];
          x += d[0] * len; y += d[1] * len;
          pts.push("L" + x.toFixed(1) + "," + y.toFixed(1));
          if (i % 2 === 1) len += step;
        }
        return pts.join(" ");
      }
      function diamondD(cx, cy, w, h) {
        h = h || w;
        return "M" + cx + "," + (cy - h) + " L" + (cx + w) + "," + cy + " L" + cx + "," + (cy + h) + " L" + (cx - w) + "," + cy + " Z";
      }
      var INK = "#ececf1", SIL = "#b9b9c4", GRY = "#7c7c88", DIM = "#4c4c55";

      /* ============================================================
         THE BIRD — redrawn in line, after the original drawing
         ============================================================ */
      // no anatomy : the "core" is a faceted keel-shard the wing fans out of,
      // and the tail is a fan of FIVE straight-edged blades sprouting from
      // the body's point like tail feathers — pure geometry. The whole bird
      // group is rotated -35 degrees in the markup, so the bird lies across
      // the frame in a diagonal climb : crest, keel and tail all run on one diagonal, and the
      // tail fan streams down-right along that same lean, tips trailing
      // behind the triangle's point like feathers carried by the flight.
      // THE SILHOUETTE is one great triangle, after the original drawing :
      // a broad top edge that climbs diagonally up-right into a raised neck
      // peak under the crest, straight flanks that hold the chest's width,
      // then converge hard to a single sharp point at the bottom, the tip
      // shifted left so the whole mass leans into the tails. One small
      // angular hook steps out of the lower-left flank — the hem return of
      // the original, rebuilt from straight segments. No curves anywhere.
      // THE BIRD — Muse's silhouette : ONE faceted form, origami crane
      // crossed with a raptor. Head, neck and torso are a single polygon :
      // a long beak point at the upper left, a crest facet, a straight
      // back ridge running down into the wing root, a broad chest, and
      // flanks converging to ONE sharp keel point at the bottom. There is
      // no separate head piece and no neck column bolted on — the eye
      // reads beak → crest → back → keel as a single diagonal thrust.
      // The wing (below) is one swept membrane out of this same root,
      // and the tail is five long blades out of the keel point, two of
      // them crossing. Straight segments only, no curves anywhere.
      var BODY_D = "M368,178 L452,118 L522,138 L592,218 L648,292 L638,430 L528,612 L462,508 L438,368 L452,258 L420,208 Z";
      // THE TAIL FAN : five blades sprouting from around the body's point,
      // fanning open as they stream down-right — shallowest at the top,
      // steepest at the bottom, the longest in the middle of the fan.
      // Each blade is a straight-edged kite : wide at the root, faceted
      // shoulders, one hard point at the tip. No curves anywhere.
      function bladeD(rx, ry, ang, len, w) {
        var a = (ang * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a), px = -uy, py = ux;
        function pt(t, off) {
          return (rx + ux * len * t + px * off).toFixed(1) + "," + (ry + uy * len * t + py * off).toFixed(1);
        }
        return "M" + pt(0, w) + " L" + pt(0.42, w * 0.55) + " L" + pt(1, 0) +
          " L" + pt(0.42, -w * 0.5) + " L" + pt(0, -w) + " Z";
      }
      var TAIL_SPEC = [
        { rx: 596, ry: 462, ang: 10, len: 348, w: 22 },
        { rx: 590, ry: 478, ang: 27, len: 392, w: 26 },
        { rx: 572, ry: 508, ang: 42, len: 424, w: 27 },
        { rx: 552, ry: 536, ang: 57, len: 378, w: 25 },
        { rx: 532, ry: 556, ang: 71, len: 292, w: 22 }
      ];
      var TAILS = TAIL_SPEC.map(function (s) { return bladeD(s.rx, s.ry, s.ang, s.len, s.w); });
      document.getElementById("bodyPath").setAttribute("d", BODY_D);
      document.getElementById("bodyClipPath").setAttribute("d", BODY_D);
      document.getElementById("bodyShade").setAttribute("d",
        "M522,138 L566,232 L584,352 L566,478 L528,612 M452,118 L492,196 L452,258 M592,218 L560,300 L566,478");
      TAILS.forEach(function (d, i) {
        document.getElementById("tailClipPath" + (i + 1)).setAttribute("d", d);
      });

      /* ---- feather factory : outline + shaft + scale arcs ---- */
      function featherD(L, W) {
        // a blade built only from straight segments : faceted edges, hard point
        return "M0,0 L" + (L * 0.36).toFixed(1) + "," + (-W * 0.78).toFixed(1) +
          " L" + (L * 0.76).toFixed(1) + "," + (-W * 0.5).toFixed(1) + " L" + L + ",0" +
          " L" + (L * 0.76).toFixed(1) + "," + (W * 0.3).toFixed(1) +
          " L" + (L * 0.36).toFixed(1) + "," + (W * 0.52).toFixed(1) + " Z";
      }
      function buildFeather(parent, x, y, angle, L, W, stroke, sw, detail) {
        var g = el("g", { transform: "translate(" + x + "," + y + ") rotate(" + angle + ")" }, parent);
        el("path", { "class": "draw feather-outline", d: featherD(L, W), fill: "rgba(14,14,18,0.6)", stroke: stroke, "stroke-width": sw, "stroke-linejoin": "miter" }, g);
        el("path", { "class": "detail", d: "M" + (L * 0.05) + ",0 L" + (L * 0.5) + "," + (W * 0.08) + " L" + (L * 0.95) + "," + (-W * 0.03), fill: "none", stroke: stroke, "stroke-width": sw * 0.55, opacity: 0.75 }, g);
        if (detail) {
          // inner contour : the blade inside the blade, same facet angles
          el("path", { "class": "detail", d: featherD(L * 0.88, W * 0.6), fill: "none", stroke: stroke, "stroke-width": sw * 0.45, opacity: 0.38, transform: "translate(" + (L * 0.06) + ",0)" }, g);
          var rows = 6, k, t, fx, hw;
          for (k = 1; k <= rows; k++) {
            t = k / (rows + 1); fx = L * t;
            hw = W * 0.52 * Math.sin(Math.PI * Math.min(1, t * 1.15));
            // scale marks as straight chevrons, evenly marched along the shaft
            el("path", { "class": "detail", d: "M" + (fx - hw).toFixed(1) + "," + (-hw * 0.32).toFixed(1) + " L" + fx.toFixed(1) + "," + (hw * 0.8).toFixed(1) + " L" + (fx + hw).toFixed(1) + "," + (-hw * 0.32).toFixed(1), fill: "none", stroke: stroke, "stroke-width": sw * 0.5, opacity: 0.62 }, g);
            el("path", { "class": "detail", d: "M" + (fx - hw * 0.55).toFixed(1) + "," + (-hw * 0.1).toFixed(1) + " L" + fx.toFixed(1) + "," + (hw * 0.45).toFixed(1) + " L" + (fx + hw * 0.55).toFixed(1) + "," + (-hw * 0.1).toFixed(1), fill: "none", stroke: stroke, "stroke-width": sw * 0.42, opacity: 0.45 }, g);
          }
          // chevron near the tip
          el("path", { "class": "detail", d: "M" + (L * 0.8) + "," + (-W * 0.2) + " L" + (L * 0.88) + ",0 L" + (L * 0.8) + "," + (W * 0.16), fill: "none", stroke: stroke, "stroke-width": sw * 0.5, opacity: 0.6 }, g);
        }
        return g;
      }

      /* ---- the wing : ONE swept membrane out of the keel, feathers laid
         over it — the membrane is drawn first (in wingFar, behind every
         feather) so wing and body read as a single continuous surface
         arching up and back, not a fan pinned onto a column ---- */
      var SHOULDER = { x: 580, y: 300 };
      var wingFar = document.getElementById("wingFar");
      el("path", { "class": "draw", d: "M566,268 L760,168 L1096,64 L1168,168 L1046,286 L884,378 L706,428 L606,392 Z", fill: "rgba(13,13,17,0.5)", stroke: SIL, "stroke-width": 1.6, "stroke-linejoin": "miter" }, wingFar);
      el("path", { "class": "detail", d: "M606,392 L820,240 L1096,64 M706,428 L906,268 L1168,168", fill: "none", stroke: GRY, "stroke-width": 1, opacity: 0.55 }, wingFar);
      [[-58, 500], [-47, 555], [-36, 580]].forEach(function (f) {
        buildFeather(wingFar, SHOULDER.x - 6, SHOULDER.y + 6, f[0], f[1], 50, GRY, 1.3, true);
      });
      var wingNear = document.getElementById("feathersNear");
      var NEAR = [
        [-46, 560, 62], [-34, 615, 68], [-22, 645, 72], [-10, 650, 72],
        [2, 625, 70], [14, 580, 66], [26, 515, 60], [38, 435, 52]
      ];
      NEAR.forEach(function (f) { buildFeather(wingNear, SHOULDER.x, SHOULDER.y, f[0], f[1], f[2] * 0.88, INK, 1.6, true); });
      // coverts : scallop rows over the wing base
      var coverts = document.getElementById("coverts");
      (function () {
        var rows = [0, 1, 2], seed = { s: 1234 };
        rows.forEach(function (r) {
          var n = 6 - r, i, a, rr, p;
          for (i = 0; i < n; i++) {
            a = -34 + i * 15 + r * 6; rr = 58 + r * 44;
            p = polar(SHOULDER.x, SHOULDER.y, rr, a);
            el("path", { "class": "detail", d: "M" + (p[0] - 17) + "," + (p[1] + 6) + " L" + p[0] + "," + (p[1] - 12) + " L" + (p[0] + 17) + "," + (p[1] + 6), fill: "none", stroke: r ? SIL : INK, "stroke-width": 1.4, opacity: 0.85, transform: "rotate(" + (a + 90) + " " + p[0] + " " + p[1] + ")" }, coverts);
          }
        });
        void seed;
      })();

      /* ---- body patterns, clipped inside the silhouette ----
         rebuilt after the close-up of the original the artist pointed at :
         the neck is a tall narrow column packed with fine layers —
         triangle rows, dot bands, a zigzag strip, a square-spiral
         medallion, diamond lattice — and the chest is ruled by ONE large
         triangle holding nested triangles and a lattice heart. Below it,
         fine wave bands, a small flower medallion, and squared hook
         returns flare out where the original curls at the hem. Every
         mark is a straight segment, and the pitch is kept fine so the
         surface reads packed edge to edge, no bare ground left ---- */
      (function () {
        var g = document.getElementById("bodyPatterns"), i, x, y;
        var X0 = 446, X1 = 666; // bands run past the silhouette; the clip trims them
        function rule(yy, stroke, op) {
          el("path", { "class": "detail", d: "M" + X0 + "," + yy + " L" + X1 + "," + yy, fill: "none", stroke: stroke, "stroke-width": 1, opacity: op }, g);
        }
        function zigRow(yBase, amp, pitch, stroke, op, xa, xb) {
          xa = xa || X0; xb = xb || X1;
          var d = "M" + xa + "," + yBase, up = true, xx;
          for (xx = xa; xx < xb; xx += pitch) { d += " L" + (xx + pitch) + "," + (up ? yBase - amp : yBase); up = !up; }
          el("path", { "class": "detail", d: d, fill: "none", stroke: stroke, "stroke-width": 1.25, opacity: op }, g);
        }
        function waveRow(yBase, stroke, op, xa, xb) {
          // the drawing's wavy band, rebuilt from short straight segments
          xa = xa || X0; xb = xb || X1;
          var d = "M" + xa + "," + yBase, k = 0, xx;
          for (xx = xa; xx < xb; xx += 11) { k++; d += " L" + (xx + 11) + "," + (yBase + (k % 2 ? -4.5 : 0)); }
          el("path", { "class": "detail", d: d, fill: "none", stroke: stroke, "stroke-width": 1.1, opacity: op }, g);
        }
        function triRow(yBase, w, h, down, stroke, sw, xa, xb) {
          xa = xa || X0; xb = xb || X1;
          var d = "", xx;
          for (xx = xa; xx < xb; xx += w) {
            d += down ? "M" + xx + "," + yBase + " l" + (w / 2) + "," + h + " l" + (w / 2) + "," + (-h) + " Z "
                      : "M" + xx + "," + (yBase + h) + " l" + (w / 2) + "," + (-h) + " l" + (w / 2) + "," + h + " Z ";
          }
          el("path", { "class": "detail", d: d, fill: "none", stroke: stroke, "stroke-width": sw, opacity: 0.92 }, g);
        }
        function chevRow(yBase, w, h, off, stroke, op) {
          var d = "", xx;
          for (xx = X0 + off; xx < X1 + w; xx += w) d += "M" + (xx - w / 2) + "," + yBase + " L" + xx + "," + (yBase - h) + " L" + (xx + w / 2) + "," + yBase + " ";
          el("path", { "class": "detail", d: d, fill: "none", stroke: stroke, "stroke-width": 1.2, opacity: op }, g);
        }
        function dotRow(yy, pitch, s, stroke, op, xa, xb) {
          xa = xa || X0; xb = xb || X1;
          for (x = xa + pitch / 2; x < xb; x += pitch)
            el("path", { "class": "detail", d: diamondD(x, yy, s), fill: stroke, opacity: op }, g);
        }
        function lattice(xa, xb, ya, yb, pitch, s, stroke, op) {
          var row = 0, xx, yy;
          for (yy = ya; yy <= yb; yy += pitch, row++)
            for (xx = xa + (row % 2) * pitch / 2; xx <= xb; xx += pitch)
              el("path", { "class": "detail", d: diamondD(xx, yy, s), fill: "none", stroke: stroke, "stroke-width": 0.9, opacity: op }, g);
        }
        function vzig(xBase, ya, yb, amp, pitch, stroke, op) {
          var d = "M" + xBase + "," + ya, f = 1, yy;
          for (yy = ya; yy < yb; yy += pitch) { d += " L" + (xBase + f * amp) + "," + Math.min(yy + pitch, yb); f *= -1; }
          el("path", { "class": "detail", d: d, fill: "none", stroke: stroke, "stroke-width": 1.15, opacity: op }, g);
        }
        function inTri(px, py, a, b, c) {
          var den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
          var l1 = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (py - c[1])) / den;
          var l2 = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (py - c[1])) / den;
          return l1 >= 0 && l2 >= 0 && (1 - l1 - l2) >= 0;
        }

        /* ===== THE NECK : a tall column of fine layers, as in the close-up ===== */
        // ground : a fine diamond lattice packs the whole neck width first,
        // so no bare dark surface survives anywhere in the column's field
        lattice(450, 662, 208, 322, 12, 2.4, GRY, 0.55);
        // vertical zigzag seams running down both flanks of the column
        vzig(476, 206, 324, 7, 13, SIL, 0.8);
        vzig(624, 206, 324, 7, 13, SIL, 0.8);
        vzig(462, 206, 324, 6, 13, GRY, 0.6);
        vzig(638, 206, 324, 6, 13, GRY, 0.6);
        // the column frame
        el("path", { "class": "detail", d: "M504,204 L504,326 M596,204 L596,326", fill: "none", stroke: INK, "stroke-width": 1.4, opacity: 0.95 }, g);
        rule(204, SIL, 0.9);
        // inside the column, layer on layer, fine pitch throughout :
        triRow(208, 15, 10, false, INK, 1.2, 504, 596);        // triangle row
        dotRow(224, 11, 1.9, SIL, 0.9, 504, 596);              // dot band
        zigRow(236, 6, 11, SIL, 0.95, 504, 596);               // zigzag strip
        zigRow(245, 6, 11, GRY, 0.9, 504, 596);
        // square-spiral medallion at the column's heart, double-wound
        el("path", { "class": "detail", d: spiralD(550, 268, 15, 2.3, 1), fill: "none", stroke: INK, "stroke-width": 1.35 }, g);
        el("path", { "class": "detail", d: spiralD(550, 268, 8, 2, -1), fill: "none", stroke: GRY, "stroke-width": 1.1 }, g);
        lattice(508, 592, 292, 312, 10, 2, SIL, 0.85);         // fine lattice
        triRow(316, 15, 9, true, SIL, 1.1, 504, 596);          // closing triangles
        rule(326, SIL, 0.9);
        dotRow(330, 11, 1.8, SIL, 0.85);

        /* ===== THE CHEST : one great triangle, the body's main piece ===== */
        // flanks packed with pointed scales behind the triangle
        chevRow(352, 22, 12, 0, SIL, 0.75);
        chevRow(368, 22, 12, 11, GRY, 0.7);
        chevRow(384, 22, 12, 0, SIL, 0.75);
        chevRow(400, 22, 12, 11, GRY, 0.7);
        chevRow(416, 22, 12, 0, SIL, 0.75);
        chevRow(432, 22, 12, 11, GRY, 0.7);
        chevRow(448, 22, 12, 0, SIL, 0.75);
        chevRow(464, 22, 12, 11, GRY, 0.7);
        var TA = [550, 334], TB = [468, 482], TC = [632, 482];
        var TG = [(TA[0] + TB[0] + TC[0]) / 3, (TA[1] + TB[1] + TC[1]) / 3];
        function triVerts(s) {
          return [TA, TB, TC].map(function (p) {
            return [TG[0] + (p[0] - TG[0]) * s, TG[1] + (p[1] - TG[1]) * s];
          });
        }
        function triD(s) {
          var v = triVerts(s);
          return "M" + v[0][0].toFixed(1) + "," + v[0][1].toFixed(1) + " L" + v[1][0].toFixed(1) + "," + v[1][1].toFixed(1) + " L" + v[2][0].toFixed(1) + "," + v[2][1].toFixed(1) + " Z";
        }
        // the great triangle itself : dark ground so it rules the chest,
        // its outline drawn in during the entrance like the body's own edge
        el("path", { "class": "draw", d: triD(1), fill: "rgba(8,8,11,0.82)", stroke: INK, "stroke-width": 2, "stroke-linejoin": "miter" }, g);
        // nested triangles stepping down toward the heart
        el("path", { "class": "detail", d: triD(0.8), fill: "none", stroke: SIL, "stroke-width": 1.4, opacity: 0.95 }, g);
        el("path", { "class": "detail", d: triD(0.6), fill: "none", stroke: INK, "stroke-width": 1.3, opacity: 0.95 }, g);
        el("path", { "class": "detail", d: triD(0.42), fill: "none", stroke: SIL, "stroke-width": 1.2, opacity: 0.9 }, g);
        // lattice heart inside the 0.6 triangle, around a square-spiral core
        var inner = triVerts(0.6), gx, gy;
        for (gy = 384; gy <= 452; gy += 11) for (gx = 508; gx <= 592; gx += 11) {
          if (!inTri(gx, gy, inner[0], inner[1], inner[2])) continue;
          if (Math.abs(gx - 550) < 15 && Math.abs(gy - 430) < 15) continue; // keep the core open
          el("path", { "class": "detail", d: diamondD(gx, gy, 2.1), fill: "none", stroke: GRY, "stroke-width": 0.9, opacity: 0.85 }, g);
        }
        el("path", { "class": "detail", d: spiralD(550, 430, 11, 2.2, 1), fill: "none", stroke: INK, "stroke-width": 1.3 }, g);
        el("path", { "class": "detail", d: diamondD(550, 430, 2.4), fill: INK }, g);
        // small triangles marching along the inside of the base
        triRow(466, 16, 10, false, SIL, 1.1, 492, 608);
        // zigzag seam under the base
        zigRow(492, 6, 11, SIL, 0.9);
        /* ===== BELOW THE TRIANGLE : wave bands, medallion, hook returns ===== */
        // five fine wave lines, as the band that runs under the chest
        waveRow(500, SIL, 0.9); waveRow(507, GRY, 0.85); waveRow(514, SIL, 0.9); waveRow(521, GRY, 0.85); waveRow(528, SIL, 0.9);
        // squared hook returns flaring outward at both flanks — the hem
        // flourish of the original, its curl rebuilt as angular hooks
        el("path", { "class": "detail", d: "M494,500 L468,500 L468,526 L486,526 L486,514 L477,514", fill: "none", stroke: INK, "stroke-width": 1.5, opacity: 0.95 }, g);
        el("path", { "class": "detail", d: "M606,500 L632,500 L632,526 L614,526 L614,514 L623,514", fill: "none", stroke: INK, "stroke-width": 1.5, opacity: 0.95 }, g);
        rule(534, GRY, 0.8);
        // dot ground behind the medallion row
        dotRow(546, 12, 2, GRY, 0.85);
        // the small geometric flower medallion tucked under the chest
        buildFlower(g, 550, 546, 15, SIL);
        // square spirals flanking the medallion
        el("path", { "class": "detail", d: spiralD(492, 546, 10, 2.1, -1), fill: "none", stroke: SIL, "stroke-width": 1.2 }, g);
        el("path", { "class": "detail", d: spiralD(608, 546, 10, 2.1, 1), fill: "none", stroke: SIL, "stroke-width": 1.2 }, g);
        // the torso closes on a fine zigzag and a last dot band
        zigRow(560, 6, 12, SIL, 0.9);
        dotRow(552, 12, 1.8, GRY, 0.8);
        void i; void y;
      })();

      /* ---- tail fan : five blades, each with its own pattern world,
         drawn in blade-local coordinates (root at the origin, length
         along +x) and clipped to the blade, so the motifs run WITH
         each blade's angle as the fan opens ---- */
      (function () {
        var tg = document.getElementById("tailGroup");
        TAIL_SPEC.forEach(function (s, idx) {
          el("path", { "class": "draw", d: TAILS[idx], fill: "rgba(13,13,17,0.6)", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "miter" }, tg);
          var clipG = el("g", { "clip-path": "url(#tailClip" + (idx + 1) + ")" }, tg);
          var inner = el("g", { transform: "translate(" + s.rx + "," + s.ry + ") rotate(" + s.ang + ")" }, clipG);
          var seed = { s: 77 + idx * 131 }, i, x, y, yy;
          var kind = idx % 3;
          if (kind === 0) { // triangles marching along the blade
            for (y = 0; y < 3; y++) for (i = 0; i < 9; i++) {
              x = 24 + i * 36; yy = -s.w + 7 + y * (s.w * 0.74);
              el("path", { "class": "detail", d: "M" + x + "," + (yy + 19) + " L" + (x + 12) + "," + yy + " L" + (x + 24) + "," + (yy + 19) + " Z", fill: "none", stroke: SIL, "stroke-width": 1.2, opacity: 0.85 }, inner);
            }
          } else if (kind === 1) { // pointed scales : straight chevrons on an exact grid
            for (y = 0; y < 4; y++) for (i = 0; i < 11; i++) {
              x = 22 + i * 31 + (y % 2) * 15; yy = -s.w + 11 + y * 14;
              el("path", { "class": "detail", d: "M" + (x - 13) + "," + yy + " L" + x + "," + (yy - 11) + " L" + (x + 13) + "," + yy, fill: "none", stroke: GRY, "stroke-width": 1.2, opacity: 0.9 }, inner);
            }
          } else { // zigzag + dots
            for (y = 0; y < 3; y++) {
              yy = -s.w + 9 + y * (s.w * 0.82);
              var zz = "M14," + yy, f = 1, xx;
              for (xx = 14; xx < s.len - 24; xx += 16) { zz += " L" + (xx + 16) + "," + (yy + (f > 0 ? -10 : 0)); f *= -1; }
              el("path", { "class": "detail", d: zz, fill: "none", stroke: SIL, "stroke-width": 1.2, opacity: 0.85 }, inner);
            }
            for (i = 0; i < 22; i++) {
              el("path", { "class": "detail", d: diamondD(18 + rnd(seed) * (s.len - 46), -s.w + 4 + rnd(seed) * (s.w * 2 - 8), 2.4), fill: GRY }, inner);
            }
          }
          // hem line near the tip
          el("path", { "class": "detail", d: "M" + (s.len * 0.8).toFixed(1) + "," + (-s.w * 0.42).toFixed(1) + " L" + (s.len * 0.87).toFixed(1) + "," + (s.w * 0.34).toFixed(1), fill: "none", stroke: INK, "stroke-width": 1.4 }, inner);
        });
      })();

      /* ---- the head : NO face — the head is a facet of the
         keel itself. A beak blade juts forward from the skull facet, a
         small diamond sits where an eye would be (ornament, not a face),
         and three crest blades sweep BACK from the skull into the wing
         line, so head, back and wing are one unbroken diagonal ---- */
      (function () {
        var g = document.getElementById("headGroup");
        // the beak : one long hooked blade, part of the body's own outline
        el("path", { "class": "draw", d: "M368,178 L446,150 L458,182 L428,206 L398,196 Z", fill: "rgba(15,15,19,0.65)", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "miter" }, g);
        el("path", { "class": "detail", d: "M376,180 L452,168", fill: "none", stroke: GRY, "stroke-width": 1, opacity: 0.8 }, g);
        // skull facet seams : the head is folded, like origami paper
        // skull facet seams : the head is folded, like origami paper.
        // NO eye, NO face — beak blade and facet seams only.
        el("path", { "class": "detail", d: "M452,118 L492,196 L452,258 M522,138 L492,196 L592,218", fill: "none", stroke: SIL, "stroke-width": 1.2, opacity: 0.9 }, g);
        // crest blades sweeping back from the skull toward the wing
        var shards = [
          [516, 142, -18, 150, 11], [528, 162, -4, 168, 12], [540, 184, 10, 156, 11]
        ];
        shards.forEach(function (s, i) {
          var a = (s[2] * Math.PI) / 180, tx = s[0] + Math.cos(a) * s[3], ty = s[1] + Math.sin(a) * s[3];
          var px = Math.cos(a + Math.PI / 2), py = Math.sin(a + Math.PI / 2);
          el("path", { "class": "draw", d: "M" + (s[0] - px * s[4]) + "," + (s[1] - py * s[4]) + " L" + tx.toFixed(1) + "," + ty.toFixed(1) + " L" + (s[0] + px * s[4]) + "," + (s[1] + py * s[4]) + " Z", fill: "rgba(15,15,19,0.6)", stroke: i % 2 ? SIL : INK, "stroke-width": 1.5, "stroke-linejoin": "miter" }, g);
          el("path", { "class": "detail", d: "M" + s[0] + "," + s[1] + " L" + tx.toFixed(1) + "," + ty.toFixed(1), fill: "none", stroke: GRY, "stroke-width": 1, opacity: 0.8 }, g);
        });
        // square spiral worked into the neck facet, and a triangle seam
        // where the neck folds into the chest patterns
        el("path", { "class": "detail", d: spiralD(520, 246, 13, 2.2, -1), fill: "none", stroke: SIL, "stroke-width": 1.2 }, g);
        var tri = "";
        for (var x = 470; x < 614; x += 18) tri += "M" + x + ",300 L" + (x + 9) + ",284 L" + (x + 18) + ",300 Z ";
        el("path", { "class": "detail", d: tri, fill: "none", stroke: SIL, "stroke-width": 1.1, opacity: 0.85 }, g);
      })();

      /* ---- geometric flower factory (used everywhere) ---- */
      function petalD(L, W) {
        // a petal rebuilt as a straight-edged kite : four segments, one hard point
        return "M0,0 L" + (-W) + "," + (-L * 0.42) + " L0," + (-L) + " L" + W + "," + (-L * 0.42) + " Z";
      }
      function polyD(cx, cy, r, n, rot) {
        var pts = [], i, p;
        for (i = 0; i < n; i++) { p = polar(cx, cy, r, rot + (i * 360) / n); pts.push((i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)); }
        return pts.join(" ") + " Z";
      }
      function buildFlower(parent, cx, cy, R, stroke) {
        stroke = stroke || INK;
        var g = el("g", { transform: "translate(" + cx + "," + cy + ")" }, parent);
        var i, a;
        // outer pointed petals
        for (i = 0; i < 12; i++) {
          a = i * 30;
          el("path", { "class": "detail", d: petalD(R, R * 0.30), fill: "none", stroke: stroke, "stroke-width": 1.4, transform: "rotate(" + a + ")", opacity: 0.95 }, g);
          el("path", { "class": "detail", d: "M0," + (-R * 0.3) + " L0," + (-R * 0.88), stroke: GRY, "stroke-width": 1, transform: "rotate(" + a + ")", opacity: 0.8 }, g);
        }
        // ring of small diamonds, exactly spaced
        for (i = 0; i < 18; i++) {
          a = i * 20; var p = polar(0, 0, R * 0.62, a);
          el("path", { "class": "detail", d: diamondD(p[0], p[1], R * 0.05), fill: "none", stroke: SIL, "stroke-width": 1 }, g);
        }
        // inner petals
        for (i = 0; i < 8; i++) {
          a = i * 45 + 22;
          el("path", { "class": "detail", d: petalD(R * 0.55, R * 0.2), fill: "rgba(20,20,26,0.5)", stroke: stroke, "stroke-width": 1.2, transform: "rotate(" + a + ")" }, g);
        }
        // core of the flower : nested octagons and a diamond
        [0.30, 0.21, 0.12].forEach(function (rr, k) {
          el("path", { "class": "detail", d: polyD(0, 0, R * rr, 8, 22.5), fill: "none", stroke: k % 2 ? SIL : stroke, "stroke-width": 1.2 }, g);
        });
        for (i = 0; i < 8; i++) { var q = polar(0, 0, R * 0.16, i * 45); el("path", { "class": "detail", d: diamondD(q[0], q[1], R * 0.03), fill: SIL }, g); }
        el("path", { "class": "detail", d: diamondD(0, 0, R * 0.055), fill: stroke }, g);
        return g;
      }
      buildFlower(document.getElementById("flower1"), 152, 218, 104);
      // the left garden flower, R=63, lifted straight up by 70 units
      // (≈2cm on a desktop screen) from (178,489) to centre (178,419) :
      // size and shape unchanged, position only. Its bottom tip now
      // ends at y=482, far above the title fringe's zigzag hem (peaks
      // at y=559), and its top tip ends at y=356. The small zigzag
      // that sat 6px above the old top tip rides up by the same 70
      // units (see miniMotifs), so the pair keeps its exact spacing
      // and nothing overlaps. No mask over the garden here.
      buildFlower(document.getElementById("flower2"), 178, 419, 63, SIL);
      // a third, half-cropped flower at the very corner
      buildFlower(document.getElementById("flower2"), 66, 700, 58, GRY);

      /* ---- spirals & curls of the left garden ---- */
      (function () {
        var g = document.getElementById("spiralsGroup");
        el("path", { "class": "draw", d: spiralD(322, 452, 56, 2.6, 1), stroke: INK, "stroke-width": 2 }, g);
        el("path", { "class": "detail", d: spiralD(322, 452, 40, 2.2, 1), stroke: GRY, "stroke-width": 1.2 }, g);
        el("path", { "class": "draw", d: spiralD(96, 452, 34, 2.4, -1), stroke: SIL, "stroke-width": 1.7 }, g);
        // this spiral used to sit centred on y=560, so its lower half
        // (down to y=571.6) lay right across the title fringe's zigzag
        // hem (y=559–573) — shifted straight up to y=538, its bottom
        // now ends at y=549.6, clear of the zigzag peaks
        el("path", { "class": "detail", d: spiralD(408, 538, 26, 2.2, -1), stroke: SIL, "stroke-width": 1.4 }, g);
        var c = document.getElementById("curlsGroup");
        // vines as angular zigzag polylines on a strict rhythm — no curls
        // the vine's last leg (48,548 → 96,596) used to cut straight
        // through the title fringe's zigzag hem at about (73,573) — the
        // vine now ends at (48,548), just above the zigzag peaks
        el("path", { "class": "detail", d: "M60,360 L28,404 L72,436 L34,478 L84,500 L48,548", fill: "none", stroke: SIL, "stroke-width": 1.5 }, c);
        el("path", { "class": "detail", d: "M238,368 L266,402 L232,428 L264,458 L230,484 L258,524", fill: "none", stroke: GRY, "stroke-width": 1.3 }, c);
        el("path", { "class": "detail", d: "M120,120 L92,154 L128,180 L100,214 L136,236 L112,268", fill: "none", stroke: GRY, "stroke-width": 1.3 }, c);
        // shard drops : elongated diamonds where the paisleys used to curve
        [[268, 128], [92, 640], [420, 648]].forEach(function (p, i) {
          el("path", { "class": "detail", d: diamondD(p[0], p[1], 13, 24), fill: "none", stroke: i ? GRY : SIL, "stroke-width": 1.3, transform: "rotate(" + (i * 24 - 12) + " " + p[0] + " " + p[1] + ")" }, c);
          el("path", { "class": "detail", d: diamondD(p[0], p[1] + 4, 3), fill: GRY }, c);
        });
      })();

      /* ---- the title fringe : a hem of pattern that runs along the
         full width of the title block and stops just short of it —
         every mark ends between y=568 and y=576, a few px above the
         kicker line on desktop, so the garden's density continues
         right down to the edge of the lettering with no empty band
         and nothing crossing behind the glyphs ---- */
      (function () {
        var g = document.getElementById("titleFringe"), x;
        // zigzag hem marching under the flower, edge to edge of the title
        var d = "M36,573", up = true;
        for (x = 36; x < 468; x += 18) { d += " L" + (x + 18) + "," + (up ? 559 : 573); up = !up; }
        el("path", { "class": "detail", d: d, fill: "none", stroke: SIL, "stroke-width": 1.2, opacity: 0.75 }, g);
        // diamond points in the gaps the flower leaves open
        for (x = 258; x <= 330; x += 18)
          el("path", { "class": "detail", d: diamondD(x, 546, 2.2), fill: GRY, opacity: 0.85 }, g);
        for (x = 416; x <= 466; x += 16.5)
          el("path", { "class": "detail", d: diamondD(x, 546, 2.2), fill: GRY, opacity: 0.85 }, g);
        // a small flower and a square spiral filling the right-hand gap
        // — the flower is raised from y=536 to y=520 so its bottom petal
        // (now ending at y=550) no longer crosses the zigzag hem below it
        buildFlower(g, 376, 520, 30, GRY);
        el("path", { "class": "detail", d: spiralD(292, 540, 15, 2.2, -1), fill: "none", stroke: SIL, "stroke-width": 1.2, opacity: 0.9 }, g);
      })();

      /* ---- the shard cluster : the densest place in the work —
         concentric diamonds filled with an exact grid of diamond points ---- */
      (function () {
        var g = document.getElementById("shardGroup");
        var cx = 348, cy = 292, i, gx, gy;
        // concentric diamond frames, precise ratios
        [98, 80, 62, 44, 26].forEach(function (r, k) {
          el("path", { "class": k ? "detail" : "draw", d: diamondD(cx, cy, r, r * 1.12), fill: k ? "none" : "rgba(18,18,24,0.5)", stroke: k % 2 ? SIL : INK, "stroke-width": k ? 1.2 : 2, "stroke-linejoin": "miter", opacity: k ? 0.85 : 1 }, g);
        });
        // cross shards through the centre
        el("path", { "class": "detail", d: "M" + cx + ",182 L" + cx + ",402 M238,292 L458,292", fill: "none", stroke: GRY, "stroke-width": 1, opacity: 0.55 }, g);
        el("path", { "class": "detail", d: "M" + (cx - 62) + "," + (cy - 70) + " L" + (cx + 62) + "," + (cy + 70) + " M" + (cx + 62) + "," + (cy - 70) + " L" + (cx - 62) + "," + (cy + 70), fill: "none", stroke: GRY, "stroke-width": 1, opacity: 0.4 }, g);
        // exact diamond-point grid inside the outer diamond (|dx|+|dy| <= 92, 15.5px pitch)
        var n = 0;
        for (gy = -6; gy <= 6; gy++) for (gx = -6; gx <= 6; gx++) {
          var dx = gx * 15.5, dy = gy * 15.5;
          if (Math.abs(dx) + Math.abs(dy) / 1.12 > 92) continue;
          if (Math.abs(dx) < 10 && Math.abs(dy) < 10) continue; // keep the core open
          el("path", { "class": "detail dot-shard", d: diamondD(cx + dx, cy + dy, (gx + gy) % 4 === 0 ? 3.4 : 2.3), fill: n % 5 ? SIL : INK, opacity: 0.55 + ((gx * gx + gy * gy) % 5) * 0.09 }, g);
          n++;
        }
        el("path", { "class": "detail", d: diamondD(cx, cy, 6), fill: INK }, g);
        // horizontal ruled lines under the cluster, exact spacing
        for (i = 0; i < 4; i++) {
          el("path", { "class": "detail", d: "M" + (292 + i * 4) + "," + (410 + i * 13) + " L" + (404 - i * 4) + "," + (410 + i * 13), stroke: GRY, "stroke-width": 1.2, opacity: 0.8 }, g);
        }
      })();

      /* ---- wind : flowing lines off the wing tips ---- */
      (function () {
        var g = document.getElementById("windGroup");
        var lines = [
          "M1058,128 L1110,106 L1152,128 L1206,110", "M1086,196 L1136,172 L1172,194 L1206,178",
          "M1096,268 L1142,244 L1176,266 L1206,250", "M1088,342 L1134,318 L1172,342 L1206,324",
          "M1064,420 L1112,392 L1158,418 L1206,396", "M1010,486 L1064,452 L1130,484 L1206,450",
          "M1150,60 L1176,42 L1192,54 L1206,44"
        ];
        lines.forEach(function (d, i) {
          el("path", { "class": "draw", d: d, stroke: i % 2 ? GRY : SIL, "stroke-width": 1.5, opacity: 0.85 }, g);
        });
        var seed = { s: 9182 }, i;
        for (i = 0; i < 26; i++) { // tiny diamonds & squares riding the wind
          var x = 1010 + rnd(seed) * 185, y = 60 + rnd(seed) * 480, s = 3 + rnd(seed) * 4;
          if (i % 3 === 0) el("path", { "class": "detail", d: diamondD(x, y, s), fill: "none", stroke: SIL, "stroke-width": 1 }, g);
          else el("path", { "class": "detail", d: diamondD(x, y, 1.6 + rnd(seed) * 1.4), fill: GRY }, g);
        }
      })();

      /* ---- mini motifs scattered over the hero ---- */
      (function () {
        var g = document.getElementById("miniMotifs");
        function sparkle(x, y, s, stroke) {
          el("path", { "class": "detail twinkle", d: "M" + x + "," + (y - s) + " L" + (x + s * 0.22) + "," + (y - s * 0.22) + " L" + (x + s) + "," + y + " L" + (x + s * 0.22) + "," + (y + s * 0.22) + " L" + x + "," + (y + s) + " L" + (x - s * 0.22) + "," + (y + s * 0.22) + " L" + (x - s) + "," + y + " L" + (x - s * 0.22) + "," + (y - s * 0.22) + " Z", fill: "none", stroke: stroke, "stroke-width": 1.1 }, g);
        }
        sparkle(724, 108, 13, SIL); sparkle(452, 108, 9, GRY); sparkle(1052, 560, 11, SIL);
        sparkle(238, 60, 8, GRY); sparkle(880, 640, 10, GRY); sparkle(60, 210, 9, SIL);
        // small zigzags — the one at (140,350) caps the left garden
        // flower : it rode up 70 units together with the flower (see
        // flower2), so it still floats the same 6px above the flower's
        // top tip (y=356) instead of being swallowed by it
        [[700, 690], [980, 96], [140, 350]].forEach(function (p, i) {
          var d = "M" + p[0] + "," + p[1], k;
          for (k = 0; k < 4; k++) d += " l11," + (k % 2 ? 9 : -9);
          el("path", { "class": "detail", d: d, fill: "none", stroke: i ? GRY : SIL, "stroke-width": 1.3 }, g);
        });
        // lone feather drifting below the wing
        var lone = buildFeather(g, 700, 596, 24, 120, 26, SIL, 1.5, true);
        lone.setAttribute("class", "detail");
        var lone2 = buildFeather(g, 838, 668, 10, 88, 19, GRY, 1.3, true);
        lone2.setAttribute("class", "detail");
      })();

      /* ---- intro scatter : fine shards strewn across the whole frame ----
         the entrance used to open with one big star bursting — childish.
         Now the dark is seeded instead with ~170 tiny flecks : small
         diamonds, thin sliver shards, small triangles, each only a few
         pixels across, scattered edge to edge so the whole screen glimmers
         finely rather than flashing once ---- */
      (function () {
        var g = document.getElementById("introShards");
        var seed = { s: 424243 }, i;
        for (i = 0; i < 170; i++) {
          var x = 20 + rnd(seed) * 1160, y = 16 + rnd(seed) * 728;
          var s = 1.4 + rnd(seed) * 3.1, kind = rnd(seed);
          var op = (0.3 + rnd(seed) * 0.6).toFixed(2);
          if (kind < 0.55) { // small diamond fleck
            el("path", { "class": "intro-shard", d: diamondD(x, y, s, s * (1.2 + rnd(seed) * 0.5)), fill: rnd(seed) < 0.3 ? INK : SIL, opacity: op }, g);
          } else if (kind < 0.82) { // thin sliver shard, random exact angle
            var a = Math.round(rnd(seed) * 360);
            el("path", { "class": "intro-shard", d: "M" + x.toFixed(1) + "," + y.toFixed(1) + " l" + (s * 3).toFixed(1) + "," + (s * 0.5).toFixed(1) + " l" + (-s * 1.2).toFixed(1) + "," + (s * 1.1).toFixed(1) + " Z", fill: "none", stroke: SIL, "stroke-width": 0.9, opacity: op, transform: "rotate(" + a + " " + x.toFixed(1) + " " + y.toFixed(1) + ")" }, g);
          } else { // small triangle point
            el("path", { "class": "intro-shard", d: "M" + x.toFixed(1) + "," + (y - s).toFixed(1) + " L" + (x + s).toFixed(1) + "," + (y + s).toFixed(1) + " L" + (x - s).toFixed(1) + "," + (y + s).toFixed(1) + " Z", fill: "none", stroke: GRY, "stroke-width": 0.9, opacity: op }, g);
          }
        }
      })();

      /* ============================================================
         ZONE ART — the drawing's patterns become the page's ground
         ============================================================ */
      function scaleField(svg, w, h, cell, rowH, strokeA, strokeB, seedN) {
        void seedN; // exact grid now : no jitter, no randomness — algorithmic repetition
        var y, x, row = 0;
        for (y = rowH * 0.4; y < h + rowH; y += rowH, row++) {
          for (x = (row % 2) * cell * 0.5; x < w + cell; x += cell) {
            // pointed scales : two straight segments to a hard tip, perfectly tiled
            el("path", { d: "M" + (x - cell * 0.52) + "," + y + " L" + x + "," + (y - rowH * 1.04) + " L" + (x + cell * 0.52) + "," + y, fill: "none", stroke: row % 2 ? strokeB : strokeA, "stroke-width": 1, opacity: 0.34 }, svg);
            el("path", { d: "M" + (x - cell * 0.3) + "," + (y + 1) + " L" + x + "," + (y - rowH * 0.58) + " L" + (x + cell * 0.3) + "," + (y + 1), fill: "none", stroke: strokeB, "stroke-width": 0.8, opacity: 0.22 }, svg);
          }
        }
      }
      function spiralField(svg, spots) {
        spots.forEach(function (s, i) {
          el("path", { d: spiralD(s[0], s[1], s[2], 2.5, i % 2 ? -1 : 1), fill: "none", stroke: i % 2 ? GRY : SIL, "stroke-width": 1.1, opacity: 0.3 }, svg);
        });
      }
      function triField(svg, w, h, seedN) {
        var seed = { s: seedN }, i;
        for (i = 0; i < 60; i++) {
          var x = rnd(seed) * w, y = rnd(seed) * h, s = 8 + rnd(seed) * 22;
          el("path", { d: "M" + x + "," + (y + s) + " L" + (x + s * 0.5) + "," + y + " L" + (x + s) + "," + (y + s) + " Z", fill: "none", stroke: GRY, "stroke-width": 0.9, opacity: 0.26 }, svg);
        }
      }
      // zone backgrounds
      scaleField(document.getElementById("scaleSeaBg"), 1200, 700, 46, 34, SIL, GRY, 555);
      (function () {
        var svg = document.getElementById("gardenBg");
        buildFlower(svg, 1050, 130, 120, GRY);
        buildFlower(svg, 90, 620, 90, GRY);
        spiralField(svg, [[240, 140, 60], [1020, 560, 74], [620, 640, 44], [140, 330, 38]]);
        triField(svg, 1200, 700, 777);
      })();
      (function () {
        var svg = document.getElementById("bandBg");
        scaleField(svg, 1200, 700, 60, 44, GRY, DIM, 999);
        spiralField(svg, [[1080, 150, 52], [150, 560, 58]]);
      })();
      (function () {
        var svg = document.getElementById("finaleBg");
        buildFlower(svg, 120, 110, 84, GRY);
        buildFlower(svg, 1090, 500, 96, GRY);
        spiralField(svg, [[1060, 120, 56], [150, 480, 48], [600, 560, 36]]);
        scaleField(svg, 1200, 600, 52, 38, GRY, DIM, 31337);
      })();

      /* ---- feather band (zone 01) : a row of great feathers ---- */
      (function () {
        var svg = document.getElementById("featherBand");
        // hard crystal shards behind the feathers : long acute kites with
        // crisp outline edges and an inner facet seam — no rounded glow mass
        el("polygon", { points: "16,150 430,52 1184,150 430,248", fill: "rgba(255,255,255,0.045)", stroke: "rgba(255,255,255,0.34)", "stroke-width": 1.2, "stroke-linejoin": "miter" }, svg);
        el("polygon", { points: "180,150 520,88 1020,150 520,212", fill: "rgba(255,255,255,0.05)", stroke: "rgba(255,255,255,0.24)", "stroke-width": 1, "stroke-linejoin": "miter" }, svg);
        el("path", { d: "M16,150 L1184,150 M430,52 L430,248", fill: "none", stroke: "rgba(255,255,255,0.14)", "stroke-width": 1 }, svg);
        var g = el("g", { transform: "translate(60,168) rotate(-7)" }, svg);
        [[0, 300], [1, 340], [2, 330], [3, 290], [4, 240]].forEach(function (f, i) {
          buildFeather(g, i * 215, (i % 2) * 26 - 8, -4 + i * 2, f[1], 62 - i * 3, i % 2 ? SIL : INK, 1.7, true);
        });
        var g2 = el("g", { transform: "translate(150,238) rotate(3)" }, svg);
        [[0], [1], [2], [3]].forEach(function (f, i) {
          buildFeather(g2, i * 240, 0, 2, 250 - i * 18, 46, GRY, 1.4, true);
        });
      })();

      /* ---- garden band (zone 02) : flowers, diamond cluster, square spirals ---- */
      (function () {
        var svg = document.getElementById("gardenBand");
        buildFlower(svg, 170, 160, 118);
        buildFlower(svg, 1030, 160, 118, SIL);
        buildFlower(svg, 600, 66, 44, GRY);
        el("path", { d: spiralD(392, 168, 74, 2.6, 1), fill: "none", stroke: INK, "stroke-width": 1.8 }, svg);
        el("path", { d: spiralD(808, 168, 74, 2.6, -1), fill: "none", stroke: INK, "stroke-width": 1.8 }, svg);
        el("path", { d: spiralD(392, 168, 50, 2.2, 1), fill: "none", stroke: GRY, "stroke-width": 1.1 }, svg);
        el("path", { d: spiralD(808, 168, 50, 2.2, -1), fill: "none", stroke: GRY, "stroke-width": 1.1 }, svg);
        // diamond cluster in the middle : concentric frames + exact point grid
        var cx = 600, cy = 196, i, gx, gy;
        [58, 44, 30, 16].forEach(function (r, k) {
          el("path", { d: diamondD(cx, cy, r, r * 1.1), fill: "none", stroke: k % 2 ? SIL : INK, "stroke-width": 1.5 }, svg);
        });
        for (gy = -3; gy <= 3; gy++) for (gx = -3; gx <= 3; gx++) {
          if (Math.abs(gx) + Math.abs(gy) > 3 || (gx === 0 && gy === 0)) continue;
          el("path", { d: diamondD(cx + gx * 13, cy + gy * 13, 2.2), fill: SIL, opacity: 0.8 }, svg);
        }
        el("path", { d: diamondD(cx, cy, 4), fill: INK }, svg);
      })();

      /* ---- geometric band (zone 03) : the hem of the drawing, full width ---- */
      (function () {
        var svg = document.getElementById("geoBand"), x, y, i;
        function row(yBase, h, draw) { draw(yBase, h); }
        // triangle strip
        row(28, 44, function (yB) {
          var d = "", d2 = "";
          for (x = 0; x < 1200; x += 40) { d += "M" + x + "," + (yB + 40) + " L" + (x + 20) + "," + yB + " L" + (x + 40) + "," + (yB + 40) + " Z "; d2 += "M" + (x + 8) + "," + (yB + 40) + " L" + (x + 20) + "," + (yB + 14) + " L" + (x + 32) + "," + (yB + 40) + " Z "; }
          el("path", { d: d, fill: "none", stroke: INK, "stroke-width": 1.4 }, svg);
          el("path", { d: d2, fill: "none", stroke: GRY, "stroke-width": 1 }, svg);
        });
        // zigzag strip
        row(96, 30, function (yB) {
          [0, 13].forEach(function (off, k) {
            var d = "M0," + (yB + off + 12), f = 1;
            for (x = 0; x < 1200; x += 24) { d += " L" + (x + 24) + "," + (yB + off + (f > 0 ? 0 : 12)); f *= -1; }
            el("path", { d: d, fill: "none", stroke: k ? GRY : SIL, "stroke-width": 1.3 }, svg);
          });
        });
        // maze squares strip
        row(150, 56, function (yB) {
          for (x = 14; x < 1180; x += 78) {
            el("rect", { x: x, y: yB, width: 52, height: 52, fill: "none", stroke: SIL, "stroke-width": 1.2 }, svg);
            el("rect", { x: x + 10, y: yB + 10, width: 32, height: 32, fill: "none", stroke: GRY, "stroke-width": 1.1 }, svg);
            el("path", { d: "M" + (x + 20) + "," + (yB + 20) + " h12 v12 h-12 Z", fill: "none", stroke: INK, "stroke-width": 1.1 }, svg);
            el("path", { d: diamondD(x + 26, yB + 26, 2.8), fill: SIL }, svg);
          }
        });
        // zigzag + diamond strip
        row(228, 40, function (yB) {
          var d = "M0," + (yB + 24), xx;
          for (xx = 0; xx < 1200; xx += 34) d += " L" + (xx + 17) + "," + (yB + 2) + " L" + (xx + 34) + "," + (yB + 24);
          el("path", { d: d, fill: "none", stroke: SIL, "stroke-width": 1.3 }, svg);
          for (i = 0; i < 40; i++) el("path", { d: diamondD(15 + i * 30, yB + 36, 2.6), fill: GRY }, svg);
        });
        void y;
      })();

      /* ---- split the title into chars ---- */
      document.querySelectorAll("#mainTitle .line").forEach(function (line) {
        var text = line.getAttribute("data-line");
        text.split("").forEach(function (c) {
          var s = document.createElement("span");
          s.className = "ch" + (c === " " ? " sp" : "");
          s.textContent = c === " " ? "\u00A0" : c;
          line.appendChild(s);
        });
      });

      /* ============================================================
         THE NETWORK — roots of light growing through the black
         (canvas; the mesh is spun from the drawing's own density)
         ============================================================ */
      var canvas = document.getElementById("net");
      var ctx = canvas.getContext("2d");
      var W = 0, H = 0, DPR = 1;
      var branches = [], pulses = [], particles = [], ripples = [];
      var mouse = { x: -9999, y: -9999 };
      window.__netGrow = reduced ? 1 : 0;

      function buildNetwork() {
        branches = []; pulses = []; particles = [];
        var seed = { s: 1357911 };
        function R() { return rnd(seed); }
        // hotspots follow the drawing's geography (fractions of the viewport)
        var spots = [
          { x: 0.44, y: 0.42, power: 1.0 },   // the wing root / keel
          { x: 0.13, y: 0.29, power: 0.8 },   // great angular flower (now above the diamond)
          { x: 0.29, y: 0.38, power: 0.7 },   // shard cluster (now below the flower)
          { x: 0.72, y: 0.30, power: 0.55 },  // mid wing
          { x: 0.60, y: 0.78, power: 0.5 },   // tail / band
          { x: 0.90, y: 0.62, power: 0.45 }   // wind side
        ];
        var target = Math.round(Math.min(560, Math.max(300, W * H / 3400)));
        function grow(x, y, angle, len, width, delay, depth) {
          if (branches.length >= target || len < 12 || depth > 7) return;
          var pts = [[x, y]], steps = 4 + Math.floor(R() * 5), i, a = angle;
          for (i = 0; i < steps; i++) {
            a += (R() - 0.5) * 0.85;
            var stepLen = len * (0.16 + R() * 0.14);
            x += Math.cos(a) * stepLen; y += Math.sin(a) * stepLen;
            pts.push([x, y]);
          }
          branches.push({ pts: pts, w: width, delay: delay, dur: 0.16 + R() * 0.2, mx: pts[Math.floor(pts.length / 2)][0], my: pts[Math.floor(pts.length / 2)][1] });
          var kids = depth < 2 ? 2 : (R() < 0.72 ? 1 : 2);
          for (i = 0; i < kids; i++) {
            var pi = 1 + Math.floor(R() * (pts.length - 1));
            grow(pts[pi][0], pts[pi][1], a + (R() < 0.5 ? -1 : 1) * (0.35 + R() * 0.75), len * (0.55 + R() * 0.25), Math.max(0.4, width * 0.72), delay + 0.1 + R() * 0.14, depth + 1);
          }
          if (R() < 0.4) grow(pts[pts.length - 1][0], pts[pts.length - 1][1], a + (R() - 0.5) * 0.5, len * 0.6, Math.max(0.4, width * 0.8), delay + 0.12, depth + 1);
        }
        spots.forEach(function (s) {
          var n = Math.round(7 * s.power) + 3, i;
          for (i = 0; i < n; i++) {
            grow(s.x * W, s.y * H, (i / n) * Math.PI * 2 + R() * 0.6, (120 + R() * 150) * (0.7 + s.power * 0.5), 1.5, R() * 0.12, 0);
          }
        });
        // pulses that ride the lines
        for (var p = 0; p < 26; p++) {
          pulses.push({ b: Math.floor(R() * branches.length), t: R(), speed: 0.0016 + R() * 0.003, size: 1 + R() * 1.8 });
        }
        // drifting dust of light
        var pn = Math.round(Math.min(110, W / 12));
        for (var q = 0; q < pn; q++) {
          particles.push({ x: R() * W, y: R() * H, r: 0.5 + R() * 1.6, vx: (R() - 0.5) * 0.14, vy: -0.05 - R() * 0.16, ph: R() * Math.PI * 2, ps: 0.008 + R() * 0.02 });
        }
      }
      function pointOnBranch(b, t) {
        var pts = b.pts, seg = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(seg)), f = seg - i;
        return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f];
      }
      var frame = 0;
      function drawNet() {
        frame++;
        ctx.clearRect(0, 0, W, H);
        var growP = window.__netGrow, i, b, j;
        ctx.lineCap = "butt"; ctx.lineJoin = "miter";
        for (i = 0; i < branches.length; i++) {
          b = branches[i];
          var local = (growP - b.delay) / b.dur;
          if (local <= 0) continue;
          if (local > 1) local = 1;
          // light near the pointer, and inside fresh ripples
          var boost = 0;
          var dx = b.mx - mouse.x, dy = b.my - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < 32400) boost = (1 - Math.sqrt(d2) / 180) * 0.75;
          for (j = 0; j < ripples.length; j++) {
            var rp = ripples[j], rd = Math.hypot(b.mx - rp.x, b.my - rp.y);
            if (Math.abs(rd - rp.r) < 46) boost = Math.max(boost, (1 - Math.abs(rd - rp.r) / 46) * rp.a * 0.9);
          }
          var flick = 0.9 + 0.1 * Math.sin(frame * 0.05 + i * 1.7);
          ctx.strokeStyle = "rgba(232,232,240," + (0.10 + boost * 0.85).toFixed(3) + ")";
          ctx.lineWidth = b.w * (0.8 + boost * 0.9);
          ctx.beginPath();
          var upto = 1 + (b.pts.length - 1) * local;
          for (j = 0; j < b.pts.length; j++) {
            var px = b.pts[j][0], py = b.pts[j][1];
            if (j > 0 && j > upto - 1 && j < upto) {
              var prev = b.pts[j - 1], f = upto - j;
              px = prev[0] + (px - prev[0]) * f; py = prev[1] + (py - prev[1]) * f;
            }
            if (j === 0) ctx.moveTo(px, py); else if (j <= upto) ctx.lineTo(px, py);
          }
          ctx.stroke();
          if (boost > 0.25 && local >= 1) { // junction shard where light gathers
            var jr = 1.6 + boost * 2;
            ctx.fillStyle = "rgba(255,255,255," + (boost * flick * 0.85).toFixed(3) + ")";
            ctx.beginPath();
            ctx.moveTo(b.mx, b.my - jr); ctx.lineTo(b.mx + jr, b.my); ctx.lineTo(b.mx, b.my + jr); ctx.lineTo(b.mx - jr, b.my);
            ctx.closePath(); ctx.fill();
          }
        }
        // hotspot cores : no big star — a dense little cluster of tiny
        // diamond flecks gathers where the lines run thickest
        var spotsPx = [[0.44, 0.42, 130], [0.13, 0.29, 84], [0.29, 0.38, 66], [0.72, 0.30, 60]];
        if (growP > 0.55) {
          ctx.globalCompositeOperation = "lighter";
          var fadeIn = Math.min(1, (growP - 0.55) * 2.4);
          spotsPx.forEach(function (s, k) {
            var cx = s[0] * W, cy = s[1] * H, rot = frame * 0.0022 + k * 0.9, fi;
            var spread = s[2] * 0.36 * (0.85 + 0.15 * Math.sin(frame * 0.021 + k * 2.1));
            for (fi = 0; fi < 11; fi++) {
              var fa = rot + fi * 2.39996; // golden-angle scatter, always even
              var fr = spread * (0.2 + ((fi * 37 + k * 11) % 10) / 12);
              var fx = cx + Math.cos(fa) * fr, fy = cy + Math.sin(fa) * fr;
              var fs = 1.3 + ((fi * 7 + k * 3) % 4) * 0.85;
              var tw = 0.5 + 0.5 * Math.sin(frame * 0.05 + fi * 1.9 + k * 2.1);
              ctx.fillStyle = "rgba(240,240,248," + (fadeIn * (0.18 + 0.5 * tw)).toFixed(3) + ")";
              ctx.beginPath();
              ctx.moveTo(fx, fy - fs * 1.7); ctx.lineTo(fx + fs * 1.7, fy); ctx.lineTo(fx, fy + fs * 1.7); ctx.lineTo(fx - fs * 1.7, fy);
              ctx.closePath(); ctx.fill();
            }
            // one core diamond, still small
            var cs = 3.4 + 0.8 * Math.sin(frame * 0.04 + k);
            ctx.fillStyle = "rgba(255,255,255," + (fadeIn * 0.5).toFixed(3) + ")";
            ctx.beginPath();
            ctx.moveTo(cx, cy - cs * 1.7); ctx.lineTo(cx + cs * 1.7, cy); ctx.lineTo(cx, cy + cs * 1.7); ctx.lineTo(cx - cs * 1.7, cy);
            ctx.closePath(); ctx.fill();
          });
          ctx.globalCompositeOperation = "source-over";
        }
        // pulses riding the lines
        if (growP > 0.7 && !reduced) {
          pulses.forEach(function (p) {
            p.t += p.speed * 16;
            if (p.t > 1) { p.t = 0; p.b = Math.floor(Math.random() * branches.length); }
            var br = branches[p.b]; if (!br) return;
            var pos = pointOnBranch(br, p.t);
            var tw = 0.55 + 0.45 * Math.sin(frame * 0.12 + p.b);
            ctx.fillStyle = "rgba(255,255,255," + (0.9 * tw).toFixed(3) + ")";
            ctx.beginPath();
            ctx.moveTo(pos[0], pos[1] - p.size * 1.5); ctx.lineTo(pos[0] + p.size * 1.5, pos[1]); ctx.lineTo(pos[0], pos[1] + p.size * 1.5); ctx.lineTo(pos[0] - p.size * 1.5, pos[1]);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = "rgba(255,255,255," + (0.35 * tw).toFixed(3) + ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            var or2 = p.size * 3.6;
            ctx.moveTo(pos[0], pos[1] - or2); ctx.lineTo(pos[0] + or2, pos[1]); ctx.lineTo(pos[0], pos[1] + or2); ctx.lineTo(pos[0] - or2, pos[1]);
            ctx.closePath(); ctx.stroke();
          });
        }
        // dust
        particles.forEach(function (p) {
          p.x += p.vx; p.y += p.vy; p.ph += p.ps;
          if (p.y < -4) { p.y = H + 4; p.x = Math.random() * W; }
          if (p.x < -4) p.x = W + 4; if (p.x > W + 4) p.x = -4;
          var a = 0.14 + 0.5 * (0.5 + 0.5 * Math.sin(p.ph));
          ctx.fillStyle = "rgba(240,240,246," + a.toFixed(3) + ")";
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - p.r * 1.5); ctx.lineTo(p.x + p.r * 1.5, p.y); ctx.lineTo(p.x, p.y + p.r * 1.5); ctx.lineTo(p.x - p.r * 1.5, p.y);
          ctx.closePath(); ctx.fill();
        });
        // pointer halo : two counter-rotating diamonds of light
        if (mouse.x > -100) {
          var hr = 118 + 14 * Math.sin(frame * 0.03), hrot = frame * 0.004, hi, ha, hx, hy;
          [[hr, hrot, 0.13], [hr * 0.55, -hrot * 1.4, 0.1]].forEach(function (cfg) {
            ctx.strokeStyle = "rgba(255,255,255," + cfg[2] + ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (hi = 0; hi < 4; hi++) {
              ha = cfg[1] + hi * Math.PI / 2;
              hx = mouse.x + Math.cos(ha) * cfg[0]; hy = mouse.y + Math.sin(ha) * cfg[0];
              if (hi === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
            }
            ctx.closePath(); ctx.stroke();
          });
        }
        // ripples of light : expanding rotating diamonds
        ripples = ripples.filter(function (r) { return r.a > 0.012; });
        ripples.forEach(function (r) {
          r.r += 5.2; r.a *= 0.94;
          var rrot = r.r * 0.012, ri, ra, rx, ry;
          [[1, 0.75], [0.72, 0.35]].forEach(function (cfg) {
            ctx.strokeStyle = "rgba(255,255,255," + (r.a * cfg[1]).toFixed(3) + ")";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            for (ri = 0; ri < 4; ri++) {
              ra = rrot + Math.PI / 4 + ri * Math.PI / 2;
              rx = r.x + Math.cos(ra) * r.r * cfg[0]; ry = r.y + Math.sin(ra) * r.r * cfg[0];
              if (ri === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
            }
            ctx.closePath(); ctx.stroke();
          });
        });
        if (!reduced) requestAnimationFrame(drawNet);
      }
      function sizeNet() {
        DPR = Math.min(window.devicePixelRatio || 1, 1.75);
        W = window.innerWidth; H = window.innerHeight;
        canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        buildNetwork();
        if (reduced) drawNet();
      }
      /* ---- hero framing : on portrait screens show the whole composition
         (garden, shard cluster, wing) floating in the black, so nothing
         of the original layout is cropped away ---- */
      var birdSvg = document.getElementById("birdSvg");
      function frameBird() {
        if (!birdSvg) return;
        birdSvg.setAttribute("preserveAspectRatio",
          window.innerWidth < 700 ? "xMidYMid meet" : "xMidYMid slice");
      }
      frameBird();
      var resizeTimer = null;
      window.addEventListener("resize", function () {
        clearTimeout(resizeTimer);
        frameBird();
        resizeTimer = setTimeout(sizeNet, 220);
      });
      sizeNet();
      if (!reduced) requestAnimationFrame(drawNet);

      /* ---- pointer : light follows, taps send ripples ---- */
      var hero = document.getElementById("hero");
      window.addEventListener("pointermove", function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
      window.addEventListener("pointerdown", function (e) {
        ripples.push({ x: e.clientX, y: e.clientY, r: 6, a: 1 });
        if (ripples.length > 5) ripples.shift();
        // a breath of dust bursts outward
        for (var i = 0; i < 10; i++) {
          var a = Math.random() * Math.PI * 2, v = 0.4 + Math.random() * 1.1;
          particles.push({ x: e.clientX, y: e.clientY, r: 0.6 + Math.random() * 1.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.2, ph: Math.random() * 6, ps: 0.03 });
        }
      }, { passive: true });

      /* ============================================================
         GSAP — the work ignites
         ============================================================ */
      if (window.gsap) {
        gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

        // prepare stroke-draw for every .draw path
        var drawPaths = gsap.utils.toArray(".draw");
        drawPaths.forEach(function (p) {
          try {
            var len = p.getTotalLength();
            p.style.strokeDasharray = len;
            p.style.strokeDashoffset = reduced ? 0 : len;
          } catch (e) { /* decorative only */ }
        });
        if (!reduced) {
          gsap.set("#birdSvg .detail", { opacity: 0 });
          gsap.set("#introShards .intro-shard", { opacity: 0 });
          gsap.set("#mainTitle .ch", { yPercent: 115 });
          gsap.set(["#titleScript", ".title-jp", ".script-tl", ".sig", ".corner", ".scroll-hint"], { opacity: 0 });
          gsap.set(".title-block .kicker", { opacity: 0 });

          var tl = gsap.timeline({ defaults: { ease: "power2.inOut" } });
          // 1. the roots grow
          tl.to(window, { __netGrow: 1, duration: 3.4, ease: "power2.inOut" }, 0);
          // 2. fine shards scatter in across the whole frame — hundreds of
          // tiny flecks kindling one by one, no single big star bursting open
          tl.to("#introShards .intro-shard", { opacity: function (i, t) { return t.getAttribute("opacity") || 0.6; }, duration: 0.45, stagger: { each: 0.006, from: "random" }, ease: "power1.out" }, 1.5);
          // 3. the bird assembles in strokes
          tl.to("#birdSvg .draw", { strokeDashoffset: 0, duration: 1.9, stagger: 0.028, ease: "power2.inOut" }, 1.15);
          // 4. the fine detail fades in like ink soaking
          tl.to("#birdSvg .detail", { opacity: function (i, t) { return t.getAttribute("opacity") || 1; }, duration: 1.1, stagger: { each: 0.004, from: "random" }, ease: "power1.out" }, 2.2);
          // 5. lettering, corner marks
          tl.to(".corner", { opacity: 1, duration: 0.8 }, 2.5)
            .to(".script-tl", { opacity: 1, duration: 1, ease: "power1.out" }, 2.7)
            .to(".title-block .kicker", { opacity: 1, duration: 0.7 }, 2.85)
            .to("#mainTitle .ch", { yPercent: 0, duration: 0.9, stagger: 0.045, ease: "power4.out" }, 2.95)
            .to("#titleScript", { opacity: 1, duration: 1.1, ease: "power1.out" }, 3.6)
            .to(".title-jp", { opacity: 1, duration: 1 }, 3.85)
            .to(".sig", { opacity: 1, duration: 0.9 }, 4.0)
            .to(".scroll-hint", { opacity: 1, duration: 0.9 }, 4.2);

          /* ---- idle life ---- */
          // the great wing breathes : far fan, near fan, each feather offset
          gsap.to("#wingGroup", { rotation: -2.4, svgOrigin: "580 300", duration: 3.4, yoyo: true, repeat: -1, ease: "sine.inOut" });
          gsap.to("#wingFar", { rotation: 1.6, svgOrigin: "574 306", duration: 4.3, yoyo: true, repeat: -1, ease: "sine.inOut" });
          gsap.to("#coverts", { rotation: -1.1, svgOrigin: "580 300", duration: 3, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 0.4 });
          // the bird floats
          gsap.to("#birdFloat", { y: -13, duration: 3.8, yoyo: true, repeat: -1, ease: "sine.inOut" });
          // glow breathes, the shard grid shimmers
          gsap.to("#glowCore", { opacity: 0.55, duration: 2.6, yoyo: true, repeat: -1, ease: "sine.inOut" });
          gsap.utils.toArray(".dot-shard").forEach(function (d, i) {
            gsap.to(d, { opacity: 0.25, duration: 0.9 + (i % 7) * 0.16, yoyo: true, repeat: -1, ease: "sine.inOut", delay: (i % 11) * 0.13 });
          });
          gsap.utils.toArray(".twinkle").forEach(function (s, i) {
            gsap.to(s, { opacity: 0.15, scale: 0.7, transformOrigin: "50% 50%", duration: 1.1 + i * 0.2, yoyo: true, repeat: -1, ease: "sine.inOut", delay: i * 0.3 });
          });
          // the scattered intro flecks keep a faint, uneven glimmer
          gsap.utils.toArray(".intro-shard").forEach(function (s, i) {
            var rest = parseFloat(s.getAttribute("opacity")) || 0.6;
            gsap.to(s, { opacity: rest * 0.3, duration: 1 + (i % 9) * 0.17, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 4.6 + (i % 13) * 0.21 });
          });
          // pulses of light ride the longest feathers
          var pulsePaths = gsap.utils.toArray("#feathersNear .feather-outline").slice(1, 5);
          gsap.utils.toArray(".pulse-dot").forEach(function (dot, i) {
            var path = pulsePaths[i % pulsePaths.length];
            if (!path) return;
            gsap.set(dot, { opacity: 0.9 });
            gsap.to(dot, {
              motionPath: { path: path, align: path, alignOrigin: [0.5, 0.5] },
              duration: 5 + i * 1.7, repeat: -1, ease: "none", delay: 4.4 + i * 1.3,
              repeatDelay: 1.2
            });
            gsap.to(dot, { opacity: 0.15, duration: 1.4, yoyo: true, repeat: -1, ease: "sine.inOut" });
          });
          // a blade of light sweeps the dark, now and then
          gsap.fromTo("#scan", { y: "-14vh", opacity: 0 },
            { keyframes: [
              { opacity: 0.85, duration: 0.4 },
              { y: "118vh", duration: 2.6, ease: "power1.inOut" },
              { opacity: 0, duration: 0.4 }
            ], repeat: -1, repeatDelay: 6.5, delay: 5 });
          // the scroll wire's loading charge is a CSS keyframe loop on
          // .scroll-hint .wire::after — no GSAP transform on the wire
          // itself, so the fill runs the line's full length uninterrupted

          /* ---- parallax : drifting inside the drawing ---- */
          var layers = gsap.utils.toArray("[data-depth]").map(function (g) {
            return { x: gsap.quickTo(g, "x", { duration: 0.9, ease: "power3.out" }),
                     y: gsap.quickTo(g, "y", { duration: 0.9, ease: "power3.out" }),
                     depth: parseFloat(g.getAttribute("data-depth")) || 6 };
          });
          var titleX = gsap.quickTo(".title-block", "x", { duration: 1, ease: "power3.out" });
          hero.addEventListener("pointermove", function (e) {
            var nx = (e.clientX / window.innerWidth - 0.5), ny = (e.clientY / window.innerHeight - 0.5);
            layers.forEach(function (l) { l.x(nx * l.depth); l.y(ny * l.depth * 0.6); });
            titleX(nx * -10);
          });
          // touching the bird : a flare through the wing
          document.getElementById("bird").addEventListener("pointerdown", function () {
            gsap.fromTo("#glowCore", { opacity: 1 }, { opacity: 0.55, duration: 1.4, ease: "power2.out" });
          });

          /* ---- scroll : zones ignite as you descend into the work ---- */
          gsap.utils.toArray(".reveal").forEach(function (block) {
            gsap.from(block, {
              opacity: 0, y: 44, duration: 1.1, ease: "power3.out",
              scrollTrigger: { trigger: block, start: "top 82%" }
            });
          });
          gsap.utils.toArray(".zone-art svg").forEach(function (svg) {
            gsap.from(svg, {
              opacity: 0, duration: 1.6, ease: "power1.out",
              scrollTrigger: { trigger: svg, start: "top 92%" }
            });
          });
          gsap.utils.toArray(".band-full svg").forEach(function (svg) {
            var paths = svg.querySelectorAll("path, circle, rect, ellipse");
            gsap.from(paths, {
              opacity: 0, duration: 0.7, stagger: { each: 0.006, from: "random" }, ease: "power1.out",
              scrollTrigger: { trigger: svg, start: "top 88%" }
            });
          });
          // slow drift of the pattern grounds while scrolling
          [["#scaleSeaBg", -26], ["#gardenBg", 20], ["#bandBg", -18], ["#finaleBg", 14]].forEach(function (cfg) {
            gsap.to(cfg[0], { y: cfg[1], ease: "none",
              scrollTrigger: { trigger: cfg[0], start: "top bottom", end: "bottom top", scrub: 1.2 } });
          });
        } else {
          // reduced motion : everything simply present
          gsap.set(".detail", { opacity: function (i, t) { return t.getAttribute("opacity") || 1; } });
        }
        // the bird's light lives only in the hard-edged glowCore facets —
        // no blurred filter halo anywhere on the page
      } else {
        // no GSAP : the drawing still stands complete
        document.querySelectorAll(".detail").forEach(function (d) {
          d.style.opacity = d.getAttribute("opacity") || 1;
        });
      }
    })();
    
