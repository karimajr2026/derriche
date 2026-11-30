/*
 * dp-runtime.js — petit moteur d'affichage des maquettes Derriche Promotion.
 *
 * Chaque page contient :
 *   - un modèle HTML dans <script type="text/x-dp-template"> avec des trous {{ chemin }},
 *     des boucles <sc-for list="{{ liste }}" as="x"> et des conditions <sc-if value="{{ cond }}">,
 *   - une logique dans <script type="text/x-dc" data-dc-script> qui définit
 *     `class Component extends DCLogic` et sa méthode renderVals().
 * À chaque setState, la page est entièrement redessinée à partir du modèle.
 */
(function () {
  'use strict';

  var VOID = { area: 1, base: 1, br: 1, col: 1, embed: 1, hr: 1, img: 1, input: 1, link: 1, meta: 1, source: 1, track: 1, wbr: 1 };
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var SVG_TAGS = { svg: 1, path: 1, ellipse: 1, rect: 1, circle: 1, line: 1, polyline: 1, polygon: 1, g: 1 };

  // ---------- 1. Lecture du modèle en arbre ----------
  function decodeEntities(s) {
    if (s.indexOf('&') < 0) return s;
    var t = document.createElement('textarea');
    t.innerHTML = s;
    return t.value;
  }

  function parse(src) {
    var root = { tag: '#root', attrs: [], children: [] };
    var stack = [root];
    var i = 0;
    var tagRe = /<\/?([a-zA-Z][\w-]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/y;
    var attrRe = /([^\s=>\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
    while (i < src.length) {
      var lt = src.indexOf('<', i);
      if (lt < 0) lt = src.length;
      if (lt > i) stack[stack.length - 1].children.push({ text: decodeEntities(src.slice(i, lt)) });
      if (lt >= src.length) break;
      if (src.startsWith('<!--', lt)) {
        var end = src.indexOf('-->', lt);
        i = end < 0 ? src.length : end + 3;
        continue;
      }
      tagRe.lastIndex = lt;
      var m = tagRe.exec(src);
      if (!m) {
        stack[stack.length - 1].children.push({ text: '<' });
        i = lt + 1;
        continue;
      }
      i = tagRe.lastIndex;
      var name = m[1].toLowerCase();
      if (m[0].charAt(1) === '/') {
        for (var k = stack.length - 1; k > 0; k--) {
          if (stack[k].tag === name) { stack.length = k; break; }
        }
        continue;
      }
      var attrs = [];
      var am;
      attrRe.lastIndex = 0;
      while ((am = attrRe.exec(m[2])) !== null) {
        var v = am[2] !== undefined ? am[2] : am[3] !== undefined ? am[3] : am[4] !== undefined ? am[4] : '';
        attrs.push([am[1], decodeEntities(v)]);
      }
      var node = { tag: name, attrs: attrs, children: [] };
      stack[stack.length - 1].children.push(node);
      if (!VOID[name] && !m[3]) {
        if (name === 'style') {
          var close = src.indexOf('</style>', i);
          node.children.push({ text: src.slice(i, close) });
          i = close + 8;
        } else {
          stack.push(node);
        }
      }
    }
    return root;
  }

  // ---------- 2. Résolution des trous {{ chemin }} ----------
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  var ONLY_HOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;

  function lookup(path, scope) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var parts = path.split('.');
    var cur = scope;
    for (var p = 0; p < parts.length; p++) {
      if (cur === null || cur === undefined) return undefined;
      cur = cur[parts[p]];
    }
    return cur;
  }

  function interp(str, scope) {
    return str.replace(HOLE, function (_, path) {
      var v = lookup(path, scope);
      return v === undefined || v === null ? '' : String(v);
    });
  }

  function value(str, scope) {
    var m = ONLY_HOLE.exec(str);
    return m ? lookup(m[1], scope) : interp(str, scope);
  }

  function getAttr(node, name) {
    for (var a = 0; a < node.attrs.length; a++) if (node.attrs[a][0] === name) return node.attrs[a][1];
    return undefined;
  }

  // ---------- 3. Construction du DOM ----------
  function build(node, scope, parent, inSvg) {
    if (node.text !== undefined) {
      parent.appendChild(document.createTextNode(interp(node.text, scope)));
      return;
    }
    var tag = node.tag;
    if (tag === 'sc-if') {
      if (value(getAttr(node, 'value') || '', scope)) node.children.forEach(function (c) { build(c, scope, parent, inSvg); });
      return;
    }
    if (tag === 'sc-for') {
      var list = value(getAttr(node, 'list') || '', scope) || [];
      var as = getAttr(node, 'as') || 'item';
      list.forEach(function (item, idx) {
        var child = Object.create(scope);
        child[as] = item;
        child.$index = idx;
        node.children.forEach(function (c) { build(c, child, parent, inSvg); });
      });
      return;
    }
    var svg = inSvg || !!SVG_TAGS[tag];
    var el = svg ? document.createElementNS(SVG_NS, tag) : document.createElement(tag);
    node.attrs.forEach(function (pair) {
      var name = pair[0];
      var raw = pair[1];
      if (/^hint-/.test(name)) return;
      if (/^on[A-Z]/.test(name)) {
        var fn = value(raw, scope);
        if (typeof fn === 'function') el.addEventListener(name.slice(2).toLowerCase(), fn);
        return;
      }
      var v = value(raw, scope);
      if (name === 'checked' || name === 'value' && !svg) {
        if (name === 'checked') el.checked = !!v;
        else el.setAttribute('value', v === undefined || v === null ? '' : String(v));
        return;
      }
      if (v === undefined || v === null || v === false) return;
      el.setAttribute(name, String(v));
    });
    node.children.forEach(function (c) { build(c, scope, el, svg); });
    parent.appendChild(el);
  }

  // ---------- 4. Composant et rendu ----------
  function DCLogic(props) {
    this.props = props || {};
    this.state = {};
  }
  DCLogic.prototype.setState = function (patch) {
    var p = typeof patch === 'function' ? patch(this.state) : patch;
    this.state = Object.assign({}, this.state, p);
    if (this.__render) this.__render();
  };
  DCLogic.prototype.forceUpdate = function () { if (this.__render) this.__render(); };

  function start() {
    var tplEl = document.querySelector('script[type="text/x-dp-template"]');
    var logicEl = document.querySelector('script[data-dc-script]');
    var mount = document.getElementById('app');
    if (!tplEl || !mount) return;
    var tree = parse(tplEl.textContent);

    // <helmet> : polices et styles vont dans <head>, une seule fois
    tree.children = tree.children.filter(function (c) {
      if (c.tag !== 'helmet') return true;
      c.children.forEach(function (h) { if (h.tag) build(h, {}, document.head, false); });
      return false;
    });

    var Component = logicEl
      ? new Function('DCLogic', logicEl.textContent + '\n;return Component;')(DCLogic)
      : function () { DCLogic.call(this); this.renderVals = function () { return {}; }; };
    var comp = new Component({});
    comp.__render = function () {
      var y = window.scrollY;
      var vals = comp.renderVals() || {};
      var frag = document.createDocumentFragment();
      tree.children.forEach(function (c) { build(c, vals, frag, false); });
      mount.replaceChildren(frag);
      window.scrollTo(0, y);
    };
    comp.__render();
    if (typeof comp.componentDidMount === 'function') comp.componentDidMount();
    if (location.hash) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
