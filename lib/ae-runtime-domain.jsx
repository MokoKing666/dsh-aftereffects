/* ============================================================================
 * dsh-aftereffects — Domain ExtendScript Runtime (`DSH_DOMAIN`)
 * ----------------------------------------------------------------------------
 * Strict ES3 ExtendScript evaluated inside `ae-daemon.jsx` alongside `DSH`
 * and `DSH_PRO`. Implements fine-grained AE 25-27 Project, Composition, Layer,
 * ParametricMesh/IBL Material, Variable Font, Render Queue, and headless-safe
 * JSON Effect Recipe operations.
 * ========================================================================== */

var DSH_DOMAIN = (function (DSH, DSH_PRO) {
  function isArr(v) { return v instanceof Array; }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }

  function resolveComp(opts) {
    if (DSH_PRO && typeof DSH_PRO.resolveComp === 'function') return DSH_PRO.resolveComp(opts);
    return DSH.findComp(opts && opts.comp);
  }

  function resolveLayer(opts) {
    if (DSH_PRO && typeof DSH_PRO.resolveLayer === 'function') return DSH_PRO.resolveLayer(opts);
    var comp = resolveComp(opts);
    return findCompLayer(comp, opts && (opts.layerId !== undefined ? opts.layerId : opts.layer));
  }

  function findCompLayer(comp, ref) {
    if (ref === undefined || ref === null) return null;
    if (isNum(ref)) {
      for (var i = 1; i <= comp.numLayers; i++) {
        if (comp.layer(i).id === ref || comp.layer(i).index === ref) return comp.layer(i);
      }
      return null;
    }
    var nameStr = String(ref);
    for (var j = 1; j <= comp.numLayers; j++) {
      if (comp.layer(j).name === nameStr) return comp.layer(j);
    }
    return null;
  }

  function itemTypeName(it) {
    if (it instanceof CompItem) return 'comp';
    if (it instanceof FolderItem) return 'folder';
    if (it instanceof FootageItem) return 'footage';
    return 'other';
  }

  function findItem(opts) {
    var id = opts && opts.itemId !== undefined ? Number(opts.itemId) : null;
    var name = opts && opts.itemName ? String(opts.itemName) : null;
    for (var i = 1; i <= app.project.numItems; i++) {
      var it = app.project.item(i);
      if (id !== null && !isNaN(id) && it.id === id) return it;
      if (name !== null && it.name === name) return it;
    }
    return null;
  }

  /* --------------------------------------------------------------- project */

  function projectOp(payload) {
    var opts = payload || {};
    var action = String(opts.action || 'info').toLowerCase();

    if (action === 'info') {
      var info = DSH.projectInfo();
      info.bitsPerChannel = (function () { try { return app.project.bitsPerChannel; } catch (e) { return 8; } })();
      info.workingSpace = (function () { try { return app.project.workingSpace || ''; } catch (e) { return ''; } })();
      info.linearizeWorkingSpace = (function () { try { return !!app.project.linearizeWorkingSpace; } catch (e) { return false; } })();
      info.workingGamma = (function () { try { return app.project.workingGamma; } catch (e) { return null; } })();
      info.expressionEngine = (function () { try { return app.project.expressionEngine || ''; } catch (e) { return ''; } })();
      info.dirty = (function () { try { return !!app.project.dirty; } catch (e) { return false; } })();
      info.renderQueueCount = app.project.renderQueue.numItems;
      return info;
    }

    if (action === 'open') {
      return DSH.openProject({ path: opts.path });
    }

    if (action === 'save') {
      return DSH.saveProject({ path: opts.path });
    }

    if (action === 'reset') {
      return DSH.resetProject();
    }

    if (action === 'import_media') {
      var file = new File(DSH.fsPath(opts.path));
      if (!file.exists) throw new Error('media file not found: ' + opts.path);
      var io = new ImportOptions(file);
      if (opts.sequence === true) {
        try { io.sequence = true; } catch (es) {}
      }
      var item = app.project.importFile(io);
      if (opts.name) item.name = String(opts.name);
      if (opts.folder) {
        var targetFolder = null;
        for (var i = 1; i <= app.project.numItems; i++) {
          var cand = app.project.item(i);
          if (cand instanceof FolderItem && cand.name === String(opts.folder)) { targetFolder = cand; break; }
        }
        if (!targetFolder) targetFolder = app.project.items.addFolder(String(opts.folder));
        try { item.parentFolder = targetFolder; } catch (ef) {}
      }
      return {
        id: item.id,
        name: item.name,
        type: itemTypeName(item),
        width: item.width || 0,
        height: item.height || 0,
        duration: item.duration || 0,
        frameRate: item.frameRate || 0,
        hasVideo: !!item.hasVideo,
        hasAudio: !!item.hasAudio,
        file: (item.file && item.file.fsName) ? item.file.fsName : opts.path
      };
    }

    if (action === 'list_items') {
      var typeFilter = opts.type ? String(opts.type).toLowerCase() : null;
      var nameFilter = opts.nameFilter ? String(opts.nameFilter).toLowerCase() : null;
      var items = [];
      for (var k = 1; k <= app.project.numItems; k++) {
        var it = app.project.item(k);
        var kind = itemTypeName(it);
        if (typeFilter && kind !== typeFilter) continue;
        if (nameFilter && String(it.name).toLowerCase().indexOf(nameFilter) < 0) continue;
        var row = {
          id: it.id,
          name: it.name,
          type: kind,
          width: it.width || 0,
          height: it.height || 0,
          duration: it.duration || 0,
          frameRate: it.frameRate || 0
        };
        if (it instanceof FootageItem) {
          row.footageMissing = !!it.footageMissing;
          try { row.file = it.file ? it.file.fsName : null; } catch (e1) { row.file = null; }
        } else if (it instanceof CompItem) {
          row.numLayers = it.numLayers;
          try { row.renderer = it.renderer; } catch (e2) {}
        }
        items.push(row);
      }
      return { count: items.length, items: items };
    }

    if (action === 'relink_footage') {
      var target = findItem(opts);
      if (!target || !(target instanceof FootageItem)) throw new Error('footage item not found');
      var repFile = new File(DSH.fsPath(opts.path));
      if (!repFile.exists) throw new Error('replacement media not found: ' + opts.path);
      if (opts.sequence === true && typeof target.replaceWithSequence === 'function') {
        target.replaceWithSequence(repFile, opts.forceAlphabetical !== false);
      } else {
        target.replace(repFile);
      }
      return {
        id: target.id,
        name: target.name,
        file: target.file ? target.file.fsName : opts.path,
        footageMissing: !!target.footageMissing,
        width: target.width,
        height: target.height
      };
    }

    if (action === 'set_color') {
      if (isNum(opts.bitsPerChannel)) app.project.bitsPerChannel = Number(opts.bitsPerChannel);
      if (opts.workingSpace !== undefined) app.project.workingSpace = String(opts.workingSpace);
      if (typeof opts.linearizeWorkingSpace === 'boolean') app.project.linearizeWorkingSpace = opts.linearizeWorkingSpace;
      if (isNum(opts.workingGamma)) app.project.workingGamma = Number(opts.workingGamma);
      if (opts.expressionEngine) app.project.expressionEngine = String(opts.expressionEngine);
      return {
        bitsPerChannel: app.project.bitsPerChannel,
        workingSpace: (function () { try { return app.project.workingSpace || ''; } catch (e) { return ''; } })(),
        linearizeWorkingSpace: (function () { try { return !!app.project.linearizeWorkingSpace; } catch (e) { return false; } })(),
        workingGamma: (function () { try { return app.project.workingGamma; } catch (e) { return null; } })(),
        expressionEngine: (function () { try { return app.project.expressionEngine || ''; } catch (e) { return ''; } })()
      };
    }

    if (action === 'collect_report') {
      var footage = [];
      var missing = [];
      var comps = [];
      var usedFonts = {};
      var usedEffects = {};
      for (var m = 1; m <= app.project.numItems; m++) {
        var entry = app.project.item(m);
        if (entry instanceof FootageItem) {
          var fPath = null;
          var bytes = 0;
          try {
            if (entry.file) { fPath = entry.file.fsName; bytes = entry.file.length || 0; }
          } catch (efp) {}
          var rec = { id: entry.id, name: entry.name, file: fPath, missing: !!entry.footageMissing, bytes: bytes };
          footage.push(rec);
          if (entry.footageMissing) missing.push(rec);
        } else if (entry instanceof CompItem) {
          comps.push({ id: entry.id, name: entry.name, width: entry.width, height: entry.height, duration: entry.duration });
          for (var li = 1; li <= entry.numLayers; li++) {
            var ly = entry.layer(li);
            try {
              if (ly instanceof TextLayer) {
                var td = ly.property('ADBE Text Properties').property('ADBE Text Document').value;
                if (td && td.font) usedFonts[td.font] = true;
              }
            } catch (etf) {}
            try {
              var fxParade = ly.property('ADBE Effect Parade');
              if (fxParade) {
                for (var fi = 1; fi <= fxParade.numProperties; fi++) {
                  var fx = fxParade.property(fi);
                  usedEffects[fx.matchName] = fx.name;
                }
              }
            } catch (efx) {}
          }
        }
      }
      var fontList = [];
      for (var fk in usedFonts) if (usedFonts.hasOwnProperty(fk)) fontList.push(fk);
      var fxList = [];
      for (var ek in usedEffects) if (usedEffects.hasOwnProperty(ek)) fxList.push({ matchName: ek, name: usedEffects[ek] });
      return {
        project: app.project.file ? app.project.file.fsName : null,
        comps: comps,
        footageCount: footage.length,
        missingCount: missing.length,
        footage: footage,
        missing: missing,
        fonts: fontList,
        effects: fxList
      };
    }

    throw new Error('unknown ae_project action: ' + action);
  }

  /* ------------------------------------------------------------------ comp */

  function compOp(payload) {
    var opts = payload || {};
    var action = String(opts.action || 'info').toLowerCase();

    if (action === 'create') {
      var c = app.project.items.addComp(
        opts.name || 'Comp',
        isNum(opts.width) ? opts.width : 1920,
        isNum(opts.height) ? opts.height : 1080,
        1,
        isNum(opts.duration) ? opts.duration : 8,
        isNum(opts.fps) ? opts.fps : 30
      );
      if (opts.background) c.bgColor = DSH.rgb3(opts.background);
      if (opts.renderer) try { c.renderer = String(opts.renderer); } catch (er) {}
      if (typeof opts.motionBlur === 'boolean') c.motionBlur = opts.motionBlur;
      if (isNum(opts.shutterAngle)) c.shutterAngle = opts.shutterAngle;
      if (isArrayOrArr(opts.guides)) DSH.applyGuides(c, opts.guides);
      return DSH.describeComp({ comp: c.name });
    }

    var comp = resolveComp(opts);

    if (action === 'update') {
      if (opts.newName) comp.name = String(opts.newName);
      if (isNum(opts.width)) comp.width = opts.width;
      if (isNum(opts.height)) comp.height = opts.height;
      if (isNum(opts.duration)) comp.duration = opts.duration;
      if (isNum(opts.fps)) comp.frameRate = opts.fps;
      if (opts.background) comp.bgColor = DSH.rgb3(opts.background);
      if (isNum(opts.workAreaStart)) comp.workAreaStart = opts.workAreaStart;
      if (isNum(opts.workAreaDuration)) comp.workAreaDuration = opts.workAreaDuration;
      if (typeof opts.motionBlur === 'boolean') comp.motionBlur = opts.motionBlur;
      if (isNum(opts.shutterAngle)) comp.shutterAngle = opts.shutterAngle;
      if (isNum(opts.shutterPhase)) comp.shutterPhase = opts.shutterPhase;
      if (typeof opts.frameBlending === 'boolean') comp.frameBlending = opts.frameBlending;
      if (typeof opts.preserveNestedFrameRate === 'boolean') comp.preserveNestedFrameRate = opts.preserveNestedFrameRate;
      if (opts.renderer) comp.renderer = String(opts.renderer);
      return {
        id: comp.id,
        name: comp.name,
        width: comp.width,
        height: comp.height,
        duration: comp.duration,
        frameRate: comp.frameRate,
        renderer: (function () { try { return comp.renderer; } catch (e) { return ''; } })(),
        motionBlur: comp.motionBlur,
        shutterAngle: comp.shutterAngle
      };
    }

    if (action === 'duplicate') {
      var dup = comp.duplicate();
      if (opts.newName) dup.name = String(opts.newName);
      return { id: dup.id, name: dup.name, width: dup.width, height: dup.height, duration: dup.duration, frameRate: dup.frameRate };
    }

    if (action === 'delete') {
      var deleted = { id: comp.id, name: comp.name };
      comp.remove();
      return { deleted: deleted };
    }

    if (action === 'guides') {
      var sub = String(opts.guideAction || 'list').toLowerCase();
      if (sub === 'add') {
        var added = DSH.applyGuides(comp, opts.guides || [{ orientation: opts.orientation, position: opts.position, unit: opts.unit, locked: opts.locked, color: opts.color }]);
        return { comp: comp.name, added: added };
      }
      if (sub === 'clear') {
        var removed = 0;
        try {
          if (typeof comp.removeGuide === 'function') {
            for (var gi = 64; gi >= 0; gi--) {
              try { comp.removeGuide(gi); removed++; } catch (erg) {}
            }
          }
        } catch (ec) {}
        return { comp: comp.name, cleared: removed };
      }
      var list = [];
      try {
        if (typeof comp.getGuideAsObject === 'function') {
          for (var gidx = 0; gidx < 64; gidx++) {
            try {
              var gObj = comp.getGuideAsObject(gidx);
              if (gObj) list.push({ index: gidx, orientation: gObj.orientationType, positionType: gObj.positionType, position: gObj.position });
            } catch (eg1) { break; }
          }
        }
      } catch (eg2) {}
      return { comp: comp.name, guides: list };
    }

    if (action === 'markers') {
      var mSub = String(opts.markerAction || 'list').toLowerCase();
      var mp = comp.markerProperty;
      if (mSub === 'clear') {
        var cRemoved = 0;
        while (mp && mp.numKeys > 0) {
          mp.removeKey(1);
          cRemoved++;
        }
        return { comp: comp.name, cleared: cRemoved };
      }
      if (mSub === 'add') {
        var listM = isArr(opts.markers) ? opts.markers : [{ time: opts.time || 0, comment: opts.comment || '', duration: opts.duration || 0, protectedRegion: opts.protectedRegion }];
        var mCount = 0;
        for (var mi = 0; mi < listM.length; mi++) {
          var mr = listM[mi];
          var mv = new MarkerValue(String(mr.comment || ''));
          if (isNum(mr.duration)) mv.duration = mr.duration;
          if (mr.protectedRegion && 'protectedRegion' in mv) mv.protectedRegion = true;
          if (mr.chapter) try { mv.chapter = String(mr.chapter); } catch (ech) {}
          mp.setValueAtTime(Number(mr.time || 0), mv);
          mCount++;
        }
        return { comp: comp.name, added: mCount, total: mp.numKeys };
      }
      var outM = [];
      if (mp) {
        for (var ki = 1; ki <= mp.numKeys; ki++) {
          var v = mp.keyValue(ki);
          outM.push({
            index: ki,
            time: mp.keyTime(ki),
            comment: v.comment || '',
            duration: v.duration || 0,
            protectedRegion: !!v.protectedRegion
          });
        }
      }
      return { comp: comp.name, markers: outM };
    }

    if (action === 'precompose') {
      var refs = opts.layerIds || opts.layers || [];
      var indices = [];
      for (var ri = 0; ri < refs.length; ri++) {
        var foundL = findCompLayer(comp, refs[ri]);
        if (foundL) indices.push(foundL.index);
      }
      if (indices.length === 0) throw new Error('precompose requires at least one valid layer reference in layers');
      var preComp = comp.layers.precompose(indices, String(opts.newName || 'Pre-comp'), opts.moveAllAttributes !== false);
      return { comp: preComp.name, id: preComp.id, numLayers: preComp.numLayers };
    }

    return DSH.describeComp({ comp: comp.name });
  }

  function isArrayOrArr(v) { return v instanceof Array; }

  /* ----------------------------------------------------------------- layer */

  function layerOp(payload) {
    var opts = payload || {};
    var action = String(opts.action || 'update').toLowerCase();
    var comp = resolveComp(opts);

    if (action === 'add') {
      var spec = opts.spec || opts;
      var built = DSH.addLayerFromSpec(comp, spec);
      var lyr = built._layer;
      if (spec.parent !== undefined && spec.parent !== null) {
        var pL = findCompLayer(comp, spec.parent);
        if (pL && pL !== lyr) lyr.parent = pL;
      }
      if (spec.trackMatte) {
        var tmTarget = findCompLayer(comp, spec.trackMatte.layer || spec.trackMatte.target);
        if (tmTarget) DSH.applyTrackMatte(lyr, tmTarget, spec.trackMatte);
      }
      delete built._layer;
      delete built._spec;
      return built;
    }

    var layer = resolveLayer(opts);

    if (action === 'update') {
      if (opts.newName) layer.name = String(opts.newName);
      if (typeof opts.enabled === 'boolean') layer.enabled = opts.enabled;
      if (typeof opts.solo === 'boolean') layer.solo = opts.solo;
      if (typeof opts.shy === 'boolean') layer.shy = opts.shy;
      if (typeof opts.locked === 'boolean') layer.locked = opts.locked;
      if (typeof opts.threeD === 'boolean') try { layer.threeDLayer = opts.threeD; } catch (e3d) {}
      if (opts.blend) DSH.applyBlend(layer, opts.blend);
      DSH.placeLayer(comp, layer, opts);
      DSH.applyCommonLayerFlags(layer, opts);
      if (isNum(opts.inPoint)) layer.inPoint = opts.inPoint;
      if (isNum(opts.outPoint)) layer.outPoint = opts.outPoint;
      if (opts.parent !== undefined) {
        if (opts.parent === null || opts.parent === '' || opts.parent === 0) layer.parent = null;
        else {
          var par = findCompLayer(comp, opts.parent);
          if (!par) throw new Error('parent layer not found: ' + opts.parent);
          layer.parent = par;
        }
      }
      if (opts.trackMatte !== undefined) {
        if (opts.trackMatte === null || opts.trackMatte === 'none') {
          if (typeof layer.removeTrackMatte === 'function') layer.removeTrackMatte();
        } else {
          var tLayer = findCompLayer(comp, opts.trackMatte.layer || opts.trackMatte.target);
          if (!tLayer) throw new Error('trackMatte target layer not found');
          DSH.applyTrackMatte(layer, tLayer, opts.trackMatte);
        }
      }
      return { id: layer.id, index: layer.index, name: layer.name, threeD: !!layer.threeDLayer };
    }

    if (action === 'reorder') {
      var pos = String(opts.position || 'toBeginning');
      if (pos === 'toBeginning' || pos === 'top') layer.moveToBeginning();
      else if (pos === 'toEnd' || pos === 'bottom') layer.moveToEnd();
      else if (pos === 'before') {
        var bTarget = findCompLayer(comp, opts.targetLayer);
        if (!bTarget) throw new Error('targetLayer not found');
        layer.moveBefore(bTarget);
      } else if (pos === 'after') {
        var aTarget = findCompLayer(comp, opts.targetLayer);
        if (!aTarget) throw new Error('targetLayer not found');
        layer.moveAfter(aTarget);
      }
      return { id: layer.id, index: layer.index, name: layer.name };
    }

    if (action === 'duplicate') {
      var d = layer.duplicate();
      if (opts.newName) d.name = String(opts.newName);
      return { id: d.id, index: d.index, name: d.name };
    }

    if (action === 'delete') {
      var deletedInfo = { id: layer.id, index: layer.index, name: layer.name };
      layer.remove();
      return { deleted: deletedInfo };
    }

    if (action === 'masks') {
      var mAction = String(opts.maskAction || 'add').toLowerCase();
      var mParade = layer.property('ADBE Mask Parade');
      if (mAction === 'clear') {
        var removedM = 0;
        while (mParade && mParade.numProperties > 0) {
          mParade.property(1).remove();
          removedM++;
        }
        return { layer: layer.name, cleared: removedM };
      }
      if (mAction === 'list') {
        var mList = [];
        for (var i = 1; mParade && i <= mParade.numProperties; i++) {
          var ma = mParade.property(i);
          mList.push({
            index: i,
            name: ma.name,
            inverted: !!ma.inverted,
            feather: ma.property('ADBE Mask Feather').value,
            opacity: ma.property('ADBE Mask Opacity').value
          });
        }
        return { layer: layer.name, masks: mList };
      }
      return { layer: layer.name, added: DSH.applyMasks(layer, opts.masks || [opts]) };
    }

    if (action === 'styles') {
      return { layer: layer.name, styles: DSH.applyLayerStyles(layer, opts.styles || opts) };
    }

    if (action === 'materials') {
      return { layer: layer.name, materials: DSH.applyPbrMaterials(layer, opts.material || opts.materials || opts) };
    }

    throw new Error('unknown ae_layer_ops action: ' + action);
  }

  /* ----------------------------------------------------------------- fonts */

  function fontsOp(payload) {
    var opts = payload || {};
    var action = String(opts.action || 'list').toLowerCase();

    if (action === 'list') {
      if (typeof app.fonts === 'undefined' || !app.fonts.allFonts) {
        return { supported: false, total: 0, fonts: [], reason: 'app.fonts.allFonts unavailable in this AE version' };
      }
      var all = app.fonts.allFonts;
      var query = opts.query ? String(opts.query).toLowerCase() : null;
      var onlyVar = opts.variableOnly === true;
      var limit = isNum(opts.limit) ? Math.max(1, Math.min(200, Number(opts.limit))) : 50;
      var matches = [];
      for (var i = 0; i < all.length; i++) {
        var f = all[i];
        var isVar = false;
        try { isVar = !!f.hasDesignAxes; } catch (e0) {}
        if (onlyVar && !isVar) continue;
        var ps = '';
        var fam = '';
        var st = '';
        try { ps = String(f.postScriptName || ''); } catch (e1) {}
        try { fam = String(f.familyName || ''); } catch (e2) {}
        try { st = String(f.styleName || ''); } catch (e3) {}
        if (query && ps.toLowerCase().indexOf(query) < 0 && fam.toLowerCase().indexOf(query) < 0) continue;
        var item = { postScriptName: ps, familyName: fam, styleName: st, hasDesignAxes: isVar };
        if (isVar) {
          try {
            var axes = f.designAxesData;
            if (axes && axes.length) {
              var aOut = [];
              for (var ai = 0; ai < axes.length; ai++) {
                aOut.push({
                  tag: axes[ai].tag || axes[ai].name,
                  name: axes[ai].name,
                  min: axes[ai].min,
                  max: axes[ai].max,
                  defaultValue: axes[ai].defaultValue
                });
              }
              item.designAxesData = aOut;
            }
          } catch (e4) {}
        }
        matches.push(item);
        if (matches.length >= limit) break;
      }
      return { supported: true, totalInstalled: all.length, returned: matches.length, fonts: matches };
    }

    var comp = resolveComp(opts);
    var layer = resolveLayer(opts);
    if (!(layer instanceof TextLayer)) throw new Error('target layer is not a TextLayer');

    if (action === 'inspect_layer') {
      var src = layer.property('ADBE Text Properties').property('ADBE Text Document');
      var td = src.value;
      var boxSize = null;
      try { if (td.boxText) boxSize = [td.boxTextSize[0], td.boxTextSize[1]]; } catch (eb) {}
      return {
        layer: layer.name,
        text: td.text,
        font: td.font,
        fontSize: td.fontSize,
        leading: td.leading,
        tracking: td.tracking,
        boxText: !!td.boxText,
        boxTextSize: boxSize
      };
    }

    if (action === 'apply_style') {
      var tdRes = DSH.setTextDocument(layer, opts);
      return { layer: layer.name, font: tdRes.font, fontSize: tdRes.fontSize, textLength: String(tdRes.text).length };
    }

    if (action === 'set_variable_axes') {
      var added = DSH.applyVariableAxes(layer, opts.variableAxes || opts.axes);
      return { layer: layer.name, axes: added };
    }

    throw new Error('unknown ae_fonts action: ' + action);
  }

  /* ---------------------------------------------------------- render queue */

  function rqStatusName(s) {
    try {
      if (s === RQItemStatus.QUEUED) return 'queued';
      if (s === RQItemStatus.UNQUEUED) return 'unqueued';
      if (s === RQItemStatus.NEEDS_OUTPUT) return 'needs_output';
      if (s === RQItemStatus.DONE) return 'done';
      if (s === RQItemStatus.RENDERING) return 'rendering';
      if (s === RQItemStatus.ERR_STOPPED) return 'err_stopped';
      if (s === RQItemStatus.USER_STOPPED) return 'user_stopped';
    } catch (e) {}
    return String(s);
  }

  function rqOp(payload) {
    var opts = payload || {};
    var action = String(opts.action || 'list').toLowerCase();
    var rq = app.project.renderQueue;

    if (action === 'list') {
      var rows = [];
      for (var i = 1; i <= rq.numItems; i++) {
        var it = rq.item(i);
        var oms = [];
        for (var j = 1; j <= it.numOutputModules; j++) {
          var om = it.outputModule(j);
          var fPath = '';
          try { if (om.file) fPath = om.file.fsName; } catch (ef) {}
          oms.push({ index: j, file: fPath, template: (function () { try { return om.name; } catch (e) { return ''; } })() });
        }
        rows.push({
          index: i,
          comp: it.comp ? it.comp.name : '',
          render: !!it.render,
          status: rqStatusName(it.status),
          timeSpanStart: it.timeSpanStart,
          timeSpanDuration: it.timeSpanDuration,
          outputModules: oms
        });
      }
      return { count: rows.length, items: rows };
    }

    if (action === 'list_templates') {
      var env = DSH.environment();
      return { rsTemplates: env.rsTemplates || [], omTemplates: env.templates || [] };
    }

    if (action === 'add') {
      var comp = resolveComp(opts);
      var rqItem = rq.items.add(comp);
      if (opts.rsTemplate) try { rqItem.applyTemplate(String(opts.rsTemplate)); } catch (er) {}
      if (isNum(opts.timeSpanStart)) rqItem.timeSpanStart = opts.timeSpanStart;
      if (isNum(opts.timeSpanDuration)) rqItem.timeSpanDuration = opts.timeSpanDuration;
      var outMod = rqItem.outputModule(1);
      if (opts.omTemplate) try { outMod.applyTemplate(String(opts.omTemplate)); } catch (eo) {}
      if (opts.output) {
        var outFile = new File(DSH.fsPath(opts.output));
        DSH.ensureFolder(outFile.parent.fsName);
        outMod.file = outFile;
      }
      return {
        index: rqItem.index,
        comp: comp.name,
        status: rqStatusName(rqItem.status),
        output: outMod.file ? outMod.file.fsName : ''
      };
    }

    if (action === 'configure') {
      var idx = Number(opts.itemIndex || 1);
      if (idx < 1 || idx > rq.numItems) throw new Error('render queue item out of range: ' + idx);
      var target = rq.item(idx);
      if (typeof opts.render === 'boolean') target.render = opts.render;
      if (opts.rsTemplate) target.applyTemplate(String(opts.rsTemplate));
      if (typeof opts.skipExistingFiles === 'boolean') target.skipExistingFiles = opts.skipExistingFiles;
      var mod = target.outputModule(1);
      if (opts.omTemplate) mod.applyTemplate(String(opts.omTemplate));
      if (opts.output) {
        var oFile = new File(DSH.fsPath(opts.output));
        DSH.ensureFolder(oFile.parent.fsName);
        mod.file = oFile;
      }
      return { index: target.index, comp: target.comp ? target.comp.name : '', status: rqStatusName(target.status), render: target.render };
    }

    if (action === 'remove') {
      if (opts.itemIndex !== undefined) {
        var rIdx = Number(opts.itemIndex);
        if (rIdx >= 1 && rIdx <= rq.numItems) rq.item(rIdx).remove();
      } else {
        while (rq.numItems > 0) rq.item(rq.numItems).remove();
      }
      return { remaining: rq.numItems };
    }

    if (action === 'render_in_ae') {
      rq.render();
      return { ok: true, count: rq.numItems };
    }

    throw new Error('unknown ae_render_queue action: ' + action);
  }

  /* ---------------------------------------------- headless-safe JSON recipe */

  function serializeVal(v) {
    if (v instanceof Array) {
      var a = [];
      for (var i = 0; i < v.length; i++) a.push(v[i]);
      return a;
    }
    return v;
  }

  function recipeOp(payload) {
    var opts = payload || {};
    var action = String(opts.action || 'extract').toLowerCase();
    var comp = resolveComp(opts);
    var layer = resolveLayer(opts);

    if (action === 'extract') {
      var effectsOut = [];
      var parade = layer.property('ADBE Effect Parade');
      for (var i = 1; parade && i <= parade.numProperties; i++) {
        var fx = parade.property(i);
        var params = [];
        for (var j = 1; j <= fx.numProperties; j++) {
          var p = fx.property(j);
          if (!p) continue;
          try {
            if (p.propertyValueType === PropertyValueType.CUSTOM_VALUE || p.propertyValueType === PropertyValueType.NO_VALUE) continue;
            var rec = { matchName: p.matchName, name: p.name };
            if (p.numKeys > 0) {
              rec.keys = [];
              for (var k = 1; k <= p.numKeys; k++) {
                rec.keys.push({ time: p.keyTime(k), value: serializeVal(p.keyValue(k)) });
              }
            } else {
              rec.value = serializeVal(p.value);
            }
            if (p.expressionEnabled && p.expression) rec.expression = p.expression;
            params.push(rec);
          } catch (ep) {}
        }
        effectsOut.push({ name: fx.name, matchName: fx.matchName, enabled: !!fx.enabled, params: params });
      }
      return {
        schema: 'dsh-ae-recipe/v1',
        sourceLayer: layer.name,
        comp: comp.name,
        effects: effectsOut
      };
    }

    if (action === 'apply') {
      var recipe = opts.recipe;
      if (!recipe || !isArr(recipe.effects)) throw new Error('recipe.effects array is required');
      var fxParade = layer.property('ADBE Effect Parade');
      var appliedEffects = [];
      for (var ei = 0; ei < recipe.effects.length; ei++) {
        var ef = recipe.effects[ei];
        var fxNode = fxParade.addProperty(ef.matchName || ef.name);
        if (ef.name) try { fxNode.name = ef.name; } catch (en) {}
        if (ef.enabled === false) try { fxNode.enabled = false; } catch (ee) {}
        var pCount = 0;
        if (isArr(ef.params)) {
          for (var pi = 0; pi < ef.params.length; pi++) {
            var ps = ef.params[pi];
            var targetProp = null;
            try { targetProp = fxNode.property(ps.matchName); } catch (e0) {}
            if (!targetProp) continue;
            try {
              if (isArr(ps.keys) && ps.keys.length > 0) {
                for (var ki = 0; ki < ps.keys.length; ki++) {
                  targetProp.setValueAtTime(ps.keys[ki].time, ps.keys[ki].value);
                }
              } else if (ps.value !== undefined) {
                targetProp.setValue(ps.value);
              }
              if (ps.expression) {
                targetProp.expression = String(ps.expression);
                targetProp.expressionEnabled = true;
              }
              pCount++;
            } catch (ep1) {}
          }
        }
        appliedEffects.push({ matchName: fxNode.matchName, name: fxNode.name, appliedParams: pCount });
      }
      return { layer: layer.name, applied: appliedEffects };
    }

    throw new Error('unknown recipeOp action: ' + action);
  }

  return {
    projectOp: projectOp,
    compOp: compOp,
    layerOp: layerOp,
    fontsOp: fontsOp,
    rqOp: rqOp,
    recipeOp: recipeOp
  };
})(DSH, typeof DSH_PRO !== 'undefined' ? DSH_PRO : null);

DSH_DOMAIN;
