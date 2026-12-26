// node_modules/@lit/reactive-element/css-tag.js
/**
* @license
* Copyright 2019 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
var e = globalThis, t = e.ShadowRoot && (e.ShadyCSS === void 0 || e.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, n = Symbol(), r = /* @__PURE__ */ new WeakMap(), i = class {
	constructor(e, t, r) {
		if (this._$cssResult$ = !0, r !== n) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
		this.cssText = e, this.t = t;
	}
	get styleSheet() {
		let e = this.o, n = this.t;
		if (t && e === void 0) {
			let t = n !== void 0 && n.length === 1;
			t && (e = r.get(n)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), t && r.set(n, e));
		}
		return e;
	}
	toString() {
		return this.cssText;
	}
}, a = (e) => new i(typeof e == "string" ? e : e + "", void 0, n), o = (e, ...t) => new i(e.length === 1 ? e[0] : t.reduce((t, n, r) => t + ((e) => {
	if (!0 === e._$cssResult$) return e.cssText;
	if (typeof e == "number") return e;
	throw Error("Value passed to 'css' function must be a 'css' function result: " + e + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
})(n) + e[r + 1], e[0]), e, n), s = (n, r) => {
	if (t) n.adoptedStyleSheets = r.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
	else for (let t of r) {
		let r = document.createElement("style"), i = e.litNonce;
		i !== void 0 && r.setAttribute("nonce", i), r.textContent = t.cssText, n.appendChild(r);
	}
}, c = t ? (e) => e : (e) => e instanceof CSSStyleSheet ? ((e) => {
	let t = "";
	for (let n of e.cssRules) t += n.cssText;
	return a(t);
})(e) : e, l, { is: u, defineProperty: d, getOwnPropertyDescriptor: f, getOwnPropertyNames: p, getOwnPropertySymbols: m, getPrototypeOf: h } = Object, g = globalThis, _ = g.trustedTypes, ee = _ ? _.emptyScript : "", v = g.reactiveElementPolyfillSupport, y = (e, t) => e, b = {
	toAttribute(e, t) {
		/**
		* @license
		* Copyright 2017 Google LLC
		* SPDX-License-Identifier: BSD-3-Clause
		*/
		switch (t) {
			case Boolean:
				e = e ? ee : null;
				break;
			case Object:
			case Array: e = e == null ? e : JSON.stringify(e);
		}
		return e;
	},
	fromAttribute(e, t) {
		let n = e;
		switch (t) {
			case Boolean:
				n = e !== null;
				break;
			case Number:
				n = e === null ? null : Number(e);
				break;
			case Object:
			case Array: try {
				n = JSON.parse(e);
			} catch {
				n = null;
			}
		}
		return n;
	}
}, x = (e, t) => !u(e, t), S = {
	attribute: !0,
	type: String,
	converter: b,
	reflect: !1,
	useDefault: !1,
	hasChanged: x
};
(l = Symbol).metadata ?? (l.metadata = Symbol("metadata")), g.litPropertyMetadata ?? (g.litPropertyMetadata = /* @__PURE__ */ new WeakMap());
var C = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ?? (this.l = [])).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = S) {
		if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
			let n = Symbol(), r = this.getPropertyDescriptor(e, n, t);
			r !== void 0 && d(this.prototype, e, r);
		}
	}
	static getPropertyDescriptor(e, t, n) {
		let { get: r, set: i } = f(this.prototype, e) ?? {
			get() {
				return this[t];
			},
			set(e) {
				this[t] = e;
			}
		};
		return {
			get: r,
			set(t) {
				let a = r?.call(this);
				i?.call(this, t), this.requestUpdate(e, a, n);
			},
			configurable: !0,
			enumerable: !0
		};
	}
	static getPropertyOptions(e) {
		return this.elementProperties.get(e) ?? S;
	}
	static _$Ei() {
		if (this.hasOwnProperty(y("elementProperties"))) return;
		let e = h(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(y("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(y("properties"))) {
			let e = this.properties, t = [...p(e), ...m(e)];
			for (let n of t) this.createProperty(n, e[n]);
		}
		let e = this[Symbol.metadata];
		if (e !== null) {
			let t = litPropertyMetadata.get(e);
			if (t !== void 0) for (let [e, n] of t) this.elementProperties.set(e, n);
		}
		this._$Eh = /* @__PURE__ */ new Map();
		for (let [e, t] of this.elementProperties) {
			let n = this._$Eu(e, t);
			n !== void 0 && this._$Eh.set(n, e);
		}
		this.elementStyles = this.finalizeStyles(this.styles);
	}
	static finalizeStyles(e) {
		let t = [];
		if (Array.isArray(e)) {
			let n = new Set(e.flat(1 / 0).reverse());
			for (let e of n) t.unshift(c(e));
		} else e !== void 0 && t.push(c(e));
		return t;
	}
	static _$Eu(e, t) {
		let n = t.attribute;
		return !1 === n ? void 0 : typeof n == "string" ? n : typeof e == "string" ? e.toLowerCase() : void 0;
	}
	constructor() {
		super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
	}
	_$Ev() {
		this._$ES = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((e) => e(this));
	}
	addController(e) {
		(this._$EO ?? (this._$EO = /* @__PURE__ */ new Set())).add(e), this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.();
	}
	removeController(e) {
		this._$EO?.delete(e);
	}
	_$E_() {
		let e = /* @__PURE__ */ new Map(), t = this.constructor.elementProperties;
		for (let n of t.keys()) this.hasOwnProperty(n) && (e.set(n, this[n]), delete this[n]);
		e.size > 0 && (this._$Ep = e);
	}
	createRenderRoot() {
		let e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
		return s(e, this.constructor.elementStyles), e;
	}
	connectedCallback() {
		this.renderRoot ?? (this.renderRoot = this.createRenderRoot()), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
	}
	enableUpdating(e) {}
	disconnectedCallback() {
		this._$EO?.forEach((e) => e.hostDisconnected?.());
	}
	attributeChangedCallback(e, t, n) {
		this._$AK(e, n);
	}
	_$ET(e, t) {
		let n = this.constructor.elementProperties.get(e), r = this.constructor._$Eu(e, n);
		if (r !== void 0 && !0 === n.reflect) {
			let i = (n.converter?.toAttribute === void 0 ? b : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? b : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ?? (n = a.getPropertyOptions(e)), !((n.hasChanged ?? x)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
			this.C(e, t, n);
		}
		!1 === this.isUpdatePending && (this._$ES = this._$EP());
	}
	C(e, t, { useDefault: n, reflect: r, wrapped: i }, a) {
		n && !(this._$Ej ?? (this._$Ej = /* @__PURE__ */ new Map())).has(e) && (this._$Ej.set(e, a ?? t ?? this[e]), !0 !== i || a !== void 0) || (this._$AL.has(e) || (this.hasUpdated || n || (t = void 0), this._$AL.set(e, t)), !0 === r && this._$Em !== e && (this._$Eq ?? (this._$Eq = /* @__PURE__ */ new Set())).add(e));
	}
	async _$EP() {
		this.isUpdatePending = !0;
		try {
			await this._$ES;
		} catch (e) {
			Promise.reject(e);
		}
		let e = this.scheduleUpdate();
		return e != null && await e, !this.isUpdatePending;
	}
	scheduleUpdate() {
		return this.performUpdate();
	}
	performUpdate() {
		if (!this.isUpdatePending) return;
		if (!this.hasUpdated) {
			if (this.renderRoot ?? (this.renderRoot = this.createRenderRoot()), this._$Ep) {
				for (let [e, t] of this._$Ep) this[e] = t;
				this._$Ep = void 0;
			}
			let e = this.constructor.elementProperties;
			if (e.size > 0) for (let [t, n] of e) {
				let { wrapped: e } = n, r = this[t];
				!0 !== e || this._$AL.has(t) || r === void 0 || this.C(t, void 0, n, r);
			}
		}
		let e = !1, t = this._$AL;
		try {
			e = this.shouldUpdate(t), e ? (this.willUpdate(t), this._$EO?.forEach((e) => e.hostUpdate?.()), this.update(t)) : this._$EM();
		} catch (t) {
			throw e = !1, this._$EM(), t;
		}
		e && this._$AE(t);
	}
	willUpdate(e) {}
	_$AE(e) {
		this._$EO?.forEach((e) => e.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
	}
	_$EM() {
		this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
	}
	get updateComplete() {
		return this.getUpdateComplete();
	}
	getUpdateComplete() {
		return this._$ES;
	}
	shouldUpdate(e) {
		return !0;
	}
	update(e) {
		this._$Eq && (this._$Eq = this._$Eq.forEach((e) => this._$ET(e, this[e]))), this._$EM();
	}
	updated(e) {}
	firstUpdated(e) {}
};
C.elementStyles = [], C.shadowRootOptions = { mode: "open" }, C[y("elementProperties")] = /* @__PURE__ */ new Map(), C[y("finalized")] = /* @__PURE__ */ new Map(), v?.({ ReactiveElement: C }), (g.reactiveElementVersions ?? (g.reactiveElementVersions = [])).push("2.1.2");
// node_modules/lit-html/lit-html.js
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
var w = globalThis, T = (e) => e, E = w.trustedTypes, te = E ? E.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, ne = "$lit$", D = `lit$${Math.random().toFixed(9).slice(2)}$`, re = "?" + D, ie = `<${re}>`, O = document, k = () => O.createComment(""), A = (e) => e === null || typeof e != "object" && typeof e != "function", ae = Array.isArray, oe = (e) => ae(e) || typeof e?.[Symbol.iterator] == "function", se = "[ 	\n\f\r]", ce = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, le = /-->/g, ue = />/g, j = RegExp(`>|${se}(?:([^\\s"'>=/]+)(${se}*=${se}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), de = /'/g, fe = /"/g, pe = /^(?:script|style|textarea|title)$/i, M = ((e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}))(1), N = Symbol.for("lit-noChange"), P = Symbol.for("lit-nothing"), me = /* @__PURE__ */ new WeakMap(), F = O.createTreeWalker(O, 129);
function he(e, t) {
	if (!ae(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return te === void 0 ? t : te.createHTML(t);
}
var ge = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = ce;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === ce ? c[1] === "!--" ? o = le : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = j) : (pe.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = j) : o = ue : o === j ? c[0] === ">" ? (o = i ?? ce, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? j : c[3] === "\"" ? fe : de) : o === fe || o === de ? o = j : o === le || o === ue ? o = ce : (o = j, i = void 0);
		let d = o === j && e[t + 1].startsWith("/>") ? " " : "";
		a += o === ce ? n + ie : l >= 0 ? (r.push(s), n.slice(0, l) + ne + n.slice(l) + D + d) : n + D + (l === -2 ? t : d);
	}
	return [he(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, _e = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = ge(t, n);
		if (this.el = e.createElement(l, r), F.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = F.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(ne)) {
					let t = u[o++], n = i.getAttribute(e).split(D), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? xe : r[1] === "?" ? Se : r[1] === "@" ? Ce : be
					}), i.removeAttribute(e);
				} else e.startsWith(D) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (pe.test(i.tagName)) {
					let e = i.textContent.split(D), t = e.length - 1;
					if (t > 0) {
						i.textContent = E ? E.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], k()), F.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], k());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === re) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(D, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += D.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = O.createElement("template");
		return n.innerHTML = e, n;
	}
};
function I(e, t, n = e, r) {
	if (t === N) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = A(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ?? (n._$Co = []))[r] = i), i !== void 0 && (t = I(e, i._$AS(e, t.values), i, r)), t;
}
var ve = class {
	constructor(e, t) {
		this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = t;
	}
	get parentNode() {
		return this._$AM.parentNode;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	u(e) {
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? O).importNode(t, !0);
		F.currentNode = r;
		let i = F.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new ye(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new we(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = F.nextNode(), a++);
		}
		return F.currentNode = O, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, ye = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = P, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
	}
	get parentNode() {
		let e = this._$AA.parentNode, t = this._$AM;
		return t !== void 0 && e?.nodeType === 11 && (e = t.parentNode), e;
	}
	get startNode() {
		return this._$AA;
	}
	get endNode() {
		return this._$AB;
	}
	_$AI(e, t = this) {
		e = I(this, e, t), A(e) ? e === P || e == null || e === "" ? (this._$AH !== P && this._$AR(), this._$AH = P) : e !== this._$AH && e !== N && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? oe(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== P && A(this._$AH) ? this._$AA.nextSibling.data = e : this.T(O.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = _e.createElement(he(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new ve(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = me.get(e.strings);
		return t === void 0 && me.set(e.strings, t = new _e(e)), t;
	}
	k(t) {
		ae(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(k()), this.O(k()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = T(e).nextSibling;
			T(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, be = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = P, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = P;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = I(this, e, t, 0), a = !A(e) || e !== this._$AH && e !== N, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = I(this, r[n + o], t, o), s === N && (s = this._$AH[o]), a || (a = !A(s) || s !== this._$AH[o]), s === P ? e = P : e !== P && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === P ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, xe = class extends be {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === P ? void 0 : e;
	}
}, Se = class extends be {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== P);
	}
}, Ce = class extends be {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = I(this, e, t, 0) ?? P) === N) return;
		let n = this._$AH, r = e === P && n !== P || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== P && (n === P || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, we = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		I(this, e);
	}
};
(0, w.litHtmlPolyfillSupport)?.(_e, ye), (w.litHtmlVersions ?? (w.litHtmlVersions = [])).push("3.3.3");
var Te = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new ye(t.insertBefore(k(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, Ee = globalThis, L = class extends C {
	constructor() {
		/**
		* @license
		* Copyright 2017 Google LLC
		* SPDX-License-Identifier: BSD-3-Clause
		*/
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		var e;
		let t = super.createRenderRoot();
		return (e = this.renderOptions).renderBefore ?? (e.renderBefore = t.firstChild), t;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Te(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return N;
	}
};
L._$litElement$ = !0, L.finalized = !0, Ee.litElementHydrateSupport?.({ LitElement: L }), (0, Ee.litElementPolyfillSupport)?.({ LitElement: L }), (Ee.litElementVersions ?? (Ee.litElementVersions = [])).push("4.2.2");
// node_modules/@lit/reactive-element/decorators/property.js
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/ var De = {
	attribute: !0,
	type: String,
	converter: b,
	reflect: !1,
	hasChanged: x
}, Oe = (e = De, t, n) => {
	let { kind: r, metadata: i } = n, a = globalThis.litPropertyMetadata.get(i);
	if (a === void 0 && globalThis.litPropertyMetadata.set(i, a = /* @__PURE__ */ new Map()), r === "setter" && ((e = Object.create(e)).wrapped = !0), a.set(n.name, e), r === "accessor") {
		let { name: r } = n;
		return {
			set(n) {
				let i = t.get.call(this);
				t.set.call(this, n), this.requestUpdate(r, i, e, !0, n);
			},
			init(t) {
				return t !== void 0 && this.C(r, void 0, e, t), t;
			}
		};
	}
	if (r === "setter") {
		let { name: r } = n;
		return function(n) {
			let i = this[r];
			t.call(this, n), this.requestUpdate(r, i, e, !0, n);
		};
	}
	throw Error("Unsupported decorator location: " + r);
};
function R(e) {
	return (t, n) => typeof n == "object" ? Oe(e, t, n) : ((e, t, n) => {
		let r = t.hasOwnProperty(n);
		return t.constructor.createProperty(n, e), r ? Object.getOwnPropertyDescriptor(t, n) : void 0;
	})(e, t, n);
}
// node_modules/@lit/reactive-element/decorators/state.js
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/ function ke(e) {
	return R({
		...e,
		state: !0,
		attribute: !1
	});
}
// src/translations/de.ts
var Ae = {
	"format.percent": "{value} %",
	"format.recorded_date_time": "{datetime} (UTC{offset})",
	"common.cancel": "Abbrechen",
	"common.not_specified": "Nicht angegeben",
	"common.not_supplied": "Nicht angegeben",
	"common.no_species_selected": "Keine Art ausgewählt",
	"common.continue_manually": "Manuell fortfahren",
	"panel.admin_required": "Smart Plants erfordert ein Administratorkonto.",
	"panel.menu": "Menü",
	"panel.bell_one": "Benachrichtigungen, {count} eingerichtet",
	"panel.bell_other": "Benachrichtigungen, {count} eingerichtet",
	"panel.sidebar": "Seitenleiste anzeigen",
	"panel.back_to_overview": "Zurück zur Übersicht",
	"panel.add_plant": "Pflanze hinzufügen",
	"panel.registry_unavailable": "Sensoren und Bereiche konnten nicht aus Home Assistant geladen werden. Lade die Seite neu, um es erneut zu versuchen; bis dahin kannst du keine Sensoren oder Bereiche zuweisen.",
	"panel.open_created": "Erstellte Pflanze öffnen",
	"panel.busy": "Speichern oder Vorschau wird geladen …",
	"panel.update_available": "Smart Plants wurde aktualisiert. Lade die Seite neu, um die neue Version zu verwenden.",
	"panel.reload": "Neu laden",
	"api_error.unknown": "Etwas ist schiefgelaufen. Prüfe deine Verbindung und versuche es erneut.",
	"api_error.integration_not_loaded": "Smart Plants läuft nicht. Sieh unter Einstellungen → Geräte & Dienste nach und lade diese Seite dann neu.",
	"api_error.unauthorized": "Nur Administratoren können Smart Plants verwenden.",
	"api_error.not_found": "Diese Pflanze oder Art gibt es nicht mehr. Sie wurde vielleicht an anderer Stelle gelöscht.",
	"api_error.revision_conflict": "Diese Pflanze wurde an anderer Stelle geändert. Sieh dir die aktuellen Werte an und speichere deine Änderungen dann erneut.",
	"api_error.provider_disabled": "OpenPlantBook ist nicht verfügbar. Du kannst ohne fortfahren; bereits übernommene Artdaten bleiben erhalten.",
	"api_error.provider_authentication": "OpenPlantBook hat deine Zugangsdaten nicht akzeptiert. Aktualisiere sie unter Einstellungen → Geräte & Dienste oder fahre ohne Art fort.",
	"api_error.provider_rate_limit": "OpenPlantBook erhält gerade zu viele Anfragen. Versuche es später erneut oder fahre ohne fort.",
	"api_error.provider_timeout": "OpenPlantBook hat zu lange nicht geantwortet. Versuche es später erneut oder fahre ohne fort.",
	"api_error.provider_outage": "OpenPlantBook ist gerade nicht erreichbar. Versuche es später erneut oder fahre ohne fort.",
	"api_error.provider_malformed_response": "OpenPlantBook hat eine Antwort geschickt, die Smart Plants nicht lesen kann. Versuche es später erneut oder fahre ohne fort.",
	"api_error.version_mismatch": "Das Smart-Plants-Panel passt nicht zur installierten Version. Starte Home Assistant neu und lade diese Seite dann neu (leere bei Bedarf den Browser-Cache).",
	"api_error.invalid_response": "Smart Plants hat eine unerwartete Antwort erhalten. Lade die Seite neu und versuche es erneut.",
	"api_error.invalid_format": "Einige Angaben konnten nicht gespeichert werden. Prüfe die Felder und versuche es erneut. Wenn du gerade eine Art auswählst, suche sie erneut.",
	"api_error.invalid_image": "Das Foto konnte nicht gespeichert werden. Fotos müssen JPEG, PNG oder WebP sein, höchstens 5 MiB groß und höchstens 2048 × 2048 Pixel.",
	"api_error.storage_full": "Der Speicher von Smart Plants ist voll, deshalb wurde die Änderung nicht gespeichert. Lösche alte Einträge oder Notizen im Pflegeprotokoll und versuche es erneut.",
	"api_error.pending_operations_full": "Smart Plants hat zu viele unvollständige Änderungen, deshalb wurde die Änderung nicht gespeichert. Starte Home Assistant neu, um sie abzuschließen, und versuche es dann erneut.",
	"api_error.storage_failed": "Smart Plants konnte die Änderung nicht speichern. Es wurde nichts geändert. Prüfe das Home-Assistant-Protokoll und versuche es dann erneut.",
	"api_error.upload_too_large": "Das Foto war größer, als ein Proxy vor Home Assistant erlaubt. Wenn du das NGINX-Add-on nutzt, erhöhe dessen Option Max body size (in MB) und versuche es dann erneut.",
	"api_error.disk_full": "Der Datenträger von Home Assistant ist voll oder schreibgeschützt, deshalb wurde das Foto nicht gespeichert. Gib Speicherplatz frei und versuche es dann erneut.",
	"error.disconnected": "Verbindung getrennt. Lokale Änderungen und Wiederholungen beim Erstellen bleiben erhalten. Stelle die Verbindung vor dem Speichern wieder her.",
	"error.registry_updates": "Registrierungsaktualisierungen nicht verfügbar; stelle die Verbindung wieder her, um native Änderungen erneut zu laden.",
	"error.area_reconnect": "Stelle die Verbindung wieder her, um die aktuellen Home-Assistant-Bereiche zu laden, und wähle dann einen Bereich oder „Kein Bereich“.",
	"error.identity": "Gib einen gültigen Namen und ein gültiges ISO-Datum bzw. eine gültige Uhrzeit für die Anschaffung ein.",
	"error.moisture_reconnect": "Stelle die Verbindung wieder her, um aktuelle Registrierungsdaten zu laden, bevor du Feuchtequellen speicherst.",
	"error.sources_reconnect": "Stelle die Verbindung wieder her, um aktuelle Registrierungsdaten zu laden, bevor du Quellen speicherst.",
	"error.remove_main_sensor": "{name} ist der Hauptsensor. Verwende zuerst einen anderen Sensor als Hauptsensor.",
	"notice.deleted_elsewhere": "Diese Pflanze wurde in einer anderen Sitzung gelöscht.",
	"notice.unreadable_one": "{count} Pflanze kann nicht angezeigt werden, weil das Panel ihre Daten nicht lesen kann. Lade die Seite neu; wenn das nicht hilft, prüfe das Home-Assistant-Protokoll.",
	"notice.unreadable_other": "{count} Pflanzen können nicht angezeigt werden, weil das Panel ihre Daten nicht lesen kann. Lade die Seite neu; wenn das nicht hilft, prüfe das Home-Assistant-Protokoll.",
	"notice.unreadable_open": "Das Panel kann die Daten dieser Pflanze nicht mehr lesen. Lade die Seite neu; wenn das nicht hilft, prüfe das Home-Assistant-Protokoll.",
	"notice.area_changed_retained": "Der Home-Assistant-Bereich wurde von {from} zu {to} geändert. Deine Bereichsauswahl bleibt erhalten; prüfe sie vor dem Speichern.",
	"notice.area_changed_synced": "Der Home-Assistant-Bereich wurde von {from} zu {to} geändert. Die Bereichsauswahl zeigt jetzt den nativen Bereich.",
	"notice.related_failed": "Zugehörige Automatisierungen konnten nicht geladen werden.",
	"notice.saved": "Gespeichert",
	"conflict.heading": "Diese Pflanze wurde an anderer Stelle geändert",
	"conflict.revision": "Speichern ist angehalten, damit nichts überschrieben wird. Deine Änderungen bleiben erhalten.",
	"conflict.roles_changed": "Sensoren oder Warnschwellen wurden geändert.",
	"conflict.winter_changed": "Winterwerte wurden geändert.",
	"conflict.source_overlap": "Du und die andere Änderung habt beide {fields} bearbeitet. Beim Speichern ersetzen deine Werte die jetzt angezeigten.",
	"conflict.retain": "Meine Änderungen behalten",
	"conflict.discard": "Meine Änderungen verwerfen",
	"conflict.reviewed": "Deine Änderungen bleiben erhalten. Prüfe sie und speichere jeden Bereich erneut.",
	"conflict.reviewed_overlap": "Auch an anderer Stelle geändert: {fields}. Beim Speichern werden diese Werte durch deine ersetzt.",
	"conflict.reviewed_species": "Wenn du gerade eine Art auswählst, suche sie erneut.",
	"conflict_field.name": "Name",
	"conflict_field.acquired_at": "Angeschafft",
	"conflict_field.placement": "Standort",
	"conflict_field.watering_detection": "Gießen über den Bodenfeuchtesensor eintragen",
	"conflict_field.category": "Kategorie",
	"conflict_field.tags": "Tags",
	"conflict_field.species": "Art",
	"conflict_field.image": "Foto",
	"conflict_field.lifecycle_state": "Status",
	"conflict_field.roles": "Sensoren",
	"source_field.sources": "Sensoren",
	"source_field.primary_entity_id": "Hauptsensor",
	"source_field.aggregation": "Kombination der Messwerte",
	"source_field.stale_after_seconds": "Zeit bis „Keine Daten“",
	"list.loading": "Pflanzen werden geladen …",
	"list.count_filtered_one": "{shown} von {total} Pflanze",
	"list.count_filtered_other": "{shown} von {total} Pflanzen",
	"detail.not_found": "Pflanze nicht gefunden – sie wurde möglicherweise in einer anderen Sitzung gelöscht.",
	"detail.sections_label": "Pflanzenbereiche",
	"detail.tab_overview": "Übersicht",
	"detail.name": "Name",
	"detail.acquired": "Angeschafft am (optional)",
	"detail.area_review": "Der native Bereich hat sich geändert. Prüfe den aktuellen und den ausgewählten Bereich, bevor du erneut speicherst.",
	"detail.area_reviewed": "Ich habe die Änderung des nativen Bereichs geprüft",
	"detail.area_use_current": "Aktuellen nativen Bereich verwenden",
	"detail.save_area": "Bereich speichern",
	"area.label": "Home-Assistant-Bereich",
	"area.none": "Kein Bereich",
	"area.missing_option": "{area} (Bereich fehlt – wähle vor dem Speichern einen aktuellen Bereich)",
	"editor.current_value": "{value} (aktueller Wert)",
	"placement.label": "Standort",
	"placement.heading": "Standort und Wasser",
	"placement.indoor": "drinnen",
	"placement.greenhouse": "Gewächshaus",
	"placement.shed": "Gartenhaus oder Garage",
	"placement.balcony": "Balkon oder Terrasse",
	"placement.outdoor": "draußen",
	"placement.dormant_storage": "Winterquartier",
	"rain.label": "Kommt Regen hin?",
	"rain.open": "Ja, offen",
	"rain.covered": "Nein, überdacht",
	"rain.unanswered": "Noch nicht angegeben",
	"watering_detection.label": "Gießen erkennen",
	"watering_detection.on": "Springt die Bodenfeuchte hoch, wird Gießen eingetragen.",
	"watering_detection.on_rain": "Springt die Bodenfeuchte hoch, wird Gießen eingetragen. Regen zählt hier auch als Gießen.",
	"watering_detection.on_unknown": "Springt die Bodenfeuchte hoch, wird Gießen eingetragen. Regen könnte hier auch als Gießen zählen.",
	"watering_detection.off": "Gießen wird nicht automatisch eingetragen.",
	"watering_detection.off_rain": "Aus, weil Regen hier als Gießen zählen würde.",
	"watering_detection.off_unanswered": "Aus, bis du angibst, ob Regen hinkommt.",
	"watering_detection.off_no_placement": "Aus, solange kein Standort gewählt ist.",
	"watering_detection.no_sensor": "Braucht einen Bodenfeuchtesensor.",
	"watering_detection.use_default": "Standard für diesen Standort nutzen",
	"exposure.label": "Sonneneinstrahlung",
	"exposure.full_sun": "volle Sonne",
	"exposure.partial_sun": "Halbschatten",
	"exposure.shade": "Schatten",
	"container.label": "Gefäß",
	"container.in_container": "Im Topf",
	"container.in_ground": "Im Boden",
	"taxonomy.category": "Kategorie",
	"taxonomy.tags": "Tags (durch Kommas getrennt)",
	"taxonomy.save": "Kategorie und Tags speichern",
	"species.heading": "Art",
	"species.preview_refresh": "Vorschau der Artaktualisierung",
	"species.provider": "Artanbieter",
	"species.manual": "Manuelle Art",
	"species.common_name": "Deutscher Name",
	"species.scientific_name": "Wissenschaftlicher Name",
	"species.manual_hint": "Lass beide Namen leer, um die Art zu entfernen.",
	"species.save_manual": "Art speichern",
	"species.search": "Art suchen",
	"species.error_query_length": "Suche mit höchstens 100 Zeichen.",
	"species.no_matches": "Keine Treffer.",
	"snapshot.species": "Art",
	"snapshot.provider": "Anbieter",
	"snapshot.reference": "Referenz",
	"snapshot.attribution": "Quellenangabe",
	"snapshot.fetched": "Abgerufen",
	"snapshot.locale": "Sprache",
	"snapshot.status": "Status",
	"snapshot.status_manual": "manuell",
	"snapshot.status_provider": "Anbieter",
	"snapshot.confidence": "Zuverlässigkeit",
	"snapshot.category": "Kategorie",
	"snapshot.imported_defaults": "Importierte Feuchte-Standardwerte",
	"snapshot.default_not_supplied": "Mit — markierte Werte liefert die Art nicht; es gilt der eingebaute Standardwert.",
	"snapshot.imported_ranges": "Importierte Problembereiche",
	"snapshot.temperature_range": "Temperatur {min}–{max} {unit}",
	"snapshot.humidity_range": "Luftfeuchte {min}–{max} %",
	"snapshot.temperature_range_not_applied": "Der Temperaturbereich wird nicht verwendet: Er passt nicht zu den eigenen Temperaturwerten dieser Pflanze oder ist zu schmal. Temperaturstress behält die eingebauten Werte.",
	"snapshot.humidity_range_not_applied": "Der Bereich der Luftfeuchte wird nicht verwendet: Er passt nicht zu den eigenen Luftfeuchtewerten dieser Pflanze oder ist zu schmal. Luftfeuchtestress behält die eingebauten Werte.",
	"snapshot.care_notes": "Pflegehinweise",
	"snapshot.source_details": "Quellendetails",
	"snapshot.field_attribution": "Quellenangabe je Feld",
	"snapshot.proposed_changes": "Vorgeschlagene Änderungen",
	"snapshot.preview_read_only": "Die Vorschau ist schreibgeschützt. Lokale Überschreibungen bleiben erhalten. Es werden keine externen Bilder geladen.",
	"dialog.delete_title": "{name} löschen?",
	"dialog.delete_body": "Entfernt die Pflanze mit Gerät, Fotos und Pflegeverlauf. Das kann nicht rückgängig gemacht werden.",
	"dialog.delete_confirm": "Löschen",
	"dialog.species_title": "Artänderungen prüfen",
	"dialog.preview_invalid": "Die Vorschau ist nicht mehr gültig. Schließe den Dialog und fordere eine neue Vorschau an.",
	"dialog.species_confirm": "Geprüfte Art übernehmen und anwenden",
	"photo.loading": "Foto wird geladen …",
	"photo.load_failed": "Foto konnte nicht geladen werden: {error}",
	"photo.decode_failed": "die heruntergeladene Datei ist kein darstellbares Bild",
	"photo.retry": "Foto erneut laden",
	"photo.alt": "Foto von {name}",
	"photo.none": "Kein Foto",
	"photo.stored": "{width} × {height} px",
	"photo.replace": "Foto ändern",
	"photo.upload": "Foto hinzufügen",
	"photo.remove": "Foto entfernen",
	"image_error.type_or_size": "Wähle ein nicht leeres JPEG-, PNG- oder WebP-Bild mit höchstens 5 MiB.",
	"image_error.unreadable": "Dieses Bild konnte nicht gelesen werden. Wähle die Datei erneut aus.",
	"image_error.signature": "Der Bildinhalt passt nicht zum Dateityp JPEG, PNG oder WebP. Wähle ein anderes Bild.",
	"image_error.decode": "Diese Datei konnte nicht als Bild dekodiert werden. Wähle ein anderes JPEG-, PNG- oder WebP-Bild.",
	"image_error.heic_decode": "Dieser Browser kann keine HEIC-Fotos lesen. Wandle das Foto zuerst in JPEG um.",
	"image_error.dimensions": "Das Bild darf höchstens 2048 × 2048 Pixel groß sein.",
	"image_error.type_or_input_size": "Wähle ein nicht leeres JPEG-, PNG-, WebP- oder HEIC-Bild mit höchstens 40 MiB.",
	"image_error.too_many_pixels": "Das Bild hat mehr als 64 Megapixel. Wähle ein kleineres Bild.",
	"image_error.resize": "Das Bild konnte für den Upload nicht verkleinert werden. Wähle ein kleineres JPEG-, PNG- oder WebP-Bild.",
	"image_error.too_large_to_upload": "Dieses Foto konnte nicht klein genug für den Upload gemacht werden (unter 1 MB). Wähle ein Foto mit weniger Megapixeln oder weniger feinen Details.",
	"created.notice": "{name} wurde erstellt.",
	"created.uploading": "Das ausgewählte Foto wird hochgeladen …",
	"created.photo_skipped": "Die Pflanze wurde nach dem Erstellen geändert. Das ursprüngliche Foto aus dem Assistenten wurde nicht hochgeladen. Prüfe das aktuelle Foto in den Pflanzendetails und lade bei Bedarf ausdrücklich ein Foto hoch.",
	"created.photo_uploaded": "Das ausgewählte Foto wurde hochgeladen.",
	"created.photo_failed": "Das ausgewählte Foto wurde nicht hochgeladen. Öffne die erstellte Pflanze, um es erneut hochzuladen.",
	"created.photo_interrupted": "Das Hochladen des Fotos wurde unterbrochen. Öffne die erstellte Pflanze und prüfe ihr Foto, bevor du es erneut versuchst.",
	"moisture.advanced_overrides": "Erweiterte Schwellenwert-Überschreibungen",
	"moisture.incompatible": "Die Daten der Feuchterolle fehlen oder sind nicht kompatibel. Aktualisiere die Seite oder führe ein Update durch, bevor du bearbeitest; Standardwerte werden nicht geraten.",
	"moisture.add_sensor": "Feuchtesensor hinzufügen",
	"moisture.overrides_intro": "Leere Überschreibungen übernehmen ausdrücklich die Standardwerte. Speichern wendet die vollständige Konfiguration in einem Schritt an.",
	"moisture.override_label": "Überschreibung {key} (%)",
	"moisture.default_effective": "Standard {default} · wirksam {effective}",
	"moisture.inherit_key": "{key} übernehmen",
	"moisture_threshold.min": "Minimum",
	"moisture_threshold.target": "Zielwert",
	"moisture_threshold.max": "Maximum",
	"sources.show_all": "Alle Sensoren anzeigen",
	"sources.choose": "Sensor auswählen",
	"sources.candidate": "{name} · {state}",
	"sources.unavailable_lower": "nicht verfügbar",
	"sources.unavailable": "Nicht verfügbar",
	"sources.assign_unavailable": "Entitäts-ID",
	"sources.press_enter": "Mit Enter hinzufügen.",
	"sources.own_sensor_refused": "Smart Plants berechnet diesen Sensor aus anderen Sensoren. Gib stattdessen einen davon ein.",
	"sources.primary_suffix": " · Hauptsensor",
	"sources.native_settings": "Native Sensoreinstellungen",
	"sources.remove": "{entity_id} entfernen",
	"sources.open_repairs": "Home-Assistant-Reparaturen öffnen",
	"sources.primary": "Hauptsensor",
	"sources.primary_none": "Keiner",
	"sources.aggregation": "Messwerte kombinieren",
	"sources.stale_after": "Keine Daten nach (s)",
	"sources.add_role_sensor": "Sensor für {role} hinzufügen",
	"aggregation.primary": "Nur Hauptsensor",
	"aggregation.average": "Durchschnitt",
	"aggregation.min": "Niedrigster Wert",
	"aggregation.max": "Höchster Wert",
	"source_warning.missing_registered": "Sensor fehlt. Ersetze ihn.",
	"source_warning.own_sensor": "Smart Plants berechnet diesen Sensor aus anderen Sensoren. Ersetze ihn durch einen davon.",
	"source_warning.unregistered": "Nicht in der Entitätsregistrierung",
	"source_warning.unavailable": "Nicht verfügbar",
	"source_warning.moisture_metadata": "Erwartet einen Wert in %",
	"source_warning.moisture_reading": "Wert ist kein Prozentwert von 0 bis 100",
	"source_warning.role_metadata": "Erwartet Geräteklasse {device_class} in {units}",
	"source_warning.separator": ". ",
	"validation.sources_unique": "Wähle höchstens 32 unterschiedliche Sensorentitäten.",
	"validation.aggregation": "Wähle, wie Messwerte kombiniert werden.",
	"validation.primary": "Der Hauptsensor muss einer der zugewiesenen Sensoren oder „Keiner“ sein.",
	"validation.main_sensor": "Wähle bei „Nur Hauptsensor“ einen Hauptsensor aus.",
	"validation.stale_after": "„Keine Daten nach“ muss eine ganze Zahl von 60 bis 604.800 Sekunden sein.",
	"validation.moisture_thresholds": "Die Zielwerte für die Bodenfeuchte unter „Einstellungen“ passen nicht zusammen. Korrigiere sie dort und speichere dann noch einmal.",
	"validation.taxonomy": "Verwende eine Kategorie mit höchstens 60 Zeichen und höchstens 32 unterschiedliche Tags mit jeweils höchstens 60 Zeichen.",
	"sensors.switch_prompt": "Du hast ungespeicherte Änderungen an den Sensoren für {role}. Wechseln und Änderungen verwerfen?",
	"sensors.edit": "Ändern",
	"sensors.refused": "Die Sensoreinstellungen für {role} fehlen oder sind nicht kompatibel. Aktualisiere die Seite oder führe ein Update durch, bevor du bearbeitest; Standardwerte werden nicht geraten.",
	"sensors.save": "Sensoren für {role} speichern",
	"sensors.saved": "Sensoren für {role} gespeichert.",
	"sensors.summary_unavailable": "Sensoreinstellungen konnten nicht gelesen werden",
	"sensors.summary_empty": "Keine Sensoren",
	"sensors.source_count_one": "{count} Sensor",
	"sensors.source_count_other": "{count} Sensoren",
	"sensors.summary_primary": "Hauptsensor {name}",
	"role.temperature": "Lufttemperatur",
	"role.humidity": "Luftfeuchte",
	"role.illuminance": "Beleuchtungsstärke",
	"role.battery": "Batterie",
	"role.conductivity": "Leitfähigkeit",
	"role.soil_temperature": "Bodentemperatur",
	"role.co2": "CO₂",
	"role_phrase.temperature": "Lufttemperatur",
	"role_phrase.humidity": "Luftfeuchte",
	"role_phrase.illuminance": "Beleuchtungsstärke",
	"role_phrase.battery": "Batterie",
	"role_phrase.conductivity": "Leitfähigkeit",
	"role_phrase.soil_temperature": "Bodentemperatur",
	"role_phrase.co2": "CO₂",
	"care.heading": "Pflegeverlauf",
	"care.from_sensor": "vom Sensor",
	"care.watering_count_one": "{count}× gegossen",
	"care.watering_count_other": "{count}× gegossen",
	"care.last_watered": "zuletzt {date}",
	"care.never_watered": "Noch nie gegossen",
	"care.events_label": "Pflegeeinträge der Pflanze",
	"care.empty": "Noch keine Pflege erfasst.",
	"care.loading": "Pflegeverlauf wird geladen…",
	"care.load_failed": "Der Pflegeverlauf konnte nicht geladen werden: {error}",
	"care.edit_kind": "{kind} bearbeiten",
	"care.delete_kind": "{kind} löschen",
	"care.record": "Pflege eintragen",
	"care.type": "Pflegeart",
	"care.when": "Zeitpunkt",
	"care.note_optional": "Notiz (optional)",
	"care.unit": "Einheit",
	"care.no_amount": "Keine gemessene Menge",
	"care.confirm_delete": "„{kind}“ löschen? Das kann nicht rückgängig gemacht werden.",
	"care.error_refresh_save": "Der Pflegeverlauf hat sich geändert. Lade ihn neu und speichere dann erneut.",
	"care.error_refresh_delete": "Der Pflegeverlauf hat sich geändert. Lade ihn neu und versuche es erneut.",
	"care.error_date": "Wähle einen Zeitpunkt, der nicht in der Zukunft liegt.",
	"care.error_note_length": "Notizen dürfen höchstens 500 Zeichen lang sein.",
	"care.error_amount": "Gib eine Menge bis 100.000 und eine Einheit ein.",
	"care.error_note_text": "Gib eine Notiz ein (höchstens 1.000 Zeichen).",
	"care.error_details_length": "Höchstens 120 Zeichen.",
	"care_kind.watering": "Gießen",
	"care_kind.fertilizing": "Düngen",
	"care_kind.pruning": "Rückschnitt",
	"care_kind.repotting": "Umtopfen",
	"care_kind.pest_control": "Schädlingsbekämpfung",
	"care_kind.note": "Notiz",
	"care_kind.task": "Pflegeaufgabe",
	"care_kind_phrase.watering": "Gießen",
	"care_kind_phrase.fertilizing": "Düngen",
	"care_kind_phrase.pruning": "Rückschnitt",
	"care_kind_phrase.repotting": "Umtopfen",
	"care_kind_phrase.pest_control": "Schädlingsbekämpfung",
	"care_kind_phrase.note": "Notiz",
	"care_kind_phrase.task": "Pflegeaufgabe",
	"care_field.product": "Produkt",
	"care_field.pest": "Schädling",
	"care_field.amount": "Menge",
	"care_field.unit": "Einheit (g oder mL)",
	"care_field.part": "Pflanzenteil",
	"care_field.container": "Gefäß",
	"care_field.medium": "Substrat",
	"care_field.text": "Notiztext",
	"care_field.note": "Notiz",
	"automations.heading": "Automatisierungen",
	"section.overall_health": "Gesamtzustand",
	"section.overall_health_unavailable": "Der Gesamtzustand ist nicht verfügbar.",
	"section.overall_health_unavailable_detail": "Der Gesamtzustand ist nicht verfügbar – keine konfigurierte Rolle liefert derzeit einen gültigen Wert.",
	"section.overall_health_available_summary": "{score} von 100",
	"section.overall_health_confidence": "Zuverlässigkeit",
	"section.overall_health_included_roles": "Berücksichtigte Rollen",
	"section.overall_health_none_contributing": "Derzeit trägt keine Rolle zum Gesamtwert bei.",
	"section.overall_health_configured_unavailable": "Konfiguriert, aber nicht verfügbar",
	"section.overall_health_all_included": "Keine – jede konfigurierte Rolle ist derzeit berücksichtigt.",
	"section.confidence_label_high": "hoch",
	"section.confidence_label_medium": "mittel",
	"section.confidence_label_low": "niedrig",
	"section.confidence_label_unknown": "unbekannt",
	"section.confidence_high": "jede konfigurierte Rolle ist derzeit verfügbar.",
	"section.confidence_medium": "mindestens die Hälfte der konfigurierten Rollen ist derzeit verfügbar.",
	"section.confidence_low": "weniger als die Hälfte der konfigurierten Rollen ist derzeit verfügbar.",
	"section.confidence_unknown": "für diese Pflanze sind noch keine Rollen konfiguriert.",
	"section.confidence_other": "keine weiteren Details verfügbar.",
	"section.health_contributor.moisture": "Bodenfeuchte",
	"section.health_contributor.temperature": "Temperatur",
	"section.health_contributor.humidity": "Luftfeuchte",
	"section.health_contributor.illuminance": "Beleuchtungsstärke",
	"section.health_contributor.battery": "Batterie",
	"section.health_contributor.conductivity": "Leitfähigkeit",
	"section.health_contributor.soil_temperature": "Bodentemperatur",
	"section.health_contributor.co2": "CO2",
	"section.advanced_diagnostics": "Problemprüfungen",
	"section.advanced_diagnostics_description": "Aktueller Zustand jeder Prüfung mit den verwendeten Schwellenwerten. Die Schwellenwerte änderst du unter Einstellungen, Weitere Zielwerte.",
	"section.advanced_diagnostics_zero_active": "Keine aktiven Probleme.",
	"section.advanced_diagnostics_one_active": "{count} aktives Problem.",
	"section.advanced_diagnostics_many_active": "{count} aktive Probleme.",
	"section.advanced_diagnostics_status_problem": "Problem erkannt",
	"section.advanced_diagnostics_status_ok": "kein Problem",
	"section.advanced_diagnostics_status_unavailable": "nicht verfügbar",
	"section.advanced_diagnostics_status_not_configured": "nicht konfiguriert",
	"section.advanced_diagnostics_switch_prompt": "Ungespeicherte Änderungen im Editor für {current}. Verwerfen und zum Editor für {pending} wechseln?",
	"section.advanced_diagnostics_switch_discard": "Verwerfen und wechseln",
	"section.advanced_diagnostics_switch_keep": "Weiter bearbeiten",
	"section.advanced_diagnostics_cancel_edit": "Abbrechen",
	"section.advanced_diagnostics_edit_thresholds": "Schwellenwerte bearbeiten",
	"section.effective_thresholds_label": "Wirksame Schwellenwerte für {label}",
	"problem_reason.battery_ok": "Batterie über der unteren Schwelle",
	"problem_reason.battery_stale": "seit einer Weile keine Batteriemeldung",
	"problem_reason.battery_unavailable": "Batteriemesswert nicht verfügbar",
	"problem_reason.co2_ok": "CO2 im Sollbereich",
	"problem_reason.co2_stale": "seit einer Weile kein neuer CO₂-Wert",
	"problem_reason.co2_stress": "CO2 zu hoch",
	"problem_reason.co2_unavailable": "CO2-Messwert nicht verfügbar",
	"problem_reason.cold_stress": "zu kalt",
	"problem_reason.conductivity_ok": "Leitfähigkeit im Sollbereich",
	"problem_reason.conductivity_stale": "seit einer Weile kein neuer Düngergehalt",
	"problem_reason.conductivity_unavailable": "Leitfähigkeitsmesswert nicht verfügbar",
	"problem_reason.damp_stress": "Luft zu feucht",
	"problem_reason.dry_stress": "Luft zu trocken",
	"problem_reason.enough_light": "genug Tageslicht",
	"problem_reason.high_conductivity_stress": "Leitfähigkeit zu hoch",
	"problem_reason.hot_stress": "zu heiß",
	"problem_reason.humidity_ok": "Luftfeuchte im Sollbereich",
	"problem_reason.humidity_stale": "seit einer Weile kein neuer Luftfeuchtewert",
	"problem_reason.humidity_unavailable": "Luftfeuchtemesswert nicht verfügbar",
	"problem_reason.illuminance_stale": "seit einer Weile kein neuer Lichtwert",
	"problem_reason.illuminance_unavailable": "Messwert der Beleuchtungsstärke nicht verfügbar",
	"problem_reason.insufficient_daytime_samples": "noch nicht genug Messwerte bei Tageslicht",
	"problem_reason.low_battery": "Batterie niedrig",
	"problem_reason.low_conductivity_stress": "Leitfähigkeit zu niedrig",
	"problem_reason.low_light": "zu wenig Tageslicht",
	"problem_reason.nighttime": "Nacht; Licht wird nicht bewertet",
	"problem_reason.soil_temperature_ok": "Bodentemperatur im Sollbereich",
	"problem_reason.soil_temperature_stale": "seit einer Weile kein neuer Bodentemperaturwert",
	"problem_reason.soil_temperature_unavailable": "Bodentemperaturmesswert nicht verfügbar",
	"problem_reason.temperature_ok": "Temperatur im Sollbereich",
	"problem_reason.temperature_stale": "seit einer Weile kein neuer Temperaturwert",
	"problem_reason.temperature_unavailable": "Temperaturmesswert nicht verfügbar",
	"problem.temperature_stress": "Temperaturstress",
	"problem.humidity_stress": "Luftfeuchtestress",
	"problem.soil_temperature_stress": "Bodentemperaturstress",
	"problem.co2_stress": "CO2-Stress",
	"problem.low_light": "Zu wenig Licht",
	"problem.low_battery": "Batterie niedrig",
	"problem.conductivity_stress": "Leitfähigkeitsstress",
	"problem_phrase.temperature_stress": "Temperaturstress",
	"problem_phrase.humidity_stress": "Luftfeuchtestress",
	"problem_phrase.soil_temperature_stress": "Bodentemperaturstress",
	"problem_phrase.co2_stress": "CO2-Stress",
	"problem_phrase.low_light": "zu wenig Licht",
	"problem_phrase.low_battery": "Batterie niedrig",
	"problem_phrase.conductivity_stress": "Leitfähigkeitsstress",
	"threshold_label.cold_threshold": "Kälte-Auslöser",
	"threshold_label.cold_clear": "Kälte-Aufhebung",
	"threshold_label.hot_clear": "Hitze-Aufhebung",
	"threshold_label.hot_threshold": "Hitze-Auslöser",
	"threshold_label.dry_threshold": "Trocken-Auslöser",
	"threshold_label.dry_clear": "Trocken-Aufhebung",
	"threshold_label.damp_clear": "Feucht-Aufhebung",
	"threshold_label.damp_threshold": "Feucht-Auslöser",
	"threshold_label.high_threshold": "Hoch-Auslöser",
	"threshold_label.high_clear": "Hoch-Aufhebung",
	"threshold_label.low_threshold": "Niedrig-Auslöser",
	"threshold_label.low_clear": "Niedrig-Aufhebung",
	"threshold_label.target": "Zielwert",
	"threshold_label.clear": "Aufhebung",
	"threshold_field.cold_trigger": "Kälte-Auslöser ({unit})",
	"threshold_field.cold_clear": "Kälte-Aufhebung ({unit})",
	"threshold_field.hot_clear": "Hitze-Aufhebung ({unit})",
	"threshold_field.hot_trigger": "Hitze-Auslöser ({unit})",
	"threshold_field.dry_trigger": "Trocken-Auslöser ({unit})",
	"threshold_field.dry_clear": "Trocken-Aufhebung ({unit})",
	"threshold_field.damp_clear": "Feucht-Aufhebung ({unit})",
	"threshold_field.damp_trigger": "Feucht-Auslöser ({unit})",
	"threshold_field.low_trigger": "Niedrig-Auslöser ({unit})",
	"threshold_field.low_clear": "Niedrig-Aufhebung ({unit})",
	"threshold_field.high_clear": "Hoch-Aufhebung ({unit})",
	"threshold_field.high_trigger": "Hoch-Auslöser ({unit})",
	"threshold_field.target": "Zielwert ({unit})",
	"threshold_field.clear": "Aufhebung ({unit})",
	"threshold.default_effective": "Standard {default} {unit}",
	"threshold.species_default_effective": "Standard der Art {default} {unit}",
	"threshold.inherit": "Übernehmen",
	"threshold.intro": "Lass ein Feld leer, um den Standardwert zu nutzen. Der Hinweis geht beim Auslöser an und bei der Aufhebung aus.",
	"threshold.intro_light": "Lass ein Feld leer, um den Standardwert zu nutzen. Der Hinweis geht unter dem Zielwert an und bei der Aufhebung aus.",
	"threshold.inherit_all": "Auf Standard zurücksetzen",
	"threshold.save": "Schwellenwerte speichern",
	"threshold.group_label": "Schwellenwerte für {label}",
	"threshold_saved.temperature_stress": "Schwellenwerte für Temperaturstress gespeichert.",
	"threshold_saved.humidity_stress": "Schwellenwerte für Luftfeuchtestress gespeichert.",
	"threshold_saved.conductivity_stress": "Schwellenwerte für Leitfähigkeitsstress gespeichert.",
	"threshold_saved.co2_stress": "Schwellenwerte für CO2-Stress gespeichert.",
	"threshold_saved.soil_temperature_stress": "Schwellenwerte für Bodentemperaturstress gespeichert.",
	"threshold_saved.low_battery": "Schwellenwerte für „Batterie niedrig“ gespeichert.",
	"threshold_saved.low_light": "Schwellenwerte für „Zu wenig Licht“ gespeichert.",
	"threshold_error.temperature_stress": "Prüfe die Werte: Sie müssen von Kälte-Auslöser über Kälte-Aufhebung und Hitze-Aufhebung bis Hitze-Auslöser ansteigen. Jede Aufhebung muss mindestens {gap} {unit} von ihrem Auslöser entfernt sein, die beiden Aufhebungen mindestens {stable} {unit} auseinander, und alle Werte zwischen {low} und {high} {unit} liegen.",
	"threshold_error.humidity_stress": "Prüfe die Werte: Sie müssen von Trocken-Auslöser über Trocken-Aufhebung und Feucht-Aufhebung bis Feucht-Auslöser ansteigen. Jede Aufhebung muss mindestens 1,0 % von ihrem Auslöser entfernt sein, die beiden Aufhebungen mindestens 5,0 % auseinander, und alle Werte zwischen 0,0 und 100,0 % liegen.",
	"threshold_error.conductivity_stress": "Prüfe die Werte: Sie müssen von Niedrig-Auslöser über Niedrig-Aufhebung und Hoch-Aufhebung bis Hoch-Auslöser ansteigen. Jede Aufhebung muss mindestens 10,0 µS/cm von ihrem Auslöser entfernt sein, die beiden Aufhebungen mindestens 50,0 µS/cm auseinander, und alle Werte zwischen 0,0 und 10.000,0 µS/cm liegen.",
	"threshold_error.co2_stress": "Prüfe die Werte: Die Hoch-Aufhebung muss mindestens 100 ppm unter dem Hoch-Auslöser liegen. Beide müssen ganze Zahlen zwischen 0 und 10.000 ppm sein.",
	"threshold_error.soil_temperature_stress": "Prüfe die Werte: Sie müssen von Kälte-Auslöser über Kälte-Aufhebung und Hitze-Aufhebung bis Hitze-Auslöser ansteigen. Jede Aufhebung muss mindestens {gap} {unit} von ihrem Auslöser entfernt sein, die beiden Aufhebungen mindestens {stable} {unit} auseinander, und alle Werte zwischen {low} und {high} {unit} liegen.",
	"threshold_error.low_battery": "Prüfe die Werte: Die Niedrig-Aufhebung muss mindestens 1 % über dem Niedrig-Auslöser liegen. Beide müssen ganze Zahlen zwischen 0 und 100 % sein.",
	"threshold_error.low_light": "Prüfe die Werte: Die Aufhebung muss mindestens 10,0 lx über dem Zielwert liegen. Beide müssen zwischen 0,0 und 200.000,0 lx liegen.",
	"wizard.step_plant": "Pflanze",
	"wizard.step_sensors": "Sensoren",
	"wizard.step_review": "Prüfen",
	"wizard.step_of": "Schritt {step} von {total} · {name}",
	"wizard.plant_heading": "Benenne deine Pflanze",
	"wizard.plant_intro": "Nur der Name ist nötig.",
	"wizard.plant_name": "Pflanzenname",
	"wizard.area": "Bereich",
	"wizard.no_area": "Kein Bereich",
	"wizard.area_helper": "Sensoren aus diesem Bereich werden als Nächstes vorgeschlagen.",
	"wizard.photo_add": "Foto hinzufügen",
	"wizard.photo_optional": "(optional)",
	"wizard.photo_label": "Foto hinzufügen (optional)",
	"wizard.photo_hint": "Bild hierher ziehen oder Datei auswählen",
	"wizard.photo_checking": "Foto wird geprüft …",
	"wizard.photo_pending": "Wird beim Erstellen der Pflanze hochgeladen",
	"wizard.photo_remove": "Entfernen",
	"wizard.photo_remove_label": "Foto entfernen",
	"wizard.photo_change": "Ändern",
	"wizard.photo_change_label": "Anderes Foto auswählen",
	"wizard.sensors_heading": "Sensoren auswählen",
	"wizard.sensors_intro": "Ein Bodenfeuchtesensor ermöglicht Gießhinweise.",
	"wizard.moisture_sensor": "Bodenfeuchtesensor",
	"wizard.role_sensor": "Sensor für {role}",
	"wizard.discard_role": "Keinen Sensor für {role} hinzufügen",
	"wizard.choose_sensor": "Sensor auswählen",
	"wizard.search_sensors": "Sensoren suchen …",
	"wizard.no_suitable_sensors": "Keine passenden Sensoren gefunden",
	"wizard.group_in_area": "In {area}",
	"wizard.group_other": "Andere Bereiche",
	"wizard.sensor_reading": "{role} · aktuell {value}",
	"wizard.sensor_unavailable": "nicht verfügbar",
	"wizard.remove_sensor": "{name} entfernen",
	"wizard.suggested": "Vorschläge aus {area}",
	"wizard.no_suggestions": "Keine weiteren Sensoren in {area} gefunden.",
	"wizard.add": "Hinzufügen",
	"wizard.add_label": "{name} hinzufügen",
	"wizard.add_another": "Weiteren Sensor hinzufügen",
	"wizard.add_another_hint": "Licht, Batterie, Düngergehalt, CO₂ und mehr",
	"wizard.review_heading": "Prüfen und erstellen",
	"wizard.with_photo": "mit Foto",
	"wizard.no_moisture": "Kein Bodenfeuchtesensor",
	"wizard.no_other_sensors": "Keine weiteren Sensoren",
	"wizard.edit": "Bearbeiten",
	"wizard.edit_plant": "Pflanze bearbeiten",
	"wizard.edit_sensors": "Sensoren bearbeiten",
	"wizard.no_moisture_warning": "Ohne Bodenfeuchtesensor gibt es keine Gießhinweise.",
	"wizard.species_section": "Art und Gießziele",
	"wizard.species_summary_default": "Optional · Standardwerte: braucht Wasser unter {min}, zu nass über {max}",
	"wizard.species_summary_manual": "{species} · braucht Wasser unter {min}, zu nass über {max}",
	"wizard.species_summary_accepted": "{species} · Zielwerte von OpenPlantBook",
	"wizard.species_search": "OpenPlantBook durchsuchen",
	"wizard.search_button": "Suchen",
	"wizard.search_hint": "Mindestens 3 Zeichen",
	"wizard.results": "Suchergebnisse",
	"wizard.no_matches": "Keine Treffer.",
	"wizard.accept_species": "Diese Art verwenden",
	"wizard.remove_species": "Diese Art nicht verwenden",
	"wizard.manual_species": "Oder gib selbst einen Namen ein",
	"wizard.provider_unavailable_title": "Die Artsuche braucht OpenPlantBook.",
	"wizard.provider_unavailable_body": "Trage die OpenPlantBook-Zugangsdaten in den Integrationsoptionen ein.",
	"wizard.open_options": "Integrationsoptionen öffnen",
	"wizard.openplantbook_credentials_link": "OpenPlantBook-API-Zugangsdaten abrufen",
	"wizard.targets_label": "Bodenfeuchte-Zielwerte",
	"wizard.target_min": "Braucht Wasser unter",
	"wizard.target_ideal": "Ideal",
	"wizard.target_max": "Zu nass über",
	"wizard.targets_default": "Standardwerte",
	"wizard.targets_species": "Von OpenPlantBook",
	"wizard.targets_reset": "Auf Standardwerte zurücksetzen",
	"wizard.details_section": "Weitere Details",
	"wizard.details_summary": "Optional · Anschaffungsdatum, Kategorie, Tags",
	"wizard.acquired_date": "Anschaffungsdatum",
	"wizard.tags": "Tags",
	"wizard.tags_hint": "Tags mit Kommas trennen",
	"wizard.back": "Zurück",
	"wizard.next": "Weiter",
	"wizard.skip": "Vorerst überspringen",
	"wizard.create": "Pflanze erstellen",
	"wizard.retry_create": "Dieselbe Erstellungsanfrage wiederholen",
	"wizard.retry_draft": "Entwurf erneut starten",
	"wizard.final_request_retained": "Die abschließende Anfrage bleibt unverändert erhalten. Wiederhole sie, um ein unsicheres Ergebnis sicher aufzulösen, auch nach einer neuen Verbindung. Starte keinen neuen Entwurf, bevor das Ergebnis geklärt ist.",
	"wizard.rejected": "Der Server hat die Anfrage als ungültig oder abgelaufen abgelehnt. Du kannst sie mit einem neuen Entwurf korrigieren; Artdaten müssen erneut angezeigt und übernommen werden.",
	"wizard.start_fresh": "Neuen Entwurf starten und Eingaben behalten",
	"wizard.working": "Wird bearbeitet …",
	"wizard.open_plant": "Pflanze öffnen",
	"wizard.done_heading": "{name} ist bereit",
	"wizard.done_body_area": "Die Pflanze ist jetzt ein Gerät in {area}.",
	"wizard.done_body": "Die Pflanze ist jetzt ein Gerät in Home Assistant.",
	"wizard.done_notifications": "Lass dich benachrichtigen, wenn sie Wasser braucht.",
	"wizard.done_notifications_action": "Benachrichtigung einrichten",
	"wizard.back_to_plants": "Zurück zu den Pflanzen",
	"wizard.add_another_plant": "Weitere Pflanze hinzufügen",
	"wizard.error_code": "{code}: Anfrage fehlgeschlagen. Prüfe die Eingaben oder versuche es erneut, sobald eine Verbindung besteht. Die Art kann manuell eingegeben werden; abgelaufene Vorschauen müssen erneut geprüft werden.",
	"wizard.error_generic": "Anfrage fehlgeschlagen. Versuche es erneut, sobald eine Verbindung besteht.",
	"wizard.error_name": "Gib einen Pflanzennamen ein.",
	"wizard.error_name_length": "Gib einen Pflanzennamen ein (1–200 Zeichen).",
	"wizard.error_acquired": "Gib ein gültiges Anschaffungsdatum ein.",
	"wizard.error_area": "Der ausgewählte Home-Assistant-Bereich existiert nicht mehr. Wähle einen aktuellen Bereich oder „Kein Bereich“.",
	"wizard.error_accept_preview": "Bestätige die Art oder entferne sie.",
	"wizard.error_targets": "Ganze Zahlen von 1 bis 99, von links nach rechts steigend, mindestens 4 % auseinander.",
	"plant_status.needs_water": "Braucht Wasser",
	"plant_status.too_wet": "Zu nass",
	"plant_status.problem": "Problem",
	"plant_status.stale": "Keine aktuellen Daten",
	"plant_status.no_sensors": "Keine Sensoren",
	"plant_status.no_main_sensor": "Kein Hauptsensor",
	"plant_status.healthy": "Gesund",
	"plant_status.paused": "Pausiert",
	"plant_status.more": "+{count}",
	"plant_status.more_label": "und {count} weitere",
	"reading.moisture": "Bodenfeuchte",
	"reading.temperature": "Temperatur",
	"reading.humidity": "Luftfeuchte",
	"reading.illuminance": "Licht",
	"reading.conductivity": "Düngergehalt",
	"reading.soil_temperature": "Bodentemperatur",
	"reading.co2": "CO₂",
	"reading.water_presence": "Wasserschale",
	"care_plan.is_wet": "Ist nass",
	"care_plan.is_dry": "Ist trocken",
	"care_plan.subject_water_presence": "Wasserschale",
	"care_plan.until_wet": "Bis nass",
	"care_plan.until_dry": "Bis trocken",
	"water.wet": "Schale nass",
	"water.dry": "Schale trocken",
	"problem_kind.unexpected_wet": "Schale nass",
	"problem_kind.unexpected_dry": "Schale trocken",
	"water.expected": "Erwarteter Zustand",
	"water.any": "Keine Vorgabe",
	"role.water_presence": "Wasserschale",
	"role_phrase.water_presence": "Wasserschale",
	"reading.battery": "Batterie",
	"reading.no_value": "Kein Wert",
	"reading.outside_target": "außerhalb des Zielbereichs {range}",
	"reading.not_updating": "wird nicht aktualisiert",
	"range.between": "{min}–{max}",
	"range.at_least": "Mindestens {value}",
	"range.at_most": "Höchstens {value}",
	"range.low_below": "Niedrig unter {value}",
	"moisture_bar.dry": "Trocken",
	"moisture_bar.wet": "Nass",
	"moisture_bar.target": "Ziel {range}",
	"moisture_bar.label": "Bodenfeuchte {value}, Zielbereich {range}",
	"moisture_bar.label_no_range": "Bodenfeuchte {value}",
	"moisture_bar.label_no_value": "Bodenfeuchte hat keinen aktuellen Wert",
	"moisture_bar.last_update": "Letzte Aktualisierung {age}",
	"watering_rest.reason": "Vor Kurzem gegossen. Die Bodenfeuchte wird ab {when} wieder geprüft.",
	"watering_rest.reason_rain": "Der Boden wurde vor Kurzem nass. Die Bodenfeuchte wird ab {when} wieder geprüft.",
	"watering_rest.checked_from": "Wieder geprüft ab {when}",
	"overview.status_unavailable": "Pflanzenstatus ist nicht verfügbar: {error}",
	"overview.filter_label": "Nach Status filtern",
	"overview.tile_all": "Alle Pflanzen",
	"overview.tile_water": "Braucht Wasser",
	"overview.tile_problems": "Probleme",
	"overview.tile_sensors": "Sensorprobleme",
	"overview.tile_count_all_one": "Pflanze",
	"overview.tile_count_all_other": "Pflanzen",
	"overview.tile_count_water_one": "Braucht Wasser",
	"overview.tile_count_water_other": "Brauchen Wasser",
	"overview.tile_count_problems_one": "Problem",
	"overview.tile_count_problems_other": "Probleme",
	"overview.tile_count_sensors_one": "Sensorproblem",
	"overview.tile_count_sensors_other": "Sensorprobleme",
	"overview.tile_count_care_one": "Pflege fällig",
	"overview.tile_count_care_other": "Pflege fällig",
	"overview.search": "Pflanzen suchen",
	"overview.sort_button": "Sortierung: {sort}",
	"overview.sort_attention": "Handlungsbedarf zuerst",
	"overview.sort_name": "Name",
	"overview.sort_area": "Nach Bereich gruppieren",
	"overview.clear_filter": "Filter zurücksetzen",
	"overview.no_area": "Kein Bereich",
	"overview.empty_heading": "Noch keine Pflanzen",
	"overview.empty_body": "Füge eine Pflanze mit ihren Sensoren hinzu und sieh, wann sie Wasser braucht.",
	"overview.how_it_works": "So funktioniert es",
	"overview.no_match_heading": "Keine passenden Pflanzen",
	"overview.no_match_filter": "Gerade nichts in „{filter}“.",
	"overview.no_match_query": "Keine Pflanze passt zu „{query}“.",
	"overview.show_all": "Alle Pflanzen anzeigen",
	"overview.integration_options": "Integrationsoptionen",
	"overview.menu_notifications": "Benachrichtigungen",
	"overview.documentation": "Dokumentation",
	"card.no_sensors": "Keine Sensoren",
	"card.assign": "Zuweisen",
	"card.assign_label": "Sensoren für {name} zuweisen",
	"card.watered": "Zuletzt gegossen: {age}",
	"card.watered_just_now": "Gerade gegossen",
	"card.never_watered": "Noch nicht gegossen",
	"card.watered_short_just_now": "Gerade eben",
	"card.log_watering": "Gegossen",
	"overview.log_watering_label": "Gegossen: {name}",
	"watering.logged": "Gießen für {name} eingetragen",
	"watering.undo": "Rückgängig",
	"watering.removed": "Gießen für {name} entfernt",
	"problem_kind.too_cold": "Zu kalt",
	"problem_kind.too_hot": "Zu warm",
	"problem_kind.too_dry": "Luft zu trocken",
	"problem_kind.too_humid": "Luft zu feucht",
	"problem_kind.low_light": "Zu wenig Licht",
	"problem_kind.low_conductivity": "Braucht Dünger",
	"problem_kind.high_conductivity": "Zu viel Dünger",
	"problem_kind.high_co2": "CO₂ zu hoch",
	"problem_kind.battery_low": "Batterie schwach",
	"problem_kind.soil_too_cold": "Boden zu kalt",
	"problem_kind.soil_too_hot": "Boden zu warm",
	"reason.below_min": "{role} {value} liegt unter dem Minimum von {limit}",
	"reason.above_max": "{role} {value} liegt über dem Maximum von {limit}",
	"reason.turns_off_at": "{role} {value}, Warnung schaltet sich bei {limit} aus",
	"reason.low_light": "Licht {value}, braucht mindestens {limit}",
	"reason.battery_low": "Sensorbatterie bei {value}",
	"reason.stale": "{role}: letzte Messung {age}",
	"reason.not_reporting": "{role}: Sensor meldet keine Werte",
	"reason.no_main_sensor": "{role}: kein Hauptsensor gewählt",
	"reason.no_sensors": "Bodenfeuchtesensor hinzufügen",
	"reason.outside_target": "{role} liegt außerhalb des Zielbereichs",
	"detail.back": "Zurück",
	"detail.tab_sensors": "Sensoren",
	"detail.tab_care": "Pflege",
	"detail.tab_settings": "Einstellungen",
	"detail.no_species": "Keine Art",
	"detail.reason_healthy": "Alle Messwerte liegen im Zielbereich.",
	"detail.reason_paused": "Die Überwachung ist pausiert.",
	"detail.log_care": "Pflege eintragen",
	"detail.key_readings": "Wichtige Messwerte",
	"detail.menu_open_device": "Gerät öffnen",
	"detail.plant_menu": "Weitere Aktionen für {name}",
	"detail.menu_download": "Diagnose herunterladen",
	"reading_state.ok": "Im Bereich",
	"reading_state.low": "Zu niedrig",
	"reading_state.high": "Zu hoch",
	"reading_state.stale": "Keine Daten · {age}",
	"reading_state.stale_no_age": "Keine Daten",
	"reading_state.unavailable": "Kein Wert",
	"sensor.missing": "Fehlender Sensor",
	"readings.heading": "Messwerte",
	"readings.manage": "Sensoren verwalten",
	"readings.empty": "Noch keine Sensoren. Füge einen Bodenfeuchtesensor für Gießhinweise hinzu.",
	"readings.unavailable": "Messwerte konnten nicht geladen werden.",
	"readings.assign": "Sensoren zuweisen",
	"recent.heading": "Letzte Pflege",
	"recent.show_all": "Alle anzeigen",
	"history.heading": "Verlauf",
	"history.open_native": "In Home Assistant öffnen",
	"history.role_label": "Messwert",
	"history.range_label": "Zeitraum",
	"history.range_24h": "24 Std.",
	"history.range_7d": "7 Tage",
	"history.range_30d": "30 Tage",
	"history.range_1y": "1 Jahr",
	"history.period_24h": "letzte 24 Stunden",
	"history.period_7d": "letzte 7 Tage",
	"history.period_30d": "letzte 30 Tage",
	"history.period_1y": "letztes Jahr",
	"history.loading": "Verlauf wird geladen …",
	"history.empty": "Keine Daten für diesen Zeitraum.",
	"history.unavailable": "Der Verlauf braucht die Recorder-Integration.",
	"history.error": "Verlauf konnte nicht geladen werden.",
	"history.retry": "Erneut versuchen",
	"history.summary": "{role}, {period}: von {first} auf {last}, niedrigster Wert {low}, höchster Wert {high}",
	"history.summary_empty": "{role}, {period}: keine aufgezeichneten Werte",
	"history.legend_target": "Ziel: {range}",
	"history.legend_spread": "Niedrigster bis höchster Wert",
	"history.legend_watering": "Gießen eingetragen",
	"history.legend_fertilizing": "Düngen eingetragen",
	"history.legend_pruning": "Rückschnitt eingetragen",
	"history.legend_repotting": "Umtopfen eingetragen",
	"history.legend_pest_control": "Schädlingsbekämpfung eingetragen",
	"history.legend_note": "Notiz",
	"history.legend_task": "Pflegeaufgabe erledigt",
	"history.point_label": "Zeitpunkt",
	"history.point": "{time}: {value}",
	"history.point_spread": "{time}: {value} ({min}–{max})",
	"history.log_watering_at": "Gießen zu diesem Zeitpunkt eintragen",
	"history.log_care_at": "Pflege zu diesem Zeitpunkt eintragen",
	"history.log_other_care_at": "Andere Pflege eintragen",
	"history.rate": "Sinkt um etwa {rate} pro Tag.",
	"history.forecast_one": "Erreicht {limit} in etwa {count} Tag.",
	"history.forecast_other": "Erreicht {limit} in etwa {count} Tagen.",
	"history.forecast_soon": "Erreicht {limit} innerhalb eines Tages.",
	"care_done.watering": "Gegossen",
	"care_done.fertilizing": "Gedüngt",
	"care_done.pruning": "Geschnitten",
	"care_done.repotting": "Umgetopft",
	"care_done.pest_control": "Schädlinge behandelt",
	"care_done.note": "Notiz",
	"care_done.task": "Pflegeaufgabe erledigt",
	"about.heading": "Über diese Pflanze",
	"about.edit": "Pflanzendetails bearbeiten",
	"about.species": "Art",
	"about.species_provider": "Von {provider}",
	"about.species_manual": "Von dir eingetragen",
	"about.add_species": "Art hinzufügen",
	"about.area": "Bereich",
	"about.placement": "Standort",
	"about.since": "Seit",
	"about.category": "Kategorie",
	"about.tags": "Tags",
	"about.add_details": "Details hinzufügen",
	"automations.body": "Nutze die Pflanze in einer Automatisierung oder richte eine Benachrichtigung ein.",
	"automations.notifications": "Benachrichtigung einrichten",
	"automations.open_device": "Gerät öffnen",
	"automations.create": "Automatisierung erstellen",
	"automations.last_ran": "Zuletzt ausgeführt {time}",
	"automations.never_ran": "Noch nie ausgeführt",
	"automations.yaml": "In YAML definiert",
	"automations.off": "Aus",
	"automations.unavailable": "Nicht verfügbar",
	"automations.show_all": "Alle anzeigen ({count})",
	"automations.all_plants": "Für alle Pflanzen",
	"automations.notification": "Benachrichtigung",
	"stale_alert.title": "{name} hat zuletzt {age} gemeldet.",
	"stale_alert.title_no_age": "{name} meldet keine Werte.",
	"stale_alert.body": "Prüfe Batterie oder Verbindung.",
	"assigned.heading": "Zugewiesene Sensoren",
	"assigned.empty": "Noch keine Sensoren.",
	"assigned.updated": "aktualisiert {age}",
	"assigned.not_found": "in Home Assistant nicht gefunden",
	"assigned.main": "Hauptsensor",
	"assigned.own_sensor": "Sensor von Smart Plants, ersetze ihn",
	"assigned.menu": "Optionen für {name}",
	"assigned.change": "Sensoren für {role} ändern",
	"assigned.make_main": "Als Hauptsensor verwenden",
	"assigned.remove": "Von der Pflanze entfernen",
	"assigned.add": "Sensor hinzufügen",
	"assigned.available": "Verfügbar: {roles}",
	"assigned.all_assigned": "Jeder Messwert hat einen Sensor.",
	"sensors.edit_heading": "Sensoren für {role}",
	"sensors.save_moisture": "Bodenfeuchtesensoren speichern",
	"sensors.summary_stale": "keine Daten nach {duration}",
	"combine.heading": "Mehrere Sensoren für einen Messwert",
	"combine.secondary": "Durchschnitt, niedrigster oder höchster Wert",
	"combine.edit_label": "Kombination der Sensoren für {role} ändern",
	"duration.days": "{count} Tg.",
	"duration.hours": "{count} Std.",
	"duration.minutes": "{count} Min.",
	"duration.seconds": "{count} Sek.",
	"troubleshooting.heading": "Fehlerbehebung",
	"troubleshooting.secondary": "Technische Details, Entitäts-IDs und Diagnose für Fehlerberichte",
	"troubleshooting.entities_heading": "Sensor-Entitäten",
	"troubleshooting.plant_id": "Pflanzen-ID",
	"troubleshooting.device_id": "Geräte-ID",
	"troubleshooting.moisture_heading": "Auswertung der Bodenfeuchte",
	"troubleshooting.moisture_value": "Kombinierte Feuchte",
	"troubleshooting.moisture_health": "Feuchte-Gesundheitswert",
	"troubleshooting.reasons": "Gründe",
	"troubleshooting.no_evaluation": "Derzeit ist keine Auswertung verfügbar.",
	"troubleshooting.download_heading": "Diagnosedatei",
	"troubleshooting.download_hint": "Eine JSON-Datei mit Konfiguration, Sensor-Entitäts-IDs und aktueller Auswertung dieser Pflanze für Fehlerberichte. Sie enthält weder Name, Notizen, Foto noch Zugangsdaten.",
	"care.filter_label": "Pflegeeinträge filtern",
	"care.filter_all": "Alle",
	"care.filter_notes": "Notizen",
	"care.close_form": "Formular schließen",
	"care.event_menu": "Optionen für {kind} am {date}",
	"settings.plant_heading": "Pflanze",
	"settings.name": "Name",
	"settings.rename": "Umbenennen",
	"settings.save_name": "Name speichern",
	"settings.close": "Schließen",
	"settings.area": "Bereich",
	"settings.change_area": "Bereich ändern",
	"settings.photo": "Foto",
	"settings.species": "Art",
	"settings.species_provider": "{provider}, abgerufen am {date}",
	"settings.species_none": "Keine",
	"settings.find_species": "Art suchen",
	"settings.change_species": "Art ändern",
	"targets.heading": "Zielwerte Bodenfeuchte",
	"targets.from_species": "Werte der Art.",
	"targets.needs_water": "Braucht Wasser unter",
	"targets.ideal": "Ideal",
	"targets.too_wet": "Zu nass über",
	"targets.default_hint": "Standard {value}",
	"targets.custom_hint": "Eigener Wert · Standard {value}",
	"targets.reset": "Auf Standard zurücksetzen",
	"targets.save": "Zielwerte speichern",
	"targets.error_number": "Gib eine ganze Zahl von 1 bis 99 ein.",
	"targets.error_below": "Muss kleiner sein als „{field}“ ({value}).",
	"targets.error_above": "Muss größer sein als „{field}“ ({value}).",
	"targets.error_at_least": "Muss mindestens {value} sein.",
	"targets.error_at_most": "Darf höchstens {value} sein.",
	"targets.error_sensors": "Nicht gespeicherte Änderung unter Sensoren: {error}",
	"other_targets.heading": "Weitere Zielwerte",
	"other_targets.secondary": "Temperatur, Luftfeuchte, Licht, Düngerstand und Batterie",
	"winter.other_targets_active": "Gerade gelten Winterwerte.",
	"other_targets.none": "Weise einen Temperatur-, Luftfeuchte-, Licht-, Dünger-, CO₂- oder Batteriesensor zu, um seine Zielwerte festzulegen.",
	"more_details.heading": "Weitere Details",
	"more_details.secondary": "Anschaffungsdatum, Kategorie und Tags",
	"more_details.secondary_site": "Sonne, Gefäß, Anschaffungsdatum, Kategorie und Tags",
	"more_details.save_identity": "Speichern",
	"manage.heading": "Verwalten",
	"manage.pause": "Überwachung pausieren",
	"manage.pause_hint": "Stoppt Hinweise und Messwerte",
	"manage.pause_button": "Pausieren",
	"manage.resume": "Überwachung fortsetzen",
	"manage.resume_hint": "Startet Hinweise und Messwerte wieder",
	"manage.resume_button": "Fortsetzen",
	"manage.delete": "Pflanze löschen",
	"manage.delete_hint": "Entfernt die Pflanze mit allen Daten",
	"manage.delete_button": "Löschen",
	"api_error.busy": "Smart Plants schließt gerade noch eine Änderung an dieser Pflanze ab. Versuche es gleich noch einmal.",
	"api_error.conflict": "Inzwischen hat sich etwas geändert. Prüfe die Angaben und versuche es noch einmal.",
	"api_error.limit": "Für eine weitere Pflanze ist kein Platz. Smart Plants behält nur eine begrenzte Zahl an Pflanzen und archivierten Pflanzen. Lösche eine, die du nicht mehr brauchst, und versuche es dann noch einmal.",
	"manage.retire": "Pflanze archivieren",
	"manage.retire_hint": "Behält Fotos und Pflegeverlauf, gibt die Sensoren frei",
	"manage.retire_button": "Archivieren",
	"manage.retire_menu": "Pflanze archivieren…",
	"dialog.delete_retire_hint": "Wenn du Foto und Pflegeverlauf behalten willst, archiviere die Pflanze stattdessen.",
	"dialog.delete_retire_instead": "Stattdessen archivieren",
	"dialog.retire_title": "{name} archivieren?",
	"dialog.retire_body": "Entfernt das Gerät und gibt die Sensoren frei. Fotos und Pflegeverlauf bleiben im Archiv.",
	"dialog.retire_automations_one": "{count} Automatisierung nutzt Entitäten dieser Pflanze und funktioniert dann nicht mehr.",
	"dialog.retire_automations_other": "{count} Automatisierungen nutzen Entitäten dieser Pflanze und funktionieren dann nicht mehr.",
	"dialog.retire_confirm": "Archivieren",
	"archive.menu": "Archiv",
	"archive.title": "Archiv",
	"archive.loading": "Archiv wird geladen…",
	"archive.empty": "Das Archiv ist leer.",
	"archive.date_range": "{start} – {end}",
	"archive.fact_acquired": "Erworben",
	"archive.fact_added": "Hinzugefügt",
	"archive.fact_retired": "Archiviert",
	"archive.fact_monitored": "Überwacht",
	"archive.years_one": "{count} Jahr",
	"archive.years_other": "{count} Jahre",
	"archive.months_one": "{count} Monat",
	"archive.months_other": "{count} Monate",
	"archive.duration_both": "{years}, {months}",
	"archive.days_one": "{count} Tag",
	"archive.days_other": "{count} Tage",
	"archive.less_than_day": "Weniger als ein Tag",
	"archive.care_count": "{kind}: {count}",
	"archive.care_heading": "Pflegeverlauf",
	"archive.restore": "Wiederherstellen",
	"archive.delete": "Endgültig löschen",
	"archive.retired_toast": "{name} archiviert",
	"archive.retired_new_plant": "Neue Pflanze mit diesen Sensoren",
	"archive.retired_open": "Öffnen",
	"archive.restored_toast": "{name} wiederhergestellt",
	"archive.deleted_toast": "{name} endgültig gelöscht",
	"archive.restore_title": "{name} wiederherstellen?",
	"archive.restore_body": "Kommt mit Fotos, Pflegeverlauf, Art und Sensoren zurück. Eigene Schwellenwerte und Pflegeaufgaben werden nicht wiederhergestellt.",
	"archive.restore_name": "Name",
	"archive.restore_name_taken": "Es gibt schon eine Pflanze namens {name}.",
	"archive.restore_name_required": "Gib einen Namen ein.",
	"archive.restore_name_length": "Gib einen Namen mit höchstens 200 Zeichen ein.",
	"archive.restore_in_use": "Diese Sensoren nutzen jetzt andere Pflanzen:",
	"archive.restore_share": "Auch für diese Pflanze verwenden",
	"archive.restore_missing": "Diese Sensoren gibt es nicht mehr, sie werden weggelassen:",
	"archive.restore_area_missing": "Den Bereich {area} gibt es nicht mehr. Die Pflanze bekommt keinen Bereich.",
	"archive.restore_without": "Ohne sie wiederherstellen",
	"archive.restore_confirm": "Wiederherstellen",
	"archive.restore_changed": "Inzwischen hat eine andere Pflanze diesen Namen oder einen Sensor übernommen. Prüfe die Angaben und stelle die Pflanze dann wieder her.",
	"archive.restore_blocked_limit": "Smart Plants verwaltet schon so viele Pflanzen, wie es kann. Lösche zuerst eine Pflanze.",
	"archive.restore_blocked_busy": "Das alte Gerät wird noch entfernt. Versuche es gleich noch einmal.",
	"archive.delete_title": "{name} endgültig löschen?",
	"archive.delete_body": "Fotos und Pflegeverlauf werden entfernt. Das lässt sich nicht rückgängig machen.",
	"archive.delete_confirm": "Endgültig löschen",
	"plant_card.retired_body": "{name} wurde archiviert.",
	"care_task_type.fertilize": "Düngen",
	"care_task_type.prune": "Schneiden",
	"care_task_type.repot": "Umtopfen",
	"care_task_type.pests": "Auf Schädlinge prüfen",
	"care_task_type.winter_protection": "Winterschutz",
	"care_task_type.custom": "Eigene Aufgabe",
	"care_plan.heading": "Pflegeplan",
	"care_plan.add_task": "Aufgabe hinzufügen",
	"care_plan.full": "Höchstens 20 Aufgaben pro Pflanze.",
	"care_plan.tasks_label": "Pflegeaufgaben",
	"care_plan.empty": "Lass dich ans Düngen, Umtopfen und mehr erinnern.",
	"care_plan.last_done": "Zuletzt: {date}",
	"care_plan.never_done": "Noch nicht erledigt",
	"care_plan.done": "Erledigt",
	"care_plan.done_label": "{name} als erledigt markieren",
	"care_plan.task_menu": "Optionen für {name}",
	"care_plan.menu_mark_done": "Als erledigt markieren …",
	"care_plan.menu_skip": "Diesmal überspringen",
	"care_plan.menu_edit": "Bearbeiten",
	"care_plan.menu_automate": "Automatisieren …",
	"care_plan.menu_delete": "Löschen",
	"care_plan.month_range": "{start}–{end}",
	"care_plan.schedule_yearly": "Einmal im Jahr, {months}",
	"care_plan.every_days_one": "Jeden Tag",
	"care_plan.every_days_other": "Alle {count} Tage",
	"care_plan.every_weeks_one": "Jede Woche",
	"care_plan.every_weeks_other": "Alle {count} Wochen",
	"care_plan.every_months_one": "Jeden Monat",
	"care_plan.every_months_other": "Alle {count} Monate",
	"care_plan.every_years_one": "Jedes Jahr",
	"care_plan.every_years_other": "Alle {count} Jahre",
	"care_plan.schedule_growing_only": "{every} · nur in der Wachstumszeit",
	"care_plan.overdue_one": "1 Tag überfällig",
	"care_plan.overdue_other": "{count} Tage überfällig",
	"care_plan.due_today": "Heute fällig",
	"care_plan.due_until": "Fällig bis {date}",
	"care_plan.resting_until": "Ruht bis {date}",
	"care_plan.done_this_year": "Für dieses Jahr erledigt",
	"care_plan.skipped_this_year": "Dieses Jahr übersprungen",
	"care_plan.missed_this_year": "Dieses Jahr verpasst",
	"care_plan.from_date": "Ab {date}",
	"care_plan.tomorrow": "Morgen",
	"care_plan.in_days_one": "In 1 Tag",
	"care_plan.in_days_other": "In {count} Tagen",
	"care_plan.in_weeks_one": "In 1 Woche",
	"care_plan.in_weeks_other": "In {count} Wochen",
	"care_plan.in_months_one": "In 1 Monat",
	"care_plan.in_months_other": "In {count} Monaten",
	"care_plan.error_name_required": "Gib einen Namen für diese Aufgabe ein.",
	"care_plan.error_name_length": "Verwende höchstens 60 Zeichen.",
	"care_plan.error_months": "Wähle mindestens einen Monat.",
	"care_plan.error_every": "Gib eine ganze Zahl von 1 bis 999 ein.",
	"care_plan.error_instructions_length": "Verwende höchstens 4.000 Zeichen.",
	"care_plan.error_last_done": "Gib ein gültiges Datum ein.",
	"care_plan.error_last_done_future": "Das Datum darf nicht in der Zukunft liegen.",
	"care_plan.error_task_gone": "Diese Aufgabe gibt es nicht mehr. Sie wurde vielleicht an anderer Stelle gelöscht.",
	"care_plan.error_overlap": "Diese Aufgabe wurde während deiner Bearbeitung an anderer Stelle geändert: {fields}. Für diese Felder zeigt das Formular weiterhin deine Werte, die anderen Felder zeigen die andere Änderung. Speichere erneut, um deine Werte zu übernehmen, oder brich ab, um die andere Änderung zu behalten.",
	"care_plan.overlap_name": "Name",
	"care_plan.overlap_schedule": "Fälligkeit",
	"care_plan.overlap_instructions": "Anleitung",
	"care_plan.overlap_baseline_done_on": "zuletzt erledigt",
	"care_plan.summary_pick_months": "Einmal im Jahr · wähle die Monate",
	"care_plan.summary_enter_interval": "Wiederkehrend · gib an, wie oft",
	"care_plan.add_title": "Pflegeaufgabe hinzufügen",
	"care_plan.edit_title": "Pflegeaufgabe bearbeiten",
	"care_plan.add_intro": "Woran möchtest du erinnert werden?",
	"care_plan.suggestions_for": "Vorschläge für",
	"care_plan.suggestion_source": "OpenPlantBook · {topic}",
	"care_plan.note_fertilization": "Düngen",
	"care_plan.note_pruning": "Schneiden",
	"care_plan.suggestion_add": "Aufgabe „{name}“ hinzufügen",
	"care_plan.show_more": "Mehr anzeigen",
	"care_plan.show_less": "Weniger anzeigen",
	"care_plan.from_scratch": "Oder ohne Vorlage beginnen",
	"care_plan.note_hint": "OpenPlantBook hat einen Pflegehinweis dazu",
	"care_plan.note_use": "Als Anleitung übernehmen",
	"care_plan.note_applied": "Von OpenPlantBook",
	"care_plan.preset_exists": "Schon im Pflegeplan",
	"care_plan.preset_custom": "Eigener Name und eigener Zeitplan",
	"care_plan.name": "Name",
	"care_plan.name_optional": "Name (optional)",
	"care_plan.when_due": "Wann ist sie fällig?",
	"care_plan.mode_interval": "Wiederkehrend",
	"care_plan.mode_yearly": "Einmal im Jahr",
	"care_plan.every": "Alle",
	"care_plan.unit": "Einheit",
	"care_plan.unit_days": "Tage",
	"care_plan.unit_weeks": "Wochen",
	"care_plan.unit_months": "Monate",
	"care_plan.unit_years": "Jahre",
	"care_plan.growing_only": "Nur in der Wachstumszeit",
	"care_plan.growing_only_hint": "Wartet während der Ruhezeit ({months}).",
	"care_plan.months": "Monate",
	"care_plan.months_hint": "Wähle den ersten Monat, dann den letzten.",
	"care_plan.instructions": "Anleitung (optional)",
	"care_plan.instructions_placeholder": "Was zu tun ist, wird bei der Aufgabe angezeigt",
	"care_plan.more_options": "Weitere Optionen",
	"care_plan.last_done_field": "Zuletzt erledigt",
	"care_plan.last_done_hint": "Leer lassen, wenn sie jetzt fällig ist.",
	"care_plan.delete": "Löschen",
	"care_plan.back": "Zurück",
	"care_plan.save": "Speichern",
	"care_plan.close": "Schließen",
	"care_plan.confirm_delete": "{name} löschen? Automatisierungen, die sie nutzen, funktionieren dann nicht mehr.",
	"care_plan.added_toast": "{name} zum Pflegeplan hinzugefügt",
	"care_plan.saved_toast": "{name} gespeichert",
	"care_plan.done_toast": "{name} als erledigt markiert",
	"care_plan.skipped_toast": "{name} diesmal übersprungen",
	"care_plan.deleted_toast": "{name} gelöscht",
	"care_plan.undo": "Rückgängig",
	"care_plan.form_also_marks": "Markiert auch {name} als erledigt.",
	"care_plan.automate_title": "„{name}“ automatisieren",
	"care_plan.automate_intro": "Nutze diese Entitäten in Automatisierungen.",
	"care_plan.automate_due": "An, solange {name} fällig ist",
	"care_plan.automate_next": "Nächster Fälligkeitstermin",
	"care_plan.automate_next_disabled": "Standardmäßig deaktiviert.",
	"care_plan.automate_care_due": "An, solange eine Pflegeaufgabe dieser Pflanze fällig ist",
	"care_plan.automate_missing": "Entität noch nicht gefunden. Lade die Seite gleich neu.",
	"care_plan.automate_action_before": "Als erledigt markieren mit der Aktion ",
	"care_plan.automate_action_after": ".",
	"care_plan.open_automation_editor": "Automatisierungseditor öffnen",
	"care_plan.copy": "{entity} kopieren",
	"care_plan.copied": "{entity} kopiert",
	"care_plan.copy_failed": "Kopieren fehlgeschlagen. Markiere die Entitäts-ID und kopiere sie selbst.",
	"care_plan.line_more": "{names} +{count}",
	"care_plan.plan_menu": "Optionen für den Pflegeplan",
	"care_plan.rest_set": "Ruhezeit festlegen",
	"care_plan.rest_edit": "Ruhezeit bearbeiten",
	"care_plan.rest_period": "Ruhezeit",
	"care_plan.rest_months_label": "Ruhemonate: {months}",
	"care_plan.edit": "Bearbeiten",
	"care_plan.growing_season": "Wachstumszeit",
	"care_plan.rest_all_running": "alle Aufgaben laufen weiter",
	"care_plan.rest_tasks_off_one": "1 Aufgabe ruht während der Ruhezeit",
	"care_plan.rest_tasks_off_other": "{count} Aufgaben ruhen während der Ruhezeit",
	"care_plan.rest_tasks_off_now_one": "1 Aufgabe ruht",
	"care_plan.rest_tasks_off_now_other": "{count} Aufgaben ruhen",
	"care_plan.rest_intro": "Monate mit wenig Wachstum, etwa der Winter bei Freilandpflanzen.",
	"care_plan.rest_months": "Ruhemonate",
	"care_plan.rest_off_heading": "Ruht während der Ruhezeit",
	"care_plan.rest_no_repeating": "Noch keine wiederkehrenden Aufgaben.",
	"care_plan.rest_remove": "Entfernen",
	"care_plan.rest_error_months": "Wähle die Ruhemonate.",
	"care_plan.rest_error_whole_year": "Eine Ruhezeit kann nicht das ganze Jahr umfassen.",
	"care_plan.rest_saved_toast": "Ruhezeit gespeichert",
	"care_plan.rest_removed_toast": "Ruhezeit entfernt",
	"care_plan.due_chips_label": "Fällige Pflege",
	"care_plan.more_due": "und {count} weitere fällig",
	"care_plan.schedule_reading": "{rule} · {source}",
	"care_plan.condition_below": "Unter {value}",
	"care_plan.condition_above": "Über {value}",
	"care_plan.due_now": "Fällig",
	"care_plan.reading_due": "Fällig · {reading}",
	"care_plan.reading_still_cold": "noch kalt",
	"care_plan.reading_still_warm": "noch warm",
	"care_plan.reading_until_above": "bis über {value}",
	"care_plan.reading_until_below": "bis unter {value}",
	"care_plan.reading_done_on": "Erledigt am {date} · {until}",
	"care_plan.reading_waiting": "Wartet · {until}",
	"care_plan.reading_none": "Kein Messwert",
	"care_plan.reading_below_since": "Unter {value} seit {since} · fällig um {time}",
	"care_plan.reading_above_since": "Über {value} seit {since} · fällig um {time}",
	"care_plan.reading_not_needed": "Nicht nötig · {reading}",
	"care_plan.reading_not_needed_plain": "Nicht nötig",
	"care_plan.error_source": "Wähle einen Sensor.",
	"care_plan.error_value": "Gib eine Zahl ein.",
	"care_plan.error_for_hours": "Gib Stunden von 0 bis 72 in ganzen Minuten ein.",
	"care_plan.error_reset_below": "Gib den Wert oder eine höhere Zahl ein.",
	"care_plan.error_reset_above": "Gib den Wert oder eine niedrigere Zahl ein.",
	"care_plan.summary_pick_source": "Messwert · wähle einen Sensor",
	"care_plan.subject_temperature": "die Temperatur",
	"care_plan.subject_soil_temperature": "die Bodentemperatur",
	"care_plan.subject_humidity": "die Luftfeuchte",
	"care_plan.subject_moisture": "die Bodenfeuchte",
	"care_plan.subject_illuminance": "das Licht",
	"care_plan.subject_conductivity": "der Düngergehalt",
	"care_plan.subject_co2": "der CO₂-Wert",
	"care_plan.summary_below": "Wenn {subject} unter {value} liegt",
	"care_plan.summary_above": "Wenn {subject} über {value} liegt",
	"care_plan.summary_below_enter": "Wenn {subject} unter … liegt · gib einen Wert ein",
	"care_plan.summary_above_enter": "Wenn {subject} über … liegt · gib einen Wert ein",
	"care_plan.summary_for_hours_one": "für 1 Std.",
	"care_plan.summary_for_hours_other": "für {count} Std.",
	"care_plan.summary_again_above": "wieder fällig über {value}",
	"care_plan.summary_again_below": "wieder fällig unter {value}",
	"care_plan.mode_reading": "Messwert",
	"care_plan.reading": "Messwert",
	"care_plan.reading_choose": "Sensor wählen",
	"care_plan.reading_group_plant": "Sensoren dieser Pflanze",
	"care_plan.reading_group_other": "Anderer Sensor",
	"care_plan.reading_other": "Beliebiger anderer Sensor …",
	"care_plan.reading_role_value": "{role} · {value}",
	"care_plan.reading_sensor": "Sensor",
	"care_plan.reading_no_sensors": "Keine Sensoren mit Zahlenwert",
	"care_plan.due_when": "Fällig wenn",
	"care_plan.below": "Unter",
	"care_plan.above": "Über",
	"care_plan.value": "Wert",
	"care_plan.value_placeholder": "z. B. 5",
	"care_plan.min_temp_hint": "OpenPlantBook: mindestens {value}",
	"care_plan.min_temp_use": "Übernehmen",
	"care_plan.min_temp_use_label": "OpenPlantBook-Minimum von {value} übernehmen",
	"care_plan.min_temp_applied": "Aus der Mindesttemperatur von OpenPlantBook.",
	"care_plan.more_options_reading": "Verzögerung, wieder fällig",
	"care_plan.for_hours": "Erst nach (optional)",
	"care_plan.hours": "Std.",
	"care_plan.for_hours_hint": "Wie lange der Messwert dort bleiben muss.",
	"care_plan.reset_after_above": "Wieder fällig nach über",
	"care_plan.reset_after_below": "Wieder fällig nach unter",
	"care_plan.reset_hint": "Nach „Erledigt“ wartet die Aufgabe, bis der Messwert diesen Wert erreicht.",
	"care_plan.preset_winter": "Wenn es kalt wird",
	"care_plan.preset_winter_needs_source": "Braucht einen Temperatursensor oder eine Wettervorhersage",
	"care_plan.note_min_temperature": "Mindesttemperatur",
	"care_plan.grows_above": "Wächst ab {value}",
	"care_plan.suggestion_add_winter": "Winterschutz hinzufügen",
	"care_plan.reading_group_forecast": "Wettervorhersage",
	"care_plan.reading_group_forecast_entity": "Wettervorhersage · {name}",
	"care_plan.forecast_row_low": "Tiefsttemperatur · {window}",
	"care_plan.forecast_row_high": "Höchsttemperatur · {window}",
	"care_plan.forecast_window_24": "nächste 24 Std.",
	"care_plan.forecast_window_48": "nächste 2 Tage",
	"care_plan.forecast_window_72": "nächste 3 Tage",
	"care_plan.forecast_window_long_24": "nächsten 24 Stunden",
	"care_plan.forecast_window_long_48": "nächsten 2 Tage",
	"care_plan.forecast_window_long_72": "nächsten 3 Tage",
	"care_plan.subject_forecast_low": "der vorhergesagte Tiefstwert der {window}",
	"care_plan.subject_forecast_high": "der vorhergesagte Höchstwert der {window}",
	"care_plan.forecast_rule_low_below": "Vorhergesagter Tiefstwert unter {value}",
	"care_plan.forecast_rule_low_above": "Vorhergesagter Tiefstwert über {value}",
	"care_plan.forecast_rule_high_below": "Vorhergesagter Höchstwert unter {value}",
	"care_plan.forecast_rule_high_above": "Vorhergesagter Höchstwert über {value}",
	"care_plan.forecast_value": "Vorhersage {value}",
	"care_plan.forecast_none": "Keine Vorhersage",
	"care_plan.forecast_short": "Vorhersage nur bis {time}",
	"care_plan.weather_entity": "Wetter-Entität",
	"care_plan.error_weather_missing": "Wetter-Entität nicht gefunden. Wähle eine andere.",
	"care_plan.error_weather_unit": "Diese Wetter-Entität meldet keine Temperatureinheit. Wähle eine andere.",
	"care_plan.look_ahead": "Vorausschau",
	"care_plan.look_ahead_24": "Nächste 24 Stunden",
	"care_plan.look_ahead_48": "Nächste 2 Tage",
	"care_plan.look_ahead_72": "Nächste 3 Tage",
	"care_plan.look_ahead_hint": "Kürzere Zeiträume sind verlässlicher.",
	"care_plan.more_options_forecast": "Vorausschau, wieder fällig",
	"overview.tile_care": "Pflege fällig",
	"card.care_due": "Pflege: {tasks}",
	"card.care_overdue": "überfällig",
	"snooze.menu": "Hinweise stummschalten…",
	"snooze.menu_change": "Stummschaltung ändern…",
	"snooze.title": "Hinweise für {name} stummschalten",
	"snooze.title_change": "Stummschaltung für {name} ändern",
	"snooze.intro": "Benachrichtigungen von Smart Plants warten, bis die Stummschaltung endet.",
	"snooze.current": "Stummgeschaltet bis {date}",
	"snooze.choices": "Stummschalten für",
	"snooze.preset_1": "1 Tag",
	"snooze.preset_3": "3 Tage",
	"snooze.preset_7": "1 Woche",
	"snooze.preset_14": "2 Wochen",
	"snooze.preset_date": "Bis Datum…",
	"snooze.preset_until": "Bis {date}",
	"snooze.date_label": "Letzter stummgeschalteter Tag",
	"snooze.date_hint": "Nach diesem Tag gibt es wieder Hinweise.",
	"snooze.error_date": "Wähle einen Tag zwischen morgen und heute in einem Jahr.",
	"snooze.confirm": "Stummschalten",
	"snooze.resume": "Fortsetzen",
	"snooze.resume_label": "Hinweise für {name} fortsetzen",
	"snooze.chip": "Stummgeschaltet bis {date}",
	"snooze.menu_all": "Alle Pflanzen stummschalten…",
	"snooze.title_all": "Alle Pflanzen stummschalten",
	"snooze.all_summary_one": "Schaltet {count} Pflanze stumm.",
	"snooze.all_summary_other": "Schaltet {count} Pflanzen stumm.",
	"snooze.all_paused": "Pausierte Pflanzen bleiben außen vor.",
	"snooze.all_kept_one": "{count} Pflanze ist schon länger stummgeschaltet.",
	"snooze.all_kept_other": "{count} Pflanzen sind schon länger stummgeschaltet.",
	"snooze.all_none": "Alle Pflanzen sind schon länger stummgeschaltet und behalten ihr Ende.",
	"snooze.resume_all": "Alle fortsetzen",
	"snooze.resume_all_hint_one": "Beendet die Stummschaltung von {count} Pflanze.",
	"snooze.resume_all_hint_other": "Beendet die Stummschaltung von {count} Pflanzen.",
	"snooze.all_done_one": "{count} Pflanze bis {date} stummgeschaltet",
	"snooze.all_done_other": "{count} Pflanzen bis {date} stummgeschaltet",
	"snooze.all_resumed_one": "Hinweise für {count} Pflanze fortgesetzt",
	"snooze.all_resumed_other": "Hinweise für {count} Pflanzen fortgesetzt",
	"snooze.all_unchanged": "Keine Pflanze geändert",
	"snooze.all_undone": "Vorherige Stummschaltungen wiederhergestellt",
	"snooze.all_undone_kept_one": "Vorherige Stummschaltungen wiederhergestellt. {count} Pflanze wurde inzwischen geändert und behält ihre Stummschaltung.",
	"snooze.all_undone_kept_other": "Vorherige Stummschaltungen wiederhergestellt. {count} Pflanzen wurden inzwischen geändert und behalten ihre Stummschaltung.",
	"snooze.all_undo_none": "Nichts wiederhergestellt: Jede Pflanze wurde inzwischen geändert und behält ihre Stummschaltung.",
	"snooze.undo": "Rückgängig",
	"notifications.title": "Benachrichtigungen",
	"notifications.add": "Benachrichtigung hinzufügen",
	"notifications.add_title": "Neue Benachrichtigung",
	"notifications.loading": "Benachrichtigungen werden geladen…",
	"notifications.toggle_on_failed": "{name} konnte nicht eingeschaltet werden: {error}",
	"notifications.toggle_off_failed": "{name} konnte nicht ausgeschaltet werden: {error}",
	"notifications.intro": "Benachrichtigungen werden als Automatisierungen gespeichert.",
	"notifications.existing": "Deine Benachrichtigungen",
	"notifications.last_sent": "Zuletzt gesendet {time}",
	"notifications.never_sent": "Noch nicht gesendet",
	"notifications.edit": "Bearbeiten",
	"notifications.edit_label": "{name} bearbeiten",
	"notifications.covers": "Für {plants}",
	"notifications.covers_all": "Für alle Pflanzen",
	"notifications.covers_none": "Die gewählten Pflanzen wurden entfernt",
	"notifications.empty_heading": "Noch keine Benachrichtigungen",
	"notifications.empty_body": "Erhalte einen täglichen Bericht oder eine Nachricht, wenn eine Pflanze Wasser braucht.",
	"notifications.empty_action": "Jetzt einrichten",
	"notifications.kind": "Benachrichtigung",
	"notifications.daily": "Täglicher Pflanzenbericht",
	"notifications.daily_help": "Kommt nur, wenn etwas ansteht.",
	"notifications.daily_time": "Uhrzeit",
	"notifications.water": "Sofort melden, wenn eine Pflanze Wasser braucht",
	"notifications.water_delay": "Nach",
	"notifications.delay_none": "Sofort",
	"notifications.quiet": "Ruhezeit",
	"notifications.quiet_help": "Der tägliche Bericht nennt die Pflanze trotzdem.",
	"notifications.quiet_from": "Von",
	"notifications.quiet_to": "Bis",
	"notifications.plants": "Pflanzen",
	"notifications.plants_all": "Alle Pflanzen",
	"notifications.plants_choose": "Pflanzen auswählen",
	"notifications.error_no_plants": "Wähle mindestens eine Pflanze aus.",
	"notifications.send_to": "Senden an",
	"notifications.group_entities": "Benachrichtigungsentitäten",
	"notifications.group_services": "Benachrichtigungsdienste",
	"notifications.persistent": "Home-Assistant-Benachrichtigung",
	"notifications.open_editor": "Im Automatisierungseditor öffnen",
	"notifications.exists": "Diese Benachrichtigung gibt es schon.",
	"notifications.yaml_help": "Braucht die übliche automations.yaml. Sonst kopiere das YAML aus dem Editor in deine eigenen Dateien.",
	"notifications.editor_fallback": "Der Automatisierungseditor konnte nicht vorausgefüllt werden. Füge den Smart-Plants-Auslöser und eine Benachrichtigungsaktion selbst hinzu.",
	"notifications.alias_daily": "Smart Plants: täglicher Pflanzenbericht",
	"notifications.alias_water": "Smart Plants: Pflanze braucht Wasser",
	"notifications.description_daily": "Erstellt in Smart Plants → Benachrichtigungen. Schickt eine kurze Liste der Pflanzen, die Wasser brauchen, Probleme oder fällige Pflegeaufgaben haben.",
	"notifications.description_water": "Erstellt in Smart Plants → Benachrichtigungen. Schickt eine Nachricht, wenn eine Pflanze seit {delay} Wasser braucht. Stummgeschaltete Pflanzen melden sich, wenn die Stummschaltung endet.",
	"notifications.description_water_now": "Erstellt in Smart Plants → Benachrichtigungen. Schickt eine Nachricht, wenn eine Pflanze Wasser braucht. Stummgeschaltete Pflanzen melden sich, wenn die Stummschaltung endet.",
	"notifications.msg_water_title": "{plant} braucht Wasser",
	"notifications.msg_water_body": "Gieß sie, wenn du dazu kommst.",
	"plant_card.name": "Smart Plants Pflanzenkarte",
	"plant_card.description": "Eine Pflanze mit Status, Bodenfeuchte, Messwerten und einer Schaltfläche „Gegossen“.",
	"plant_card.missing_title": "Pflanze nicht gefunden",
	"plant_card.missing_body": "Bearbeite die Karte und wähle eine andere Pflanze.",
	"plant_card.no_plant": "Wähle im Karteneditor eine Pflanze.",
	"plant_card.care_due": "Pflege fällig",
	"plant_card.paused": "Die Überwachung ist pausiert",
	"plant_card.open_label": "{name} in Smart Plants öffnen",
	"plant_card.details_label": "Details zu {name} anzeigen",
	"plant_card.unauthorized": "Du darfst keine Pflege eintragen",
	"plant_card.load_error": "Die Pflanzenkarte konnte nicht geladen werden. Gleich folgt ein neuer Versuch.",
	"plant_card.log_failed": "Gießen für {name} konnte nicht eingetragen werden",
	"plant_card.undo_failed": "Gießen für {name} konnte nicht entfernt werden",
	"plant_card.editor_plant": "Pflanze",
	"plant_card.editor_show_readings": "Messwerte anzeigen",
	"plant_card.editor_show_readings_help": "Feuchtebalken und Messwert-Chips",
	"plant_card.editor_show_watering": "Schaltfläche „Gegossen“ anzeigen",
	"plant_card.editor_show_watering_help": "Trägt Gießen für diese Pflanze ein",
	"winter.add": "Winterwerte hinzufügen",
	"winter.add_hint": "Andere Schwellenwerte für die kalten Monate, zum Beispiel in einer kühlen Garage.",
	"winter.title": "Winterwerte",
	"winter.active_now": "Gerade aktiv",
	"winter.when_both": "Gelten in der Ruhezeit ({months}) oder solange der Standort Winterquartier ist.",
	"winter.when_rest": "Gelten in der Ruhezeit ({months}).",
	"winter.when_storage": "Gelten, solange der Standort Winterquartier ist.",
	"winter.next": "Nächstes Mal ab {date} (Ruhezeit).",
	"winter.never": "Lege eine Ruhezeit oder das Winterquartier fest, damit sie gelten.",
	"winter.change_placement": "Standort ändern",
	"winter.same_summary": "{check}: wie sonst",
	"winter.change": "{check} {winter} statt {normal}",
	"winter.no_alert": "keine Warnung",
	"winter.no_alert_short": "Keine Warnung",
	"winter.edit": "Winterwerte bearbeiten",
	"winter.remove": "Entfernen",
	"winter.remove_title": "Winterwerte entfernen?",
	"winter.remove_body": "{name} nutzt dann das ganze Jahr wieder die normalen Werte.",
	"winter.removed": "Winterwerte entfernt",
	"winter.restored": "Winterwerte wiederhergestellt",
	"winter.undo_failed": "Die Winterwerte konnten nicht zurückgeholt werden. Füge sie unter Einstellungen erneut hinzu.",
	"winter.undo": "Rückgängig",
	"winter.saved": "Winterwerte gespeichert.",
	"winter.editor_title": "Winterwerte für {name}",
	"winter.editor_intro": "Ersetzen im Winter die normalen Werte.",
	"winter.editor_when": "Wann: {when}",
	"winter.field_cold": "Zu kalt unter",
	"winter.field_hot": "Zu warm über",
	"winter.field_light": "Mindestens",
	"winter.field_low": "Zu niedrig unter",
	"winter.field_high": "Zu hoch über",
	"winter.field_dry": "Zu trocken unter",
	"winter.field_damp": "Zu feucht über",
	"winter.same": "Wie sonst",
	"winter.normally": "Sonst {value}",
	"winter.light_off_hint": "0 = keine Licht-Warnung",
	"winter.suggest_temperature": "Vorschlag: {value}, so viel Kälte verträgt {species} gerade noch (OpenPlantBook).",
	"winter.suggest_moisture": "Vorschlag: {min} und {target}",
	"winter.suggest_light": "Vorschlag: 0 lx (kein Lichthinweis)",
	"winter.suggest_conductivity": "Vorschlag: {value}",
	"winter.use": "Übernehmen",
	"winter.warn_survival": "Kälter, als {species} verträgt ({value}).",
	"winter.error_temperature": "„Zu kalt unter“ muss deutlich unter „Zu warm über“ liegen, zwischen {min} und {max} {unit}.",
	"winter.error_soil_temperature": "„Zu kalt unter“ muss deutlich unter „Zu warm über“ liegen, zwischen {min} und {max} {unit}.",
	"winter.error_moisture": "Nutze ganze Zahlen von 1 bis 99, die von „Braucht Wasser unter“ über „Ideal“ bis „Zu nass über“ ansteigen, vom ersten bis zum letzten Wert mindestens 4 % auseinander.",
	"winter.error_light": "Gib einen Wert von 0 bis {max} lx ein.",
	"winter.error_conductivity": "„Zu niedrig unter“ muss deutlich unter „Zu hoch über“ liegen, zwischen 0 und 10.000 µS/cm.",
	"winter.error_humidity": "„Zu trocken unter“ muss deutlich unter „Zu feucht über“ liegen, zwischen 0 und 100 %.",
	"winter.error_empty": "Gib einen Wert ein.",
	"winter.changed_elsewhere": "Die Winterwerte wurden an anderer Stelle geändert. Felder, die du nicht geändert hast, zeigen jetzt die neuen Werte. Prüfe sie und speichere erneut.",
	"winter.conflict": "Diese Pflanze wurde an anderer Stelle geändert. Schließe den Dialog und prüfe die Änderungen, bevor du speicherst.",
	"winter.save": "Winterwerte speichern",
	"winter.chip_until": "Winterwerte bis Ende {month}",
	"winter.chip_storage": "Winterwerte · Winterquartier",
	"winter.reason_rest": "Winterwerte gelten in der Ruhezeit ({months}):",
	"winter.reason_storage": "Winterwerte gelten im Winterquartier:",
	"winter.reason_storage_rest": "Winterwerte gelten im Winterquartier und in der Ruhezeit ({months}):",
	"winter.paused": "Sie gelten nicht, solange die Pflanze pausiert ist.",
	"winter.range_tooltip": "Winterwert. Sonst {normal}.",
	"winter.icon_label": "Winterwerte aktiv",
	"winter.hint_storage": "Im Winterquartier?",
	"care_photos.add": "Foto hinzufügen",
	"care_photos.add_menu": "Fotos hinzufügen",
	"care_photos.entry_full": "Höchstens {max} Fotos pro Eintrag.",
	"care_photos.plant_full": "Fotolimit erreicht ({max}). Entferne ältere Fotos, um neue hinzuzufügen.",
	"care_photos.drop": "Fotos hier ablegen",
	"care_photos.list_label": "Fotos dieses Eintrags",
	"care_photos.item_picked": "Foto {index}, noch nicht hochgeladen",
	"care_photos.item_stored": "Foto {index}, gespeichert",
	"care_photos.item_removed": "Foto {index}, wird beim Speichern entfernt",
	"care_photos.item_waiting": "Foto {index}, wartet auf das Hochladen",
	"care_photos.item_uploading": "Foto {index}, wird hochgeladen, {percent}",
	"care_photos.item_done": "Foto {index}, hochgeladen",
	"care_photos.item_failed": "Foto {index}, Hochladen fehlgeschlagen",
	"care_photos.item_preparing": "Foto {index}, wird vorbereitet",
	"care_photos.remove_item": "Foto {index} entfernen",
	"care_photos.keep_item": "Foto {index} behalten",
	"care_photos.after_save_one": "{count} Foto wird beim Speichern hochgeladen.",
	"care_photos.after_save_other": "{count} Fotos werden beim Speichern hochgeladen.",
	"care_photos.preparing_one": "{count} Foto wird vorbereitet …",
	"care_photos.preparing_other": "{count} Fotos werden vorbereitet …",
	"care_photos.uploading": "Foto {index} von {count} wird hochgeladen, {percent}",
	"care_photos.saved_one": "{kind} mit {count} Foto gespeichert.",
	"care_photos.saved_other": "{kind} mit {count} Fotos gespeichert.",
	"care_photos.failed": "{kind} ist gespeichert. Foto {index} von {count} konnte nicht hochgeladen werden: {reason}",
	"care_photos.failed_many": "{kind} ist gespeichert. {failed} von {count} Fotos konnten nicht hochgeladen werden: {reason}",
	"care_photos.retry": "Erneut hochladen",
	"care_photos.skip": "Überspringen",
	"care_photos.too_many_one": "Höchstens {max} Fotos pro Eintrag. {count} Foto wurde nicht hinzugefügt.",
	"care_photos.too_many_other": "Höchstens {max} Fotos pro Eintrag. {count} Fotos wurden nicht hinzugefügt.",
	"care_photos.unusable": "„{name}“ kann nicht verwendet werden: {reason}",
	"care_photos.low_disk": "Wenig Speicher frei ({free} MB). Trotzdem hochladen?",
	"care_photos.low_disk_upload": "Hochladen",
	"care_photos.error_disk_low": "Auf Home Assistant ist zu wenig Speicher frei für weitere Fotos. Schaffe Platz und versuche es dann erneut.",
	"care_photos.error_limit_total": "Smart Plants speichert schon {max} Fotos, mehr passen nicht. Entferne Fotos bei einer beliebigen Pflanze, um neue hinzuzufügen.",
	"care_photos.error_proxy": "Das Foto ist größer, als dein Proxy erlaubt (NGINX-Add-on: standardmäßig 1 MB).",
	"care_photos.error_too_large": "Das Foto ist größer, als Home Assistant annimmt.",
	"care_photos.error_timeout": "Zeitüberschreitung beim Hochladen.",
	"care_photos.error_cancelled": "Hochladen abgebrochen.",
	"care_photos.error_note_needs_text": "Gib einen Text ein oder lösche die Notiz.",
	"care_photos.entry": "{kind} am {date}",
	"care_photos.open": "Foto {index} von {count} öffnen: {entry}",
	"care_photos.alt": "Foto {index} von {count}, {entry}",
	"care_photos.alt_note": "Foto {index} von {count}, {entry}: {note}",
	"care_photos.more": "+{count}",
	"care_photos.filter": "Mit Fotos",
	"care_photos.viewer_title": "{kind} · {date}",
	"care_photos.position": "Foto {index} von {count}",
	"care_photos.close": "Foto schließen",
	"care_photos.previous": "Vorheriges Foto",
	"care_photos.next": "Nächstes Foto",
	"care_photos.options": "Foto-Optionen",
	"care_photos.download": "Herunterladen",
	"care_photos.remove": "Foto entfernen",
	"care_photos.remove_confirm": "Dieses Foto aus dem Eintrag „{kind}“ vom {date} entfernen? Dies kann nicht rückgängig gemacht werden.",
	"care_photos.removed": "Foto entfernt",
	"care_photos.load_failed": "Foto konnte nicht geladen werden",
	"care_photos.archive_count": "Fotos: {count}",
	"care_photos.undo_confirm_one": "Entfernt auch {count} Foto. Trotzdem?",
	"care_photos.undo_confirm_other": "Entfernt auch {count} Fotos. Trotzdem?",
	"care_photos.discard": "Verwerfen",
	"care_photos.error_in_progress": "Das Foto wird noch gespeichert. Versuche es gleich noch einmal.",
	"care_photos.leave_confirm": "Fotos dieser Pflanze sind noch nicht gespeichert. Trotzdem verlassen?",
	"care_photos.note_unknown": "Ob die Notiz gespeichert wurde, ist nicht bekannt. Versuche es erneut, um sie fertigzustellen, oder verwirf sie.",
	"care_photos.error_key_conflict": "Dieses Foto ist schon bei einem anderen Eintrag gespeichert und wurde deshalb weggelassen.",
	"care_photos.note_label": "Notiz (optional mit Foto)",
	"care_photos.item_picked_cropped": "Foto {index}, zugeschnitten, noch nicht hochgeladen",
	"care_photos.crop_item": "Foto {index} zuschneiden",
	"care_photos.crop_again": "Zuschnitt von Foto {index} ändern",
	"care_photos.open_item": "Foto {index} öffnen, um es zuzuschneiden",
	"care_photos.strip": "Alle Fotos dieser Ansicht",
	"timeline.watered_one": "Gießen",
	"timeline.watered_other": "{count}× gegossen",
	"timeline.range": "{from} – {to}",
	"timeline.age": "{years} J. {months} M.",
	"timeline.age_months": "{months} M.",
	"timeline.age_years": "{years} J.",
	"timeline.age_new": "< 1 M.",
	"timeline.title": "Pflege-Timeline",
	"timeline.entries": "Einträge",
	"timeline.plant": "Pflanze: {name}",
	"timeline.all_plants": "Alle Pflanzen",
	"timeline.retired": "Archiviert",
	"timeline.filter": "Filter",
	"timeline.filter_active_one": "Filter, {count} aktiv",
	"timeline.filter_active_other": "Filter, {count} aktiv",
	"timeline.kinds": "Pflegearten",
	"timeline.plain_waterings": "Gießen ohne Fotos",
	"timeline.photos_only": "Nur Einträge mit Fotos",
	"timeline.reset": "Zurücksetzen",
	"timeline.done": "Fertig",
	"timeline.reset_filters": "Filter zurücksetzen",
	"timeline.empty_title": "Noch keine Pflege erfasst",
	"timeline.empty": "Sobald du bei einer Pflanze Pflege erfasst, erscheint sie hier, für alle Pflanzen auf einen Blick.",
	"timeline.no_match": "Keine Einträge für diese Auswahl.",
	"timeline.no_photo_match": "Keine Einträge mit Fotos für diese Auswahl.",
	"timeline.only_waterings": "Bisher wurde nur Gießen erfasst.",
	"timeline.show_waterings": "Gießen anzeigen",
	"timeline.open_plant": "{name} öffnen",
	"timeline.age_new_long": "weniger als ein Monat",
	"timeline.loading": "Pflegeeinträge werden geladen…",
	"timeline.load_failed": "Die Pflege-Timeline konnte nicht geladen werden: {error}",
	"timeline.end": "Keine älteren Einträge",
	"timeline.more_failed": "Ältere Einträge konnten nicht geladen werden.",
	"care_photos.viewer_title_plant": "{plant} · {kind} · {date}",
	"care_photos.entry_plant": "{plant}: {kind} am {date}",
	"photo_review.title": "Fotos prüfen",
	"photo_review.photos": "Fotos",
	"photo_review.add": "Hinzufügen",
	"photo_review.done": "Fertig",
	"photo_review.close": "Schließen",
	"photo_review.discard_one": "Foto verwerfen",
	"photo_review.discard_other": "Fotos verwerfen",
	"photo_review.counter": "{index} / {count}",
	"photo_review.alt_cropped": "Foto {index} von {count}, zugeschnitten",
	"photo_review.show": "Foto {index} von {count} zeigen",
	"photo_review.cropped": "Foto {index} zugeschnitten",
	"photo_review.uncropped": "Foto {index} wieder ganz",
	"photo_review.crop_waiting": "Foto {index} wird zum Zuschneiden vorbereitet …",
	"photo_review.crop_unavailable": "Foto {index} lässt sich in diesem Browser nicht zuschneiden.",
	"photo_crop.failed": "„{name}“ ließ sich nicht zuschneiden und bleibt, wie es war: {reason}",
	"photo_crop.title": "Zuschneiden",
	"photo_crop.reset": "Zurücksetzen",
	"photo_crop.apply": "Übernehmen",
	"photo_crop.aspect": "Seitenverhältnis",
	"photo_crop.free": "Frei",
	"photo_crop.aspect_free": "Frei, ohne festes Seitenverhältnis",
	"photo_crop.aspect_square": "Quadratisch, 1:1",
	"photo_crop.aspect_landscape": "Querformat, 4:3",
	"photo_crop.aspect_portrait": "Hochformat, 3:4",
	"photo_crop.rotate": "Um 90° drehen",
	"photo_crop.frame": "Ausschnitt, {width} × {height} Pixel",
	"photo_crop.keys": "Pfeiltasten verschieben den Ausschnitt auf dem Foto, mit Umschalt in großen Schritten. Plus vergrößert das Foto, Minus verkleinert es. Escape bricht ab.",
	"photo_crop.corner_keys": "Pfeiltasten verschieben diese Ecke, mit Umschalt in großen Schritten.",
	"photo_crop.corner_nw": "Ecke oben links",
	"photo_crop.corner_ne": "Ecke oben rechts",
	"photo_crop.corner_sw": "Ecke unten links",
	"photo_crop.corner_se": "Ecke unten rechts",
	"photo_crop.hint_touch": "Ecken ziehen · Foto mit zwei Fingern zoomen · Foto mit einem Finger verschieben",
	"photo_crop.hint_mouse": "Ecken ziehen · Mausrad oder Trackpad-Zoom zoomt · Foto ziehen verschiebt es",
	"photo_crop.result": "Ausschnitt",
	"photo_crop.result_whole": "Ganzes Foto",
	"photo_crop.size": "{width} × {height} px",
	"photo_crop.live": "Ausschnitt {width} × {height} Pixel, {left} von links, {top} von oben",
	"photo_crop.live_rotated": "Um {degrees} Grad gedreht",
	"care.confirm_delete_photos_one": "„{kind}“ und das Foto löschen? Das kann nicht rückgängig gemacht werden.",
	"care.confirm_delete_photos_other": "„{kind}“ und die {count} Fotos löschen? Das kann nicht rückgängig gemacht werden.",
	"care_form.photos": "Fotos",
	"care_form.task_done": "{name} erledigt",
	"care_form.save": "Speichern",
	"care_form.done": "Erledigt",
	"care_form.saving": "Speichert…",
	"care_form.saved": "Gespeichert",
	"care_form.discard_q": "Verwerfen?",
	"care_form.discard_photos_q": "Fotos verwerfen?",
	"care_form.discard": "Verwerfen",
	"care_form.keep": "Weiter bearbeiten",
	"care_form.delete_note_one": "Notiz und Foto löschen?",
	"care_form.delete_note_other": "Notiz und {count} Fotos löschen?",
	"care_form.delete": "Löschen",
	"care_form.keep_note": "Behalten",
	"care_form.stale": "Woanders geändert.",
	"care_form.offline": "Nicht verfügbar.",
	"care_form.reload": "Neu laden",
	"care_form.show_older": "Ältere anzeigen",
	"care_form.plan": "Plan",
	"care_form.close": "Schließen",
	"rainfall.title": "Regen",
	"rainfall.empty": "Zeigt Regen im Pflegeverlauf und verwechselt ihn nicht mit Gießen.",
	"rainfall.choose": "Regensensor wählen",
	"rainfall.sensor": "Regensensor",
	"rainfall.loading": "Regensensor wird geladen …",
	"rainfall.load_failed": "Regen und Bewässerung konnten nicht geladen werden: {error}",
	"rainfall.last": "Zuletzt {date}",
	"rainfall.last_amount": "Zuletzt {date}, {amount}",
	"rainfall.never": "Noch kein Regen",
	"rainfall.plants_one": "{count} Pflanze",
	"rainfall.plants_other": "{count} Pflanzen",
	"rainfall.no_data": "Gerade keine Daten",
	"rainfall.no_data_since": "Keine Daten seit {when}",
	"rainfall.missing": "Den Sensor gibt es nicht mehr",
	"rainfall.no_sensors": "Kein Regensensor gefunden",
	"rainfall.checking": "Die letzten Tage werden gelesen …",
	"rainfall.question": "Was zeigt dieser Sensor?",
	"rainfall.reading_counter": "Regen seit Mitternacht oder insgesamt",
	"rainfall.reading_report": "Regen seit dem letzten Messwert",
	"rainfall.reading_rolling_sum": "Regen der letzten 24 Stunden",
	"rainfall.error_rolling_sum": "Dieser Sensor zeigt immer die letzten 24 Stunden. Wähle einen, der jeden Tag bei 0 beginnt.",
	"rainfall.error_unsuitable": "Dieser Sensor misst keinen Regen. Wähle einen anderen.",
	"rainfall.error_already_set_up": "Es gibt schon einen Regensensor. Schließe dieses Fenster, um ihn zu sehen.",
	"rainfall.preview": "Letzte 7 Tage",
	"rainfall.preview_unit": "Letzte 7 Tage, in {unit}",
	"rainfall.preview_dry": "Kein Regen in den letzten 7 Tagen.",
	"rainfall.preview_unknown": "Keine Messwerte aus den letzten Tagen.",
	"rainfall.no_amount": "Dieser Sensor meldet keine Menge.",
	"rainfall.today": "Heute",
	"rainfall.dry": "kein Regen",
	"rainfall.plants_heading": "Zu diesen Pflanzen kommt Regen",
	"rainfall.no_plants": "Noch steht keine Pflanze draußen. Den Standort stellst du auf der Seite der Pflanze ein.",
	"rainfall.save": "Speichern",
	"rainfall.remove": "Entfernen",
	"rainfall.remove_confirm": "Regensensor entfernen? Bisheriger Regen bleibt im Pflegeverlauf.",
	"rainfall.saved": "Regensensor gespeichert",
	"rainfall.removed": "Regensensor entfernt",
	"rainfall.rain": "Regen",
	"rainfall.rain_amount": "Regen {amount}",
	"rainfall.rain_about": "Regen etwa {amount}",
	"rainfall.days_one": "{count} Regentag",
	"rainfall.days_other": "{count} Regentage",
	"rainfall.days_amount": "{days}, {amount}",
	"rainfall.recent": "Letzte 30 Tage: {sum}",
	"rainfall.recent_none": "Kein Regen in den letzten 30 Tagen",
	"rainfall.soil": "Boden {value}",
	"rainfall.soil_change": "Boden {before} → {after}",
	"rainfall.late": "Uhrzeit ungenau",
	"rainfall.unclear": "Boden wurde nass",
	"rainfall.reason_after_rain": "Einige Stunden nach Regen",
	"rainfall.reason_light_rain": "Nur wenig Regen",
	"rainfall.reason_no_data": "Keine Daten vom Regensensor",
	"rainfall.what_was_it": "Was war es?",
	"rainfall.answer_watering": "Gegossen",
	"rainfall.answer_rain": "Regen",
	"rainfall.answer_other": "Fehlmessung",
	"rainfall.answered_watering": "Als Gießen eingetragen",
	"rainfall.answered_rain": "Als Regen eingetragen",
	"rainfall.answered_other": "Als Fehlmessung gemerkt",
	"rainfall.was_watering": "Das war Gießen",
	"rainfall.hide": "Regen aus dem Verlauf entfernen",
	"rainfall.hidden": "Regen entfernt",
	"rainfall.day_menu": "Optionen für Regen am {date}",
	"rainfall.reason_after_irrigation": "Einige Stunden nach der Bewässerung",
	"rainfall.reason_long_run": "Bewässerung ungewöhnlich lang an",
	"rainfall.reason_no_irrigation_data": "Keine Daten von der Bewässerung",
	"rainfall.answer_irrigation": "Bewässerung",
	"rainfall.answered_irrigation": "Als Bewässerung eingetragen",
	"irrigation.page": "Regen und Bewässerung",
	"irrigation.irrigation": "Bewässerung",
	"irrigation.times": "Bewässerung {count}×",
	"irrigation.with_time": "{name}, {time}",
	"irrigation.soil_after": "Boden danach {value}",
	"irrigation.running": "Läuft noch",
	"irrigation.long": "Ungewöhnlich lang an",
	"irrigation.open_end": "Ende ungenau",
	"irrigation.logged": "Auch von einer Automation eingetragen",
	"irrigation.run_menu": "Optionen für Bewässerung am {when}",
	"irrigation.hide": "Bewässerung aus dem Verlauf entfernen",
	"irrigation.hidden": "Bewässerung entfernt",
	"irrigation.recent_none": "Keine Bewässerung in den letzten 30 Tagen",
	"irrigation.last": "Zuletzt {date} (Bewässerung)",
	"irrigation.watered": "Zuletzt gegossen: {age} (Bewässerung)",
	"irrigation.empty": "Zeigt im Pflegeverlauf, wann Wasser lief. Smart Plants schaltet dabei nie etwas.",
	"irrigation.add": "Bewässerung hinzufügen",
	"irrigation.add_another": "Hinzufügen",
	"irrigation.entity": "Ventil oder Schalter",
	"irrigation.choose_entity": "Wähle, was das Wasser anstellt",
	"irrigation.no_entities": "Kein Ventil oder Schalter gefunden",
	"irrigation.name": "Name",
	"irrigation.plants_heading": "Sie bewässert diese Pflanzen",
	"irrigation.no_plants_chosen": "keine Pflanze gewählt",
	"irrigation.missing": "Das Ventil oder den Schalter gibt es nicht mehr",
	"irrigation.running_since": "Läuft seit {when}",
	"irrigation.last_run": "Zuletzt {when}",
	"irrigation.last_run_time": "Zuletzt {when}, {time}",
	"irrigation.never": "Noch nicht gelaufen",
	"irrigation.no_runs": "In den letzten 7 Tagen nicht gelaufen.",
	"irrigation.runs_one": "{count} Lauf in den letzten 7 Tagen",
	"irrigation.runs_other": "{count} Läufe in den letzten 7 Tagen",
	"irrigation.on_days_one": "Seit {count} Tag an. Ist das der Schalter für die Automatik?",
	"irrigation.on_days_other": "Seit {count} Tagen an. Ist das der Schalter für die Automatik?",
	"irrigation.on_hours_one": "Seit {count} Stunde an. Ist das der Schalter für die Automatik?",
	"irrigation.on_hours_other": "Seit {count} Stunden an. Ist das der Schalter für die Automatik?",
	"irrigation.logged_hint": "Eine Automation trägt diese Läufe schon als Gießen ein ({plants}). Beides steht dann in einer Zeile. Entferne diesen Schritt aus der Automation, sonst bleibt „Braucht Wasser“ nach jedem Lauf 24 Stunden aus.",
	"irrigation.error_unsuitable": "Daran ist nicht zu erkennen, wann Wasser läuft. Wähle ein Ventil, einen Schalter oder einen Sensor für die Laufzeit.",
	"irrigation.error_gas_valve": "Dieses Ventil ist nicht für Wasser.",
	"irrigation.error_already_used": "Das nutzt schon eine andere Bewässerung.",
	"irrigation.saved": "Bewässerung gespeichert",
	"irrigation.removed": "Bewässerung entfernt",
	"irrigation.remove_confirm": "Bewässerung „{name}“ entfernen? Bisherige Läufe bleiben im Pflegeverlauf.",
	"irrigation.unclear_heading": "Boden wurde nass",
	"irrigation.unclear_lead": "Bei diesen Pflanzen ist aus den letzten 7 Tagen unklar, warum. Was war es?"
}, je = {
	"format.percent": "{value}%",
	"format.recorded_date_time": "{datetime} (UTC{offset})",
	"common.cancel": "Cancel",
	"common.not_specified": "Not specified",
	"common.not_supplied": "Not supplied",
	"common.no_species_selected": "No species selected",
	"common.continue_manually": "Continue manually",
	"panel.admin_required": "Smart Plants requires an admin account.",
	"panel.menu": "Menu",
	"panel.bell_one": "Notifications, {count} set up",
	"panel.bell_other": "Notifications, {count} set up",
	"panel.sidebar": "Show sidebar",
	"panel.back_to_overview": "Back to overview",
	"panel.add_plant": "Add plant",
	"panel.registry_unavailable": "Couldn't load sensors and areas from Home Assistant. Reload the page to try again; until then you can't assign sensors or areas.",
	"panel.open_created": "Open created plant",
	"panel.busy": "Saving or loading preview…",
	"panel.update_available": "Smart Plants was updated. Reload the page to use the new version.",
	"panel.reload": "Reload",
	"api_error.unknown": "Something went wrong. Check your connection and try again.",
	"api_error.integration_not_loaded": "Smart Plants isn't running. Check it under Settings → Devices & services, then refresh this page.",
	"api_error.unauthorized": "Only administrators can use Smart Plants.",
	"api_error.not_found": "This plant or species no longer exists. It may have been deleted somewhere else.",
	"api_error.revision_conflict": "This plant was changed somewhere else. Check the latest values, then save your changes again.",
	"api_error.provider_disabled": "OpenPlantBook isn't available. You can continue without it; species data you already added is kept.",
	"api_error.provider_authentication": "OpenPlantBook didn't accept your credentials. Update them in Settings → Devices & services, or continue without a species.",
	"api_error.provider_rate_limit": "OpenPlantBook is getting too many requests. Try again later, or continue without it.",
	"api_error.provider_timeout": "OpenPlantBook took too long to answer. Try again later, or continue without it.",
	"api_error.provider_outage": "OpenPlantBook isn't reachable right now. Try again later, or continue without it.",
	"api_error.provider_malformed_response": "OpenPlantBook sent an answer Smart Plants can't read. Try again later, or continue without it.",
	"api_error.version_mismatch": "The Smart Plants panel doesn't match the installed version. Restart Home Assistant, then reload this page (clear the browser cache if needed).",
	"api_error.invalid_response": "Smart Plants got an unexpected answer. Refresh the page and try again.",
	"api_error.invalid_format": "Some of the details couldn't be saved. Check the fields and try again. If you were choosing a species, search for it again.",
	"api_error.invalid_image": "The photo couldn't be saved. Photos must be JPEG, PNG or WebP, at most 5 MiB and 2048 × 2048 pixels.",
	"api_error.storage_full": "Smart Plants storage is full, so the change wasn't saved. Delete old care log entries or notes, then try again.",
	"api_error.pending_operations_full": "Smart Plants has too many unfinished changes, so the change wasn't saved. Restart Home Assistant to complete them, then try again.",
	"api_error.storage_failed": "Smart Plants couldn't save the change. Nothing was changed. Check the Home Assistant log, then try again.",
	"api_error.upload_too_large": "The photo was larger than a proxy in front of Home Assistant allows. If you use the NGINX add-on, raise its Max body size (in MB) option, then try again.",
	"api_error.disk_full": "Home Assistant's disk is full or read-only, so the photo wasn't saved. Free up space on the disk, then try again.",
	"error.disconnected": "Disconnected. Local edits and creation retries are retained. Reconnect before saving.",
	"error.registry_updates": "Registry updates unavailable; reconnect to retry native changes.",
	"error.area_reconnect": "Reconnect to load current Home Assistant areas, then choose an area or No area.",
	"error.identity": "Enter a valid name and acquired ISO date/time.",
	"error.moisture_reconnect": "Reconnect to load current registry data before saving moisture sources.",
	"error.sources_reconnect": "Reconnect to load current registry data before saving sources.",
	"error.remove_main_sensor": "{name} is the main sensor. Use another sensor as main sensor first.",
	"notice.deleted_elsewhere": "This plant was deleted in another session.",
	"notice.unreadable_one": "{count} plant can't be shown because the panel can't read its data. Reload the page; if that doesn't help, check the Home Assistant log.",
	"notice.unreadable_other": "{count} plants can't be shown because the panel can't read their data. Reload the page; if that doesn't help, check the Home Assistant log.",
	"notice.unreadable_open": "The panel can't read this plant's data any more. Reload the page; if that doesn't help, check the Home Assistant log.",
	"notice.area_changed_retained": "Home Assistant area changed from {from} to {to}. Your area selection is retained; review it before saving.",
	"notice.area_changed_synced": "Home Assistant area changed from {from} to {to}. The area selector now reflects the native area.",
	"notice.related_failed": "Related automations could not be loaded.",
	"notice.saved": "Saved",
	"conflict.heading": "This plant was changed somewhere else",
	"conflict.revision": "Saving is paused so nothing gets overwritten. Your edits are kept.",
	"conflict.roles_changed": "Sensors or alert thresholds changed.",
	"conflict.winter_changed": "Winter values changed.",
	"conflict.source_overlap": "You and the other change both edited {fields}. If you save, your values replace the ones shown now.",
	"conflict.retain": "Keep my edits",
	"conflict.discard": "Discard my edits",
	"conflict.reviewed": "Your edits are kept. Check them, then save each section again.",
	"conflict.reviewed_overlap": "These also changed elsewhere: {fields}. Saving replaces them with your values.",
	"conflict.reviewed_species": "If you were choosing a species, search for it again.",
	"conflict_field.name": "Name",
	"conflict_field.acquired_at": "Acquired",
	"conflict_field.placement": "Placement",
	"conflict_field.watering_detection": "Log waterings from the soil moisture sensor",
	"conflict_field.category": "Category",
	"conflict_field.tags": "Tags",
	"conflict_field.species": "Species",
	"conflict_field.image": "Photo",
	"conflict_field.lifecycle_state": "Status",
	"conflict_field.roles": "Sensors",
	"source_field.sources": "sensors",
	"source_field.primary_entity_id": "main sensor",
	"source_field.aggregation": "how readings are combined",
	"source_field.stale_after_seconds": "not-updating time",
	"list.loading": "Loading plants…",
	"list.count_filtered_one": "{shown} of {total} plant",
	"list.count_filtered_other": "{shown} of {total} plants",
	"detail.not_found": "Plant not found — it may have been deleted in another session.",
	"detail.sections_label": "Plant sections",
	"detail.tab_overview": "Overview",
	"detail.name": "Name",
	"detail.acquired": "Date acquired (optional)",
	"detail.area_review": "The native area changed. Review current and selected areas before reapplying.",
	"detail.area_reviewed": "I reviewed the native area change",
	"detail.area_use_current": "Use current native area",
	"detail.save_area": "Save area",
	"area.label": "Home Assistant area",
	"area.none": "No area",
	"area.missing_option": "{area} (missing area — select a current area before saving)",
	"editor.current_value": "{value} (current value)",
	"placement.label": "Placement",
	"placement.heading": "Placement and water",
	"placement.indoor": "indoors",
	"placement.greenhouse": "greenhouse",
	"placement.shed": "shed or garage",
	"placement.balcony": "balcony or patio",
	"placement.outdoor": "outdoors",
	"placement.dormant_storage": "winter quarters",
	"rain.label": "Does rain reach it?",
	"rain.open": "Yes, open",
	"rain.covered": "No, covered",
	"rain.unanswered": "Not answered yet",
	"watering_detection.label": "Detect waterings",
	"watering_detection.on": "When soil moisture jumps, a watering is logged.",
	"watering_detection.on_rain": "When soil moisture jumps, a watering is logged. Rain counts as a watering here too.",
	"watering_detection.on_unknown": "When soil moisture jumps, a watering is logged. Rain may count as a watering here too.",
	"watering_detection.off": "Waterings aren't logged by themselves.",
	"watering_detection.off_rain": "Off, because rain would count as a watering here.",
	"watering_detection.off_unanswered": "Off until you say whether rain reaches it.",
	"watering_detection.off_no_placement": "Off until you choose a placement.",
	"watering_detection.no_sensor": "Needs a soil moisture sensor.",
	"watering_detection.use_default": "Use the default for this placement",
	"exposure.label": "Sun exposure",
	"exposure.full_sun": "full sun",
	"exposure.partial_sun": "partial sun",
	"exposure.shade": "shade",
	"container.label": "Container",
	"container.in_container": "In a container",
	"container.in_ground": "In the ground",
	"taxonomy.category": "Category",
	"taxonomy.tags": "Tags (comma-separated)",
	"taxonomy.save": "Save category and tags",
	"species.heading": "Species",
	"species.preview_refresh": "Preview species refresh",
	"species.provider": "Species provider",
	"species.manual": "Manual species",
	"species.common_name": "Common name",
	"species.scientific_name": "Scientific name",
	"species.manual_hint": "Leave both names empty to remove the species.",
	"species.save_manual": "Save species",
	"species.search": "Search species",
	"species.error_query_length": "Search with up to 100 characters.",
	"species.no_matches": "No matches.",
	"snapshot.species": "Species",
	"snapshot.provider": "Provider",
	"snapshot.reference": "Reference",
	"snapshot.attribution": "Attribution",
	"snapshot.fetched": "Fetched",
	"snapshot.locale": "Locale",
	"snapshot.status": "Status",
	"snapshot.status_manual": "manual",
	"snapshot.status_provider": "provider",
	"snapshot.confidence": "Confidence",
	"snapshot.category": "Category",
	"snapshot.imported_defaults": "Imported moisture defaults",
	"snapshot.default_not_supplied": "Values marked — are not supplied by the species; the built-in default applies.",
	"snapshot.imported_ranges": "Imported problem ranges",
	"snapshot.temperature_range": "Temperature {min}–{max} {unit}",
	"snapshot.humidity_range": "Air humidity {min}–{max} %",
	"snapshot.temperature_range_not_applied": "The temperature range isn't used: it doesn't fit this plant's own temperature values, or it's too narrow. Temperature stress keeps the built-in values.",
	"snapshot.humidity_range_not_applied": "The air humidity range isn't used: it doesn't fit this plant's own humidity values, or it's too narrow. Humidity stress keeps the built-in values.",
	"snapshot.care_notes": "Care notes",
	"snapshot.source_details": "Source details",
	"snapshot.field_attribution": "Field attribution",
	"snapshot.proposed_changes": "Proposed changes",
	"snapshot.preview_read_only": "Preview is read-only. Local overrides are preserved. No remote images are loaded.",
	"dialog.delete_title": "Delete {name}?",
	"dialog.delete_body": "Removes the plant with its device, photos and care history. This can't be undone.",
	"dialog.delete_confirm": "Delete",
	"dialog.species_title": "Review species changes",
	"dialog.preview_invalid": "The preview is no longer valid. Close and request a new preview.",
	"dialog.species_confirm": "Accept and apply reviewed species",
	"photo.loading": "Loading photo…",
	"photo.load_failed": "Photo could not be loaded: {error}",
	"photo.retry": "Retry photo",
	"photo.decode_failed": "the downloaded file is not a displayable image",
	"photo.alt": "Photo of {name}",
	"photo.none": "No photo",
	"photo.stored": "{width} × {height} px",
	"photo.replace": "Change photo",
	"photo.upload": "Add photo",
	"photo.remove": "Remove photo",
	"image_error.type_or_size": "Choose a nonempty JPEG, PNG or WebP image up to 5 MiB.",
	"image_error.unreadable": "This image could not be read. Select the file again.",
	"image_error.signature": "Image content does not match its JPEG, PNG or WebP file type. Choose another image.",
	"image_error.decode": "This file could not be decoded as an image. Choose another JPEG, PNG or WebP.",
	"image_error.heic_decode": "This browser can't read HEIC photos. Convert the photo to JPEG first.",
	"image_error.dimensions": "Image dimensions must be at most 2048 × 2048 pixels.",
	"image_error.type_or_input_size": "Choose a nonempty JPEG, PNG, WebP or HEIC image up to 40 MiB.",
	"image_error.too_many_pixels": "This image has more than 64 megapixels. Choose a smaller image.",
	"image_error.resize": "This image could not be scaled down for upload. Choose a smaller JPEG, PNG or WebP.",
	"image_error.too_large_to_upload": "This photo couldn't be made small enough to upload (under 1 MB). Choose a photo with fewer megapixels or less fine detail.",
	"created.notice": "{name} created.",
	"created.uploading": "Uploading its selected photo…",
	"created.photo_skipped": "The plant changed after creation. The original wizard photo was not uploaded. Review its current photo in the plant detail and explicitly upload a photo if wanted.",
	"created.photo_uploaded": "Selected photo uploaded.",
	"created.photo_failed": "Selected photo was not uploaded. Open the created plant to upload it again.",
	"created.photo_interrupted": "Photo upload interrupted. Open the created plant to check its photo before retrying.",
	"moisture.advanced_overrides": "Advanced threshold overrides",
	"moisture.incompatible": "Moisture role data is missing or incompatible. Refresh or upgrade before editing; defaults will not be guessed.",
	"moisture.add_sensor": "Add moisture sensor",
	"moisture.overrides_intro": "Blank overrides explicitly inherit defaults. Save applies the complete configuration atomically.",
	"moisture.override_label": "{key} override (%)",
	"moisture.default_effective": "Default {default} · effective {effective}",
	"moisture.inherit_key": "Inherit {key}",
	"moisture_threshold.min": "min",
	"moisture_threshold.target": "target",
	"moisture_threshold.max": "max",
	"sources.show_all": "Show all sensors",
	"sources.choose": "Choose a sensor",
	"sources.candidate": "{name} · {state}",
	"sources.unavailable_lower": "unavailable",
	"sources.unavailable": "Unavailable",
	"sources.assign_unavailable": "Entity ID",
	"sources.press_enter": "Press Enter to add.",
	"sources.own_sensor_refused": "Smart Plants calculates this sensor from other sensors. Enter one of those instead.",
	"sources.primary_suffix": " · Main sensor",
	"sources.native_settings": "Native sensor settings",
	"sources.remove": "Remove {entity_id}",
	"sources.open_repairs": "Open Home Assistant Repairs",
	"sources.primary": "Main sensor",
	"sources.primary_none": "None",
	"sources.aggregation": "Combine readings",
	"sources.stale_after": "Not updating after (s)",
	"sources.add_role_sensor": "Add {role} sensor",
	"aggregation.primary": "Main sensor only",
	"aggregation.average": "Average",
	"aggregation.min": "Lowest",
	"aggregation.max": "Highest",
	"source_warning.missing_registered": "Sensor missing. Replace it.",
	"source_warning.own_sensor": "Smart Plants calculates this sensor from other sensors. Replace it with one of those.",
	"source_warning.unregistered": "Not in the entity registry",
	"source_warning.unavailable": "Unavailable",
	"source_warning.moisture_metadata": "Expects a value in %",
	"source_warning.moisture_reading": "Value isn't a percentage from 0 to 100",
	"source_warning.role_metadata": "Expects device class {device_class} in {units}",
	"source_warning.separator": ". ",
	"validation.sources_unique": "Choose at most 32 unique sensor entities.",
	"validation.aggregation": "Choose how to combine readings.",
	"validation.primary": "The main sensor must be one of the assigned sensors or None.",
	"validation.main_sensor": "With Main sensor only, choose a main sensor.",
	"validation.stale_after": "“Not updating after” must be a whole number from 60 to 604800 seconds.",
	"validation.moisture_thresholds": "The soil moisture targets under Settings don't fit together. Correct them there, then save again.",
	"validation.taxonomy": "Use a category up to 60 characters and at most 32 unique tags up to 60 characters each.",
	"sensors.switch_prompt": "You have unsaved changes to the {role} sensors. Switch and discard them?",
	"sensors.edit": "Change",
	"sensors.refused": "{role} sensor settings are missing or incompatible. Refresh or update before editing; defaults will not be guessed.",
	"sensors.save": "Save {role} sensors",
	"sensors.saved": "{role} sensors saved.",
	"sensors.summary_unavailable": "Sensor settings could not be read",
	"sensors.summary_empty": "No sensors",
	"sensors.source_count_one": "{count} sensor",
	"sensors.source_count_other": "{count} sensors",
	"sensors.summary_primary": "main sensor {name}",
	"role.temperature": "Air temperature",
	"role.humidity": "Air humidity",
	"role.illuminance": "Illuminance",
	"role.battery": "Battery",
	"role.conductivity": "Conductivity",
	"role.soil_temperature": "Soil temperature",
	"role.co2": "CO₂",
	"role_phrase.temperature": "air temperature",
	"role_phrase.humidity": "air humidity",
	"role_phrase.illuminance": "illuminance",
	"role_phrase.battery": "battery",
	"role_phrase.conductivity": "conductivity",
	"role_phrase.soil_temperature": "soil temperature",
	"role_phrase.co2": "CO₂",
	"care.heading": "Care history",
	"care.from_sensor": "from sensor",
	"care.watering_count_one": "Watered {count}×",
	"care.watering_count_other": "Watered {count}×",
	"care.last_watered": "last {date}",
	"care.never_watered": "Never watered",
	"care.events_label": "Plant care events",
	"care.empty": "No care recorded yet.",
	"care.loading": "Loading care history…",
	"care.load_failed": "Care history couldn't be loaded: {error}",
	"care.edit_kind": "Edit {kind}",
	"care.delete_kind": "Delete {kind}",
	"care.record": "Log care",
	"care.type": "Care type",
	"care.when": "When",
	"care.note_optional": "Note (optional)",
	"care.unit": "Unit",
	"care.no_amount": "No measured amount",
	"care.confirm_delete": "Delete this {kind}? This can't be undone.",
	"care.error_refresh_save": "The care history changed. Reload it, then save again.",
	"care.error_refresh_delete": "The care history changed. Reload it, then try again.",
	"care.error_date": "Choose a time that isn't in the future.",
	"care.error_note_length": "Notes must be at most 500 characters.",
	"care.error_amount": "Enter an amount up to 100,000 and a unit.",
	"care.error_note_text": "Enter a note (up to 1,000 characters).",
	"care.error_details_length": "Use at most 120 characters.",
	"care_kind.watering": "Watering",
	"care_kind.fertilizing": "Fertilizing",
	"care_kind.pruning": "Pruning",
	"care_kind.repotting": "Repotting",
	"care_kind.pest_control": "Pest control",
	"care_kind.note": "Note",
	"care_kind.task": "Care task",
	"care_kind_phrase.watering": "watering",
	"care_kind_phrase.fertilizing": "fertilizing",
	"care_kind_phrase.pruning": "pruning",
	"care_kind_phrase.repotting": "repotting",
	"care_kind_phrase.pest_control": "pest control",
	"care_kind_phrase.note": "note",
	"care_kind_phrase.task": "care task",
	"care_field.product": "Product",
	"care_field.pest": "Pest",
	"care_field.amount": "Amount",
	"care_field.unit": "Unit (g or mL)",
	"care_field.part": "Plant part",
	"care_field.container": "Container",
	"care_field.medium": "Growing medium",
	"care_field.text": "Note text",
	"care_field.note": "Note",
	"automations.heading": "Automations",
	"section.overall_health": "Overall health",
	"section.overall_health_unavailable": "Overall health is unavailable.",
	"section.overall_health_unavailable_detail": "Overall health is unavailable — no configured role is currently reporting a valid value.",
	"section.overall_health_available_summary": "{score} out of 100",
	"section.overall_health_confidence": "Confidence",
	"section.overall_health_included_roles": "Included roles",
	"section.overall_health_none_contributing": "No roles are currently contributing to the composite.",
	"section.overall_health_configured_unavailable": "Configured but unavailable",
	"section.overall_health_all_included": "None — every configured role is currently included.",
	"section.confidence_label_high": "high",
	"section.confidence_label_medium": "medium",
	"section.confidence_label_low": "low",
	"section.confidence_label_unknown": "unknown",
	"section.confidence_high": "every configured role is currently available.",
	"section.confidence_medium": "at least half of the configured roles are currently available.",
	"section.confidence_low": "fewer than half of the configured roles are currently available.",
	"section.confidence_unknown": "no roles are configured for this plant yet.",
	"section.confidence_other": "no additional detail available.",
	"section.health_contributor.moisture": "Moisture",
	"section.health_contributor.temperature": "Temperature",
	"section.health_contributor.humidity": "Humidity",
	"section.health_contributor.illuminance": "Illuminance",
	"section.health_contributor.battery": "Battery",
	"section.health_contributor.conductivity": "Conductivity",
	"section.health_contributor.soil_temperature": "Soil temperature",
	"section.health_contributor.co2": "CO2",
	"section.advanced_diagnostics": "Problem checks",
	"section.advanced_diagnostics_description": "Current state of each check with the limits it uses. Change the limits under Settings, Other targets.",
	"section.advanced_diagnostics_zero_active": "No active problems.",
	"section.advanced_diagnostics_one_active": "{count} active problem.",
	"section.advanced_diagnostics_many_active": "{count} active problems.",
	"section.advanced_diagnostics_status_problem": "problem detected",
	"section.advanced_diagnostics_status_ok": "no problem",
	"section.advanced_diagnostics_status_unavailable": "unavailable",
	"section.advanced_diagnostics_status_not_configured": "not configured",
	"section.advanced_diagnostics_switch_prompt": "Unsaved changes in the {current} editor. Discard them and switch to the {pending} editor?",
	"section.advanced_diagnostics_switch_discard": "Discard and switch",
	"section.advanced_diagnostics_switch_keep": "Keep editing",
	"section.advanced_diagnostics_cancel_edit": "Cancel",
	"section.advanced_diagnostics_edit_thresholds": "Edit thresholds",
	"section.effective_thresholds_label": "{label} effective thresholds",
	"problem_reason.battery_ok": "battery above the low threshold",
	"problem_reason.battery_stale": "no battery update for a while",
	"problem_reason.battery_unavailable": "battery reading unavailable",
	"problem_reason.co2_ok": "CO2 within range",
	"problem_reason.co2_stale": "no CO₂ update for a while",
	"problem_reason.co2_stress": "CO2 too high",
	"problem_reason.co2_unavailable": "CO2 reading unavailable",
	"problem_reason.cold_stress": "too cold",
	"problem_reason.conductivity_ok": "conductivity within range",
	"problem_reason.conductivity_stale": "no fertilizer level update for a while",
	"problem_reason.conductivity_unavailable": "conductivity reading unavailable",
	"problem_reason.damp_stress": "air too damp",
	"problem_reason.dry_stress": "air too dry",
	"problem_reason.enough_light": "enough daytime light",
	"problem_reason.high_conductivity_stress": "conductivity too high",
	"problem_reason.hot_stress": "too hot",
	"problem_reason.humidity_ok": "humidity within range",
	"problem_reason.humidity_stale": "no humidity update for a while",
	"problem_reason.humidity_unavailable": "humidity reading unavailable",
	"problem_reason.illuminance_stale": "no light update for a while",
	"problem_reason.illuminance_unavailable": "illuminance reading unavailable",
	"problem_reason.insufficient_daytime_samples": "not enough daytime readings yet",
	"problem_reason.low_battery": "battery low",
	"problem_reason.low_conductivity_stress": "conductivity too low",
	"problem_reason.low_light": "too little daytime light",
	"problem_reason.nighttime": "night; light is not evaluated",
	"problem_reason.soil_temperature_ok": "soil temperature within range",
	"problem_reason.soil_temperature_stale": "no soil temperature update for a while",
	"problem_reason.soil_temperature_unavailable": "soil temperature reading unavailable",
	"problem_reason.temperature_ok": "temperature within range",
	"problem_reason.temperature_stale": "no temperature update for a while",
	"problem_reason.temperature_unavailable": "temperature reading unavailable",
	"problem.temperature_stress": "Temperature stress",
	"problem.humidity_stress": "Humidity stress",
	"problem.soil_temperature_stress": "Soil temperature stress",
	"problem.co2_stress": "CO2 stress",
	"problem.low_light": "Low light",
	"problem.low_battery": "Low battery",
	"problem.conductivity_stress": "Conductivity stress",
	"problem_phrase.temperature_stress": "temperature stress",
	"problem_phrase.humidity_stress": "humidity stress",
	"problem_phrase.soil_temperature_stress": "soil temperature stress",
	"problem_phrase.co2_stress": "co2 stress",
	"problem_phrase.low_light": "low light",
	"problem_phrase.low_battery": "low battery",
	"problem_phrase.conductivity_stress": "conductivity stress",
	"threshold_label.cold_threshold": "Cold trigger",
	"threshold_label.cold_clear": "Cold clear",
	"threshold_label.hot_clear": "Hot clear",
	"threshold_label.hot_threshold": "Hot trigger",
	"threshold_label.dry_threshold": "Dry trigger",
	"threshold_label.dry_clear": "Dry clear",
	"threshold_label.damp_clear": "Damp clear",
	"threshold_label.damp_threshold": "Damp trigger",
	"threshold_label.high_threshold": "High trigger",
	"threshold_label.high_clear": "High clear",
	"threshold_label.low_threshold": "Low trigger",
	"threshold_label.low_clear": "Low clear",
	"threshold_label.target": "Target",
	"threshold_label.clear": "Clear",
	"threshold_field.cold_trigger": "Cold trigger ({unit})",
	"threshold_field.cold_clear": "Cold clear ({unit})",
	"threshold_field.hot_clear": "Hot clear ({unit})",
	"threshold_field.hot_trigger": "Hot trigger ({unit})",
	"threshold_field.dry_trigger": "Dry trigger ({unit})",
	"threshold_field.dry_clear": "Dry clear ({unit})",
	"threshold_field.damp_clear": "Damp clear ({unit})",
	"threshold_field.damp_trigger": "Damp trigger ({unit})",
	"threshold_field.low_trigger": "Low trigger ({unit})",
	"threshold_field.low_clear": "Low clear ({unit})",
	"threshold_field.high_clear": "High clear ({unit})",
	"threshold_field.high_trigger": "High trigger ({unit})",
	"threshold_field.target": "Target ({unit})",
	"threshold_field.clear": "Clear ({unit})",
	"threshold.default_effective": "Default {default} {unit}",
	"threshold.species_default_effective": "Species default {default} {unit}",
	"threshold.inherit": "Inherit",
	"threshold.intro": "Leave a field empty to use the default. The alert turns on at the trigger and off at the clear value.",
	"threshold.intro_light": "Leave a field empty to use the default. The alert turns on below the target and off at the clear value.",
	"threshold.inherit_all": "Reset to defaults",
	"threshold.save": "Save thresholds",
	"threshold.group_label": "{label} thresholds",
	"threshold_saved.temperature_stress": "Temperature stress thresholds saved.",
	"threshold_saved.humidity_stress": "Humidity stress thresholds saved.",
	"threshold_saved.conductivity_stress": "Conductivity stress thresholds saved.",
	"threshold_saved.co2_stress": "CO2 stress thresholds saved.",
	"threshold_saved.soil_temperature_stress": "Soil temperature stress thresholds saved.",
	"threshold_saved.low_battery": "Low battery thresholds saved.",
	"threshold_saved.low_light": "Low light thresholds saved.",
	"threshold_error.temperature_stress": "Check the values: they must go up from Cold trigger to Cold clear to Hot clear to Hot trigger. Each clear value must be at least {gap} {unit} from its trigger, the two clear values at least {stable} {unit} apart, and all values between {low} and {high} {unit}.",
	"threshold_error.humidity_stress": "Check the values: they must go up from Dry trigger to Dry clear to Damp clear to Damp trigger. Each clear value must be at least 1.0 % from its trigger, the two clear values at least 5.0 % apart, and all values between 0.0 and 100.0 %.",
	"threshold_error.conductivity_stress": "Check the values: they must go up from Low trigger to Low clear to High clear to High trigger. Each clear value must be at least 10.0 µS/cm from its trigger, the two clear values at least 50.0 µS/cm apart, and all values between 0.0 and 10000.0 µS/cm.",
	"threshold_error.co2_stress": "Check the values: High clear must be at least 100 ppm below High trigger. Both must be whole numbers between 0 and 10000 ppm.",
	"threshold_error.soil_temperature_stress": "Check the values: they must go up from Cold trigger to Cold clear to Hot clear to Hot trigger. Each clear value must be at least {gap} {unit} from its trigger, the two clear values at least {stable} {unit} apart, and all values between {low} and {high} {unit}.",
	"threshold_error.low_battery": "Check the values: Low clear must be at least 1 % above Low trigger. Both must be whole numbers between 0 and 100 %.",
	"threshold_error.low_light": "Check the values: Clear must be at least 10.0 lx above Target. Both must be between 0.0 and 200000.0 lx.",
	"wizard.step_plant": "Plant",
	"wizard.step_sensors": "Sensors",
	"wizard.step_review": "Review",
	"wizard.step_of": "Step {step} of {total} · {name}",
	"wizard.plant_heading": "Name your plant",
	"wizard.plant_intro": "Only the name is required.",
	"wizard.plant_name": "Plant name",
	"wizard.area": "Area",
	"wizard.no_area": "No area",
	"wizard.area_helper": "Sensors from this area are suggested next.",
	"wizard.photo_add": "Add a photo",
	"wizard.photo_optional": "(optional)",
	"wizard.photo_label": "Add a photo (optional)",
	"wizard.photo_hint": "Drop an image or choose a file",
	"wizard.photo_checking": "Checking the photo…",
	"wizard.photo_pending": "Uploaded when you create the plant",
	"wizard.photo_remove": "Remove",
	"wizard.photo_remove_label": "Remove photo",
	"wizard.photo_change": "Change",
	"wizard.photo_change_label": "Choose another photo",
	"wizard.sensors_heading": "Pick sensors",
	"wizard.sensors_intro": "A soil moisture sensor enables watering alerts.",
	"wizard.moisture_sensor": "Soil moisture sensor",
	"wizard.role_sensor": "{role} sensor",
	"wizard.discard_role": "Don’t add a {role} sensor",
	"wizard.choose_sensor": "Choose a sensor",
	"wizard.search_sensors": "Search sensors…",
	"wizard.no_suitable_sensors": "No suitable sensors found",
	"wizard.group_in_area": "In {area}",
	"wizard.group_other": "Other areas",
	"wizard.sensor_reading": "{role} · now {value}",
	"wizard.sensor_unavailable": "unavailable",
	"wizard.remove_sensor": "Remove {name}",
	"wizard.suggested": "Suggested from {area}",
	"wizard.no_suggestions": "No other sensors found in {area}.",
	"wizard.add": "Add",
	"wizard.add_label": "Add {name}",
	"wizard.add_another": "Add another sensor",
	"wizard.add_another_hint": "Light, battery, fertilizer level, CO₂ and more",
	"wizard.review_heading": "Check and create",
	"wizard.with_photo": "with photo",
	"wizard.no_moisture": "No soil moisture sensor",
	"wizard.no_other_sensors": "No other sensors",
	"wizard.edit": "Edit",
	"wizard.edit_plant": "Edit plant",
	"wizard.edit_sensors": "Edit sensors",
	"wizard.no_moisture_warning": "No watering alerts without a soil moisture sensor.",
	"wizard.species_section": "Species and watering targets",
	"wizard.species_summary_default": "Optional · defaults: needs water below {min}, too wet above {max}",
	"wizard.species_summary_manual": "{species} · needs water below {min}, too wet above {max}",
	"wizard.species_summary_accepted": "{species} · targets from OpenPlantBook",
	"wizard.species_search": "Search OpenPlantBook",
	"wizard.search_button": "Search",
	"wizard.search_hint": "At least 3 characters",
	"wizard.results": "Search results",
	"wizard.no_matches": "No matches.",
	"wizard.accept_species": "Use this species",
	"wizard.remove_species": "Don’t use this species",
	"wizard.manual_species": "Or enter a name yourself",
	"wizard.provider_unavailable_title": "Species search needs OpenPlantBook.",
	"wizard.provider_unavailable_body": "Add OpenPlantBook credentials in the integration options.",
	"wizard.open_options": "Open integration options",
	"wizard.openplantbook_credentials_link": "Get OpenPlantBook API credentials",
	"wizard.targets_label": "Soil moisture targets",
	"wizard.target_min": "Needs water below",
	"wizard.target_ideal": "Ideal",
	"wizard.target_max": "Too wet above",
	"wizard.targets_default": "Default values",
	"wizard.targets_species": "From OpenPlantBook",
	"wizard.targets_reset": "Reset to defaults",
	"wizard.details_section": "More details",
	"wizard.details_summary": "Optional · date acquired, category, tags",
	"wizard.acquired_date": "Date acquired",
	"wizard.tags": "Tags",
	"wizard.tags_hint": "Separate tags with commas",
	"wizard.back": "Back",
	"wizard.next": "Next",
	"wizard.skip": "Skip for now",
	"wizard.create": "Create plant",
	"wizard.retry_create": "Retry same creation request",
	"wizard.retry_draft": "Retry starting draft",
	"wizard.final_request_retained": "The final request is retained unchanged. Retry it to resolve an uncertain result safely, including after reconnect. Do not start a replacement draft until the result is resolved.",
	"wizard.rejected": "The server rejected the request as invalid or expired. You may correct it using a fresh draft; species data must be previewed and accepted again.",
	"wizard.start_fresh": "Start fresh draft retaining editable fields",
	"wizard.working": "Working…",
	"wizard.done_heading": "{name} is ready",
	"wizard.open_plant": "Open plant",
	"wizard.done_body_area": "It's now a device in {area}.",
	"wizard.done_body": "It's now a device in Home Assistant.",
	"wizard.done_notifications": "Get a message when it needs water.",
	"wizard.done_notifications_action": "Set up notifications",
	"wizard.back_to_plants": "Back to plants",
	"wizard.add_another_plant": "Add another plant",
	"wizard.error_code": "{code}: Request failed. Review input or retry when connected. Species can be entered manually; expired previews require a new review.",
	"wizard.error_generic": "Request failed. Retry when connected.",
	"wizard.error_name": "Enter a plant name.",
	"wizard.error_name_length": "Enter a plant name (1–200 characters).",
	"wizard.error_acquired": "Enter a valid date acquired.",
	"wizard.error_area": "The selected Home Assistant area no longer exists. Choose a current area or No area.",
	"wizard.error_accept_preview": "Confirm the species or remove it.",
	"wizard.error_targets": "Use whole numbers from 1 to 99, rising from left to right and at least 4% apart.",
	"plant_status.needs_water": "Needs water",
	"plant_status.too_wet": "Too wet",
	"plant_status.problem": "Problem",
	"plant_status.stale": "No recent data",
	"plant_status.no_sensors": "No sensors",
	"plant_status.no_main_sensor": "No main sensor",
	"plant_status.healthy": "Healthy",
	"plant_status.paused": "Paused",
	"plant_status.more": "+{count}",
	"plant_status.more_label": "and {count} more",
	"reading.moisture": "Soil moisture",
	"reading.temperature": "Temperature",
	"reading.humidity": "Humidity",
	"reading.illuminance": "Light",
	"reading.conductivity": "Fertilizer level",
	"reading.soil_temperature": "Soil temperature",
	"reading.co2": "CO₂",
	"reading.water_presence": "Water tray",
	"care_plan.is_wet": "Is wet",
	"care_plan.is_dry": "Is dry",
	"care_plan.subject_water_presence": "Water tray",
	"care_plan.until_wet": "Until wet",
	"care_plan.until_dry": "Until dry",
	"water.wet": "Tray wet",
	"water.dry": "Tray dry",
	"problem_kind.unexpected_wet": "Tray wet",
	"problem_kind.unexpected_dry": "Tray dry",
	"water.expected": "Expected state",
	"water.any": "No preference",
	"role.water_presence": "Water tray",
	"role_phrase.water_presence": "water tray",
	"reading.battery": "Battery",
	"reading.no_value": "No value",
	"reading.outside_target": "outside the target {range}",
	"reading.not_updating": "not updating",
	"range.between": "{min}–{max}",
	"range.at_least": "At least {value}",
	"range.at_most": "At most {value}",
	"range.low_below": "Low below {value}",
	"moisture_bar.dry": "Dry",
	"moisture_bar.wet": "Wet",
	"moisture_bar.target": "Target {range}",
	"moisture_bar.label": "Soil moisture {value}, target range {range}",
	"moisture_bar.label_no_range": "Soil moisture {value}",
	"moisture_bar.label_no_value": "Soil moisture has no current value",
	"moisture_bar.last_update": "Last update {age}",
	"watering_rest.reason": "Recently watered. Soil moisture is checked again from {when}.",
	"watering_rest.reason_rain": "The soil got wet recently. Soil moisture is checked again from {when}.",
	"watering_rest.checked_from": "Checked again from {when}",
	"overview.status_unavailable": "Plant status is unavailable: {error}",
	"overview.filter_label": "Filter by status",
	"overview.tile_all": "All plants",
	"overview.tile_water": "Needs water",
	"overview.tile_problems": "Problems",
	"overview.tile_sensors": "Sensor issues",
	"overview.tile_count_all_one": "Plant",
	"overview.tile_count_all_other": "Plants",
	"overview.tile_count_water_one": "Needs water",
	"overview.tile_count_water_other": "Need water",
	"overview.tile_count_problems_one": "Problem",
	"overview.tile_count_problems_other": "Problems",
	"overview.tile_count_sensors_one": "Sensor issue",
	"overview.tile_count_sensors_other": "Sensor issues",
	"overview.tile_count_care_one": "Care due",
	"overview.tile_count_care_other": "Care due",
	"overview.search": "Search plants",
	"overview.sort_button": "Sort: {sort}",
	"overview.sort_attention": "Needs attention first",
	"overview.sort_name": "Name",
	"overview.sort_area": "Group by area",
	"overview.clear_filter": "Clear filter",
	"overview.no_area": "No area",
	"overview.empty_heading": "No plants yet",
	"overview.empty_body": "Add a plant and its sensors to see when it needs water.",
	"overview.how_it_works": "How it works",
	"overview.no_match_heading": "No plants match",
	"overview.no_match_filter": "Nothing in “{filter}” right now.",
	"overview.no_match_query": "No plant matches “{query}”.",
	"overview.show_all": "Show all plants",
	"overview.integration_options": "Integration options",
	"overview.menu_notifications": "Notifications",
	"overview.documentation": "Documentation",
	"card.no_sensors": "No sensors",
	"card.assign": "Assign",
	"card.assign_label": "Assign sensors to {name}",
	"card.watered": "Watered {age}",
	"card.watered_just_now": "Watered just now",
	"card.never_watered": "Not watered yet",
	"card.watered_short_just_now": "Just now",
	"card.log_watering": "Watered",
	"overview.log_watering_label": "Watered: {name}",
	"watering.logged": "Watering logged for {name}",
	"watering.undo": "Undo",
	"watering.removed": "Watering removed for {name}",
	"problem_kind.too_cold": "Too cold",
	"problem_kind.too_hot": "Too hot",
	"problem_kind.too_dry": "Air too dry",
	"problem_kind.too_humid": "Air too humid",
	"problem_kind.low_light": "Too little light",
	"problem_kind.low_conductivity": "Needs fertilizer",
	"problem_kind.high_conductivity": "Too much fertilizer",
	"problem_kind.high_co2": "High CO₂",
	"problem_kind.battery_low": "Battery low",
	"problem_kind.soil_too_cold": "Soil too cold",
	"problem_kind.soil_too_hot": "Soil too hot",
	"reason.below_min": "{role} {value} is below the minimum of {limit}",
	"reason.above_max": "{role} {value} is above the maximum of {limit}",
	"reason.turns_off_at": "{role} {value}, alert turns off at {limit}",
	"reason.low_light": "Light {value}, needs at least {limit}",
	"reason.battery_low": "Sensor battery at {value}",
	"reason.stale": "{role}: last reading {age}",
	"reason.not_reporting": "{role}: sensor is not reporting",
	"reason.no_main_sensor": "{role}: no main sensor chosen",
	"reason.no_sensors": "Add a soil moisture sensor",
	"reason.outside_target": "{role} is outside its target",
	"detail.back": "Back",
	"detail.tab_sensors": "Sensors",
	"detail.tab_care": "Care",
	"detail.tab_settings": "Settings",
	"detail.no_species": "No species",
	"detail.reason_healthy": "All readings are within target.",
	"detail.reason_paused": "Monitoring is paused.",
	"detail.log_care": "Log care",
	"detail.key_readings": "Key readings",
	"detail.menu_open_device": "Open device",
	"detail.plant_menu": "More actions for {name}",
	"detail.menu_download": "Download diagnostics",
	"reading_state.ok": "In range",
	"reading_state.low": "Too low",
	"reading_state.high": "Too high",
	"reading_state.stale": "Not updating · {age}",
	"reading_state.stale_no_age": "Not updating",
	"reading_state.unavailable": "No value",
	"sensor.missing": "Missing sensor",
	"readings.heading": "Readings",
	"readings.manage": "Manage sensors",
	"readings.empty": "No sensors yet. Add a soil moisture sensor for watering alerts.",
	"readings.unavailable": "Couldn't load readings.",
	"readings.assign": "Assign sensors",
	"recent.heading": "Recent care",
	"recent.show_all": "Show all",
	"history.heading": "History",
	"history.open_native": "Open in Home Assistant",
	"history.role_label": "Reading",
	"history.range_label": "Time range",
	"history.range_24h": "24 h",
	"history.range_7d": "7 days",
	"history.range_30d": "30 days",
	"history.range_1y": "1 year",
	"history.period_24h": "last 24 hours",
	"history.period_7d": "last 7 days",
	"history.period_30d": "last 30 days",
	"history.period_1y": "last year",
	"history.loading": "Loading history…",
	"history.empty": "No data for this period.",
	"history.unavailable": "History needs the Recorder integration.",
	"history.error": "Couldn't load history.",
	"history.retry": "Try again",
	"history.summary": "{role}, {period}: from {first} to {last}, lowest {low}, highest {high}",
	"history.summary_empty": "{role}, {period}: no recorded values",
	"history.legend_target": "Target: {range}",
	"history.legend_spread": "Lowest to highest value",
	"history.legend_watering": "Watering logged",
	"history.legend_fertilizing": "Fertilizing logged",
	"history.legend_pruning": "Pruning logged",
	"history.legend_repotting": "Repotting logged",
	"history.legend_pest_control": "Pest control logged",
	"history.legend_note": "Note",
	"history.legend_task": "Care task done",
	"history.point_label": "Point in time",
	"history.point": "{time}: {value}",
	"history.point_spread": "{time}: {value} ({min}–{max})",
	"history.log_watering_at": "Log watering at this time",
	"history.log_care_at": "Log care at this time",
	"history.log_other_care_at": "Log other care",
	"history.rate": "Dropping about {rate} per day.",
	"history.forecast_one": "Reaches {limit} in about {count} day.",
	"history.forecast_other": "Reaches {limit} in about {count} days.",
	"history.forecast_soon": "Reaches {limit} within a day.",
	"care_done.watering": "Watered",
	"care_done.fertilizing": "Fertilized",
	"care_done.pruning": "Pruned",
	"care_done.repotting": "Repotted",
	"care_done.pest_control": "Treated for pests",
	"care_done.note": "Note",
	"care_done.task": "Care task done",
	"about.heading": "About this plant",
	"about.edit": "Edit plant details",
	"about.species": "Species",
	"about.species_provider": "From {provider}",
	"about.species_manual": "Entered by you",
	"about.add_species": "Add species",
	"about.area": "Area",
	"about.placement": "Placement",
	"about.since": "Since",
	"about.category": "Category",
	"about.tags": "Tags",
	"about.add_details": "Add details",
	"automations.body": "Use this plant in an automation or set up a notification.",
	"automations.notifications": "Set up notifications",
	"automations.open_device": "Open device",
	"automations.create": "Create automation",
	"automations.last_ran": "Last ran {time}",
	"automations.never_ran": "Never ran",
	"automations.yaml": "Defined in YAML",
	"automations.off": "Off",
	"automations.unavailable": "Unavailable",
	"automations.show_all": "Show all ({count})",
	"automations.all_plants": "For all plants",
	"automations.notification": "Notification",
	"stale_alert.title": "{name} last reported {age}.",
	"stale_alert.title_no_age": "{name} is not reporting.",
	"stale_alert.body": "Check its battery or connection.",
	"assigned.heading": "Assigned sensors",
	"assigned.empty": "No sensors yet.",
	"assigned.updated": "updated {age}",
	"assigned.not_found": "not found in Home Assistant",
	"assigned.main": "Main sensor",
	"assigned.own_sensor": "Smart Plants sensor, replace it",
	"assigned.menu": "Options for {name}",
	"assigned.change": "Change {role} sensors",
	"assigned.make_main": "Use as main sensor",
	"assigned.remove": "Remove from plant",
	"assigned.add": "Add sensor",
	"assigned.available": "Available: {roles}",
	"assigned.all_assigned": "Every reading has a sensor.",
	"sensors.edit_heading": "{role} sensors",
	"sensors.save_moisture": "Save soil moisture sensors",
	"sensors.summary_stale": "not updating after {duration}",
	"combine.heading": "Several sensors for one reading",
	"combine.secondary": "Average, lowest or highest value",
	"combine.edit_label": "Change how {role} sensors combine",
	"duration.days": "{count} d",
	"duration.hours": "{count} h",
	"duration.minutes": "{count} min",
	"duration.seconds": "{count} s",
	"troubleshooting.heading": "Troubleshooting",
	"troubleshooting.secondary": "Technical details, entity IDs and diagnostics for bug reports",
	"troubleshooting.entities_heading": "Sensor entities",
	"troubleshooting.plant_id": "Plant ID",
	"troubleshooting.device_id": "Device ID",
	"troubleshooting.moisture_heading": "Soil moisture evaluation",
	"troubleshooting.moisture_value": "Combined moisture",
	"troubleshooting.moisture_health": "Moisture health score",
	"troubleshooting.reasons": "Reasons",
	"troubleshooting.no_evaluation": "No evaluation is available right now.",
	"troubleshooting.download_heading": "Diagnostics file",
	"troubleshooting.download_hint": "A JSON file with this plant's configuration, sensor entity IDs and current evaluation for bug reports. It contains no name, notes, photo or credentials.",
	"care.filter_label": "Filter care entries",
	"care.filter_all": "All",
	"care.filter_notes": "Notes",
	"care.close_form": "Close form",
	"care.event_menu": "Options for {kind} on {date}",
	"settings.plant_heading": "Plant",
	"settings.name": "Name",
	"settings.rename": "Rename",
	"settings.save_name": "Save name",
	"settings.close": "Close",
	"settings.area": "Area",
	"settings.change_area": "Change area",
	"settings.photo": "Photo",
	"settings.species": "Species",
	"settings.species_provider": "{provider}, fetched {date}",
	"settings.species_none": "None",
	"settings.find_species": "Find species",
	"settings.change_species": "Change species",
	"targets.heading": "Soil moisture targets",
	"targets.from_species": "Values from the species.",
	"targets.needs_water": "Needs water below",
	"targets.ideal": "Ideal",
	"targets.too_wet": "Too wet above",
	"targets.default_hint": "Default {value}",
	"targets.custom_hint": "Your value · default {value}",
	"targets.reset": "Reset to defaults",
	"targets.save": "Save targets",
	"targets.error_number": "Enter a whole number from 1 to 99.",
	"targets.error_below": "Must be lower than “{field}” ({value}).",
	"targets.error_above": "Must be higher than “{field}” ({value}).",
	"targets.error_at_least": "Must be at least {value}.",
	"targets.error_at_most": "Must be {value} or lower.",
	"targets.error_sensors": "Unsaved change under Sensors: {error}",
	"other_targets.heading": "Other targets",
	"other_targets.secondary": "Temperature, humidity, light, fertilizer level and battery",
	"winter.other_targets_active": "Winter values apply now.",
	"other_targets.none": "Assign a temperature, humidity, light, fertilizer, CO₂ or battery sensor to set its targets.",
	"more_details.heading": "More details",
	"more_details.secondary": "Date acquired, category and tags",
	"more_details.secondary_site": "Sun exposure, container, date acquired, category and tags",
	"more_details.save_identity": "Save",
	"manage.heading": "Manage",
	"manage.pause": "Pause monitoring",
	"manage.pause_hint": "Stops alerts and readings",
	"manage.pause_button": "Pause",
	"manage.resume": "Resume monitoring",
	"manage.resume_hint": "Starts alerts and readings again",
	"manage.resume_button": "Resume",
	"manage.delete": "Delete plant",
	"manage.delete_hint": "Removes the plant and all its data",
	"manage.delete_button": "Delete",
	"api_error.busy": "Smart Plants is still finishing a change to this plant. Try again in a moment.",
	"api_error.conflict": "Something changed in the meantime. Check the details and try again.",
	"api_error.limit": "There's no room for another plant. Smart Plants keeps a limited number of plants and retired plants. Delete one you no longer need, then try again.",
	"manage.retire": "Retire plant",
	"manage.retire_hint": "Keeps photos and care history, frees the sensors",
	"manage.retire_button": "Retire",
	"manage.retire_menu": "Retire plant…",
	"dialog.delete_retire_hint": "To keep the photo and care history, retire the plant instead.",
	"dialog.delete_retire_instead": "Retire instead",
	"dialog.retire_title": "Retire {name}?",
	"dialog.retire_body": "Removes its device and frees its sensors. Photos and care history stay under Retired plants.",
	"dialog.retire_automations_one": "{count} automation uses this plant's entities and will stop working.",
	"dialog.retire_automations_other": "{count} automations use this plant's entities and will stop working.",
	"dialog.retire_confirm": "Retire",
	"archive.menu": "Retired plants",
	"archive.title": "Retired plants",
	"archive.loading": "Loading retired plants…",
	"archive.empty": "There are no retired plants.",
	"archive.date_range": "{start} – {end}",
	"archive.fact_acquired": "Acquired",
	"archive.fact_added": "Added",
	"archive.fact_retired": "Retired",
	"archive.fact_monitored": "Monitored for",
	"archive.years_one": "{count} year",
	"archive.years_other": "{count} years",
	"archive.months_one": "{count} month",
	"archive.months_other": "{count} months",
	"archive.duration_both": "{years}, {months}",
	"archive.days_one": "{count} day",
	"archive.days_other": "{count} days",
	"archive.less_than_day": "Less than a day",
	"archive.care_count": "{kind}: {count}",
	"archive.care_heading": "Care history",
	"archive.restore": "Restore",
	"archive.delete": "Delete for good",
	"archive.retired_toast": "{name} retired",
	"archive.retired_new_plant": "Add plant with its sensors",
	"archive.retired_open": "Open",
	"archive.restored_toast": "{name} restored",
	"archive.deleted_toast": "{name} deleted for good",
	"archive.restore_title": "Restore {name}?",
	"archive.restore_body": "Comes back with photos, care history, species and sensors. Custom thresholds and care tasks aren't restored.",
	"archive.restore_name": "Name",
	"archive.restore_name_taken": "A plant named {name} already exists.",
	"archive.restore_name_required": "Enter a name.",
	"archive.restore_name_length": "Enter a name of up to 200 characters.",
	"archive.restore_in_use": "These sensors are used by other plants now:",
	"archive.restore_share": "Use them for this plant too",
	"archive.restore_missing": "These sensors no longer exist and are left out:",
	"archive.restore_area_missing": "The area {area} no longer exists. The plant gets no area.",
	"archive.restore_without": "Restore without them",
	"archive.restore_confirm": "Restore",
	"archive.restore_changed": "Another plant took this name or a sensor in the meantime. Check the details, then restore again.",
	"archive.restore_blocked_limit": "Smart Plants already manages as many plants as it can. Delete a plant first.",
	"archive.restore_blocked_busy": "The old device is still being removed. Try again in a moment.",
	"archive.delete_title": "Delete {name} for good?",
	"archive.delete_body": "Its photos and care history are removed. This can't be undone.",
	"archive.delete_confirm": "Delete for good",
	"plant_card.retired_body": "{name} was retired.",
	"care_task_type.fertilize": "Fertilize",
	"care_task_type.prune": "Prune",
	"care_task_type.repot": "Repot",
	"care_task_type.pests": "Check for pests",
	"care_task_type.winter_protection": "Winter protection",
	"care_task_type.custom": "Custom task",
	"care_plan.heading": "Care plan",
	"care_plan.add_task": "Add task",
	"care_plan.full": "Up to 20 tasks per plant.",
	"care_plan.tasks_label": "Care tasks",
	"care_plan.empty": "Get reminders for fertilizing, repotting and more.",
	"care_plan.last_done": "Last done: {date}",
	"care_plan.never_done": "Not done yet",
	"care_plan.done": "Done",
	"care_plan.done_label": "Mark {name} as done",
	"care_plan.task_menu": "Options for {name}",
	"care_plan.menu_mark_done": "Mark as done…",
	"care_plan.menu_skip": "Skip this time",
	"care_plan.menu_edit": "Edit",
	"care_plan.menu_automate": "Automate…",
	"care_plan.menu_delete": "Delete",
	"care_plan.month_range": "{start}–{end}",
	"care_plan.schedule_yearly": "Once a year, {months}",
	"care_plan.every_days_one": "Every day",
	"care_plan.every_days_other": "Every {count} days",
	"care_plan.every_weeks_one": "Every week",
	"care_plan.every_weeks_other": "Every {count} weeks",
	"care_plan.every_months_one": "Every month",
	"care_plan.every_months_other": "Every {count} months",
	"care_plan.every_years_one": "Every year",
	"care_plan.every_years_other": "Every {count} years",
	"care_plan.schedule_growing_only": "{every} · growing season only",
	"care_plan.overdue_one": "Overdue 1 day",
	"care_plan.overdue_other": "Overdue {count} days",
	"care_plan.due_today": "Due today",
	"care_plan.due_until": "Due until {date}",
	"care_plan.resting_until": "Resting until {date}",
	"care_plan.done_this_year": "Done for this year",
	"care_plan.skipped_this_year": "Skipped this year",
	"care_plan.missed_this_year": "Missed this year",
	"care_plan.from_date": "From {date}",
	"care_plan.tomorrow": "Tomorrow",
	"care_plan.in_days_one": "In 1 day",
	"care_plan.in_days_other": "In {count} days",
	"care_plan.in_weeks_one": "In 1 week",
	"care_plan.in_weeks_other": "In {count} weeks",
	"care_plan.in_months_one": "In 1 month",
	"care_plan.in_months_other": "In {count} months",
	"care_plan.error_name_required": "Enter a name for this task.",
	"care_plan.error_name_length": "Use at most 60 characters.",
	"care_plan.error_months": "Pick at least one month.",
	"care_plan.error_every": "Enter a whole number from 1 to 999.",
	"care_plan.error_instructions_length": "Use at most 4,000 characters.",
	"care_plan.error_last_done": "Enter a valid date.",
	"care_plan.error_last_done_future": "The date can't be in the future.",
	"care_plan.error_task_gone": "This task no longer exists. It may have been deleted somewhere else.",
	"care_plan.error_overlap": "This task was changed somewhere else while you edited it: {fields}. For these fields the form still shows your values; the other fields show the other change. Save again to keep your values, or cancel to keep the other change.",
	"care_plan.overlap_name": "name",
	"care_plan.overlap_schedule": "when it's due",
	"care_plan.overlap_instructions": "instructions",
	"care_plan.overlap_baseline_done_on": "last done",
	"care_plan.summary_pick_months": "Once a year · pick the months",
	"care_plan.summary_enter_interval": "Repeating · enter how often",
	"care_plan.add_title": "Add care task",
	"care_plan.edit_title": "Edit care task",
	"care_plan.add_intro": "What do you want to be reminded of?",
	"care_plan.suggestions_for": "Suggestions for",
	"care_plan.suggestion_source": "OpenPlantBook · {topic}",
	"care_plan.note_fertilization": "fertilizing",
	"care_plan.note_pruning": "pruning",
	"care_plan.suggestion_add": "Add {name} task",
	"care_plan.show_more": "Show more",
	"care_plan.show_less": "Show less",
	"care_plan.from_scratch": "Or start from scratch",
	"care_plan.note_hint": "OpenPlantBook has a care note for this",
	"care_plan.note_use": "Use as instructions",
	"care_plan.note_applied": "From OpenPlantBook",
	"care_plan.preset_exists": "Already in the care plan",
	"care_plan.preset_custom": "Your own name and schedule",
	"care_plan.name": "Name",
	"care_plan.name_optional": "Name (optional)",
	"care_plan.when_due": "When is it due?",
	"care_plan.mode_interval": "Repeating",
	"care_plan.mode_yearly": "Once a year",
	"care_plan.every": "Every",
	"care_plan.unit": "Unit",
	"care_plan.unit_days": "Days",
	"care_plan.unit_weeks": "Weeks",
	"care_plan.unit_months": "Months",
	"care_plan.unit_years": "Years",
	"care_plan.growing_only": "Only in the growing season",
	"care_plan.growing_only_hint": "Waits during the rest period ({months}).",
	"care_plan.months": "Months",
	"care_plan.months_hint": "Pick the first month, then the last month.",
	"care_plan.instructions": "Instructions (optional)",
	"care_plan.instructions_placeholder": "What to do, shown with the task",
	"care_plan.more_options": "More options",
	"care_plan.last_done_field": "Last done",
	"care_plan.last_done_hint": "Leave empty if it's due now.",
	"care_plan.delete": "Delete",
	"care_plan.back": "Back",
	"care_plan.save": "Save",
	"care_plan.close": "Close",
	"care_plan.confirm_delete": "Delete {name}? Automations that use it stop working.",
	"care_plan.added_toast": "{name} added to the care plan",
	"care_plan.saved_toast": "{name} saved",
	"care_plan.done_toast": "{name} marked as done",
	"care_plan.skipped_toast": "{name} skipped this time",
	"care_plan.deleted_toast": "{name} deleted",
	"care_plan.undo": "Undo",
	"care_plan.form_also_marks": "Also marks {name} as done.",
	"care_plan.automate_title": "Automate “{name}”",
	"care_plan.automate_intro": "Use these entities in automations.",
	"care_plan.automate_due": "On while {name} is due",
	"care_plan.automate_next": "Next due date",
	"care_plan.automate_next_disabled": "Disabled by default.",
	"care_plan.automate_care_due": "On while any care task of this plant is due",
	"care_plan.automate_missing": "Entity not found yet. Reload the page in a moment.",
	"care_plan.automate_action_before": "Mark it as done with the action ",
	"care_plan.automate_action_after": ".",
	"care_plan.open_automation_editor": "Open automation editor",
	"care_plan.copy": "Copy {entity}",
	"care_plan.copied": "Copied {entity}",
	"care_plan.copy_failed": "Couldn't copy. Select the entity ID and copy it by hand.",
	"care_plan.line_more": "{names} +{count}",
	"care_plan.plan_menu": "Care plan options",
	"care_plan.rest_set": "Set rest period",
	"care_plan.rest_edit": "Edit rest period",
	"care_plan.rest_period": "Rest period",
	"care_plan.rest_months_label": "Rest months: {months}",
	"care_plan.edit": "Edit",
	"care_plan.growing_season": "Growing season",
	"care_plan.rest_all_running": "all tasks keep running",
	"care_plan.rest_tasks_off_one": "1 task off during rest",
	"care_plan.rest_tasks_off_other": "{count} tasks off during rest",
	"care_plan.rest_tasks_off_now_one": "1 task off",
	"care_plan.rest_tasks_off_now_other": "{count} tasks off",
	"care_plan.rest_intro": "Months with little growth, for example winter for outdoor plants.",
	"care_plan.rest_months": "Rest months",
	"care_plan.rest_off_heading": "Off during rest",
	"care_plan.rest_no_repeating": "No repeating tasks yet.",
	"care_plan.rest_remove": "Remove",
	"care_plan.rest_error_months": "Pick the rest months.",
	"care_plan.rest_error_whole_year": "A rest period can't cover the whole year.",
	"care_plan.rest_saved_toast": "Rest period saved",
	"care_plan.rest_removed_toast": "Rest period removed",
	"care_plan.due_chips_label": "Care due",
	"care_plan.more_due": "and {count} more due",
	"care_plan.schedule_reading": "{rule} · {source}",
	"care_plan.condition_below": "Below {value}",
	"care_plan.condition_above": "Above {value}",
	"care_plan.due_now": "Due",
	"care_plan.reading_due": "Due · {reading}",
	"care_plan.reading_still_cold": "still cold",
	"care_plan.reading_still_warm": "still warm",
	"care_plan.reading_until_above": "until above {value}",
	"care_plan.reading_until_below": "until below {value}",
	"care_plan.reading_done_on": "Done {date} · {until}",
	"care_plan.reading_waiting": "Waiting · {until}",
	"care_plan.reading_none": "No reading",
	"care_plan.reading_below_since": "Below {value} since {since} · due {time}",
	"care_plan.reading_above_since": "Above {value} since {since} · due {time}",
	"care_plan.reading_not_needed": "Not needed · {reading}",
	"care_plan.reading_not_needed_plain": "Not needed",
	"care_plan.error_source": "Pick a sensor.",
	"care_plan.error_value": "Enter a number.",
	"care_plan.error_for_hours": "Enter hours from 0 to 72, in whole minutes.",
	"care_plan.error_reset_below": "Enter the value or a higher number.",
	"care_plan.error_reset_above": "Enter the value or a lower number.",
	"care_plan.summary_pick_source": "Reading · pick a sensor",
	"care_plan.subject_temperature": "the temperature",
	"care_plan.subject_soil_temperature": "the soil temperature",
	"care_plan.subject_humidity": "the humidity",
	"care_plan.subject_moisture": "the soil moisture",
	"care_plan.subject_illuminance": "the light",
	"care_plan.subject_conductivity": "the fertilizer level",
	"care_plan.subject_co2": "the CO₂ level",
	"care_plan.summary_below": "When {subject} is below {value}",
	"care_plan.summary_above": "When {subject} is above {value}",
	"care_plan.summary_below_enter": "When {subject} is below … · enter a value",
	"care_plan.summary_above_enter": "When {subject} is above … · enter a value",
	"care_plan.summary_for_hours_one": "for 1 h",
	"care_plan.summary_for_hours_other": "for {count} h",
	"care_plan.summary_again_above": "due again above {value}",
	"care_plan.summary_again_below": "due again below {value}",
	"care_plan.mode_reading": "Reading",
	"care_plan.reading": "Reading",
	"care_plan.reading_choose": "Choose a sensor",
	"care_plan.reading_group_plant": "This plant's sensors",
	"care_plan.reading_group_other": "Other sensor",
	"care_plan.reading_other": "Any other sensor…",
	"care_plan.reading_role_value": "{role} · {value}",
	"care_plan.reading_sensor": "Sensor",
	"care_plan.reading_no_sensors": "No sensors with a numeric state",
	"care_plan.due_when": "Due when",
	"care_plan.below": "Below",
	"care_plan.above": "Above",
	"care_plan.value": "Value",
	"care_plan.value_placeholder": "e.g. 5",
	"care_plan.min_temp_hint": "OpenPlantBook: minimum {value}",
	"care_plan.min_temp_use": "Use",
	"care_plan.min_temp_use_label": "Use the OpenPlantBook minimum of {value}",
	"care_plan.min_temp_applied": "From OpenPlantBook's minimum temperature.",
	"care_plan.more_options_reading": "delay, due again",
	"care_plan.for_hours": "Only after (optional)",
	"care_plan.hours": "h",
	"care_plan.for_hours_hint": "How long the reading must stay there.",
	"care_plan.reset_after_above": "Due again after above",
	"care_plan.reset_after_below": "Due again after below",
	"care_plan.reset_hint": "After Done, the task waits until the reading reaches this value.",
	"care_plan.preset_winter": "When it gets cold",
	"care_plan.preset_winter_needs_source": "Needs a temperature sensor or a weather forecast",
	"care_plan.note_min_temperature": "minimum temperature",
	"care_plan.grows_above": "Grows above {value}",
	"care_plan.suggestion_add_winter": "Add winter protection",
	"care_plan.reading_group_forecast": "Weather forecast",
	"care_plan.reading_group_forecast_entity": "Weather forecast · {name}",
	"care_plan.forecast_row_low": "Lowest temperature · {window}",
	"care_plan.forecast_row_high": "Highest temperature · {window}",
	"care_plan.forecast_window_24": "next 24 h",
	"care_plan.forecast_window_48": "next 2 days",
	"care_plan.forecast_window_72": "next 3 days",
	"care_plan.forecast_window_long_24": "next 24 hours",
	"care_plan.forecast_window_long_48": "next 2 days",
	"care_plan.forecast_window_long_72": "next 3 days",
	"care_plan.subject_forecast_low": "the forecast low for the {window}",
	"care_plan.subject_forecast_high": "the forecast high for the {window}",
	"care_plan.forecast_rule_low_below": "Forecast low below {value}",
	"care_plan.forecast_rule_low_above": "Forecast low above {value}",
	"care_plan.forecast_rule_high_below": "Forecast high below {value}",
	"care_plan.forecast_rule_high_above": "Forecast high above {value}",
	"care_plan.forecast_value": "forecast {value}",
	"care_plan.forecast_none": "No forecast",
	"care_plan.forecast_short": "Forecast only until {time}",
	"care_plan.weather_entity": "Weather entity",
	"care_plan.error_weather_missing": "Weather entity not found. Choose another one.",
	"care_plan.error_weather_unit": "This weather entity reports no temperature unit. Choose another one.",
	"care_plan.look_ahead": "Look ahead",
	"care_plan.look_ahead_24": "Next 24 hours",
	"care_plan.look_ahead_48": "Next 2 days",
	"care_plan.look_ahead_72": "Next 3 days",
	"care_plan.look_ahead_hint": "Shorter times are more reliable.",
	"care_plan.more_options_forecast": "look ahead, due again",
	"overview.tile_care": "Care due",
	"card.care_due": "Care: {tasks}",
	"card.care_overdue": "overdue",
	"snooze.menu": "Snooze alerts…",
	"snooze.menu_change": "Change snooze…",
	"snooze.title": "Snooze alerts for {name}",
	"snooze.title_change": "Change snooze for {name}",
	"snooze.intro": "Smart Plants notifications wait until the snooze ends.",
	"snooze.current": "Snoozed until {date}",
	"snooze.choices": "Snooze for",
	"snooze.preset_1": "1 day",
	"snooze.preset_3": "3 days",
	"snooze.preset_7": "1 week",
	"snooze.preset_14": "2 weeks",
	"snooze.preset_date": "Until date…",
	"snooze.preset_until": "Until {date}",
	"snooze.date_label": "Last snoozed day",
	"snooze.date_hint": "Alerts resume after this day.",
	"snooze.error_date": "Choose a day from tomorrow up to one year from today.",
	"snooze.confirm": "Snooze",
	"snooze.resume": "Resume",
	"snooze.resume_label": "Resume alerts for {name}",
	"snooze.chip": "Snoozed until {date}",
	"snooze.menu_all": "Snooze all plants…",
	"snooze.title_all": "Snooze all plants",
	"snooze.all_summary_one": "Snoozes {count} plant.",
	"snooze.all_summary_other": "Snoozes {count} plants.",
	"snooze.all_paused": "Paused plants are left out.",
	"snooze.all_kept_one": "{count} plant is already snoozed longer.",
	"snooze.all_kept_other": "{count} plants are already snoozed longer.",
	"snooze.all_none": "Every plant is already snoozed longer and keeps its end.",
	"snooze.resume_all": "Resume all",
	"snooze.resume_all_hint_one": "Ends the snooze of {count} plant.",
	"snooze.resume_all_hint_other": "Ends the snooze of {count} plants.",
	"snooze.all_done_one": "{count} plant snoozed until {date}",
	"snooze.all_done_other": "{count} plants snoozed until {date}",
	"snooze.all_resumed_one": "Alerts resumed for {count} plant",
	"snooze.all_resumed_other": "Alerts resumed for {count} plants",
	"snooze.all_unchanged": "No plant changed",
	"snooze.all_undone": "Previous snoozes restored",
	"snooze.all_undone_kept_one": "Previous snoozes restored. {count} plant was changed since and keeps its snooze.",
	"snooze.all_undone_kept_other": "Previous snoozes restored. {count} plants were changed since and keep their snooze.",
	"snooze.all_undo_none": "Nothing restored: every plant was changed since and keeps its snooze.",
	"snooze.undo": "Undo",
	"notifications.title": "Notifications",
	"notifications.add": "Add notification",
	"notifications.add_title": "New notification",
	"notifications.loading": "Loading notifications…",
	"notifications.toggle_on_failed": "{name} couldn't be turned on: {error}",
	"notifications.toggle_off_failed": "{name} couldn't be turned off: {error}",
	"notifications.intro": "Notifications are saved as automations.",
	"notifications.existing": "Your notifications",
	"notifications.last_sent": "Last sent {time}",
	"notifications.never_sent": "Not sent yet",
	"notifications.edit": "Edit",
	"notifications.edit_label": "Edit {name}",
	"notifications.covers": "For {plants}",
	"notifications.covers_all": "For all plants",
	"notifications.covers_none": "The chosen plants were removed",
	"notifications.empty_heading": "No notifications yet",
	"notifications.empty_body": "Get a daily report or a message when a plant needs water.",
	"notifications.empty_action": "Set one up",
	"notifications.kind": "Notification",
	"notifications.daily": "Daily plant report",
	"notifications.daily_help": "Only sent when something is due.",
	"notifications.daily_time": "Time",
	"notifications.water": "Tell me right away when a plant needs water",
	"notifications.water_delay": "After",
	"notifications.delay_none": "Right away",
	"notifications.quiet": "Quiet hours",
	"notifications.quiet_help": "The daily report still lists the plant.",
	"notifications.quiet_from": "From",
	"notifications.quiet_to": "To",
	"notifications.plants": "Plants",
	"notifications.plants_all": "All plants",
	"notifications.plants_choose": "Choose plants",
	"notifications.error_no_plants": "Choose at least one plant.",
	"notifications.send_to": "Send to",
	"notifications.group_entities": "Notification entities",
	"notifications.group_services": "Notification services",
	"notifications.persistent": "Home Assistant notification",
	"notifications.open_editor": "Open in automation editor",
	"notifications.exists": "You already have this notification.",
	"notifications.yaml_help": "Needs the default automations.yaml setup. Otherwise copy the YAML from the editor into your own files.",
	"notifications.editor_fallback": "The automation editor couldn't be filled in. Add the Smart Plants trigger and a notify action yourself.",
	"notifications.alias_daily": "Smart Plants: daily plant report",
	"notifications.alias_water": "Smart Plants: plant needs water",
	"notifications.description_daily": "Created in Smart Plants → Notifications. Sends a short list of the plants that need water, have problems or have care tasks due.",
	"notifications.description_water": "Created in Smart Plants → Notifications. Sends a message when a plant has needed water for {delay}. Snoozed plants send theirs when the snooze ends.",
	"notifications.description_water_now": "Created in Smart Plants → Notifications. Sends a message when a plant needs water. Snoozed plants send theirs when the snooze ends.",
	"notifications.msg_water_title": "{plant} needs water",
	"notifications.msg_water_body": "Water it when you get a chance.",
	"plant_card.name": "Smart Plants plant card",
	"plant_card.description": "One plant with its status, soil moisture, readings and a Watered button.",
	"plant_card.missing_title": "Plant not found",
	"plant_card.missing_body": "Edit the card to pick another plant.",
	"plant_card.no_plant": "Pick a plant in the card editor.",
	"plant_card.care_due": "Care due",
	"plant_card.paused": "Monitoring is paused",
	"plant_card.open_label": "Open {name} in Smart Plants",
	"plant_card.details_label": "Show details for {name}",
	"plant_card.unauthorized": "You don't have permission to log care",
	"plant_card.load_error": "The plant card could not be loaded. Trying again shortly.",
	"plant_card.log_failed": "Watering could not be logged for {name}",
	"plant_card.undo_failed": "Watering could not be removed for {name}",
	"plant_card.editor_plant": "Plant",
	"plant_card.editor_show_readings": "Show readings",
	"plant_card.editor_show_readings_help": "Moisture bar and reading chips",
	"plant_card.editor_show_watering": "Show Watered button",
	"plant_card.editor_show_watering_help": "Logs a watering for this plant",
	"winter.add": "Add winter values",
	"winter.add_hint": "Other limits for the cold months, for example in a cool garage.",
	"winter.title": "Winter values",
	"winter.active_now": "Active now",
	"winter.when_both": "Apply during the rest period ({months}) or while the placement is winter quarters.",
	"winter.when_rest": "Apply during the rest period ({months}).",
	"winter.when_storage": "Apply while the placement is winter quarters.",
	"winter.next": "Next: from {date} (rest period).",
	"winter.never": "Set a rest period or winter quarters to use them.",
	"winter.change_placement": "Change placement",
	"winter.same_summary": "{check}: same as normal",
	"winter.change": "{check} {winter} instead of {normal}",
	"winter.no_alert": "no alert",
	"winter.no_alert_short": "No alert",
	"winter.edit": "Edit winter values",
	"winter.remove": "Remove",
	"winter.remove_title": "Remove winter values?",
	"winter.remove_body": "{name} uses its normal values all year again.",
	"winter.removed": "Winter values removed",
	"winter.restored": "Winter values restored",
	"winter.undo_failed": "Couldn't put the winter values back. Add them again under Settings.",
	"winter.undo": "Undo",
	"winter.saved": "Winter values saved.",
	"winter.editor_title": "Winter values for {name}",
	"winter.editor_intro": "Replace the normal values in winter.",
	"winter.editor_when": "When: {when}",
	"winter.field_cold": "Too cold below",
	"winter.field_hot": "Too warm above",
	"winter.field_light": "At least",
	"winter.field_low": "Too low below",
	"winter.field_high": "Too high above",
	"winter.field_dry": "Too dry below",
	"winter.field_damp": "Too damp above",
	"winter.same": "Same as normal",
	"winter.normally": "Normally {value}",
	"winter.light_off_hint": "0 = no light alert",
	"winter.suggest_temperature": "Suggestion: {value}, the lowest temperature {species} survives (OpenPlantBook).",
	"winter.suggest_moisture": "Suggestion: {min} and {target}",
	"winter.suggest_light": "Suggestion: 0 lx (no light alert)",
	"winter.suggest_conductivity": "Suggestion: {value}",
	"winter.use": "Use",
	"winter.warn_survival": "Colder than {species} survives ({value}).",
	"winter.error_temperature": "Keep Too cold below well under Too warm above, between {min} and {max} {unit}.",
	"winter.error_soil_temperature": "Keep Too cold below well under Too warm above, between {min} and {max} {unit}.",
	"winter.error_moisture": "Use whole numbers from 1 to 99 that go up from Needs water below to Ideal to Too wet above, at least 4 % apart from first to last.",
	"winter.error_light": "Enter a value from 0 to {max} lx.",
	"winter.error_conductivity": "Keep Too low below well under Too high above, between 0 and 10,000 µS/cm.",
	"winter.error_humidity": "Keep Too dry below well under Too damp above, between 0 and 100 %.",
	"winter.error_empty": "Enter a value.",
	"winter.changed_elsewhere": "The winter values were changed somewhere else. Fields you didn't change now show the new values. Check them and save again.",
	"winter.conflict": "This plant was changed somewhere else. Close this dialog and check the changes before you save.",
	"winter.save": "Save winter values",
	"winter.chip_until": "Winter values until end of {month}",
	"winter.chip_storage": "Winter values · winter quarters",
	"winter.reason_rest": "Winter values apply during the rest period ({months}):",
	"winter.reason_storage": "Winter values apply in winter quarters:",
	"winter.reason_storage_rest": "Winter values apply in winter quarters and during the rest period ({months}):",
	"winter.paused": "They don't apply while the plant is paused.",
	"winter.range_tooltip": "Winter value. Normally {normal}.",
	"winter.icon_label": "Winter values apply",
	"winter.hint_storage": "In winter quarters?",
	"care_photos.add": "Add photo",
	"care_photos.add_menu": "Add photos",
	"care_photos.entry_full": "Up to {max} photos per entry.",
	"care_photos.plant_full": "Photo limit reached ({max}). Remove older photos to add new ones.",
	"care_photos.drop": "Drop photos here",
	"care_photos.list_label": "Photos for this entry",
	"care_photos.item_picked": "Photo {index}, not uploaded yet",
	"care_photos.item_stored": "Photo {index}, saved",
	"care_photos.item_removed": "Photo {index}, removed when you save",
	"care_photos.item_waiting": "Photo {index}, waiting to upload",
	"care_photos.item_uploading": "Photo {index}, uploading, {percent}",
	"care_photos.item_done": "Photo {index}, uploaded",
	"care_photos.item_failed": "Photo {index}, upload failed",
	"care_photos.item_preparing": "Photo {index}, preparing",
	"care_photos.remove_item": "Remove photo {index}",
	"care_photos.keep_item": "Keep photo {index}",
	"care_photos.after_save_one": "{count} photo is uploaded on save.",
	"care_photos.after_save_other": "{count} photos are uploaded on save.",
	"care_photos.preparing_one": "Preparing {count} photo…",
	"care_photos.preparing_other": "Preparing {count} photos…",
	"care_photos.uploading": "Uploading photo {index} of {count}, {percent}",
	"care_photos.saved_one": "{kind} saved with {count} photo.",
	"care_photos.saved_other": "{kind} saved with {count} photos.",
	"care_photos.failed": "{kind} is saved. Photo {index} of {count} couldn't be uploaded: {reason}",
	"care_photos.failed_many": "{kind} is saved. {failed} of {count} photos couldn't be uploaded: {reason}",
	"care_photos.retry": "Retry upload",
	"care_photos.skip": "Skip",
	"care_photos.too_many_one": "Up to {max} photos per entry. {count} photo wasn't added.",
	"care_photos.too_many_other": "Up to {max} photos per entry. {count} photos weren't added.",
	"care_photos.unusable": "“{name}” can't be used: {reason}",
	"care_photos.low_disk": "Low disk space ({free} MB free). Upload anyway?",
	"care_photos.low_disk_upload": "Upload",
	"care_photos.error_disk_low": "There's too little free disk space on Home Assistant for more photos. Free up space, then try again.",
	"care_photos.error_limit_total": "Smart Plants already stores {max} photos, the most it can hold. Remove photos on any plant to add new ones.",
	"care_photos.error_proxy": "The photo is larger than your proxy allows (NGINX add-on: 1 MB by default).",
	"care_photos.error_too_large": "The photo is larger than Home Assistant accepts.",
	"care_photos.error_timeout": "Upload timed out.",
	"care_photos.error_cancelled": "Upload cancelled.",
	"care_photos.error_note_needs_text": "Add a text or delete the note.",
	"care_photos.entry": "{kind} on {date}",
	"care_photos.open": "Open photo {index} of {count}: {entry}",
	"care_photos.alt": "Photo {index} of {count}, {entry}",
	"care_photos.alt_note": "Photo {index} of {count}, {entry}: {note}",
	"care_photos.more": "+{count}",
	"care_photos.filter": "With photos",
	"care_photos.viewer_title": "{kind} · {date}",
	"care_photos.position": "Photo {index} of {count}",
	"care_photos.close": "Close photo",
	"care_photos.previous": "Previous photo",
	"care_photos.next": "Next photo",
	"care_photos.options": "Photo options",
	"care_photos.download": "Download",
	"care_photos.remove": "Remove photo",
	"care_photos.remove_confirm": "Remove this photo from the {kind} on {date}? This can't be undone.",
	"care_photos.removed": "Photo removed",
	"care_photos.load_failed": "Photo couldn't be loaded",
	"care_photos.archive_count": "Photos: {count}",
	"care_photos.undo_confirm_one": "Also removes {count} photo. Continue?",
	"care_photos.undo_confirm_other": "Also removes {count} photos. Continue?",
	"care_photos.discard": "Discard",
	"care_photos.error_in_progress": "The photo is still being saved. Try again in a moment.",
	"care_photos.leave_confirm": "Photos for this plant aren't saved yet. Leave anyway?",
	"care_photos.note_unknown": "It isn't known whether the note was saved. Retry to finish it, or discard it.",
	"care_photos.error_key_conflict": "This photo is already saved with another entry, so it was left out.",
	"care_photos.note_label": "Note (optional with a photo)",
	"care_photos.item_picked_cropped": "Photo {index}, cropped, not uploaded yet",
	"care_photos.crop_item": "Crop photo {index}",
	"care_photos.crop_again": "Change crop of photo {index}",
	"care_photos.open_item": "Open photo {index} to crop it",
	"care_photos.strip": "All photos in this view",
	"timeline.watered_one": "Watering",
	"timeline.watered_other": "Watered {count}×",
	"timeline.range": "{from} – {to}",
	"timeline.age": "{years} y {months} m",
	"timeline.age_months": "{months} m",
	"timeline.age_years": "{years} y",
	"timeline.age_new": "< 1 m",
	"timeline.title": "Care timeline",
	"timeline.entries": "Entries",
	"timeline.plant": "Plant: {name}",
	"timeline.all_plants": "All plants",
	"timeline.retired": "Retired",
	"timeline.filter": "Filter",
	"timeline.filter_active_one": "Filter, {count} active",
	"timeline.filter_active_other": "Filter, {count} active",
	"timeline.kinds": "Care kinds",
	"timeline.plain_waterings": "Waterings without photos",
	"timeline.photos_only": "Only entries with photos",
	"timeline.reset": "Reset",
	"timeline.done": "Done",
	"timeline.reset_filters": "Reset filters",
	"timeline.empty_title": "No care recorded yet",
	"timeline.empty": "Once you log care on a plant, it shows up here, for all plants at a glance.",
	"timeline.no_match": "No entries for this selection.",
	"timeline.no_photo_match": "No entries with photos for this selection.",
	"timeline.only_waterings": "Only waterings recorded so far.",
	"timeline.show_waterings": "Show waterings",
	"timeline.open_plant": "Open {name}",
	"timeline.age_new_long": "less than a month",
	"timeline.loading": "Loading care entries…",
	"timeline.load_failed": "The care timeline couldn't be loaded: {error}",
	"timeline.end": "No older entries",
	"timeline.more_failed": "Couldn't load older entries.",
	"care_photos.viewer_title_plant": "{plant} · {kind} · {date}",
	"care_photos.entry_plant": "{plant}: {kind} on {date}",
	"photo_review.title": "Review photos",
	"photo_review.photos": "Photos",
	"photo_review.add": "Add",
	"photo_review.done": "Done",
	"photo_review.close": "Close",
	"photo_review.discard_one": "Discard photo",
	"photo_review.discard_other": "Discard photos",
	"photo_review.counter": "{index} / {count}",
	"photo_review.alt_cropped": "Photo {index} of {count}, cropped",
	"photo_review.show": "Show photo {index} of {count}",
	"photo_review.cropped": "Photo {index} cropped",
	"photo_review.uncropped": "Photo {index} whole again",
	"photo_review.crop_waiting": "Preparing photo {index} for cropping…",
	"photo_review.crop_unavailable": "Photo {index} can't be cropped in this browser.",
	"photo_crop.failed": "“{name}” couldn't be cropped and stays as it was: {reason}",
	"photo_crop.title": "Crop",
	"photo_crop.reset": "Reset",
	"photo_crop.apply": "Apply",
	"photo_crop.aspect": "Aspect ratio",
	"photo_crop.free": "Free",
	"photo_crop.aspect_free": "Free, no fixed aspect ratio",
	"photo_crop.aspect_square": "Square, 1:1",
	"photo_crop.aspect_landscape": "Landscape, 4:3",
	"photo_crop.aspect_portrait": "Portrait, 3:4",
	"photo_crop.rotate": "Rotate 90°",
	"photo_crop.frame": "Crop area, {width} × {height} pixels",
	"photo_crop.keys": "Arrow keys move the crop area over the photo, with Shift in large steps. Plus zooms in, minus zooms out. Escape cancels.",
	"photo_crop.corner_keys": "Arrow keys move this corner, with Shift in large steps.",
	"photo_crop.corner_nw": "Top left corner",
	"photo_crop.corner_ne": "Top right corner",
	"photo_crop.corner_sw": "Bottom left corner",
	"photo_crop.corner_se": "Bottom right corner",
	"photo_crop.hint_touch": "Drag the corners · pinch to zoom the photo · drag to move it",
	"photo_crop.hint_mouse": "Drag the corners · mouse wheel or trackpad pinch zooms · drag the photo to move it",
	"photo_crop.result": "Cropped",
	"photo_crop.result_whole": "Whole photo",
	"photo_crop.size": "{width} × {height} px",
	"photo_crop.live": "Crop area {width} × {height} pixels, {left} from left, {top} from top",
	"photo_crop.live_rotated": "Rotated {degrees} degrees",
	"care.confirm_delete_photos_one": "Delete this {kind} and its photo? This can't be undone.",
	"care.confirm_delete_photos_other": "Delete this {kind} and its {count} photos? This can't be undone.",
	"care_form.photos": "Photos",
	"care_form.task_done": "{name} done",
	"care_form.save": "Save",
	"care_form.done": "Done",
	"care_form.saving": "Saving…",
	"care_form.saved": "Saved",
	"care_form.discard_q": "Discard?",
	"care_form.discard_photos_q": "Discard photos?",
	"care_form.discard": "Discard",
	"care_form.keep": "Keep editing",
	"care_form.delete_note_one": "Delete note and photo?",
	"care_form.delete_note_other": "Delete note and {count} photos?",
	"care_form.delete": "Delete",
	"care_form.keep_note": "Keep",
	"care_form.stale": "Changed elsewhere.",
	"care_form.offline": "Not available.",
	"care_form.reload": "Reload",
	"care_form.show_older": "Show older",
	"care_form.plan": "Plan",
	"care_form.close": "Close",
	"rainfall.title": "Rain",
	"rainfall.empty": "Shows rain in the care history and doesn't mistake it for watering.",
	"rainfall.choose": "Choose a rain sensor",
	"rainfall.sensor": "Rain sensor",
	"rainfall.loading": "Loading the rain sensor…",
	"rainfall.load_failed": "Rain and irrigation couldn't be loaded: {error}",
	"rainfall.last": "Last {date}",
	"rainfall.last_amount": "Last {date}, {amount}",
	"rainfall.never": "No rain yet",
	"rainfall.plants_one": "{count} plant",
	"rainfall.plants_other": "{count} plants",
	"rainfall.no_data": "No data right now",
	"rainfall.no_data_since": "No data since {when}",
	"rainfall.missing": "This sensor no longer exists",
	"rainfall.no_sensors": "No rain sensor found",
	"rainfall.checking": "Reading the last days…",
	"rainfall.question": "What does this sensor show?",
	"rainfall.reading_counter": "Rain since midnight or in total",
	"rainfall.reading_report": "Rain since its last reading",
	"rainfall.reading_rolling_sum": "Rain of the last 24 hours",
	"rainfall.error_rolling_sum": "This sensor always shows the last 24 hours. Choose one that starts at 0 every day.",
	"rainfall.error_unsuitable": "This sensor doesn't measure rain. Choose another one.",
	"rainfall.error_already_set_up": "There is a rain sensor already. Close this window to see it.",
	"rainfall.preview": "Last 7 days",
	"rainfall.preview_unit": "Last 7 days, in {unit}",
	"rainfall.preview_dry": "No rain in the last 7 days.",
	"rainfall.preview_unknown": "No readings from the last days.",
	"rainfall.no_amount": "This sensor doesn't report an amount.",
	"rainfall.today": "Today",
	"rainfall.dry": "no rain",
	"rainfall.plants_heading": "Rain reaches these plants",
	"rainfall.no_plants": "No plant is outdoors yet. You set its placement on the plant's page.",
	"rainfall.save": "Save",
	"rainfall.remove": "Remove",
	"rainfall.remove_confirm": "Remove the rain sensor? Rain so far stays in the care history.",
	"rainfall.saved": "Rain sensor saved",
	"rainfall.removed": "Rain sensor removed",
	"rainfall.rain": "Rain",
	"rainfall.rain_amount": "Rain {amount}",
	"rainfall.rain_about": "Rain about {amount}",
	"rainfall.days_one": "{count} rainy day",
	"rainfall.days_other": "{count} rainy days",
	"rainfall.days_amount": "{days}, {amount}",
	"rainfall.recent": "Last 30 days: {sum}",
	"rainfall.recent_none": "No rain in the last 30 days",
	"rainfall.soil": "Soil {value}",
	"rainfall.soil_change": "Soil {before} → {after}",
	"rainfall.late": "Exact time unknown",
	"rainfall.unclear": "Soil got wet",
	"rainfall.reason_after_rain": "Some hours after rain",
	"rainfall.reason_light_rain": "Only a little rain",
	"rainfall.reason_no_data": "No data from the rain sensor",
	"rainfall.what_was_it": "What was it?",
	"rainfall.answer_watering": "Watering",
	"rainfall.answer_rain": "Rain",
	"rainfall.answer_other": "False reading",
	"rainfall.answered_watering": "Logged as a watering",
	"rainfall.answered_rain": "Logged as rain",
	"rainfall.answered_other": "Marked as a false reading",
	"rainfall.was_watering": "This was a watering",
	"rainfall.hide": "Remove rain from history",
	"rainfall.hidden": "Rain removed",
	"rainfall.day_menu": "Options for rain on {date}",
	"rainfall.reason_after_irrigation": "Some hours after irrigation",
	"rainfall.reason_long_run": "Irrigation on for unusually long",
	"rainfall.reason_no_irrigation_data": "No data from the irrigation",
	"rainfall.answer_irrigation": "Irrigation",
	"rainfall.answered_irrigation": "Logged as irrigation",
	"irrigation.page": "Rain and irrigation",
	"irrigation.irrigation": "Irrigation",
	"irrigation.times": "Irrigation {count}×",
	"irrigation.with_time": "{name}, {time}",
	"irrigation.soil_after": "Soil {value} afterwards",
	"irrigation.running": "Still running",
	"irrigation.long": "On for unusually long",
	"irrigation.open_end": "Exact end unknown",
	"irrigation.logged": "Also logged by an automation",
	"irrigation.run_menu": "Options for irrigation on {when}",
	"irrigation.hide": "Remove irrigation from history",
	"irrigation.hidden": "Irrigation removed",
	"irrigation.recent_none": "No irrigation in the last 30 days",
	"irrigation.last": "Last {date} (irrigation)",
	"irrigation.watered": "Watered {age} (irrigation)",
	"irrigation.empty": "Shows in the care history when water ran. Smart Plants never turns anything on or off.",
	"irrigation.add": "Add irrigation",
	"irrigation.add_another": "Add",
	"irrigation.entity": "Valve or switch",
	"irrigation.choose_entity": "Choose what turns the water on",
	"irrigation.no_entities": "No valve or switch found",
	"irrigation.name": "Name",
	"irrigation.plants_heading": "It waters these plants",
	"irrigation.no_plants_chosen": "no plants chosen",
	"irrigation.missing": "This valve or switch no longer exists",
	"irrigation.running_since": "Running since {when}",
	"irrigation.last_run": "Last {when}",
	"irrigation.last_run_time": "Last {when}, {time}",
	"irrigation.never": "Hasn't run yet",
	"irrigation.no_runs": "It didn't run in the last 7 days.",
	"irrigation.runs_one": "{count} run in the last 7 days",
	"irrigation.runs_other": "{count} runs in the last 7 days",
	"irrigation.on_days_one": "On for {count} day. Is this the switch for the automation?",
	"irrigation.on_days_other": "On for {count} days. Is this the switch for the automation?",
	"irrigation.on_hours_one": "On for {count} hour. Is this the switch for the automation?",
	"irrigation.on_hours_other": "On for {count} hours. Is this the switch for the automation?",
	"irrigation.logged_hint": "An automation already logs a watering for these runs ({plants}). Both then share one line. Remove that step from the automation, or \"Needs water\" stays off for 24 hours after every run.",
	"irrigation.error_unsuitable": "This doesn't show when water runs. Choose a valve, a switch or a running sensor.",
	"irrigation.error_gas_valve": "This valve isn't for water.",
	"irrigation.error_already_used": "Another irrigation already uses this.",
	"irrigation.saved": "Irrigation saved",
	"irrigation.removed": "Irrigation removed",
	"irrigation.remove_confirm": "Remove the irrigation \"{name}\"? Its runs so far stay in the care history.",
	"irrigation.unclear_heading": "Soil got wet",
	"irrigation.unclear_lead": "It isn't clear why for these plants in the last 7 days. What was it?"
}, Me = {
	"format.percent": "{value}%",
	"format.recorded_date_time": "{datetime} (UTC{offset})",
	"common.cancel": "Annulla",
	"common.not_specified": "Non specificato",
	"common.not_supplied": "Non fornito",
	"common.no_species_selected": "Nessuna specie selezionata",
	"common.continue_manually": "Continua a mano",
	"panel.admin_required": "Smart Plants richiede un account amministratore.",
	"panel.menu": "Menu",
	"panel.bell_one": "Notifiche: {count} configurata",
	"panel.bell_other": "Notifiche: {count} configurate",
	"panel.sidebar": "Mostra barra laterale",
	"panel.back_to_overview": "Torna alla panoramica",
	"panel.add_plant": "Aggiungi pianta",
	"panel.registry_unavailable": "Impossibile caricare sensori e aree da Home Assistant. Ricarica la pagina per riprovare; fino ad allora non potrai assegnare sensori o aree.",
	"panel.open_created": "Apri la pianta creata",
	"panel.busy": "Salvataggio o caricamento dell'anteprima…",
	"panel.update_available": "Smart Plants è stato aggiornato. Ricarica la pagina per usare la nuova versione.",
	"panel.reload": "Ricarica",
	"api_error.unknown": "Qualcosa è andato storto. Controlla la connessione e riprova.",
	"api_error.integration_not_loaded": "Smart Plants non è in esecuzione. Controllalo in Impostazioni → Dispositivi e servizi, poi aggiorna questa pagina.",
	"api_error.unauthorized": "Solo gli amministratori possono usare Smart Plants.",
	"api_error.not_found": "Questa pianta o specie non esiste più. Potrebbe essere stata eliminata altrove.",
	"api_error.revision_conflict": "Questa pianta è stata modificata altrove. Controlla i valori aggiornati, poi salva di nuovo le tue modifiche.",
	"api_error.provider_disabled": "OpenPlantBook non è disponibile. Puoi continuare senza; i dati della specie già aggiunti restano.",
	"api_error.provider_authentication": "OpenPlantBook non ha accettato le tue credenziali. Aggiornale in Impostazioni → Dispositivi e servizi, oppure continua senza specie.",
	"api_error.provider_rate_limit": "OpenPlantBook sta ricevendo troppe richieste. Riprova più tardi, oppure continua senza.",
	"api_error.provider_timeout": "OpenPlantBook ci ha messo troppo a rispondere. Riprova più tardi, oppure continua senza.",
	"api_error.provider_outage": "OpenPlantBook al momento non è raggiungibile. Riprova più tardi, oppure continua senza.",
	"api_error.provider_malformed_response": "OpenPlantBook ha inviato una risposta che Smart Plants non riesce a leggere. Riprova più tardi, oppure continua senza.",
	"api_error.version_mismatch": "Il pannello di Smart Plants non corrisponde alla versione installata. Riavvia Home Assistant, poi ricarica questa pagina (se serve, svuota la cache del browser).",
	"api_error.invalid_response": "Smart Plants ha ricevuto una risposta inattesa. Aggiorna la pagina e riprova.",
	"api_error.invalid_format": "Alcuni dati non sono stati salvati. Controlla i campi e riprova. Se stavi scegliendo una specie, cercala di nuovo.",
	"api_error.invalid_image": "Impossibile salvare la foto. Le foto devono essere JPEG, PNG o WebP, al massimo 5 MiB e 2048 × 2048 pixel.",
	"api_error.storage_full": "Lo spazio di Smart Plants è pieno, quindi la modifica non è stata salvata. Elimina vecchie voci del registro delle cure o note, poi riprova.",
	"api_error.pending_operations_full": "Smart Plants ha troppe modifiche in sospeso, quindi questa non è stata salvata. Riavvia Home Assistant per completarle, poi riprova.",
	"api_error.storage_failed": "Smart Plants non è riuscito a salvare la modifica. Non è cambiato nulla. Controlla i registri di Home Assistant, poi riprova.",
	"api_error.upload_too_large": "La foto supera il limite di un proxy davanti a Home Assistant. Se usi l'add-on NGINX, aumenta la sua opzione Max body size (in MB), poi riprova.",
	"api_error.disk_full": "Il disco di Home Assistant è pieno o in sola lettura, quindi la foto non è stata salvata. Libera spazio sul disco, poi riprova.",
	"error.disconnected": "Connessione persa. Le modifiche locali e i tentativi di creazione vengono conservati. Riconnettiti prima di salvare.",
	"error.registry_updates": "Aggiornamenti del registro non disponibili; riconnettiti per riprovare le modifiche in Home Assistant.",
	"error.area_reconnect": "Riconnettiti per caricare le aree attuali di Home Assistant, poi scegli un'area o «Nessuna area».",
	"error.identity": "Inserisci un nome valido e una data/ora di acquisto ISO valida.",
	"error.moisture_reconnect": "Riconnettiti per caricare i dati aggiornati del registro prima di salvare i sensori di umidità del terreno.",
	"error.sources_reconnect": "Riconnettiti per caricare i dati aggiornati del registro prima di salvare i sensori.",
	"error.remove_main_sensor": "{name} è il sensore principale. Prima imposta un altro sensore come principale.",
	"notice.deleted_elsewhere": "Questa pianta è stata eliminata in un'altra sessione.",
	"notice.unreadable_one": "Non è possibile mostrare {count} pianta perché il pannello non riesce a leggerne i dati. Ricarica la pagina; se non basta, controlla i registri di Home Assistant.",
	"notice.unreadable_other": "Non è possibile mostrare {count} piante perché il pannello non riesce a leggerne i dati. Ricarica la pagina; se non basta, controlla i registri di Home Assistant.",
	"notice.unreadable_open": "Il pannello non riesce più a leggere i dati di questa pianta. Ricarica la pagina; se non basta, controlla i registri di Home Assistant.",
	"notice.area_changed_retained": "L'area in Home Assistant è cambiata da {from} a {to}. L'area che hai scelto viene mantenuta; controllala prima di salvare.",
	"notice.area_changed_synced": "L'area in Home Assistant è cambiata da {from} a {to}. Il selettore dell'area ora mostra l'area di Home Assistant.",
	"notice.related_failed": "Impossibile caricare le automazioni collegate.",
	"notice.saved": "Salvato",
	"conflict.heading": "Questa pianta è stata modificata altrove",
	"conflict.revision": "Il salvataggio è sospeso per non sovrascrivere nulla. Le tue modifiche sono conservate.",
	"conflict.roles_changed": "Sono cambiati i sensori o le soglie degli avvisi.",
	"conflict.winter_changed": "Sono cambiati i valori invernali.",
	"conflict.source_overlap": "Sia tu sia l'altra modifica avete cambiato {fields}. Se salvi, i tuoi valori sostituiscono quelli mostrati ora.",
	"conflict.retain": "Mantieni le mie modifiche",
	"conflict.discard": "Scarta le mie modifiche",
	"conflict.reviewed": "Le tue modifiche sono conservate. Controllale, poi salva di nuovo ogni sezione.",
	"conflict.reviewed_overlap": "Sono cambiati anche altrove: {fields}. Salvando li sostituisci con i tuoi valori.",
	"conflict.reviewed_species": "Se stavi scegliendo una specie, cercala di nuovo.",
	"conflict_field.name": "Nome",
	"conflict_field.acquired_at": "Data di acquisto",
	"conflict_field.placement": "Posizione",
	"conflict_field.watering_detection": "Registra le annaffiature dal sensore del terreno",
	"conflict_field.category": "Categoria",
	"conflict_field.tags": "Tag",
	"conflict_field.species": "Specie",
	"conflict_field.image": "Foto",
	"conflict_field.lifecycle_state": "Stato",
	"conflict_field.roles": "Sensori",
	"source_field.sources": "sensori",
	"source_field.primary_entity_id": "sensore principale",
	"source_field.aggregation": "come si combinano le letture",
	"source_field.stale_after_seconds": "tempo senza aggiornamenti",
	"list.loading": "Caricamento delle piante…",
	"list.count_filtered_one": "{shown} di {total} pianta",
	"list.count_filtered_other": "{shown} di {total} piante",
	"detail.not_found": "Pianta non trovata: potrebbe essere stata eliminata in un'altra sessione.",
	"detail.sections_label": "Sezioni della pianta",
	"detail.tab_overview": "Panoramica",
	"detail.name": "Nome",
	"detail.acquired": "Data di acquisto (facoltativa)",
	"detail.area_review": "L'area in Home Assistant è cambiata. Controlla l'area attuale e quella selezionata prima di applicarla di nuovo.",
	"detail.area_reviewed": "Ho controllato il cambio di area in Home Assistant",
	"detail.area_use_current": "Usa l'area attuale di Home Assistant",
	"detail.save_area": "Salva area",
	"area.label": "Area di Home Assistant",
	"area.none": "Nessuna area",
	"area.missing_option": "{area} (area non trovata: seleziona un'area esistente prima di salvare)",
	"editor.current_value": "{value} (valore attuale)",
	"placement.label": "Posizione",
	"placement.heading": "Posizione e acqua",
	"placement.indoor": "in casa",
	"placement.greenhouse": "serra",
	"placement.shed": "capanno o garage",
	"placement.balcony": "balcone o terrazza",
	"placement.outdoor": "all'aperto",
	"placement.dormant_storage": "ricovero invernale",
	"rain.label": "Ci arriva la pioggia?",
	"rain.open": "Sì, aperto",
	"rain.covered": "No, coperto",
	"rain.unanswered": "Non ancora indicato",
	"watering_detection.label": "Rileva le annaffiature",
	"watering_detection.on": "Se l'umidità del terreno sale di colpo, viene registrata un'annaffiatura.",
	"watering_detection.on_rain": "Se l'umidità del terreno sale di colpo, viene registrata un'annaffiatura. Qui anche la pioggia conta come annaffiatura.",
	"watering_detection.on_unknown": "Se l'umidità del terreno sale di colpo, viene registrata un'annaffiatura. Qui anche la pioggia potrebbe contare come annaffiatura.",
	"watering_detection.off": "Le annaffiature non vengono registrate automaticamente.",
	"watering_detection.off_rain": "Disattivato, perché qui la pioggia conterebbe come annaffiatura.",
	"watering_detection.off_unanswered": "Disattivato finché non indichi se ci arriva la pioggia.",
	"watering_detection.off_no_placement": "Disattivato finché non scegli una posizione.",
	"watering_detection.no_sensor": "Richiede un sensore di umidità del terreno.",
	"watering_detection.use_default": "Usa il valore predefinito per questa posizione",
	"exposure.label": "Esposizione al sole",
	"exposure.full_sun": "pieno sole",
	"exposure.partial_sun": "sole parziale",
	"exposure.shade": "ombra",
	"container.label": "Vaso",
	"container.in_container": "In vaso",
	"container.in_ground": "In piena terra",
	"taxonomy.category": "Categoria",
	"taxonomy.tags": "Tag (separati da virgola)",
	"taxonomy.save": "Salva categoria e tag",
	"species.heading": "Specie",
	"species.preview_refresh": "Anteprima dell'aggiornamento della specie",
	"species.provider": "Fornitore della specie",
	"species.manual": "Specie manuale",
	"species.common_name": "Nome comune",
	"species.scientific_name": "Nome scientifico",
	"species.manual_hint": "Lascia vuoti entrambi i nomi per togliere la specie.",
	"species.save_manual": "Salva specie",
	"species.search": "Cerca specie",
	"species.error_query_length": "Cerca con al massimo 100 caratteri.",
	"species.no_matches": "Nessuna specie trovata.",
	"snapshot.species": "Specie",
	"snapshot.provider": "Fornitore",
	"snapshot.reference": "Riferimento",
	"snapshot.attribution": "Attribuzione",
	"snapshot.fetched": "Scaricato",
	"snapshot.locale": "Lingua",
	"snapshot.status": "Stato",
	"snapshot.status_manual": "manuale",
	"snapshot.status_provider": "fornitore",
	"snapshot.confidence": "Affidabilità",
	"snapshot.category": "Categoria",
	"snapshot.imported_defaults": "Valori predefiniti di umidità del terreno importati",
	"snapshot.default_not_supplied": "I valori segnati con — non sono forniti dalla specie; si usa il valore predefinito integrato.",
	"snapshot.imported_ranges": "Intervalli dei problemi importati",
	"snapshot.temperature_range": "Temperatura {min}–{max} {unit}",
	"snapshot.humidity_range": "Umidità dell'aria {min}–{max} %",
	"snapshot.temperature_range_not_applied": "L'intervallo di temperatura non viene usato: non è compatibile con i valori di temperatura impostati per questa pianta, oppure è troppo stretto. Stress da temperatura mantiene i valori predefiniti.",
	"snapshot.humidity_range_not_applied": "L'intervallo di umidità dell'aria non viene usato: non è compatibile con i valori di umidità impostati per questa pianta, oppure è troppo stretto. Stress da umidità dell'aria mantiene i valori predefiniti.",
	"snapshot.care_notes": "Note di cura",
	"snapshot.source_details": "Dettagli della fonte",
	"snapshot.field_attribution": "Fonte per campo",
	"snapshot.proposed_changes": "Modifiche proposte",
	"snapshot.preview_read_only": "L'anteprima è in sola lettura. Le modifiche locali vengono mantenute. Non vengono caricate immagini remote.",
	"dialog.delete_title": "Eliminare {name}?",
	"dialog.delete_body": "Rimuove la pianta con dispositivo, foto e registro delle cure. L'operazione non si può annullare.",
	"dialog.delete_confirm": "Elimina",
	"dialog.species_title": "Controlla le modifiche alla specie",
	"dialog.preview_invalid": "L'anteprima non è più valida. Chiudi e richiedine una nuova.",
	"dialog.species_confirm": "Accetta e applica la specie controllata",
	"photo.loading": "Caricamento della foto…",
	"photo.load_failed": "Impossibile caricare la foto: {error}",
	"photo.retry": "Riprova a caricare la foto",
	"photo.decode_failed": "il file scaricato non è un'immagine visualizzabile",
	"photo.alt": "Foto di {name}",
	"photo.none": "Nessuna foto",
	"photo.stored": "{width} × {height} px",
	"photo.replace": "Cambia foto",
	"photo.upload": "Aggiungi foto",
	"photo.remove": "Rimuovi foto",
	"image_error.type_or_size": "Scegli un'immagine JPEG, PNG o WebP non vuota, al massimo di 5 MiB.",
	"image_error.unreadable": "Impossibile leggere l'immagine. Seleziona di nuovo il file.",
	"image_error.signature": "Il contenuto dell'immagine non corrisponde al tipo di file JPEG, PNG o WebP. Scegli un'altra immagine.",
	"image_error.decode": "Impossibile decodificare il file come immagine. Scegli un altro JPEG, PNG o WebP.",
	"image_error.heic_decode": "Questo browser non riesce a leggere le foto HEIC. Converti prima la foto in JPEG.",
	"image_error.dimensions": "L'immagine deve misurare al massimo 2048 × 2048 pixel.",
	"image_error.type_or_input_size": "Scegli un'immagine JPEG, PNG, WebP o HEIC non vuota, al massimo di 40 MiB.",
	"image_error.too_many_pixels": "L'immagine supera i 64 megapixel. Scegline una più piccola.",
	"image_error.resize": "Impossibile ridurre l'immagine per il caricamento. Scegli un JPEG, PNG o WebP più piccolo.",
	"image_error.too_large_to_upload": "Impossibile ridurre questa foto abbastanza per il caricamento (meno di 1 MB). Scegli una foto con meno megapixel o meno dettagli fini.",
	"created.notice": "Pianta {name} creata.",
	"created.uploading": "Caricamento della foto selezionata…",
	"created.photo_skipped": "La pianta è stata modificata dopo la creazione, quindi la foto scelta nella procedura guidata non è stata caricata. Controlla la foto attuale nella pagina della pianta e, se vuoi, caricane una.",
	"created.photo_uploaded": "Foto selezionata caricata.",
	"created.photo_failed": "La foto selezionata non è stata caricata. Apri la pianta creata per caricarla di nuovo.",
	"created.photo_interrupted": "Caricamento della foto interrotto. Apri la pianta creata e controlla la foto prima di riprovare.",
	"moisture.advanced_overrides": "Soglie personalizzate avanzate",
	"moisture.incompatible": "I dati dei sensori di umidità del terreno mancano o non sono compatibili. Aggiorna la pagina o Smart Plants prima di modificarli; i valori predefiniti non vengono impostati a caso.",
	"moisture.add_sensor": "Aggiungi sensore di umidità del terreno",
	"moisture.overrides_intro": "Se lasci vuota una soglia personalizzata, si usa il valore predefinito. Salvando, l'intera configurazione viene applicata in un solo passaggio.",
	"moisture.override_label": "Valore {key} personalizzato (%)",
	"moisture.default_effective": "Predefinito {default} · in uso {effective}",
	"moisture.inherit_key": "Usa il valore {key} predefinito",
	"moisture_threshold.min": "minimo",
	"moisture_threshold.target": "ideale",
	"moisture_threshold.max": "massimo",
	"sources.show_all": "Mostra tutti i sensori",
	"sources.choose": "Scegli un sensore",
	"sources.candidate": "{name} · {state}",
	"sources.unavailable_lower": "non disponibile",
	"sources.unavailable": "Non disponibile",
	"sources.assign_unavailable": "ID entità",
	"sources.press_enter": "Premi Invio per aggiungere.",
	"sources.own_sensor_refused": "Smart Plants calcola questo sensore a partire da altri sensori. Inserisci uno di quelli.",
	"sources.primary_suffix": " · Sensore principale",
	"sources.native_settings": "Impostazioni del sensore in Home Assistant",
	"sources.remove": "Rimuovi {entity_id}",
	"sources.open_repairs": "Apri le riparazioni di Home Assistant",
	"sources.primary": "Sensore principale",
	"sources.primary_none": "Nessuno",
	"sources.aggregation": "Combina le letture",
	"sources.stale_after": "Non aggiornato dopo (s)",
	"sources.add_role_sensor": "Aggiungi sensore di {role}",
	"aggregation.primary": "Solo sensore principale",
	"aggregation.average": "Media",
	"aggregation.min": "Minimo",
	"aggregation.max": "Massimo",
	"source_warning.missing_registered": "Sensore mancante. Sostituiscilo.",
	"source_warning.own_sensor": "Smart Plants calcola questo sensore a partire da altri sensori. Sostituiscilo con uno di quelli.",
	"source_warning.unregistered": "Non presente nel registro delle entità",
	"source_warning.unavailable": "Non disponibile",
	"source_warning.moisture_metadata": "Richiede un valore in %",
	"source_warning.moisture_reading": "Il valore non è una percentuale da 0 a 100",
	"source_warning.role_metadata": "Richiede la classe di dispositivo {device_class} in {units}",
	"source_warning.separator": ". ",
	"validation.sources_unique": "Scegli al massimo 32 entità sensore diverse.",
	"validation.aggregation": "Scegli come combinare le letture.",
	"validation.primary": "Il sensore principale deve essere uno dei sensori assegnati oppure «Nessuno».",
	"validation.main_sensor": "Con «Solo sensore principale», scegli un sensore principale.",
	"validation.stale_after": "«Non aggiornato dopo» deve essere un numero intero da 60 a 604800 secondi.",
	"validation.moisture_thresholds": "Le soglie di umidità del terreno in Impostazioni non sono coerenti tra loro. Correggile lì, poi salva di nuovo.",
	"validation.taxonomy": "Usa una categoria di al massimo 60 caratteri e al massimo 32 tag diversi, ognuno di al massimo 60 caratteri.",
	"sensors.switch_prompt": "Hai modifiche non salvate ai sensori di {role}. Vuoi cambiare e scartarle?",
	"sensors.edit": "Modifica",
	"sensors.refused": "{role}: impostazioni dei sensori mancanti o non compatibili. Aggiorna la pagina o Smart Plants prima di modificarle; i valori predefiniti non vengono impostati a caso.",
	"sensors.save": "Salva sensori di {role}",
	"sensors.saved": "{role}: sensori salvati.",
	"sensors.summary_unavailable": "Impossibile leggere le impostazioni dei sensori",
	"sensors.summary_empty": "Nessun sensore",
	"sensors.source_count_one": "{count} sensore",
	"sensors.source_count_other": "{count} sensori",
	"sensors.summary_primary": "sensore principale {name}",
	"role.temperature": "Temperatura dell'aria",
	"role.humidity": "Umidità dell'aria",
	"role.illuminance": "Illuminamento",
	"role.battery": "Batteria",
	"role.conductivity": "Conducibilità",
	"role.soil_temperature": "Temperatura del terreno",
	"role.co2": "CO₂",
	"role_phrase.temperature": "temperatura dell'aria",
	"role_phrase.humidity": "umidità dell'aria",
	"role_phrase.illuminance": "illuminamento",
	"role_phrase.battery": "batteria",
	"role_phrase.conductivity": "conducibilità",
	"role_phrase.soil_temperature": "temperatura del terreno",
	"role_phrase.co2": "CO₂",
	"care.heading": "Registro delle cure",
	"care.from_sensor": "dal sensore",
	"care.watering_count_one": "Annaffiata {count}×",
	"care.watering_count_other": "Annaffiata {count}×",
	"care.last_watered": "ultima {date}",
	"care.never_watered": "Mai annaffiata",
	"care.events_label": "Voci del registro delle cure",
	"care.empty": "Nessuna cura registrata.",
	"care.loading": "Caricamento del registro delle cure…",
	"care.load_failed": "Impossibile caricare il registro delle cure: {error}",
	"care.edit_kind": "Modifica {kind}",
	"care.delete_kind": "Elimina {kind}",
	"care.record": "Registra cura",
	"care.type": "Tipo di cura",
	"care.when": "Quando",
	"care.note_optional": "Nota (facoltativa)",
	"care.unit": "Unità",
	"care.no_amount": "Nessuna quantità misurata",
	"care.confirm_delete": "Eliminare questa voce ({kind})? L'operazione non può essere annullata.",
	"care.error_refresh_save": "Il registro delle cure è cambiato. Ricaricalo, poi salva di nuovo.",
	"care.error_refresh_delete": "Il registro delle cure è cambiato. Ricaricalo, poi riprova.",
	"care.error_date": "Scegli un orario che non sia nel futuro.",
	"care.error_note_length": "Le note possono avere al massimo 500 caratteri.",
	"care.error_amount": "Inserisci una quantità fino a 100.000 e un'unità.",
	"care.error_note_text": "Inserisci una nota (massimo 1.000 caratteri).",
	"care.error_details_length": "Usa al massimo 120 caratteri.",
	"care_kind.watering": "Annaffiatura",
	"care_kind.fertilizing": "Concimazione",
	"care_kind.pruning": "Potatura",
	"care_kind.repotting": "Rinvaso",
	"care_kind.pest_control": "Trattamento antiparassitario",
	"care_kind.note": "Nota",
	"care_kind.task": "Attività di cura",
	"care_kind_phrase.watering": "annaffiatura",
	"care_kind_phrase.fertilizing": "concimazione",
	"care_kind_phrase.pruning": "potatura",
	"care_kind_phrase.repotting": "rinvaso",
	"care_kind_phrase.pest_control": "trattamento antiparassitario",
	"care_kind_phrase.note": "nota",
	"care_kind_phrase.task": "attività di cura",
	"care_field.product": "Prodotto",
	"care_field.pest": "Parassita",
	"care_field.amount": "Quantità",
	"care_field.unit": "Unità (g o mL)",
	"care_field.part": "Parte della pianta",
	"care_field.container": "Vaso",
	"care_field.medium": "Substrato",
	"care_field.text": "Testo della nota",
	"care_field.note": "Nota",
	"automations.heading": "Automazioni",
	"section.overall_health": "Salute complessiva",
	"section.overall_health_unavailable": "La salute complessiva non è disponibile.",
	"section.overall_health_unavailable_detail": "La salute complessiva non è disponibile: nessuna misura configurata fornisce al momento un valore valido.",
	"section.overall_health_available_summary": "{score} su 100",
	"section.overall_health_confidence": "Affidabilità",
	"section.overall_health_included_roles": "Misure incluse",
	"section.overall_health_none_contributing": "Al momento nessuna misura contribuisce al punteggio complessivo.",
	"section.overall_health_configured_unavailable": "Configurate ma non disponibili",
	"section.overall_health_all_included": "Nessuna: al momento tutte le misure configurate sono incluse.",
	"section.confidence_label_high": "alta",
	"section.confidence_label_medium": "media",
	"section.confidence_label_low": "bassa",
	"section.confidence_label_unknown": "sconosciuta",
	"section.confidence_high": "al momento tutte le misure configurate sono disponibili.",
	"section.confidence_medium": "al momento almeno metà delle misure configurate è disponibile.",
	"section.confidence_low": "al momento meno di metà delle misure configurate è disponibile.",
	"section.confidence_unknown": "per questa pianta non è ancora configurata nessuna misura.",
	"section.confidence_other": "nessun altro dettaglio disponibile.",
	"section.health_contributor.moisture": "Umidità del terreno",
	"section.health_contributor.temperature": "Temperatura",
	"section.health_contributor.humidity": "Umidità",
	"section.health_contributor.illuminance": "Illuminamento",
	"section.health_contributor.battery": "Batteria",
	"section.health_contributor.conductivity": "Conducibilità",
	"section.health_contributor.soil_temperature": "Temperatura del terreno",
	"section.health_contributor.co2": "CO2",
	"section.advanced_diagnostics": "Controllo dei problemi",
	"section.advanced_diagnostics_description": "Stato attuale di ogni controllo, con i limiti che usa. Puoi cambiare i limiti in Impostazioni, Altre soglie.",
	"section.advanced_diagnostics_zero_active": "Nessun problema attivo.",
	"section.advanced_diagnostics_one_active": "{count} problema attivo.",
	"section.advanced_diagnostics_many_active": "{count} problemi attivi.",
	"section.advanced_diagnostics_status_problem": "problema rilevato",
	"section.advanced_diagnostics_status_ok": "nessun problema",
	"section.advanced_diagnostics_status_unavailable": "non disponibile",
	"section.advanced_diagnostics_status_not_configured": "non configurato",
	"section.advanced_diagnostics_switch_prompt": "Ci sono modifiche non salvate nelle soglie per {current}. Vuoi scartarle e passare alle soglie per {pending}?",
	"section.advanced_diagnostics_switch_discard": "Scarta e passa",
	"section.advanced_diagnostics_switch_keep": "Continua a modificare",
	"section.advanced_diagnostics_cancel_edit": "Annulla",
	"section.advanced_diagnostics_edit_thresholds": "Modifica le soglie",
	"section.effective_thresholds_label": "Soglie in uso per {label}",
	"problem_reason.battery_ok": "batteria sopra la soglia minima",
	"problem_reason.battery_stale": "batteria non aggiornata da un po'",
	"problem_reason.battery_unavailable": "lettura della batteria non disponibile",
	"problem_reason.co2_ok": "CO2 nei limiti",
	"problem_reason.co2_stale": "CO₂ non aggiornata da un po'",
	"problem_reason.co2_stress": "CO2 troppo alta",
	"problem_reason.co2_unavailable": "lettura della CO2 non disponibile",
	"problem_reason.cold_stress": "troppo freddo",
	"problem_reason.conductivity_ok": "conducibilità nei limiti",
	"problem_reason.conductivity_stale": "livello di concime non aggiornato da un po'",
	"problem_reason.conductivity_unavailable": "lettura della conducibilità non disponibile",
	"problem_reason.damp_stress": "aria troppo umida",
	"problem_reason.dry_stress": "aria troppo secca",
	"problem_reason.enough_light": "luce diurna sufficiente",
	"problem_reason.high_conductivity_stress": "conducibilità troppo alta",
	"problem_reason.hot_stress": "troppo caldo",
	"problem_reason.humidity_ok": "umidità nei limiti",
	"problem_reason.humidity_stale": "umidità non aggiornata da un po'",
	"problem_reason.humidity_unavailable": "lettura dell'umidità non disponibile",
	"problem_reason.illuminance_stale": "luce non aggiornata da un po'",
	"problem_reason.illuminance_unavailable": "lettura dell'illuminamento non disponibile",
	"problem_reason.insufficient_daytime_samples": "letture diurne ancora insufficienti",
	"problem_reason.low_battery": "batteria scarica",
	"problem_reason.low_conductivity_stress": "conducibilità troppo bassa",
	"problem_reason.low_light": "luce diurna insufficiente",
	"problem_reason.nighttime": "è notte, la luce non viene valutata",
	"problem_reason.soil_temperature_ok": "temperatura del terreno nei limiti",
	"problem_reason.soil_temperature_stale": "temperatura del terreno non aggiornata da un po'",
	"problem_reason.soil_temperature_unavailable": "lettura della temperatura del terreno non disponibile",
	"problem_reason.temperature_ok": "temperatura nei limiti",
	"problem_reason.temperature_stale": "temperatura non aggiornata da un po'",
	"problem_reason.temperature_unavailable": "lettura della temperatura non disponibile",
	"problem.temperature_stress": "Stress da temperatura",
	"problem.humidity_stress": "Stress da umidità",
	"problem.soil_temperature_stress": "Stress da temperatura del terreno",
	"problem.co2_stress": "Stress da CO2",
	"problem.low_light": "Poca luce",
	"problem.low_battery": "Batteria scarica",
	"problem.conductivity_stress": "Stress da conducibilità",
	"problem_phrase.temperature_stress": "stress da temperatura",
	"problem_phrase.humidity_stress": "stress da umidità",
	"problem_phrase.soil_temperature_stress": "stress da temperatura del terreno",
	"problem_phrase.co2_stress": "stress da CO2",
	"problem_phrase.low_light": "poca luce",
	"problem_phrase.low_battery": "batteria scarica",
	"problem_phrase.conductivity_stress": "stress da conducibilità",
	"threshold_label.cold_threshold": "Attivazione freddo",
	"threshold_label.cold_clear": "Disattivazione freddo",
	"threshold_label.hot_clear": "Disattivazione caldo",
	"threshold_label.hot_threshold": "Attivazione caldo",
	"threshold_label.dry_threshold": "Attivazione secco",
	"threshold_label.dry_clear": "Disattivazione secco",
	"threshold_label.damp_clear": "Disattivazione umido",
	"threshold_label.damp_threshold": "Attivazione umido",
	"threshold_label.high_threshold": "Attivazione superiore",
	"threshold_label.high_clear": "Disattivazione superiore",
	"threshold_label.low_threshold": "Attivazione inferiore",
	"threshold_label.low_clear": "Disattivazione inferiore",
	"threshold_label.target": "Ideale",
	"threshold_label.clear": "Disattivazione",
	"threshold_field.cold_trigger": "Attivazione freddo ({unit})",
	"threshold_field.cold_clear": "Disattivazione freddo ({unit})",
	"threshold_field.hot_clear": "Disattivazione caldo ({unit})",
	"threshold_field.hot_trigger": "Attivazione caldo ({unit})",
	"threshold_field.dry_trigger": "Attivazione secco ({unit})",
	"threshold_field.dry_clear": "Disattivazione secco ({unit})",
	"threshold_field.damp_clear": "Disattivazione umido ({unit})",
	"threshold_field.damp_trigger": "Attivazione umido ({unit})",
	"threshold_field.low_trigger": "Attivazione inferiore ({unit})",
	"threshold_field.low_clear": "Disattivazione inferiore ({unit})",
	"threshold_field.high_clear": "Disattivazione superiore ({unit})",
	"threshold_field.high_trigger": "Attivazione superiore ({unit})",
	"threshold_field.target": "Ideale ({unit})",
	"threshold_field.clear": "Disattivazione ({unit})",
	"threshold.default_effective": "Predefinito {default} {unit}",
	"threshold.species_default_effective": "Predefinito della specie {default} {unit}",
	"threshold.inherit": "Usa predefinito",
	"threshold.intro": "Lascia un campo vuoto per usare il valore predefinito. Ogni avviso si attiva al suo valore di attivazione e si disattiva al valore di disattivazione.",
	"threshold.intro_light": "Lascia un campo vuoto per usare il valore predefinito. L'avviso si attiva quando la luce resta sotto il valore ideale e si disattiva quando raggiunge il valore di disattivazione.",
	"threshold.inherit_all": "Ripristina predefiniti",
	"threshold.save": "Salva le soglie",
	"threshold.group_label": "Soglie per {label}",
	"threshold_saved.temperature_stress": "Soglie per lo stress da temperatura salvate.",
	"threshold_saved.humidity_stress": "Soglie per lo stress da umidità salvate.",
	"threshold_saved.conductivity_stress": "Soglie per lo stress da conducibilità salvate.",
	"threshold_saved.co2_stress": "Soglie per lo stress da CO2 salvate.",
	"threshold_saved.soil_temperature_stress": "Soglie per lo stress da temperatura del terreno salvate.",
	"threshold_saved.low_battery": "Soglie per la batteria scarica salvate.",
	"threshold_saved.low_light": "Soglie per la poca luce salvate.",
	"threshold_error.temperature_stress": "Controlla i valori: devono crescere da «Attivazione freddo» a «Disattivazione freddo», poi «Disattivazione caldo» e infine «Attivazione caldo». Ogni valore di disattivazione deve distare almeno {gap} {unit} dalla sua attivazione, i due valori di disattivazione almeno {stable} {unit} tra loro e tutti i valori devono essere tra {low} e {high} {unit}.",
	"threshold_error.humidity_stress": "Controlla i valori: devono crescere da «Attivazione secco» a «Disattivazione secco», poi «Disattivazione umido» e infine «Attivazione umido». Ogni valore di disattivazione deve distare almeno 1,0 % dalla sua attivazione, i due valori di disattivazione almeno 5,0 % tra loro e tutti i valori devono essere tra 0,0 e 100,0 %.",
	"threshold_error.conductivity_stress": "Controlla i valori: devono crescere da «Attivazione inferiore» a «Disattivazione inferiore», poi «Disattivazione superiore» e infine «Attivazione superiore». Ogni valore di disattivazione deve distare almeno 10,0 µS/cm dalla sua attivazione, i due valori di disattivazione almeno 50,0 µS/cm tra loro e tutti i valori devono essere tra 0,0 e 10.000,0 µS/cm.",
	"threshold_error.co2_stress": "Controlla i valori: «Disattivazione superiore» deve essere almeno 100 ppm sotto «Attivazione superiore». Entrambi devono essere numeri interi tra 0 e 10.000 ppm.",
	"threshold_error.soil_temperature_stress": "Controlla i valori: devono crescere da «Attivazione freddo» a «Disattivazione freddo», poi «Disattivazione caldo» e infine «Attivazione caldo». Ogni valore di disattivazione deve distare almeno {gap} {unit} dalla sua attivazione, i due valori di disattivazione almeno {stable} {unit} tra loro e tutti i valori devono essere tra {low} e {high} {unit}.",
	"threshold_error.low_battery": "Controlla i valori: «Disattivazione inferiore» deve essere almeno 1 % sopra «Attivazione inferiore». Entrambi devono essere numeri interi tra 0 e 100 %.",
	"threshold_error.low_light": "Controlla i valori: «Disattivazione» deve essere almeno 10,0 lx sopra «Ideale». Entrambi devono essere tra 0,0 e 200.000,0 lx.",
	"wizard.step_plant": "Pianta",
	"wizard.step_sensors": "Sensori",
	"wizard.step_review": "Riepilogo",
	"wizard.step_of": "Passo {step} di {total} · {name}",
	"wizard.plant_heading": "Dai un nome alla pianta",
	"wizard.plant_intro": "Serve solo il nome.",
	"wizard.plant_name": "Nome della pianta",
	"wizard.area": "Area",
	"wizard.no_area": "Nessuna area",
	"wizard.area_helper": "Al passo successivo vengono proposti i sensori di quest'area.",
	"wizard.photo_add": "Aggiungi una foto",
	"wizard.photo_optional": "(facoltativa)",
	"wizard.photo_label": "Aggiungi una foto (facoltativa)",
	"wizard.photo_hint": "Trascina un'immagine o scegli un file",
	"wizard.photo_checking": "Controllo della foto…",
	"wizard.photo_pending": "Verrà caricata quando crei la pianta",
	"wizard.photo_remove": "Rimuovi",
	"wizard.photo_remove_label": "Rimuovi la foto",
	"wizard.photo_change": "Cambia",
	"wizard.photo_change_label": "Scegli un'altra foto",
	"wizard.sensors_heading": "Scegli i sensori",
	"wizard.sensors_intro": "Con un sensore di umidità del terreno ricevi gli avvisi di annaffiatura.",
	"wizard.moisture_sensor": "Sensore di umidità del terreno",
	"wizard.role_sensor": "Sensore: {role}",
	"wizard.discard_role": "Non aggiungere il sensore ({role})",
	"wizard.choose_sensor": "Scegli un sensore",
	"wizard.search_sensors": "Cerca sensori…",
	"wizard.no_suitable_sensors": "Nessun sensore adatto trovato",
	"wizard.group_in_area": "Nell'area {area}",
	"wizard.group_other": "Altre aree",
	"wizard.sensor_reading": "{role} · adesso {value}",
	"wizard.sensor_unavailable": "non disponibile",
	"wizard.remove_sensor": "Rimuovi {name}",
	"wizard.suggested": "Suggeriti dall'area {area}",
	"wizard.no_suggestions": "Nessun altro sensore trovato nell'area {area}.",
	"wizard.add": "Aggiungi",
	"wizard.add_label": "Aggiungi {name}",
	"wizard.add_another": "Aggiungi un altro sensore",
	"wizard.add_another_hint": "Luce, batteria, livello di concime, CO₂ e altro",
	"wizard.review_heading": "Controlla e crea",
	"wizard.with_photo": "con foto",
	"wizard.no_moisture": "Nessun sensore di umidità del terreno",
	"wizard.no_other_sensors": "Nessun altro sensore",
	"wizard.edit": "Modifica",
	"wizard.edit_plant": "Modifica la pianta",
	"wizard.edit_sensors": "Modifica i sensori",
	"wizard.no_moisture_warning": "Senza un sensore di umidità del terreno non ricevi avvisi di annaffiatura.",
	"wizard.species_section": "Specie e soglie per l'annaffiatura",
	"wizard.species_summary_default": "Facoltativo · predefiniti: da annaffiare sotto {min}, troppo bagnata sopra {max}",
	"wizard.species_summary_manual": "{species} · da annaffiare sotto {min}, troppo bagnata sopra {max}",
	"wizard.species_summary_accepted": "{species} · soglie da OpenPlantBook",
	"wizard.species_search": "Cerca su OpenPlantBook",
	"wizard.search_button": "Cerca",
	"wizard.search_hint": "Almeno 3 caratteri",
	"wizard.results": "Risultati della ricerca",
	"wizard.no_matches": "Nessun risultato.",
	"wizard.accept_species": "Usa questa specie",
	"wizard.remove_species": "Non usare questa specie",
	"wizard.manual_species": "Oppure inserisci tu un nome",
	"wizard.provider_unavailable_title": "Per cercare la specie serve OpenPlantBook.",
	"wizard.provider_unavailable_body": "Aggiungi le credenziali di OpenPlantBook nelle opzioni dell'integrazione.",
	"wizard.open_options": "Apri le opzioni dell'integrazione",
	"wizard.openplantbook_credentials_link": "Ottieni le credenziali API di OpenPlantBook",
	"wizard.targets_label": "Soglie di umidità del terreno",
	"wizard.target_min": "Da annaffiare sotto",
	"wizard.target_ideal": "Ideale",
	"wizard.target_max": "Troppo bagnata sopra",
	"wizard.targets_default": "Valori predefiniti",
	"wizard.targets_species": "Importati da OpenPlantBook",
	"wizard.targets_reset": "Ripristina i valori predefiniti",
	"wizard.details_section": "Altri dettagli",
	"wizard.details_summary": "Facoltativo · data di acquisto, categoria, tag",
	"wizard.acquired_date": "Data di acquisto",
	"wizard.tags": "Tag",
	"wizard.tags_hint": "Separa i tag con una virgola",
	"wizard.back": "Indietro",
	"wizard.next": "Avanti",
	"wizard.skip": "Salta per ora",
	"wizard.create": "Crea pianta",
	"wizard.retry_create": "Riprova la stessa richiesta di creazione",
	"wizard.retry_draft": "Riprova ad avviare la bozza",
	"wizard.final_request_retained": "La richiesta finale resta invariata. Riprovala per chiarire con sicurezza un esito incerto, anche dopo una riconnessione. Non avviare una nuova bozza finché l'esito non è chiaro.",
	"wizard.rejected": "Il server ha rifiutato la richiesta perché non valida o scaduta. Puoi correggerla con una nuova bozza; i dati della specie vanno rivisti in anteprima e accettati di nuovo.",
	"wizard.start_fresh": "Avvia una nuova bozza mantenendo i campi modificabili",
	"wizard.working": "In corso…",
	"wizard.done_heading": "Tutto pronto per {name}",
	"wizard.open_plant": "Apri la pianta",
	"wizard.done_body_area": "Ora la pianta è un dispositivo nell'area {area}.",
	"wizard.done_body": "Ora la pianta è un dispositivo in Home Assistant.",
	"wizard.done_notifications": "Ricevi un messaggio quando va annaffiata.",
	"wizard.done_notifications_action": "Configura le notifiche",
	"wizard.back_to_plants": "Torna alle piante",
	"wizard.add_another_plant": "Aggiungi un'altra pianta",
	"wizard.error_code": "{code}: richiesta non riuscita. Controlla i dati inseriti o riprova quando sei connesso. La specie si può inserire a mano; le anteprime scadute vanno ricontrollate.",
	"wizard.error_generic": "Richiesta non riuscita. Riprova quando sei connesso.",
	"wizard.error_name": "Inserisci il nome della pianta.",
	"wizard.error_name_length": "Inserisci il nome della pianta (1–200 caratteri).",
	"wizard.error_acquired": "Inserisci una data di acquisto valida.",
	"wizard.error_area": "L'area di Home Assistant selezionata non esiste più. Scegli un'area esistente o «Nessuna area».",
	"wizard.error_accept_preview": "Conferma la specie o rimuovila.",
	"wizard.error_targets": "Usa numeri interi da 1 a 99, crescenti da sinistra a destra e distanti almeno il 4%.",
	"plant_status.needs_water": "Da annaffiare",
	"plant_status.too_wet": "Troppo bagnata",
	"plant_status.problem": "Problema",
	"plant_status.stale": "Nessun dato recente",
	"plant_status.no_sensors": "Nessun sensore",
	"plant_status.no_main_sensor": "Nessun sensore principale",
	"plant_status.healthy": "In salute",
	"plant_status.paused": "Sospesa",
	"plant_status.more": "+{count}",
	"plant_status.more_label": "e altri {count}",
	"reading.moisture": "Umidità del terreno",
	"reading.temperature": "Temperatura",
	"reading.humidity": "Umidità dell'aria",
	"reading.illuminance": "Luce",
	"reading.conductivity": "Livello di concime",
	"reading.soil_temperature": "Temperatura del terreno",
	"reading.co2": "CO₂",
	"reading.water_presence": "Sottovaso",
	"care_plan.is_wet": "È bagnato",
	"care_plan.is_dry": "È asciutto",
	"care_plan.subject_water_presence": "Sottovaso",
	"care_plan.until_wet": "Fino a bagnato",
	"care_plan.until_dry": "Fino ad asciutto",
	"water.wet": "Sottovaso bagnato",
	"water.dry": "Sottovaso asciutto",
	"problem_kind.unexpected_wet": "Sottovaso bagnato",
	"problem_kind.unexpected_dry": "Sottovaso asciutto",
	"water.expected": "Stato previsto",
	"water.any": "Nessuna preferenza",
	"role.water_presence": "Sottovaso",
	"role_phrase.water_presence": "sottovaso",
	"reading.battery": "Batteria",
	"reading.no_value": "Nessun valore",
	"reading.outside_target": "fuori dall'intervallo ideale {range}",
	"reading.not_updating": "non si aggiorna",
	"range.between": "{min}–{max}",
	"range.at_least": "Almeno {value}",
	"range.at_most": "Al massimo {value}",
	"range.low_below": "Insufficiente sotto {value}",
	"moisture_bar.dry": "Secco",
	"moisture_bar.wet": "Bagnato",
	"moisture_bar.target": "Ideale {range}",
	"moisture_bar.label": "Umidità del terreno {value}, intervallo ideale {range}",
	"moisture_bar.label_no_range": "Umidità del terreno {value}",
	"moisture_bar.label_no_value": "Nessun valore attuale di umidità del terreno",
	"moisture_bar.last_update": "Ultimo aggiornamento {age}",
	"watering_rest.reason": "Annaffiata di recente. L'umidità del terreno viene ricontrollata da {when}.",
	"watering_rest.reason_rain": "Il terreno si è bagnato da poco. L'umidità del terreno viene controllata di nuovo da {when}.",
	"watering_rest.checked_from": "Controllo di nuovo attivo da {when}",
	"overview.status_unavailable": "Stato delle piante non disponibile: {error}",
	"overview.filter_label": "Filtra per stato",
	"overview.tile_all": "Tutte le piante",
	"overview.tile_water": "Da annaffiare",
	"overview.tile_problems": "Problemi",
	"overview.tile_sensors": "Problemi ai sensori",
	"overview.tile_count_all_one": "Pianta",
	"overview.tile_count_all_other": "Piante",
	"overview.tile_count_water_one": "Da annaffiare",
	"overview.tile_count_water_other": "Da annaffiare",
	"overview.tile_count_problems_one": "Problema",
	"overview.tile_count_problems_other": "Problemi",
	"overview.tile_count_sensors_one": "Problema ai sensori",
	"overview.tile_count_sensors_other": "Problemi ai sensori",
	"overview.tile_count_care_one": "Cura da fare",
	"overview.tile_count_care_other": "Cure da fare",
	"overview.search": "Cerca piante",
	"overview.sort_button": "Ordina: {sort}",
	"overview.sort_attention": "Prima quelle da controllare",
	"overview.sort_name": "Nome",
	"overview.sort_area": "Raggruppa per area",
	"overview.clear_filter": "Rimuovi filtro",
	"overview.no_area": "Nessuna area",
	"overview.empty_heading": "Ancora nessuna pianta",
	"overview.empty_body": "Aggiungi una pianta e i suoi sensori per sapere quando va annaffiata.",
	"overview.how_it_works": "Come funziona",
	"overview.no_match_heading": "Nessuna pianta corrispondente",
	"overview.no_match_filter": "Al momento non c'è niente in «{filter}».",
	"overview.no_match_query": "Nessuna pianta corrisponde a «{query}».",
	"overview.show_all": "Mostra tutte le piante",
	"overview.integration_options": "Opzioni dell'integrazione",
	"overview.menu_notifications": "Notifiche",
	"overview.documentation": "Documentazione",
	"card.no_sensors": "Nessun sensore",
	"card.assign": "Assegna",
	"card.assign_label": "Assegna i sensori a {name}",
	"card.watered": "Annaffiata {age}",
	"card.watered_just_now": "Appena annaffiata",
	"card.never_watered": "Non ancora annaffiata",
	"card.watered_short_just_now": "Adesso",
	"card.log_watering": "Annaffiata",
	"overview.log_watering_label": "Annaffiata: {name}",
	"watering.logged": "Annaffiatura registrata per {name}",
	"watering.undo": "Annulla",
	"watering.removed": "Annaffiatura rimossa per {name}",
	"problem_kind.too_cold": "Troppo freddo",
	"problem_kind.too_hot": "Troppo caldo",
	"problem_kind.too_dry": "Aria troppo secca",
	"problem_kind.too_humid": "Aria troppo umida",
	"problem_kind.low_light": "Poca luce",
	"problem_kind.low_conductivity": "Serve concime",
	"problem_kind.high_conductivity": "Troppo concime",
	"problem_kind.high_co2": "CO₂ alta",
	"problem_kind.battery_low": "Batteria scarica",
	"problem_kind.soil_too_cold": "Terreno troppo freddo",
	"problem_kind.soil_too_hot": "Terreno troppo caldo",
	"reason.below_min": "{role} a {value}, sotto il minimo di {limit}",
	"reason.above_max": "{role} a {value}, sopra il massimo di {limit}",
	"reason.turns_off_at": "{role} a {value}, l'avviso si disattiva a {limit}",
	"reason.low_light": "Luce a {value}, serve almeno {limit}",
	"reason.battery_low": "Batteria del sensore al {value}",
	"reason.stale": "{role}: ultima lettura {age}",
	"reason.not_reporting": "{role}: il sensore non trasmette dati",
	"reason.no_main_sensor": "{role}: nessun sensore principale scelto",
	"reason.no_sensors": "Assegna un sensore di umidità del terreno",
	"reason.outside_target": "{role} fuori dall'intervallo ideale",
	"detail.back": "Indietro",
	"detail.tab_sensors": "Sensori",
	"detail.tab_care": "Cure",
	"detail.tab_settings": "Impostazioni",
	"detail.no_species": "Nessuna specie",
	"detail.reason_healthy": "Tutte le letture sono nell'intervallo ideale.",
	"detail.reason_paused": "Il monitoraggio è sospeso.",
	"detail.log_care": "Registra cura",
	"detail.key_readings": "Letture principali",
	"detail.menu_open_device": "Apri dispositivo",
	"detail.plant_menu": "Altre azioni per {name}",
	"detail.menu_download": "Scarica diagnostica",
	"reading_state.ok": "Nella norma",
	"reading_state.low": "Troppo basso",
	"reading_state.high": "Troppo alto",
	"reading_state.stale": "Non si aggiorna · {age}",
	"reading_state.stale_no_age": "Non si aggiorna",
	"reading_state.unavailable": "Nessun valore",
	"sensor.missing": "Sensore mancante",
	"readings.heading": "Letture",
	"readings.manage": "Gestisci sensori",
	"readings.empty": "Ancora nessun sensore. Aggiungi un sensore di umidità del terreno per gli avvisi di annaffiatura.",
	"readings.unavailable": "Impossibile caricare le letture.",
	"readings.assign": "Assegna sensori",
	"recent.heading": "Cure recenti",
	"recent.show_all": "Mostra tutto",
	"history.heading": "Cronologia",
	"history.open_native": "Apri in Home Assistant",
	"history.role_label": "Lettura",
	"history.range_label": "Intervallo di tempo",
	"history.range_24h": "24 ore",
	"history.range_7d": "7 giorni",
	"history.range_30d": "30 giorni",
	"history.range_1y": "1 anno",
	"history.period_24h": "ultime 24 ore",
	"history.period_7d": "ultimi 7 giorni",
	"history.period_30d": "ultimi 30 giorni",
	"history.period_1y": "ultimo anno",
	"history.loading": "Caricamento della cronologia…",
	"history.empty": "Nessun dato per questo periodo.",
	"history.unavailable": "La cronologia richiede l'integrazione Recorder.",
	"history.error": "Impossibile caricare la cronologia.",
	"history.retry": "Riprova",
	"history.summary": "{role}, {period}: da {first} a {last}, minimo {low}, massimo {high}",
	"history.summary_empty": "{role}, {period}: nessun valore registrato",
	"history.legend_target": "Ideale: {range}",
	"history.legend_spread": "Dal valore più basso al più alto",
	"history.legend_watering": "Annaffiatura registrata",
	"history.legend_fertilizing": "Concimazione registrata",
	"history.legend_pruning": "Potatura registrata",
	"history.legend_repotting": "Rinvaso registrato",
	"history.legend_pest_control": "Trattamento antiparassitario registrato",
	"history.legend_note": "Nota",
	"history.legend_task": "Attività di cura completata",
	"history.point_label": "Istante",
	"history.point": "{time}: {value}",
	"history.point_spread": "{time}: {value} ({min}–{max})",
	"history.log_watering_at": "Registra un'annaffiatura a quest'ora",
	"history.log_care_at": "Registra una cura a quest'ora",
	"history.log_other_care_at": "Registra un'altra cura",
	"history.rate": "Cala di circa {rate} al giorno.",
	"history.forecast_one": "Arriva a {limit} in circa {count} giorno.",
	"history.forecast_other": "Arriva a {limit} in circa {count} giorni.",
	"history.forecast_soon": "Arriva a {limit} entro un giorno.",
	"care_done.watering": "Annaffiata",
	"care_done.fertilizing": "Concimata",
	"care_done.pruning": "Potata",
	"care_done.repotting": "Rinvasata",
	"care_done.pest_control": "Trattata contro i parassiti",
	"care_done.note": "Nota",
	"care_done.task": "Attività di cura completata",
	"about.heading": "Informazioni sulla pianta",
	"about.edit": "Modifica i dettagli della pianta",
	"about.species": "Specie",
	"about.species_provider": "Da {provider}",
	"about.species_manual": "Inserita da te",
	"about.add_species": "Aggiungi specie",
	"about.area": "Area",
	"about.placement": "Posizione",
	"about.since": "Dal",
	"about.category": "Categoria",
	"about.tags": "Tag",
	"about.add_details": "Aggiungi dettagli",
	"automations.body": "Usa questa pianta in un'automazione o configura una notifica.",
	"automations.notifications": "Configura le notifiche",
	"automations.open_device": "Apri dispositivo",
	"automations.create": "Crea automazione",
	"automations.last_ran": "Ultima esecuzione {time}",
	"automations.never_ran": "Mai eseguita",
	"automations.yaml": "Definita in YAML",
	"automations.off": "Disattivata",
	"automations.unavailable": "Non disponibile",
	"automations.show_all": "Mostra tutte ({count})",
	"automations.all_plants": "Per tutte le piante",
	"automations.notification": "Notifica",
	"stale_alert.title": "{name}: ultimo aggiornamento {age}.",
	"stale_alert.title_no_age": "{name} non trasmette dati.",
	"stale_alert.body": "Controlla la batteria o la connessione.",
	"assigned.heading": "Sensori assegnati",
	"assigned.empty": "Ancora nessun sensore.",
	"assigned.updated": "aggiornato {age}",
	"assigned.not_found": "non trovato in Home Assistant",
	"assigned.main": "Sensore principale",
	"assigned.own_sensor": "Sensore di Smart Plants, sostituiscilo",
	"assigned.menu": "Opzioni per {name}",
	"assigned.change": "Cambia sensori: {role}",
	"assigned.make_main": "Usa come sensore principale",
	"assigned.remove": "Rimuovi dalla pianta",
	"assigned.add": "Aggiungi sensore",
	"assigned.available": "Disponibili: {roles}",
	"assigned.all_assigned": "Ogni lettura ha un sensore.",
	"sensors.edit_heading": "{role}: sensori",
	"sensors.save_moisture": "Salva sensori di umidità del terreno",
	"sensors.summary_stale": "non aggiornato dopo {duration}",
	"combine.heading": "Più sensori per una lettura",
	"combine.secondary": "Valore medio, minimo o massimo",
	"combine.edit_label": "{role}: cambia come si combinano i sensori",
	"duration.days": "{count} g",
	"duration.hours": "{count} h",
	"duration.minutes": "{count} min",
	"duration.seconds": "{count} s",
	"troubleshooting.heading": "Risoluzione dei problemi",
	"troubleshooting.secondary": "Dettagli tecnici, ID delle entità e diagnostica per segnalare bug",
	"troubleshooting.entities_heading": "Entità dei sensori",
	"troubleshooting.plant_id": "ID pianta",
	"troubleshooting.device_id": "ID dispositivo",
	"troubleshooting.moisture_heading": "Valutazione dell'umidità del terreno",
	"troubleshooting.moisture_value": "Umidità del terreno combinata",
	"troubleshooting.moisture_health": "Punteggio di salute per l'umidità",
	"troubleshooting.reasons": "Motivi",
	"troubleshooting.no_evaluation": "Al momento non è disponibile nessuna valutazione.",
	"troubleshooting.download_heading": "File di diagnostica",
	"troubleshooting.download_hint": "Un file JSON con la configurazione di questa pianta, gli ID delle entità dei sensori e la valutazione attuale, utile per segnalare bug. Non contiene nome, note, foto né credenziali.",
	"care.filter_label": "Filtra le voci del registro",
	"care.filter_all": "Tutte",
	"care.filter_notes": "Note",
	"care.close_form": "Chiudi modulo",
	"care.event_menu": "Opzioni per {kind} del {date}",
	"settings.plant_heading": "Pianta",
	"settings.name": "Nome",
	"settings.rename": "Rinomina",
	"settings.save_name": "Salva nome",
	"settings.close": "Chiudi",
	"settings.area": "Area",
	"settings.change_area": "Cambia area",
	"settings.photo": "Foto",
	"settings.species": "Specie",
	"settings.species_provider": "{provider}, dati del {date}",
	"settings.species_none": "Nessuna",
	"settings.find_species": "Cerca specie",
	"settings.change_species": "Cambia specie",
	"targets.heading": "Soglie di umidità del terreno",
	"targets.from_species": "I valori vengono dalla specie.",
	"targets.needs_water": "Da annaffiare sotto",
	"targets.ideal": "Ideale",
	"targets.too_wet": "Troppo bagnata sopra",
	"targets.default_hint": "Predefinito {value}",
	"targets.custom_hint": "Valore tuo · predefinito {value}",
	"targets.reset": "Ripristina predefiniti",
	"targets.save": "Salva soglie",
	"targets.error_number": "Inserisci un numero intero da 1 a 99.",
	"targets.error_below": "Deve essere inferiore a «{field}» ({value}).",
	"targets.error_above": "Deve essere superiore a «{field}» ({value}).",
	"targets.error_at_least": "Deve essere almeno {value}.",
	"targets.error_at_most": "Deve essere al massimo {value}.",
	"targets.error_sensors": "Modifica non salvata in Sensori: {error}",
	"other_targets.heading": "Altre soglie",
	"other_targets.secondary": "Temperatura, umidità dell'aria, luce, livello di concime e batteria",
	"winter.other_targets_active": "Ora valgono i valori invernali.",
	"other_targets.none": "Assegna un sensore di temperatura, umidità dell'aria, luce, concime, CO₂ o batteria per impostarne le soglie.",
	"more_details.heading": "Altri dettagli",
	"more_details.secondary": "Data di acquisto, categoria e tag",
	"more_details.secondary_site": "Sole, vaso, data di acquisto, categoria e tag",
	"more_details.save_identity": "Salva",
	"manage.heading": "Gestisci",
	"manage.pause": "Sospendi il monitoraggio",
	"manage.pause_hint": "Ferma avvisi e letture",
	"manage.pause_button": "Sospendi",
	"manage.resume": "Riattiva il monitoraggio",
	"manage.resume_hint": "Fa ripartire avvisi e letture",
	"manage.resume_button": "Riattiva",
	"manage.delete": "Elimina pianta",
	"manage.delete_hint": "Rimuove la pianta e tutti i suoi dati",
	"manage.delete_button": "Elimina",
	"api_error.busy": "Smart Plants sta ancora completando una modifica a questa pianta. Riprova tra un momento.",
	"api_error.conflict": "Nel frattempo è cambiato qualcosa. Controlla i dati e riprova.",
	"api_error.limit": "Non c'è spazio per un'altra pianta. Smart Plants gestisce un numero limitato di piante, archiviate comprese. Elimina una pianta che non ti serve più e riprova.",
	"manage.retire": "Archivia pianta",
	"manage.retire_hint": "Conserva foto e registro delle cure, libera i sensori",
	"manage.retire_button": "Archivia",
	"manage.retire_menu": "Archivia pianta…",
	"dialog.delete_retire_hint": "Per conservare la foto e il registro delle cure, archivia la pianta.",
	"dialog.delete_retire_instead": "Archivia la pianta",
	"dialog.retire_title": "Archiviare {name}?",
	"dialog.retire_body": "Rimuove il dispositivo e libera i sensori. Foto e registro delle cure restano in «Piante archiviate».",
	"dialog.retire_automations_one": "{count} automazione usa le entità di questa pianta e smetterà di funzionare.",
	"dialog.retire_automations_other": "{count} automazioni usano le entità di questa pianta e smetteranno di funzionare.",
	"dialog.retire_confirm": "Archivia",
	"archive.menu": "Piante archiviate",
	"archive.title": "Piante archiviate",
	"archive.loading": "Caricamento delle piante archiviate…",
	"archive.empty": "Non ci sono piante archiviate.",
	"archive.date_range": "{start} – {end}",
	"archive.fact_acquired": "Acquistata",
	"archive.fact_added": "Aggiunta",
	"archive.fact_retired": "Archiviata",
	"archive.fact_monitored": "Monitorata per",
	"archive.years_one": "{count} anno",
	"archive.years_other": "{count} anni",
	"archive.months_one": "{count} mese",
	"archive.months_other": "{count} mesi",
	"archive.duration_both": "{years}, {months}",
	"archive.days_one": "{count} giorno",
	"archive.days_other": "{count} giorni",
	"archive.less_than_day": "Meno di un giorno",
	"archive.care_count": "{kind}: {count}",
	"archive.care_heading": "Registro delle cure",
	"archive.restore": "Ripristina",
	"archive.delete": "Elimina definitivamente",
	"archive.retired_toast": "{name} archiviata",
	"archive.retired_new_plant": "Aggiungi una pianta con questi sensori",
	"archive.retired_open": "Apri",
	"archive.restored_toast": "{name} ripristinata",
	"archive.deleted_toast": "{name} eliminata definitivamente",
	"archive.restore_title": "Ripristinare {name}?",
	"archive.restore_body": "Torna con foto, registro delle cure, specie e sensori. Le soglie personalizzate e le attività di cura non vengono ripristinate.",
	"archive.restore_name": "Nome",
	"archive.restore_name_taken": "Esiste già una pianta di nome {name}.",
	"archive.restore_name_required": "Inserisci un nome.",
	"archive.restore_name_length": "Inserisci un nome di massimo 200 caratteri.",
	"archive.restore_in_use": "Questi sensori ora sono usati da altre piante:",
	"archive.restore_share": "Usali anche per questa pianta",
	"archive.restore_missing": "Questi sensori non esistono più e vengono esclusi:",
	"archive.restore_area_missing": "L'area {area} non esiste più. La pianta resta senza area.",
	"archive.restore_without": "Ripristina senza",
	"archive.restore_confirm": "Ripristina",
	"archive.restore_changed": "Nel frattempo un'altra pianta ha preso questo nome o un sensore. Controlla i dati e ripristina di nuovo.",
	"archive.restore_blocked_limit": "Smart Plants gestisce già il numero massimo di piante. Prima elimina una pianta.",
	"archive.restore_blocked_busy": "Il vecchio dispositivo è ancora in fase di rimozione. Riprova tra un momento.",
	"archive.delete_title": "Eliminare definitivamente {name}?",
	"archive.delete_body": "Le foto e il registro delle cure vengono rimossi. L'operazione non si può annullare.",
	"archive.delete_confirm": "Elimina definitivamente",
	"plant_card.retired_body": "{name} è stata archiviata.",
	"care_task_type.fertilize": "Concimazione",
	"care_task_type.prune": "Potatura",
	"care_task_type.repot": "Rinvaso",
	"care_task_type.pests": "Controllo parassiti",
	"care_task_type.winter_protection": "Protezione invernale",
	"care_task_type.custom": "Attività personalizzata",
	"care_plan.heading": "Piano delle cure",
	"care_plan.add_task": "Aggiungi attività",
	"care_plan.full": "Al massimo 20 attività per pianta.",
	"care_plan.tasks_label": "Attività di cura",
	"care_plan.empty": "Ricevi promemoria per concimazione, rinvaso e altro.",
	"care_plan.last_done": "Ultima volta: {date}",
	"care_plan.never_done": "Mai fatta",
	"care_plan.done": "Fatto",
	"care_plan.done_label": "Segna {name} come fatta",
	"care_plan.task_menu": "Opzioni per {name}",
	"care_plan.menu_mark_done": "Segna come fatta…",
	"care_plan.menu_skip": "Salta questa volta",
	"care_plan.menu_edit": "Modifica",
	"care_plan.menu_automate": "Automatizza…",
	"care_plan.menu_delete": "Elimina",
	"care_plan.month_range": "{start}–{end}",
	"care_plan.schedule_yearly": "Una volta all'anno, {months}",
	"care_plan.every_days_one": "Ogni giorno",
	"care_plan.every_days_other": "Ogni {count} giorni",
	"care_plan.every_weeks_one": "Ogni settimana",
	"care_plan.every_weeks_other": "Ogni {count} settimane",
	"care_plan.every_months_one": "Ogni mese",
	"care_plan.every_months_other": "Ogni {count} mesi",
	"care_plan.every_years_one": "Ogni anno",
	"care_plan.every_years_other": "Ogni {count} anni",
	"care_plan.schedule_growing_only": "{every} · solo nella stagione vegetativa",
	"care_plan.overdue_one": "In ritardo di 1 giorno",
	"care_plan.overdue_other": "In ritardo di {count} giorni",
	"care_plan.due_today": "Da fare oggi",
	"care_plan.due_until": "Da fare entro il {date}",
	"care_plan.resting_until": "A riposo fino al {date}",
	"care_plan.done_this_year": "Fatta per quest'anno",
	"care_plan.skipped_this_year": "Saltata quest'anno",
	"care_plan.missed_this_year": "Non fatta quest'anno",
	"care_plan.from_date": "Dal {date}",
	"care_plan.tomorrow": "Domani",
	"care_plan.in_days_one": "Tra 1 giorno",
	"care_plan.in_days_other": "Tra {count} giorni",
	"care_plan.in_weeks_one": "Tra 1 settimana",
	"care_plan.in_weeks_other": "Tra {count} settimane",
	"care_plan.in_months_one": "Tra 1 mese",
	"care_plan.in_months_other": "Tra {count} mesi",
	"care_plan.error_name_required": "Inserisci un nome per questa attività.",
	"care_plan.error_name_length": "Usa al massimo 60 caratteri.",
	"care_plan.error_months": "Scegli almeno un mese.",
	"care_plan.error_every": "Inserisci un numero intero da 1 a 999.",
	"care_plan.error_instructions_length": "Usa al massimo 4.000 caratteri.",
	"care_plan.error_last_done": "Inserisci una data valida.",
	"care_plan.error_last_done_future": "La data non può essere nel futuro.",
	"care_plan.error_task_gone": "Questa attività non esiste più. Forse è stata eliminata altrove.",
	"care_plan.error_overlap": "Mentre la modificavi, questa attività è stata cambiata altrove: {fields}. Per questi campi il modulo mostra ancora i tuoi valori; gli altri campi mostrano l'altra modifica. Salva di nuovo per tenere i tuoi valori, oppure annulla per tenere l'altra modifica.",
	"care_plan.overlap_name": "nome",
	"care_plan.overlap_schedule": "quando va fatta",
	"care_plan.overlap_instructions": "istruzioni",
	"care_plan.overlap_baseline_done_on": "ultima volta",
	"care_plan.summary_pick_months": "Una volta all'anno · scegli i mesi",
	"care_plan.summary_enter_interval": "Ricorrente · indica ogni quanto",
	"care_plan.add_title": "Aggiungi attività di cura",
	"care_plan.edit_title": "Modifica attività di cura",
	"care_plan.add_intro": "Per cosa vuoi un promemoria?",
	"care_plan.suggestions_for": "Suggerimenti per",
	"care_plan.suggestion_source": "OpenPlantBook · {topic}",
	"care_plan.note_fertilization": "concimazione",
	"care_plan.note_pruning": "potatura",
	"care_plan.suggestion_add": "Aggiungi l'attività «{name}»",
	"care_plan.show_more": "Mostra altro",
	"care_plan.show_less": "Mostra meno",
	"care_plan.from_scratch": "Oppure parti da zero",
	"care_plan.note_hint": "OpenPlantBook ha una nota di cura su questo",
	"care_plan.note_use": "Usa come istruzioni",
	"care_plan.note_applied": "Da OpenPlantBook",
	"care_plan.preset_exists": "Già nel piano delle cure",
	"care_plan.preset_custom": "Nome e frequenza a tua scelta",
	"care_plan.name": "Nome",
	"care_plan.name_optional": "Nome (facoltativo)",
	"care_plan.when_due": "Quando va fatta?",
	"care_plan.mode_interval": "Ricorrente",
	"care_plan.mode_yearly": "Una volta all'anno",
	"care_plan.every": "Ogni",
	"care_plan.unit": "Unità",
	"care_plan.unit_days": "Giorni",
	"care_plan.unit_weeks": "Settimane",
	"care_plan.unit_months": "Mesi",
	"care_plan.unit_years": "Anni",
	"care_plan.growing_only": "Solo nella stagione vegetativa",
	"care_plan.growing_only_hint": "Si ferma durante il periodo di riposo ({months}).",
	"care_plan.months": "Mesi",
	"care_plan.months_hint": "Scegli il primo mese, poi l'ultimo.",
	"care_plan.instructions": "Istruzioni (facoltative)",
	"care_plan.instructions_placeholder": "Cosa fare, mostrato insieme all'attività",
	"care_plan.more_options": "Altre opzioni",
	"care_plan.last_done_field": "Ultima volta",
	"care_plan.last_done_hint": "Lascia vuoto se va fatta ora.",
	"care_plan.delete": "Elimina",
	"care_plan.back": "Indietro",
	"care_plan.save": "Salva",
	"care_plan.close": "Chiudi",
	"care_plan.confirm_delete": "Eliminare {name}? Le automazioni che la usano smetteranno di funzionare.",
	"care_plan.added_toast": "{name} aggiunta al piano delle cure",
	"care_plan.saved_toast": "{name} salvata",
	"care_plan.done_toast": "{name} segnata come fatta",
	"care_plan.skipped_toast": "{name} saltata per questa volta",
	"care_plan.deleted_toast": "{name} eliminata",
	"care_plan.undo": "Annulla",
	"care_plan.form_also_marks": "Completa anche {name}.",
	"care_plan.automate_title": "Automatizza «{name}»",
	"care_plan.automate_intro": "Usa queste entità nelle automazioni.",
	"care_plan.automate_due": "Acceso finché {name} è da fare",
	"care_plan.automate_next": "Prossima scadenza",
	"care_plan.automate_next_disabled": "Disabilitata per impostazione predefinita.",
	"care_plan.automate_care_due": "Acceso finché c'è un'attività di cura da fare per questa pianta",
	"care_plan.automate_missing": "Entità non ancora trovata. Ricarica la pagina tra un momento.",
	"care_plan.automate_action_before": "Segna l'attività come fatta con l'azione ",
	"care_plan.automate_action_after": ".",
	"care_plan.open_automation_editor": "Apri l'editor delle automazioni",
	"care_plan.copy": "Copia {entity}",
	"care_plan.copied": "{entity} copiato",
	"care_plan.copy_failed": "Impossibile copiare. Seleziona l'ID dell'entità e copialo a mano.",
	"care_plan.line_more": "{names} +{count}",
	"care_plan.plan_menu": "Opzioni del piano di cura",
	"care_plan.rest_set": "Imposta periodo di riposo",
	"care_plan.rest_edit": "Modifica periodo di riposo",
	"care_plan.rest_period": "Periodo di riposo",
	"care_plan.rest_months_label": "Mesi di riposo: {months}",
	"care_plan.edit": "Modifica",
	"care_plan.growing_season": "Stagione vegetativa",
	"care_plan.rest_all_running": "tutte le attività restano attive",
	"care_plan.rest_tasks_off_one": "1 attività sospesa durante il riposo",
	"care_plan.rest_tasks_off_other": "{count} attività sospese durante il riposo",
	"care_plan.rest_tasks_off_now_one": "1 attività sospesa",
	"care_plan.rest_tasks_off_now_other": "{count} attività sospese",
	"care_plan.rest_intro": "Mesi di crescita ridotta, per esempio l'inverno per le piante all'aperto.",
	"care_plan.rest_months": "Mesi di riposo",
	"care_plan.rest_off_heading": "Sospese durante il riposo",
	"care_plan.rest_no_repeating": "Ancora nessuna attività ricorrente.",
	"care_plan.rest_remove": "Rimuovi",
	"care_plan.rest_error_months": "Scegli i mesi di riposo.",
	"care_plan.rest_error_whole_year": "Il periodo di riposo non può coprire tutto l'anno.",
	"care_plan.rest_saved_toast": "Periodo di riposo salvato",
	"care_plan.rest_removed_toast": "Periodo di riposo rimosso",
	"care_plan.due_chips_label": "Cure da fare",
	"care_plan.more_due": "e altre {count} da fare",
	"care_plan.schedule_reading": "{rule} · {source}",
	"care_plan.condition_below": "Sotto {value}",
	"care_plan.condition_above": "Sopra {value}",
	"care_plan.due_now": "Da fare",
	"care_plan.reading_due": "Da fare · {reading}",
	"care_plan.reading_still_cold": "fa ancora freddo",
	"care_plan.reading_still_warm": "fa ancora caldo",
	"care_plan.reading_until_above": "finché non supera {value}",
	"care_plan.reading_until_below": "finché non scende sotto {value}",
	"care_plan.reading_done_on": "Fatta il {date} · {until}",
	"care_plan.reading_waiting": "In attesa · {until}",
	"care_plan.reading_none": "Nessuna lettura",
	"care_plan.reading_below_since": "Sotto {value} dalle {since} · da fare alle {time}",
	"care_plan.reading_above_since": "Sopra {value} dalle {since} · da fare alle {time}",
	"care_plan.reading_not_needed": "Non serve · {reading}",
	"care_plan.reading_not_needed_plain": "Non serve",
	"care_plan.error_source": "Scegli un sensore.",
	"care_plan.error_value": "Inserisci un numero.",
	"care_plan.error_for_hours": "Inserisci un numero di ore da 0 a 72, in minuti interi.",
	"care_plan.error_reset_below": "Inserisci il valore o un numero più alto.",
	"care_plan.error_reset_above": "Inserisci il valore o un numero più basso.",
	"care_plan.summary_pick_source": "Lettura · scegli un sensore",
	"care_plan.subject_temperature": "la temperatura",
	"care_plan.subject_soil_temperature": "la temperatura del terreno",
	"care_plan.subject_humidity": "l'umidità dell'aria",
	"care_plan.subject_moisture": "l'umidità del terreno",
	"care_plan.subject_illuminance": "la luce",
	"care_plan.subject_conductivity": "il livello di concime",
	"care_plan.subject_co2": "il livello di CO₂",
	"care_plan.summary_below": "Quando {subject} è sotto {value}",
	"care_plan.summary_above": "Quando {subject} è sopra {value}",
	"care_plan.summary_below_enter": "Quando {subject} è sotto … · inserisci un valore",
	"care_plan.summary_above_enter": "Quando {subject} è sopra … · inserisci un valore",
	"care_plan.summary_for_hours_one": "per 1 h",
	"care_plan.summary_for_hours_other": "per {count} h",
	"care_plan.summary_again_above": "di nuovo da fare sopra {value}",
	"care_plan.summary_again_below": "di nuovo da fare sotto {value}",
	"care_plan.mode_reading": "Lettura",
	"care_plan.reading": "Lettura",
	"care_plan.reading_choose": "Scegli un sensore",
	"care_plan.reading_group_plant": "Sensori di questa pianta",
	"care_plan.reading_group_other": "Altro sensore",
	"care_plan.reading_other": "Un altro sensore…",
	"care_plan.reading_role_value": "{role} · {value}",
	"care_plan.reading_sensor": "Sensore",
	"care_plan.reading_no_sensors": "Nessun sensore con uno stato numerico",
	"care_plan.due_when": "Da fare quando",
	"care_plan.below": "Sotto",
	"care_plan.above": "Sopra",
	"care_plan.value": "Valore",
	"care_plan.value_placeholder": "es. 5",
	"care_plan.min_temp_hint": "OpenPlantBook: minimo {value}",
	"care_plan.min_temp_use": "Usa",
	"care_plan.min_temp_use_label": "Usa il minimo di {value} indicato da OpenPlantBook",
	"care_plan.min_temp_applied": "Dalla temperatura minima di OpenPlantBook.",
	"care_plan.more_options_reading": "ritardo, di nuovo da fare",
	"care_plan.for_hours": "Solo dopo (facoltativo)",
	"care_plan.hours": "h",
	"care_plan.for_hours_hint": "Per quanto tempo la lettura deve restare lì.",
	"care_plan.reset_after_above": "Di nuovo da fare dopo essere salita sopra",
	"care_plan.reset_after_below": "Di nuovo da fare dopo essere scesa sotto",
	"care_plan.reset_hint": "Dopo «Fatto», l'attività attende che la lettura raggiunga questo valore.",
	"care_plan.preset_winter": "Quando fa freddo",
	"care_plan.preset_winter_needs_source": "Serve un sensore di temperatura o le previsioni meteo",
	"care_plan.note_min_temperature": "temperatura minima",
	"care_plan.grows_above": "Cresce sopra {value}",
	"care_plan.suggestion_add_winter": "Aggiungi protezione invernale",
	"care_plan.reading_group_forecast": "Previsioni meteo",
	"care_plan.reading_group_forecast_entity": "Previsioni meteo · {name}",
	"care_plan.forecast_row_low": "Temperatura minima · {window}",
	"care_plan.forecast_row_high": "Temperatura massima · {window}",
	"care_plan.forecast_window_24": "prossime 24 h",
	"care_plan.forecast_window_48": "prossimi 2 giorni",
	"care_plan.forecast_window_72": "prossimi 3 giorni",
	"care_plan.forecast_window_long_24": "nelle prossime 24 ore",
	"care_plan.forecast_window_long_48": "nei prossimi 2 giorni",
	"care_plan.forecast_window_long_72": "nei prossimi 3 giorni",
	"care_plan.subject_forecast_low": "la minima prevista {window}",
	"care_plan.subject_forecast_high": "la massima prevista {window}",
	"care_plan.forecast_rule_low_below": "Minima prevista sotto {value}",
	"care_plan.forecast_rule_low_above": "Minima prevista sopra {value}",
	"care_plan.forecast_rule_high_below": "Massima prevista sotto {value}",
	"care_plan.forecast_rule_high_above": "Massima prevista sopra {value}",
	"care_plan.forecast_value": "prevista {value}",
	"care_plan.forecast_none": "Nessuna previsione",
	"care_plan.forecast_short": "Previsioni solo fino a {time}",
	"care_plan.weather_entity": "Entità meteo",
	"care_plan.error_weather_missing": "Entità meteo non trovata. Scegline un'altra.",
	"care_plan.error_weather_unit": "Questa entità meteo non indica l'unità della temperatura. Scegline un'altra.",
	"care_plan.look_ahead": "Periodo di previsione",
	"care_plan.look_ahead_24": "Prossime 24 ore",
	"care_plan.look_ahead_48": "Prossimi 2 giorni",
	"care_plan.look_ahead_72": "Prossimi 3 giorni",
	"care_plan.look_ahead_hint": "I periodi più brevi sono più affidabili.",
	"care_plan.more_options_forecast": "periodo di previsione, di nuovo da fare",
	"overview.tile_care": "Cure da fare",
	"card.care_due": "Cura: {tasks}",
	"card.care_overdue": "in ritardo",
	"snooze.menu": "Pausa avvisi…",
	"snooze.menu_change": "Modifica pausa…",
	"snooze.title": "Pausa avvisi per {name}",
	"snooze.title_change": "Modifica la pausa di {name}",
	"snooze.intro": "Le notifiche di Smart Plants attendono la fine della pausa.",
	"snooze.current": "Avvisi in pausa fino a {date}",
	"snooze.choices": "Pausa per",
	"snooze.preset_1": "1 giorno",
	"snooze.preset_3": "3 giorni",
	"snooze.preset_7": "1 settimana",
	"snooze.preset_14": "2 settimane",
	"snooze.preset_date": "Fino a una data…",
	"snooze.preset_until": "Fino a {date}",
	"snooze.date_label": "Ultimo giorno di pausa",
	"snooze.date_hint": "Gli avvisi riprendono dopo questo giorno.",
	"snooze.error_date": "Scegli un giorno tra domani e un anno da oggi.",
	"snooze.confirm": "Metti in pausa",
	"snooze.resume": "Riprendi",
	"snooze.resume_label": "Riprendi gli avvisi per {name}",
	"snooze.chip": "In pausa fino a {date}",
	"snooze.menu_all": "Pausa avvisi per tutte le piante…",
	"snooze.title_all": "Pausa avvisi per tutte le piante",
	"snooze.all_summary_one": "Mette in pausa gli avvisi di {count} pianta.",
	"snooze.all_summary_other": "Mette in pausa gli avvisi di {count} piante.",
	"snooze.all_paused": "Le piante sospese sono escluse.",
	"snooze.all_kept_one": "{count} pianta è già in pausa più a lungo.",
	"snooze.all_kept_other": "{count} piante sono già in pausa più a lungo.",
	"snooze.all_none": "Tutte le piante sono già in pausa più a lungo e mantengono la loro scadenza.",
	"snooze.resume_all": "Riprendi tutto",
	"snooze.resume_all_hint_one": "Termina la pausa di {count} pianta.",
	"snooze.resume_all_hint_other": "Termina la pausa di {count} piante.",
	"snooze.all_done_one": "Avvisi di {count} pianta in pausa fino a {date}",
	"snooze.all_done_other": "Avvisi di {count} piante in pausa fino a {date}",
	"snooze.all_resumed_one": "Avvisi ripresi per {count} pianta",
	"snooze.all_resumed_other": "Avvisi ripresi per {count} piante",
	"snooze.all_unchanged": "Nessuna pianta modificata",
	"snooze.all_undone": "Pause precedenti ripristinate",
	"snooze.all_undone_kept_one": "Pause precedenti ripristinate. {count} pianta è stata modificata nel frattempo e mantiene la sua pausa.",
	"snooze.all_undone_kept_other": "Pause precedenti ripristinate. {count} piante sono state modificate nel frattempo e mantengono la loro pausa.",
	"snooze.all_undo_none": "Niente ripristinato: tutte le piante sono state modificate nel frattempo e mantengono la loro pausa.",
	"snooze.undo": "Annulla",
	"notifications.title": "Notifiche",
	"notifications.add": "Aggiungi notifica",
	"notifications.add_title": "Nuova notifica",
	"notifications.loading": "Caricamento delle notifiche…",
	"notifications.toggle_on_failed": "Impossibile attivare {name}: {error}",
	"notifications.toggle_off_failed": "Impossibile disattivare {name}: {error}",
	"notifications.intro": "Le notifiche vengono salvate come automazioni.",
	"notifications.existing": "Le tue notifiche",
	"notifications.last_sent": "Ultimo invio {time}",
	"notifications.never_sent": "Non ancora inviata",
	"notifications.edit": "Modifica",
	"notifications.edit_label": "Modifica {name}",
	"notifications.covers": "Per {plants}",
	"notifications.covers_all": "Per tutte le piante",
	"notifications.covers_none": "Le piante scelte sono state rimosse",
	"notifications.empty_heading": "Ancora nessuna notifica",
	"notifications.empty_body": "Ricevi un resoconto giornaliero o un messaggio quando una pianta ha bisogno d'acqua.",
	"notifications.empty_action": "Configurane una",
	"notifications.kind": "Notifica",
	"notifications.daily": "Resoconto giornaliero delle piante",
	"notifications.daily_help": "Inviato solo quando c'è qualcosa da fare.",
	"notifications.daily_time": "Ora",
	"notifications.water": "Avvisami subito quando una pianta ha bisogno d'acqua",
	"notifications.water_delay": "Dopo",
	"notifications.delay_none": "Subito",
	"notifications.quiet": "Ore di silenzio",
	"notifications.quiet_help": "Il resoconto giornaliero elenca comunque la pianta.",
	"notifications.quiet_from": "Dalle",
	"notifications.quiet_to": "Alle",
	"notifications.plants": "Piante",
	"notifications.plants_all": "Tutte le piante",
	"notifications.plants_choose": "Scegli le piante",
	"notifications.error_no_plants": "Scegli almeno una pianta.",
	"notifications.send_to": "Invia a",
	"notifications.group_entities": "Entità di notifica",
	"notifications.group_services": "Servizi di notifica",
	"notifications.persistent": "Notifica di Home Assistant",
	"notifications.open_editor": "Apri nell'editor delle automazioni",
	"notifications.exists": "Hai già questa notifica.",
	"notifications.yaml_help": "Richiede la configurazione predefinita di automations.yaml. Altrimenti copia lo YAML dall'editor nei tuoi file.",
	"notifications.editor_fallback": "Non è stato possibile compilare l'editor delle automazioni. Aggiungi tu l'attivazione di Smart Plants e un'azione di notifica.",
	"notifications.alias_daily": "Smart Plants: resoconto giornaliero delle piante",
	"notifications.alias_water": "Smart Plants: pianta da annaffiare",
	"notifications.description_daily": "Creata in Smart Plants → Notifiche. Invia un breve elenco delle piante da annaffiare, con problemi o con attività di cura da fare.",
	"notifications.description_water": "Creata in Smart Plants → Notifiche. Invia un messaggio quando una pianta ha bisogno d'acqua da {delay}. Per le piante con gli avvisi in pausa il messaggio arriva quando finisce la pausa.",
	"notifications.description_water_now": "Creata in Smart Plants → Notifiche. Invia un messaggio quando una pianta ha bisogno d'acqua. Per le piante con gli avvisi in pausa il messaggio arriva quando finisce la pausa.",
	"notifications.msg_water_title": "{plant} ha bisogno d'acqua",
	"notifications.msg_water_body": "Annaffiala appena puoi.",
	"plant_card.name": "Scheda pianta di Smart Plants",
	"plant_card.description": "Una pianta con il suo stato, l'umidità del terreno, le letture e il pulsante «Annaffiata».",
	"plant_card.missing_title": "Pianta non trovata",
	"plant_card.missing_body": "Modifica la scheda per scegliere un'altra pianta.",
	"plant_card.no_plant": "Scegli una pianta nell'editor della scheda.",
	"plant_card.care_due": "Cure da fare",
	"plant_card.paused": "Monitoraggio sospeso",
	"plant_card.open_label": "Apri {name} in Smart Plants",
	"plant_card.details_label": "Mostra i dettagli di {name}",
	"plant_card.unauthorized": "Non hai il permesso di registrare le cure",
	"plant_card.load_error": "Impossibile caricare la scheda della pianta. Nuovo tentativo tra poco.",
	"plant_card.log_failed": "Impossibile registrare l'annaffiatura di {name}",
	"plant_card.undo_failed": "Impossibile rimuovere l'annaffiatura di {name}",
	"plant_card.editor_plant": "Pianta",
	"plant_card.editor_show_readings": "Mostra le letture",
	"plant_card.editor_show_readings_help": "Barra dell'umidità del terreno e chip delle letture",
	"plant_card.editor_show_watering": "Mostra il pulsante «Annaffiata»",
	"plant_card.editor_show_watering_help": "Registra un'annaffiatura per questa pianta",
	"winter.add": "Aggiungi valori invernali",
	"winter.add_hint": "Altri limiti per i mesi freddi, per esempio in un garage fresco.",
	"winter.title": "Valori invernali",
	"winter.active_now": "Attivi ora",
	"winter.when_both": "Valgono durante il periodo di riposo ({months}) o quando la posizione è ricovero invernale.",
	"winter.when_rest": "Valgono durante il periodo di riposo ({months}).",
	"winter.when_storage": "Valgono quando la posizione è ricovero invernale.",
	"winter.next": "Prossima volta: dal {date} (periodo di riposo).",
	"winter.never": "Imposta un periodo di riposo o il ricovero invernale per usarli.",
	"winter.change_placement": "Cambia posizione",
	"winter.same_summary": "{check}: come di consueto",
	"winter.change": "{check} {winter} invece di {normal}",
	"winter.no_alert": "nessun avviso",
	"winter.no_alert_short": "Nessun avviso",
	"winter.edit": "Modifica valori invernali",
	"winter.remove": "Rimuovi",
	"winter.remove_title": "Rimuovere i valori invernali?",
	"winter.remove_body": "{name} torna a usare i valori normali tutto l'anno.",
	"winter.removed": "Valori invernali rimossi",
	"winter.restored": "Valori invernali ripristinati",
	"winter.undo_failed": "Impossibile ripristinare i valori invernali. Aggiungili di nuovo in Impostazioni.",
	"winter.undo": "Annulla",
	"winter.saved": "Valori invernali salvati.",
	"winter.editor_title": "Valori invernali per {name}",
	"winter.editor_intro": "Sostituiscono i valori normali in inverno.",
	"winter.editor_when": "Quando: {when}",
	"winter.field_cold": "Troppo freddo sotto",
	"winter.field_hot": "Troppo caldo sopra",
	"winter.field_light": "Almeno",
	"winter.field_low": "Troppo basso sotto",
	"winter.field_high": "Troppo alto sopra",
	"winter.field_dry": "Troppo secco sotto",
	"winter.field_damp": "Troppo umido sopra",
	"winter.same": "Come di consueto",
	"winter.normally": "Di solito {value}",
	"winter.light_off_hint": "0 = nessun avviso di luce",
	"winter.suggest_temperature": "Suggerimento: {value}, la temperatura minima a cui {species} sopravvive (OpenPlantBook).",
	"winter.suggest_moisture": "Suggerimento: {min} e {target}",
	"winter.suggest_light": "Suggerimento: 0 lx (nessun avviso di luce)",
	"winter.suggest_conductivity": "Suggerimento: {value}",
	"winter.use": "Usa",
	"winter.warn_survival": "Più freddo di quanto {species} sopporti ({value}).",
	"winter.error_temperature": "Tieni «Troppo freddo sotto» ben al di sotto di «Troppo caldo sopra», tra {min} e {max} {unit}.",
	"winter.error_soil_temperature": "Tieni «Troppo freddo sotto» ben al di sotto di «Troppo caldo sopra», tra {min} e {max} {unit}.",
	"winter.error_moisture": "Usa numeri interi da 1 a 99 crescenti da «Da annaffiare sotto» a «Ideale» a «Troppo bagnata sopra», con almeno il 4 % tra il primo e l'ultimo.",
	"winter.error_light": "Inserisci un valore da 0 a {max} lx.",
	"winter.error_conductivity": "Tieni «Troppo basso sotto» ben al di sotto di «Troppo alto sopra», tra 0 e 10.000 µS/cm.",
	"winter.error_humidity": "Tieni «Troppo secco sotto» ben al di sotto di «Troppo umido sopra», tra 0 e 100 %.",
	"winter.error_empty": "Inserisci un valore.",
	"winter.changed_elsewhere": "I valori invernali sono stati modificati altrove. I campi che non hai cambiato mostrano ora i nuovi valori. Controllali e salva di nuovo.",
	"winter.conflict": "Questa pianta è stata modificata altrove. Chiudi questa finestra e controlla le modifiche prima di salvare.",
	"winter.save": "Salva valori invernali",
	"winter.chip_until": "Valori invernali fino a fine {month}",
	"winter.chip_storage": "Valori invernali · ricovero invernale",
	"winter.reason_rest": "I valori invernali valgono durante il periodo di riposo ({months}):",
	"winter.reason_storage": "I valori invernali valgono nel ricovero invernale:",
	"winter.reason_storage_rest": "I valori invernali valgono nel ricovero invernale e durante il periodo di riposo ({months}):",
	"winter.paused": "Non valgono mentre la pianta è sospesa.",
	"winter.range_tooltip": "Valore invernale. Di solito {normal}.",
	"winter.icon_label": "Valgono i valori invernali",
	"winter.hint_storage": "In ricovero invernale?",
	"care_photos.add": "Aggiungi foto",
	"care_photos.add_menu": "Aggiungi foto",
	"care_photos.entry_full": "Al massimo {max} foto per voce.",
	"care_photos.plant_full": "Limite di foto raggiunto ({max}). Rimuovi le foto più vecchie per aggiungerne di nuove.",
	"care_photos.drop": "Trascina qui le foto",
	"care_photos.list_label": "Foto di questa voce",
	"care_photos.item_picked": "Foto {index}, non ancora caricata",
	"care_photos.item_stored": "Foto {index}, salvata",
	"care_photos.item_removed": "Foto {index}, rimossa al salvataggio",
	"care_photos.item_waiting": "Foto {index}, in attesa di caricamento",
	"care_photos.item_uploading": "Foto {index}, caricamento, {percent}",
	"care_photos.item_done": "Foto {index}, caricata",
	"care_photos.item_failed": "Foto {index}, caricamento non riuscito",
	"care_photos.item_preparing": "Foto {index}, in preparazione",
	"care_photos.remove_item": "Rimuovi foto {index}",
	"care_photos.keep_item": "Mantieni foto {index}",
	"care_photos.after_save_one": "{count} foto viene caricata al salvataggio.",
	"care_photos.after_save_other": "{count} foto vengono caricate al salvataggio.",
	"care_photos.preparing_one": "Preparazione di {count} foto…",
	"care_photos.preparing_other": "Preparazione di {count} foto…",
	"care_photos.uploading": "Caricamento foto {index} di {count}, {percent}",
	"care_photos.saved_one": "{kind}: voce salvata con {count} foto.",
	"care_photos.saved_other": "{kind}: voce salvata con {count} foto.",
	"care_photos.failed": "{kind}: voce salvata. Impossibile caricare la foto {index} di {count}: {reason}",
	"care_photos.failed_many": "{kind}: voce salvata. Impossibile caricare {failed} foto su {count}: {reason}",
	"care_photos.retry": "Riprova il caricamento",
	"care_photos.skip": "Salta",
	"care_photos.too_many_one": "Al massimo {max} foto per voce. {count} foto non è stata aggiunta.",
	"care_photos.too_many_other": "Al massimo {max} foto per voce. {count} foto non sono state aggiunte.",
	"care_photos.unusable": "Impossibile usare «{name}»: {reason}",
	"care_photos.low_disk": "Poco spazio su disco ({free} MB liberi). Caricare comunque?",
	"care_photos.low_disk_upload": "Carica",
	"care_photos.error_disk_low": "Su Home Assistant c'è troppo poco spazio libero per altre foto. Libera spazio, poi riprova.",
	"care_photos.error_limit_total": "Smart Plants conserva già {max} foto, il massimo possibile. Rimuovi foto da una pianta qualsiasi per aggiungerne di nuove.",
	"care_photos.error_proxy": "La foto supera il limite del tuo proxy (add-on NGINX: 1 MB di default).",
	"care_photos.error_too_large": "La foto supera il limite accettato da Home Assistant.",
	"care_photos.error_timeout": "Tempo scaduto per il caricamento.",
	"care_photos.error_cancelled": "Caricamento annullato.",
	"care_photos.error_note_needs_text": "Aggiungi un testo o elimina la nota.",
	"care_photos.entry": "{kind} del {date}",
	"care_photos.open": "Apri foto {index} di {count}: {entry}",
	"care_photos.alt": "Foto {index} di {count}, {entry}",
	"care_photos.alt_note": "Foto {index} di {count}, {entry}: {note}",
	"care_photos.more": "+{count}",
	"care_photos.filter": "Con foto",
	"care_photos.viewer_title": "{kind} · {date}",
	"care_photos.position": "Foto {index} di {count}",
	"care_photos.close": "Chiudi foto",
	"care_photos.previous": "Foto precedente",
	"care_photos.next": "Foto successiva",
	"care_photos.options": "Opzioni foto",
	"care_photos.download": "Scarica",
	"care_photos.remove": "Rimuovi foto",
	"care_photos.remove_confirm": "Rimuovere questa foto dalla voce {kind} del {date}? L'operazione non si può annullare.",
	"care_photos.removed": "Foto rimossa",
	"care_photos.load_failed": "Impossibile caricare la foto",
	"care_photos.archive_count": "Foto: {count}",
	"care_photos.undo_confirm_one": "Rimuove anche {count} foto. Continuare?",
	"care_photos.undo_confirm_other": "Rimuove anche {count} foto. Continuare?",
	"care_photos.discard": "Scarta",
	"care_photos.error_in_progress": "La foto è ancora in fase di salvataggio. Riprova tra un momento.",
	"care_photos.leave_confirm": "Le foto di questa pianta non sono ancora salvate. Uscire comunque?",
	"care_photos.note_unknown": "Non è noto se la nota sia stata salvata. Riprova per completarla, oppure scartala.",
	"care_photos.error_key_conflict": "Questa foto è già salvata con un'altra voce, quindi è stata esclusa.",
	"care_photos.note_label": "Nota (facoltativa con una foto)",
	"care_photos.item_picked_cropped": "Foto {index}, ritagliata, non ancora caricata",
	"care_photos.crop_item": "Ritaglia foto {index}",
	"care_photos.crop_again": "Modifica ritaglio della foto {index}",
	"care_photos.open_item": "Apri la foto {index} per ritagliarla",
	"care_photos.strip": "Tutte le foto di questa vista",
	"timeline.watered_one": "Annaffiatura",
	"timeline.watered_other": "Annaffiata {count}×",
	"timeline.range": "{from} – {to}",
	"timeline.age": "{years} a {months} m",
	"timeline.age_months": "{months} m",
	"timeline.age_years": "{years} a",
	"timeline.age_new": "< 1 m",
	"timeline.title": "Cronologia delle cure",
	"timeline.entries": "Voci",
	"timeline.plant": "Pianta: {name}",
	"timeline.all_plants": "Tutte le piante",
	"timeline.retired": "Archiviata",
	"timeline.filter": "Filtro",
	"timeline.filter_active_one": "Filtro, {count} attivo",
	"timeline.filter_active_other": "Filtri, {count} attivi",
	"timeline.kinds": "Tipi di cura",
	"timeline.plain_waterings": "Annaffiature senza foto",
	"timeline.photos_only": "Solo voci con foto",
	"timeline.reset": "Reimposta",
	"timeline.done": "Fatto",
	"timeline.reset_filters": "Reimposta filtri",
	"timeline.empty_title": "Nessuna cura registrata",
	"timeline.empty": "Quando registri una cura su una pianta, appare qui, per tutte le piante.",
	"timeline.no_match": "Nessuna voce per questa selezione.",
	"timeline.no_photo_match": "Nessuna voce con foto per questa selezione.",
	"timeline.only_waterings": "Finora sono state registrate solo annaffiature.",
	"timeline.show_waterings": "Mostra annaffiature",
	"timeline.open_plant": "Apri {name}",
	"timeline.age_new_long": "meno di un mese",
	"timeline.loading": "Caricamento delle voci…",
	"timeline.load_failed": "Impossibile caricare la cronologia delle cure: {error}",
	"timeline.end": "Nessuna voce precedente",
	"timeline.more_failed": "Impossibile caricare le voci precedenti.",
	"care_photos.viewer_title_plant": "{plant} · {kind} · {date}",
	"care_photos.entry_plant": "{plant}: {kind} del {date}",
	"photo_review.title": "Controlla le foto",
	"photo_review.photos": "Foto",
	"photo_review.add": "Aggiungi",
	"photo_review.done": "Fatto",
	"photo_review.close": "Chiudi",
	"photo_review.discard_one": "Scarta foto",
	"photo_review.discard_other": "Scarta foto",
	"photo_review.counter": "{index} / {count}",
	"photo_review.alt_cropped": "Foto {index} di {count}, ritagliata",
	"photo_review.show": "Mostra foto {index} di {count}",
	"photo_review.cropped": "Foto {index} ritagliata",
	"photo_review.uncropped": "Foto {index} di nuovo intera",
	"photo_review.crop_waiting": "Preparazione della foto {index} per il ritaglio…",
	"photo_review.crop_unavailable": "La foto {index} non può essere ritagliata in questo browser.",
	"photo_crop.failed": "Impossibile ritagliare «{name}», resta com'era: {reason}",
	"photo_crop.title": "Ritaglia",
	"photo_crop.reset": "Ripristina",
	"photo_crop.apply": "Applica",
	"photo_crop.aspect": "Proporzioni",
	"photo_crop.free": "Libere",
	"photo_crop.aspect_free": "Libere, senza proporzioni fisse",
	"photo_crop.aspect_square": "Quadrato, 1:1",
	"photo_crop.aspect_landscape": "Orizzontale, 4:3",
	"photo_crop.aspect_portrait": "Verticale, 3:4",
	"photo_crop.rotate": "Ruota di 90°",
	"photo_crop.frame": "Area di ritaglio, {width} × {height} pixel",
	"photo_crop.keys": "I tasti freccia spostano l'area di ritaglio sulla foto, con Shift a passi grandi. Più ingrandisce, meno riduce. Esc annulla.",
	"photo_crop.corner_keys": "I tasti freccia spostano questo angolo, con Shift a passi grandi.",
	"photo_crop.corner_nw": "Angolo in alto a sinistra",
	"photo_crop.corner_ne": "Angolo in alto a destra",
	"photo_crop.corner_sw": "Angolo in basso a sinistra",
	"photo_crop.corner_se": "Angolo in basso a destra",
	"photo_crop.hint_touch": "Trascina gli angoli · avvicina le dita per ingrandire la foto · trascina per spostarla",
	"photo_crop.hint_mouse": "Trascina gli angoli · rotellina o pizzico sul trackpad per lo zoom · trascina la foto per spostarla",
	"photo_crop.result": "Ritagliata",
	"photo_crop.result_whole": "Foto intera",
	"photo_crop.size": "{width} × {height} px",
	"photo_crop.live": "Area di ritaglio {width} × {height} pixel, {left} da sinistra, {top} dall'alto",
	"photo_crop.live_rotated": "Ruotata di {degrees} gradi",
	"care.confirm_delete_photos_one": "Eliminare questa voce ({kind}) e la sua foto? L'operazione non si può annullare.",
	"care.confirm_delete_photos_other": "Eliminare questa voce ({kind}) e le sue {count} foto? L'operazione non si può annullare.",
	"care_form.photos": "Foto",
	"care_form.task_done": "{name} fatta",
	"care_form.save": "Salva",
	"care_form.done": "Fatto",
	"care_form.saving": "Salvataggio…",
	"care_form.saved": "Salvato",
	"care_form.discard_q": "Scartare?",
	"care_form.discard_photos_q": "Scartare le foto?",
	"care_form.discard": "Scarta",
	"care_form.keep": "Continua a modificare",
	"care_form.delete_note_one": "Eliminare nota e foto?",
	"care_form.delete_note_other": "Eliminare nota e {count} foto?",
	"care_form.delete": "Elimina",
	"care_form.keep_note": "Mantieni",
	"care_form.stale": "Modificato altrove.",
	"care_form.offline": "Non disponibile.",
	"care_form.reload": "Ricarica",
	"care_form.show_older": "Mostra precedenti",
	"care_form.plan": "Piano",
	"care_form.close": "Chiudi",
	"rainfall.title": "Pioggia",
	"rainfall.empty": "Mostra la pioggia nella cronologia delle cure e non la scambia per un'annaffiatura.",
	"rainfall.choose": "Scegli un sensore di pioggia",
	"rainfall.sensor": "Sensore di pioggia",
	"rainfall.loading": "Caricamento del sensore di pioggia…",
	"rainfall.load_failed": "Impossibile caricare pioggia e irrigazione: {error}",
	"rainfall.last": "Ultima pioggia: {date}",
	"rainfall.last_amount": "Ultima pioggia: {date}, {amount}",
	"rainfall.never": "Ancora nessuna pioggia",
	"rainfall.plants_one": "{count} pianta",
	"rainfall.plants_other": "{count} piante",
	"rainfall.no_data": "Al momento nessun dato",
	"rainfall.no_data_since": "Nessun dato da {when}",
	"rainfall.missing": "Il sensore non esiste più",
	"rainfall.no_sensors": "Nessun sensore di pioggia trovato",
	"rainfall.checking": "Lettura degli ultimi giorni…",
	"rainfall.question": "Che cosa mostra questo sensore?",
	"rainfall.reading_counter": "Pioggia da mezzanotte o in totale",
	"rainfall.reading_report": "Pioggia dall'ultima lettura",
	"rainfall.reading_rolling_sum": "Pioggia delle ultime 24 ore",
	"rainfall.error_rolling_sum": "Questo sensore mostra sempre le ultime 24 ore. Scegline uno che riparte da 0 ogni giorno.",
	"rainfall.error_unsuitable": "Questo sensore non misura la pioggia. Scegline un altro.",
	"rainfall.error_already_set_up": "C'è già un sensore di pioggia. Chiudi questa finestra per vederlo.",
	"rainfall.preview": "Ultimi 7 giorni",
	"rainfall.preview_unit": "Ultimi 7 giorni, in {unit}",
	"rainfall.preview_dry": "Nessuna pioggia negli ultimi 7 giorni.",
	"rainfall.preview_unknown": "Nessuna lettura degli ultimi giorni.",
	"rainfall.no_amount": "Questo sensore non indica la quantità.",
	"rainfall.today": "Oggi",
	"rainfall.dry": "nessuna pioggia",
	"rainfall.plants_heading": "La pioggia raggiunge queste piante",
	"rainfall.no_plants": "Nessuna pianta è ancora all'aperto. La posizione si imposta nella pagina della pianta.",
	"rainfall.save": "Salva",
	"rainfall.remove": "Rimuovi",
	"rainfall.remove_confirm": "Rimuovere il sensore di pioggia? La pioggia registrata resta nella cronologia delle cure.",
	"rainfall.saved": "Sensore di pioggia salvato",
	"rainfall.removed": "Sensore di pioggia rimosso",
	"rainfall.rain": "Pioggia",
	"rainfall.rain_amount": "Pioggia {amount}",
	"rainfall.rain_about": "Pioggia circa {amount}",
	"rainfall.days_one": "{count} giorno di pioggia",
	"rainfall.days_other": "{count} giorni di pioggia",
	"rainfall.days_amount": "{days}, {amount}",
	"rainfall.recent": "Ultimi 30 giorni: {sum}",
	"rainfall.recent_none": "Nessuna pioggia negli ultimi 30 giorni",
	"rainfall.soil": "Terreno {value}",
	"rainfall.soil_change": "Terreno {before} → {after}",
	"rainfall.late": "Ora non esatta",
	"rainfall.unclear": "Il terreno si è bagnato",
	"rainfall.reason_after_rain": "Alcune ore dopo la pioggia",
	"rainfall.reason_light_rain": "Solo poca pioggia",
	"rainfall.reason_no_data": "Nessun dato dal sensore di pioggia",
	"rainfall.what_was_it": "Che cos'era?",
	"rainfall.answer_watering": "Annaffiatura",
	"rainfall.answer_rain": "Pioggia",
	"rainfall.answer_other": "Lettura errata",
	"rainfall.answered_watering": "Registrato come annaffiatura",
	"rainfall.answered_rain": "Registrato come pioggia",
	"rainfall.answered_other": "Segnato come lettura errata",
	"rainfall.was_watering": "Era un'annaffiatura",
	"rainfall.hide": "Rimuovi la pioggia dalla cronologia",
	"rainfall.hidden": "Pioggia rimossa",
	"rainfall.day_menu": "Opzioni per la pioggia del {date}",
	"rainfall.reason_after_irrigation": "Qualche ora dopo l'irrigazione",
	"rainfall.reason_long_run": "Irrigazione attiva per un tempo insolito",
	"rainfall.reason_no_irrigation_data": "Nessun dato dall'irrigazione",
	"rainfall.answer_irrigation": "Irrigazione",
	"rainfall.answered_irrigation": "Registrato come irrigazione",
	"irrigation.page": "Pioggia e irrigazione",
	"irrigation.irrigation": "Irrigazione",
	"irrigation.times": "Irrigazione {count}×",
	"irrigation.with_time": "{name}, {time}",
	"irrigation.soil_after": "Terreno dopo {value}",
	"irrigation.running": "Ancora in corso",
	"irrigation.long": "Attiva per un tempo insolito",
	"irrigation.open_end": "Fine non precisa",
	"irrigation.logged": "Registrata anche da un'automazione",
	"irrigation.run_menu": "Opzioni per l'irrigazione del {when}",
	"irrigation.hide": "Rimuovi l'irrigazione dalla cronologia",
	"irrigation.hidden": "Irrigazione rimossa",
	"irrigation.recent_none": "Nessuna irrigazione negli ultimi 30 giorni",
	"irrigation.last": "Ultima {date} (irrigazione)",
	"irrigation.watered": "Annaffiata {age} (irrigazione)",
	"irrigation.empty": "Mostra nella cronologia delle cure quando è passata l'acqua. Smart Plants non accende né spegne nulla.",
	"irrigation.add": "Aggiungi irrigazione",
	"irrigation.add_another": "Aggiungi",
	"irrigation.entity": "Valvola o interruttore",
	"irrigation.choose_entity": "Scegli cosa apre l'acqua",
	"irrigation.no_entities": "Nessuna valvola o interruttore trovato",
	"irrigation.name": "Nome",
	"irrigation.plants_heading": "Irriga queste piante",
	"irrigation.no_plants_chosen": "nessuna pianta scelta",
	"irrigation.missing": "Questa valvola o questo interruttore non esiste più",
	"irrigation.running_since": "In corso da {when}",
	"irrigation.last_run": "Ultima {when}",
	"irrigation.last_run_time": "Ultima {when}, {time}",
	"irrigation.never": "Non ancora partita",
	"irrigation.no_runs": "Non è partita negli ultimi 7 giorni.",
	"irrigation.runs_one": "{count} ciclo negli ultimi 7 giorni",
	"irrigation.runs_other": "{count} cicli negli ultimi 7 giorni",
	"irrigation.on_days_one": "Attivo da {count} giorno. È l'interruttore dell'automazione?",
	"irrigation.on_days_other": "Attivo da {count} giorni. È l'interruttore dell'automazione?",
	"irrigation.on_hours_one": "Attivo da {count} ora. È l'interruttore dell'automazione?",
	"irrigation.on_hours_other": "Attivo da {count} ore. È l'interruttore dell'automazione?",
	"irrigation.logged_hint": "Un'automazione registra già un'annaffiatura per questi cicli ({plants}). Entrambe stanno poi su una riga. Togli quel passaggio dall'automazione, altrimenti \"Da annaffiare\" resta spento per 24 ore dopo ogni ciclo.",
	"irrigation.error_unsuitable": "Da questo non si capisce quando passa l'acqua. Scegli una valvola, un interruttore o un sensore di funzionamento.",
	"irrigation.error_gas_valve": "Questa valvola non è per l'acqua.",
	"irrigation.error_already_used": "È già usato da un'altra irrigazione.",
	"irrigation.saved": "Irrigazione salvata",
	"irrigation.removed": "Irrigazione rimossa",
	"irrigation.remove_confirm": "Rimuovere l'irrigazione \"{name}\"? I cicli finora restano nella cronologia delle cure.",
	"irrigation.unclear_heading": "Il terreno si è bagnato",
	"irrigation.unclear_lead": "Negli ultimi 7 giorni non è chiaro perché per queste piante. Che cos'era?"
}, Ne = [
	"en",
	"de",
	"it"
], Pe = {
	en: je,
	de: Ae,
	it: Me
};
function Fe(e, t = Ne) {
	let n = (e?.locale?.language || e?.language || "en").toLowerCase().split(/[-_]/)[0] ?? "en";
	return t.includes(n) ? n : "en";
}
function Ie(e) {
	if (!e) return;
	let t = e.replaceAll("_", "-");
	try {
		return Intl.getCanonicalLocales(t)[0];
	} catch {
		return;
	}
}
function Le(e, t) {
	switch (e?.number_format) {
		case "system": return {
			locales: void 0,
			grouping: !0
		};
		case "comma_decimal": return {
			locales: ["en-US", "en"],
			grouping: !0
		};
		case "decimal_comma": return {
			locales: [
				"de",
				"es",
				"it"
			],
			grouping: !0
		};
		case "space_comma": return {
			locales: [
				"fr",
				"sv",
				"cs"
			],
			grouping: !0
		};
		case "none": return {
			locales: t ? [t] : void 0,
			grouping: !1
		};
		default: return {
			locales: t ? [t] : void 0,
			grouping: !0
		};
	}
}
function Re(e) {
	if (e?.time_format === "12") return !0;
	if (e?.time_format === "24") return !1;
}
function ze(e, t, n) {
	return t ? e.replace(/\{(\w+)\}/g, (e, r) => {
		if (!Object.hasOwn(t, r)) return e;
		let i = t[r];
		return typeof i == "number" ? n(i) : i;
	}) : e;
}
var Be = /* @__PURE__ */ new Map();
function Ve(e, t = Pe) {
	let n = Fe(e, Object.keys(t)), r = e?.locale, i = e?.config?.unit_system?.temperature === "°F" ? "°F" : "°C", a = e?.config?.unit_system?.accumulated_precipitation === "in" ? "in" : "mm", o = t === Pe ? JSON.stringify([
		i,
		a,
		n,
		e?.language,
		r?.language,
		r?.number_format,
		r?.time_format,
		r?.date_format
	]) : null, s = o ? Be.get(o) : void 0;
	if (s) return s;
	let c = Ie(r?.language || e?.language) ?? n, { locales: l, grouping: u } = Le(r, c), d = u ? "min2" : !1, f = r?.date_format === "system" ? void 0 : [c], p = /* @__PURE__ */ new Map(), m = (e, t = {}) => {
		let n = JSON.stringify(t), r = p.get(n);
		return r || (r = new Intl.NumberFormat(l, {
			maximumFractionDigits: 2,
			useGrouping: d,
			...t
		}), p.set(n, r)), r.format(e);
	}, h = t[n] ?? t.en, g = t.en, _ = (e, t) => ze(h[e] ?? g[e] ?? e, t, (e) => m(e)), ee = new Intl.PluralRules(n), v = new Intl.PluralRules("en"), y = (e, t, n, r) => {
		let i = {
			...r,
			count: e
		}, a = ee.select(e), o = n.endsWith("_other") ? n.slice(0, -6) : null, s = (o !== null && t === `${o}_one` ? h[`${o}_${a}`] : h[a === "one" ? t : n]) ?? h[n];
		return s === void 0 ? _(v.select(e) === "one" ? t : n, i) : ze(s, i, (e) => m(e));
	}, b = new Intl.DateTimeFormat(f, {
		dateStyle: "medium",
		timeZone: "UTC"
	}), x = {
		hour: "numeric",
		minute: "2-digit"
	}, S = Re(r);
	S !== void 0 && (x.hour12 = S);
	let C = new Intl.DateTimeFormat(f, {
		...x,
		year: "numeric",
		month: "short",
		day: "numeric",
		timeZone: "UTC"
	}), w = new Intl.DateTimeFormat(f, {
		...x,
		timeZone: "UTC"
	}), T = /* @__PURE__ */ new Map(), E = new Intl.DateTimeFormat(f, {
		...x,
		year: "numeric",
		month: "short",
		day: "numeric"
	}), te = {
		language: n,
		temperatureUnit: i,
		precipitationUnit: a,
		t: _,
		tn: y,
		number: m,
		percent: (e) => _("format.percent", { value: e }),
		date: (e) => {
			let t = /^(\d{4})-(\d\d)-(\d\d)$/.exec(e);
			return t ? b.format(Date.UTC(Number(t[1]), Number(t[2]) - 1, Number(t[3]))) : e;
		},
		recordedDateTime: (e) => {
			let t = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)(?::\d\d(?:\.\d+)?)?(Z|[+-]\d\d:\d\d)$/.exec(e);
			if (!t) return e;
			let n = Date.UTC(Number(t[1]), Number(t[2]) - 1, Number(t[3]), Number(t[4]), Number(t[5]));
			return _("format.recorded_date_time", {
				datetime: C.format(n),
				offset: t[6] === "Z" ? "+00:00" : t[6]
			});
		},
		recordedTime: (e) => {
			let t = /T(\d\d):(\d\d)/.exec(e);
			return t ? w.format(Date.UTC(1970, 0, 1, Number(t[1]), Number(t[2]))) : "";
		},
		calendar: (e, t) => {
			let n = /^(\d{4})-(\d\d)(?:-(\d\d))?$/.exec(e);
			if (!n) return e;
			let r = JSON.stringify(t), i = T.get(r);
			return i || (i = new Intl.DateTimeFormat(f, {
				...t,
				timeZone: "UTC"
			}), T.set(r, i)), i.format(Date.UTC(Number(n[1]), Number(n[2]) - 1, Number(n[3] ?? "1")));
		},
		dateTime: (e) => {
			let t = Date.parse(e);
			return Number.isFinite(t) ? E.format(t) : e;
		}
	};
	return o && Be.set(o, te), te;
}
var He = Ve();
// src/temperature.ts
function Ue(e, t, n) {
	if (n !== "°C" || e.temperatureUnit !== "°F") return t;
	let r = t * 9 / 5 + 32, i = Math.round(r);
	return Math.round((i - 32) * 50 / 9) / 10 === t ? i : Math.round(r * 10) / 10;
}
// src/status.ts
var z = {
	needs_water: {
		icon: "mdi:water-alert",
		color: "--warning-color",
		label: "plant_status.needs_water"
	},
	too_wet: {
		icon: "mdi:waves-arrow-up",
		color: "--info-color",
		label: "plant_status.too_wet"
	},
	problem: {
		icon: "mdi:alert-circle",
		color: "--error-color",
		label: "plant_status.problem"
	},
	stale: {
		icon: "mdi:clock-alert-outline",
		color: "--disabled-text-color",
		label: "plant_status.stale"
	},
	no_sensors: {
		icon: "mdi:sprout-outline",
		color: "--disabled-text-color",
		label: "plant_status.no_sensors"
	},
	healthy: {
		icon: "mdi:check-circle",
		color: "--success-color",
		label: "plant_status.healthy"
	},
	paused: {
		icon: "mdi:pause-circle-outline",
		color: "--disabled-text-color",
		label: "plant_status.paused"
	}
};
function We(e, t) {
	return e.t(z[t].label);
}
var Ge = [
	"moisture",
	"temperature",
	"humidity",
	"illuminance",
	"conductivity",
	"soil_temperature",
	"co2",
	"battery",
	"water_presence"
], B = {
	moisture: {
		icon: "mdi:water",
		label: "reading.moisture"
	},
	temperature: {
		icon: "mdi:thermometer",
		label: "reading.temperature"
	},
	humidity: {
		icon: "mdi:water-percent",
		label: "reading.humidity"
	},
	illuminance: {
		icon: "mdi:white-balance-sunny",
		label: "reading.illuminance"
	},
	conductivity: {
		icon: "mdi:flash",
		label: "reading.conductivity"
	},
	soil_temperature: {
		icon: "mdi:thermometer-lines",
		label: "reading.soil_temperature"
	},
	co2: {
		icon: "mdi:molecule-co2",
		label: "reading.co2"
	},
	water_presence: {
		icon: "mdi:water-check",
		label: "reading.water_presence"
	},
	battery: {
		icon: "mdi:battery",
		label: "reading.battery"
	}
};
function Ke(e) {
	return typeof e == "string" && Ge.includes(e);
}
function qe(e, t) {
	return e.t(B[t].label);
}
function V(e, t, n) {
	return n === "%" ? e.percent(t) : n === "°C" ? `${e.number(Ue(e, t, n))} ${e.temperatureUnit}` : n ? `${e.number(t)} ${n}` : e.number(t);
}
function Je(e, t, n, r) {
	if (!n) return "";
	let { min: i, max: a } = n;
	return t === "battery" && i !== null ? e.t("range.low_below", { value: V(e, i, r) }) : i !== null && a !== null ? e.t("range.between", {
		min: e.number(Ue(e, i, r)),
		max: V(e, a, r)
	}) : i === null ? a === null ? "" : e.t("range.at_most", { value: V(e, a, r) }) : e.t("range.at_least", { value: V(e, i, r) });
}
var Ye = [
	["second", 60],
	["minute", 60],
	["hour", 24],
	["day", 7],
	["week", 4.34524],
	["month", 12],
	["year", 1e400]
];
function H(e, t, n = Date.now()) {
	let r = Date.parse(t);
	if (!Number.isFinite(r)) return t;
	let i = new Intl.RelativeTimeFormat(e.language, { numeric: "auto" }), a = (r - n) / 1e3;
	for (let [e, t] of Ye) {
		if (Math.abs(a) < t) return i.format(Math.round(a), e);
		a /= t;
	}
	return t;
}
// src/components/shared-styles.ts
var U = o`
  :host {
    --sp-success: var(--success-color, #4caf50);
    --sp-warning: var(--warning-color, #ff9800);
    --sp-info: var(--info-color, #039be5);
    --sp-error: var(--error-color, #db4437);
    --sp-disabled: var(--disabled-text-color, #bdbdbd);
    --sp-text: var(--primary-text-color, #212121);
    --sp-text-secondary: var(--secondary-text-color, #727272);
    --sp-primary: var(--primary-color, #009ac7);
    --sp-card: var(--card-background-color, #fff);
    /* Care reminders have their own colour, apart from the watering palette. */
    --sp-care: var(--purple-color, #8f5bd1);
  }

  /* Home Assistant's icon lays its SVG out inline, so the line box makes the
     element a few pixels taller than the icon and the glyph sits low. As a
     flex container it is exactly the size of the icon. */
  ha-icon { display: inline-flex; }
`, Xe = o`
  .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
`;
function Ze(e) {
	switch (e) {
		case "--success-color": return "var(--sp-success)";
		case "--warning-color": return "var(--sp-warning)";
		case "--info-color": return "var(--sp-info)";
		case "--error-color": return "var(--sp-error)";
		default: return "var(--sp-disabled)";
	}
}
o`
  .sk { display: block; background: color-mix(in srgb, var(--primary-text-color, #212121) 8%, transparent); border-radius: 6px;
    animation: sp-pulse 1.4s ease-in-out infinite alternate; }
  .sk.line { height: 12px; }
  .sk.round { border-radius: 50%; }
  @keyframes sp-pulse { from { opacity: 1; } to { opacity: .55; } }
  @media (prefers-reduced-motion: reduce) { .sk { animation: none; } }
`, o`
  /* A native checkbox drawn like Home Assistant's own switch: a track with a
     thumb that slides to the end when on. It uses the same theme colours, so
     it follows light and dark themes. The input stays native so its label,
     description, Space key and focus ring work as for any checkbox. */
  input.switch {
    --track: var(--ha-switch-background-color, var(--ha-color-fill-disabled-quiet-resting, var(--secondary-background-color, #f3f3f3)));
    --edge: var(--ha-switch-border-color, var(--ha-color-border-neutral-normal, #989898));
    --thumb: var(--ha-switch-thumb-background-color, var(--ha-color-on-neutral-normal, #5e5e5e));
    appearance: none; -webkit-appearance: none; box-sizing: border-box; flex: none;
    width: 48px; height: 24px; min-height: 24px; margin: 0; border: 1px solid var(--edge); border-radius: 12px; cursor: pointer;
    background: radial-gradient(circle closest-side, var(--thumb) 8.5px, transparent 9px) no-repeat 0 50% / 22px 22px, var(--track);
    transition: background-position 150ms ease, background-color 150ms ease, border-color 150ms ease;
  }
  input.switch:checked {
    --track: var(--ha-switch-checked-background-color, var(--ha-color-fill-primary-normal-resting, #dff3fc));
    --edge: var(--ha-switch-checked-border-color, var(--ha-color-border-primary-loud, var(--primary-color, #009ac7)));
    --thumb: var(--ha-switch-checked-thumb-background-color, var(--ha-color-on-primary-normal, var(--primary-color, #009ac7)));
    background-position: 100% 50%, 0 0;
  }
  input.switch:dir(rtl) { background-position: 100% 50%, 0 0; }
  input.switch:checked:dir(rtl) { background-position: 0 50%, 0 0; }
  input.switch:disabled { opacity: var(--ha-switch-disabled-opacity, 0.3); cursor: not-allowed; }
  @media (prefers-reduced-motion: reduce) { input.switch { transition: none; } }
  @media (forced-colors: active) {
    input.switch { forced-color-adjust: none; --track: Canvas; --edge: CanvasText; --thumb: CanvasText; }
    input.switch:checked { --edge: Highlight; --thumb: Highlight; }
    input.switch:disabled { --edge: GrayText; --thumb: GrayText; opacity: 1; }
  }
`;
// \0@oxc-project+runtime@0.160.0/helpers/esm/decorate.js
function W(e, t, n, r) {
	var i = arguments.length, a = i < 3 ? t : r === null ? r = Object.getOwnPropertyDescriptor(t, n) : r, o;
	if (typeof Reflect == "object" && typeof Reflect.decorate == "function") a = Reflect.decorate(e, t, n, r);
	else for (var s = e.length - 1; s >= 0; s--) (o = e[s]) && (a = (i < 3 ? o(a) : i > 3 ? o(t, n, a) : o(t, n)) || a);
	return i > 3 && a && Object.defineProperty(t, n, a), a;
}
// src/components/sp-moisture-bar.ts
var Qe, $e = (e) => Math.min(100, Math.max(0, e)), G = class extends L {
	constructor(...e) {
		super(...e), this.value = null, this.range = null, this.state = "ok", this.lastReported = null, this.checkedFrom = null, this.now = void 0, this.l = He;
	}
	willUpdate() {
		this.toggleAttribute("dimmed", this.state === "stale" || this.state === "unavailable");
	}
	_hasRange() {
		return this.range?.min !== null && this.range?.min !== void 0 && this.range.max !== null && this.range.max !== void 0;
	}
	render() {
		let e = this.l, t = this.range, n = this.value, r = Je(e, "moisture", t, "%"), i = n === null ? "—" : V(e, n, "%"), a = n === null ? e.t("moisture_bar.label_no_value") : r ? e.t("moisture_bar.label", {
			value: i,
			range: r
		}) : e.t("moisture_bar.label_no_range", { value: i }), o = this._hasRange(), s = o ? $e(t.min) : 0, c = o ? $e(t.max) : 0, l = t?.target ?? null, u = this.state === "stale" && this.lastReported;
		return M`
      <div class="top"><span class="name"><ha-icon aria-hidden="true" .icon=${B.moisture.icon}></ha-icon>${qe(e, "moisture")}</span>
        <span class="value ${this.state}" aria-hidden="true">${i}</span></div>
      <div class="track" role="img" aria-label=${a}>
        ${o ? M`<div class="band" style="left:${s}%;width:${Math.max(0, c - s)}%"></div>` : P}
        ${l === null ? P : M`<div class="tick" style="left:${$e(l)}%"></div>`}
        ${n === null ? P : M`<div class="dot ${this.checkedFrom ? "resting" : this.state}" style="left:${Math.min(98, Math.max(2, n))}%"></div>`}
      </div>
      <div class="scale" aria-hidden="true"><span class="end">${e.t("moisture_bar.dry")}</span>${r ? M`<span>${e.t("moisture_bar.target", { range: r })}</span>` : P}<span class="end">${e.t("moisture_bar.wet")}</span></div>
      ${u ? M`<div class="age"><ha-icon aria-hidden="true" icon="mdi:clock-outline"></ha-icon>${e.t("moisture_bar.last_update", { age: H(e, this.lastReported, this.now) })}</div>` : this.checkedFrom ? M`<div class="age"><ha-icon aria-hidden="true" icon="mdi:clock-outline"></ha-icon>${e.t("watering_rest.checked_from", { when: this.checkedFrom })}</div>` : P}`;
	}
};
Qe = G, Qe.styles = [U, o`
    :host { display: block; font-size: 13px; color: var(--sp-text); }
    .top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; column-gap: 8px; }
    .name { display: inline-flex; align-items: center; gap: 4px; color: var(--sp-text-secondary); }
    .name ha-icon { --mdc-icon-size: 16px; }
    .value { font-size: 18px; font-weight: 500; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .value.low { color: color-mix(in srgb, var(--sp-warning) 50%, var(--sp-text)); }
    .value.high { color: color-mix(in srgb, var(--sp-info) 50%, var(--sp-text)); }
    .value.stale, .value.unavailable { color: var(--sp-text-secondary); }
    .track { position: relative; height: 8px; margin-top: 6px; border-radius: 4px; background: color-mix(in srgb, var(--sp-text) 8%, transparent); }
    .band { position: absolute; top: 0; bottom: 0; border-radius: 4px; background: color-mix(in srgb, var(--sp-success) 30%, transparent); }
    .tick { position: absolute; top: -2px; bottom: -2px; width: 2px; margin-left: -1px; border-radius: 1px; background: color-mix(in srgb, var(--sp-success) 60%, var(--sp-text)); }
    .dot { position: absolute; top: 50%; width: 14px; height: 14px; border-radius: 50%; transform: translate(-50%, -50%); border: 2px solid var(--sp-card); box-shadow: 0 0 0 1px color-mix(in srgb, var(--sp-text) 20%, transparent); background: var(--sp-success); }
    .dot.low { background: var(--sp-warning); }
    .dot.high { background: var(--sp-info); }
    .dot.stale, .dot.unavailable { background: var(--sp-disabled); }
    .dot.resting { background: var(--sp-text-secondary); }
    :host([dimmed]) .band, :host([dimmed]) .tick { opacity: .5; }
    .scale { display: flex; justify-content: space-between; gap: 8px; margin-top: 3px; font-size: 11px; color: var(--sp-text-secondary); font-variant-numeric: tabular-nums; }
    /* In a narrow dashboard card only the target fits under the bar. The bar's
       label names the whole range for screen readers. */
    @container (max-width: 200px) {
      .scale { justify-content: center; }
      .scale .end { display: none; }
      .scale span { white-space: nowrap; }
    }
    .age { display: flex; align-items: center; gap: 4px; margin-top: 4px; font-size: 12px; color: var(--sp-text-secondary); }
    .age ha-icon { --mdc-icon-size: 15px; }
  `], W([R({ type: Number })], G.prototype, "value", void 0), W([R({ attribute: !1 })], G.prototype, "range", void 0), W([R({ reflect: !0 })], G.prototype, "state", void 0), W([R({ attribute: !1 })], G.prototype, "lastReported", void 0), W([R({ attribute: !1 })], G.prototype, "checkedFrom", void 0), W([R({ attribute: !1 })], G.prototype, "now", void 0), W([R({ attribute: !1 })], G.prototype, "l", void 0), customElements.get("sp-moisture-bar") || customElements.define("sp-moisture-bar", G);
function et() {
	return typeof window.matchMedia == "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function tt(e, t = 180) {
	e && typeof e.animate == "function" && !et() && e.animate([{ opacity: 0 }, { opacity: 1 }], {
		duration: t,
		easing: "ease-out"
	});
}
// src/components/sp-plant-avatar.ts
var nt, rt = /* @__PURE__ */ new Set(), it = o`
  :host { --sp-avatar-size: 56px; --sp-avatar-radius: 12px; display: inline-block; flex: none; width: var(--sp-avatar-size); height: var(--sp-avatar-size); max-width: 100%; }
  :host([size="large"]) { --sp-avatar-size: 132px; --sp-avatar-radius: 16px; }
  @media (max-width: 600px) { :host([size="large"]) { --sp-avatar-size: 76px; --sp-avatar-radius: 12px; } }
  .tile { width: 100%; height: 100%; border-radius: var(--sp-avatar-radius); overflow: hidden; display: grid; place-items: center;
    background-color: color-mix(in srgb, var(--sp-primary) 12%, transparent); color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); }
  img { width: 100%; height: 100%; object-fit: cover; display: block; }
  ha-icon { --mdc-icon-size: calc(var(--sp-avatar-size) * .54); }
`, K = class extends L {
	constructor(...e) {
		super(...e), this.src = null, this.name = "", this.size = "small", this.l = He;
	}
	render() {
		return M`<div class="tile" part="tile">${this.src ? M`<img src=${this.src} alt=${this.l.t("photo.alt", { name: this.name })} @load=${(e) => this._loaded(e.currentTarget)} @error=${() => this.dispatchEvent(new CustomEvent("photo-error", {
			bubbles: !0,
			composed: !0
		}))}>` : M`<ha-icon aria-hidden="true" icon="mdi:sprout"></ha-icon>`}</div>`;
	}
	_loaded(e) {
		let t = e.getAttribute("src");
		t && !rt.has(t) && (rt.add(t), tt(e, 150));
	}
};
nt = K, nt.styles = [U, it], W([R({ attribute: !1 })], K.prototype, "src", void 0), W([R()], K.prototype, "name", void 0), W([R({ reflect: !0 })], K.prototype, "size", void 0), W([R({ attribute: !1 })], K.prototype, "l", void 0), customElements.get("sp-plant-avatar") || customElements.define("sp-plant-avatar", K);
// src/components/sp-reading-chip.ts
var at, q = class extends L {
	constructor(...e) {
		super(...e), this.role = "temperature", this.value = null, this.unit = "", this.state = "ok", this.range = null, this.l = He;
	}
	render() {
		let e = this.l, t = B[this.role] ?? B.temperature, n = qe(e, this.role in B ? this.role : "temperature"), r = Je(e, this.role, this.range, this.unit), i = (this.state === "low" || this.state === "high") && r;
		return M`<span class="chip" part="chip" title=${r ? `${n}: ${r}` : n}>
      <ha-icon aria-hidden="true" .icon=${t.icon}></ha-icon><span class="sr-only">${n}</span>
      ${this.waterState ? e.t(`water.${this.waterState}`) : this.value === null ? e.t("reading.no_value") : V(e, this.value, this.unit)}
      ${i ? M`<span class="sr-only">, ${e.t("reading.outside_target", { range: r })}</span>` : P}
      ${this.state === "stale" ? M`<span class="sr-only">, ${e.t("reading.not_updating")}</span>` : P}
    </span>`;
	}
};
at = q, at.styles = [
	U,
	Xe,
	o`
    :host { display: inline-flex; }
    .chip {
      display: inline-flex; align-items: center; gap: 4px; min-height: 28px; padding: 0 9px 0 6px; border-radius: 8px;
      font-size: 13px; font-variant-numeric: tabular-nums; color: var(--sp-text);
      background: color-mix(in srgb, var(--sp-text) 7%, transparent);
    }
    ha-icon { --mdc-icon-size: 17px; color: var(--sp-text-secondary); }
    :host([state="low"]) .chip, :host([state="high"]) .chip {
      background: color-mix(in srgb, var(--sp-error) 15%, transparent);
      color: color-mix(in srgb, var(--sp-error) 50%, var(--sp-text));
    }
    :host([state="low"]) ha-icon, :host([state="high"]) ha-icon { color: inherit; }
    :host([state="stale"]) .chip, :host([state="unavailable"]) .chip { opacity: .6; }
  `
], W([R()], q.prototype, "role", void 0), W([R({ type: Number })], q.prototype, "value", void 0), W([R({ attribute: !1 })], q.prototype, "waterState", void 0), W([R()], q.prototype, "unit", void 0), W([R({ reflect: !0 })], q.prototype, "state", void 0), W([R({ attribute: !1 })], q.prototype, "range", void 0), W([R({ attribute: !1 })], q.prototype, "l", void 0), customElements.get("sp-reading-chip") || customElements.define("sp-reading-chip", q);
// src/components/sp-snooze-chip.ts
var ot, st = class extends L {
	constructor(...e) {
		super(...e), this.label = "";
	}
	render() {
		return M`<span class="chip" part="chip"><ha-icon aria-hidden="true" icon="mdi:bell-sleep-outline"></ha-icon><span class="label">${this.label}</span></span>`;
	}
};
ot = st, ot.styles = [U, o`
    :host { display: inline-flex; max-width: 100%; }
    .chip {
      display: inline-flex; align-items: center; gap: 5px; min-height: 26px; max-width: 100%;
      padding: 2px 10px 2px 7px; border-radius: 13px; font-size: 13px; font-weight: 500; line-height: 1.3;
      background: color-mix(in srgb, var(--sp-text) 8%, transparent);
      color: color-mix(in srgb, var(--sp-text-secondary) 60%, var(--sp-text));
    }
    ha-icon { --mdc-icon-size: 17px; flex: none; }
    .label { overflow-wrap: anywhere; hyphens: auto; }
  `], W([R()], st.prototype, "label", void 0), customElements.get("sp-snooze-chip") || customElements.define("sp-snooze-chip", st);
// src/components/sp-status-chip.ts
var ct, J = class extends L {
	constructor(...e) {
		super(...e), this.status = "healthy", this.label = "", this.more = 0, this.l = He;
	}
	willUpdate() {
		let e = z[this.status]?.color ?? "--disabled-text-color";
		this.toggleAttribute("muted", e === "--disabled-text-color"), this.style.setProperty("--sp-status", Ze(e));
	}
	render() {
		let e = z[this.status] ?? z.healthy, t = this.label || We(this.l, this.status in z ? this.status : "healthy");
		return M`<span class="chip" part="chip"><ha-icon aria-hidden="true" .icon=${e.icon}></ha-icon><span class="label">${t}</span>${this.more > 0 ? M`<span aria-hidden="true">${this.l.t("plant_status.more", { count: this.more })}</span><span class="sr-only">${this.l.t("plant_status.more_label", { count: this.more })}</span>` : P}</span>`;
	}
};
ct = J, ct.styles = [
	U,
	Xe,
	o`
    :host { display: inline-flex; max-width: 100%; }
    .chip {
      display: inline-flex; align-items: center; gap: 5px; min-height: 26px; max-width: 100%;
      padding: 2px 10px 2px 7px; border-radius: 13px; font-size: 13px; font-weight: 500; line-height: 1.3;
      background: color-mix(in srgb, var(--sp-status) 16%, transparent);
      color: color-mix(in srgb, var(--sp-status) 50%, var(--sp-text));
    }
    :host([muted]) .chip { color: color-mix(in srgb, var(--sp-status) 35%, var(--sp-text)); }
    ha-icon { --mdc-icon-size: 17px; flex: none; }
    .label { overflow-wrap: anywhere; hyphens: auto; }
  `
], W([R({ reflect: !0 })], J.prototype, "status", void 0), W([R()], J.prototype, "label", void 0), W([R({ type: Number })], J.prototype, "more", void 0), W([R({ attribute: !1 })], J.prototype, "l", void 0), customElements.get("sp-status-chip") || customElements.define("sp-status-chip", J);
// src/components/sp-winter-icon.ts
var lt, ut = class extends L {
	constructor(...e) {
		super(...e), this.label = "";
	}
	render() {
		return M`<span class="icon" part="icon" role="img" aria-label=${this.label} title=${this.label}><ha-icon aria-hidden="true" icon="mdi:snowflake"></ha-icon></span>`;
	}
};
lt = ut, lt.styles = [U, o`
    :host { display: inline-flex; }
    .icon {
      display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 13px;
      background: color-mix(in srgb, var(--sp-info) 14%, transparent); color: var(--sp-info);
    }
    ha-icon { --mdc-icon-size: 17px; }
  `], W([R()], ut.prototype, "label", void 0), customElements.get("sp-winter-icon") || customElements.define("sp-winter-icon", ut);
// src/overview-model.ts
var dt = {
	unexpected_wet: "problem_kind.unexpected_wet",
	unexpected_dry: "problem_kind.unexpected_dry",
	too_cold: "problem_kind.too_cold",
	too_hot: "problem_kind.too_hot",
	too_dry: "problem_kind.too_dry",
	too_humid: "problem_kind.too_humid",
	low_light: "problem_kind.low_light",
	low_conductivity: "problem_kind.low_conductivity",
	high_conductivity: "problem_kind.high_conductivity",
	high_co2: "problem_kind.high_co2",
	battery_low: "problem_kind.battery_low"
}, ft = {
	too_cold: "problem_kind.soil_too_cold",
	too_hot: "problem_kind.soil_too_hot"
};
function pt(e, t) {
	let n = t.problems[0], r = t.status === "healthy" || t.status === "paused" ? 0 : Math.max(0, t.problems.length - 1);
	if (t.status === "problem" && n) {
		let t = (n.role === "soil_temperature" ? ft[n.kind] : void 0) ?? dt[n.kind];
		return {
			label: t ? e.t(t) : We(e, "problem"),
			more: r
		};
	}
	return t.status === "stale" && n?.kind === "no_main_sensor" ? {
		label: e.t("plant_status.no_main_sensor"),
		more: r
	} : {
		label: We(e, t.status),
		more: r
	};
}
function mt(e, t) {
	return t?.water_state ? e.t(`water.${t.water_state}`) : t && t.value !== null ? V(e, t.value, t.unit) : null;
}
function ht(e, t, n, r) {
	let i = Ke(n.role) ? n.role : null, a = i ? t.roles[i] : void 0, o = i ? qe(e, i) : n.role, s = mt(e, a), c = (t) => t == null || !a ? null : V(e, t, a.unit), l = (t) => {
		let n = a?.range[t];
		if (!a || a.value === null || !s || n == null || (t === "min" ? a.value < n : a.value > n) && s !== c(n)) return null;
		let r = c(a.clear[t]);
		return r ? e.t("reason.turns_off_at", {
			role: o,
			value: s,
			limit: r
		}) : e.t("reason.outside_target", { role: o });
	};
	switch (n.kind) {
		case "unexpected_dry":
		case "unexpected_wet": return e.t(`problem_kind.${n.kind}`);
		case "stale": return a?.last_reported ? e.t("reason.stale", {
			role: o,
			age: H(e, a.last_reported, r)
		}) : e.t("reason.not_reporting", { role: o });
		case "unavailable": return e.t("reason.not_reporting", { role: o });
		case "no_main_sensor": return e.t("reason.no_main_sensor", { role: o });
		case "no_sensors": return e.t("reason.no_sensors");
		case "low_light": {
			let t = c(a?.range.min);
			return l("min") ?? (s && t ? e.t("reason.low_light", {
				value: s,
				limit: t
			}) : e.t("problem_kind.low_light"));
		}
		case "battery_low": return s ? e.t("reason.battery_low", { value: s }) : e.t("problem_kind.battery_low");
	}
	let u = [
		"needs_water",
		"too_cold",
		"too_dry",
		"low_conductivity"
	].includes(n.kind) ? "low" : [
		"too_wet",
		"too_hot",
		"too_humid",
		"high_conductivity",
		"high_co2"
	].includes(n.kind) ? "high" : null;
	if (u === "low") {
		let t = c(a?.range.min);
		if (s && t) return l("min") ?? e.t("reason.below_min", {
			role: o,
			value: s,
			limit: t
		});
	}
	if (u === "high") {
		let t = c(a?.range.max);
		if (s && t) return l("max") ?? e.t("reason.above_max", {
			role: o,
			value: s,
			limit: t
		});
	}
	return e.t("reason.outside_target", { role: o });
}
function gt(e, t, n) {
	return t.status === "healthy" || t.status === "paused" || t.status === "no_sensors" ? "" : t.problems.slice(0, 2).map((r) => ht(e, t, r, n)).join(" · ");
}
function _t(e, t, n = Date.now(), r = !1) {
	if (r && t) return e.t("irrigation.watered", { age: H(e, t, n) });
	if (!t) return e.t("card.never_watered");
	let i = Date.parse(t);
	return Number.isFinite(i) && Math.abs(n - i) < 6e4 ? e.t("card.watered_just_now") : e.t("card.watered", { age: H(e, t, n) });
}
function vt(e) {
	return Object.keys(B).filter((t) => t !== "moisture" && e.roles[t]).map((t) => [t, e.roles[t]]);
}
function yt(e, t) {
	let n = Date.parse(e);
	if (!Number.isFinite(n)) return null;
	let r;
	try {
		r = new Intl.DateTimeFormat("en-CA", {
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
			...t ? { timeZone: t } : {}
		});
	} catch {
		r = new Intl.DateTimeFormat("en-CA", {
			year: "numeric",
			month: "2-digit",
			day: "2-digit"
		});
	}
	let i = Object.fromEntries(r.formatToParts(n).map((e) => [e.type, e.value]));
	return `${i.year}-${i.month}-${i.day}`;
}
// src/snooze.ts
var bt = /^(\d{4})-(\d\d)-(\d\d)$/;
function xt(e, t) {
	let n = {
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		hourCycle: "h23"
	}, r;
	try {
		r = new Intl.DateTimeFormat("en-CA", {
			...n,
			...t ? { timeZone: t } : {}
		});
	} catch {
		r = new Intl.DateTimeFormat("en-CA", n);
	}
	return Object.fromEntries(r.formatToParts(e).filter((e) => e.type !== "literal").map((e) => [e.type, Number(e.value)]));
}
function St(e, t = Date.now()) {
	if (!e) return null;
	let n = Date.parse(e);
	return Number.isFinite(n) && n > t ? e : null;
}
function Ct(e, t) {
	let n = Date.parse(e);
	if (!Number.isFinite(n)) return null;
	let r = xt(n - 1e3, t);
	return `${String(r.year).padStart(4, "0")}-${String(r.month).padStart(2, "0")}-${String(r.day).padStart(2, "0")}`;
}
function wt(e, t, n) {
	let r = bt.exec(t);
	if (!r) return t;
	let i = t.slice(0, 4) === n.slice(0, 4);
	return new Intl.DateTimeFormat(e.language, {
		weekday: "short",
		month: "short",
		day: "numeric",
		...i ? {} : { year: "numeric" },
		timeZone: "UTC"
	}).format(Date.UTC(Number(r[1]), Number(r[2]) - 1, Number(r[3])));
}
function Tt(e, t, n, r, i = Date.now()) {
	let a = St(t, i), o = a ? Ct(a, r) : null;
	return o ? e.t("snooze.chip", { date: wt(e, o, n).replace(/\s/g, "\xA0") }) : null;
}
// src/watering-rest.ts
function Et(e, t) {
	let n = {
		hour: "2-digit",
		minute: "2-digit",
		hourCycle: "h23"
	}, r;
	try {
		r = new Intl.DateTimeFormat("en-GB", {
			...n,
			...t ? { timeZone: t } : {}
		});
	} catch {
		r = new Intl.DateTimeFormat("en-GB", n);
	}
	return r.format(e);
}
var Dt = ({ value: e, range: t }) => e !== null && (t.min !== null && e < t.min || t.max !== null && e > t.max);
function Ot(e) {
	let t = e?.roles.moisture;
	return !e || !t || t.state !== "ok" || !Dt(t) || e.status === "paused" ? null : (t.range.min !== null && t.value < t.range.min ? e.moisture_rest?.needs_water_until : e.moisture_rest?.too_wet_until) ?? null;
}
function kt(e, t, n, r = Date.now()) {
	let i = Date.parse(Ot(t) ?? "");
	if (!Number.isFinite(i) || i <= r) return null;
	let a = yt(new Date(r).toISOString(), n), o = yt(new Date(i).toISOString(), n), s = Math.round((Date.parse(o) - Date.parse(a)) / 864e5);
	return `${s <= 1 ? new Intl.RelativeTimeFormat(e.language, { numeric: "auto" }).format(s, "day") : e.calendar(o, { weekday: "long" })} ${e.recordedTime(`T${Et(i, n)}`)}`;
}
// src/photo-retry.ts
var At = 3e4;
function jt(e, t = Date.now()) {
	return e >= 5 ? null : t + At * 2 ** (e - 1);
}
// src/card/plant-state.ts
var Y = "smart_plants", X = [
	{
		role: "temperature",
		sensor: "temperature_stress",
		kinds: {
			cold_stress: "too_cold",
			hot_stress: "too_hot"
		}
	},
	{
		role: "humidity",
		sensor: "humidity_stress",
		kinds: {
			dry_stress: "too_dry",
			damp_stress: "too_humid"
		}
	},
	{
		role: "illuminance",
		sensor: "low_light",
		kinds: { low_light: "low_light" }
	},
	{
		role: "conductivity",
		sensor: "conductivity_stress",
		kinds: {
			low_conductivity_stress: "low_conductivity",
			high_conductivity_stress: "high_conductivity"
		}
	},
	{
		role: "soil_temperature",
		sensor: "soil_temperature_stress",
		kinds: {
			cold_stress: "too_cold",
			hot_stress: "too_hot"
		}
	},
	{
		role: "co2",
		sensor: "co2_stress",
		kinds: { co2_stress: "high_co2" }
	},
	{
		role: "battery",
		sensor: "low_battery",
		kinds: { low_battery: "battery_low" }
	}
], Mt = "stress", Nt = /* @__PURE__ */ new Set([
	"needs_water",
	"too_cold",
	"too_dry",
	"low_light",
	"low_conductivity",
	"battery_low"
]), Pt = {
	temperature: {
		range: ["cold_threshold_celsius", "hot_threshold_celsius"],
		clear: ["cold_clear_celsius", "hot_clear_celsius"]
	},
	humidity: {
		range: ["dry_threshold_percent", "damp_threshold_percent"],
		clear: ["dry_clear_percent", "damp_clear_percent"]
	},
	illuminance: {
		range: ["target_lux", null],
		clear: ["clear_lux", null]
	},
	conductivity: {
		range: ["low_threshold_micro_siemens_per_cm", "high_threshold_micro_siemens_per_cm"],
		clear: ["low_clear_micro_siemens_per_cm", "high_clear_micro_siemens_per_cm"]
	},
	soil_temperature: {
		range: ["cold_threshold_celsius", "hot_threshold_celsius"],
		clear: ["cold_clear_celsius", "hot_clear_celsius"]
	},
	co2: {
		range: [null, "threshold_ppm"],
		clear: [null, "clear_ppm"]
	},
	battery: {
		range: ["threshold_percent", null],
		clear: ["clear_percent", null]
	}
}, Z = /* @__PURE__ */ new Set(["unavailable", "unknown"]), Ft = /* @__PURE__ */ new Set(["on", "off"]), Q = (e) => typeof e == "number" && Number.isFinite(e) ? e : null, It = (e) => {
	if (Z.has(e)) return null;
	let t = Number(e);
	return e.trim() !== "" && Number.isFinite(t) ? t : null;
}, Lt = (e) => e ? It(e.state) : null;
function Rt(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let r of Object.values(e.entities ?? {})) {
		if (!r || r.device_id !== t || r.platform !== "smart_plants" || !r.translation_key) continue;
		let e = r.entity_id.split(".")[0];
		n.set(`${e}.${r.translation_key}`, r.entity_id);
	}
	return n;
}
function zt(e) {
	return e?.identifiers?.find(([e]) => e === "smart_plants")?.[1] ?? null;
}
function Bt(e) {
	return Object.values(e.devices ?? {}).filter((e) => !!e && zt(e) !== null).sort((e, t) => Vt(e).localeCompare(Vt(t), void 0, { sensitivity: "base" }));
}
var Vt = (e) => e.name_by_user || e.name || "";
function Ht(e) {
	if (e.allUnavailable) return {
		status: "paused",
		problems: []
	};
	let t = [], n = e.needs_water === "on" ? "needs_water" : e.too_wet === "on" ? "too_wet" : null;
	n && t.push({
		role: "moisture",
		kind: n
	});
	let r = !1, i = /* @__PURE__ */ new Set();
	for (let n of X) {
		let a = Wt(e, n);
		a ? (t.push({
			role: n.role,
			kind: a
		}), r = !0) : a === void 0 && It(e.readings[n.role] ?? "") !== null && i.add(n.role);
	}
	let a = e.stress_problems?.water_presence;
	a && (t.push({
		role: "water_presence",
		kind: a
	}), r = !0);
	let o = e.moisture !== null && !Z.has(e.moisture), s = e.sensor_stale === "on", c = Ut(e), l = n !== null || Ft.has(e.needs_water ?? "") && Ft.has(e.too_wet ?? ""), u = c ? s ? "stale" : o && l ? null : "unavailable" : null;
	u && t.push({
		role: "moisture",
		kind: u
	});
	let d = Kt(e, i);
	t.push(...d);
	let f = !c && !e.readings.water_presence && !e.input_problems.water_presence && !a && !X.some(({ role: t }) => t !== "battery" && Gt(e, t));
	f && t.push({
		role: "moisture",
		kind: "no_sensors"
	});
	let p;
	return p = n || (r ? "problem" : u || d.length ? "stale" : f ? "no_sensors" : "healthy"), {
		status: p,
		problems: t
	};
}
function Ut(e) {
	return e.sources === null ? e.moisture !== null && !Z.has(e.moisture) || e.sensor_stale === "on" : e.sources > 0;
}
function Wt(e, t) {
	if (e.stress_problems) return e.stress_problems[t.role] ?? null;
	let n = e.stress[t.role];
	return n?.state === "on" ? t.kinds[n.reason ?? ""] ?? Mt : n?.state === "off" ? null : void 0;
}
function Gt(e, t) {
	return It(e.readings[t] ?? "") !== null || Ft.has(e.stress[t]?.state ?? "") || e.input_problems[t] !== void 0 || e.stress_problems?.[t] !== void 0;
}
function Kt(e, t) {
	let n = [];
	for (let { role: r } of X) {
		let i = e.input_problems[r];
		i === void 0 ? t.has(r) && n.push({
			role: r,
			kind: "unavailable"
		}) : n.push({
			role: r,
			kind: i === "stale" ? "stale" : "unavailable"
		});
	}
	let r = e.input_problems.water_presence;
	return r && n.push({
		role: "water_presence",
		kind: r
	}), n;
}
function qt(e, t) {
	let n = (n) => {
		let r = t.get(n);
		return r ? e.states[r] : void 0;
	}, r = {};
	for (let e of X) {
		let t = n(`binary_sensor.${e.sensor}`);
		t && (r[e.role] = {
			state: t.state,
			reason: typeof t.attributes.reason == "string" ? t.attributes.reason : null
		});
	}
	let i = n("binary_sensor.sensor_stale"), a = i && !Z.has(i.state) ? i.attributes : {}, o = {};
	(a.water_presence === "wet" || a.water_presence === "dry") && (o.water_presence = a.water_presence);
	for (let { role: e } of X) {
		let t = n(`sensor.${e}`);
		t && (o[e] = t.state);
	}
	let s = [...t.values()];
	return {
		allUnavailable: s.length > 0 && s.every((t) => {
			let n = e.states[t];
			return !n || n.state === "unavailable";
		}),
		moisture: n("sensor.moisture")?.state ?? null,
		needs_water: n("binary_sensor.needs_water")?.state ?? null,
		too_wet: n("binary_sensor.too_wet")?.state ?? null,
		sensor_stale: n("binary_sensor.sensor_stale")?.state ?? null,
		sources: Q(n("binary_sensor.sensor_stale")?.attributes.sources),
		stress: r,
		input_problems: Jt(a.input_problems) ?? {},
		stress_problems: Jt(a.stress_problems),
		readings: o
	};
}
function Jt(e) {
	if (typeof e != "object" || !e || Array.isArray(e)) return null;
	let t = {}, n = e.water_presence;
	typeof n == "string" && (t.water_presence = n);
	for (let { role: n } of X) {
		let r = e[n];
		typeof r == "string" && (t[n] = r);
	}
	return t;
}
var Yt = /* @__PURE__ */ new Set(["temperature", "soil_temperature"]), Xt = (e, t) => t === "°F" ? Math.round((e * 9 / 5 + 32) * 10) / 10 : t === "K" ? Math.round((e + 273.15) * 100) / 100 : e;
function Zt(e, t, n) {
	let r = Pt[e], i = (r) => {
		let i = r && t && !Z.has(t.state) ? Q(t.attributes[r]) : null;
		return i !== null && Yt.has(e) ? Xt(i, n) : i;
	};
	return {
		range: {
			min: i(r?.range[0] ?? null),
			target: null,
			max: i(r?.range[1] ?? null)
		},
		clear: {
			min: i(r?.clear[0] ?? null),
			max: i(r?.clear[1] ?? null)
		}
	};
}
function Qt(e, t, n) {
	return n ? "stale" : e === null ? "unavailable" : t ? Nt.has(t.kind) ? "low" : "high" : "ok";
}
function $t(e, t) {
	let n = e.devices?.[t], r = zt(n);
	if (!n || !r) return { kind: "missing" };
	let i = Rt(e, t), a = (t) => {
		let n = i.get(t);
		return n ? e.states[n] : void 0;
	}, o = qt(e, i), { status: s, problems: c } = Ht(o), l = s === "paused", u = {}, d = a("sensor.moisture"), f = Lt(d), p = o.sensor_stale === "on", m = Ut(o);
	if (!l && (f !== null || m)) {
		let e = d?.attributes ?? {}, t = Q(e.min_threshold_percent), n = Q(e.max_threshold_percent);
		u.moisture = {
			value: f,
			unit: "%",
			state: Qt(f, c.find((e) => e.role === "moisture" && (e.kind === "needs_water" || e.kind === "too_wet")), p),
			range: {
				min: t,
				target: Q(e.target_threshold_percent),
				max: n
			},
			clear: {
				min: t === null ? null : t + 2,
				max: n === null ? null : n - 2
			},
			last_reported: null,
			sources: []
		};
	}
	for (let e of Ge) {
		if (e === "moisture" || l) continue;
		let t = o.readings.water_presence;
		if (e === "water_presence" && (t === "wet" || t === "dry")) {
			u[e] = {
				value: null,
				unit: "",
				water_state: t,
				state: o.stress_problems?.water_presence ? "high" : "ok",
				range: {
					min: null,
					max: null
				},
				clear: {
					min: null,
					max: null
				},
				last_reported: null,
				sources: []
			};
			continue;
		}
		let n = a(`sensor.${e}`), r = Lt(n), i = c.find((t) => t.role === e), s = i?.kind === "stale" || i?.kind === "unavailable";
		if (r === null && !s) continue;
		let d = X.find((t) => t.role === e), f = typeof n?.attributes.unit_of_measurement == "string" ? n.attributes.unit_of_measurement : "", { range: p, clear: m } = Zt(e, d ? a(`binary_sensor.${d.sensor}`) : void 0, f);
		u[e] = {
			value: r,
			unit: f,
			state: Qt(r, s ? void 0 : i, i?.kind === "stale"),
			range: p,
			clear: m,
			last_reported: null,
			sources: []
		};
	}
	let h = a("binary_sensor.needs_water"), g = h && "last_watered" in h.attributes ? typeof h.attributes.last_watered == "string" ? h.attributes.last_watered : null : void 0, _ = (e) => {
		let t = a(`binary_sensor.${e}`)?.attributes.resting_until;
		return typeof t == "string" ? t : null;
	}, ee = [
		a("binary_sensor.sensor_stale"),
		h,
		...X.map((e) => a(`binary_sensor.${e.sensor}`))
	].find((e) => e && typeof e.attributes.snoozed_until == "string"), v = [
		a("binary_sensor.sensor_stale"),
		h,
		...X.map((e) => a(`binary_sensor.${e.sensor}`))
	].find((e) => e && typeof e.attributes.winter_values == "boolean"), y = v?.attributes.winter_reason, b = v ? {
		active: v.attributes.winter_values === !0,
		reason: y === "rest_period" || y === "dormant_storage" ? y : null,
		until: null,
		roles: []
	} : null, x = Ge.filter((e) => e !== "moisture").map((e) => i.get(`sensor.${e}`)).find((t) => t !== void 0 && Lt(e.states[t]) !== null), S = i.get("sensor.moisture") ?? null, C = a("binary_sensor.sensor_stale")?.attributes, w = C && "photo_id" in C ? typeof C.photo_id == "string" && C.photo_id ? C.photo_id : null : void 0, T = n.model?.trim(), E = {
		plant_id: r,
		revision: 0,
		lifecycle_state: l ? "disabled" : "active",
		status: s,
		problems: c,
		roles: u,
		last_watered_at: g ?? null,
		image: null,
		care: [],
		rest_period: null,
		resting: !1,
		snoozed_until: ee?.attributes.snoozed_until ?? null,
		winter: b,
		moisture_rest: {
			needs_water_until: _("needs_water"),
			too_wet_until: _("too_wet")
		}
	};
	return {
		kind: "plant",
		deviceId: t,
		plantId: r,
		name: Vt(n),
		area: n.area_id && e.areas?.[n.area_id]?.name || null,
		species: T && T !== "Plant" ? T : null,
		overview: E,
		careDue: !l && a("binary_sensor.care_due")?.state === "on",
		lastWatered: g,
		byIrrigation: h?.attributes.last_watered_by === "irrigation",
		moreInfoEntity: f !== null || !x ? S : x,
		photoId: w
	};
}
// src/card/plant-card.ts
var en, tn = "smart-plants-plant-card-content", nn = "/smart-plants";
function rn(e, t) {
	let n = e?.response?.events, r = Array.isArray(n) ? n.find((e) => e?.plant_id === t && e.kind === "watering") : void 0;
	return typeof r?.event_id == "string" ? r.event_id : null;
}
function an(e) {
	let t = -e.getTimezoneOffset(), n = (e) => String(Math.trunc(Math.abs(e))).padStart(2, "0");
	return `${new Date(e.getTime() + t * 6e4).toISOString().slice(0, 19)}${t < 0 ? "-" : "+"}${n(t / 60)}:${n(t % 60)}`;
}
var on = (e) => typeof e == "object" && e && typeof e.code == "string" ? e.code : null, sn = () => Ve({ language: document.documentElement.lang || "en" }), $ = class extends L {
	constructor(...e) {
		super(...e), this._config = null, this._busy = !1, this._photo = null, this._photoFor = null, this._photoRequest = 0, this._photoLoading = !1, this._photoAttempts = 0, this._photoRetryAt = null, this._wasConnected = !0, this._retired = null, this._retiredFor = null;
	}
	setConfig(e) {
		this._config = {
			show_readings: !0,
			show_watering: !0,
			...e
		};
	}
	connectedCallback() {
		super.connectedCallback(), this.hasUpdated && this._syncPhoto();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._clearPhoto();
	}
	updated() {
		this._syncPhoto();
	}
	get _l() {
		return Ve(this.hass ? {
			...this.hass,
			config: {}
		} : void 0);
	}
	get _timeZone() {
		return typeof this.hass?.config?.time_zone == "string" ? this.hass.config.time_zone : void 0;
	}
	get _admin() {
		return this.hass?.user?.is_admin === !0;
	}
	_plant() {
		return !this.hass || !this._config?.device_id ? null : $t(this.hass, this._config.device_id);
	}
	_syncPhoto() {
		let e = this._plant();
		this._syncRetired(e);
		let t = e?.kind === "plant" && this.isConnected ? e : null, n = e?.kind === "missing" && this.isConnected && this._retired?.deviceId === this._config?.device_id ? this._retired : null, r = t ?? (n ? {
			plantId: n.plantId,
			photoId: n.imageId
		} : null);
		if (r && r.photoId === void 0 && this._photoFor?.startsWith(`${r.plantId}/`)) return;
		let i = r?.photoId ? `${r.plantId}/${r.photoId}` : null, a = this.hass?.connected !== !1, o = a && !this._wasConnected;
		this._wasConnected = a, i === this._photoFor ? r?.photoId && this._retryPhoto(r.plantId, r.photoId, a, o) : (this._clearPhoto(), this._photoFor = i, r?.photoId && this.hass && this._fetchPhoto(r.plantId, r.photoId));
	}
	_retryPhoto(e, t, n, r) {
		this._photo || this._photoLoading || !n || (r && (this._photoRetryAt === null ? this._photoAttempts >= 5 && (this._photoAttempts = 0, this._photoRetryAt = 0) : this._photoRetryAt = 0), this._photoRetryAt === null || Date.now() < this._photoRetryAt || this._fetchPhoto(e, t));
	}
	_fetchPhoto(e, t) {
		let n = this.hass;
		if (!n) return;
		let r = ++this._photoRequest;
		this._photoLoading = !0, this._photoRetryAt = null, this._photoAttempts++;
		let i = `/api/${Y}/plants/${encodeURIComponent(e)}/image?v=${encodeURIComponent(t)}&size=thumb`;
		(n.fetchWithAuth ? n.fetchWithAuth(i) : fetch(i, { credentials: "same-origin" })).then(async (e) => {
			let t = e.ok ? await e.blob() : null;
			r === this._photoRequest && (this._photoLoading = !1, !t?.type.startsWith("image/") || !t.size ? this._photoFailed() : this._photo = URL.createObjectURL(t));
		}).catch(() => {
			r === this._photoRequest && (this._photoLoading = !1, this._photoFailed());
		});
	}
	_photoFailed() {
		this._photoRetryAt = jt(this._photoAttempts);
	}
	_syncRetired(e) {
		let t = e?.kind === "missing" ? this._config?.device_id ?? null : null;
		if (t === this._retiredFor) return;
		this._retiredFor = t, this._retired = null;
		let n = this.hass;
		t && n?.callWS && n.callWS({
			type: `${Y}/archive/card_info`,
			device_id: t
		}).then((e) => {
			this._retiredFor === t && typeof e?.plant_id == "string" && typeof e.name == "string" && (this._retired = {
				deviceId: t,
				plantId: e.plant_id,
				name: e.name,
				imageId: typeof e.image_id == "string" ? e.image_id : null
			});
		}).catch(() => void 0);
	}
	_dropPhoto() {
		this._photo && URL.revokeObjectURL(this._photo), this._photo = null, this._photoAttempts = 0, this._photoRetryAt = null;
	}
	_clearPhoto() {
		this._photoRequest++, this._photo && URL.revokeObjectURL(this._photo), this._photo = null, this._photoFor = null, this._photoLoading = !1, this._photoAttempts = 0, this._photoRetryAt = null;
	}
	_toast(e, t) {
		this.dispatchEvent(new CustomEvent("hass-notification", {
			bubbles: !0,
			composed: !0,
			detail: {
				message: e,
				duration: t ? 8e3 : 4e3,
				...t ? { action: t } : {}
			}
		}));
	}
	_navigate(e) {
		history.pushState(null, "", e), window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: !1 } }));
	}
	_open(e, t) {
		this._admin ? this._navigate(`${nn}/plant/${encodeURIComponent(e.plantId)}${t ? `/${t}` : ""}`) : e.moreInfoEntity && this.dispatchEvent(new CustomEvent("hass-more-info", {
			bubbles: !0,
			composed: !0,
			detail: { entityId: e.moreInfoEntity }
		}));
	}
	async _logWatering(e) {
		if (!this.hass || this._busy) return;
		let t = this.hass, n = this._l, r = an(/* @__PURE__ */ new Date());
		this._busy = !0;
		try {
			let i = {
				kind: "watering",
				occurred_at: r
			}, a = { device_id: e.deviceId }, o = this._admin && !!t.callWS, s = o ? await t.callService(Y, "log_care", i, a, !1, !0) : await t.callService(Y, "log_care", i, a, !1), c = o ? rn(s, e.plantId) : null, l = n.t("watering.logged", { name: e.name });
			c ? this._toast(l, {
				text: n.t("watering.undo"),
				action: () => void this._undo(e, c)
			}) : this._toast(l);
		} catch (t) {
			this._toast(on(t) === "unauthorized" ? n.t("plant_card.unauthorized") : n.t("plant_card.log_failed", { name: e.name }));
		} finally {
			this._busy = !1;
		}
	}
	async _undo(e, t) {
		let n = this.hass, r = this._l;
		if (n?.callWS) try {
			let i = await n.callWS({
				type: `${Y}/care/list`,
				plant_id: e.plantId
			}), a = i.events.find((e) => e.id === t);
			if (!a) throw Error("not found");
			let o = a.photos?.length ?? 0;
			if (o && !window.confirm(r.tn(o, "care_photos.undo_confirm_one", "care_photos.undo_confirm_other"))) return;
			await n.callWS({
				type: `${Y}/care/delete`,
				plant_id: e.plantId,
				expected_revision: i.revision,
				event_id: t
			}), this._toast(r.t("watering.removed", { name: e.name }));
		} catch {
			this._toast(r.t("plant_card.undo_failed", { name: e.name }));
		}
	}
	render() {
		if (!this._config || !this.hass) return P;
		let e = this._l;
		if (!this._config.device_id) return this._warning(e.t("plant_card.name"), e.t("plant_card.no_plant"));
		let t = this._plant(), n = this._retired?.deviceId === this._config.device_id ? this._retired : null;
		return t?.kind === "missing" && n ? M`<ha-card><div class="retired"><sp-plant-avatar .l=${e} .name=${n.name} .src=${this._photo} @photo-error=${() => this._dropPhoto()}></sp-plant-avatar>
        <div><strong>${n.name}</strong><p>${e.t("plant_card.retired_body", { name: n.name })}</p></div></div></ha-card>` : !t || t.kind === "missing" ? this._warning(e.t("plant_card.missing_title"), e.t("plant_card.missing_body")) : this._renderPlant(t, e);
	}
	_warning(e, t) {
		return M`<ha-card><div class="warning" role="alert"><ha-icon aria-hidden="true" icon="mdi:alert-outline"></ha-icon><div><strong>${e}</strong><p>${t}</p></div></div></ha-card>`;
	}
	_renderPlant(e, t) {
		let n = this._config, r = e.overview, i = r.status === "paused", a = pt(t, r), o = i ? t.t("plant_card.paused") : gt(t, r), s = Date.now(), c = this._timeZone, l = i ? null : Tt(t, r.snoozed_until, yt(new Date(s).toISOString(), c) ?? "", c, s), u = this._admin || e.moreInfoEntity !== null, d = t.t(this._admin ? "plant_card.open_label" : "plant_card.details_label", { name: e.name });
		return M`<ha-card>
      <div class="head"><sp-plant-avatar .src=${this._photo} .name=${e.name} .l=${t} @photo-error=${() => this._dropPhoto()}></sp-plant-avatar>
        <div class="title"><h2>${u ? M`<button type="button" class="name" title=${d} @click=${() => this._open(e)}>${e.name}</button>` : e.name}</h2>
          ${e.area || e.species ? M`<span class="sub" title=${[e.area, e.species].filter(Boolean).join(" · ")}>${e.area ? M`<ha-icon aria-hidden="true" icon="mdi:texture-box"></ha-icon>` : P}<span class="subtext">${e.area ?? P}${e.area && e.species ? " · " : ""}${e.species ? M`<i>${e.species}</i>` : P}</span></span>` : P}</div></div>
      <div class="status"><div class="chiprow"><sp-status-chip .status=${r.status} .label=${a.label} .more=${a.more} .l=${t}></sp-status-chip>${l ? M`<sp-snooze-chip .label=${l}></sp-snooze-chip>` : P}${!i && r.winter?.active ? M`<sp-winter-icon .label=${t.t("winter.icon_label")}></sp-winter-icon>` : P}</div>${o ? M`<span class="reason" title=${o}>${o}</span>` : P}</div>
      ${e.careDue ? M`<p class="care"><ha-icon aria-hidden="true" icon="mdi:calendar-check-outline"></ha-icon><span>${t.t("plant_card.care_due")}</span></p>` : P}
      ${n.show_readings === !1 ? P : this._renderReadings(e, t)}
      ${n.show_watering === !1 ? P : M`<div class="foot">${e.lastWatered === void 0 ? P : this._renderWatered(t, e.lastWatered, e.byIrrigation, s)}
        <button type="button" class="tonal" ?disabled=${i || this._busy} aria-label=${t.t("overview.log_watering_label", { name: e.name })} @click=${() => void this._logWatering(e)}><ha-icon aria-hidden="true" icon="mdi:water"></ha-icon>${t.t("card.log_watering")}</button></div>`}
    </ha-card>`;
	}
	_renderWatered(e, t, n, r) {
		let i = _t(e, t, r, n), a = t ? Date.parse(t) : NaN;
		if (!Number.isFinite(a)) return M`<span class="last"><ha-icon aria-hidden="true" icon="mdi:history"></ha-icon><span>${i}</span></span>`;
		let o = Math.abs(r - a) < 6e4 ? e.t("card.watered_short_just_now") : H(e, t, r);
		return M`<span class="last" title=${i}><ha-icon aria-hidden="true" icon="mdi:history"></ha-icon><span class="long">${i}</span><span class="short" aria-hidden="true">${o.charAt(0).toLocaleUpperCase(e.language) + o.slice(1)}</span></span>`;
	}
	_renderReadings(e, t) {
		let n = e.overview, r = n.roles.moisture, i = vt(n);
		return n.status === "no_sensors" && !i.length ? M`<div class="empty-box"><span>${t.t("card.no_sensors")}</span>${this._admin ? M`<button type="button" class="text-button" aria-label=${t.t("card.assign_label", { name: e.name })} @click=${() => this._open(e, "sensors")}>${t.t("card.assign")}</button>` : P}</div>` : !r && !i.length ? P : M`<div class="readings">
      ${r ? M`<sp-moisture-bar .value=${r.value} .range=${r.range} .state=${r.state} .checkedFrom=${kt(t, n, this._timeZone)} .l=${t}></sp-moisture-bar>` : P}
      ${i.length ? M`<div class="chips">${i.map(([e, n]) => M`<sp-reading-chip .role=${e} .waterState=${n.water_state} .value=${n.value} .unit=${n.unit} .state=${n.state} .range=${n.range} .l=${t}></sp-reading-chip>`)}</div>` : P}
    </div>`;
	}
};
en = $, en.styles = [U, o`
    :host { display: block; container-type: inline-size; }
    ha-card { display: flex; flex-direction: column; height: 100%; overflow: hidden; position: relative; color: var(--sp-text);
      background: var(--ha-card-background, var(--sp-card)); border-radius: var(--ha-card-border-radius, 12px);
      border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--divider-color, #e0e0e0)); box-shadow: var(--ha-card-box-shadow, none); }
    button { font: inherit; color: inherit; }
    :focus-visible { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
    ha-icon { flex: none; }
    .head { display: flex; gap: 12px; padding: 14px 14px 10px; align-items: flex-start; }
    .title { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
    h2 { margin: 0; font-size: 16px; font-weight: 500; line-height: 1.3; }
    .name { all: unset; cursor: pointer; overflow-wrap: anywhere; }
    .name:hover { text-decoration: underline; text-underline-offset: 3px; }
    .name:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: 2px; border-radius: 2px; }
    .sub { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; font-size: 13px; color: var(--sp-text-secondary); }
    .sub ha-icon { --mdc-icon-size: 16px; }
    .status { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 0 14px 10px; }
    .chiprow { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; max-width: 100%; }
    .reason { font-size: 13px; color: var(--sp-text-secondary); overflow-wrap: anywhere; hyphens: auto; }
    .care { display: flex; align-items: center; gap: 6px; margin: 0 14px 10px; font-size: 13px; color: color-mix(in srgb, var(--sp-care) 55%, var(--sp-text)); }
    .care ha-icon { --mdc-icon-size: 17px; }
    .readings { display: flex; flex-direction: column; gap: 10px; padding: 4px 14px 12px; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .empty-box { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 0 14px 12px; padding: 10px 12px;
      border: 1px dashed var(--divider-color, #e0e0e0); border-radius: 8px; font-size: 13px; color: var(--sp-text-secondary); }
    .text-button { border: 0; background: transparent; color: color-mix(in srgb, var(--sp-primary) 70%, var(--sp-text)); font-weight: 500; cursor: pointer; padding: 6px 10px; border-radius: 16px; }
    .text-button:hover { background: color-mix(in srgb, var(--sp-primary) 10%, transparent); }
    .foot { margin-top: auto; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 8px 6px 14px;
      border-top: 1px solid var(--divider-color, #e0e0e0); }
    .last { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--sp-text-secondary); min-width: 0; }
    .last ha-icon { --mdc-icon-size: 17px; }
    .last .short { display: none; }
    .tonal { display: inline-flex; align-items: center; gap: 6px; height: 36px; margin-left: auto; padding: 0 14px; border: 0; border-radius: 18px; cursor: pointer; font-size: 13px; font-weight: 500; white-space: nowrap;
      background: color-mix(in srgb, var(--sp-primary) 14%, transparent); color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); }
    .tonal ha-icon { --mdc-icon-size: 17px; }
    .tonal:disabled { opacity: .5; cursor: default; }
    .warning { display: flex; gap: 10px; padding: 14px; background: color-mix(in srgb, var(--sp-warning) 14%, var(--sp-card)); }
    .warning ha-icon { color: color-mix(in srgb, var(--sp-warning) 70%, var(--sp-text)); }
    .warning p { margin: 2px 0 0; font-size: 13px; }
    .retired { display: flex; gap: 12px; align-items: center; padding: 14px; }
    .retired p { margin: 2px 0 0; font-size: 13px; color: var(--secondary-text-color); }
    .warning strong { font-weight: 500; }
    /* A narrow card, such as half a section: area and species stay on one line,
       the reason takes at most two lines, and the last watering shows only the
       time. The button moves to its own row when the time doesn't fit beside it. */
    @container (max-width: 300px) {
      .sub { flex-wrap: nowrap; min-width: 0; }
      .subtext { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
      .reason { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; }
      .foot { flex-wrap: wrap; row-gap: 4px; padding: 6px 8px 8px 14px; }
      .last { white-space: nowrap; }
      .last .long { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
      .last .short { display: inline; overflow: hidden; text-overflow: ellipsis; }
    }
    /* Half of the narrowest section: a smaller photo leaves room for the name. */
    @container (max-width: 200px) {
      .head { gap: 10px; padding: 12px 12px 8px; }
      sp-plant-avatar { --sp-avatar-size: 40px; --sp-avatar-radius: 10px; }
      .status { padding: 0 12px 10px; }
      .care { margin: 0 12px 10px; }
      .readings { padding: 4px 12px 12px; }
      .empty-box { margin: 0 12px 12px; }
      .foot { padding: 6px 6px 8px 12px; }
      .warning { padding: 12px; }
    }
  `], W([R({ attribute: !1 })], $.prototype, "hass", void 0), W([ke()], $.prototype, "_config", void 0), W([ke()], $.prototype, "_busy", void 0), W([ke()], $.prototype, "_photo", void 0), W([ke()], $.prototype, "_retired", void 0), customElements.get("smart-plants-plant-card-content") || customElements.define(tn, $);
function cn() {
	let e = sn(), t = {
		device_id: "plant_card.editor_plant",
		show_readings: "plant_card.editor_show_readings",
		show_watering: "plant_card.editor_show_watering"
	}, n = {
		show_readings: "plant_card.editor_show_readings_help",
		show_watering: "plant_card.editor_show_watering_help"
	};
	return {
		schema: [
			{
				name: "device_id",
				required: !0,
				selector: { device: { filter: { integration: Y } } }
			},
			{
				name: "show_readings",
				default: !0,
				selector: { boolean: {} }
			},
			{
				name: "show_watering",
				default: !0,
				selector: { boolean: {} }
			}
		],
		computeLabel: (n) => t[n.name] ? e.t(t[n.name]) : void 0,
		computeHelper: (t) => n[t.name] ? e.t(n[t.name]) : void 0
	};
}
function ln(e) {
	let t = Bt(e), n = t.find((t) => {
		let n = $t(e, t.id);
		return n.kind === "plant" && n.overview.status === "needs_water";
	}) ?? t[0];
	return {
		...n ? { device_id: n.id } : {},
		show_readings: !0,
		show_watering: !0
	};
}
export { tn as CONTENT_ELEMENT, nn as PANEL_PATH, $ as SmartPlantsPlantCardContent, cn as getConfigForm, ln as getStubConfig };
