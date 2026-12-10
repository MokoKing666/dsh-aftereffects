/* ============================================================================
 * dsh-aftereffects — ExtendScript runtime
 * ----------------------------------------------------------------------------
 * This file is evaluated inside Adobe After Effects by the host plugin. It is
 * plain ES3-compatible ExtendScript: no modules, no arrow functions, no
 * template literals, no let/const. Everything here runs in AE's own engine.
 *
 * It exposes one global object: `DSH`. The daemon and the batch runner call
 * into it with a JSON payload and get a JSON-serialisable value back.
 * ========================================================================== */

var DSH = (function () {
  var VERSION = '4.0.0';

  /* ---------------------------------------------------------------- utils */

  function isArray(v) {
    return v instanceof Array;
  }

  function isNum(v) {
    return typeof v === 'number' && isFinite(v);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  /** "#1a7cff" | "#1a7cff80" | "#abc" | [r,g,b] | [r,g,b,a] -> [r,g,b,a] in 0..1 */
  function color(v, alpha) {
    if (v === undefined || v === null || v === '') return null;
    if (isArray(v)) {
      var a = (v.length > 3 && isNum(v[3])) ? v[3] : (isNum(alpha) ? alpha : 1);
      return [v[0], v[1], v[2], a];
    }
    var s = String(v).replace(/^\s+|\s+$/g, '').replace(/^#/, '');
    if (s.length === 3) s = s.charAt(0) + s.charAt(0) + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2);
    if (s.length !== 6 && s.length !== 8) return [1, 1, 1, 1];
    var r = parseInt(s.substring(0, 2), 16) / 255;
    var g = parseInt(s.substring(2, 4), 16) / 255;
    var b = parseInt(s.substring(4, 6), 16) / 255;
    var al = s.length === 8 ? parseInt(s.substring(6, 8), 16) / 255 : (isNum(alpha) ? alpha : 1);
    return [r, g, b, al];
  }

  function rgb3(v) {
    var c = color(v);
    return c ? [c[0], c[1], c[2]] : [0, 0, 0];
  }

  function rgba4(v, alpha) {
    var c = color(v, alpha);
    if (!c) c = [0, 0, 0, 1];
    if (!isNum(alpha)) return c;
    return [c[0], c[1], c[2], alpha];
  }

  function fsPath(p) {
    return String(p).replace(/\\/g, '/');
  }

  function decodePath(p) {
    if (!p) return p;
    return String(p).replace(/%5B/g, '[').replace(/%5D/g, ']').replace(/%20/g, ' ');
  }

  function ensureFolder(path) {
    var f = new Folder(fsPath(path));
    if (!f.exists) {
      try { f.create(); } catch (e) {}
    }
    return f;
  }

  function writeText(path, text) {
    var f = new File(fsPath(path));
    f.encoding = 'UTF-8';
    f.open('w');
    f.write(text);
    f.close();
    return f;
  }

  function readText(path) {
    var f = new File(fsPath(path));
    if (!f.exists) return null;
    f.encoding = 'UTF-8';
    if (!f.open('r')) return null;
    var s = f.read();
    f.close();
    return s;
  }

  function fileInfo(path) {
    var f = new File(fsPath(path));
    if (!f.exists) return { path: fsPath(path), name: f.name, exists: false, size: 0 };
    return { path: f.fsName, name: f.name, exists: true, size: f.length };
  }

  /**
   * Runtime entries are called with one JSON payload. A single-argument entry
   * accepts either the bare value or `{ <key>: value }`, so both
   * `saveProject('/x.aep')` and `saveProject({ path: '/x.aep' })` work.
   */
  function argOf(payload, key) {
    if (payload !== null && typeof payload === 'object' && !(payload instanceof Array)) {
      if (payload[key] !== undefined) return payload[key];
    }
    return payload;
  }

  /* ------------------------------------------------------------- project */

  /**
   * Start from a clean project without app.newProject(), which terminates a
   * headless After Effects. Removing every item leaves an empty project that
   * behaves the same way for our purposes.
   */
  function resetProject() {
    var rq = app.project.renderQueue;
    while (rq.numItems > 0) {
      try { rq.item(1).remove(); } catch (e) { break; }
    }
    for (var i = app.project.numItems; i >= 1; i--) {
      try { app.project.item(i).remove(); } catch (e2) {}
    }
    return app.project.numItems;
  }

  function projectInfo() {
    var items = [];
    for (var i = 1; i <= app.project.numItems; i++) {
      var it = app.project.item(i);
      var rec = { id: it.id, name: it.name, type: it.typeName };
      if (it instanceof CompItem) {
        rec.width = it.width; rec.height = it.height;
        rec.duration = it.duration; rec.frameRate = it.frameRate;
        rec.layers = it.numLayers;
      }
      items.push(rec);
    }
    return {
      file: app.project.file ? app.project.file.fsName : null,
      items: items,
      count: app.project.numItems,
      renderQueue: app.project.renderQueue.numItems,
      bitsPerChannel: app.project.bitsPerChannel
    };
  }

  function findComp(name) {
    if (!name) {
      // the most recently created composition wins
      for (var i = app.project.numItems; i >= 1; i--) {
        if (app.project.item(i) instanceof CompItem) return app.project.item(i);
      }
      throw new Error('project has no composition');
    }
    for (var j = 1; j <= app.project.numItems; j++) {
      var it = app.project.item(j);
      if (it instanceof CompItem && it.name === name) return it;
    }
    for (var k = 1; k <= app.project.numItems; k++) {
      var it2 = app.project.item(k);
      if (it2 instanceof CompItem && String(it2.id) === String(name)) return it2;
    }
    throw new Error('composition not found: ' + name);
  }

  /* --------------------------------------------------------------- easing */

  function easePair(kind) {
    var k = String(kind || 'auto').toLowerCase();
    if (k === 'linear' || k === 'none') return { inInf: 0, outInf: 0, linear: true };
    if (k === 'in') return { inInf: 0, outInf: 75 };
    if (k === 'out') return { inInf: 75, outInf: 0 };
    if (k === 'both' || k === 'smooth' || k === 'auto') return { inInf: 66, outInf: 66 };
    if (k === 'hold') return { hold: true };
    var n = parseFloat(k);
    if (isNum(n)) return { inInf: n, outInf: n };
    return { inInf: 66, outInf: 66 };
  }

  function propDim(p) {
    var v = p.value;
    if (isArray(v)) return v.length;
    return 1;
  }

  function easeArray(dim, influence) {
    // KeyframeEase rejects an influence outside 0.1..100, so a "no influence"
    // side of an ease must be expressed as the smallest legal value.
    var safe = isNum(influence) ? clamp(influence, 0.1, 100) : 66;
    var out = [];
    for (var i = 0; i < dim; i++) out.push(new KeyframeEase(0, safe));
    return out;
  }

  /* ----------------------------------------------------------- properties */

  var TRANSFORM = 'ADBE Transform Group';

  function transformProp(layer, matchName) {
    return layer.property(TRANSFORM).property(matchName);
  }

  /**
   * Resolve an animation target.
   *   opacity | scale | position | position.x | rotation | anchor
   *   effect:<EffectName>:<ParamName>
   *   <matchName>            (anything else is treated as a matchName path)
   */
  function resolveProp(layer, path) {
    var p = String(path || '').replace(/^\s+|\s+$/g, '');
    var low = p.toLowerCase();
    if (low === 'opacity') return { prop: transformProp(layer, 'ADBE Opacity'), axis: -1 };
    if (low === 'scale') return { prop: transformProp(layer, 'ADBE Scale'), axis: -1 };
    if (low === 'rotation') return { prop: transformProp(layer, 'ADBE Rotate Z'), axis: -1 };
    if (low === 'anchor') return { prop: transformProp(layer, 'ADBE Anchor Point'), axis: -1 };
    if (low === 'position' || low === 'pos') return { prop: transformProp(layer, 'ADBE Position'), axis: -1 };
    if (low === 'position.x') return { prop: transformProp(layer, 'ADBE Position'), axis: 0 };
    if (low === 'position.y') return { prop: transformProp(layer, 'ADBE Position'), axis: 1 };
    if (low === 'position.z') return { prop: transformProp(layer, 'ADBE Position'), axis: 2 };
    if (low === 'scale.x') return { prop: transformProp(layer, 'ADBE Scale'), axis: 0 };
    if (low === 'scale.y') return { prop: transformProp(layer, 'ADBE Scale'), axis: 1 };
    if (low.indexOf('effect:') === 0) {
      var parts = p.split(':');
      var fxName = parts[1];
      var paramName = parts.slice(2).join(':');
      var parade = layer.property('ADBE Effect Parade');
      var fx = null;
      for (var i = 1; i <= parade.numProperties; i++) {
        var cand = parade.property(i);
        if (cand.name === fxName || cand.matchName === fxName) { fx = cand; break; }
      }
      if (!fx) throw new Error('effect not found: ' + fxName);
      if (!paramName) throw new Error('effect parameter missing: ' + p);
      var target = null;
      for (var j = 1; j <= fx.numProperties; j++) {
        var pp = fx.property(j);
        if (pp.name === paramName || pp.matchName === paramName) { target = pp; break; }
      }
      if (!target) throw new Error('effect parameter not found: ' + paramName + ' on ' + fxName);
      return { prop: target, axis: -1 };
    }
    // dotted matchName path, e.g. "ADBE Transform Group.ADBE Position"
    var segs = p.split('.');
    var node = layer;
    for (var s = 0; s < segs.length; s++) node = node.property(segs[s]);
    return { prop: node, axis: -1 };
  }

  function shapeValue(raw, dim, axis, current) {
    if (axis >= 0) {
      var arr = [];
      for (var i = 0; i < dim; i++) arr.push(isArray(current) ? current[i] : (i === axis ? raw : 0));
      arr[axis] = raw;
      return arr;
    }
    if (isArray(raw)) {
      var out = [];
      for (var j = 0; j < dim; j++) out.push(isNum(raw[j]) ? raw[j] : (isArray(current) ? current[j] : 0));
      return out;
    }
    if (dim === 1) return raw;
    var uni = [];
    for (var k = 0; k < dim; k++) uni.push(raw);
    return uni;
  }

  function animate(layer, anim) {
    if (!anim) return null;
    var resolved = resolveProp(layer, anim.property);
    var p = resolved.prop;
    var dim = propDim(p);
    var fromRaw = (anim.from !== undefined) ? anim.from : (anim.value !== undefined ? anim.value : p.value);
    var toRaw = (anim.to !== undefined) ? anim.to : fromRaw;
    var start = isNum(anim.start) ? anim.start : 0;
    var end = isNum(anim.end) ? anim.end : (start + 1);

    var base = p.value;
    var fromV = shapeValue(fromRaw, dim, resolved.axis, base);
    var toV = shapeValue(toRaw, dim, resolved.axis, base);

    var ease = easePair(anim.ease);
    if (ease.hold) {
      p.setValueAtTime(start, fromV);
      p.setValueAtTime(end, toV);
      p.setInterpolationTypeAtKey(p.nearestKeyIndex(start), KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
      return { property: anim.property, keys: 2, ease: 'hold' };
    }

    p.setValueAtTime(start, fromV);
    p.setValueAtTime(end, toV);

    var k1 = p.nearestKeyIndex(start);
    var k2 = p.nearestKeyIndex(end);
    if (k1 === k2) return { property: anim.property, keys: 1 };

    if (!ease.linear) {
      var inA = easeArray(dim, ease.inInf);
      var outA = easeArray(dim, ease.outInf);
      try { p.setTemporalEaseAtKey(k1, inA, outA); } catch (e1) {}
      try { p.setTemporalEaseAtKey(k2, inA, outA); } catch (e2) {}
    }
    return { property: anim.property, keys: 2, from: fromV, to: toV };
  }

  /* --------------------------------------------------------------- layers */

  function placeLayer(comp, layer, spec) {
    if (spec.threeD === true || isNum(spec.z) || isNum(spec.xRotation) || isNum(spec.yRotation) || spec.orientation) {
      try { if (layer.threeDLayer !== undefined) layer.threeDLayer = true; } catch (e0) {}
    }
    var t = layer.property(TRANSFORM);
    if (isNum(spec.x) || isNum(spec.y) || isNum(spec.z) || isArray(spec.position)) {
      if (isArray(spec.position)) {
        t.property('ADBE Position').setValue(spec.position);
      } else {
        var pos = t.property('ADBE Position').value;
        var nx = isNum(spec.x) ? spec.x : pos[0];
        var ny = isNum(spec.y) ? spec.y : pos[1];
        var nz = isNum(spec.z) ? spec.z : (pos.length > 2 ? pos[2] : 0);
        t.property('ADBE Position').setValue(pos.length > 2 || layer.threeDLayer ? [nx, ny, nz] : [nx, ny]);
      }
    }
    if (isNum(spec.rotation)) {
      try { t.property('ADBE Rotate Z').setValue(spec.rotation); } catch (e1) {}
    }
    if (isNum(spec.zRotation)) {
      try { t.property('ADBE Rotate Z').setValue(spec.zRotation); } catch (e1b) {}
    }
    if (isNum(spec.xRotation)) {
      try { t.property('ADBE Rotate X').setValue(spec.xRotation); } catch (e2) {}
    }
    if (isNum(spec.yRotation)) {
      try { t.property('ADBE Rotate Y').setValue(spec.yRotation); } catch (e3) {}
    }
    if (isArray(spec.orientation)) {
      try { t.property('ADBE Orientation').setValue(spec.orientation); } catch (e4) {}
    }
    if (spec.scale !== undefined) {
      var s = spec.scale;
      var sProp = t.property('ADBE Scale');
      if (isArray(s)) sProp.setValue(s);
      else sProp.setValue(layer.threeDLayer ? [s, s, s] : [s, s]);
    }
    if (isNum(spec.opacity)) {
      try { t.property('ADBE Opacity').setValue(spec.opacity); } catch (e5) {}
    }
    if (spec.anchor !== undefined) {
      var a = spec.anchor;
      var dim = propDim(t.property('ADBE Anchor Point'));
      if (isArray(a)) t.property('ADBE Anchor Point').setValue(a);
      else {
        var arr = [];
        for (var i = 0; i < dim; i++) arr.push(a);
        t.property('ADBE Anchor Point').setValue(arr);
      }
    }
  }

  function applyMasks(layer, masks) {
    if (!isArray(masks) || masks.length === 0) return [];
    var parade = layer.property('ADBE Mask Parade');
    if (!parade) return [];
    var MODE = {
      none: MaskMode.NONE,
      add: MaskMode.ADD,
      subtract: MaskMode.SUBTRACT,
      intersect: MaskMode.INTERSECT,
      lighten: MaskMode.LIGHTEN,
      darken: MaskMode.DARKEN,
      difference: MaskMode.DIFFERENCE
    };
    var out = [];
    for (var i = 0; i < masks.length; i++) {
      var ms = masks[i] || {};
      var m = parade.addProperty('ADBE Mask Atom');
      if (ms.name) m.name = String(ms.name);
      var shProp = m.property('ADBE Mask Shape');
      var sh = shProp.value;
      if (isArray(ms.vertices)) {
        sh.vertices = ms.vertices;
        if (isArray(ms.inTangents)) sh.inTangents = ms.inTangents;
        if (isArray(ms.outTangents)) sh.outTangents = ms.outTangents;
        sh.closed = ms.closed !== false;
        shProp.setValue(sh);
      } else if (ms.rect && isArray(ms.rect)) {
        var x = ms.rect[0] || 0;
        var y = ms.rect[1] || 0;
        var w = ms.rect[2] || 100;
        var h = ms.rect[3] || 100;
        sh.vertices = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
        sh.closed = true;
        shProp.setValue(sh);
      }
      if (ms.mode) {
        var mk = String(ms.mode).toLowerCase();
        if (MODE[mk] !== undefined) try { m.maskMode = MODE[mk]; } catch (e1) {}
      }
      if (ms.inverted !== undefined) try { m.inverted = !!ms.inverted; } catch (e2) {}
      if (ms.feather !== undefined) {
        try {
          var fv = isArray(ms.feather) ? ms.feather : [ms.feather, ms.feather];
          m.property('ADBE Mask Feather').setValue(fv);
        } catch (e3) {}
      }
      if (isNum(ms.opacity)) {
        try { m.property('ADBE Mask Opacity').setValue(ms.opacity); } catch (e4) {}
      }
      if (isNum(ms.expansion)) {
        try { m.property('ADBE Mask Offset').setValue(ms.expansion); } catch (e5) {}
      }
      out.push({ name: m.name, index: m.propertyIndex });
    }
    return out;
  }

  function applyTrackMatte(layer, targetLayer, matteSpec) {
    if (!targetLayer || !matteSpec) return false;
    var raw = typeof matteSpec === 'string' ? matteSpec : (matteSpec.type || 'alpha');
    var key = String(raw).toUpperCase().replace(/[\s-]+/g, '_');
    if (typeof TrackMatteType === 'undefined') return false;
    var mt = TrackMatteType[key];
    if (mt === undefined) {
      if (key === 'NONE') mt = TrackMatteType.NO_TRACK_MATTE;
      else mt = TrackMatteType.ALPHA;
    }
    if (typeof layer.setTrackMatte === 'function') {
      layer.setTrackMatte(targetLayer, mt);
      return true;
    }
    return false;
  }

  function applyLayerStyles(layer, stylesSpec) {
    if (!stylesSpec || typeof stylesSpec !== 'object') return [];
    var styles = layer.property('ADBE Layer Styles');
    if (!styles) return [];
    var MAP = {
      dropShadow: 'dropShadow/enabled',
      innerShadow: 'innerShadow/enabled',
      outerGlow: 'outerGlow/enabled',
      innerGlow: 'innerGlow/enabled',
      bevelEmboss: 'bevelEmboss/enabled',
      satin: 'chromeFX/enabled',
      colorOverlay: 'solidFill/enabled',
      gradientOverlay: 'gradientFill/enabled',
      stroke: 'frameFX/enabled'
    };
    var enabledList = [];
    for (var k in stylesSpec) {
      if (!stylesSpec.hasOwnProperty(k)) continue;
      var cfg = stylesSpec[k];
      if (!cfg) continue;
      var styleGroupName = k.indexOf('/') >= 0 ? k.split('/')[0] : k;
      var mn = MAP[k] || (styleGroupName + '/enabled');
      var g = styles.property(mn) ? styles.property(styleGroupName) : null;
      if (!g) {
        try { g = styles.property(styleGroupName); } catch (e0) { g = null; }
      }
      if (g) {
        try { g.enabled = true; } catch (e1) {}
        if (typeof cfg === 'object') {
          for (var pk in cfg) {
            if (!cfg.hasOwnProperty(pk)) continue;
            try {
              var pr = g.property(pk) || g.property(styleGroupName + '/' + pk);
              if (pr) setParamValue(pr, cfg[pk]);
            } catch (e2) {}
          }
        }
        enabledList.push(styleGroupName);
      }
    }
    return enabledList;
  }

  function applyPbrMaterials(layer, matSpec) {
    if (!matSpec) return null;
    var specs = isArray(matSpec) ? matSpec : [matSpec];
    var parade = null;
    try { parade = layer.property('ADBE3D Para Mat Parade'); } catch (e0) {}
    if (!parade) {
      try { parade = layer.property('ADBE3D Material Parade'); } catch (e1) {}
    }
    if (!parade) return { applied: 0, error: 'layer has no 3D material parade' };
    var PROP_MAP = {
      baseColor: 'ADBE3D Base Color',
      color: 'ADBE3D Base Color',
      opacity: 'ADBE3D Opacity',
      roughness: 'ADBE3D Roughness',
      metallic: 'ADBE3D Metallic',
      metalness: 'ADBE3D Metallic',
      emission: 'ADBE3D Emission',
      emissionColor: 'ADBE3D Emission',
      emissionIntensity: 'ADBE3D Emission Intensity',
      ambient: 'ADBE3D Ambient',
      projection: 'ADBE3D Material Projection',
      uniformTiling: 'ADBE3D Uniform Tiling',
      offset: 'ADBE3D Material Texturre Offset',
      rotation: 'ADBE3D Material Rotation',
      scale: 'ADBE3D Material Scale'
    };
    var count = 0;
    for (var i = 0; i < specs.length; i++) {
      var s = specs[i] || {};
      var atom = null;
      try {
        if (parade.numProperties >= i + 1) atom = parade.property(i + 1);
      } catch (e2) {}
      if (!atom) {
        try { atom = parade.addProperty('ADBE3D Param Mat Atom'); } catch (e3) {}
      }
      if (!atom) continue;
      for (var k in s) {
        if (!s.hasOwnProperty(k)) continue;
        var mn = PROP_MAP[k] || k;
        var p = null;
        try { p = atom.property(mn); } catch (e4) {}
        if (!p) continue;
        var val = s[k];
        if ((mn === 'ADBE3D Base Color' || mn === 'ADBE3D Emission') && typeof val === 'string') {
          val = rgb3(val);
        }
        try {
          p.setValue(val);
          count++;
        } catch (e5) {}
      }
    }
    return { applied: count };
  }

  function applyCommonLayerFlags(layer, spec) {
    if (spec.adjustment === true) try { layer.adjustmentLayer = true; } catch (e0) {}
    if (spec.guideLayer === true) try { layer.guideLayer = true; } catch (e1) {}
    if (spec.motionBlur !== undefined) try { layer.motionBlur = !!spec.motionBlur; } catch (e2) {}
    if (spec.collapseTransformation !== undefined) try { layer.collapseTransformation = !!spec.collapseTransformation; } catch (e3) {}
    if (spec.solo !== undefined) try { layer.solo = !!spec.solo; } catch (e4) {}
    if (spec.shy !== undefined) try { layer.shy = !!spec.shy; } catch (e5) {}
    if (spec.locked !== undefined) try { layer.locked = !!spec.locked; } catch (e6) {}
    if (isNum(spec.label)) try { layer.label = clamp(Math.round(spec.label), 0, 16); } catch (e7) {}
    if (isNum(spec.startTime)) try { layer.startTime = spec.startTime; } catch (e8) {}
    if (isNum(spec.stretch)) try { layer.stretch = spec.stretch; } catch (e9) {}
    if (spec.timeRemap && layer.canSetTimeRemapEnabled) {
      try {
        layer.timeRemapEnabled = true;
        var trProp = layer.property('ADBE Time Remapping');
        if (isArray(spec.timeRemap.keys)) {
          for (var tk = 0; tk < spec.timeRemap.keys.length; tk++) {
            var item = spec.timeRemap.keys[tk];
            trProp.setValueAtTime(item.time, item.value);
          }
        }
      } catch (e10) {}
    }
    if (spec.layerInputStage !== undefined && typeof layer.setLayerInputStage === 'function') {
      try { layer.setLayerInputStage(spec.layerInputStage); } catch (e11) {}
    }
    if (isArray(spec.masks)) applyMasks(layer, spec.masks);
    if (spec.layerStyles) applyLayerStyles(layer, spec.layerStyles);
    if (spec.material || spec.materials) applyPbrMaterials(layer, spec.material || spec.materials);
  }

  var BLEND = {
    normal: 'NORMAL', add: 'ADD', screen: 'SCREEN', multiply: 'MULTIPLY', overlay: 'OVERLAY',
    lighten: 'LIGHTEN', darken: 'DARKEN', difference: 'DIFFERENCE', softlight: 'SOFT_LIGHT',
    hardlight: 'HARD_LIGHT', color_dodge: 'COLOR_DODGE', color_burn: 'COLOR_BURN', hue: 'HUE',
    saturation: 'SATURATION', color: 'COLOR', luminosity: 'LUMINOSITY', alpha_add: 'ALPHA_ADD'
  };

  function applyBlend(layer, mode) {
    if (!mode) return;
    var key = String(mode).toLowerCase().replace(/[\s-]/g, '_');
    var name = BLEND[key] || String(mode).toUpperCase();
    try { layer.blendingMode = BlendingMode[name]; } catch (e) {}
  }

  /**
   * Effect catalogue.
   *
   * `mn` is the effect's matchName. `params` maps a friendly, locale-independent
   * parameter key to the exact parameter matchName — necessary because After
   * Effects localises parameter *names* ("Glow Radius" becomes "发光半径") while
   * matchNames stay stable.
   */
  var EFFECTS = {
    glow: {
      mn: 'ADBE Glo2',
      params: { radius: 'ADBE Glo2-0003', intensity: 'ADBE Glo2-0004', threshold: 'ADBE Glo2-0002', color: 'ADBE Glo2-0007' }
    },
    blur: {
      mn: 'ADBE Gaussian Blur 2',
      params: { amount: 'ADBE Gaussian Blur 2-0001', blurriness: 'ADBE Gaussian Blur 2-0001', direction: 'ADBE Gaussian Blur 2-0002', repeatEdge: 'ADBE Gaussian Blur 2-0003' }
    },
    boxblur: {
      mn: 'ADBE Box Blur2',
      params: { amount: 'ADBE Box Blur2-0001', radius: 'ADBE Box Blur2-0001', iterations: 'ADBE Box Blur2-0002' }
    },
    shadow: {
      mn: 'ADBE Drop Shadow',
      params: { color: 'ADBE Drop Shadow-0001', opacity: 'ADBE Drop Shadow-0002', direction: 'ADBE Drop Shadow-0003', distance: 'ADBE Drop Shadow-0004', softness: 'ADBE Drop Shadow-0005' }
    },
    tint: {
      mn: 'ADBE Tint',
      params: { black: 'ADBE Tint-0001', white: 'ADBE Tint-0002', amount: 'ADBE Tint-0003' }
    },
    fill: {
      mn: 'ADBE Fill',
      params: { color: 'ADBE Fill-0002', opacity: 'ADBE Fill-0005', featherH: 'ADBE Fill-0003', featherV: 'ADBE Fill-0004' }
    },
    ramp: {
      mn: 'ADBE Ramp',
      params: { start: 'ADBE Ramp-0001', startColor: 'ADBE Ramp-0002', end: 'ADBE Ramp-0003', endColor: 'ADBE Ramp-0004', shape: 'ADBE Ramp-0005', scatter: 'ADBE Ramp-0006', blend: 'ADBE Ramp-0007' }
    },
    directionblur: {
      mn: 'ADBE Motion Blur',
      params: { direction: 'ADBE Motion Blur-0001', amount: 'ADBE Motion Blur-0002', length: 'ADBE Motion Blur-0002' }
    },
    levels: {
      mn: 'ADBE Easy Levels2',
      params: { inputBlack: 'ADBE Easy Levels2-0003', inputWhite: 'ADBE Easy Levels2-0004', gamma: 'ADBE Easy Levels2-0005', outputBlack: 'ADBE Easy Levels2-0006', outputWhite: 'ADBE Easy Levels2-0007' }
    },
    curves: { mn: 'ADBE CurvesCustom', params: {} },
    vibrance: {
      mn: 'ADBE Vibrance',
      params: { amount: 'ADBE Vibrance-0001', vibrance: 'ADBE Vibrance-0001', saturation: 'ADBE Vibrance-0002' }
    },
    hue: {
      mn: 'ADBE HUE SATURATION',
      params: { hue: 'ADBE HUE SATURATION-0004', saturation: 'ADBE HUE SATURATION-0005', lightness: 'ADBE HUE SATURATION-0006', colorize: 'ADBE HUE SATURATION-0007' }
    },
    saturation: {
      mn: 'ADBE HUE SATURATION',
      params: { hue: 'ADBE HUE SATURATION-0004', saturation: 'ADBE HUE SATURATION-0005', lightness: 'ADBE HUE SATURATION-0006' }
    },
    noise: {
      mn: 'ADBE Noise',
      params: { amount: 'ADBE Noise-0001', type: 'ADBE Noise-0002', clipping: 'ADBE Noise-0003' }
    },
    grain: {
      mn: 'ADBE Noise',
      params: { amount: 'ADBE Noise-0001', type: 'ADBE Noise-0002' }
    },
    mosaic: {
      mn: 'ADBE Mosaic',
      params: { horizontal: 'ADBE Mosaic-0001', vertical: 'ADBE Mosaic-0002', sharpen: 'ADBE Mosaic-0003' }
    },
    wave: {
      mn: 'ADBE Wave Warp',
      params: { type: 'ADBE Wave Warp-0001', height: 'ADBE Wave Warp-0002', width: 'ADBE Wave Warp-0003', direction: 'ADBE Wave Warp-0004', speed: 'ADBE Wave Warp-0005', phase: 'ADBE Wave Warp-0007' }
    },
    sharpen: {
      mn: 'ADBE Sharpen',
      params: { amount: 'ADBE Sharpen-0001' }
    },
    linearwipe: {
      mn: 'ADBE Linear Wipe',
      params: { transition: 'ADBE Linear Wipe-0001', angle: 'ADBE Linear Wipe-0002', feather: 'ADBE Linear Wipe-0003' }
    },
    radialwipe: {
      mn: 'ADBE Radial Wipe',
      params: { transition: 'ADBE Radial Wipe-0001', startAngle: 'ADBE Radial Wipe-0002', center: 'ADBE Radial Wipe-0003', wipe: 'ADBE Radial Wipe-0004', feather: 'ADBE Radial Wipe-0005' }
    },
    posterize: {
      mn: 'ADBE Posterize Time',
      params: { frameRate: 'ADBE Posterize Time-0001' }
    },
    echo: {
      mn: 'ADBE Echo',
      params: { time: 'ADBE Echo-0001', count: 'ADBE Echo-0002', startIntensity: 'ADBE Echo-0003', decay: 'ADBE Echo-0004' }
    },
    findedges: {
      mn: 'ADBE Find Edges',
      params: { invert: 'ADBE Find Edges-0001', blend: 'ADBE Find Edges-0002' }
    },
    minimax: {
      mn: 'ADBE Minimax',
      params: { operation: 'ADBE Minimax-0001', radius: 'ADBE Minimax-0002', channel: 'ADBE Minimax-0003' }
    },
    lumetri: {
      mn: 'ADBE Lumetri',
      params: {}
    },
    ocio: {
      mn: 'ADBE OCIO Color Space Transform',
      params: {}
    },
    upscale: {
      mn: 'ADBE Detail-preserving Upscale',
      params: { scale: 'ADBE Detail-preserving Upscale-0002', detail: 'ADBE Detail-preserving Upscale-0003', reduceNoise: 'ADBE Detail-preserving Upscale-0004' }
    },
    fractalnoise: {
      mn: 'ADBE Fractal Noise',
      params: { contrast: 'ADBE Fractal Noise-0003', brightness: 'ADBE Fractal Noise-0004', complexity: 'ADBE Fractal Noise-0006', evolution: 'ADBE Fractal Noise-0008' }
    },
    turbulentdisplace: {
      mn: 'ADBE Turbulent Displace',
      params: { amount: 'ADBE Turbulent Displace-0002', size: 'ADBE Turbulent Displace-0003', complexity: 'ADBE Turbulent Displace-0005', evolution: 'ADBE Turbulent Displace-0006' }
    },
    setmatte: {
      mn: 'ADBE Set Matte3',
      params: { invert: 'ADBE Set Matte3-0003', stretch: 'ADBE Set Matte3-0004' }
    },
    transform: {
      mn: 'ADBE Geometry2',
      params: { anchor: 'ADBE Geometry2-0001', position: 'ADBE Geometry2-0002', scaleWidth: 'ADBE Geometry2-0004', scaleHeight: 'ADBE Geometry2-0005', skew: 'ADBE Geometry2-0006', rotation: 'ADBE Geometry2-0008', opacity: 'ADBE Geometry2-0009' }
    },
    cameralensblur: {
      mn: 'ADBE Camera Lens Blur',
      params: { radius: 'ADBE Camera Lens Blur-0001', shape: 'ADBE Camera Lens Blur-0002', roundness: 'ADBE Camera Lens Blur-0003', aspectRatio: 'ADBE Camera Lens Blur-0004', repeatEdge: 'ADBE Camera Lens Blur-0011' }
    },
    fastboxblur: {
      mn: 'ADBE Box Blur2',
      params: { radius: 'ADBE Box Blur2-0001', iterations: 'ADBE Box Blur2-0002', repeatEdge: 'ADBE Box Blur2-0004' }
    },
    exposure: {
      mn: 'ADBE Exposure2',
      params: { exposure: 'ADBE Exposure2-0003', offset: 'ADBE Exposure2-0004', gamma: 'ADBE Exposure2-0005' }
    },
    tritone: {
      mn: 'ADBE Tritone',
      params: { highlights: 'ADBE Tritone-0001', midtones: 'ADBE Tritone-0002', shadows: 'ADBE Tritone-0003', blend: 'ADBE Tritone-0004' }
    },
    gaussianblur: {
      mn: 'ADBE Gaussian Blur 2',
      params: { blurriness: 'ADBE Gaussian Blur 2-0001', direction: 'ADBE Gaussian Blur 2-0002', repeatEdge: 'ADBE Gaussian Blur 2-0003' }
    },
    unsharpmask: {
      mn: 'ADBE Unsharp Mask2',
      params: { amount: 'ADBE Unsharp Mask2-0001', radius: 'ADBE Unsharp Mask2-0002', threshold: 'ADBE Unsharp Mask2-0003' }
    },
    venetianblinds: {
      mn: 'ADBE Venetian Blinds',
      params: { transition: 'ADBE Venetian Blinds-0001', direction: 'ADBE Venetian Blinds-0002', width: 'ADBE Venetian Blinds-0003', feather: 'ADBE Venetian Blinds-0004' }
    },
    grid: {
      mn: 'ADBE Grid',
      params: { anchor: 'ADBE Grid-0001', color: 'ADBE Grid-0008', border: 'ADBE Grid-0005', blendingMode: 'ADBE Grid-0007' }
    },
    checkerboard: {
      mn: 'ADBE Checkerboard',
      params: { anchor: 'ADBE Checkerboard-0001', color: 'ADBE Checkerboard-0009', opacity: 'ADBE Checkerboard-0010' }
    },
    offset: {
      mn: 'ADBE Offset',
      params: { shiftCenter: 'ADBE Offset-0001', blendWithOriginal: 'ADBE Offset-0002' }
    },
    mirror: {
      mn: 'ADBE Mirror',
      params: { reflectionCenter: 'ADBE Mirror-0001', reflectionAngle: 'ADBE Mirror-0002' }
    },
    spherize: {
      mn: 'ADBE Spherize',
      params: { radius: 'ADBE Spherize-0001', center: 'ADBE Spherize-0002' }
    },
    bulge: {
      mn: 'ADBE Bulge',
      params: { horizontalRadius: 'ADBE Bulge-0002', verticalRadius: 'ADBE Bulge-0003', center: 'ADBE Bulge-0004', height: 'ADBE Bulge-0005', taper: 'ADBE Bulge-0006' }
    },
    simplechoker: {
      mn: 'ADBE Simple Choker',
      params: { choke: 'ADBE Simple Choker-0002', view: 'ADBE Simple Choker-0001' }
    },
    displacementmap: {
      mn: 'ADBE Displacement Map',
      params: { maxHorizontal: 'ADBE Displacement Map-0003', maxVertical: 'ADBE Displacement Map-0005', wrapPixels: 'ADBE Displacement Map-0007' }
    },
    ccparticles: {
      mn: 'CC Particle World',
      params: {}
    },
    cclightsweep: {
      mn: 'CC Light Sweep',
      params: {}
    },
    ccglass: {
      mn: 'CC Glass',
      params: {}
    },
    ccvignette: {
      mn: 'CC Vignette',
      params: {}
    },
    vignette: {
      mn: 'CC Vignette',
      params: {}
    },
    keylight: {
      mn: 'Keylight 906',
      params: {}
    }
  };

  function effectParams(fx) {
    var out = [];
    for (var i = 1; i <= fx.numProperties; i++) {
      var p = fx.property(i);
      if (!p) continue;
      var rec = { index: i, name: p.name, matchName: p.matchName };
      try { rec.value = p.value; } catch (e) {}
      out.push(rec);
    }
    return out;
  }

  function effectParamByMatchName(fx, matchName) {
    for (var i = 1; i <= fx.numProperties; i++) {
      var p = fx.property(i);
      if (p && p.matchName === matchName) return p;
    }
    return null;
  }

  function setParamValue(prop, value) {
    if (prop === null) return false;
    try {
      if (isArray(value)) prop.setValue(value);
      else if (typeof value === 'string' && value.charAt(0) === '#') prop.setValue(rgb3(value));
      else prop.setValue(value);
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * Add one effect.
   *
   * spec: { name: 'glow', radius: 40, intensity: 2 }
   *   name     — catalogue key, or a raw matchName, or an effect's display name
   *   matchName— explicit matchName, overrides `name`
   *   <key>    — a friendly parameter key from the catalogue, or a literal
   *              parameter matchName such as 'ADBE Glo2-0004'
   *   animate  — [{ param, from, to, start, end, ease }]
   */
  function addEffect(layer, spec) {
    var key = String(spec.name || spec.type || '').toLowerCase().replace(/[\s_]/g, '');
    var entry = EFFECTS[key];
    var matchName = spec.matchName || (entry ? entry.mn : spec.name);
    var parade = layer.property('ADBE Effect Parade');
    var fx;
    try {
      fx = parade.addProperty(matchName);
    } catch (e) {
      try {
        fx = parade.addProperty(spec.name);
      } catch (e2) {
        throw new Error('effect unavailable: ' + spec.name);
      }
    }

    var applied = [];
    for (var k in spec) {
      if (!spec.hasOwnProperty(k)) continue;
      if (k === 'name' || k === 'type' || k === 'matchName' || k === 'animate') continue;

      var targetMn = null;
      if (entry && entry.params[k]) targetMn = entry.params[k];
      else if (String(k).indexOf('ADBE ') === 0) targetMn = k;
      else if (entry && entry.params[String(k).toLowerCase()]) targetMn = entry.params[String(k).toLowerCase()];

      if (targetMn === null) {
        // last resort: a literal parameter matchName passed straight through
        var direct = effectParamByMatchName(fx, k);
        if (direct !== null) {
          if (setParamValue(direct, spec[k])) applied.push(k);
        }
        continue;
      }

      var target = effectParamByMatchName(fx, targetMn);
      if (target !== null && setParamValue(target, spec[k])) applied.push(k);
    }

    if (spec.animate && isArray(spec.animate)) {
      for (var a = 0; a < spec.animate.length; a++) {
        var an = spec.animate[a];
        var pr = an.param || an.property;
        if (!pr) continue;

        var pMn = (entry && entry.params[pr]) || pr;
        var target2 = effectParamByMatchName(fx, pMn);
        if (target2 === null) continue;

        var dim = propDim(target2);
        var e = easePair(an.ease);
        var fv = shapeValue(an.from, dim, -1, target2.value);
        var tv = shapeValue(an.to, dim, -1, target2.value);
        var st = isNum(an.start) ? an.start : 0;
        var en = isNum(an.end) ? an.end : st + 1;

        target2.setValueAtTime(st, fv);
        target2.setValueAtTime(en, tv);

        if (!e.linear) {
          try {
            target2.setTemporalEaseAtKey(target2.nearestKeyIndex(st), easeArray(dim, e.inInf), easeArray(dim, e.outInf));
            target2.setTemporalEaseAtKey(target2.nearestKeyIndex(en), easeArray(dim, e.inInf), easeArray(dim, e.outInf));
          } catch (e3) {}
        }
      }
    }

    return { name: fx.name, matchName: fx.matchName, applied: applied, params: effectParams(fx).length };
  }

  /* ----------------------------------------------------------------- text */

  var JUSTIFY = { left: 7413, center: 7415, right: 7414 };

  function setTextDocument(layer, spec) {
    var src = layer.property('ADBE Text Properties').property('ADBE Text Document');
    var td = src.value;
    if (spec.text !== undefined) td.text = String(spec.text);
    if (isNum(spec.size)) td.fontSize = spec.size;
    if (isNum(spec.tracking)) td.tracking = spec.tracking;
    if (isNum(spec.leading)) td.leading = spec.leading;
    if (spec.color) td.fillColor = rgb3(spec.color);
    if (spec.fill !== undefined) td.applyFill = !!spec.fill;
    if (spec.stroke) { td.applyStroke = true; td.strokeColor = rgb3(spec.stroke); }
    if (isNum(spec.strokeWidth)) td.strokeWidth = spec.strokeWidth;
    if (spec.align && JUSTIFY[String(spec.align).toLowerCase()] !== undefined) {
      td.justification = JUSTIFY[String(spec.align).toLowerCase()];
    }
    if (spec.font) {
      try { td.font = spec.font; } catch (e) {}
    }
    if (spec.fontFamily) {
      try { td.fontFamily = spec.fontFamily; } catch (e2) {}
    }
    if (spec.fauxBold !== undefined) td.fauxBold = !!spec.fauxBold;
    if (spec.fauxItalic !== undefined) try { td.fauxItalic = !!spec.fauxItalic; } catch (e3) {}
    if (spec.allCaps !== undefined) td.allCaps = !!spec.allCaps;

    if (isArray(spec.characterRanges) && typeof td.characterRange === 'function') {
      for (var c = 0; c < spec.characterRanges.length; c++) {
        var cr = spec.characterRanges[c];
        if (!cr || !isNum(cr.start)) continue;
        var span = isNum(cr.count) ? cr.count : (isNum(cr.end) ? Math.max(0, cr.end - cr.start) : 1);
        try {
          var sub = td.characterRange(cr.start, span);
          if (cr.color || cr.fillColor) sub.fillColor = rgb3(cr.color || cr.fillColor);
          if (cr.strokeColor) { sub.applyStroke = true; sub.strokeColor = rgb3(cr.strokeColor); }
          if (isNum(cr.size || cr.fontSize)) sub.fontSize = cr.size || cr.fontSize;
          if (cr.font) sub.font = cr.font;
          if (isNum(cr.tracking)) sub.tracking = cr.tracking;
          if (cr.fauxBold !== undefined) sub.fauxBold = !!cr.fauxBold;
          if (cr.fauxItalic !== undefined) sub.fauxItalic = !!cr.fauxItalic;
          if (cr.allCaps !== undefined) sub.allCaps = !!cr.allCaps;
        } catch (ecr) {}
      }
    }

    if (isArray(spec.paragraphRanges) && typeof td.paragraphRange === 'function') {
      for (var p = 0; p < spec.paragraphRanges.length; p++) {
        var pr = spec.paragraphRanges[p];
        if (!pr || !isNum(pr.start)) continue;
        var pspan = isNum(pr.count) ? pr.count : (isNum(pr.end) ? Math.max(0, pr.end - pr.start) : 1);
        try {
          var psub = td.paragraphRange(pr.start, pspan);
          if (pr.align && JUSTIFY[String(pr.align).toLowerCase()] !== undefined) {
            psub.justification = JUSTIFY[String(pr.align).toLowerCase()];
          }
          if (isNum(pr.spaceBefore)) psub.spaceBefore = pr.spaceBefore;
          if (isNum(pr.spaceAfter)) psub.spaceAfter = pr.spaceAfter;
        } catch (epr) {}
      }
    }

    src.setValue(td);
    return td;
  }

  function applyVariableAxes(layer, axesSpec) {
    if (!axesSpec || typeof axesSpec !== 'object') return [];
    var animators = layer.property('ADBE Text Properties').property('ADBE Text Animators');
    if (!animators) return [];
    var an = animators.addProperty('ADBE Text Animator');
    an.name = 'VariableFontAxes';
    var props = an.property('ADBE Text Animator Properties');
    if (!props || typeof props.addVariableFontAxis !== 'function') {
      try { an.remove(); } catch (e0) {}
      return [];
    }
    var added = [];
    for (var tag in axesSpec) {
      if (!axesSpec.hasOwnProperty(tag)) continue;
      var val = axesSpec[tag];
      try {
        var axisProp = props.addVariableFontAxis(tag);
        if (isNum(val)) {
          axisProp.setValue(val);
        } else if (val && typeof val === 'object' && isNum(val.from) && isNum(val.to)) {
          var st = isNum(val.start) ? val.start : 0;
          var en = isNum(val.end) ? val.end : st + 1;
          axisProp.setValueAtTime(st, val.from);
          axisProp.setValueAtTime(en, val.to);
        }
        added.push(tag);
      } catch (e1) {}
    }
    return added;
  }

  function addTextLayer(comp, spec) {
    var txt = String(spec.text === undefined ? '' : spec.text);
    var layer;
    if (isArray(spec.boxText) && spec.boxText.length >= 2 && typeof comp.layers.addBoxText === 'function') {
      layer = comp.layers.addBoxText([Number(spec.boxText[0]), Number(spec.boxText[1])], txt);
    } else if (isArray(spec.boxSize) && spec.boxSize.length >= 2 && typeof comp.layers.addBoxText === 'function') {
      layer = comp.layers.addBoxText([Number(spec.boxSize[0]), Number(spec.boxSize[1])], txt);
    } else {
      layer = comp.layers.addText(txt);
    }
    layer.name = spec.name || String(spec.text || 'Text').substring(0, 40);
    setTextDocument(layer, spec);
    if (spec.perCharacter3D === true) {
      try { layer.threeDPerChar = true; } catch (e3d) {}
    }
    if (spec.variableAxes) applyVariableAxes(layer, spec.variableAxes);
    return layer;
  }

  /** Typewriter via a source-text expression; no keyframes needed. */
  function applyTypewriter(layer, spec) {
    var tw = spec.typewriter;
    if (!tw) return null;
    var speed = isNum(tw.speed) ? tw.speed : 24;
    var text = String(spec.text === undefined ? '' : spec.text);
    var src = layer.property('ADBE Text Properties').property('ADBE Text Document');
    var expr = 'var s = ' + JSON.stringify(text) + ';\n' +
      'var n = Math.min(s.length, Math.max(0, Math.floor((time - ' + (isNum(tw.start) ? tw.start : 0) + ') * ' + speed + ')));\n' +
      's.substr(0, n);';
    src.expression = expr;
    src.expressionEnabled = true;
    return { speed: speed };
  }

  /** Per-character reveal using a text animator driven by a range selector. */
  function applyCharReveal(layer, spec) {
    var cr = spec.charReveal;
    if (!cr) return null;
    var start = isNum(cr.start) ? cr.start : 0;
    var dur = isNum(cr.duration) ? cr.duration : 1;
    var animators = layer.property('ADBE Text Properties').property('ADBE Text Animators');
    var an = animators.addProperty('ADBE Text Animator');
    an.name = 'Reveal';
    var sel = an.property('ADBE Text Selectors').addProperty('ADBE Text Selector');
    var startProp = sel.property('ADBE Text Percent Start');
    startProp.setValueAtTime(start, 0);
    startProp.setValueAtTime(start + dur, 100);
    var op = an.property('ADBE Text Animator Properties').addProperty('ADBE Text Opacity');
    op.setValue(0);
    if (isNum(cr.offset)) {
      var off = an.property('ADBE Text Animator Properties');
      try {
        var pos = off.addProperty('ADBE Text Position 3D');
        pos.setValue([0, cr.offset, 0]);
      } catch (e) {}
    }
    return { duration: dur };
  }

  /* ---------------------------------------------------------------- shape */

  function addShapeLayer(comp, spec) {
    var layer = comp.layers.addShape();
    layer.name = spec.name || ('Shape ' + comp.numLayers);
    var root = layer.property('ADBE Root Vectors Group');
    var group = root.addProperty('ADBE Vector Group');
    group.name = spec.name || 'Shape';
    var vg = group.property('ADBE Vectors Group');

    var kind = String(spec.shape || spec.kind || 'rect').toLowerCase();
    var w = isNum(spec.w) ? spec.w : (isNum(spec.width) ? spec.width : 400);
    var h = isNum(spec.h) ? spec.h : (isNum(spec.height) ? spec.height : 400);
    var r = isNum(spec.radius) ? spec.radius : 0;

    if (kind === 'rect' || kind === 'rectangle') {
      var rect = vg.addProperty('ADBE Vector Shape - Rect');
      rect.property('ADBE Vector Rect Size').setValue([w, h]);
      rect.property('ADBE Vector Rect Roundness').setValue(r);
    } else if (kind === 'ellipse' || kind === 'circle') {
      var el = vg.addProperty('ADBE Vector Shape - Ellipse');
      el.property('ADBE Vector Ellipse Size').setValue([w, h]);
    } else if (kind === 'polystar' || kind === 'star' || kind === 'polygon') {
      var star = vg.addProperty('ADBE Vector Shape - Star');
      try {
        star.property('ADBE Vector Star Type').setValue((kind === 'polygon' || spec.starType === 'polygon') ? 2 : 1);
        if (isNum(spec.pointsCount || spec.points)) star.property('ADBE Vector Star Points').setValue(spec.pointsCount || spec.points);
        if (isNum(spec.outerRadius || spec.radius)) star.property('ADBE Vector Star Outer Radius').setValue(spec.outerRadius || spec.radius);
        if (isNum(spec.innerRadius)) star.property('ADBE Vector Star Inner Radius').setValue(spec.innerRadius);
        if (isNum(spec.outerRoundness)) star.property('ADBE Vector Star Outer Roundess').setValue(spec.outerRoundness);
        if (isNum(spec.innerRoundness)) star.property('ADBE Vector Star Inner Roundess').setValue(spec.innerRoundness);
      } catch (es) {}
    } else if (kind === 'path' && spec.points) {
      var shapeProp = vg.addProperty('ADBE Vector Shape - Group');
      var sh = shapeProp.property('ADBE Vector Shape').value;
      var verts = [];
      for (var i = 0; i < spec.points.length; i++) {
        verts.push([spec.points[i][0], spec.points[i][1]]);
      }
      sh.vertices = verts;
      if (isArray(spec.inTangents)) sh.inTangents = spec.inTangents;
      if (isArray(spec.outTangents)) sh.outTangents = spec.outTangents;
      sh.closed = spec.closed !== false;
      shapeProp.property('ADBE Vector Shape').setValue(sh);
    }

    if (spec.roundCorners !== undefined) {
      try {
        var rc = vg.addProperty('ADBE Vector Filter - RC');
        rc.property('ADBE Vector RoundCorner Radius').setValue(Number(spec.roundCorners));
      } catch (erc) {}
    }
    if (spec.wigglePaths) {
      try {
        var wp = vg.addProperty('ADBE Vector Filter - Wiggler');
        if (isNum(spec.wigglePaths.size)) wp.property('ADBE Vector Wiggler Size').setValue(spec.wigglePaths.size);
        if (isNum(spec.wigglePaths.detail)) wp.property('ADBE Vector Wiggler Detail').setValue(spec.wigglePaths.detail);
      } catch (ewp) {}
    }

    if (spec.gradientFill) {
      try {
        var gf = vg.addProperty('ADBE Vector Graphic - G-Fill');
        if (spec.gradientFill.type === 'radial') gf.property('ADBE Vector Grad Type').setValue(2);
        if (isArray(spec.gradientFill.startPoint)) gf.property('ADBE Vector Grad Start Pt').setValue(spec.gradientFill.startPoint);
        if (isArray(spec.gradientFill.endPoint)) gf.property('ADBE Vector Grad End Pt').setValue(spec.gradientFill.endPoint);
      } catch (egf) {}
    } else if (spec.fill !== false) {
      var fill = vg.addProperty('ADBE Vector Graphic - Fill');
      fill.property('ADBE Vector Fill Color').setValue(rgba4(spec.fill || spec.color || '#ffffff', spec.fillOpacity));
    }

    if (spec.gradientStroke) {
      try {
        var gs = vg.addProperty('ADBE Vector Graphic - G-Stroke');
        if (isNum(spec.strokeWidth)) gs.property('ADBE Vector Stroke Width').setValue(spec.strokeWidth);
      } catch (egs) {}
    } else if (spec.stroke) {
      var stroke = vg.addProperty('ADBE Vector Graphic - Stroke');
      stroke.property('ADBE Vector Stroke Color').setValue(rgba4(spec.stroke));
      stroke.property('ADBE Vector Stroke Width').setValue(isNum(spec.strokeWidth) ? spec.strokeWidth : 4);
      if (spec.lineCap === 'round') stroke.property('ADBE Vector Stroke Line Cap').setValue(2);
      if (spec.lineJoin === 'round') stroke.property('ADBE Vector Stroke Line Join').setValue(2);
      if (isArray(spec.dashPattern) && spec.dashPattern.length > 0) {
        try {
          var dashes = stroke.property('ADBE Vector Stroke Dashes');
          var d1 = dashes.addProperty('ADBE Vector Stroke Dash 1');
          d1.setValue(Number(spec.dashPattern[0]));
          if (spec.dashPattern.length > 1) {
            var g1 = dashes.addProperty('ADBE Vector Stroke Gap 1');
            g1.setValue(Number(spec.dashPattern[1]));
          }
        } catch (edsh) {}
      }
    }

    var gt = group.property('ADBE Vector Transform Group');
    if (isNum(spec.rotation)) gt.property('ADBE Vector Rotation').setValue(spec.rotation);
    if (spec.scale !== undefined) {
      var sc = spec.scale;
      gt.property('ADBE Vector Scale').setValue(isArray(sc) ? sc : [sc, sc]);
    }

    // trim path animation (draw-on; supports both end and start/offset)
    if (spec.trim) {
      var trim = vg.addProperty('ADBE Vector Filter - Trim');
      var t = spec.trim;
      var st = isNum(t.start) ? t.start : 0;
      var en = isNum(t.end) ? t.end : st + 1;
      var trimPropName = t.track === 'start' ? 'ADBE Vector Trim Start' : 'ADBE Vector Trim End';
      var endProp = trim.property(trimPropName);
      var from = isNum(t.from) ? t.from : 0;
      var to = isNum(t.to) ? t.to : 100;
      endProp.setValueAtTime(st, from);
      endProp.setValueAtTime(en, to);
      if (isNum(t.offset)) {
        try { trim.property('ADBE Vector Trim Offset').setValue(t.offset); } catch (eo) {}
      }
      var e = easePair(t.ease || 'out');
      if (!e.linear) {
        try {
          endProp.setTemporalEaseAtKey(endProp.nearestKeyIndex(st), easeArray(1, e.inInf), easeArray(1, e.outInf));
          endProp.setTemporalEaseAtKey(endProp.nearestKeyIndex(en), easeArray(1, e.inInf), easeArray(1, e.outInf));
        } catch (e4) {}
      }
    }

    if (spec.repeater) {
      try {
        var rep = vg.addProperty('ADBE Vector Filter - Repeater');
        var rp = spec.repeater;
        if (isNum(rp.copies)) rep.property('ADBE Vector Repeater Copies').setValue(rp.copies);
        if (isNum(rp.offset)) rep.property('ADBE Vector Repeater Offset').setValue(rp.offset);
        var rt = rep.property('ADBE Vector Repeater Transform');
        if (isArray(rp.position)) rt.property('ADBE Vector Repeater Position').setValue(rp.position);
        if (isArray(rp.scale)) rt.property('ADBE Vector Repeater Scale').setValue(rp.scale);
        if (isNum(rp.rotation)) rt.property('ADBE Vector Repeater Rotation').setValue(rp.rotation);
        if (isNum(rp.startOpacity)) rt.property('ADBE Vector Repeater Start Opacity').setValue(rp.startOpacity);
        if (isNum(rp.endOpacity)) rt.property('ADBE Vector Repeater End Opacity').setValue(rp.endOpacity);
      } catch (erp) {}
    }

    return layer;
  }

  function addSolidLayer(comp, spec) {
    var w = isNum(spec.w) ? spec.w : comp.width;
    var h = isNum(spec.h) ? spec.h : comp.height;
    var layer = comp.layers.addSolid(rgb3(spec.color || '#000000'), spec.name || ('Solid ' + comp.numLayers), w, h, 1, comp.duration);
    return layer;
  }

  function addFootageLayer(comp, spec) {
    var file = new File(fsPath(spec.path || spec.src));
    if (!file.exists) throw new Error('media not found: ' + (spec.path || spec.src));
    var io = new ImportOptions(file);
    if (spec.sequence === true) {
      try { io.sequence = true; } catch (es) {}
    }
    var item = app.project.importFile(io);
    var layer = comp.layers.add(item);
    if (spec.name) layer.name = spec.name;
    if (isNum(spec.start)) layer.startTime = spec.start;
    return layer;
  }

  function addPrecompLayer(comp, spec) {
    var src = findComp(spec.comp || spec.source);
    var layer = comp.layers.add(src);
    if (spec.name) layer.name = spec.name;
    return layer;
  }

  function addNullLayer(comp, spec) {
    var layer = comp.layers.addNull(comp.duration);
    layer.name = spec.name || 'Null';
    return layer;
  }

  function addAdjustmentLayer(comp, spec) {
    var layer = addSolidLayer(comp, {
      name: spec.name || ('Adjustment ' + comp.numLayers),
      color: '#ffffff',
      w: comp.width,
      h: comp.height
    });
    layer.adjustmentLayer = true;
    return layer;
  }

  function configureCamera(cam, spec) {
    if (!cam || !spec) return;
    if (spec.position) try { cam.property(TRANSFORM).property('ADBE Position').setValue(spec.position); } catch (e0) {}
    if (spec.pointOfInterest) try { cam.property(TRANSFORM).property('ADBE Anchor Point').setValue(spec.pointOfInterest); } catch (e0b) {}
    if (spec.orientation) try { cam.property(TRANSFORM).property('ADBE Orientation').setValue(spec.orientation); } catch (e0c) {}
    var grp = null;
    try { grp = cam.property('ADBE Camera Options Group'); } catch (e1) {}
    if (!grp) return;
    var CAM_MAP = {
      zoom: 'ADBE Camera Zoom',
      depthOfField: 'ADBE Camera Depth of Field',
      focusDistance: 'ADBE Camera Focus Distance',
      aperture: 'ADBE Camera Aperture',
      blurLevel: 'ADBE Camera Blur Level',
      focusAreaWidth: 'ADBE Camera Focus Area Width',
      splitBlurLevel: 'ADBE Camera Split Blur Level',
      irisShape: 'ADBE Iris Shape',
      irisRotation: 'ADBE Iris Rotation',
      irisRoundness: 'ADBE Iris Roundness',
      irisAspectRatio: 'ADBE Iris Aspect Ratio',
      diffractionFringe: 'ADBE Iris Diffraction Fringe',
      highlightGain: 'ADBE Iris Hightlight Gain',
      highlightThreshold: 'ADBE Iris Hightlight Threshold',
      highlightSaturation: 'ADBE Iris Hightlight Saturation'
    };
    for (var k in CAM_MAP) {
      if (spec[k] !== undefined) {
        try { grp.property(CAM_MAP[k]).setValue(spec[k]); } catch (e2) {}
      }
    }
  }

  function addCameraLayer(comp, spec) {
    var cx = isNum(spec.cx) ? spec.cx : comp.width / 2;
    var cy = isNum(spec.cy) ? spec.cy : comp.height / 2;
    var cam = comp.layers.addCamera(spec.name || 'Camera', [cx, cy]);
    configureCamera(cam, spec);
    return cam;
  }

  function addLightLayer(comp, spec) {
    var cx = isNum(spec.cx) ? spec.cx : comp.width / 2;
    var cy = isNum(spec.cy) ? spec.cy : comp.height / 2;
    var layer = comp.layers.addLight(spec.name || ('Light ' + comp.numLayers), [cx, cy]);
    var ltype = String(spec.lightType || spec.kind || 'point').toUpperCase();
    if (typeof LightType !== 'undefined' && LightType[ltype] !== undefined) {
      try { layer.lightType = LightType[ltype]; } catch (e0) {}
    }
    var lg = null;
    try { lg = layer.property('ADBE Light Options Group'); } catch (e1) {}
    if (lg) {
      if (isNum(spec.intensity)) try { lg.property('ADBE Light Intensity').setValue(spec.intensity); } catch (e2) {}
      if (spec.color) try { lg.property('ADBE Light Color').setValue(rgb3(spec.color)); } catch (e3) {}
      if (isNum(spec.coneAngle)) try { lg.property('ADBE Light Cone Angle').setValue(spec.coneAngle); } catch (e4) {}
      if (isNum(spec.coneFeather)) try { lg.property('ADBE Light Cone Feather').setValue(spec.coneFeather); } catch (e5) {}
      if (spec.castsShadows !== undefined) try { lg.property('ADBE Casts Shadows').setValue(spec.castsShadows ? 1 : 0); } catch (e6) {}
      if (isNum(spec.shadowDarkness)) try { lg.property('ADBE Light Shadow Darkness').setValue(spec.shadowDarkness); } catch (e7) {}
      if (isNum(spec.shadowDiffusion)) try { lg.property('ADBE Light Shadow Diffusion').setValue(spec.shadowDiffusion); } catch (e8) {}
      if (spec.bgVisible !== undefined) try { lg.property('ADBE Light Backgd Visible').setValue(spec.bgVisible ? 1 : 0); } catch (e9) {}
      if (isNum(spec.bgOpacity)) try { lg.property('ADBE Light Backgd Opacity').setValue(spec.bgOpacity); } catch (e10) {}
      if (isNum(spec.bgBlur)) try { lg.property('ADBE Light Backgd Blur').setValue(spec.bgBlur); } catch (e11) {}
    }
    return layer;
  }

  function ensureAdvanced3d(comp) {
    try {
      if (comp.renderer === 'ADBE Classic') comp.renderer = 'ADBE Advanced 3d';
    } catch (e) {}
  }

  function addParametricMeshLayer(comp, spec) {
    if (typeof comp.layers.addParametricMesh !== 'function' || typeof ParametricMeshType === 'undefined') {
      throw new Error('ParametricMeshLayer requires After Effects 25.0+ Advanced 3D API');
    }
    ensureAdvanced3d(comp);
    var shapeKey = String(spec.mesh || spec.shape || spec.kind || 'CUBE').toUpperCase();
    var mType = ParametricMeshType[shapeKey];
    if (mType === undefined) throw new Error('unknown parametric mesh type: ' + shapeKey);
    var layer = comp.layers.addParametricMesh(spec.name || (shapeKey + ' ' + comp.numLayers), mType);

    var GRP_MAP = {
      CUBE: 'ADBE CubeMeshOptionsSGrp',
      SPHERE: 'ADBE SphereMeshOptionsSGrp',
      PLANE: 'ADBE PlaneMeshOptionsSGrp',
      TORUS: 'ADBE TorusMeshOptionsSGrp',
      CONE: 'ADBE ConeMeshOptionsSGrp',
      CYLINDER: 'ADBE CylinderMeshOptionsSGrp'
    };
    var BEVEL_GRP_MAP = {
      CUBE: 'ADBE CubeBevelOptionsSGrp',
      CONE: 'ADBE ConeBevelBevelSGrp',
      CYLINDER: 'ADBE CylinderBevelOptionsSGrp'
    };

    try {
      var opts = layer.property(GRP_MAP[shapeKey]);
      if (opts) {
        if (isNum(spec.width || spec.w)) {
          try { opts.property('ADBE CubeWidthStrm').setValue(spec.width || spec.w); } catch (ew) {}
        }
        if (isNum(spec.height || spec.h)) {
          try { opts.property('ADBE CubeHeightStrm').setValue(spec.height || spec.h); } catch (eh) {}
        }
        if (isNum(spec.depth || spec.d)) {
          try { opts.property('ADBE CubeDepthStrm').setValue(spec.depth || spec.d); } catch (ed) {}
        }
        if (isNum(spec.smoothingAngle)) {
          try { opts.property('ADBE CubeSmoothingAngleStrm').setValue(spec.smoothingAngle); } catch (esa) {}
        }
        // Generic scan for other geometry options like radius/segments by key suffix
        for (var pk = 1; pk <= opts.numProperties; pk++) {
          var gp = opts.property(pk);
          if (!gp) continue;
          if (isNum(spec.radius) && gp.matchName.indexOf('Radius') >= 0 && gp.matchName.indexOf('Bevel') < 0) {
            try { gp.setValue(spec.radius); } catch (er) {}
          }
          if (isNum(spec.segments) && gp.matchName.indexOf('Segment') >= 0) {
            try { gp.setValue(spec.segments); } catch (esg) {}
          }
        }
      }
    } catch (em) {}

    if (spec.bevel && BEVEL_GRP_MAP[shapeKey]) {
      try {
        var bgrp = layer.property(BEVEL_GRP_MAP[shapeKey]);
        if (bgrp) {
          for (var bk = 1; bk <= bgrp.numProperties; bk++) {
            var bp = bgrp.property(bk);
            if (!bp) continue;
            if (isNum(spec.bevel.radius) && bp.matchName.indexOf('Radius') >= 0) try { bp.setValue(spec.bevel.radius); } catch (eb1) {}
            if (isNum(spec.bevel.sides) && bp.matchName.indexOf('Side') >= 0) try { bp.setValue(spec.bevel.sides); } catch (eb2) {}
          }
        }
      } catch (ebe) {}
    }

    return layer;
  }

  function applyGuides(comp, guides) {
    if (!isArray(guides) || typeof comp.addGuide !== 'function' || typeof GuideOrientationType === 'undefined') return [];
    var added = [];
    for (var i = 0; i < guides.length; i++) {
      var g = guides[i];
      if (!g) continue;
      var ori = String(g.orientation || 'vertical').toUpperCase() === 'HORIZONTAL'
        ? GuideOrientationType.HORIZONTAL
        : GuideOrientationType.VERTICAL;
      var posType = (String(g.unit || 'pixel').toUpperCase().indexOf('PERCENT') >= 0 && typeof GuidePositionType !== 'undefined')
        ? GuidePositionType.PERCENTAGE
        : GuidePositionType.PIXEL;
      var opts = {};
      if (typeof g.locked === 'boolean') opts.locked = g.locked;
      if (isArray(g.color)) opts.color = g.color;
      try {
        var idx = comp.addGuide(ori, posType, Number(g.position || 0), opts);
        added.push({ index: idx, orientation: ori, position: Number(g.position || 0) });
      } catch (eg) {
        try {
          // Some AE builds expect (orientation, position, GuideOptions) or (orientation, positionType, pos)
          var idx2 = comp.addGuide(ori, Number(g.position || 0), opts);
          added.push({ index: idx2, orientation: ori, position: Number(g.position || 0) });
        } catch (eg2) {}
      }
    }
    return added;
  }

  /* ---------------------------------------------------------------- scene */

  function addLayerFromSpec(comp, spec) {
    var type = String(spec.type || 'text').toLowerCase();
    var layer;
    if (type === 'text') layer = addTextLayer(comp, spec);
    else if (type === 'shape') layer = addShapeLayer(comp, spec);
    else if (type === 'solid') layer = addSolidLayer(comp, spec);
    else if (type === 'null' || type === 'controller') layer = addNullLayer(comp, spec);
    else if (type === 'adjustment') layer = addAdjustmentLayer(comp, spec);
    else if (type === 'footage' || type === 'image' || type === 'video' || type === 'audio' || type === 'model' || type === 'svg') {
      layer = addFootageLayer(comp, spec);
    }
    else if (type === 'precomp') layer = addPrecompLayer(comp, spec);
    else if (type === 'mesh' || type === 'parametricmesh' || type === '3dmesh') layer = addParametricMeshLayer(comp, spec);
    else if (type === 'light') layer = addLightLayer(comp, spec);
    else if (type === 'camera') layer = addCameraLayer(comp, spec);
    else throw new Error('unknown layer type: ' + type);

    if (spec.name) layer.name = spec.name;
    placeLayer(comp, layer, spec);
    applyBlend(layer, spec.blend);
    applyCommonLayerFlags(layer, spec);

    if (type === 'text') {
      applyTypewriter(layer, spec);
      applyCharReveal(layer, spec);
    }

    if (spec.effects && isArray(spec.effects)) {
      for (var i = 0; i < spec.effects.length; i++) addEffect(layer, spec.effects[i]);
    }
    if (spec.animate && isArray(spec.animate)) {
      for (var j = 0; j < spec.animate.length; j++) animate(layer, spec.animate[j]);
    }
    if (isNum(spec.inPoint)) layer.inPoint = spec.inPoint;
    if (isNum(spec.outPoint)) layer.outPoint = spec.outPoint;

    return { name: layer.name, id: layer.id, index: layer.index, type: type, _layer: layer, _spec: spec };
  }

  function findBuiltLayer(comp, ref) {
    if (ref === undefined || ref === null) return null;
    if (isNum(ref)) {
      try {
        for (var i = 1; i <= comp.numLayers; i++) {
          if (comp.layer(i).id === ref || comp.layer(i).index === ref) return comp.layer(i);
        }
      } catch (e) {}
      return null;
    }
    var targetName = String(ref);
    for (var j = 1; j <= comp.numLayers; j++) {
      if (comp.layer(j).name === targetName) return comp.layer(j);
    }
    return null;
  }

  /**
   * Build a composition from a declarative scene spec.
   * Returns a compact summary; the comp itself stays in the project.
   */
  function buildScene(scene) {
    scene = scene || {};
    if (scene.resetProject) resetProject();

    if (isNum(scene.bitsPerChannel)) {
      try { app.project.bitsPerChannel = scene.bitsPerChannel; } catch (eb) {}
    }
    if (scene.workingSpace) {
      try { app.project.workingSpace = String(scene.workingSpace); } catch (ews) {}
    }
    if (typeof scene.linearizeWorkingSpace === 'boolean') {
      try { app.project.linearizeWorkingSpace = scene.linearizeWorkingSpace; } catch (elws) {}
    }

    var name = scene.name || 'Comp';
    var w = isNum(scene.width) ? scene.width : 1920;
    var h = isNum(scene.height) ? scene.height : 1080;
    var fps = isNum(scene.fps) ? scene.fps : 30;
    var duration = isNum(scene.duration) ? scene.duration : 8;

    var comp;
    if (scene.replace !== false) {
      for (var i = 1; i <= app.project.numItems; i++) {
        var it = app.project.item(i);
        if (it instanceof CompItem && it.name === name) {
          try { it.remove(); } catch (e) {}
          break;
        }
      }
    }

    comp = app.project.items.addComp(name, w, h, 1, duration, fps);
    comp.bgColor = rgb3(scene.background || '#000000');
    if (isNum(scene.workAreaStart)) comp.workAreaStart = scene.workAreaStart;
    if (isNum(scene.workAreaDuration)) comp.workAreaDuration = scene.workAreaDuration;
    if (typeof scene.motionBlur === 'boolean') comp.motionBlur = scene.motionBlur;
    if (isNum(scene.shutterAngle)) comp.shutterAngle = scene.shutterAngle;
    if (isNum(scene.shutterPhase)) comp.shutterPhase = scene.shutterPhase;
    if (typeof scene.frameBlending === 'boolean') comp.frameBlending = scene.frameBlending;
    if (typeof scene.preserveNestedFrameRate === 'boolean') comp.preserveNestedFrameRate = scene.preserveNestedFrameRate;
    if (scene.renderer) {
      var RENDERER_ALIASES = {
        classic: 'ADBE Calder',
        advanced3d: 'ADBE Advanced 3d',
        'advanced_3d': 'ADBE Advanced 3d',
        calder: 'ADBE Calder',
        ernst: 'ADBE Ernst',
        cinema4d: 'ADBE Ernst'
      };
      var rKey = String(scene.renderer).toLowerCase().replace(/[\s-]+/g, '');
      var rName = RENDERER_ALIASES[rKey] || String(scene.renderer);
      try { comp.renderer = rName; } catch (er) {}
    }
    if (isArray(scene.guides)) applyGuides(comp, scene.guides);

    var built = [];
    var layers = scene.layers || [];
    for (var j = 0; j < layers.length; j++) {
      try {
        built.push(addLayerFromSpec(comp, layers[j]));
      } catch (e2) {
        built.push({ error: String(e2), spec: layers[j] && layers[j].name });
      }
    }

    // Pass 2: resolve parent & trackMatte relationships regardless of declaration order.
    for (var p2 = 0; p2 < built.length; p2++) {
      var rec = built[p2];
      if (!rec || rec.error || !rec._layer || !rec._spec) continue;
      var sp = rec._spec;
      if (sp.parent !== undefined && sp.parent !== null) {
        var par = findBuiltLayer(comp, sp.parent);
        if (par && par !== rec._layer) {
          try { rec._layer.parent = par; } catch (ep) {}
        }
      }
      if (sp.trackMatte) {
        var targetRef = typeof sp.trackMatte === 'object' ? (sp.trackMatte.layer || sp.trackMatte.target) : null;
        var targetL = targetRef !== null ? findBuiltLayer(comp, targetRef) : null;
        if (targetL && targetL !== rec._layer) {
          try { applyTrackMatte(rec._layer, targetL, sp.trackMatte); } catch (etm) {}
        }
      }
      delete rec._layer;
      delete rec._spec;
    }

    if (scene.camera) {
      try {
        var cam = comp.layers.addCamera(scene.camera.name || 'Camera', [w / 2, h / 2]);
        configureCamera(cam, scene.camera);
      } catch (e3) {}
    }

    // Re-index once the stack is final.
    for (var b = 0; b < built.length; b++) {
      if (built[b].error) continue;
      try {
        for (var L = 1; L <= comp.numLayers; L++) {
          if (comp.layer(L).id === built[b].id || comp.layer(L).name === built[b].name) {
            built[b].index = L;
            break;
          }
        }
      } catch (e5) {}
    }

    return {
      comp: comp.name,
      id: comp.id,
      width: comp.width,
      height: comp.height,
      duration: comp.duration,
      frameRate: comp.frameRate,
      renderer: (function () { try { return comp.renderer; } catch (e) { return ''; } })(),
      layers: built,
      layerCount: comp.numLayers
    };
  }

  /* --------------------------------------------------------------- render */

  var tplCache = {};

  function templateList(om) {
    var names = [];
    for (var i = 0; i < om.templates.length; i++) names.push(om.templates[i]);
    return names;
  }

  /**
   * Probe every output template until one produces the wanted extension.
   *
   * Templates whose name starts with an underscore are After Effects' own
   * internal variants (`_HIDDEN X-Factor 8`, …): they write a PNG-looking file
   * but only a single frame, so they are ranked last and only used when nothing
   * else produces the extension.
   */
  function resolveTemplate(om, wantExt) {
    var key = 'ext:' + wantExt;
    if (tplCache[key] !== undefined) return tplCache[key];
    var probeDir = ensureFolder(Folder.temp.fsName);
    var probe = new File(probeDir.fsName + '/dsh-probe');
    var names = templateList(om);

    // Stable partition: public templates first, then internal ones.
    var ordered = [];
    var i;
    for (i = 0; i < names.length; i++) {
      if (String(names[i]).charAt(0) !== '_') ordered.push(names[i]);
    }
    for (i = 0; i < names.length; i++) {
      if (String(names[i]).charAt(0) === '_') ordered.push(names[i]);
    }

    for (i = 0; i < ordered.length; i++) {
      try {
        om.applyTemplate(ordered[i]);
        om.file = probe;
        var ext = String(om.file.name).toLowerCase();
        var m = ext.match(/\.([a-z0-9]+)$/);
        if (m && m[1] === wantExt) {
          tplCache[key] = ordered[i];
          return ordered[i];
        }
      } catch (e) {}
    }
    tplCache[key] = null;
    return null;
  }

  function statusOf(item) {
    try { return item.status; } catch (e) { return -1; }
  }

  function waitRender(item, timeoutMs) {
    var limit = isNum(timeoutMs) ? timeoutMs : 600000;
    var t0 = new Date().getTime();
    while (true) {
      var st = statusOf(item);
      if (st === RQItemStatus.DONE || st === RQItemStatus.ERR_STOPPED || st === RQItemStatus.UNQUEUED) break;
      if (new Date().getTime() - t0 > limit) break;
      $.sleep(200);
    }
    return statusOf(item);
  }

  function listOutputs(dir, baseName) {
    var out = [];
    var f = new Folder(fsPath(dir));
    if (!f.exists) return out;
    var files = f.getFiles();
    for (var i = 0; i < files.length; i++) {
      if (baseName && String(files[i].name).indexOf(baseName) !== 0) continue;
      out.push({ name: files[i].name, size: files[i].length });
    }
    return out;
  }

  /**
   * Export every frame of a composition as a numbered PNG file.
   *
   * The render queue's only PNG output templates are After Effects' internal
   * `_HIDDEN X-Factor` variants, and those write a single image rather than a
   * sequence. `saveFrameToPng` per frame is slower but produces exactly the
   * numbered files the caller expects, at any resolution.
   */
  function renderPngSequence(comp, outPath, opts) {
    var target = new File(outPath);
    var dir = target.parent ? target.parent.fsName : Folder.current.fsName;
    ensureFolder(dir);
    var base = target.name.replace(/\.[a-z0-9]+$/i, '');

    var from = isNum(opts.from) ? opts.from : 0;
    var to = isNum(opts.to) ? opts.to : comp.duration;
    var step = 1 / comp.frameRate;
    var pad = isNum(opts.padding) ? opts.padding : 4;

    var files = [];
    var t0 = new Date().getTime();
    var index = 0;
    for (var t = from; t < to - step / 2; t += step) {
      var digits = String(index);
      while (digits.length < pad) digits = '0' + digits;
      var framePath = dir + '/' + base + '_' + digits + '.png';
      comp.saveFrameToPng(t, new File(framePath));
      // saveFrameToPng writes asynchronously; wait for the file to land.
      var waited = 0;
      while (waited < 15000) {
        var probe = new File(framePath);
        if (probe.exists && probe.length > 0) break;
        $.sleep(20);
        waited += 20;
      }
      files.push({ name: base + '_' + digits + '.png', size: new File(framePath).length });
      index++;
    }

    return {
      comp: comp.name,
      format: 'png',
      template: 'saveFrameToPng',
      status: RQItemStatus.DONE,
      done: true,
      ms: new Date().getTime() - t0,
      dir: dir,
      frames: files.length,
      files: files.slice(0, 12),
      first: files.length > 0 ? dir + '/' + files[0].name : ''
    };
  }

  /**
   * Render a composition.
   * opts: { comp, output, format: 'mp4'|'png'|'mov'|'avi'|'tif'|'psd', stillAt, timeout }
   */
  function render(opts) {
    opts = opts || {};
    var comp = findComp(opts.comp);
    var format = String(opts.format || 'mp4').toLowerCase();
    var outPath = fsPath(opts.output || (comp.name + '.' + (format === 'png' ? 'png' : format)));

    if (isNum(opts.stillAt)) {
      var stillFile = new File(outPath);
      ensureFolder(stillFile.parent ? stillFile.parent.fsName : Folder.current.fsName);
      comp.saveFrameToPng(opts.stillAt, stillFile);
      var waited = 0;
      while (waited < 15000) {
        var probe = new File(outPath);
        if (probe.exists && probe.length > 0) break;
        $.sleep(100);
        waited += 100;
      }
      return { format: 'png', still: true, time: opts.stillAt, file: fileInfo(outPath) };
    }

    if (format === 'png') return renderPngSequence(comp, outPath, opts);

    var item = app.project.renderQueue.items.add(comp);
    var om = item.outputModule(1);

    var wantExt = format === 'mov' ? 'mov'
      : format === 'avi' ? 'avi'
      : format === 'tif' || format === 'tiff' ? 'tif'
      : format === 'psd' ? 'psd'
      : 'mp4';

    var tpl = resolveTemplate(om, wantExt);
    if (!tpl) {
      // fall back to the first H.264-ish template for video
      var names = templateList(om);
      for (var i = 0; i < names.length; i++) {
        if (/h\.?264|quicktime|lossless/i.test(names[i])) { tpl = names[i]; break; }
      }
      if (tpl) { try { om.applyTemplate(tpl); } catch (e) {} }
    }

    var seqDir = null;
    var baseName = null;
    if (wantExt === 'tif' || wantExt === 'psd') {
      var target = new File(outPath);
      seqDir = target.parent ? target.parent.fsName : Folder.current.fsName;
      ensureFolder(seqDir);
      baseName = target.name.replace(/\.[a-z0-9]+$/i, '');
      // Without a frame-number token After Effects overwrites one file for every
      // frame, leaving a single image behind. The token is what makes it a
      // sequence.
      var pattern = baseName;
      if (pattern.indexOf('[') < 0 && pattern.indexOf('#') < 0) pattern = baseName + '_[####]';
      om.file = new File(seqDir + '/' + pattern);
    } else {
      om.file = new File(outPath);
    }

    var t0 = new Date().getTime();
    app.project.renderQueue.render();
    var status = waitRender(item, opts.timeout);
    var ms = new Date().getTime() - t0;

    var result = {
      comp: comp.name,
      format: wantExt,
      template: tpl,
      status: status,
      done: status === RQItemStatus.DONE,
      ms: ms
    };

    if (seqDir) {
      var files = listOutputs(seqDir, baseName);
      result.dir = seqDir;
      result.frames = files.length;
      result.files = files.slice(0, 12);
      if (files.length > 0) result.first = seqDir + '/' + files[0].name;
    } else {
      var outFile = null;
      try { outFile = om.file ? decodePath(om.file.fsName) : outPath; } catch (e3) { outFile = outPath; }
      result.file = fileInfo(outFile);
    }

    try { item.remove(); } catch (e4) {}
    return result;
  }

  /* -------------------------------------------------------------- project */

  function saveProject(payload) {
    var path = argOf(payload, 'path');
    var f = new File(fsPath(path));
    ensureFolder(f.parent ? f.parent.fsName : Folder.current.fsName);
    app.project.save(f);
    return fileInfo(path);
  }

  function openProject(payload) {
    var path = argOf(payload, 'path');
    var f = new File(fsPath(path));
    if (!f.exists) throw new Error('project not found: ' + path);
    var proj = app.open(f);
    return { file: proj.file ? proj.file.fsName : null, items: proj.numItems };
  }

  function exportMogrt(opts) {
    opts = opts || {};
    var comp = findComp(opts.comp);
    var out = fsPath(opts.output || (comp.name + '.mogrt'));
    var ok = comp.exportAsMotionGraphicsTemplate(true, out);
    return { ok: !!ok, comp: comp.name, file: fileInfo(out) };
  }

  /* ------------------------------------------------------------ inventory */

  function describeComp(payload) {
    var comp = findComp(argOf(payload, 'comp'));
    var layers = [];
    for (var i = 1; i <= comp.numLayers; i++) {
      var l = comp.layer(i);
      var rec = { index: i, name: l.name, enabled: l.enabled, inPoint: l.inPoint, outPoint: l.outPoint };
      try { rec.type = l instanceof TextLayer ? 'text' : (l instanceof ShapeLayer ? 'shape' : (l.source ? 'footage' : 'other')); } catch (e) {}
      try {
        var t = l.property(TRANSFORM);
        rec.position = t.property('ADBE Position').value;
        rec.opacity = t.property('ADBE Opacity').value;
        rec.scale = t.property('ADBE Scale').value;
      } catch (e2) {}
      try { rec.effects = l.property('ADBE Effect Parade').numProperties; } catch (e3) {}
      layers.push(rec);
    }
    return {
      name: comp.name, id: comp.id, width: comp.width, height: comp.height,
      duration: comp.duration, frameRate: comp.frameRate, layers: layers
    };
  }

  function environment() {
    var rsTemplates = [];
    var omTemplates = [];
    var renderersProbe = [];
    try {
      var c = app.project.items.addComp('__dsh_probe__', 16, 16, 1, 1, 1);
      try { renderersProbe = c.renderers || []; } catch (er0) {}
      var it = app.project.renderQueue.items.add(c);
      try { rsTemplates = templateList(it); } catch (ers) {}
      try { omTemplates = templateList(it.outputModule(1)); } catch (eom) {}
      it.remove();
      c.remove();
    } catch (e) {}

    return {
      runtime: VERSION,
      version: app.version,
      buildName: app.buildName,
      buildNumber: app.buildNumber,
      locale: app.isoLanguage,
      os: $.os,
      engine: $.version,
      project: app.project.file ? app.project.file.fsName : null,
      bitsPerChannel: (function () { try { return app.project.bitsPerChannel; } catch (eb) { return 8; } })(),
      workingSpace: (function () { try { return app.project.workingSpace || ''; } catch (ew) { return ''; } })(),
      renderers: renderersProbe,
      items: app.project.numItems,
      rsTemplates: rsTemplates,
      templates: omTemplates
    };
  }

  /* ------------------------------------------------------------------ API */

  return {
    version: VERSION,
    color: color,
    rgb3: rgb3,
    rgba4: rgba4,
    fsPath: fsPath,
    ensureFolder: ensureFolder,
    writeText: writeText,
    readText: readText,
    fileInfo: fileInfo,
    resetProject: resetProject,
    projectInfo: projectInfo,
    findComp: findComp,
    buildScene: buildScene,
    addLayerFromSpec: addLayerFromSpec,
    addEffect: addEffect,
    animate: animate,
    resolveProp: resolveProp,
    placeLayer: placeLayer,
    applyBlend: applyBlend,
    applyMasks: applyMasks,
    applyTrackMatte: applyTrackMatte,
    applyLayerStyles: applyLayerStyles,
    applyPbrMaterials: applyPbrMaterials,
    applyCommonLayerFlags: applyCommonLayerFlags,
    setTextDocument: setTextDocument,
    applyVariableAxes: applyVariableAxes,
    addParametricMeshLayer: addParametricMeshLayer,
    addLightLayer: addLightLayer,
    addAdjustmentLayer: addAdjustmentLayer,
    configureCamera: configureCamera,
    applyGuides: applyGuides,
    EFFECTS: EFFECTS,
    render: render,
    saveProject: saveProject,
    openProject: openProject,
    exportMogrt: exportMogrt,
    describeComp: describeComp,
    environment: environment,
    listOutputs: listOutputs,
    templateList: function (payload) {
      var comp = findComp(argOf(payload, 'comp'));
      var it = app.project.renderQueue.items.add(comp);
      var names = templateList(it.outputModule(1));
      it.remove();
      return names;
    }
  };
})();

DSH;
