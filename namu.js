var Namu = {
  RECORDS_KEY: 'namu_records',
  PROFILE_KEY: 'namu_profile',
  TREE_KEY: 'namu_tree_settings',
  LOGO_COLOR: '#69936B',

  _cloud: {
    enabled: false,
    records: [],
    profile: null,
    tree: {}
  },

  _useCloud: function() {
    return this._cloud.enabled;
  },

  renderLogoHtml: function(size) {
    var c = this.LOGO_COLOR;
    var s = size || 52;
    return '<svg class="namu-logo-mark" viewBox="0 0 52 52" width="' + s + '" height="' + s + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<g fill="' + c + '">' +
      '<circle cx="18" cy="18" r="13"/>' +
      '<circle cx="34" cy="18" r="13"/>' +
      '<circle cx="18" cy="34" r="13"/>' +
      '<circle cx="34" cy="34" r="13"/>' +
      '</g></svg>';
  },

  EMOTIONS: [
    { emoji: '😊', label: '기쁨' },
    { emoji: '😢', label: '슬픔' },
    { emoji: '😠', label: '화남' },
    { emoji: '😌', label: '평온' },
    { emoji: '🥰', label: '설렘' }
  ],

  STAR_COLORS: [
    { name: '노랑', fill: '#FFF9C4', stroke: '#F0E6A8' },
    { name: '핑크', fill: '#FFD6E0', stroke: '#FFB6C1' },
    { name: '하늘', fill: '#D4EDFC', stroke: '#A8D8EA' },
    { name: '라벤더', fill: '#E8D4F0', stroke: '#D4B8E0' },
    { name: '흰색', fill: '#FFFFFF', stroke: '#E8E8E8' }
  ],

  TREE_SHAPES: ['round', 'single', 'triangle', 'pine'],

  TREE: {
    viewW: 180,
    viewH: 268,
    centerX: 90,
    trunkW: 22,
    trunkH: 44,
    trunkRx: 8,
    foliageBase: 204,
    trunkOverlap: 12,
    color: '#729B79',
    trunkColor: '#62534C'
  },

  FOLIAGE_BOUNDS: {
    round: { minX: 36, maxX: 144, minY: 28, maxY: 194 },
    single: { minX: 42, maxX: 138, minY: 26, maxY: 196 },
    triangle: { minX: 34, maxX: 146, minY: 28, maxY: 194 },
    pine: { minX: 24, maxX: 156, minY: 30, maxY: 190 }
  },

  getFoliageScale: function(recordCount) {
    var tiers = Math.floor(recordCount / 4);
    return Math.min(1.52, 1 + tiers * 0.12);
  },

  foliageTransform: function(scale) {
    var cx = this.TREE.centerX;
    var cy = this.TREE.foliageBase;
    return 'translate(' + cx + ' ' + cy + ') scale(' + scale + ') translate(' + (-cx) + ' ' + (-cy) + ')';
  },

  getScaledFoliageBounds: function(shape, scale) {
    scale = scale || 1;
    var b = this.FOLIAGE_BOUNDS[shape] || this.FOLIAGE_BOUNDS.round;
    var cx = this.TREE.centerX;
    var cy = this.TREE.foliageBase;
    return {
      minX: cx + (b.minX - cx) * scale,
      maxX: cx + (b.maxX - cx) * scale,
      minY: cy + (b.minY - cy) * scale,
      maxY: cy + (b.maxY - cy) * scale
    };
  },

  getTrunkGeom: function() {
    var t = this.TREE;
    var trunkY = t.foliageBase - t.trunkOverlap;
    return {
      x: t.centerX - t.trunkW / 2,
      y: trunkY,
      w: t.trunkW,
      h: t.trunkH,
      rx: t.trunkRx
    };
  },

  sketchPineTier: function(apexY, baseY, halfW) {
    var cx = 90;
    var w = halfW;
    var h = baseY - apexY;
    return 'M' + cx + ' ' + (apexY + 10) +
      ' C' + (cx + w * 0.32) + ' ' + (apexY + h * 0.18) + ' ' + (cx + w) + ' ' + (baseY - h * 0.22) + ' ' + (cx + w) + ' ' + baseY +
      ' C' + (cx + w * 0.55) + ' ' + baseY + ' ' + (cx - w * 0.55) + ' ' + baseY + ' ' + (cx - w) + ' ' + baseY +
      ' C' + (cx - w) + ' ' + (baseY - h * 0.22) + ' ' + (cx - w * 0.32) + ' ' + (apexY + h * 0.18) + ' ' + cx + ' ' + (apexY + 10) +
      ' Z';
  },

  sketchRoundFoliage: function() {
    return 'M90 32' +
      ' C110 28 130 50 136 80' +
      ' C142 110 140 142 130 168' +
      ' C122 190 108 202 90 204' +
      ' C72 202 58 190 50 168' +
      ' C40 142 38 110 44 80' +
      ' C50 50 70 28 90 32' +
      ' Z';
  },

  sketchTallFoliage: function() {
    return 'M90 28' +
      ' C104 28 116 50 120 86' +
      ' C124 122 122 158 116 184' +
      ' C112 198 102 204 90 204' +
      ' C78 204 68 198 64 184' +
      ' C58 158 56 122 60 86' +
      ' C64 50 76 28 90 28' +
      ' Z';
  },

  sketchTriangleFoliage: function() {
    return 'M90 30' +
      ' C100 28 114 50 122 86' +
      ' C130 122 134 158 130 188' +
      ' C128 200 118 204 90 204' +
      ' C62 204 52 200 50 188' +
      ' C46 158 50 122 58 86' +
      ' C66 50 80 28 90 30' +
      ' Z';
  },

  sketchPineFoliage: function(color) {
    return '<g fill="' + color + '">' +
      '<path d="' + this.sketchPineTier(26, 108, 36) + '"/>' +
      '<path d="' + this.sketchPineTier(70, 162, 52) + '"/>' +
      '<path d="' + this.sketchPineTier(114, 204, 66) + '"/>' +
      '</g>';
  },

  renderTrunk: function() {
    var g = this.getTrunkGeom();
    return '<rect x="' + g.x + '" y="' + g.y + '" width="' + g.w + '" height="' + g.h + '" rx="' + g.rx + '" fill="' + this.TREE.trunkColor + '"/>';
  },

  renderTreeSvg: function(shape, foliageScale) {
    var t = this.TREE;
    var c = t.color;
    var scale = foliageScale || 1;
    var trunk = this.renderTrunk();
    var inner = '';

    if (shape === 'single') {
      inner = '<path fill="' + c + '" d="' + this.sketchTallFoliage() + '"/>';
    } else if (shape === 'triangle') {
      inner = '<path fill="' + c + '" d="' + this.sketchTriangleFoliage() + '"/>';
    } else if (shape === 'pine') {
      inner = this.sketchPineFoliage(c);
    } else {
      inner = '<path fill="' + c + '" d="' + this.sketchRoundFoliage() + '"/>';
    }

    var foliage = '<g transform="' + this.foliageTransform(scale) + '">' + inner + '</g>';

    return '<svg viewBox="0 0 ' + t.viewW + ' ' + t.viewH + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      trunk + foliage + '</svg>';
  },

  getRecords: function() {
    if (this._useCloud()) return this._cloud.records.slice();
    try {
      return JSON.parse(localStorage.getItem(this.RECORDS_KEY)) || [];
    } catch (e) {
      return [];
    }
  },

  saveRecords: function(records) {
    if (this._useCloud()) {
      this._cloud.records = records.slice();
      return;
    }
    localStorage.setItem(this.RECORDS_KEY, JSON.stringify(records));
  },

  addRecord: function(record) {
    var records = this.getRecords();
    records.unshift(record);
    this.saveRecords(records);
    if (this._useCloud() && typeof NamuFirebase !== 'undefined') {
      NamuFirebase.saveRecord(record);
    }
  },

  updateRecord: function(id, data) {
    var records = this.getRecords();
    for (var i = 0; i < records.length; i++) {
      if (records[i].id === id) {
        records[i] = Object.assign({}, records[i], data);
        this.saveRecords(records);
        if (this._useCloud() && typeof NamuFirebase !== 'undefined') {
          NamuFirebase.saveRecord(records[i]);
        }
        return;
      }
    }
  },

  deleteRecord: function(id) {
    var records = this.getRecords().filter(function(r) {
      return r.id !== id;
    });
    this.saveRecords(records);
    if (this._useCloud() && typeof NamuFirebase !== 'undefined') {
      NamuFirebase.deleteRecordDoc(id);
    }
  },

  getRecord: function(id) {
    var records = this.getRecords();
    for (var i = 0; i < records.length; i++) {
      if (records[i].id === id) return records[i];
    }
    return null;
  },

  getRecordsByMonth: function(year, month) {
    return this.getRecords().filter(function(r) {
      var d = new Date(r.createdAt);
      return d.getFullYear() === year && d.getMonth() === month;
    });
  },

  countByMonth: function(year, month) {
    return this.getRecordsByMonth(year, month).length;
  },

  getProfile: function() {
    if (this._useCloud()) {
      return Object.assign({
        name: '나무',
        bio: '나를 한줄로 정의 한다면?',
        avatar: null
      }, this._cloud.profile);
    }
    try {
      return JSON.parse(localStorage.getItem(this.PROFILE_KEY)) || {
        name: '김땡땡',
        bio: '나를 한줄로 정의 한다면?',
        avatar: null
      };
    } catch (e) {
      return { name: '김땡땡', bio: '나를 한줄로 정의 한다면?', avatar: null };
    }
  },

  saveProfile: function(profile) {
    if (this._useCloud()) {
      this._cloud.profile = Object.assign({}, profile);
      if (typeof NamuFirebase !== 'undefined') NamuFirebase.persistProfile(this._cloud.profile);
      return;
    }
    localStorage.setItem(this.PROFILE_KEY, JSON.stringify(profile));
  },

  monthKey: function(year, month) {
    return year + '-' + month;
  },

  getAllTreeSettings: function() {
    if (this._useCloud()) return Object.assign({}, this._cloud.tree);
    try {
      return JSON.parse(localStorage.getItem(this.TREE_KEY)) || {};
    } catch (e) {
      return {};
    }
  },

  getTreeSettings: function(year, month) {
    var all = this.getAllTreeSettings();
    var key = this.monthKey(year, month);
    var settings = all[key] || { shape: 'round', starColor: 0 };
    if (settings.shape === 'circle') settings.shape = 'round';
    return settings;
  },

  saveTreeSettings: function(year, month, settings) {
    var all = this.getAllTreeSettings();
    all[this.monthKey(year, month)] = settings;
    if (this._useCloud()) {
      this._cloud.tree = all;
      if (typeof NamuFirebase !== 'undefined') NamuFirebase.persistTree(all);
      return;
    }
    localStorage.setItem(this.TREE_KEY, JSON.stringify(all));
  },

  randomStarMeta: function(shape, foliageScale) {
    var nx = Math.random();
    var ny = Math.random();
    var pos = this.normToStarPos(nx, ny, shape, foliageScale || 1);
    return {
      starNormX: +nx.toFixed(3),
      starNormY: +ny.toFixed(3),
      starSize: +(0.5 + Math.random() * 0.55).toFixed(2),
      starTop: pos.top,
      starLeft: pos.left
    };
  },

  normToStarPos: function(nx, ny, shape, scale) {
    var b = this.getScaledFoliageBounds(shape, scale);
    var vw = this.TREE.viewW;
    var vh = this.TREE.viewH;
    var x = b.minX + nx * (b.maxX - b.minX);
    var y = b.minY + ny * (b.maxY - b.minY);
    return {
      top: +(y / vh * 100).toFixed(1) + '%',
      left: +(x / vw * 100).toFixed(1) + '%'
    };
  },

  starPosFromRecord: function(record, shape, scale) {
    if (record.starNormX != null && record.starNormY != null) {
      return this.normToStarPos(record.starNormX, record.starNormY, shape, scale);
    }
    return this.clampStarPosition(record.starTop, record.starLeft, shape, scale);
  },

  clampStarPosition: function(topPct, leftPct, shape, scale) {
    var b = this.getScaledFoliageBounds(shape, scale || 1);
    var vw = this.TREE.viewW;
    var vh = this.TREE.viewH;
    var top = parseFloat(topPct);
    var left = parseFloat(leftPct);
    if (isNaN(top)) top = (b.minY + b.maxY) / 2 / vh * 100;
    if (isNaN(left)) left = (b.minX + b.maxX) / 2 / vw * 100;
    return {
      top: Math.max(b.minY / vh * 100, Math.min(b.maxY / vh * 100, top)).toFixed(1) + '%',
      left: Math.max(b.minX / vw * 100, Math.min(b.maxX / vw * 100, left)).toFixed(1) + '%'
    };
  },

  starSvg: function(colorIndex) {
    var c = this.STAR_COLORS[colorIndex] || this.STAR_COLORS[0];
    return '<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.9L22 10.5l-5.5 4.8L18.5 22 12 18.1 5.5 22l2-6.7L2 10.5l7.1-1.6L12 2z" fill="' + c.fill + '" stroke="' + c.stroke + '" stroke-width="0.5"/></svg>';
  },

  getEmotionLabel: function(emoji) {
    for (var i = 0; i < this.EMOTIONS.length; i++) {
      if (this.EMOTIONS[i].emoji === emoji) return this.EMOTIONS[i].label;
    }
    return '';
  },


  formatDate: function(iso) {
    var d = new Date(iso);
    return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate();
  },

  formatTime: function(iso) {
    var d = new Date(iso);
    var h = d.getHours();
    var m = d.getMinutes();
    var ampm = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    return h + ':' + (m < 10 ? '0' : '') + m + ' ' + ampm;
  },

  formatShortDate: function(iso) {
    var d = new Date(iso);
    return (d.getMonth() + 1) + '.' + d.getDate();
  }
};
