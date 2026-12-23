// src/temperature.ts
function e(e, t) {
	return t === "°C" ? e.temperatureUnit : t;
}
function t(e, t, n) {
	if (n !== "°C" || e.temperatureUnit !== "°F") return t;
	let r = t * 9 / 5 + 32, i = Math.round(r);
	return Math.round((i - 32) * 50 / 9) / 10 === t ? i : Math.round(r * 10) / 10;
}
function n(e, n, r) {
	let i = Number(n.replace(",", "."));
	return r !== "°C" || e.temperatureUnit !== "°F" || !n.trim() || !Number.isFinite(i) ? n : String(t(e, i, r));
}
function r(e, t, r, i) {
	if (r !== "°C" || e.temperatureUnit !== "°F" || !t.trim()) return t;
	let a = Number(t);
	return Number.isFinite(a) ? i && Number(n(e, i, r)) === a ? i : String(Number(((a - 32) * 5 / 9).toFixed(10))) : t;
}
function i(e, n) {
	let r = e.temperatureUnit, i = t(e, n ? -20 : -40, "°C"), a = t(e, n ? 60 : 80, "°C"), o = r === "°F" ? 1.8 : 1, s = (t) => e.number(t, { minimumFractionDigits: 1 }).replace("-", "−");
	return {
		unit: r,
		low: s(i),
		high: s(a),
		gap: s(.5 * o),
		stable: s(o),
		min: e.number(i).replace("-", "−"),
		max: e.number(a)
	};
}
// node_modules/@lit/reactive-element/css-tag.js
/**
* @license
* Copyright 2019 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
var a = globalThis, o = a.ShadowRoot && (a.ShadyCSS === void 0 || a.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, s = Symbol(), c = /* @__PURE__ */ new WeakMap(), l = class {
	constructor(e, t, n) {
		if (this._$cssResult$ = !0, n !== s) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
		this.cssText = e, this.t = t;
	}
	get styleSheet() {
		let e = this.o, t = this.t;
		if (o && e === void 0) {
			let n = t !== void 0 && t.length === 1;
			n && (e = c.get(t)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), n && c.set(t, e));
		}
		return e;
	}
	toString() {
		return this.cssText;
	}
}, u = (e) => new l(typeof e == "string" ? e : e + "", void 0, s), d = (e, ...t) => new l(e.length === 1 ? e[0] : t.reduce((t, n, r) => t + ((e) => {
	if (!0 === e._$cssResult$) return e.cssText;
	if (typeof e == "number") return e;
	throw Error("Value passed to 'css' function must be a 'css' function result: " + e + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
})(n) + e[r + 1], e[0]), e, s), f = (e, t) => {
	if (o) e.adoptedStyleSheets = t.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
	else for (let n of t) {
		let t = document.createElement("style"), r = a.litNonce;
		r !== void 0 && t.setAttribute("nonce", r), t.textContent = n.cssText, e.appendChild(t);
	}
}, p = o ? (e) => e : (e) => e instanceof CSSStyleSheet ? ((e) => {
	let t = "";
	for (let n of e.cssRules) t += n.cssText;
	return u(t);
})(e) : e, m, { is: h, defineProperty: g, getOwnPropertyDescriptor: _, getOwnPropertyNames: v, getOwnPropertySymbols: y, getPrototypeOf: b } = Object, x = globalThis, S = x.trustedTypes, C = S ? S.emptyScript : "", w = x.reactiveElementPolyfillSupport, T = (e, t) => e, E = {
	toAttribute(e, t) {
		/**
		* @license
		* Copyright 2017 Google LLC
		* SPDX-License-Identifier: BSD-3-Clause
		*/
		switch (t) {
			case Boolean:
				e = e ? C : null;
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
}, ee = (e, t) => !h(e, t), te = {
	attribute: !0,
	type: String,
	converter: E,
	reflect: !1,
	useDefault: !1,
	hasChanged: ee
};
(m = Symbol).metadata ?? (m.metadata = Symbol("metadata")), x.litPropertyMetadata ?? (x.litPropertyMetadata = /* @__PURE__ */ new WeakMap());
var ne = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ?? (this.l = [])).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = te) {
		if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
			let n = Symbol(), r = this.getPropertyDescriptor(e, n, t);
			r !== void 0 && g(this.prototype, e, r);
		}
	}
	static getPropertyDescriptor(e, t, n) {
		let { get: r, set: i } = _(this.prototype, e) ?? {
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
		return this.elementProperties.get(e) ?? te;
	}
	static _$Ei() {
		if (this.hasOwnProperty(T("elementProperties"))) return;
		let e = b(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(T("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(T("properties"))) {
			let e = this.properties, t = [...v(e), ...y(e)];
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
			for (let e of n) t.unshift(p(e));
		} else e !== void 0 && t.push(p(e));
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
		return f(e, this.constructor.elementStyles), e;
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
			let i = (n.converter?.toAttribute === void 0 ? E : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? E : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ?? (n = a.getPropertyOptions(e)), !((n.hasChanged ?? ee)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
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
ne.elementStyles = [], ne.shadowRootOptions = { mode: "open" }, ne[T("elementProperties")] = /* @__PURE__ */ new Map(), ne[T("finalized")] = /* @__PURE__ */ new Map(), w?.({ ReactiveElement: ne }), (x.reactiveElementVersions ?? (x.reactiveElementVersions = [])).push("2.1.2");
// node_modules/lit-html/lit-html.js
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
var re = globalThis, ie = (e) => e, ae = re.trustedTypes, oe = ae ? ae.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, se = "$lit$", ce = `lit$${Math.random().toFixed(9).slice(2)}$`, le = "?" + ce, ue = `<${le}>`, de = document, fe = () => de.createComment(""), pe = (e) => e === null || typeof e != "object" && typeof e != "function", me = Array.isArray, he = (e) => me(e) || typeof e?.[Symbol.iterator] == "function", ge = "[ 	\n\f\r]", _e = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, ve = /-->/g, ye = />/g, be = RegExp(`>|${ge}(?:([^\\s"'>=/]+)(${ge}*=${ge}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), xe = /'/g, Se = /"/g, Ce = /^(?:script|style|textarea|title)$/i, we = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), D = we(1), Te = we(2), Ee = Symbol.for("lit-noChange"), O = Symbol.for("lit-nothing"), De = /* @__PURE__ */ new WeakMap(), Oe = de.createTreeWalker(de, 129);
function ke(e, t) {
	if (!me(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return oe === void 0 ? t : oe.createHTML(t);
}
var Ae = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = _e;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === _e ? c[1] === "!--" ? o = ve : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = be) : (Ce.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = be) : o = ye : o === be ? c[0] === ">" ? (o = i ?? _e, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? be : c[3] === "\"" ? Se : xe) : o === Se || o === xe ? o = be : o === ve || o === ye ? o = _e : (o = be, i = void 0);
		let d = o === be && e[t + 1].startsWith("/>") ? " " : "";
		a += o === _e ? n + ue : l >= 0 ? (r.push(s), n.slice(0, l) + se + n.slice(l) + ce + d) : n + ce + (l === -2 ? t : d);
	}
	return [ke(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, je = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = Ae(t, n);
		if (this.el = e.createElement(l, r), Oe.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = Oe.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(se)) {
					let t = u[o++], n = i.getAttribute(e).split(ce), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? Ie : r[1] === "?" ? Le : r[1] === "@" ? Re : Fe
					}), i.removeAttribute(e);
				} else e.startsWith(ce) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (Ce.test(i.tagName)) {
					let e = i.textContent.split(ce), t = e.length - 1;
					if (t > 0) {
						i.textContent = ae ? ae.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], fe()), Oe.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], fe());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === le) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(ce, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += ce.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = de.createElement("template");
		return n.innerHTML = e, n;
	}
};
function Me(e, t, n = e, r) {
	if (t === Ee) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = pe(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ?? (n._$Co = []))[r] = i), i !== void 0 && (t = Me(e, i._$AS(e, t.values), i, r)), t;
}
var Ne = class {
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
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? de).importNode(t, !0);
		Oe.currentNode = r;
		let i = Oe.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new Pe(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new ze(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = Oe.nextNode(), a++);
		}
		return Oe.currentNode = de, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, Pe = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = O, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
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
		e = Me(this, e, t), pe(e) ? e === O || e == null || e === "" ? (this._$AH !== O && this._$AR(), this._$AH = O) : e !== this._$AH && e !== Ee && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? he(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== O && pe(this._$AH) ? this._$AA.nextSibling.data = e : this.T(de.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = je.createElement(ke(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new Ne(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = De.get(e.strings);
		return t === void 0 && De.set(e.strings, t = new je(e)), t;
	}
	k(t) {
		me(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(fe()), this.O(fe()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = ie(e).nextSibling;
			ie(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, Fe = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = O, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = O;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = Me(this, e, t, 0), a = !pe(e) || e !== this._$AH && e !== Ee, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = Me(this, r[n + o], t, o), s === Ee && (s = this._$AH[o]), a || (a = !pe(s) || s !== this._$AH[o]), s === O ? e = O : e !== O && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === O ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, Ie = class extends Fe {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === O ? void 0 : e;
	}
}, Le = class extends Fe {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== O);
	}
}, Re = class extends Fe {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = Me(this, e, t, 0) ?? O) === Ee) return;
		let n = this._$AH, r = e === O && n !== O || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== O && (n === O || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, ze = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		Me(this, e);
	}
}, Be = {
	M: se,
	P: ce,
	A: le,
	C: 1,
	L: Ae,
	R: Ne,
	D: he,
	V: Me,
	I: Pe,
	H: Fe,
	N: Le,
	U: Re,
	B: Ie,
	F: ze
};
(0, re.litHtmlPolyfillSupport)?.(je, Pe), (re.litHtmlVersions ?? (re.litHtmlVersions = [])).push("3.3.3");
var Ve = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new Pe(t.insertBefore(fe(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, He = globalThis, k = class extends ne {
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
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Ve(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return Ee;
	}
};
k._$litElement$ = !0, k.finalized = !0, He.litElementHydrateSupport?.({ LitElement: k }), (0, He.litElementPolyfillSupport)?.({ LitElement: k }), (He.litElementVersions ?? (He.litElementVersions = [])).push("4.2.2");
// node_modules/@lit/reactive-element/decorators/property.js
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/ var Ue = {
	attribute: !0,
	type: String,
	converter: E,
	reflect: !1,
	hasChanged: ee
}, We = (e = Ue, t, n) => {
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
function A(e) {
	return (t, n) => typeof n == "object" ? We(e, t, n) : ((e, t, n) => {
		let r = t.hasOwnProperty(n);
		return t.constructor.createProperty(n, e), r ? Object.getOwnPropertyDescriptor(t, n) : void 0;
	})(e, t, n);
}
// node_modules/@lit/reactive-element/decorators/state.js
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/ function j(e) {
	return A({
		...e,
		state: !0,
		attribute: !1
	});
}
// node_modules/lit-html/directive.js
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
var Ge = {
	ATTRIBUTE: 1,
	CHILD: 2,
	PROPERTY: 3,
	BOOLEAN_ATTRIBUTE: 4,
	EVENT: 5,
	ELEMENT: 6
}, Ke = (e) => (...t) => ({
	_$litDirective$: e,
	values: t
}), qe = class {
	constructor(e) {}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AT(e, t, n) {
		this._$Ct = e, this._$AM = t, this._$Ci = n;
	}
	_$AS(e, t) {
		return this.update(e, t);
	}
	update(e, t) {
		return this.render(...t);
	}
}, { I: Je } = Be, Ye = (e) => e, Xe = () => document.createComment(""), Ze = (e, t, n) => {
	/**
	* @license
	* Copyright 2020 Google LLC
	* SPDX-License-Identifier: BSD-3-Clause
	*/
	let r = e._$AA.parentNode, i = t === void 0 ? e._$AB : t._$AA;
	if (n === void 0) n = new Je(r.insertBefore(Xe(), i), r.insertBefore(Xe(), i), e, e.options);
	else {
		let t = n._$AB.nextSibling, a = n._$AM, o = a !== e;
		if (o) {
			let t;
			n._$AQ?.(e), n._$AM = e, n._$AP !== void 0 && (t = e._$AU) !== a._$AU && n._$AP(t);
		}
		if (t !== i || o) {
			let e = n._$AA;
			for (; e !== t;) {
				let t = Ye(e).nextSibling;
				Ye(r).insertBefore(e, i), e = t;
			}
		}
	}
	return n;
}, Qe = (e, t, n = e) => (e._$AI(t, n), e), $e = {}, et = (e, t = $e) => e._$AH = t, tt = (e) => e._$AH, nt = (e) => {
	e._$AR(), e._$AA.remove();
}, rt = (e, t, n) => {
	/**
	* @license
	* Copyright 2017 Google LLC
	* SPDX-License-Identifier: BSD-3-Clause
	*/
	let r = /* @__PURE__ */ new Map();
	for (let i = t; i <= n; i++) r.set(e[i], i);
	return r;
}, it = Ke(class extends qe {
	constructor(e) {
		if (super(e), e.type !== Ge.CHILD) throw Error("repeat() can only be used in text expressions");
	}
	dt(e, t, n) {
		let r;
		n === void 0 ? n = t : t !== void 0 && (r = t);
		let i = [], a = [], o = 0;
		for (let t of e) i[o] = r ? r(t, o) : o, a[o] = n(t, o), o++;
		return {
			values: a,
			keys: i
		};
	}
	render(e, t, n) {
		return this.dt(e, t, n).values;
	}
	update(e, [t, n, r]) {
		let i = tt(e), { values: a, keys: o } = this.dt(t, n, r);
		if (!Array.isArray(i)) return this.ut = o, a;
		let s = this.ut ?? (this.ut = []), c = [], l, u, d = 0, f = i.length - 1, p = 0, m = a.length - 1;
		for (; d <= f && p <= m;) if (i[d] === null) d++;
		else if (i[f] === null) f--;
		else if (s[d] === o[p]) c[p] = Qe(i[d], a[p]), d++, p++;
		else if (s[f] === o[m]) c[m] = Qe(i[f], a[m]), f--, m--;
		else if (s[d] === o[m]) c[m] = Qe(i[d], a[m]), Ze(e, c[m + 1], i[d]), d++, m--;
		else if (s[f] === o[p]) c[p] = Qe(i[f], a[p]), Ze(e, i[d], i[f]), f--, p++;
		else if (l === void 0 && (l = rt(o, p, m), u = rt(s, d, f)), l.has(s[d])) {
			if (l.has(s[f])) {
				let t = u.get(o[p]), n = t === void 0 ? null : i[t];
				if (n === null) {
					let t = Ze(e, i[d]);
					Qe(t, a[p]), c[p] = t;
				} else c[p] = Qe(n, a[p]), Ze(e, i[d], n), i[t] = null;
				p++;
			} else nt(i[f]), f--;
		} else nt(i[d]), d++;
		for (; p <= m;) {
			let t = Ze(e, c[m + 1]);
			Qe(t, a[p]), c[p++] = t;
		}
		for (; d <= f;) {
			let e = i[d++];
			e !== null && nt(e);
		}
		return this.ut = o, et(e, c), Ee;
	}
});
// src/text.ts
function at(e) {
	let t = 0;
	for (let n of e) t++;
	return t;
}
var ot = (e, t) => e.length <= t || e.length <= t * 2 && at(e) <= t, st = (e, t) => at(e) <= t ? e : Array.from(e).slice(0, t).join(""), ct = (e) => e * 2, M = (e) => typeof e == "object" && !!e && !Array.isArray(e), N = (e, t = 500) => typeof e == "string" && e.length > 0 && ot(e, t), lt = (e, t = 500) => e === null || N(e, t), ut = (e, t, n) => typeof e == "number" && Number.isSafeInteger(e) && e >= t && e <= n, dt = (e) => N(e, 64) && /^\d{4}-\d\d-\d\dT/.test(e) && Number.isFinite(Date.parse(e)), ft = (e) => M(e) && N(e.id, 200) && ut(e.revision, 1, 2 ** 53 - 1) && N(e.name, 200) && dt(e.created_at) && dt(e.archived_at) && (e.acquired_at === null || N(e.acquired_at, 64)) && (e.species === null || M(e.species)) && (e.image === null || M(e.image)) && lt(e.area_name, 100) && ut(e.event_count, 0, 1e4), pt = (e) => e === null || dt(e) || typeof e == "string" && /^\d{4}-\d\d-\d\d$/.test(e) && Number.isFinite(Date.parse(e)), mt = (e, t) => M(e) && Object.keys(e).length <= 32 && Object.entries(e).every(([e, n]) => N(e, 60) && t(n)), ht = (e) => e == null || typeof e == "number" && Number.isFinite(e) && e >= -100 && e <= 100, gt = {
	provider: (e) => N(e, 60),
	provider_id: (e) => lt(e, 200),
	provider_ref: (e) => lt(e, 200),
	fetched_at: dt,
	locale: (e) => typeof e == "string" && /^(und|[a-z]{2}(?:-[A-Z]{2})?)$/.test(e),
	source_status: (e) => e === "manual" || e === "provider",
	attribution: (e) => N(e),
	common_name: lt,
	latin_name: lt,
	category: lt,
	confidence: (e) => e === null || typeof e == "number" && Number.isFinite(e) && e >= 0 && e <= 1,
	care_text: (e) => mt(e, (e) => N(e, 4e3)),
	field_sources: (e) => mt(e, N),
	threshold_defaults: (e) => mt(e, (e) => mt(e, (e) => typeof e == "number" && Number.isSafeInteger(e))),
	min_temperature: ht,
	max_temperature: ht,
	survival_min_temperature: (e) => ht(e) && (e == null || Number.isSafeInteger(e)),
	common_names: (e) => e === void 0 || M(e) && Object.entries(e).every(([e, t]) => (e === "en" || e === "de") && Array.isArray(t) && t.length > 0 && t.length <= 5 && new Set(t).size === t.length && t.every((e) => N(e, 100) && e === e.trim()))
};
function _t(e) {
	if (!M(e) || !Object.keys(e).every((e) => Object.hasOwn(gt, e)) || !Object.entries(gt).every(([t, n]) => n(e[t]))) return !1;
	let t = [
		"common_name",
		"latin_name",
		"category",
		"confidence",
		"min_temperature",
		"max_temperature",
		"survival_min_temperature"
	].filter((t) => e[t] !== null && e[t] !== void 0);
	e.common_names !== void 0 && Object.keys(e.common_names).length > 0 && t.push("common_names"), t.push(...Object.keys(e.care_text), ...Object.entries(e.threshold_defaults).flatMap(([e, t]) => Object.keys(t).map((t) => `${e}_${t}`)));
	let n = e.field_sources;
	return new TextEncoder().encode(JSON.stringify(e)).length <= 32768 && new Set(t).size === Object.keys(n).length && t.every((t) => n[t] === e.attribution) && (e.source_status !== "manual" || e.provider === "manual" && e.provider_ref === null) && (e.source_status !== "provider" || e.provider !== "manual" && N(e.provider_ref, 200));
}
function vt(e) {
	if (!M(e)) return !1;
	let t = e.placement, n = e.species, r = e.image;
	return N(e.id, 200) && ut(e.revision, 1, 2 ** 53 - 1) && N(e.name, 200) && dt(e.created_at) && pt(e.acquired_at) && ["active", "disabled"].includes(String(e.lifecycle_state)) && lt(e.category, 60) && Array.isArray(e.tags) && e.tags.length <= 32 && e.tags.every((e) => N(e, 60)) && new Set(e.tags).size === e.tags.length && (t === null || M(t) && N(t.mode, 60) && lt(t.exposure, 60) && lt(t.rain_exposure, 60) && (t.container === null || typeof t.container == "boolean")) && (n === null || M(n) && _t(n.snapshot) && M(n.snapshot) && n.provider === n.snapshot.provider) && (r === null || M(r) && N(r.id, 200) && r.content_type === "image/webp" && ut(r.width, 1, 2048) && ut(r.height, 1, 2048) && dt(r.created_at)) && (e.care_events === void 0 || Array.isArray(e.care_events) && e.care_events.length <= 256 && e.care_events.every(Pt)) && (e.care_tasks === void 0 || Mt(e.care_tasks)) && (e.rest_period === void 0 || e.rest_period === null || wt(e.rest_period, ["start_month", "end_month"])) && (e.snoozed_until === void 0 || e.snoozed_until === null || dt(e.snoozed_until)) && (e.watering_detection === void 0 || e.watering_detection === null || typeof e.watering_detection == "boolean") && (e.winter_thresholds === void 0 || e.winter_thresholds === null || bt(e.winter_thresholds));
}
var yt = [
	"temperature",
	"soil_temperature",
	"moisture",
	"illuminance",
	"conductivity",
	"humidity"
];
function bt(e) {
	return M(e) && Object.keys(e).length > 0 && Object.entries(e).every(([e, t]) => yt.includes(e) && M(t) && Object.keys(t).length > 0 && Object.values(t).every((e) => typeof e == "number" && Number.isFinite(e)));
}
var xt = /^[0-9a-f]{32}$/, St = (e) => typeof e == "string" && /^\d{4}-\d\d-\d\d$/.test(e) && Number.isFinite(Date.parse(e)), Ct = (e, t) => Object.keys(e).length === t.length && t.every((t) => Object.hasOwn(e, t)), wt = (e, t) => M(e) && Ct(e, t) && ut(e.start_month, 1, 12) && ut(e.end_month, 1, 12), Tt = (e, t) => N(e, t) && e === e.trim(), Et = (e) => typeof e == "number" && Number.isFinite(e), Dt = [
	"temperature",
	"humidity",
	"moisture",
	"illuminance",
	"conductivity",
	"soil_temperature",
	"co2"
];
function Ot(e) {
	if (!M(e)) return !1;
	if (Ct(e, ["role"])) return Dt.includes(String(e.role));
	if (Ct(e, ["forecast"])) {
		let t = e.forecast;
		return M(t) && Ct(t, [
			"entity_id",
			"reading",
			"hours"
		]) && typeof t.entity_id == "string" && /^weather\.[a-z0-9_]+$/.test(t.entity_id) && (t.reading === "low" || t.reading === "high") && (t.hours === 24 || t.hours === 48 || t.hours === 72);
	}
	return Ct(e, ["entity_id"]) && typeof e.entity_id == "string" && /^sensor\.[a-z0-9_]+$/.test(e.entity_id);
}
var kt = (e) => !(M(e.source) && Object.hasOwn(e.source, "forecast")) || e.for_minutes === 0 && [
	"°C",
	"°F",
	"K"
].includes(String(e.unit));
function At(e) {
	return M(e) ? e.kind === "yearly" ? wt(e, [
		"kind",
		"start_month",
		"end_month"
	]) : e.kind === "reading" ? Ct(e, [
		"kind",
		"source",
		"condition",
		"value",
		"unit",
		"for_minutes",
		"reset_value"
	]) && Ot(e.source) && (e.condition === "below" || e.condition === "above") && Et(e.value) && (e.unit === null || N(e.unit, 32)) && ut(e.for_minutes, 0, 4320) && kt(e) && (e.reset_value === null || Et(e.reset_value) && (e.condition === "below" ? e.reset_value >= e.value : e.reset_value <= e.value)) : e.kind === "interval" && Ct(e, [
		"kind",
		"every",
		"unit",
		"growing_season_only"
	]) && ut(e.every, 1, 999) && [
		"days",
		"weeks",
		"months",
		"years"
	].includes(String(e.unit)) && typeof e.growing_season_only == "boolean" : !1;
}
function jt(e) {
	return M(e) && Ct(e, [
		"id",
		"type",
		"name",
		"schedule",
		"instructions",
		"baseline_done_on",
		"last_done_at",
		"last_skipped_on",
		"created_on"
	]) && typeof e.id == "string" && xt.test(e.id) && [
		"fertilize",
		"prune",
		"repot",
		"pests",
		"winter_protection",
		"custom"
	].includes(String(e.type)) && (e.name === null ? e.type !== "custom" : Tt(e.name, 60)) && At(e.schedule) && (e.instructions === null || Tt(e.instructions, 4e3)) && (e.baseline_done_on === null || St(e.baseline_done_on)) && (e.last_done_at === null || dt(e.last_done_at) && String(e.last_done_at).endsWith("Z")) && (e.last_skipped_on === null || St(e.last_skipped_on)) && St(e.created_on);
}
function Mt(e) {
	if (!Array.isArray(e) || e.length > 20 || !e.every(jt)) return !1;
	let t = e, n = t.map((e) => e.type).filter((e) => e !== "custom");
	return new Set(t.map((e) => e.id)).size === t.length && new Set(n).size === n.length;
}
function Nt(e) {
	let t = [];
	return {
		plants: e.filter((e, n) => {
			if (vt(e)) return !0;
			let r = M(e) && typeof e.id == "string" ? e.id.slice(0, 200) : `#${n}`;
			return console.warn(`Smart Plants: skipping malformed plant record ${r}`), t.push(r), !1;
		}),
		rejected: t
	};
}
function Pt(e) {
	if (!M(e) || e.schema_version !== 2 || !N(e.id, 36) || ![
		"watering",
		"fertilizing",
		"pruning",
		"repotting",
		"pest_control",
		"note",
		"task"
	].includes(String(e.kind)) || ![
		"manual",
		"action",
		"automation",
		"sensor"
	].includes(String(e.provenance)) || !(e.task_id === null || typeof e.task_id == "string" && xt.test(e.task_id)) || !dt(e.occurred_at) || !/(?:Z|[+-]\d\d:\d\d)$/.test(String(e.occurred_at)) || typeof e.local_date != "string" || !/^\d{4}-\d\d-\d\d$/.test(e.local_date) || e.local_date !== String(e.occurred_at).slice(0, 10) || !dt(e.created_at) || !dt(e.updated_at) || !M(e.payload)) return !1;
	let t = e.photos;
	if (t !== void 0 && (!Array.isArray(t) || !t.length || t.length > 100 || !t.every((e) => typeof e == "string" && Ft.test(e)) || new Set(t).size !== t.length)) return !1;
	let n = e.payload, r = (e) => e === null || N(e, 500) && e === e.trim();
	return e.kind === "watering" || e.kind === "task" ? Object.keys(n).length === 1 && Object.hasOwn(n, "note") && r(n.note) : e.kind === "fertilizing" ? Object.keys(n).length === 4 && (n.product === null || N(n.product, 120) && n.product === n.product.trim()) && (n.amount === null || typeof n.amount == "number" && Number.isFinite(n.amount) && n.amount > 0 && n.amount <= 1e5) && (n.amount === null && n.unit === null || n.amount !== null && ["g", "mL"].includes(String(n.unit))) && r(n.note) : e.kind === "pruning" ? Object.keys(n).length === 2 && (n.part === null || N(n.part, 120) && n.part === n.part.trim()) && r(n.note) : e.kind === "repotting" ? Object.keys(n).length === 3 && (n.container === null || N(n.container, 120) && n.container === n.container.trim()) && (n.medium === null || N(n.medium, 120) && n.medium === n.medium.trim()) && r(n.note) : e.kind === "pest_control" ? Object.keys(n).length === 3 && (n.pest === null || N(n.pest, 120) && n.pest === n.pest.trim()) && (n.product === null || N(n.product, 120) && n.product === n.product.trim()) && r(n.note) : Object.keys(n).length === 1 && Object.hasOwn(n, "text") && (N(n.text, 1e3) && n.text === n.text.trim() || n.text === null && Array.isArray(t));
}
var Ft = /^[0-9a-f]{32}$/;
function It(e, t) {
	let n = (e) => {
		let t = e.match(/\.(\d{1,6})(?=Z|[+-]\d\d:\d\d$)/)?.[1] ?? "", n = Number(t.padEnd(6, "0")), r = e.replace(/\.\d{1,6}(?=Z|[+-]\d\d:\d\d$)/, "");
		return [Date.parse(r) + Math.floor(n / 1e3), n % 1e3];
	}, r = n(String(e.occurred_at)), i = n(String(t.occurred_at));
	return i[0] - r[0] || i[1] - r[1] || (String(e.id) < String(t.id) ? -1 : +(String(e.id) > String(t.id)));
}
function Lt(e) {
	if (!M(e) || !ut(e.revision, 1, 2 ** 53 - 1) || !Array.isArray(e.events) || e.events.length > 256 || !e.events.every(Pt) || !M(e.summary)) return !1;
	let t = e.events, n = e.summary, r = t.filter((e) => e.kind === "watering");
	return new Set(t.map((e) => e.id)).size === t.length && n.watering_count === r.length && t.every((e, n) => n === 0 || It(t[n - 1], e) <= 0) && n.last_watered_at === (r[0]?.occurred_at ?? null) && n.last_watered_local_date === (r[0]?.local_date ?? null);
}
function Rt(e, t) {
	return Array.isArray(e) || Array.isArray(t) ? Array.isArray(e) && Array.isArray(t) && e.length === t.length && e.every((e, n) => Rt(e, t[n])) : M(e) || M(t) ? M(e) && M(t) && Ct(e, Object.keys(t)) && Object.keys(e).every((n) => Rt(e[n], t[n])) : e === t;
}
var zt = (e) => typeof e == "string" ? e.trim() || null : e, Bt = [
	"name",
	"schedule",
	"instructions",
	"baseline_done_on"
];
function Vt(e, t) {
	return Bt.every((n) => !Object.hasOwn(t, n) || Rt(e[n], n === "name" || n === "instructions" ? zt(t[n]) : t[n]));
}
function Ht(e, t, n) {
	let r = {
		create: ["task_id"],
		complete: ["event_id"],
		skip: ["previous_skipped_on"]
	}, i = e.slice(e.lastIndexOf("/") + 1);
	if (!Ct(n, ["plant", ...e.startsWith("smart_plants/care_tasks/") ? r[i] ?? [] : []]) || !vt(n.plant) || !M(n.plant) || n.plant.id !== t.plant_id || n.plant.revision !== Number(t.expected_revision) + 1) return !1;
	let a = n.plant;
	if (e === "smart_plants/plants/set_rest_period") return Rt(a.rest_period, t.rest_period);
	if (!Array.isArray(a.care_tasks)) return !1;
	let o = e === "smart_plants/care_tasks/create" ? n.task_id : t.task_id, s = a.care_tasks.find((e) => e.id === o);
	switch (i) {
		case "create": return typeof n.task_id == "string" && xt.test(n.task_id) && s !== void 0 && s.type === t.task_type && Vt(s, t);
		case "update": return s !== void 0 && Vt(s, t);
		case "delete": return s === void 0;
		case "complete": {
			if (s === void 0 || !N(n.event_id, 36) || !Array.isArray(a.care_events)) return !1;
			let e = a.care_events.find((e) => e.id === n.event_id);
			return e !== void 0 && e.task_id === t.task_id && M(e.payload) && e.payload.note === (t.note ?? null) && (t.occurred_at === void 0 || e.occurred_at === t.occurred_at);
		}
		case "skip": return s !== void 0 && St(s.last_skipped_on) && (n.previous_skipped_on === null || St(n.previous_skipped_on));
		case "undo_skip": return s !== void 0 && s.last_skipped_on === t.previous_skipped_on;
	}
	return !1;
}
var Ut = new Set([
	"create",
	"update",
	"delete",
	"complete",
	"skip",
	"undo_skip"
].map((e) => `smart_plants/care_tasks/${e}`));
function Wt(e, t) {
	return !M(e) || !N(e.preview_token, 200) || !_t(e.snapshot) || !M(e.snapshot) || e.provider !== e.snapshot.provider || !M(e.diff) || !Object.entries(e.diff).every(([e, t]) => M(t) && Object.hasOwn(gt, e) && (t.before === null || gt[e](t.before)) && gt[e](t.after)) || t.provider !== void 0 && (e.provider !== t.provider || e.snapshot.provider_ref !== t.provider_ref) ? !1 : e.operation === (t.type === "smart_plants/species/refresh_preview" ? "refresh" : "select") && (t.type !== "smart_plants/wizard/preview" || e.draft_id === t.draft_id && e.revision === 0);
}
function Gt(e) {
	return M(e) && N(e.entity_id, 255) && typeof e.state == "string" && dt(e.last_updated) && M(e.attributes) && [
		"friendly_name",
		"unit_of_measurement",
		"device_class"
	].every((t) => e.attributes && M(e.attributes) && (e.attributes[t] === void 0 || e.attributes[t] === null || typeof e.attributes[t] == "string"));
}
var Kt = /* @__PURE__ */ new Set([
	"high",
	"medium",
	"low",
	"unknown"
]);
function qt(e) {
	return !M(e) || typeof e.available != "boolean" || typeof e.confidence != "number" || !Number.isFinite(e.confidence) || e.confidence < 0 || e.confidence > 1 || typeof e.confidence_label != "string" || !Kt.has(e.confidence_label) || !Array.isArray(e.contributors) || !e.contributors.every((e) => N(e, 60)) || !Array.isArray(e.configured) || !e.configured.every((e) => N(e, 60)) || !Array.isArray(e.reasons) || !e.reasons.every((e) => N(e, 4e3)) ? !1 : e.available ? ut(e.health_score, 0, 100) : e.health_score === null;
}
function Jt(e) {
	return !M(e) || typeof e.computed_available != "boolean" || typeof e.sensor_stale != "boolean" || !Array.isArray(e.reasons) || !e.reasons.every((e) => N(e, 4e3)) ? !1 : e.computed_available ? typeof e.computed_percent == "number" && Number.isFinite(e.computed_percent) && e.computed_percent >= 0 && e.computed_percent <= 100 && ut(e.health_score, 0, 100) && typeof e.needs_water == "boolean" && typeof e.too_wet == "boolean" : e.computed_percent === null && e.health_score === null && e.needs_water === null && e.too_wet === null;
}
function Yt(e, t) {
	let n = String(e.type);
	if (!n.startsWith("smart_plants/") || n === "smart_plants/panel/info") return !0;
	if (!M(t)) return !1;
	if (n === "smart_plants/wizard/start") return typeof t.draft_id == "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(t.draft_id) && typeof t.draft_token == "string" && /^[A-Za-z0-9_-]{43}$/.test(t.draft_token) && t.revision === 0 && ut(t.expires_in, 1, 600);
	if (n.endsWith("/preview") || n.endsWith("/refresh_preview")) return Wt(t, e);
	if (n === "smart_plants/species/search") return Array.isArray(t.results) && t.results.length <= 50 && t.results.every((t) => M(t) && t.provider === e.provider && N(t.provider_ref, 100) && N(t.latin_name) && lt(t.common_name) && lt(t.category) && N(t.attribution));
	if (n === "smart_plants/moisture/evaluation") return Jt(t.evaluation);
	if (n === "smart_plants/plants/health") return qt(t.evaluation);
	if (n === "smart_plants/care/list") return Lt(t);
	if ([
		"smart_plants/care/add_watering",
		"smart_plants/care/add",
		"smart_plants/care/edit"
	].includes(n)) {
		if (!vt(t.plant) || !M(t.plant) || t.plant.id !== e.plant_id || !Pt(t.event) || !M(t.event) || !Array.isArray(t.plant.care_events)) return !1;
		let r = t.plant.care_events, i = t.event;
		if (!r.some((e) => e.id === i.id && JSON.stringify(e) === JSON.stringify(i))) return !1;
		let a = n === "smart_plants/care/add_watering" ? "watering" : e.kind, o = n === "smart_plants/care/add_watering" ? { note: e.note } : e.payload, s = n !== "smart_plants/care/edit" && a === "watering" && M(o) && o.note === null && M(i.payload) ? {
			...o,
			note: i.payload.note
		} : o;
		return i.kind !== a || i.occurred_at !== e.occurred_at || JSON.stringify(i.payload) !== JSON.stringify(s) || n === "smart_plants/care/edit" && i.id !== e.event_id || t.plant.revision !== Number(e.expected_revision) + 1 ? !1 : Lt({
			revision: t.plant.revision,
			events: [...r].sort(It),
			summary: t.summary
		});
	}
	if (Ut.has(n) || n === "smart_plants/plants/set_rest_period") return Ht(n, e, t);
	if (n === "smart_plants/plants/set_winter_thresholds") {
		if (!Ct(t, ["plant"]) || !vt(t.plant) || !M(t.plant) || t.plant.id !== e.plant_id || t.plant.revision !== Number(e.expected_revision) + 1) return !1;
		let n = t.plant.winter_thresholds ?? null, r = e.winter_thresholds;
		return r === null ? n === null : M(r) && M(n) && Rt(Object.keys(n).sort(), Object.keys(r).sort());
	}
	if (n === "smart_plants/care/delete") return !vt(t.plant) || !M(t.plant) || t.plant.id !== e.plant_id || !Array.isArray(t.plant.care_events) ? !1 : t.plant.revision === Number(e.expected_revision) + 1 && !t.plant.care_events.some((t) => M(t) && t.id === e.event_id) && Lt({
		revision: t.plant.revision,
		events: [...t.plant.care_events].sort((e, t) => It(e, t)),
		summary: t.summary
	});
	if (n === "smart_plants/plants/list") {
		if (!Array.isArray(t.plants)) return !1;
		let e = t.plants.filter(vt);
		return new Set(e.map((e) => e.id)).size === e.length;
	}
	if (n === "smart_plants/roles/list") return Array.isArray(t.roles) && t.roles.every((e) => M(e) && N(e.role) && N(e.source_domain) && Array.isArray(e.aggregations) && e.aggregations.every((e) => N(e)) && Array.isArray(e.thresholds) && e.thresholds.every((e) => M(e) && N(e.key) && N(e.entity_role) && N(e.translation_key)) && Array.isArray(e.entities) && e.entities.every((e) => M(e) && N(e.role) && N(e.platform) && N(e.translation_key)));
	if (n === "smart_plants/plants/delete" || n === "smart_plants/archive/delete") return Object.keys(t).length === 0;
	if (n === "smart_plants/plants/archive") return ft(t.archived) && t.archived.id === e.plant_id;
	if (n === "smart_plants/archive/list") return Array.isArray(t.plants) && t.plants.every(ft) && new Set(t.plants.map((e) => e.id)).size === t.plants.length;
	if (n === "smart_plants/archive/get") return !ft(t.plant) || !M(t.plant) || t.plant.id !== e.plant_id ? !1 : Array.isArray(t.plant.events) && t.plant.events.every(Pt) && M(t.plant.sources) && M(t.plant.summary);
	if (n === "smart_plants/archive/restore_check") return typeof t.name_taken == "boolean" && N(t.suggested_name) && Array.isArray(t.sources_in_use) && Array.isArray(t.sources_missing) && typeof t.area_missing == "boolean" && (t.blocked === null || t.blocked === "limit" || t.blocked === "busy");
	if (n === "smart_plants/plants/snooze") {
		if (!vt(t.plant) || !M(t.plant) || t.plant.id !== e.plant_id) return !1;
		let n = t.plant.snoozed_until;
		return e.until === null ? n == null : typeof n == "string" && Math.floor(Date.parse(String(e.until)) / 1e3) === Math.floor(Date.parse(n) / 1e3);
	}
	if (n === "smart_plants/plants/snooze_many" || n === "smart_plants/plants/restore_snoozes") {
		if (!Array.isArray(t.plants) || !t.plants.every((e) => vt(e) && M(e))) return !1;
		let e = t.plants.map((e) => e.id);
		if (new Set(e).size !== e.length) return !1;
		if (n === "smart_plants/plants/restore_snoozes") return t.skipped === void 0 || Array.isArray(t.skipped) && t.skipped.every((t) => typeof t == "string" && !e.includes(t));
		let r = t.previous;
		return M(r) && Object.keys(r).length === e.length && e.every((e) => typeof e == "string" && e in r) && Object.values(r).every((e) => e === null || dt(e));
	}
	if (n === "smart_plants/plants/overview") return Array.isArray(t.plants) && t.plants.every(M) && new Set(t.plants.map((e) => e.plant_id)).size === t.plants.length;
	if (n === "smart_plants/wizard/create") {
		if (!vt(t.plant) || !M(t.plant)) return !1;
		let n = t.plant.roles;
		return e.roles === void 0 || M(e.roles) && M(n) && Object.keys(e.roles).every((e) => M(n[e]));
	}
	return vt(t.plant) && M(t.plant) && (e.plant_id === void 0 || t.plant.id === e.plant_id);
}
// src/status.ts
var Xt = [
	"needs_water",
	"too_wet",
	"problem",
	"stale",
	"no_sensors",
	"healthy",
	"paused"
], Zt = {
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
function Qt(e) {
	return typeof e == "string" && Xt.includes(e);
}
function $t(e, t) {
	return e.t(Zt[t].label);
}
function en(e, t) {
	return Xt.indexOf(e) - Xt.indexOf(t);
}
var tn = [
	"moisture",
	"temperature",
	"humidity",
	"illuminance",
	"conductivity",
	"soil_temperature",
	"co2",
	"battery"
], P = {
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
	battery: {
		icon: "mdi:battery",
		label: "reading.battery"
	}
};
function nn(e) {
	return typeof e == "string" && tn.includes(e);
}
function F(e, t) {
	return e.t(P[t].label);
}
function I(e, n, r) {
	return r === "%" ? e.percent(n) : r === "°C" ? `${e.number(t(e, n, r))} ${e.temperatureUnit}` : r ? `${e.number(n)} ${r}` : e.number(n);
}
function rn(e, n, r, i) {
	if (!r) return "";
	let { min: a, max: o } = r;
	return n === "battery" && a !== null ? e.t("range.low_below", { value: I(e, a, i) }) : a !== null && o !== null ? e.t("range.between", {
		min: e.number(t(e, a, i)),
		max: I(e, o, i)
	}) : a === null ? o === null ? "" : e.t("range.at_most", { value: I(e, o, i) }) : e.t("range.at_least", { value: I(e, a, i) });
}
var an = [
	["second", 60],
	["minute", 60],
	["hour", 24],
	["day", 7],
	["week", 4.34524],
	["month", 12],
	["year", 1e400]
];
function on(e, t, n = Date.now()) {
	let r = Date.parse(t);
	if (!Number.isFinite(r)) return t;
	let i = new Intl.RelativeTimeFormat(e.language, { numeric: "auto" }), a = (r - n) / 1e3;
	for (let [e, t] of an) {
		if (Math.abs(a) < t) return i.format(Math.round(a), e);
		a /= t;
	}
	return t;
}
// src/overview-model.ts
var sn = [
	"ok",
	"low",
	"high",
	"stale",
	"unavailable"
], cn = (e) => typeof e == "object" && !!e && !Array.isArray(e), ln = (e) => e === null || typeof e == "number" && Number.isFinite(e), un = (e) => e === null || typeof e == "string", dn = [
	"fertilize",
	"prune",
	"repot",
	"pests",
	"winter_protection",
	"custom"
], fn = [
	"scheduled",
	"due",
	"overdue",
	"resting",
	"done",
	"skipped",
	"missed",
	"watching",
	"waiting",
	"no_reading"
], pn = (e) => e === null || typeof e == "string" && Number.isFinite(Date.parse(e)), mn = (e) => e === null || typeof e == "string" && /^\d{4}-\d\d-\d\d$/.test(e) && Number.isFinite(Date.parse(e)), hn = (e) => typeof e == "number" && Number.isInteger(e) && e >= 1 && e <= 12;
function gn(e) {
	if (!cn(e)) return null;
	let { task_id: t, type: n, name: r, status: i, is_due: a, next_due: o, days: s, window_end: c, resume_on: l } = e, { reading: u = null, unit: d = null, due_since: f = null, due_at: p = null, forecast: m = null, forecast_until: h = null } = e;
	return typeof t != "string" || !/^[0-9a-f]{32}$/.test(t) || !dn.includes(n) || !(r === null ? n !== "custom" : typeof r == "string" && r.length > 0 && ot(r, 60)) || !fn.includes(i) || typeof a != "boolean" || i !== "no_reading" && a !== (i === "due" || i === "overdue") || !mn(o) || !mn(c) || !mn(l) || !(s === null || typeof s == "number" && Number.isSafeInteger(s) && s >= 0) || !ln(u) || !un(d) || !pn(f) || !pn(p) || m !== null && m !== "low" && m !== "high" || !pn(h) ? null : {
		task_id: t,
		type: n,
		name: r,
		status: i,
		is_due: a,
		next_due: o,
		days: s,
		window_end: c,
		resume_on: l,
		reading: u,
		unit: d,
		due_since: f,
		due_at: p,
		forecast: m,
		forecast_until: h
	};
}
function _n(e) {
	if (e === null) return null;
	if (cn(e) && Object.keys(e).length === 2 && hn(e.start_month) && hn(e.end_month)) return {
		start_month: e.start_month,
		end_month: e.end_month
	};
}
function vn(e) {
	if (!cn(e) || !cn(e.range)) return null;
	let { value: t, unit: n, state: r, range: i, clear: a = null, last_reported: o, sources: s, normal_range: c = null } = e;
	if (!ln(t) || n !== null && typeof n != "string" || !sn.includes(r) || !ln(i.min) || !ln(i.target) || !ln(i.max) || !un(o)) return null;
	let l = a === null ? {
		min: null,
		max: null
	} : cn(a) && ln(a.min) && ln(a.max) ? {
		min: a.min,
		max: a.max
	} : null;
	return !l || !Array.isArray(s) || !s.every((e) => typeof e == "string") || !(c === null || cn(c) && ln(c.min) && (c.target === void 0 || ln(c.target)) && ln(c.max)) ? null : {
		value: t,
		unit: n ?? "",
		state: r,
		range: {
			min: i.min,
			target: i.target,
			max: i.max
		},
		clear: l,
		last_reported: o,
		sources: [...s],
		normal_range: c === null ? null : {
			min: c.min,
			target: c.target ?? null,
			max: c.max
		}
	};
}
function yn(e) {
	if (e == null) return null;
	if (!(!cn(e) || typeof e.active != "boolean" || e.reason !== null && e.reason !== "dormant_storage" && e.reason !== "rest_period") && mn(e.until) && Array.isArray(e.roles) && e.roles.every((e) => typeof e == "string") && e.active === (e.reason !== null)) return {
		active: e.active,
		reason: e.reason,
		until: e.until,
		roles: [...e.roles]
	};
}
function bn(e) {
	if (!cn(e)) return null;
	let { plant_id: t, revision: n, lifecycle_state: r, status: i, problems: a, roles: o, last_watered_at: s, image: c, care: l, rest_period: u, resting: d, snoozed_until: f, winter: p } = e;
	if (typeof t != "string" || typeof n != "number" || r !== "active" && r !== "disabled" || !Qt(i) || !Array.isArray(a) || !cn(o) || !un(s) || !(c === null || cn(c) && typeof c.id == "string") || !Array.isArray(l) || l.length > 20 || typeof d != "boolean") return null;
	let m = l.map(gn);
	if (!m.every((e) => e !== null) || new Set(m.map((e) => e.task_id)).size !== m.length) return null;
	let h = _n(u);
	if (h === void 0 || h === null && d || f !== void 0 && !pn(f)) return null;
	let g = yn(p);
	if (g === void 0) return null;
	let _ = a.filter((e) => cn(e) && typeof e.role == "string" && typeof e.kind == "string").map((e) => ({
		role: e.role,
		kind: e.kind
	}));
	if (_.length !== a.length) return null;
	let v = {};
	for (let [e, t] of Object.entries(o)) {
		if (!nn(e)) continue;
		let n = vn(t);
		if (!n) return null;
		v[e] = n;
	}
	return {
		plant_id: t,
		revision: n,
		lifecycle_state: r,
		status: i,
		problems: _,
		roles: v,
		last_watered_at: s,
		image: c === null ? null : { id: c.id },
		care: m,
		rest_period: h,
		resting: d,
		snoozed_until: f ?? null,
		winter: g
	};
}
var xn = {
	too_cold: "problem_kind.too_cold",
	too_hot: "problem_kind.too_hot",
	too_dry: "problem_kind.too_dry",
	too_humid: "problem_kind.too_humid",
	low_light: "problem_kind.low_light",
	low_conductivity: "problem_kind.low_conductivity",
	high_conductivity: "problem_kind.high_conductivity",
	high_co2: "problem_kind.high_co2",
	battery_low: "problem_kind.battery_low"
}, Sn = {
	too_cold: "problem_kind.soil_too_cold",
	too_hot: "problem_kind.soil_too_hot"
};
function Cn(e, t) {
	let n = t.problems[0], r = t.status === "healthy" || t.status === "paused" ? 0 : Math.max(0, t.problems.length - 1);
	if (t.status === "problem" && n) {
		let t = (n.role === "soil_temperature" ? Sn[n.kind] : void 0) ?? xn[n.kind];
		return {
			label: t ? e.t(t) : $t(e, "problem"),
			more: r
		};
	}
	return t.status === "stale" && n?.kind === "no_main_sensor" ? {
		label: e.t("plant_status.no_main_sensor"),
		more: r
	} : {
		label: $t(e, t.status),
		more: r
	};
}
function wn(e, t) {
	return t && t.value !== null ? I(e, t.value, t.unit) : null;
}
function Tn(e, t, n, r) {
	let i = nn(n.role) ? n.role : null, a = i ? t.roles[i] : void 0, o = i ? F(e, i) : n.role, s = wn(e, a), c = (t) => t == null || !a ? null : I(e, t, a.unit), l = (t) => {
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
		case "stale": return a?.last_reported ? e.t("reason.stale", {
			role: o,
			age: on(e, a.last_reported, r)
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
function En(e, t, n) {
	return t.status === "healthy" || t.status === "paused" || t.status === "no_sensors" ? "" : t.problems.slice(0, 2).map((r) => Tn(e, t, r, n)).join(" · ");
}
function Dn(e, t, n = Date.now()) {
	if (!t) return e.t("card.never_watered");
	let r = Date.parse(t);
	return Number.isFinite(r) && Math.abs(n - r) < 6e4 ? e.t("card.watered_just_now") : e.t("card.watered", { age: on(e, t, n) });
}
function On(e) {
	return Object.keys(P).filter((t) => t !== "moisture" && e.roles[t]).map((t) => [t, e.roles[t]]);
}
var kn = [
	"all",
	"water",
	"problems",
	"sensors",
	"care"
];
function An(e, t, n = !1, r = !1) {
	if (e === "all") return !0;
	if (r) return !1;
	switch (e) {
		case "care": return n;
		case "water": return t === "needs_water";
		case "problems": return t === "too_wet" || t === "problem";
		case "sensors": return t === "stale" || t === "no_sensors";
	}
}
var jn = [
	"attention",
	"name",
	"area"
];
function Mn(e, t) {
	let n = t.trim().toLocaleLowerCase();
	return !n || e.searchText.toLocaleLowerCase().includes(n);
}
var Nn = (e, t) => e.name.localeCompare(t.name, void 0, { sensitivity: "base" }), Pn = (e) => e.snoozed && e.status !== "paused" ? "healthy" : e.status ?? "healthy";
function Fn(e, t) {
	let n = [...e];
	return t === "attention" ? n.sort((e, t) => en(Pn(e), Pn(t)) || Nn(e, t)) : n.sort(Nn), n;
}
function In(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of Fn(e, "name")) t.set(n.areaName, [...t.get(n.areaName) ?? [], n]);
	return [...t.entries()].sort(([e], [t]) => e === null ? 1 : t === null ? -1 : e.localeCompare(t, void 0, { sensitivity: "base" })).map(([e, t]) => ({
		area: e,
		items: t
	}));
}
// src/history-model.ts
var Ln = [
	"24h",
	"7d",
	"30d",
	"1y"
], Rn = 36e5, zn = 24 * Rn, Bn = {
	"24h": {
		spanMs: zn,
		period: "5minute",
		periodMs: 3e5
	},
	"7d": {
		spanMs: 7 * zn,
		period: "hour",
		periodMs: Rn
	},
	"30d": {
		spanMs: 30 * zn,
		period: "hour",
		periodMs: Rn
	},
	"1y": {
		spanMs: 365 * zn,
		period: "day",
		periodMs: zn
	}
};
function Vn(e) {
	return typeof e == "string" && Ln.includes(e);
}
var Hn = (e) => typeof e == "number" && Number.isFinite(e);
function Un(e, t) {
	if (typeof e != "object" || !e || Array.isArray(e)) return null;
	let n = e[t];
	if (n === void 0) return [];
	if (!Array.isArray(n)) return null;
	let r = [];
	for (let e of n) {
		if (typeof e != "object" || !e) continue;
		let { start: t, end: n, mean: i, min: a, max: o } = e;
		if (!Hn(t) || !Hn(i)) continue;
		let s = Hn(n) && n > t ? (t + n) / 2 : t, c = Hn(a) ? Math.min(a, i) : i, l = Hn(o) ? Math.max(o, i) : i;
		r.push({
			t: s,
			mean: i,
			min: c,
			max: l
		});
	}
	return r.sort((e, t) => e.t - t.t);
}
function Wn(e, t, n) {
	let r = e.at(-1);
	return t == null || !Number.isFinite(t) || r && r.t >= n ? [...e] : [...e, {
		t: n,
		mean: t,
		min: t,
		max: t
	}];
}
function Gn(e, t) {
	let n = [], r;
	for (let i of e) (!r || i.t - r.t > t * 2.5) && n.push([]), n.at(-1).push(i), r = i;
	return n;
}
function Kn(e) {
	let t = 10 ** Math.floor(Math.log10(e)), n = e / t;
	return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * t;
}
function qn(e, t, n) {
	let r = Math.min(...e.map((e) => e.min)), i = Math.max(...e.map((e) => e.max));
	Number.isFinite(r) && Number.isFinite(i) || (r = 0, i = n === "%" ? 100 : 1);
	let a = Math.max(i - r, n === "%" ? 10 : Math.max(Math.abs(i) * .1, 1)) * 1.5;
	for (let e of t) e != null && Number.isFinite(e) && (e < r && e >= r - a && (r = e), e > i && e <= i + a && (i = e));
	let o = n === "%" ? 10 : Math.max(Math.abs(i) * .05, 2);
	if (i - r < o) {
		let e = (o - (i - r)) / 2;
		r -= e, i += e;
	}
	let s = Kn((i - r) / 4), c = Math.floor((r - s * .25) / s) * s, l = Math.ceil((i + s * .25) / s) * s;
	n === "%" ? (c = Math.max(0, c), l = Math.min(100, l)) : r >= 0 && (c = Math.max(0, c));
	let u = [];
	for (let e = Math.ceil(c / s - 1e-9) * s; e <= l + s * 1e-6; e += s) u.push(Number(e.toPrecision(12)));
	return {
		min: c,
		max: l,
		ticks: u
	};
}
function Jn(e, t, n) {
	let r = t - e, i = [], a = new Date(e), o = (n) => {
		let r = a.getTime();
		r >= e && r <= t && i.push({
			t: r,
			label: n.format(r)
		});
	};
	if (r <= 1.5 * zn) {
		let e = new Intl.DateTimeFormat(n, {
			hour: "2-digit",
			minute: "2-digit"
		});
		a.setMinutes(0, 0, 0), a.setHours(Math.floor(a.getHours() / 6) * 6);
		for (let n = 0; n < 12 && a.getTime() <= t; n++) o(e), a.setHours(a.getHours() + 6);
	} else if (r <= 45 * zn) {
		let e = r > 10 * zn, i = new Intl.DateTimeFormat(n, e ? {
			day: "numeric",
			month: "short"
		} : { weekday: "short" });
		a.setHours(0, 0, 0, 0);
		for (let n = 0; n < 60 && a.getTime() <= t; n++) o(i), a.setDate(a.getDate() + (e ? 7 : 1));
	} else {
		let e = new Intl.DateTimeFormat(n, { month: "short" });
		a.setHours(0, 0, 0, 0), a.setDate(1);
		for (let n = 0; n < 24 && a.getTime() <= t; n++) o(e), a.setMonth(a.getMonth() + 2);
	}
	return i;
}
var Yn = 5, Xn = 12 * Rn, Zn = .2, Qn = 60;
function $n(e, t) {
	let { periodMs: n, wateredAt: r = null, min: i = null } = t;
	if (n > Rn || e.length < 3) return null;
	let a = Math.max(6 * Rn, n * 1.5), o = 0, s = 0, c = !1;
	for (let t = 1; t < e.length; t++) {
		for (; e[t].t - e[s].t > a;) s++;
		let n = e[t].mean;
		for (let r = s; r < t; r++) n = Math.min(n, e[r].mean);
		let r = e[t].mean - n >= Yn;
		r && !c && (o = t), c = r;
	}
	let l = e.at(-1), u = o, d = !1;
	if (r !== null && Number.isFinite(r) && r <= l.t) {
		let t = e.findIndex((e) => e.t >= r);
		t >= 0 && (t >= o || e[o].t - r <= a) && (u = Math.max(t, o), d = !0);
	}
	for (let t = u + 1; t < e.length && e[t].t - e[u].t <= a; t++) e[t].mean >= e[u].mean && (u = t);
	let f = e.slice(u);
	if (f.length < 3 || l.t - f[0].t < Xn) return null;
	let p = f.reduce((e, t) => e + t.t, 0) / f.length, m = f.reduce((e, t) => e + t.mean, 0) / f.length, h = 0, g = 0;
	for (let e of f) h += (e.t - p) * (e.mean - m), g += (e.t - p) ** 2;
	if (g === 0) return null;
	let _ = -(h / g) * zn;
	if (!(_ >= Zn)) return null;
	let v = i !== null && l.mean > i ? (l.mean - i) / _ : null;
	return {
		ratePerDay: _,
		sinceWatering: d,
		daysToMin: v !== null && v <= Qn ? v : null
	};
}
function er(e, t, n) {
	let r = I(e, Math.round(t.ratePerDay * 10) / 10, "%"), i = t.daysToMin, a = n == null ? "" : I(e, n, "%");
	return {
		rate: e.t("history.rate", { rate: r }),
		forecast: i === null || !a ? "" : i < 1 ? e.t("history.forecast_soon", { limit: a }) : e.tn(Math.round(i), "history.forecast_one", "history.forecast_other", { limit: a })
	};
}
var tr = {
	"24h": "history.period_24h",
	"7d": "history.period_7d",
	"30d": "history.period_30d",
	"1y": "history.period_1y"
};
function nr(e, t, n, r, i) {
	let a = e.t(tr[n]), o = r[0], s = r.at(-1);
	if (!o || !s) return e.t("history.summary_empty", {
		role: t,
		period: a
	});
	let c = (t) => I(e, Math.round(t * 10) / 10, i);
	return e.t("history.summary", {
		role: t,
		period: a,
		first: c(o.mean),
		last: c(s.mean),
		low: c(Math.min(...r.map((e) => e.min))),
		high: c(Math.max(...r.map((e) => e.max)))
	});
}
function rr(e, t) {
	return {
		min: t?.min ?? null,
		max: e === "battery" ? null : t?.max ?? null,
		target: t?.target ?? null
	};
}
// src/api.ts
var L = class extends Error {
	constructor(e, t, n = {}) {
		super(t), this.code = e, this.details = n, this.name = "ApiError";
	}
};
function ir(e) {
	if (typeof e != "object" || !e) return !1;
	let t = e;
	return typeof t.code == "string" || typeof t.error == "object";
}
async function R(e, t) {
	try {
		let n = await e.connection.sendMessagePromise(t);
		if (!Yt(t, n)) throw new L("invalid_response", "The response is incompatible. Refresh and retry.");
		return n;
	} catch (e) {
		if (e instanceof L) throw e;
		if (ir(e)) {
			let t = e.error?.code ?? e.code ?? "unknown_error";
			throw new L(typeof t == "string" ? t : "unknown_error", "Request failed. Review your input, refresh and retry.");
		}
		throw new L("unknown_error", "Request failed. Refresh and retry when connected.");
	}
}
var z = {
	async careHistory(e, t) {
		let n = await R(e, {
			type: "smart_plants/care/list",
			plant_id: t
		});
		return {
			...n,
			care_photos: vr(n.care_photos)
		};
	},
	async addWatering(e, t, n, r, i) {
		return R(e, {
			type: "smart_plants/care/add_watering",
			plant_id: t,
			expected_revision: n,
			occurred_at: r,
			note: i
		});
	},
	async addCareEvent(e, t, n, r, i, a) {
		return R(e, {
			type: "smart_plants/care/add",
			plant_id: t,
			expected_revision: n,
			kind: r,
			occurred_at: i,
			payload: a
		});
	},
	async editCareEvent(e, t, n, r, i, a, o) {
		return R(e, {
			type: "smart_plants/care/edit",
			plant_id: t,
			expected_revision: n,
			event_id: r,
			kind: i,
			occurred_at: a,
			payload: o
		});
	},
	async deleteCareEvent(e, t, n, r) {
		return R(e, {
			type: "smart_plants/care/delete",
			plant_id: t,
			expected_revision: n,
			event_id: r
		});
	},
	async createCareTask(e, t, n, r) {
		return R(e, {
			type: "smart_plants/care_tasks/create",
			plant_id: t,
			expected_revision: n,
			...r
		});
	},
	async updateCareTask(e, t, n, r, i) {
		return (await R(e, {
			type: "smart_plants/care_tasks/update",
			plant_id: t,
			task_id: n,
			expected_revision: r,
			...i
		})).plant;
	},
	async deleteCareTask(e, t, n, r) {
		return (await R(e, {
			type: "smart_plants/care_tasks/delete",
			plant_id: t,
			task_id: n,
			expected_revision: r
		})).plant;
	},
	async completeCareTask(e, t, n, r, i = {}) {
		return R(e, {
			type: "smart_plants/care_tasks/complete",
			plant_id: t,
			task_id: n,
			expected_revision: r,
			...i
		});
	},
	async skipCareTask(e, t, n, r) {
		return R(e, {
			type: "smart_plants/care_tasks/skip",
			plant_id: t,
			task_id: n,
			expected_revision: r
		});
	},
	async undoSkipCareTask(e, t, n, r, i) {
		return (await R(e, {
			type: "smart_plants/care_tasks/undo_skip",
			plant_id: t,
			task_id: n,
			expected_revision: r,
			previous_skipped_on: i
		})).plant;
	},
	async setRestPeriod(e, t, n, r) {
		return (await R(e, {
			type: "smart_plants/plants/set_rest_period",
			plant_id: t,
			expected_revision: n,
			rest_period: r
		})).plant;
	},
	async setWinterThresholds(e, t, n, r) {
		return (await R(e, {
			type: "smart_plants/plants/set_winter_thresholds",
			plant_id: t,
			expected_revision: n,
			winter_thresholds: r
		})).plant;
	},
	async info(e) {
		let t = await R(e, { type: "smart_plants/panel/info" });
		if (!t || t.api_version !== 1 || t.schema_version !== 1 || !Array.isArray(t.providers) || !t.providers.every((e) => e && typeof e.provider == "string" && typeof e.available == "boolean" && typeof e.search_supported == "boolean") || t.bundle_version !== void 0 && (typeof t.bundle_version != "string" || t.bundle_version.length > 100)) throw new L("version_mismatch", "Panel/API version mismatch. Restart Home Assistant and fully reload the frontend after upgrading.");
		return t;
	},
	startWizard(e) {
		return R(e, { type: "smart_plants/wizard/start" });
	},
	previewWizard(e, t, n, r, i) {
		return R(e, {
			type: "smart_plants/wizard/preview",
			draft_id: t.draft_id,
			draft_token: t.draft_token,
			expected_revision: 0,
			provider: n,
			provider_ref: r,
			locale: i
		});
	},
	async createWizard(e, t) {
		return (await R(e, {
			type: "smart_plants/wizard/create",
			...t
		})).plant;
	},
	async configureMoisture(e, t, n, r) {
		return (await R(e, {
			type: "smart_plants/moisture/configure",
			plant_id: t,
			expected_revision: n,
			moisture: r
		})).plant;
	},
	async evaluation(e, t) {
		return (await R(e, {
			type: "smart_plants/moisture/evaluation",
			plant_id: t
		})).evaluation;
	},
	async plantHealth(e, t) {
		return (await R(e, {
			type: "smart_plants/plants/health",
			plant_id: t
		})).evaluation;
	},
	async areas(e) {
		return ar(await R(e, { type: "config/area_registry/list" }), (e) => typeof e.area_id == "string" && typeof e.name == "string");
	},
	async entities(e) {
		return ar(await R(e, { type: "config/entity_registry/list" }), (e) => typeof e.id == "string" && typeof e.entity_id == "string" && typeof e.unique_id == "string" && typeof e.platform == "string" && (e.device_id === null || typeof e.device_id == "string") && (e.area_id === void 0 || e.area_id === null || typeof e.area_id == "string"));
	},
	async devices(e) {
		return ar(await R(e, { type: "config/device_registry/list" }), (e) => typeof e.id == "string" && (e.area_id === null || typeof e.area_id == "string") && Array.isArray(e.identifiers) && e.identifiers.every((e) => Array.isArray(e) && e.length === 2 && e.every((e) => typeof e == "string")));
	},
	async states(e) {
		return ar(await R(e, { type: "get_states" }), Gt);
	},
	async related(e, t) {
		return yr(await R(e, {
			type: "search/related",
			item_type: "device",
			item_id: t
		}));
	},
	async relatedToEntity(e, t) {
		return yr(await R(e, {
			type: "search/related",
			item_type: "entity",
			item_id: t
		}));
	},
	async statistics(e, t, n, r, i) {
		let a = Un(await R(e, {
			type: "recorder/statistics_during_period",
			start_time: n.toISOString(),
			statistic_ids: [t],
			period: r,
			types: [
				"mean",
				"min",
				"max"
			],
			...i ? { units: i } : {}
		}), t);
		if (!a) throw new L("invalid_response", "The statistics response is incompatible. Refresh and retry.");
		return a;
	},
	async subscribeRegistry(e, t) {
		let n = [];
		try {
			if (e.connection.subscribeEvents) for (let r of [
				"area_registry_updated",
				"device_registry_updated",
				"entity_registry_updated",
				"smart_plants_archive_updated"
			]) n.push(await e.connection.subscribeEvents(t, r));
		} catch (e) {
			throw n.forEach((e) => e()), e;
		}
		return () => n.forEach((e) => e());
	},
	async searchSpecies(e, t, n, r, i = 20) {
		return (await R(e, {
			type: "smart_plants/species/search",
			provider: t,
			query: n,
			locale: r,
			limit: i
		})).results;
	},
	async previewSpecies(e, t, n, r, i) {
		return R(e, {
			type: "smart_plants/species/preview",
			provider: t,
			provider_ref: n,
			locale: r,
			plant_id: i
		});
	},
	async previewSpeciesRefresh(e, t, n) {
		return R(e, {
			type: "smart_plants/species/refresh_preview",
			plant_id: t,
			locale: n
		});
	},
	async applySpecies(e, t, n, r, i, a) {
		return (await R(e, {
			type: "smart_plants/species/apply",
			plant_id: t,
			expected_revision: n,
			preview_token: r,
			provider: i,
			operation: a,
			confirmed: !0
		})).plant;
	},
	async roles(e) {
		return (await R(e, { type: "smart_plants/roles/list" })).roles;
	},
	async setThresholdOverrides(e, t, n, r, i) {
		return (await R(e, {
			type: "smart_plants/roles/set_threshold_overrides",
			plant_id: t,
			expected_revision: n,
			role: r,
			values: i
		})).plant;
	},
	async setRoleSources(e, t, n, r, i) {
		return (await R(e, {
			type: "smart_plants/roles/set_sources",
			plant_id: t,
			expected_revision: n,
			role: r,
			sources: i
		})).plant;
	},
	async setRolePrimary(e, t, n, r, i) {
		return (await R(e, {
			type: "smart_plants/roles/set_primary",
			plant_id: t,
			expected_revision: n,
			role: r,
			primary_entity_id: i
		})).plant;
	},
	async setRoleAggregation(e, t, n, r, i) {
		return (await R(e, {
			type: "smart_plants/roles/set_aggregation",
			plant_id: t,
			expected_revision: n,
			role: r,
			aggregation: i
		})).plant;
	},
	async setRoleStaleAfter(e, t, n, r, i) {
		return (await R(e, {
			type: "smart_plants/roles/set_stale_after",
			plant_id: t,
			expected_revision: n,
			role: r,
			stale_after_seconds: i
		})).plant;
	},
	async overview(e) {
		let t = await R(e, { type: "smart_plants/plants/overview" });
		if (!Array.isArray(t?.plants)) throw new L("invalid_response", "Invalid plant overview response.");
		return t.plants.map(bn).filter((e) => e !== null);
	},
	async list(e) {
		return (await z.listWithArchive(e)).plants;
	},
	async listWithArchive(e) {
		let t = await R(e, { type: "smart_plants/plants/list" }), n = t.archived_count, { plants: r, rejected: i } = Nt(t.plants);
		return {
			plants: r,
			rejected: i,
			archivedCount: typeof n == "number" && Number.isInteger(n) && n > 0 ? n : 0,
			photoMeta: cr(t.photo_meta)
		};
	},
	async archive(e, t, n) {
		return (await R(e, {
			type: "smart_plants/plants/archive",
			plant_id: t,
			expected_revision: n
		})).archived;
	},
	async archiveList(e) {
		let t = await R(e, { type: "smart_plants/archive/list" });
		if (!Array.isArray(t?.plants)) throw new L("invalid_response", "Invalid archive response.");
		return {
			plants: t.plants,
			photoMeta: cr(t.photo_meta)
		};
	},
	async archiveGet(e, t) {
		let n = await R(e, {
			type: "smart_plants/archive/get",
			plant_id: t
		});
		return {
			...n.plant,
			care_photos: vr(n.care_photos)
		};
	},
	async restoreCheck(e, t) {
		return R(e, {
			type: "smart_plants/archive/restore_check",
			plant_id: t
		});
	},
	async restore(e, t, n, r, i, a) {
		return (await R(e, {
			type: "smart_plants/archive/restore",
			plant_id: t,
			expected_revision: n,
			name: r,
			include_sources_in_use: i,
			expected_name_taken: a.name_taken,
			expected_sources_in_use: a.sources_in_use.map((e) => e.entity_id)
		})).plant;
	},
	async deleteArchived(e, t, n) {
		await R(e, {
			type: "smart_plants/archive/delete",
			plant_id: t,
			expected_revision: n
		});
	},
	async create(e, t) {
		return (await R(e, {
			type: "smart_plants/plants/create",
			...t
		})).plant;
	},
	async update(e, t) {
		return (await R(e, {
			type: "smart_plants/plants/update",
			...t
		})).plant;
	},
	async disable(e, t, n) {
		return (await R(e, {
			type: "smart_plants/plants/disable",
			plant_id: t,
			expected_revision: n
		})).plant;
	},
	async reenable(e, t, n) {
		return (await R(e, {
			type: "smart_plants/plants/reenable",
			plant_id: t,
			expected_revision: n
		})).plant;
	},
	async snooze(e, t, n, r) {
		return (await R(e, {
			type: "smart_plants/plants/snooze",
			plant_id: t,
			expected_revision: n,
			until: r
		})).plant;
	},
	async snoozeMany(e, t) {
		return R(e, {
			type: "smart_plants/plants/snooze_many",
			until: t
		});
	},
	async restoreSnoozes(e, t, n) {
		let r = await R(e, {
			type: "smart_plants/plants/restore_snoozes",
			snoozes: t,
			expected: n
		});
		return {
			plants: r.plants,
			skipped: r.skipped ?? []
		};
	},
	async setArea(e, t, n, r) {
		return (await R(e, {
			type: "smart_plants/plants/set_area",
			plant_id: t,
			expected_revision: n,
			area_id: r
		})).plant;
	},
	async delete(e, t, n) {
		await R(e, {
			type: "smart_plants/plants/delete",
			plant_id: t,
			expected_revision: n
		});
	},
	async fetchImage(e, t, n, r, i) {
		let a = `/api/smart_plants/plants/${encodeURIComponent(t)}/image?v=${encodeURIComponent(n)}${i ? `&size=${i}` : ""}`, o, s = { method: "GET" };
		r && (s.signal = r);
		try {
			o = await mr(e, a, s);
		} catch (e) {
			throw e instanceof DOMException && e.name === "AbortError" ? e : new L("unknown_error", "Image request failed. Retry when connected.");
		}
		if (!o.ok) throw new L("unknown_error", `HTTP ${o.status}`);
		let c = await o.blob();
		if (c.type !== "image/webp" || c.size === 0) throw new L("invalid_response", "The image response is incompatible. Refresh and retry.");
		return c;
	},
	async fetchCarePhoto(e, t, n, r, i, a, o) {
		let s = { method: "GET" };
		o && (s.signal = o);
		let c;
		try {
			c = await mr(e, `${lr(t, n)}/${encodeURIComponent(r)}?size=${a}&v=${encodeURIComponent(i)}`, s);
		} catch (e) {
			throw e instanceof DOMException && e.name === "AbortError" ? e : new L("unknown_error", "Photo request failed. Retry when connected.");
		}
		if (!c.ok) throw new L(c.status === 404 ? "not_found" : "unknown_error", `HTTP ${c.status}`);
		let l = await c.blob();
		if (l.type !== "image/webp" || l.size === 0) throw new L("invalid_response", "The photo response is incompatible. Refresh and retry.");
		return l;
	},
	uploadCarePhoto(e, t, n, r, i, a = {}) {
		return hr(e, `${lr(t, n)}?expected_revision=${r}${a.allowLowDisk ? "&allow_low_disk=1" : ""}${a.photoKey ? `&photo_key=${a.photoKey}` : ""}`, i, i.type, a, (e, r) => gr(e, r, t, n));
	},
	uploadPhotoNote(e, t, n, r, i, a, o = {}) {
		let s = new FormData();
		return s.append("photo", a, a.name || "photo"), s.append("expected_revision", String(n)), s.append("occurred_at", r), s.append("text", i), o.allowLowDisk && s.append("allow_low_disk", "1"), hr(e, `/api/smart_plants/plants/${encodeURIComponent(t)}/care/photos${o.photoKey ? `?photo_key=${o.photoKey}` : ""}`, s, null, o, (e, n) => {
			let r = gr(e, n, t, null);
			if (r.event.kind !== "note") throw new L("invalid_response", "The photo response is incompatible. Refresh before retrying.");
			return r;
		});
	},
	async findPhotoNote(e, t, n, r) {
		let i, a = { method: "POST" };
		r && (a.signal = r);
		try {
			i = await mr(e, `/api/smart_plants/plants/${encodeURIComponent(t)}/care/photos?photo_key=${n}&replay_only=1`, a);
		} catch {
			throw new L("unknown_error", "Photo request failed. Retry when connected.");
		}
		let o = gr(i.status, await i.text(), t, null);
		if (o.event.kind !== "note") throw new L("invalid_response", "The photo response is incompatible. Refresh before retrying.");
		return o;
	},
	async deleteCarePhoto(e, t, n, r, i) {
		let a;
		try {
			a = await mr(e, `${lr(t, n)}/${encodeURIComponent(r)}?expected_revision=${i}`, { method: "DELETE" });
		} catch {
			throw new L("unknown_error", "Photo request failed. Retry when connected.");
		}
		return gr(a.status, await a.text(), t, n);
	},
	async uploadImage(e, t, n, r) {
		return br(e, `/api/smart_plants/plants/${encodeURIComponent(t)}/image?expected_revision=${n}`, {
			method: "POST",
			plantId: t,
			body: r,
			contentType: r.type
		});
	},
	async deleteImage(e, t, n) {
		return br(e, `/api/smart_plants/plants/${encodeURIComponent(t)}/image?expected_revision=${n}`, {
			method: "DELETE",
			plantId: t
		});
	}
};
function ar(e, t) {
	if (!Array.isArray(e)) throw new L("invalid_response", "Home Assistant registry/state response is incompatible. Reload and retry.");
	return e.filter((e) => typeof e == "object" && !!e && !Array.isArray(e) && t(e));
}
var or = /^[0-9a-f]{32}$/, sr = /^[A-Za-z0-9+/]+={0,2}$/;
function cr(e) {
	let t = {};
	if (typeof e != "object" || !e || Array.isArray(e)) return t;
	for (let [n, r] of Object.entries(e)) {
		let e = typeof r == "object" && r ? r.thumbhash : void 0;
		or.test(n) && typeof e == "string" && e.length <= 64 && sr.test(e) && (t[n] = { thumbhash: e });
	}
	return t;
}
var lr = (e, t) => `/api/smart_plants/plants/${encodeURIComponent(e)}/care/${encodeURIComponent(t)}/photos`;
function ur(e) {
	return e.auth?.accessToken ? { Authorization: `Bearer ${e.auth.accessToken}` } : {};
}
var dr = /* @__PURE__ */ new WeakMap();
function fr(e, t) {
	let n = e.auth;
	if (!n?.refreshAccessToken) return Promise.resolve(!1);
	if (n.accessToken !== t) return Promise.resolve(!0);
	let r = dr.get(n);
	return r || (r = n.refreshAccessToken().then(() => !0, () => !1).finally(() => dr.delete(n)), dr.set(n, r)), r;
}
function pr(e, t) {
	return t ? new Promise((n, r) => {
		let i = () => r(new DOMException("The request was cancelled.", "AbortError"));
		t.aborted ? i() : (t.addEventListener("abort", i, { once: !0 }), e.then(n, r).finally(() => t.removeEventListener("abort", i)));
	}) : e;
}
async function mr(e, t, n) {
	e.auth?.expired && await pr(fr(e, e.auth.accessToken), n.signal);
	let r = e.auth?.accessToken, i = () => fetch(t, {
		...n,
		headers: {
			...n.headers,
			...ur(e)
		},
		credentials: "same-origin"
	}), a = await i();
	return a.status !== 401 || !await pr(fr(e, r), n.signal) ? a : i();
}
function hr(e, t, n, r, i, a) {
	let o = i.timeoutMs ?? 6e4;
	return new Promise((s, c) => {
		let l = globalThis.XMLHttpRequest, u, d, f = !1, p = !1, m = !1, h = (e) => {
			f || (f = !0, clearTimeout(d), i.signal?.removeEventListener("abort", _), e());
		}, g = () => {
			clearTimeout(d), f || (d = setTimeout(() => h(() => {
				u?.abort(), c(new L("upload_timeout", "The upload timed out.", { sent: p }));
			}), p ? i.responseTimeoutMs ?? 18e4 : o));
		}, _ = () => h(() => {
			u?.abort(), c(new DOMException("The upload was cancelled.", "AbortError"));
		}), v = () => {
			let o = new l();
			u = o, p = !1;
			let d = e.auth?.accessToken, _ = () => h(() => {
				try {
					s(a(o.status, o.responseText));
				} catch (e) {
					c(e);
				}
			});
			o.open("POST", t);
			for (let [t, n] of Object.entries(ur(e))) o.setRequestHeader(t, n);
			r && o.setRequestHeader("Content-Type", r), o.upload.onprogress = (e) => {
				u === o && (e.lengthComputable && e.total > 0 && e.loaded >= e.total && (p = !0), g(), e.lengthComputable && e.total > 0 && i.onProgress?.(Math.min(1, e.loaded / e.total)));
			}, o.upload.onload = () => {
				u === o && (p = !0, g());
			}, o.onerror = () => {
				u === o && h(() => c(new L("unknown_error", "Photo upload failed. Retry when connected.")));
			}, o.onload = () => {
				o.status !== 401 || m ? _() : (m = !0, u = void 0, p = !1, g(), fr(e, d).then((e) => {
					f || (e ? (i.onProgress?.(0), v()) : _());
				}));
			}, g(), o.send(n);
		};
		i.signal?.aborted ? c(new DOMException("The upload was cancelled.", "AbortError")) : (i.signal?.addEventListener("abort", _, { once: !0 }), e.auth?.expired ? (g(), fr(e, e.auth.accessToken).then(() => {
			f || v();
		})) : v());
	});
}
function gr(e, t, n, r) {
	let i = null;
	if (t) try {
		i = JSON.parse(t);
	} catch {
		i = null;
	}
	if (e < 200 || e >= 300) {
		let t = typeof i == "object" && i ? i.error : void 0, n = typeof t == "object" && t ? t : {}, r = typeof n.code == "string" ? n.code : "unknown_error";
		if (e === 413) throw new L(typeof n.code == "string" ? "photo_too_large" : "upload_too_large", "The photo is too large.");
		let { code: a, message: o, ...s } = n, c = typeof n.message == "string" ? n.message : "";
		throw new L(r === "invalid_format" ? s.field === "occurred_at" || /occurred_at|in the future/.test(c) ? "invalid_date" : "invalid_image" : r, "Photo request failed.", s);
	}
	let a = typeof i == "object" && i ? i : {}, o = a.plant, s = a.event;
	if (!vt(o) || o.id !== n || !Pt(s) || r !== null && s.id !== r || !o.care_events?.some((e) => e.id === s.id)) throw new L("invalid_response", "The photo response is incompatible. Refresh before retrying.");
	return {
		plant: o,
		event: s,
		carePhotos: vr(a.care_photos)
	};
}
var _r = /^[0-9a-f]{8,64}$/;
function vr(e) {
	let t = {};
	if (typeof e != "object" || !e || Array.isArray(e)) return t;
	for (let [n, r] of Object.entries(e)) {
		if (!or.test(n) || typeof r != "object" || !r) continue;
		let { w: e, h: i, thumbhash: a, added_at: o, v: s } = r;
		typeof e != "number" || typeof i != "number" || !Number.isInteger(e) || !Number.isInteger(i) || e < 1 || i < 1 || typeof s == "string" && _r.test(s) && typeof o == "string" && (t[n] = {
			w: e,
			h: i,
			thumbhash: typeof a == "string" && a.length <= 64 && sr.test(a) ? a : null,
			added_at: o,
			v: s
		});
	}
	return t;
}
function yr(e) {
	let t = typeof e == "object" && e ? e.automation : void 0;
	return Array.isArray(t) ? t.filter((e) => typeof e == "string") : [];
}
async function br(e, t, n) {
	let r = {};
	n.contentType && (r["Content-Type"] = n.contentType);
	let i = {
		method: n.method,
		headers: r
	};
	n.body !== void 0 && (i.body = n.body);
	let a;
	try {
		a = await mr(e, t, i);
	} catch {
		throw new L("unknown_error", "Image request failed. Retry when connected.");
	}
	let o = await a.text(), s = null;
	if (o) try {
		s = JSON.parse(o);
	} catch {
		s = null;
	}
	if (!a.ok) {
		let e = s?.error?.code ?? (a.status === 413 ? "upload_too_large" : "unknown_error"), t = e === "invalid_format" ? "invalid_image" : e;
		throw new L(typeof t == "string" ? t : "unknown_error", "Image request failed. Use a valid JPEG, PNG or WebP up to 5 MiB and 2048 × 2048 pixels.");
	}
	let c = s;
	if (!c || !vt(c.plant) || c.plant.id !== n.plantId) throw new L("invalid_response", "The image response is incompatible. Refresh before retrying.");
	return c.plant;
}
// src/translations/de.ts
var xr = {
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
	"placement.indoor": "drinnen",
	"placement.outdoor": "draußen",
	"placement.balcony": "Balkon",
	"placement.greenhouse": "Gewächshaus",
	"placement.covered_outdoor": "draußen überdacht",
	"placement.dormant_storage": "Winterquartier",
	"watering_detection.label": "Gießen erkennen",
	"watering_detection.follow_on": "Wie der Standort (an)",
	"watering_detection.follow_off": "Wie der Standort (aus)",
	"watering_detection.on": "An",
	"watering_detection.off": "Aus",
	"exposure.label": "Sonneneinstrahlung",
	"exposure.full_sun": "volle Sonne",
	"exposure.partial_sun": "Halbschatten",
	"exposure.shade": "Schatten",
	"rain_exposure.label": "Regen",
	"rain_exposure.none": "kein Regen",
	"rain_exposure.partial": "teilweise",
	"rain_exposure.full": "voll",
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
	"care.filter_empty": "Keine Einträge.",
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
	"more_details.secondary": "Standort, Anschaffungsdatum, Kategorie und Tags",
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
	"care_form.close": "Schließen"
}, Sr = {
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
	"placement.indoor": "indoor",
	"placement.outdoor": "outdoor",
	"placement.balcony": "balcony",
	"placement.greenhouse": "greenhouse",
	"placement.covered_outdoor": "covered outdoor",
	"placement.dormant_storage": "dormant storage",
	"watering_detection.label": "Detect waterings",
	"watering_detection.follow_on": "Follow placement (on)",
	"watering_detection.follow_off": "Follow placement (off)",
	"watering_detection.on": "On",
	"watering_detection.off": "Off",
	"exposure.label": "Sun exposure",
	"exposure.full_sun": "full sun",
	"exposure.partial_sun": "partial sun",
	"exposure.shade": "shade",
	"rain_exposure.label": "Rain exposure",
	"rain_exposure.none": "none",
	"rain_exposure.partial": "partial",
	"rain_exposure.full": "full",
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
	"care.filter_empty": "No entries.",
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
	"more_details.secondary": "Placement, date acquired, category and tags",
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
	"winter.when_both": "Apply during the rest period ({months}) or while the placement is dormant storage.",
	"winter.when_rest": "Apply during the rest period ({months}).",
	"winter.when_storage": "Apply while the placement is dormant storage.",
	"winter.next": "Next: from {date} (rest period).",
	"winter.never": "Set a rest period or dormant storage to use them.",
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
	"winter.chip_storage": "Winter values · dormant storage",
	"winter.reason_rest": "Winter values apply during the rest period ({months}):",
	"winter.reason_storage": "Winter values apply in dormant storage:",
	"winter.reason_storage_rest": "Winter values apply in dormant storage and during the rest period ({months}):",
	"winter.paused": "They don't apply while the plant is paused.",
	"winter.range_tooltip": "Winter value. Normally {normal}.",
	"winter.icon_label": "Winter values apply",
	"winter.hint_storage": "In dormant storage?",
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
	"care_form.close": "Close"
}, Cr = {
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
	"placement.indoor": "in casa",
	"placement.outdoor": "all'aperto",
	"placement.balcony": "balcone",
	"placement.greenhouse": "serra",
	"placement.covered_outdoor": "all'aperto al riparo",
	"placement.dormant_storage": "ricovero invernale",
	"watering_detection.label": "Rileva le annaffiature",
	"watering_detection.follow_on": "Come la posizione (attivo)",
	"watering_detection.follow_off": "Come la posizione (spento)",
	"watering_detection.on": "Attivo",
	"watering_detection.off": "Spento",
	"exposure.label": "Esposizione al sole",
	"exposure.full_sun": "pieno sole",
	"exposure.partial_sun": "sole parziale",
	"exposure.shade": "ombra",
	"rain_exposure.label": "Esposizione alla pioggia",
	"rain_exposure.none": "nessuna",
	"rain_exposure.partial": "parziale",
	"rain_exposure.full": "totale",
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
	"care.filter_empty": "Nessuna voce.",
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
	"more_details.secondary": "Posizione, data di acquisto, categoria e tag",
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
	"care_form.close": "Chiudi"
}, wr = [
	"en",
	"de",
	"it"
], Tr = {
	en: Sr,
	de: xr,
	it: Cr
};
function B(e) {
	return Object.hasOwn(Sr, e);
}
function Er(e, t = wr) {
	let n = (e?.locale?.language || e?.language || "en").toLowerCase().split(/[-_]/)[0] ?? "en";
	return t.includes(n) ? n : "en";
}
function Dr(e) {
	if (!e) return;
	let t = e.replaceAll("_", "-");
	try {
		return Intl.getCanonicalLocales(t)[0];
	} catch {
		return;
	}
}
function Or(e, t) {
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
function kr(e) {
	if (e?.time_format === "12") return !0;
	if (e?.time_format === "24") return !1;
}
function Ar(e, t, n) {
	return t ? e.replace(/\{(\w+)\}/g, (e, r) => {
		if (!Object.hasOwn(t, r)) return e;
		let i = t[r];
		return typeof i == "number" ? n(i) : i;
	}) : e;
}
var jr = /* @__PURE__ */ new Map();
function Mr(e, t = Tr) {
	let n = Er(e, Object.keys(t)), r = e?.locale, i = e?.config?.unit_system?.temperature === "°F" ? "°F" : "°C", a = t === Tr ? JSON.stringify([
		i,
		n,
		e?.language,
		r?.language,
		r?.number_format,
		r?.time_format,
		r?.date_format
	]) : null, o = a ? jr.get(a) : void 0;
	if (o) return o;
	let s = Dr(r?.language || e?.language) ?? n, { locales: c, grouping: l } = Or(r, s), u = l ? "min2" : !1, d = r?.date_format === "system" ? void 0 : [s], f = /* @__PURE__ */ new Map(), p = (e, t = {}) => {
		let n = JSON.stringify(t), r = f.get(n);
		return r || (r = new Intl.NumberFormat(c, {
			maximumFractionDigits: 2,
			useGrouping: u,
			...t
		}), f.set(n, r)), r.format(e);
	}, m = t[n] ?? t.en, h = t.en, g = (e, t) => Ar(m[e] ?? h[e] ?? e, t, (e) => p(e)), _ = new Intl.PluralRules(n), v = new Intl.PluralRules("en"), y = (e, t, n, r) => {
		let i = {
			...r,
			count: e
		}, a = _.select(e), o = n.endsWith("_other") ? n.slice(0, -6) : null, s = (o !== null && t === `${o}_one` ? m[`${o}_${a}`] : m[a === "one" ? t : n]) ?? m[n];
		return s === void 0 ? g(v.select(e) === "one" ? t : n, i) : Ar(s, i, (e) => p(e));
	}, b = new Intl.DateTimeFormat(d, {
		dateStyle: "medium",
		timeZone: "UTC"
	}), x = {
		hour: "numeric",
		minute: "2-digit"
	}, S = kr(r);
	S !== void 0 && (x.hour12 = S);
	let C = new Intl.DateTimeFormat(d, {
		...x,
		year: "numeric",
		month: "short",
		day: "numeric",
		timeZone: "UTC"
	}), w = new Intl.DateTimeFormat(d, {
		...x,
		timeZone: "UTC"
	}), T = /* @__PURE__ */ new Map(), E = new Intl.DateTimeFormat(d, {
		...x,
		year: "numeric",
		month: "short",
		day: "numeric"
	}), ee = {
		language: n,
		temperatureUnit: i,
		t: g,
		tn: y,
		number: p,
		percent: (e) => g("format.percent", { value: e }),
		date: (e) => {
			let t = /^(\d{4})-(\d\d)-(\d\d)$/.exec(e);
			return t ? b.format(Date.UTC(Number(t[1]), Number(t[2]) - 1, Number(t[3]))) : e;
		},
		recordedDateTime: (e) => {
			let t = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)(?::\d\d(?:\.\d+)?)?(Z|[+-]\d\d:\d\d)$/.exec(e);
			if (!t) return e;
			let n = Date.UTC(Number(t[1]), Number(t[2]) - 1, Number(t[3]), Number(t[4]), Number(t[5]));
			return g("format.recorded_date_time", {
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
			return i || (i = new Intl.DateTimeFormat(d, {
				...t,
				timeZone: "UTC"
			}), T.set(r, i)), i.format(Date.UTC(Number(n[1]), Number(n[2]) - 1, Number(n[3] ?? "1")));
		},
		dateTime: (e) => {
			let t = Date.parse(e);
			return Number.isFinite(t) ? E.format(t) : e;
		}
	};
	return a && jr.set(a, ee), ee;
}
var V = Mr(), H = [
	"min",
	"target",
	"max"
], Nr = {
	min: 15,
	target: 35,
	max: 55
}, Pr = [
	"indoor",
	"outdoor",
	"balcony",
	"greenhouse",
	"covered_outdoor",
	"dormant_storage"
], Fr = ["indoor", "greenhouse"];
function Ir(e, t) {
	return typeof e == "boolean" ? e : t !== null && Fr.includes(t.mode);
}
var Lr = [
	"temperature_stress",
	"humidity_stress",
	"soil_temperature_stress",
	"co2_stress",
	"low_light",
	"low_battery",
	"conductivity_stress"
];
function Rr(e, t = V) {
	let n = `section.health_contributor.${e}`;
	return B(n) ? t.t(n) : e.replaceAll("_", " ");
}
function zr(e, t = V) {
	let n = `section.confidence_${e}`;
	return t.t(B(n) ? n : "section.confidence_other");
}
function Br(e, t = V) {
	let n = `section.confidence_label_${e}`;
	return B(n) ? t.t(n) : e;
}
function Vr(e, t = V) {
	return t.t(`problem.${e}`);
}
var Hr = {
	temperature_stress: [
		{
			key: "cold_threshold_celsius",
			label: "threshold_label.cold_threshold",
			unit: "°C"
		},
		{
			key: "cold_clear_celsius",
			label: "threshold_label.cold_clear",
			unit: "°C"
		},
		{
			key: "hot_clear_celsius",
			label: "threshold_label.hot_clear",
			unit: "°C"
		},
		{
			key: "hot_threshold_celsius",
			label: "threshold_label.hot_threshold",
			unit: "°C"
		}
	],
	humidity_stress: [
		{
			key: "dry_threshold_percent",
			label: "threshold_label.dry_threshold",
			unit: "%"
		},
		{
			key: "dry_clear_percent",
			label: "threshold_label.dry_clear",
			unit: "%"
		},
		{
			key: "damp_clear_percent",
			label: "threshold_label.damp_clear",
			unit: "%"
		},
		{
			key: "damp_threshold_percent",
			label: "threshold_label.damp_threshold",
			unit: "%"
		}
	],
	soil_temperature_stress: [
		{
			key: "cold_threshold_celsius",
			label: "threshold_label.cold_threshold",
			unit: "°C"
		},
		{
			key: "cold_clear_celsius",
			label: "threshold_label.cold_clear",
			unit: "°C"
		},
		{
			key: "hot_clear_celsius",
			label: "threshold_label.hot_clear",
			unit: "°C"
		},
		{
			key: "hot_threshold_celsius",
			label: "threshold_label.hot_threshold",
			unit: "°C"
		}
	],
	co2_stress: [{
		key: "threshold_ppm",
		label: "threshold_label.high_threshold",
		unit: "ppm"
	}, {
		key: "clear_ppm",
		label: "threshold_label.high_clear",
		unit: "ppm"
	}],
	low_light: [{
		key: "target_lux",
		label: "threshold_label.target",
		unit: "lx"
	}, {
		key: "clear_lux",
		label: "threshold_label.clear",
		unit: "lx"
	}],
	low_battery: [{
		key: "threshold_percent",
		label: "threshold_label.low_threshold",
		unit: "%"
	}, {
		key: "clear_percent",
		label: "threshold_label.low_clear",
		unit: "%"
	}],
	conductivity_stress: [
		{
			key: "low_threshold_micro_siemens_per_cm",
			label: "threshold_label.low_threshold",
			unit: "µS/cm"
		},
		{
			key: "low_clear_micro_siemens_per_cm",
			label: "threshold_label.low_clear",
			unit: "µS/cm"
		},
		{
			key: "high_clear_micro_siemens_per_cm",
			label: "threshold_label.high_clear",
			unit: "µS/cm"
		},
		{
			key: "high_threshold_micro_siemens_per_cm",
			label: "threshold_label.high_threshold",
			unit: "µS/cm"
		}
	]
}, Ur = {
	cold_threshold_celsius: 10,
	cold_clear_celsius: 12,
	hot_clear_celsius: 32,
	hot_threshold_celsius: 35
}, Wr = [
	"cold_threshold_celsius",
	"cold_clear_celsius",
	"hot_clear_celsius",
	"hot_threshold_celsius"
], Gr = -40, Kr = 80, qr = .5, Jr = 1;
function Yr(e) {
	return e >= 0 ? Math.floor(e * 10 + .5) / 10 : -(Math.floor(-e * 10 + .5) / 10);
}
function Xr(e) {
	let t = e.trim();
	if (t === "") return null;
	let n = Number(t);
	if (!Number.isFinite(n)) return "invalid";
	let r = Yr(n);
	return r < Gr || r > Kr ? "invalid" : r;
}
function Zr(e, t = V, n = Ur) {
	let r = {};
	for (let n of Wr) {
		let a = Xr(e[n]);
		if (a === "invalid") return {
			values: {},
			error: t.t("threshold_error.temperature_stress", i(t, !1))
		};
		r[n] = a;
	}
	let a = r, o = (e) => a[e] ?? n[e], s = o("cold_threshold_celsius"), c = o("cold_clear_celsius"), l = o("hot_clear_celsius"), u = o("hot_threshold_celsius");
	return !(s < c && c < l && l < u) || c - s < qr || u - l < qr || l - c < Jr ? {
		values: a,
		error: t.t("threshold_error.temperature_stress", i(t, !1))
	} : {
		values: a,
		error: null
	};
}
function Qr(e) {
	let t = {
		cold_threshold_celsius: "",
		cold_clear_celsius: "",
		hot_clear_celsius: "",
		hot_threshold_celsius: ""
	};
	if (!e) return t;
	for (let n of Wr) {
		let r = e[n];
		t[n] = r == null ? "" : String(r);
	}
	return t;
}
var $r = {
	dry_threshold_percent: 25,
	dry_clear_percent: 30,
	damp_clear_percent: 80,
	damp_threshold_percent: 85
}, ei = [
	"dry_threshold_percent",
	"dry_clear_percent",
	"damp_clear_percent",
	"damp_threshold_percent"
], ti = 0, ni = 100, ri = 1, ii = 5;
function ai(e) {
	let t = e.trim();
	if (t === "") return null;
	let n = Number(t);
	if (!Number.isFinite(n)) return "invalid";
	let r = Yr(n);
	return r < ti || r > ni ? "invalid" : r;
}
function oi(e, t = V, n = $r) {
	let r = {};
	for (let n of ei) {
		let i = ai(e[n]);
		if (i === "invalid") return {
			values: {},
			error: t.t("threshold_error.humidity_stress")
		};
		r[n] = i;
	}
	let i = r, a = (e) => i[e] ?? n[e], o = a("dry_threshold_percent"), s = a("dry_clear_percent"), c = a("damp_clear_percent"), l = a("damp_threshold_percent");
	return !(o < s && s < c && c < l) || s - o < ri || l - c < ri || c - s < ii ? {
		values: i,
		error: t.t("threshold_error.humidity_stress")
	} : {
		values: i,
		error: null
	};
}
function si(e) {
	let t = {}, n = {};
	if (e.source_status !== "provider") return {
		temperature: t,
		humidity: n
	};
	let r = Ur, i = $r;
	typeof e.min_temperature == "number" && Object.assign(t, {
		cold_threshold_celsius: e.min_temperature,
		cold_clear_celsius: e.min_temperature + r.cold_clear_celsius - r.cold_threshold_celsius
	}), typeof e.max_temperature == "number" && Object.assign(t, {
		hot_threshold_celsius: e.max_temperature,
		hot_clear_celsius: e.max_temperature - (r.hot_threshold_celsius - r.hot_clear_celsius)
	});
	let a = e.threshold_defaults.humidity;
	return typeof a?.min == "number" && Object.assign(n, {
		dry_threshold_percent: a.min,
		dry_clear_percent: a.min + i.dry_clear_percent - i.dry_threshold_percent
	}), typeof a?.max == "number" && Object.assign(n, {
		damp_threshold_percent: a.max,
		damp_clear_percent: a.max - (i.damp_threshold_percent - i.damp_clear_percent)
	}), {
		temperature: t,
		humidity: n
	};
}
function ci(e, t) {
	let n = si(e), r = (e, n) => {
		let r = t?.roles?.[e], i = r && typeof r == "object" ? r.stress_threshold_overrides : void 0;
		return Object.fromEntries(n.map((e) => {
			let t = i && typeof i == "object" ? i[e] : void 0;
			return [e, typeof t == "number" ? String(t) : ""];
		}));
	}, i = [];
	return Object.keys(n.temperature).length && Zr(r("temperature", Wr), V, {
		...Ur,
		...n.temperature
	}).error && i.push("temperature"), Object.keys(n.humidity).length && oi(r("humidity", ei), V, {
		...$r,
		...n.humidity
	}).error && i.push("humidity"), i;
}
function li(e) {
	let t = {
		dry_threshold_percent: "",
		dry_clear_percent: "",
		damp_clear_percent: "",
		damp_threshold_percent: ""
	};
	if (!e) return t;
	for (let n of ei) {
		let r = e[n];
		t[n] = r == null ? "" : String(r);
	}
	return t;
}
var ui = {
	low_threshold_micro_siemens_per_cm: 350,
	low_clear_micro_siemens_per_cm: 500,
	high_clear_micro_siemens_per_cm: 1800,
	high_threshold_micro_siemens_per_cm: 2e3
}, di = [
	"low_threshold_micro_siemens_per_cm",
	"low_clear_micro_siemens_per_cm",
	"high_clear_micro_siemens_per_cm",
	"high_threshold_micro_siemens_per_cm"
], fi = 0, pi = 1e4, mi = 10, hi = 50;
function gi(e) {
	let t = e.trim();
	if (t === "") return null;
	let n = Number(t);
	if (!Number.isFinite(n)) return "invalid";
	let r = Yr(n);
	return r < fi || r > pi ? "invalid" : r;
}
function _i(e, t = V) {
	let n = {};
	for (let r of di) {
		let i = gi(e[r]);
		if (i === "invalid") return {
			values: {},
			error: t.t("threshold_error.conductivity_stress")
		};
		n[r] = i;
	}
	let r = n, i = (e) => r[e] ?? ui[e], a = i("low_threshold_micro_siemens_per_cm"), o = i("low_clear_micro_siemens_per_cm"), s = i("high_clear_micro_siemens_per_cm"), c = i("high_threshold_micro_siemens_per_cm");
	return !(a < o && o < s && s < c) || o - a < mi || c - s < mi || s - o < hi ? {
		values: r,
		error: t.t("threshold_error.conductivity_stress")
	} : {
		values: r,
		error: null
	};
}
function vi(e) {
	let t = {
		low_threshold_micro_siemens_per_cm: "",
		low_clear_micro_siemens_per_cm: "",
		high_clear_micro_siemens_per_cm: "",
		high_threshold_micro_siemens_per_cm: ""
	};
	if (!e) return t;
	for (let n of di) {
		let r = e[n];
		t[n] = r == null ? "" : String(r);
	}
	return t;
}
var yi = {
	threshold_ppm: 5e3,
	clear_ppm: 4e3
}, bi = ["threshold_ppm", "clear_ppm"], xi = 0, Si = 1e4, Ci = 100;
function wi(e) {
	return e >= 0 ? Math.floor(e + .5) : -Math.floor(-e + .5);
}
function Ti(e) {
	let t = e.trim();
	if (t === "") return null;
	let n = Number(t);
	if (!Number.isFinite(n)) return "invalid";
	let r = wi(n);
	return r < xi || r > Si ? "invalid" : r;
}
function Ei(e, t = V) {
	let n = {};
	for (let r of bi) {
		let i = Ti(e[r]);
		if (i === "invalid") return {
			values: {},
			error: t.t("threshold_error.co2_stress")
		};
		n[r] = i;
	}
	let r = n, i = (e) => r[e] ?? yi[e], a = i("clear_ppm"), o = i("threshold_ppm");
	return !(a < o) || o - a < Ci ? {
		values: r,
		error: t.t("threshold_error.co2_stress")
	} : {
		values: r,
		error: null
	};
}
function Di(e) {
	let t = {
		threshold_ppm: "",
		clear_ppm: ""
	};
	if (!e) return t;
	for (let n of bi) {
		let r = e[n];
		t[n] = r == null ? "" : String(r);
	}
	return t;
}
var Oi = {
	cold_threshold_celsius: 10,
	cold_clear_celsius: 12,
	hot_clear_celsius: 32,
	hot_threshold_celsius: 35
}, ki = [
	"cold_threshold_celsius",
	"cold_clear_celsius",
	"hot_clear_celsius",
	"hot_threshold_celsius"
], Ai = -20, ji = 60, Mi = .5, Ni = 1;
function Pi(e) {
	let t = e.trim();
	if (t === "") return null;
	let n = Number(t);
	if (!Number.isFinite(n)) return "invalid";
	let r = Yr(n);
	return r < Ai || r > ji ? "invalid" : r;
}
function Fi(e, t = V) {
	let n = {};
	for (let r of ki) {
		let a = Pi(e[r]);
		if (a === "invalid") return {
			values: {},
			error: t.t("threshold_error.soil_temperature_stress", i(t, !0))
		};
		n[r] = a;
	}
	let r = n, a = (e) => r[e] ?? Oi[e], o = a("cold_threshold_celsius"), s = a("cold_clear_celsius"), c = a("hot_clear_celsius"), l = a("hot_threshold_celsius");
	return !(o < s && s < c && c < l) || s - o < Mi || l - c < Mi || c - s < Ni ? {
		values: r,
		error: t.t("threshold_error.soil_temperature_stress", i(t, !0))
	} : {
		values: r,
		error: null
	};
}
function Ii(e) {
	let t = {
		cold_threshold_celsius: "",
		cold_clear_celsius: "",
		hot_clear_celsius: "",
		hot_threshold_celsius: ""
	};
	if (!e) return t;
	for (let n of ki) {
		let r = e[n];
		t[n] = r == null ? "" : String(r);
	}
	return t;
}
var Li = {
	threshold_percent: 20,
	clear_percent: 25
}, Ri = ["threshold_percent", "clear_percent"], zi = 0, Bi = 100, Vi = 1;
function Hi(e) {
	let t = e.trim();
	if (t === "") return null;
	let n = Number(t);
	if (!Number.isFinite(n)) return "invalid";
	let r = wi(n);
	return r < zi || r > Bi ? "invalid" : r;
}
function Ui(e, t = V) {
	let n = {};
	for (let r of Ri) {
		let i = Hi(e[r]);
		if (i === "invalid") return {
			values: {},
			error: t.t("threshold_error.low_battery")
		};
		n[r] = i;
	}
	let r = n, i = (e) => r[e] ?? Li[e], a = i("threshold_percent"), o = i("clear_percent");
	return !(a < o) || o - a < Vi ? {
		values: r,
		error: t.t("threshold_error.low_battery")
	} : {
		values: r,
		error: null
	};
}
function Wi(e) {
	let t = {
		threshold_percent: "",
		clear_percent: ""
	};
	if (!e) return t;
	for (let n of Ri) {
		let r = e[n];
		t[n] = r == null ? "" : String(r);
	}
	return t;
}
var Gi = {
	target_lux: 500,
	clear_lux: 700
}, Ki = ["target_lux", "clear_lux"], qi = 0, Ji = 2e5, Yi = 10;
function Xi(e) {
	let t = e.trim();
	if (t === "") return null;
	let n = Number(t);
	if (!Number.isFinite(n)) return "invalid";
	let r = Yr(n);
	return r < qi || r > Ji ? "invalid" : r;
}
function Zi(e, t = V) {
	let n = {};
	for (let r of Ki) {
		let i = Xi(e[r]);
		if (i === "invalid") return {
			values: {},
			error: t.t("threshold_error.low_light")
		};
		n[r] = i;
	}
	let r = n, i = (e) => r[e] ?? Gi[e], a = i("target_lux"), o = i("clear_lux");
	return !(a < o) || o - a < Yi ? {
		values: r,
		error: t.t("threshold_error.low_light")
	} : {
		values: r,
		error: null
	};
}
function Qi(e) {
	let t = {
		target_lux: "",
		clear_lux: ""
	};
	if (!e) return t;
	for (let n of Ki) {
		let r = e[n];
		t[n] = r == null ? "" : String(r);
	}
	return t;
}
var $i = {
	temperature_stress: {
		parse: Xr,
		steps: [
			[
				"cold_threshold_celsius",
				"cold_clear_celsius",
				qr
			],
			[
				"cold_clear_celsius",
				"hot_clear_celsius",
				Jr
			],
			[
				"hot_clear_celsius",
				"hot_threshold_celsius",
				qr
			]
		]
	},
	humidity_stress: {
		parse: ai,
		steps: [
			[
				"dry_threshold_percent",
				"dry_clear_percent",
				ri
			],
			[
				"dry_clear_percent",
				"damp_clear_percent",
				ii
			],
			[
				"damp_clear_percent",
				"damp_threshold_percent",
				ri
			]
		]
	},
	conductivity_stress: {
		parse: gi,
		steps: [
			[
				"low_threshold_micro_siemens_per_cm",
				"low_clear_micro_siemens_per_cm",
				mi
			],
			[
				"low_clear_micro_siemens_per_cm",
				"high_clear_micro_siemens_per_cm",
				hi
			],
			[
				"high_clear_micro_siemens_per_cm",
				"high_threshold_micro_siemens_per_cm",
				mi
			]
		]
	},
	co2_stress: {
		parse: Ti,
		steps: [[
			"clear_ppm",
			"threshold_ppm",
			Ci
		]]
	},
	soil_temperature_stress: {
		parse: Pi,
		steps: [
			[
				"cold_threshold_celsius",
				"cold_clear_celsius",
				Mi
			],
			[
				"cold_clear_celsius",
				"hot_clear_celsius",
				Ni
			],
			[
				"hot_clear_celsius",
				"hot_threshold_celsius",
				Mi
			]
		]
	},
	low_battery: {
		parse: Hi,
		steps: [[
			"threshold_percent",
			"clear_percent",
			Vi
		]]
	},
	low_light: {
		parse: Xi,
		steps: [[
			"target_lux",
			"clear_lux",
			Yi
		]]
	}
};
function ea(e, t, n) {
	let r = Object.fromEntries(Object.entries(t).map(([t, n]) => [t, e.parse(n)])), i = Object.keys(r).filter((e) => r[e] === "invalid");
	if (i.length) return i;
	let a = (e) => r[e] ?? n[e], o = /* @__PURE__ */ new Set();
	for (let [t, n, i] of e.steps) {
		if (a(n) - a(t) >= i) continue;
		let e = [t, n].filter((e) => r[e] !== null);
		for (let r of e.length ? e : [t, n]) o.add(r);
	}
	return Object.keys(t).filter((e) => o.has(e));
}
function ta(e, t, n, r, i = V) {
	let a = `smart_plants:${e.id}:${t}`, o = n.find((e) => e.unique_id === a && e.platform === "smart_plants");
	if (!o) return [];
	let s = r[o.entity_id];
	return s ? Hr[t].map((e) => {
		let t = s.attributes[e.key], n = typeof t == "number" && Number.isFinite(t) ? t : null;
		return {
			key: e.key,
			label: i.t(e.label),
			unit: e.unit,
			value: n
		};
	}) : [];
}
function na(e, t, n, r = V) {
	return Lr.map((i) => {
		let a = Vr(i, r), o = `smart_plants:${e.id}:${i}`, s = t.find((e) => e.unique_id === o && e.platform === "smart_plants");
		if (!s) return {
			role: i,
			label: a,
			status: "not_configured",
			reason: null
		};
		let c = n[s.entity_id];
		if (!c || c.state === "unavailable" || c.state === "unknown") return {
			role: i,
			label: a,
			status: "unavailable",
			reason: null
		};
		let l = c.state === "on" ? "on" : "off", u = c.attributes.reason;
		return {
			role: i,
			label: a,
			status: l,
			reason: typeof u == "string" && u.trim() ? u : null
		};
	});
}
var ra = 86400;
function ia() {
	return {
		sources: [],
		primary_entity_id: null,
		aggregation: "primary",
		stale_after_seconds: ra,
		threshold_overrides: {
			min: null,
			target: null,
			max: null
		}
	};
}
function U(e) {
	let t = e.roles?.moisture;
	return !t || !Array.isArray(t.sources) || t.sources.length > 32 || !t.sources.every((e) => e && typeof e.entity_id == "string" && /^sensor\.[a-z0-9_]+$/.test(e.entity_id) && (e.registry_id === null || typeof e.registry_id == "string")) || ![
		"primary",
		"average",
		"min",
		"max"
	].includes(t.aggregation) || !Number.isInteger(t.stale_after_seconds) || t.stale_after_seconds < 60 || t.stale_after_seconds > 604800 || !(t.primary_entity_id === null || t.sources.some((e) => e.entity_id === t.primary_entity_id)) || !H.every((e) => t.threshold_defaults?.[e] && Number.isInteger(t.threshold_defaults[e].value) && t.threshold_defaults[e].value >= 1 && t.threshold_defaults[e].value <= 99 && ["builtin", "provider"].includes(t.threshold_defaults[e].source) && (t.threshold_defaults[e].provider === null || typeof t.threshold_defaults[e].provider == "string") && (t.threshold_defaults[e].provider_ref === null || typeof t.threshold_defaults[e].provider_ref == "string") && (t.threshold_overrides?.[e] === null || Number.isInteger(t.threshold_overrides?.[e]))) || oa(t, Object.fromEntries(H.map((e) => [e, t.threshold_defaults[e].value]))) || H.some((e) => {
		let n = t.threshold_defaults[e];
		return n.source === "builtin" ? n.provider !== null || n.provider_ref !== null : !n.provider || !n.provider_ref;
	}) ? null : t;
}
function aa(e) {
	return structuredClone({
		sources: e.sources,
		primary_entity_id: e.primary_entity_id,
		aggregation: e.aggregation,
		stale_after_seconds: e.stale_after_seconds,
		threshold_overrides: e.threshold_overrides
	});
}
function oa(e, t, n = V) {
	if (e.sources.length > 32 || new Set(e.sources.map((e) => e.entity_id)).size !== e.sources.length || new Set(e.sources.map((e) => e.registry_id ?? e.entity_id)).size !== e.sources.length || e.sources.some((e) => !/^sensor\.[a-z0-9_]+$/.test(e.entity_id))) return n.t("validation.sources_unique");
	if (![
		"primary",
		"average",
		"min",
		"max"
	].includes(e.aggregation)) return n.t("validation.aggregation");
	if (e.primary_entity_id !== null && !e.sources.some((t) => t.entity_id === e.primary_entity_id)) return n.t("validation.primary");
	if (!Number.isInteger(e.stale_after_seconds) || e.stale_after_seconds < 60 || e.stale_after_seconds > 604800) return n.t("validation.stale_after");
	let r = H.map((n) => e.threshold_overrides[n] ?? t[n]);
	return r.some((e) => !Number.isInteger(e) || e < 1 || e > 99) || !(r[0] < r[1] && r[1] < r[2] && r[2] - r[0] >= 4) ? n.t("validation.moisture_thresholds") : null;
}
function sa(e, t, n = V) {
	let r = (n) => e[n] ?? t[n], i = (t) => e[t] !== null, a = {};
	for (let e of H) (!Number.isInteger(r(e)) || r(e) < 1 || r(e) > 99) && (a[e] = n.t("targets.error_number"));
	if (Object.keys(a).length) return a;
	let [o, s, c] = [
		r("min"),
		r("target"),
		r("max")
	], l = (e, t) => n.t("targets.error_below", {
		field: n.t(e),
		value: n.percent(t)
	}), u = (e, t) => n.t("targets.error_above", {
		field: n.t(e),
		value: n.percent(t)
	});
	return o >= s && (i("min") || !i("target") ? a.min = l("targets.ideal", s) : a.target = u("targets.needs_water", o)), s >= c && (i("max") || !i("target") ? a.max = u("targets.ideal", s) : a.target ?? (a.target = l("targets.too_wet", c))), !Object.keys(a).length && c - o < 4 && (o + 4 <= 99 && (i("max") || !i("min")) ? a.max = n.t("targets.error_at_least", { value: n.percent(o + 4) }) : a.min = n.t("targets.error_at_most", { value: n.percent(c - 4) })), a;
}
function ca(e, t) {
	let n = t === "en" || t === "de" ? e.common_names?.[t] : void 0;
	return t !== "en" && n?.length ? n[0] : e.common_name ?? n?.[0] ?? null;
}
function la(e) {
	return [
		e.common_name,
		e.latin_name,
		...Object.values(e.common_names ?? {}).flat()
	].filter((e) => !!e);
}
function ua(e, t) {
	return !e.trim() && !t.trim() ? null : {
		provider: "manual",
		snapshot: {
			provider: "manual",
			provider_id: null,
			provider_ref: null,
			fetched_at: (/* @__PURE__ */ new Date()).toISOString(),
			locale: "und",
			source_status: "manual",
			attribution: "User supplied",
			common_name: e.trim() || null,
			latin_name: t.trim() || null,
			category: null,
			confidence: null,
			care_text: {},
			field_sources: {
				...e.trim() ? { common_name: "User supplied" } : {},
				...t.trim() ? { latin_name: "User supplied" } : {}
			},
			threshold_defaults: {}
		}
	};
}
function da(e, t) {
	return t.find((t) => t.identifiers.some(([t, n]) => t === "smart_plants" && n === e.id));
}
function fa(e, t) {
	return e.registry_id ? t.find((t) => t.id === e.registry_id) : t.find((t) => t.entity_id === e.entity_id);
}
function pa(e) {
	return new Set(e.filter((e) => e.platform === "smart_plants").map((e) => e.entity_id));
}
function ma(e, t) {
	let n = e.sources.find((t) => t.entity_id === e.primary_entity_id);
	return {
		...structuredClone(e),
		sources: e.sources.map((e) => {
			let n = fa(e, t);
			return n ? {
				entity_id: n.entity_id,
				registry_id: n.id
			} : { ...e };
		}),
		primary_entity_id: n ? fa(n, t)?.entity_id ?? n.entity_id : null
	};
}
function ha(e, t, n, r = V) {
	let i = fa(e, t);
	if (e.registry_id && !i) return r.t("source_warning.missing_registered");
	if (i?.platform === "smart_plants") return r.t("source_warning.own_sensor");
	let a = n[i?.entity_id ?? e.entity_id], o = [];
	return i || o.push(r.t("source_warning.unregistered")), (!a || ["unknown", "unavailable"].includes(a.state)) && o.push(r.t("source_warning.unavailable")), a && (a.attributes.unit_of_measurement !== "%" || a.attributes.device_class !== "moisture") && o.push(r.t("source_warning.moisture_metadata")), a && !["unknown", "unavailable"].includes(a.state) && (!a.state.trim() || !Number.isFinite(Number(a.state)) || Number(a.state) < 0 || Number(a.state) > 100) && o.push(r.t("source_warning.moisture_reading")), o.join(r.t("source_warning.separator"));
}
var ga = [
	{
		role: "temperature",
		deviceClass: "temperature",
		acceptedUnits: [
			"°C",
			"°F",
			"K"
		]
	},
	{
		role: "humidity",
		deviceClass: "humidity",
		acceptedUnits: ["%"]
	},
	{
		role: "illuminance",
		deviceClass: "illuminance",
		acceptedUnits: ["lx"]
	},
	{
		role: "battery",
		deviceClass: "battery",
		acceptedUnits: ["%"]
	},
	{
		role: "conductivity",
		deviceClass: "conductivity",
		acceptedUnits: [
			"µS/cm",
			"μS/cm",
			"uS/cm"
		]
	},
	{
		role: "soil_temperature",
		deviceClass: "temperature",
		acceptedUnits: [
			"°C",
			"°F",
			"K"
		]
	},
	{
		role: "co2",
		deviceClass: "carbon_dioxide",
		acceptedUnits: ["ppm"]
	}
];
function _a(e) {
	return ga.find((t) => t.role === e);
}
function va(e, t = V) {
	return t.t(`role.${e}`);
}
function ya(e, t = V) {
	return t.t(`role_phrase.${e}`);
}
function ba(e, t) {
	let n = e.roles?.[t];
	return !n || !Array.isArray(n.sources) || n.sources.length > 32 || !n.sources.every((e) => e && typeof e.entity_id == "string" && /^sensor\.[a-z0-9_]+$/.test(e.entity_id) && (e.registry_id === null || typeof e.registry_id == "string")) || typeof n.aggregation != "string" || ![
		"primary",
		"average",
		"min",
		"max"
	].includes(n.aggregation) || !Number.isInteger(n.stale_after_seconds) || n.stale_after_seconds < 60 || n.stale_after_seconds > 604800 || !(n.primary_entity_id === null || typeof n.primary_entity_id == "string" && n.sources.some((e) => e.entity_id === n.primary_entity_id)) ? null : {
		sources: n.sources,
		primary_entity_id: n.primary_entity_id ?? null,
		aggregation: n.aggregation,
		stale_after_seconds: n.stale_after_seconds
	};
}
function xa(e) {
	return structuredClone({
		sources: e.sources,
		primary_entity_id: e.primary_entity_id,
		aggregation: e.aggregation,
		stale_after_seconds: e.stale_after_seconds
	});
}
function Sa(e, t = V) {
	return e.sources.length > 32 || new Set(e.sources.map((e) => e.entity_id)).size !== e.sources.length || new Set(e.sources.map((e) => e.registry_id ?? e.entity_id)).size !== e.sources.length || e.sources.some((e) => !/^sensor\.[a-z0-9_]+$/.test(e.entity_id)) ? t.t("validation.sources_unique") : [
		"primary",
		"average",
		"min",
		"max"
	].includes(e.aggregation) ? e.primary_entity_id !== null && !e.sources.some((t) => t.entity_id === e.primary_entity_id) ? t.t("validation.primary") : !Number.isInteger(e.stale_after_seconds) || e.stale_after_seconds < 60 || e.stale_after_seconds > 604800 ? t.t("validation.stale_after") : null : t.t("validation.aggregation");
}
function Ca(e, t) {
	return t === null && e.length === 1 ? e[0].entity_id : t;
}
function wa(e) {
	return e.aggregation === "primary" && e.sources.length > 1 && e.primary_entity_id === null;
}
function Ta(e, t) {
	let n = e.sources.find((t) => t.entity_id === e.primary_entity_id);
	return {
		...structuredClone(e),
		sources: e.sources.map((e) => {
			let n = fa(e, t);
			return n ? {
				entity_id: n.entity_id,
				registry_id: n.id
			} : { ...e };
		}),
		primary_entity_id: n ? fa(n, t)?.entity_id ?? n.entity_id : null
	};
}
function Ea(e, t, n, r, i = V) {
	let a = fa(e, t);
	if (e.registry_id && !a) return i.t("source_warning.missing_registered");
	if (a?.platform === "smart_plants") return i.t("source_warning.own_sensor");
	let o = n[a?.entity_id ?? e.entity_id], s = [];
	if (a || s.push(i.t("source_warning.unregistered")), (!o || ["unknown", "unavailable"].includes(o.state)) && s.push(i.t("source_warning.unavailable")), o) {
		let e = o.attributes.unit_of_measurement, t = o.attributes.device_class;
		typeof e == "string" && r.acceptedUnits.includes(e) && t === r.deviceClass || s.push(i.t("source_warning.role_metadata", {
			role: va(r.role, i),
			device_class: r.deviceClass,
			units: r.acceptedUnits.join(" / ")
		}));
	}
	return s.join(i.t("source_warning.separator"));
}
function Da(e) {
	return [...new Set(e.split(",").map((e) => e.trim()).filter(Boolean))];
}
function Oa(e, t, n = V) {
	return !ot(e, 60) || t.length > 32 || t.some((e) => !ot(e, 60)) ? n.t("validation.taxonomy") : null;
}
// src/editors.ts
var ka = (e) => e.target.value;
function Aa(e, t, n, r = "text", i = 200) {
	return D`<label>${e}<input type=${r} maxlength=${ct(i)} .value=${t} @input=${(e) => n(ka(e))}></label>`;
}
function ja(e, t, n, r, i) {
	return D`<label>${t}<select .value=${n} @change=${(e) => i(ka(e))}>${(n && !r.some((e) => e.value === n) ? [...r, {
		value: n,
		label: e.t("editor.current_value", { value: n })
	}] : r).map((e) => D`<option value=${e.value} ?selected=${e.value === n}>${e.label}</option>`)}</select></label>`;
}
function Ma(e, t) {
	let n = `placement.${t}`;
	return B(n) ? e.t(n) : t.replaceAll("_", " ");
}
function Na(e, t) {
	let n = `exposure.${t}`;
	return B(n) ? e.t(n) : t;
}
function Pa(e, t) {
	let n = `rain_exposure.${t}`;
	return B(n) ? e.t(n) : t;
}
function Fa(e, t) {
	let n = `aggregation.${t}`;
	return B(n) ? e.t(n) : t;
}
function Ia(e, t) {
	return e.t(`moisture_threshold.${t}`);
}
function La(e, t, n, r) {
	return ja(e, e.t("area.label"), t, [
		{
			value: "",
			label: e.t("area.none")
		},
		...t && !n.some((e) => e.area_id === t) ? [{
			value: t,
			label: e.t("area.missing_option", { area: t })
		}] : [],
		...n.map((e) => ({
			value: e.area_id,
			label: e.name
		}))
	], r);
}
function Ra(e, t, n) {
	let r = (e) => n({
		mode: "indoor",
		exposure: null,
		rain_exposure: null,
		container: null,
		...t,
		...e
	}), i = e.t("common.not_specified");
	return D`${ja(e, e.t("placement.label"), t?.mode ?? "", [{
		value: "",
		label: i
	}, ...Pr.map((t) => ({
		value: t,
		label: Ma(e, t)
	}))], (e) => e ? r({ mode: e }) : n(null))}
    ${t ? D`${ja(e, e.t("exposure.label"), t.exposure ?? "", [
		"",
		"full_sun",
		"partial_sun",
		"shade"
	].map((t) => ({
		value: t,
		label: t ? Na(e, t) : i
	})), (e) => r({ exposure: e || null }))}
    ${ja(e, e.t("rain_exposure.label"), t.rain_exposure ?? "", [
		"",
		"none",
		"partial",
		"full"
	].map((t) => ({
		value: t,
		label: t ? Pa(e, t) : i
	})), (e) => r({ rain_exposure: e || null }))}
    ${ja(e, e.t("container.label"), t.container === null ? "" : String(t.container), [
		{
			value: "",
			label: i
		},
		{
			value: "true",
			label: e.t("container.in_container")
		},
		{
			value: "false",
			label: e.t("container.in_ground")
		}
	], (e) => r({ container: e === "" ? null : e === "true" }))}` : O}`;
}
function za(e, t, n, r) {
	let i = t === null ? "" : t ? "on" : "off", a = Ir(null, n) ? e.t("watering_detection.follow_on") : e.t("watering_detection.follow_off");
	return D`${ja(e, e.t("watering_detection.label"), i, [
		{
			value: "",
			label: a
		},
		{
			value: "on",
			label: e.t("watering_detection.on")
		},
		{
			value: "off",
			label: e.t("watering_detection.off")
		}
	], (e) => r(e === "" ? null : e === "on"))}`;
}
function Ba(e, t, n) {
	let r = n[t], i = r?.attributes.unit_of_measurement, a = r ? typeof i == "string" && i ? `${r.state} ${i}` : r.state : e.t("sources.unavailable_lower");
	return e.t("sources.candidate", {
		name: typeof r?.attributes.friendly_name == "string" ? r.attributes.friendly_name : t,
		state: a
	});
}
function Va(e, t) {
	let n = t[e]?.attributes.friendly_name;
	return typeof n == "string" && n.trim() ? `${n} · ${e}` : e;
}
function Ha(e, t, n) {
	let r = pa(e);
	return [.../* @__PURE__ */ new Set([...e.map((e) => e.entity_id), ...Object.keys(t)])].filter((e) => e.startsWith("sensor.") && !r.has(e) && n(e)).sort();
}
function Ua(e, t, n, r, i, a, o, s, c, l, u, d = "all") {
	let f = (e, t) => o({
		sources: e,
		primary_entity_id: Ca(e, t)
	}), p = (e) => f([...t.sources, {
		entity_id: e,
		registry_id: n.find((t) => t.entity_id === e)?.id ?? null
	}], t.primary_entity_id), m = ja(e, e.t("sources.primary"), t.primary_entity_id ?? "", [{
		value: "",
		label: e.t("sources.primary_none")
	}, ...t.sources.map((e) => ({
		value: e.entity_id,
		label: Va(fa(e, n)?.entity_id ?? e.entity_id, r)
	}))], (e) => o({ primary_entity_id: e || null })), h = D`
    ${m}
    ${ja(e, e.t("sources.aggregation"), t.aggregation, [
		"primary",
		"average",
		"min",
		"max"
	].map((t) => ({
		value: t,
		label: Fa(e, t)
	})), (e) => o({ aggregation: e }))}
    ${Aa(e.t("sources.stale_after"), String(t.stale_after_seconds), (e) => o({ stale_after_seconds: Number(e) }), "number")}`;
	return d === "combine" ? h : D`
    <label class="check"><input type="checkbox" .checked=${i} @change=${(e) => a(e.target.checked)}>${e.t("sources.show_all")}</label>
    ${ja(e, s, "", [{
		value: "",
		label: e.t("sources.choose")
	}, ...l.map((t) => ({
		value: t,
		label: Ba(e, t, r)
	}))], (e) => {
		e && !t.sources.some((t) => t.entity_id === e) && p(e);
	})}
    <label>${e.t("sources.assign_unavailable")}<input placeholder=${c} @input=${(e) => e.target.setCustomValidity("")} @keydown=${(r) => {
		if (r.key !== "Enter") return;
		r.preventDefault();
		let i = r.target, a = i.value.trim();
		pa(n).has(a) ? (i.setCustomValidity(e.t("sources.own_sensor_refused")), i.reportValidity()) : /^sensor\.[a-z0-9_]+$/.test(a) && !t.sources.some((e) => e.entity_id === a) && (p(a), i.value = "");
	}}></label><small>${e.t("sources.press_enter")}</small>
    <ul>${t.sources.map((i) => {
		let a = fa(i, n), o = i.registry_id && !a ? void 0 : r[a?.entity_id ?? i.entity_id];
		return D`<li><strong>${a?.entity_id ?? i.entity_id}</strong><p>${o?.state ?? e.t("sources.unavailable")} ${o?.attributes.unit_of_measurement ?? ""}${i.entity_id === t.primary_entity_id ? e.t("sources.primary_suffix") : ""}</p><small>${u(i)}</small>${a ? D`<a href="/config/entities/entity/${encodeURIComponent(a.id)}">${e.t("sources.native_settings")}</a>` : O}<button type="button" @click=${() => f(t.sources.filter((e) => e !== i), t.primary_entity_id === i.entity_id ? null : t.primary_entity_id)}>${e.t("sources.remove", { entity_id: i.entity_id })}</button></li>`;
	})}</ul>
    ${t.sources.some((e) => e.registry_id && !fa(e, n)) ? D`<a href="/config/repairs">${e.t("sources.open_repairs")}</a>` : O}
    ${d === "all" ? h : t.aggregation === "primary" && t.sources.length > 1 ? m : O}`;
}
function Wa(e, t, n, r, i, a, o, s, c = "all") {
	let l = (e) => s({
		...t,
		...e
	}), u = Ha(r, i, (e) => a || i[e]?.attributes.device_class === "moisture"), d = c === "pick" || c === "combine" ? c : "all";
	return D`${c === "thresholds" ? O : Ua(e, t, r, i, a, o, l, e.t("moisture.add_sensor"), "sensor.soil_moisture", u, (t) => ha(t, r, i, e), d)}
    ${c === "thresholds" || c === "all" ? D`<p>${e.t("moisture.overrides_intro")}</p><div class="grid">${H.map((r) => D`<div>${Aa(e.t("moisture.override_label", { key: Ia(e, r) }), t.threshold_overrides[r] === null ? "" : String(t.threshold_overrides[r]), (e) => l({ threshold_overrides: {
		...t.threshold_overrides,
		[r]: e.trim() === "" ? null : Number(e)
	} }), "number")}<small>${e.t("moisture.default_effective", {
		default: e.percent(n[r]),
		effective: e.percent(t.threshold_overrides[r] ?? n[r])
	})}</small><button type="button" @click=${() => l({ threshold_overrides: {
		...t.threshold_overrides,
		[r]: null
	} })}>${e.t("moisture.inherit_key", { key: Ia(e, r) })}</button></div>`)}</div>` : O}`;
}
function Ga(e, t, n, r, i, a, o, s, c = "all") {
	let l = (e) => s({
		...n,
		...e
	}), u = Ha(r, i, (e) => a || i[e]?.attributes.device_class === t.deviceClass && typeof i[e]?.attributes.unit_of_measurement == "string" && t.acceptedUnits.includes(i[e]?.attributes.unit_of_measurement)), d = ya(t.role, e);
	return Ua(e, n, r, i, a, o, l, e.t("sources.add_role_sensor", { role: d }), `sensor.${t.role}`, u, (n) => Ea(n, r, i, t, e), c);
}
function Ka(e, n, r, i) {
	let a = e.t("common.not_supplied"), o = [
		[e.t("snapshot.provider"), n.provider],
		[e.t("snapshot.reference"), n.provider_ref],
		[e.t("snapshot.attribution"), n.attribution],
		[e.t("snapshot.fetched"), e.dateTime(n.fetched_at)],
		[e.t("snapshot.locale"), n.locale],
		[e.t("snapshot.status"), n.source_status === "manual" || n.source_status === "provider" ? e.t(`snapshot.status_${n.source_status}`) : n.source_status],
		[e.t("snapshot.confidence"), n.confidence === null ? a : e.number(n.confidence)],
		[e.t("snapshot.category"), n.category ?? a]
	], s = n.threshold_defaults.moisture, c = (t) => t == null ? "—" : e.number(t), l = (n) => c(n == null ? n : t(e, n, "°C")), u = n.threshold_defaults.humidity, d = n.source_status === "provider" ? [...typeof n.min_temperature == "number" || typeof n.max_temperature == "number" ? [e.t("snapshot.temperature_range", {
		unit: e.temperatureUnit,
		min: l(n.min_temperature),
		max: l(n.max_temperature)
	})] : [], ...u?.min !== void 0 || u?.max !== void 0 ? [e.t("snapshot.humidity_range", {
		min: c(u?.min),
		max: c(u?.max)
	})] : []] : [], f = i === void 0 ? [] : ci(n, i), p = Object.entries(n.care_text), m = (t, n) => {
		if (typeof n == "number" && [
			"min_temperature",
			"max_temperature",
			"survival_min_temperature"
		].includes(t)) return `${l(n)} ${e.temperatureUnit}`;
		let r = n == null ? "—" : typeof n == "string" ? n : JSON.stringify(n);
		return at(r) > 80 ? `${st(r, 79)}…` : r;
	}, h = ca(n, e.language);
	return D`<article><h3>${h ?? n.latin_name ?? e.t("snapshot.species")}</h3>${n.latin_name && n.latin_name !== h ? D`<p><i>${n.latin_name}</i></p>` : O}
    <p class="snapshot-targets">${e.t("snapshot.imported_defaults")}: ${H.map((t) => `${Ia(e, t)} ${s?.[t] === void 0 ? "—" : e.percent(s[t])}`).join(" · ")}</p>
    ${H.some((e) => s?.[e] === void 0) ? D`<p class="small muted">${e.t("snapshot.default_not_supplied")}</p>` : O}
    ${d.length ? D`<p class="snapshot-ranges">${e.t("snapshot.imported_ranges")}: ${d.join(" · ")}</p>` : O}
    ${f.map((t) => D`<p class="small muted snapshot-not-applied">${e.t(t === "temperature" ? "snapshot.temperature_range_not_applied" : "snapshot.humidity_range_not_applied")}</p>`)}
    ${p.length ? D`<details><summary>${e.t("snapshot.care_notes")}</summary>${p.map(([e, t]) => D`<h4>${e}</h4><p class="prose">${t}</p>`)}</details>` : O}
    <details><summary>${e.t("snapshot.source_details")}</summary>
      <dl>${o.map(([e, t]) => D`<dt>${e}</dt><dd>${t}</dd>`)}</dl>
      <h4>${e.t("snapshot.field_attribution")}</h4>${Object.entries(n.field_sources).map(([e, t]) => D`<p>${e}: ${t}</p>`)}
      ${r ? D`<h4>${e.t("snapshot.proposed_changes")}</h4>${Object.entries(r.diff).map(([e, t]) => D`<p>${e}: ${m(e, t.before)} → ${m(e, t.after)}</p>`)}` : O}
    </details>
    ${r ? D`<p class="small muted">${e.t("snapshot.preview_read_only")}</p>` : O}</article>`;
}
// src/components/shared-styles.ts
var W = d`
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
`, qa = d`
  .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
`;
function Ja(e) {
	switch (e) {
		case "--success-color": return "var(--sp-success)";
		case "--warning-color": return "var(--sp-warning)";
		case "--info-color": return "var(--sp-info)";
		case "--error-color": return "var(--sp-error)";
		default: return "var(--sp-disabled)";
	}
}
var Ya = d`
  .sk { display: block; background: color-mix(in srgb, var(--primary-text-color, #212121) 8%, transparent); border-radius: 6px;
    animation: sp-pulse 1.4s ease-in-out infinite alternate; }
  .sk.line { height: 12px; }
  .sk.round { border-radius: 50%; }
  @keyframes sp-pulse { from { opacity: 1; } to { opacity: .55; } }
  @media (prefers-reduced-motion: reduce) { .sk { animation: none; } }
`;
// \0@oxc-project+runtime@0.160.0/helpers/esm/decorate.js
function G(e, t, n, r) {
	var i = arguments.length, a = i < 3 ? t : r === null ? r = Object.getOwnPropertyDescriptor(t, n) : r, o;
	if (typeof Reflect == "object" && typeof Reflect.decorate == "function") a = Reflect.decorate(e, t, n, r);
	else for (var s = e.length - 1; s >= 0; s--) (o = e[s]) && (a = (i < 3 ? o(a) : i > 3 ? o(t, n, a) : o(t, n)) || a);
	return i > 3 && a && Object.defineProperty(t, n, a), a;
}
// src/components/sp-status-chip.ts
var Xa, Za = class extends k {
	constructor(...e) {
		super(...e), this.status = "healthy", this.label = "", this.more = 0, this.l = V;
	}
	willUpdate() {
		let e = Zt[this.status]?.color ?? "--disabled-text-color";
		this.toggleAttribute("muted", e === "--disabled-text-color"), this.style.setProperty("--sp-status", Ja(e));
	}
	render() {
		let e = Zt[this.status] ?? Zt.healthy, t = this.label || $t(this.l, this.status in Zt ? this.status : "healthy");
		return D`<span class="chip" part="chip"><ha-icon aria-hidden="true" .icon=${e.icon}></ha-icon><span class="label">${t}</span>${this.more > 0 ? D`<span aria-hidden="true">${this.l.t("plant_status.more", { count: this.more })}</span><span class="sr-only">${this.l.t("plant_status.more_label", { count: this.more })}</span>` : O}</span>`;
	}
};
Xa = Za, Xa.styles = [
	W,
	qa,
	d`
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
], G([A({ reflect: !0 })], Za.prototype, "status", void 0), G([A()], Za.prototype, "label", void 0), G([A({ type: Number })], Za.prototype, "more", void 0), G([A({ attribute: !1 })], Za.prototype, "l", void 0), customElements.get("sp-status-chip") || customElements.define("sp-status-chip", Za);
// src/components/sp-moisture-bar.ts
var Qa, $a = (e) => Math.min(100, Math.max(0, e)), eo = class extends k {
	constructor(...e) {
		super(...e), this.value = null, this.range = null, this.state = "ok", this.lastReported = null, this.checkedFrom = null, this.now = void 0, this.l = V;
	}
	willUpdate() {
		this.toggleAttribute("dimmed", this.state === "stale" || this.state === "unavailable");
	}
	_hasRange() {
		return this.range?.min !== null && this.range?.min !== void 0 && this.range.max !== null && this.range.max !== void 0;
	}
	render() {
		let e = this.l, t = this.range, n = this.value, r = rn(e, "moisture", t, "%"), i = n === null ? "—" : I(e, n, "%"), a = n === null ? e.t("moisture_bar.label_no_value") : r ? e.t("moisture_bar.label", {
			value: i,
			range: r
		}) : e.t("moisture_bar.label_no_range", { value: i }), o = this._hasRange(), s = o ? $a(t.min) : 0, c = o ? $a(t.max) : 0, l = t?.target ?? null, u = this.state === "stale" && this.lastReported;
		return D`
      <div class="top"><span class="name"><ha-icon aria-hidden="true" .icon=${P.moisture.icon}></ha-icon>${F(e, "moisture")}</span>
        <span class="value ${this.state}" aria-hidden="true">${i}</span></div>
      <div class="track" role="img" aria-label=${a}>
        ${o ? D`<div class="band" style="left:${s}%;width:${Math.max(0, c - s)}%"></div>` : O}
        ${l === null ? O : D`<div class="tick" style="left:${$a(l)}%"></div>`}
        ${n === null ? O : D`<div class="dot ${this.checkedFrom ? "resting" : this.state}" style="left:${Math.min(98, Math.max(2, n))}%"></div>`}
      </div>
      <div class="scale" aria-hidden="true"><span class="end">${e.t("moisture_bar.dry")}</span>${r ? D`<span>${e.t("moisture_bar.target", { range: r })}</span>` : O}<span class="end">${e.t("moisture_bar.wet")}</span></div>
      ${u ? D`<div class="age"><ha-icon aria-hidden="true" icon="mdi:clock-outline"></ha-icon>${e.t("moisture_bar.last_update", { age: on(e, this.lastReported, this.now) })}</div>` : this.checkedFrom ? D`<div class="age"><ha-icon aria-hidden="true" icon="mdi:clock-outline"></ha-icon>${e.t("watering_rest.checked_from", { when: this.checkedFrom })}</div>` : O}`;
	}
};
Qa = eo, Qa.styles = [W, d`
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
  `], G([A({ type: Number })], eo.prototype, "value", void 0), G([A({ attribute: !1 })], eo.prototype, "range", void 0), G([A({ reflect: !0 })], eo.prototype, "state", void 0), G([A({ attribute: !1 })], eo.prototype, "lastReported", void 0), G([A({ attribute: !1 })], eo.prototype, "checkedFrom", void 0), G([A({ attribute: !1 })], eo.prototype, "now", void 0), G([A({ attribute: !1 })], eo.prototype, "l", void 0), customElements.get("sp-moisture-bar") || customElements.define("sp-moisture-bar", eo);
// src/components/sp-reading-chip.ts
var to, no = class extends k {
	constructor(...e) {
		super(...e), this.role = "temperature", this.value = null, this.unit = "", this.state = "ok", this.range = null, this.l = V;
	}
	render() {
		let e = this.l, t = P[this.role] ?? P.temperature, n = F(e, this.role in P ? this.role : "temperature"), r = rn(e, this.role, this.range, this.unit), i = (this.state === "low" || this.state === "high") && r;
		return D`<span class="chip" part="chip" title=${r ? `${n}: ${r}` : n}>
      <ha-icon aria-hidden="true" .icon=${t.icon}></ha-icon><span class="sr-only">${n}</span>
      ${this.value === null ? e.t("reading.no_value") : I(e, this.value, this.unit)}
      ${i ? D`<span class="sr-only">, ${e.t("reading.outside_target", { range: r })}</span>` : O}
      ${this.state === "stale" ? D`<span class="sr-only">, ${e.t("reading.not_updating")}</span>` : O}
    </span>`;
	}
};
to = no, to.styles = [
	W,
	qa,
	d`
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
], G([A()], no.prototype, "role", void 0), G([A({ type: Number })], no.prototype, "value", void 0), G([A()], no.prototype, "unit", void 0), G([A({ reflect: !0 })], no.prototype, "state", void 0), G([A({ attribute: !1 })], no.prototype, "range", void 0), G([A({ attribute: !1 })], no.prototype, "l", void 0), customElements.get("sp-reading-chip") || customElements.define("sp-reading-chip", no);
function ro() {
	return typeof window.matchMedia == "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function io(e, t = 180) {
	e && typeof e.animate == "function" && !ro() && e.animate([{ opacity: 0 }, { opacity: 1 }], {
		duration: t,
		easing: "ease-out"
	});
}
// src/components/sp-plant-avatar.ts
var ao, oo = /* @__PURE__ */ new Set(), so = d`
  :host { --sp-avatar-size: 56px; --sp-avatar-radius: 12px; display: inline-block; flex: none; width: var(--sp-avatar-size); height: var(--sp-avatar-size); max-width: 100%; }
  :host([size="large"]) { --sp-avatar-size: 132px; --sp-avatar-radius: 16px; }
  @media (max-width: 600px) { :host([size="large"]) { --sp-avatar-size: 76px; --sp-avatar-radius: 12px; } }
  .tile { width: 100%; height: 100%; border-radius: var(--sp-avatar-radius); overflow: hidden; display: grid; place-items: center;
    background-color: color-mix(in srgb, var(--sp-primary) 12%, transparent); color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); }
  img { width: 100%; height: 100%; object-fit: cover; display: block; }
  ha-icon { --mdc-icon-size: calc(var(--sp-avatar-size) * .54); }
`, co = class extends k {
	constructor(...e) {
		super(...e), this.src = null, this.name = "", this.size = "small", this.l = V;
	}
	render() {
		return D`<div class="tile" part="tile">${this.src ? D`<img src=${this.src} alt=${this.l.t("photo.alt", { name: this.name })} @load=${(e) => this._loaded(e.currentTarget)} @error=${() => this.dispatchEvent(new CustomEvent("photo-error", {
			bubbles: !0,
			composed: !0
		}))}>` : D`<ha-icon aria-hidden="true" icon="mdi:sprout"></ha-icon>`}</div>`;
	}
	_loaded(e) {
		let t = e.getAttribute("src");
		t && !oo.has(t) && (oo.add(t), io(e, 150));
	}
};
ao = co, ao.styles = [W, so], G([A({ attribute: !1 })], co.prototype, "src", void 0), G([A()], co.prototype, "name", void 0), G([A({ reflect: !0 })], co.prototype, "size", void 0), G([A({ attribute: !1 })], co.prototype, "l", void 0), customElements.get("sp-plant-avatar") || customElements.define("sp-plant-avatar", co);
// src/components/sp-empty-state.ts
var lo, uo = class extends k {
	constructor(...e) {
		super(...e), this.icon = "mdi:sprout", this.heading = "", this.compact = !1;
	}
	render() {
		return D`<div class="art" aria-hidden="true"><ha-icon .icon=${this.icon}></ha-icon></div>
      <h2>${this.heading}</h2><div class="text"><slot></slot></div><div class="actions"><slot name="actions"></slot></div>`;
	}
};
lo = uo, lo.styles = [W, d`
    :host { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; padding: 48px 20px; color: var(--sp-text); }
    .art { width: 96px; height: 96px; border-radius: 50%; display: grid; place-items: center;
      background: color-mix(in srgb, var(--sp-primary) 12%, transparent); color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); }
    :host([compact]) { padding: 32px 16px; }
    :host([compact]) .art { width: 64px; height: 64px; }
    ha-icon { --mdc-icon-size: 52px; }
    :host([compact]) ha-icon { --mdc-icon-size: 34px; }
    h2 { margin: 6px 0 0; font-size: 22px; font-weight: 400; line-height: 1.25; text-wrap: balance; }
    :host([compact]) h2 { font-size: 18px; }
    .text { max-width: 44ch; color: var(--sp-text-secondary); }
    .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 6px; }
  `], G([A()], uo.prototype, "icon", void 0), G([A()], uo.prototype, "heading", void 0), G([A({
	type: Boolean,
	reflect: !0
})], uo.prototype, "compact", void 0), customElements.get("sp-empty-state") || customElements.define("sp-empty-state", uo);
// src/components/sp-history-chart.ts
var fo, po = 200, K = {
	top: 10,
	right: 12,
	bottom: 24,
	left: 46
};
function mo(e = "") {
	let t = e ? `${e} ` : "";
	return u(`
  ${t}.readout-row { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 12px; min-height: 28px; margin-top: 2px; }
  ${t}.legend { display: flex; flex-wrap: wrap; gap: 2px 16px; margin-top: 4px; font-size: 12px; color: var(--sp-text-secondary); }
  ${t}.legend span { display: inline-flex; align-items: center; gap: 6px; }
  ${t}.key { display: inline-block; width: 14px; height: 8px; border-radius: 2px; }
  ${t}.key.marker { width: 8px; border-radius: 50%; }
`);
}
function ho(e, t, n, r) {
	return e.filter((e) => t.some((t) => t.group === e.key && t.t >= n && t.t <= r));
}
var q = class extends k {
	constructor(...e) {
		super(...e), this.points = [], this.start = 0, this.end = 0, this.periodMs = 36e5, this.unit = "", this.band = null, this.markers = [], this.markerGroups = [], this.summary = "", this.bandLabel = "", this.actions = [], this.l = V, this._width = 600, this._active = null, this._pinned = !1, this._outside = (e) => {
			this._pinned && !e.composedPath().includes(this) && this._unpin();
		};
	}
	connectedCallback() {
		super.connectedCallback(), typeof ResizeObserver < "u" && (this._observer = new ResizeObserver((e) => {
			let t = Math.round(e[0]?.contentRect.width ?? 0);
			t > 0 && t !== this._width && (this._width = t);
		}), this._observer.observe(this));
	}
	disconnectedCallback() {
		this._observer?.disconnect(), this._observer = void 0, document.removeEventListener("pointerdown", this._outside), super.disconnectedCallback();
	}
	willUpdate(e) {
		if (this._active === null) return;
		let t = e.get("points");
		(e.has("points") && (!t || t.length !== this.points.length || t[0]?.t !== this.points[0]?.t) || e.has("periodMs") || e.has("unit") || this._active >= this.points.length) && (this._active = null, this._unpin());
	}
	_pin(e) {
		this._active = e, this._pinned = e !== null, this._pinned && document.addEventListener("pointerdown", this._outside);
	}
	_unpin() {
		this._pinned = !1, document.removeEventListener("pointerdown", this._outside);
	}
	_pointText(e) {
		let n = this.l, r = (e) => I(n, Math.round(e * 10) / 10, this.unit), i = n.dateTime(new Date(e.t).toISOString());
		return e.max - e.min >= .1 ? n.t("history.point_spread", {
			time: i,
			value: r(e.mean),
			min: n.number(t(n, Math.round(e.min * 10) / 10, this.unit)),
			max: r(e.max)
		}) : n.t("history.point", {
			time: i,
			value: r(e.mean)
		});
	}
	_nearest(e) {
		let t = this.shadowRoot?.querySelector("svg")?.getBoundingClientRect();
		if (!t || !t.width || !this.points.length) return null;
		let n = t.width - K.left - K.right, r = this.start + (e - t.left - K.left) / n * (this.end - this.start), i = 0;
		for (let e = 1; e < this.points.length; e++) Math.abs(this.points[e].t - r) < Math.abs(this.points[i].t - r) && (i = e);
		return i;
	}
	_fire(e, t) {
		this._unpin(), this.dispatchEvent(new CustomEvent("point-action", {
			detail: {
				t: e,
				key: t
			},
			bubbles: !0,
			composed: !0
		}));
	}
	render() {
		let e = this.l, n = this.points, r = Math.max(this._width, 240), i = r - K.left - K.right, a = po - K.bottom, o = this.band, s = qn(n, [
			o?.min,
			o?.max,
			o?.target
		], this.unit), c = Math.max(this.end - this.start, 1), l = (e) => K.left + (e - this.start) / c * i, u = (e) => a - (Math.min(s.max, Math.max(s.min, e)) - s.min) / (s.max - s.min) * (a - K.top), d = (e, t) => `${l(e).toFixed(1)} ${u(t).toFixed(1)}`, f = Gn(n, this.periodMs), p = (e) => e != null && e >= s.min && e <= s.max, m = o && (o.min !== null || o.max !== null) ? u(o.max ?? s.max) : null, h = o && (o.min !== null || o.max !== null) ? u(o.min ?? s.min) : null, g = s.max >= 1e4, _ = Jn(this.start, this.end, e.language), v = Math.max(1, Math.ceil(_.length * 52 / i)), y = _.filter((e, t) => (_.length - 1 - t) % v == 0), b = new Map(this.markerGroups.map((e) => [e.key, e])), x = this.markers.filter((e) => e.t >= this.start && e.t <= this.end && b.has(e.group)), S = ho(this.markerGroups, this.markers, this.start, this.end), C = this._active === null ? void 0 : n[this._active], w = n.some((e) => e.max - e.min >= .1), T = (e) => {
			this._pinned || (this._active = this._nearest(e.clientX));
		}, E = (e) => {
			let t = this._nearest(e.clientX);
			this._pinned && t === this._active ? this._unpin() : this._pin(t);
		}, ee = (e) => {
			e.key === "Enter" && n.length ? (e.preventDefault(), this._pin(this._active ?? n.length - 1)) : e.key === "Escape" && this._pinned && (e.stopPropagation(), this._unpin());
		}, te = this._pinned && C ? this.actions : [];
		return D`
      <div class="plot" @keydown=${ee}>
        <svg viewBox="0 0 ${r} ${po}" role="img" aria-label=${this.summary}
          @pointermove=${T} @pointerdown=${E} @pointerleave=${() => {
			this._pinned || (this._active = null);
		}}>
          ${m !== null && h !== null && h > m ? Te`<rect class="band" x=${K.left} y=${m} width=${i} height=${h - m}></rect>` : O}
          ${s.ticks.map((n) => Te`<line class="grid" x1=${K.left} x2=${r - K.right} y1=${u(n)} y2=${u(n)}></line>
            <text x=${K.left - 6} y=${u(n) + 4} text-anchor="end">${e.number(t(e, n, this.unit), g ? { notation: "compact" } : {})}</text>`)}
          ${[o?.min, o?.max].filter(p).map((e) => Te`<line class="limit" x1=${K.left} x2=${r - K.right} y1=${u(e)} y2=${u(e)}></line>`)}
          ${p(o?.target) ? Te`<line class="limit target" x1=${K.left} x2=${r - K.right} y1=${u(o.target)} y2=${u(o.target)}></line>` : O}
          ${y.map((e) => Te`<text x=${l(e.t)} y=${194} text-anchor="middle">${e.label}</text>`)}
          ${w ? f.filter((e) => e.length > 1).map((e) => Te`<path class="spread" d=${`M${e.map((e) => d(e.t, e.max)).join("L")}L${[...e].reverse().map((e) => d(e.t, e.min)).join("L")}Z`}></path>`) : O}
          ${f.map((e) => e.length > 1 ? Te`<path class="line" d=${`M${e.map((e) => d(e.t, e.mean)).join("L")}`}></path>` : Te`<circle class="marker-dot" style="fill: var(--sp-primary)" cx=${l(e[0].t)} cy=${u(e[0].mean)} r="2"></circle>`)}
          ${x.map((t) => {
			let n = b.get(t.group);
			return Te`<g><title>${n.label}: ${e.dateTime(new Date(t.t).toISOString())}</title><line class="marker" style=${`stroke: ${n.color}`} x1=${l(t.t)} x2=${l(t.t)} y1=${K.top + 6} y2=${a}></line><circle class="marker-dot" style=${`fill: ${n.color}`} cx=${l(t.t)} cy=${K.top + 3} r="3.5"></circle></g>`;
		})}
          ${C ? Te`<line class="cursor" x1=${l(C.t)} x2=${l(C.t)} y1=${K.top} y2=${a}></line><circle class="cursor-dot" cx=${l(C.t)} cy=${u(C.mean)} r="4"></circle>` : O}
        </svg>
        ${n.length ? D`<input class="sr-only" type="range" min="0" max=${n.length - 1} step="1" .value=${String(this._active ?? n.length - 1)}
          aria-label=${e.t("history.point_label")} aria-valuetext=${this._pointText(n[this._active ?? n.length - 1])}
          @input=${(e) => {
			this._active = Number(e.target.value);
		}} @blur=${() => {
			this._pinned || (this._active = null);
		}}>` : O}
      </div>
      <div class="readout-row" @keydown=${(e) => {
			e.key === "Escape" && this._pinned && (e.stopPropagation(), this._unpin());
		}}>
        <span class="readout" aria-hidden="true">${C ? this._pointText(C) : O}</span>
        ${te.map((e) => D`<button type="button" class="action" @click=${() => this._fire(C.t, e.key)}>${e.label}</button>`)}
      </div>
      <div class="legend">
        ${this.bandLabel ? D`<span><i class="key band"></i>${this.bandLabel}</span>` : O}
        ${w ? D`<span><i class="key spread"></i>${e.t("history.legend_spread")}</span>` : O}
        ${S.map((e) => D`<span><i class="key marker" style=${`background: ${e.color}`}></i>${e.label}</span>`)}
      </div>`;
	}
};
fo = q, fo.styles = [
	W,
	qa,
	d`
    :host { display: block; color: var(--sp-text); }
    .plot { position: relative; border-radius: 4px; }
    .plot:focus-within { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
    svg { display: block; width: 100%; height: ${po}px; touch-action: pan-y; }
    text { font-size: 11px; fill: var(--sp-text-secondary); font-variant-numeric: tabular-nums; }
    .grid { stroke: color-mix(in srgb, var(--sp-text) 12%, transparent); stroke-width: 1; }
    .band { fill: color-mix(in srgb, var(--sp-success) 14%, transparent); }
    .limit { stroke: color-mix(in srgb, var(--sp-success) 60%, var(--sp-text)); stroke-width: 1; opacity: .7; }
    .target { stroke-dasharray: 4 4; }
    .spread { fill: color-mix(in srgb, var(--sp-primary) 16%, transparent); }
    .line { fill: none; stroke: var(--sp-primary); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
    .marker { stroke-width: 1.5; stroke-dasharray: 2 3; }
    .cursor { stroke: color-mix(in srgb, var(--sp-text) 45%, transparent); stroke-width: 1; }
    .cursor-dot { fill: var(--sp-card); stroke: var(--sp-primary); stroke-width: 2; }
    ${mo()}
    .readout { font-size: 13px; font-variant-numeric: tabular-nums; }
    .action { padding: 2px 6px; border: 0; border-radius: 4px; background: none; color: var(--sp-primary); font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; }
    .action:hover { background: color-mix(in srgb, var(--sp-primary) 10%, transparent); }
    .action:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: 1px; }
    .key.band { background: color-mix(in srgb, var(--sp-success) 30%, transparent); }
    .key.spread { background: color-mix(in srgb, var(--sp-primary) 30%, transparent); }
  `
], G([A({ attribute: !1 })], q.prototype, "points", void 0), G([A({ attribute: !1 })], q.prototype, "start", void 0), G([A({ attribute: !1 })], q.prototype, "end", void 0), G([A({ attribute: !1 })], q.prototype, "periodMs", void 0), G([A()], q.prototype, "unit", void 0), G([A({ attribute: !1 })], q.prototype, "band", void 0), G([A({ attribute: !1 })], q.prototype, "markers", void 0), G([A({ attribute: !1 })], q.prototype, "markerGroups", void 0), G([A()], q.prototype, "summary", void 0), G([A()], q.prototype, "bandLabel", void 0), G([A({ attribute: !1 })], q.prototype, "actions", void 0), G([A({ attribute: !1 })], q.prototype, "l", void 0), G([j()], q.prototype, "_width", void 0), G([j()], q.prototype, "_active", void 0), G([j()], q.prototype, "_pinned", void 0), customElements.get("sp-history-chart") || customElements.define("sp-history-chart", q);
// src/components/sp-snooze-chip.ts
var go, _o = class extends k {
	constructor(...e) {
		super(...e), this.label = "";
	}
	render() {
		return D`<span class="chip" part="chip"><ha-icon aria-hidden="true" icon="mdi:bell-sleep-outline"></ha-icon><span class="label">${this.label}</span></span>`;
	}
};
go = _o, go.styles = [W, d`
    :host { display: inline-flex; max-width: 100%; }
    .chip {
      display: inline-flex; align-items: center; gap: 5px; min-height: 26px; max-width: 100%;
      padding: 2px 10px 2px 7px; border-radius: 13px; font-size: 13px; font-weight: 500; line-height: 1.3;
      background: color-mix(in srgb, var(--sp-text) 8%, transparent);
      color: color-mix(in srgb, var(--sp-text-secondary) 60%, var(--sp-text));
    }
    ha-icon { --mdc-icon-size: 17px; flex: none; }
    .label { overflow-wrap: anywhere; hyphens: auto; }
  `], G([A()], _o.prototype, "label", void 0), customElements.get("sp-snooze-chip") || customElements.define("sp-snooze-chip", _o);
// src/components/sp-winter-icon.ts
var vo, yo = class extends k {
	constructor(...e) {
		super(...e), this.label = "";
	}
	render() {
		return D`<span class="icon" part="icon" role="img" aria-label=${this.label} title=${this.label}><ha-icon aria-hidden="true" icon="mdi:snowflake"></ha-icon></span>`;
	}
};
vo = yo, vo.styles = [W, d`
    :host { display: inline-flex; }
    .icon {
      display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 13px;
      background: color-mix(in srgb, var(--sp-info) 14%, transparent); color: var(--sp-info);
    }
    ha-icon { --mdc-icon-size: 17px; }
  `], G([A()], yo.prototype, "label", void 0), customElements.get("sp-winter-icon") || customElements.define("sp-winter-icon", yo);
// node_modules/@lazy-ease/core/dist/numbers.js
function bo(e) {
	if (!Number.isFinite(e)) throw RangeError(`Cannot format ${e} for a URL`);
	return Math.abs(e) >= 1e21 ? BigInt(e).toString() : String(Number(e.toFixed(3)));
}
// node_modules/@lazy-ease/core/dist/focal.js
var xo = (e, t, n) => Math.min(n, Math.max(t, e));
function So(e) {
	if (!e || !Number.isFinite(e.x) || !Number.isFinite(e.y)) return;
	let t = xo(Math.round(e.x), 0, 100), n = xo(Math.round(e.y), 0, 100);
	return t === 50 && n === 50 ? void 0 : {
		x: t,
		y: n
	};
}
function Co(e) {
	return `${e.x}% ${e.y}%`;
}
// node_modules/@lazy-ease/core/dist/source.js
var wo = "lazy-ease.invalid", To = {
	"http:": "80",
	"https:": "443"
};
function Eo(e) {
	try {
		return new URL(e, `http://${wo}`);
	} catch {
		return;
	}
}
function Do(e, t = []) {
	e = e.trim();
	let n = e ? Eo(e) : void 0;
	if (!n) return !1;
	if (!/^[a-z][a-z\d+.-]*:/i.test(e)) return n.host === wo;
	let r = To[n.protocol];
	return !!r && t.some((e) => {
		let t = Eo(`http://${e = e.trim()}`), i = /:(\d+)$/.exec(e)?.[1];
		return t?.pathname === "/" && !(t.search || t.hash || t.username || t.password) && t.hostname === n.hostname && (i === void 0 || +i == +(n.port || r));
	});
}
function Oo(e, t) {
	return /^\s*data:image\/(svg\+xml|gif)[;,]/i.test(e) || !Do(e, t) ? !0 : /\.(svg|gif)$/i.test(Eo(e.trim()).pathname);
}
// node_modules/@lazy-ease/core/dist/styles.js
var ko = (e) => `url("${e.replace(/["\\\n\r]/g, encodeURIComponent)}")`, Ao = /[;{}<>"'\\\n\r]|url\(/i;
function jo(e, t) {
	let n = e.trim();
	return n === "none" ? { style: {} } : /^data:/i.test(n) ? { style: {
		backgroundImage: ko(n),
		backgroundSize: "cover"
	} } : /^thumbhash:/i.test(n) ? t?.(n.slice(10)) : n && !Ao.test(n) ? { style: { backgroundColor: n } } : void 0;
}
// node_modules/@lazy-ease/core/dist/dom/guard.js
var Mo = (e, ...t) => {
	try {
		return e?.(...t);
	} catch (e) {
		setTimeout(() => {
			throw e;
		});
	}
}, No = [];
function Po(e, t, n, r, i) {
	let a = No.find((n) => n.root === e && n.margin === t);
	if (!a) {
		let n = /* @__PURE__ */ new Map();
		No.push(a = {
			root: e,
			margin: t,
			callbacks: n,
			observer: i(n)
		});
	}
	let { observer: o, callbacks: s } = a, c = (...e) => Mo(r, ...e), l = s.get(n);
	return l ? o.unobserve(n) : s.set(n, l = /* @__PURE__ */ new Set()), l.add(c), o.observe(n), () => {
		l.delete(c) && !l.size && (s.delete(n), o.unobserve(n), s.size || (o.disconnect(), No.splice(No.indexOf(a), 1)));
	};
}
function Fo(e, { root: t = null, rootMargin: n = "400px", dwellTime: r = 0 }, i) {
	if (typeof IntersectionObserver != "function") return i(), () => {};
	let a, o = () => {
		s(), i();
	}, s = Po(t, n, e, (e) => {
		e ? a || (r > 0 ? a = setTimeout(o, r) : o()) : (clearTimeout(a), a = void 0);
	}, (e) => new IntersectionObserver((t) => {
		for (let n of t) e.get(n.target)?.forEach((e) => e(n.isIntersecting));
	}, {
		root: t,
		rootMargin: n,
		scrollMargin: n
	}));
	return () => {
		clearTimeout(a), s();
	};
}
function Io(e, t) {
	return typeof ResizeObserver == "function" ? Po(void 0, void 0, e, t, (e) => new ResizeObserver((t) => {
		for (let { target: n, contentRect: r } of t) e.get(n)?.forEach((e) => e(r.width, r.height));
	})) : () => {};
}
// node_modules/@lazy-ease/core/dist/dom/controller.js
var Lo = "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=", Ro = [
	"backgroundColor",
	"backgroundImage",
	"backgroundSize",
	"backgroundPosition"
], zo = ["opacity", "transition"], Bo = [
	"sizes",
	"srcset",
	"src"
], Vo = (e) => e.style, Ho = (e, t) => {
	for (let n of t) Vo(e)[n] = "";
}, Uo = (e) => e.priority || e.loading === "native", Wo = (e, t) => JSON.stringify([
	e.src,
	e.srcset,
	e.url,
	e.version,
	...[...t].map((e) => e.getAttribute("data-le-srcset"))
]), Go = (e) => JSON.stringify(e, (e, t) => e == "root" || e == "loader" ? void 0 : t);
function Ko(e, t, n) {
	let r = (r, i) => {
		let a = {
			rootMargin: "400px",
			fadeDuration: 400,
			decodeTimeout: 250,
			quality: 75,
			...e
		};
		for (let e in r) {
			let t = r[e];
			t !== void 0 && (a[e] = t);
		}
		let o = +(a.src !== void 0) + +(a.srcset !== void 0 || a.url !== void 0), s = a.focalPoint, c = (Uo(a) ? o : o - 1) ? "needs exactly one of src, srcset/url or native" : a.sizes !== void 0 && a.srcset === void 0 ? "sizes needs srcset" : a.src !== void 0 && !(t && a.loader) && !Oo(a.src, a.domains) ? n : a.height !== void 0 && (a.width === void 0 || a.aspectRatio !== void 0) ? "height needs width and no aspectRatio" : a.fill && (a.width ?? a.height) !== void 0 ? "fill excludes width and height" : a.crop === "browser" && !(a.srcWidth && a.srcHeight) ? "browser crop needs srcWidth and srcHeight" : s && !(isFinite(s.x) && isFinite(s.y)) ? "focalPoint needs finite x and y" : a.placeholder !== void 0 && !jo(a.placeholder, a.thumbhash) ? "invalid placeholder" : "";
		if (c) throw TypeError(`[lazy-ease] ${c}`);
		return i && !Uo(a) && a.loading !== "eager" && Fo(i, a, () => {})(), a;
	};
	return {
		config: e,
		attach(e, n = {}) {
			let i = r(n), a = Symbol.for("lazy-ease.attachment"), o = e;
			if (o[a]) throw Error("[lazy-ease] The image is already attached");
			let s = o[a] = {}, c = Symbol.for("lazy-ease.target"), l = e, u = e.closest("[data-le]") ?? e, d = u === e ? void 0 : u, f = u, p = (t) => e.getAttribute(t), m = p("src"), h = m?.startsWith("data:") && m !== l[c]?.[1] ? m : l[c]?.[2] ?? Lo, g = () => e.parentElement?.tagName === "PICTURE" ? [...e.parentElement.querySelectorAll(":scope>source[data-le-srcset]")] : [], _ = Ro.map((e) => Vo(f)[e]), v = () => {
				Ho(e, zo), Ro.forEach((e, t) => Vo(f)[e] = _[t]);
			}, y = (t = e) => Bo.map((e) => t.getAttribute(e)), b = (t, n = e) => Bo.forEach((e, r) => {
				let i = t[r];
				i == null ? n.removeAttribute(e) : n.getAttribute(e) !== i && n.setAttribute(e, i);
			}), x, S, C = (t) => {
				x !== t && (x = t, u.setAttribute("data-state", t), Mo(i.onStateChange, t, e));
			}, w = u.getAttribute("data-state"), T = () => {
				S?.(), S = void 0, o[a] === s && delete o[a];
			}, E = () => {
				let n = g(), r = [e, ...n].map((e) => [e, y(e)]), a = l[c], o = !0;
				try {
					let r = Uo(i), s = r ? Lo : h, u = p("src"), m = e.hasAttribute("srcset") || (r ? (u ?? Lo) !== Lo : u != null && (u === a?.[1] || !u.startsWith("data:"))), _ = r ? void 0 : Wo(i, n);
					if (m && _ && a && a[0] !== _) {
						b([
							null,
							null,
							h
						]);
						for (let e of n) e.removeAttribute("srcset"), e.hasAttribute("data-le-sizes") && e.removeAttribute("sizes");
						m = !1;
					}
					l[c] = m && _ ? [
						_,
						u?.startsWith("data:") && u !== a?.[1] ? void 0 : u,
						h
					] : void 0;
					let v = r || m, w = !1, T = !1, E, ee, te, ne, re = /* @__PURE__ */ new Map(), ie = () => {}, ae = /* @__PURE__ */ new Set(), oe = [], se = (e, t) => {
						let n = setTimeout(() => {
							ae.delete(n), e();
						}, t);
						return ae.add(n), n;
					}, ce = (e) => {
						clearTimeout(e), ae.delete(e);
					}, le = (t, n) => {
						e.addEventListener(t, n), oe.push(() => e.removeEventListener(t, n));
					}, ue = i.fadeDuration;
					S = () => o = !1;
					let de = i.placeholder ? jo(i.placeholder, i.thumbhash) : void 0;
					if (!o) return;
					let fe = i.fill ? "fill" : i.height === void 0 ? i.aspectRatio === void 0 ? "intrinsic" : "ratio" : "fixed", pe = fe === "intrinsic" ? void 0 : So(i.focalPoint), me = (e) => {
						Ho(f, Ro), Object.assign(f.style, pe && e.backgroundImage ? {
							...e,
							backgroundPosition: Co(pe)
						} : e);
					};
					de && me(de.style);
					let he = () => ue <= 0 || matchMedia("(prefers-reduced-motion: reduce)").matches, ge = 0, _e = () => {}, ve = () => {
						ee?.cancel(), te?.cancel(), Ho(e, zo), Ho(f, Ro);
					}, ye = (t) => {
						if (w = !0, _e(), E = y(), C("loaded"), o) {
							if (e.style.opacity !== "0" || he()) ve();
							else {
								if (i.reveal) {
									let t = Mo(i.reveal, ge);
									if (!o) return;
									t && (ne = ee = e.animate?.(t, ue));
								}
								if (ne || (ee = e.animate?.({
									opacity: [0, 1],
									easing: "ease-out"
								}, ue)), Object.assign(e.style, {
									transition: `opacity ${ue}ms ease-out`,
									opacity: "1"
								}), (de ?? i).transparent) {
									let [e, t] = ne ? [.25, .6] : [.4, .8], { backgroundImage: n, backgroundColor: r } = f.style;
									te = f.animate?.({
										...n && { backgroundImage: `url(${Lo})` },
										...r && { backgroundColor: "transparent" }
									}, {
										duration: (t - e) * ue,
										delay: e * ue,
										fill: "forwards"
									});
								}
								se(ve, ue);
							}
							Mo(i.onDisplay, e, t);
						}
					}, be = () => {
						_e(), ve(), C("error");
					};
					le("load", (t) => {
						if (v && e.currentSrc !== s) {
							if (w) E = y();
							else if (r) ye(t);
							else {
								let n = e.currentSrc;
								new Promise((t) => {
									e.decode().then(() => t(!0), () => t(!1)), se(() => t(!0), i.decodeTimeout);
								}).then((r) => {
									o && !w && e.currentSrc === n && (r ? ye(t) : be());
								});
							}
						}
					}), le("error", () => {
						v && (w ? E && y().some((e, t) => e !== E[t]) && b(E) : be());
					});
					let xe = (t, n, r) => {
						let i = [
							t && n,
							t,
							r ?? p("src")
						];
						if (l[c] = [
							_,
							r,
							h
						], !(x === "error" && e.parentElement?.tagName !== "PICTURE" && y().every((e, t) => e === (i[t] ?? null))) && (!v && d && (e.style.opacity = "0", T = !0), v = !0, w || C("loading"), o)) {
							for (let e of g()) {
								re.has(e) || re.set(e, y(e));
								let t = e.getAttribute("data-le-sizes");
								t !== null && e.setAttribute("sizes", t), e.setAttribute("srcset", e.getAttribute("data-le-srcset"));
							}
							b(i);
						}
					}, Se = () => {
						if (de?.lazy && !w) {
							let e = Mo(de.lazy);
							if (!o) return;
							e && me(e);
						}
						i.src === void 0 ? xe(i.srcset, i.sizes, i.url) : Oo(i.src, i.domains) ? xe(void 0, void 0, i.src) : ie = t(i.src, i, fe, pe, e, d, f, () => o, se, ce, oe, xe);
					};
					if (S = (t) => {
						if (t && Wo(t, g()) === _ && Go(t) === Go(i) && t.root === i.root && t.loader === i.loader) return i = t;
						o = !1, oe.forEach((e) => e()), ae.forEach(clearTimeout), w ? ve() : T && Ho(e, zo), t && (ie(), Uo(t) || (b([
							null,
							null,
							h
						]), l[c] = void 0, re.forEach((e, t) => b(e, t))));
					}, m && e.complete ? e.naturalWidth > 0 ? ye() : be() : C(m ? "loading" : "idle"), !o) return;
					i.reveal && d && !r && !(m && e.complete) && !he() && oe.push(_e = Io(d, (e, t) => ge = e > t ? e : t)), r ? i.priority && (e.setAttribute("fetchpriority", "high"), e.setAttribute("loading", "eager")) : i.loading === "eager" ? Se() : oe.push(Fo(f, i, Se));
				} catch (e) {
					throw o && (T(), r.forEach(([e, t]) => b(t, e)), l[c] = a, v(), w === null ? u.removeAttribute("data-state") : u.setAttribute("data-state", w)), e;
				}
			};
			return E(), {
				get state() {
					return x;
				},
				update(t) {
					let n = r(t, e);
					S && !S(n) && (v(), i = n, E());
				},
				destroy: T
			};
		}
	};
}
// node_modules/@lazy-ease/core/dist/prepared.js
function qo(e = {}) {
	return Ko(e, void 0, "src needs createLazyEase from @lazy-ease/core");
}
// node_modules/@lazy-ease/core/dist/thumbhash.js
var Jo = /^[A-Za-z0-9+/_-]+={0,2}$/, Yo = 256;
function Xo(e) {
	if (!Jo.test(e)) return;
	let t;
	try {
		t = atob(e.replace(/-/g, "+").replace(/_/g, "/"));
	} catch {
		return;
	}
	let n = Uint8Array.from(t, (e) => e.charCodeAt(0));
	if (!(n.length < 5 || $o(n) && n.length < 6)) return n;
}
function Zo(e) {
	let t = e.indexOf(",");
	if (!/^data:image\/png;base64,/i.test(e.slice(0, t + 1))) return;
	let n;
	try {
		n = atob(e.slice(t + 1, t + 33));
	} catch {
		return;
	}
	if (n.length < 24 || n.slice(12, 16) !== "IHDR") return;
	let r = (e) => [
		0,
		1,
		2,
		3
	].reduce((t, r) => t * 256 + n.charCodeAt(e + r), 0), i = [r(16), r(20)];
	return i[0] && i[1] ? i : void 0;
}
function Qo(e, t, n) {
	let r = t > 0 && Zo(e);
	if (!r) return e;
	let [i, a] = r;
	return `data:image/svg+xml,${`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${i} ${a}'><filter id='b' color-interpolation-filters='sRGB'><feGaussianBlur stdDeviation='${bo(t / 100 * Math.max(i, a))}'/>` + (n ? "" : "<feComponentTransfer><feFuncA type='discrete' tableValues='1 1'/></feComponentTransfer>") + `</filter><image width='${i}' height='${a}' preserveAspectRatio='none' filter='url(%23b)' href='${e}'/></svg>`}`;
}
var $o = (e) => e[2] >> 7 == 1, es = (e) => Math.round(Math.max(0, Math.min(1, e)) * 255);
function ts(e, t = {}) {
	let { blur: n = 8 } = t;
	if (!Number.isFinite(n) || n < 0) throw RangeError("[lazy-ease] thumbhash blur must be a finite number from 0");
	let r = /* @__PURE__ */ new Map();
	return (t) => {
		let i = Xo(t);
		if (!i) return;
		let { r: a, g: o, b: s, a: c } = e.thumbHashToAverageRGBA(i), l = [
			a,
			o,
			s
		].map(es), u = c >= 1 ? `#${l.map((e) => e.toString(16).padStart(2, "0")).join("")}` : `rgba(${l.join(", ")}, ${bo(c)})`, d = $o(i);
		return {
			style: { backgroundColor: u },
			transparent: d,
			lazy: () => {
				let a = r.get(t);
				if (!a) {
					let o = {
						backgroundImage: ko(Qo(e.thumbHashToDataURL(i), n, d)),
						backgroundSize: "cover"
					};
					a = d ? o : {
						backgroundColor: u,
						...o
					}, r.size >= Yo && r.delete(r.keys().next().value), r.set(t, a);
				}
				return a;
			}
		};
	};
}
// node_modules/@lazy-ease/vanilla/dist/css.js
var ns = ":where([data-le]:not(img)){display:block;overflow:hidden;background-size:cover;background-position:50%;background-repeat:no-repeat}:where([data-le]) :where(picture){display:contents}:where([data-le]) :where(img){display:block;width:100%;height:100%;object-fit:cover}:where([data-le]:not([data-state=error]) img,img[data-le]:not([data-state=error])):where([data-le-src],[data-le-srcset],[data-le-url]){color:transparent}\n";
// node_modules/thumbhash/thumbhash.js
function rs(e) {
	let { PI: t, min: n, max: r, cos: i, round: a } = Math, o = e[0] | e[1] << 8 | e[2] << 16, s = e[3] | e[4] << 8, c = (o & 63) / 63, l = (o >> 6 & 63) / 31.5 - 1, u = (o >> 12 & 63) / 31.5 - 1, d = (o >> 18 & 31) / 31, f = o >> 23, p = (s >> 3 & 63) / 63, m = (s >> 9 & 63) / 63, h = s >> 15, g = r(3, h ? f ? 5 : 7 : s & 7), _ = r(3, h ? s & 7 : f ? 5 : 7), v = f ? (e[5] & 15) / 15 : 1, y = (e[5] >> 4) / 15, b = f ? 6 : 5, x = 0, S = (t, n, r) => {
		let i = [];
		for (let a = 0; a < n; a++) for (let o = +!a; o * n < t * (n - a); o++) i.push(((e[b + (x >> 1)] >> ((x++ & 1) << 2) & 15) / 7.5 - 1) * r);
		return i;
	}, C = S(g, _, d), w = S(3, 3, p * 1.25), T = S(3, 3, m * 1.25), E = f && S(5, 5, y), ee = as(e), te = a(ee > 1 ? 32 : 32 * ee), ne = a(ee > 1 ? 32 / ee : 32), re = new Uint8Array(te * ne * 4), ie = [], ae = [];
	for (let e = 0, a = 0; e < ne; e++) for (let o = 0; o < te; o++, a += 4) {
		let s = c, d = l, p = u, m = v;
		for (let e = 0, n = r(g, f ? 5 : 3); e < n; e++) ie[e] = i(t / te * (o + .5) * e);
		for (let n = 0, a = r(_, f ? 5 : 3); n < a; n++) ae[n] = i(t / ne * (e + .5) * n);
		for (let e = 0, t = 0; e < _; e++) for (let n = +!e, r = ae[e] * 2; n * _ < g * (_ - e); n++, t++) s += C[t] * ie[n] * r;
		for (let e = 0, t = 0; e < 3; e++) for (let n = +!e, r = ae[e] * 2; n < 3 - e; n++, t++) {
			let e = ie[n] * r;
			d += w[t] * e, p += T[t] * e;
		}
		if (f) for (let e = 0, t = 0; e < 5; e++) for (let n = +!e, r = ae[e] * 2; n < 5 - e; n++, t++) m += E[t] * ie[n] * r;
		let h = s - 2 / 3 * d, y = (3 * s - h + p) / 2, b = y - p;
		re[a] = r(0, 255 * n(1, y)), re[a + 1] = r(0, 255 * n(1, b)), re[a + 2] = r(0, 255 * n(1, h)), re[a + 3] = r(0, 255 * n(1, m));
	}
	return {
		w: te,
		h: ne,
		rgba: re
	};
}
function is(e) {
	let { min: t, max: n } = Math, r = e[0] | e[1] << 8 | e[2] << 16, i = (r & 63) / 63, a = (r >> 6 & 63) / 31.5 - 1, o = (r >> 12 & 63) / 31.5 - 1, s = r >> 23 ? (e[5] & 15) / 15 : 1, c = i - 2 / 3 * a, l = (3 * i - c + o) / 2, u = l - o;
	return {
		r: n(0, t(1, l)),
		g: n(0, t(1, u)),
		b: n(0, t(1, c)),
		a: s
	};
}
function as(e) {
	let t = e[3], n = e[2] & 128, r = e[4] & 128;
	return (r ? n ? 5 : 7 : t & 7) / (r ? t & 7 : n ? 5 : 7);
}
function os(e, t, n) {
	let r = e * 4 + 1, i = 6 + t * (5 + r), a = [
		137,
		80,
		78,
		71,
		13,
		10,
		26,
		10,
		0,
		0,
		0,
		13,
		73,
		72,
		68,
		82,
		0,
		0,
		e >> 8,
		e & 255,
		0,
		0,
		t >> 8,
		t & 255,
		8,
		6,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		i >>> 24,
		i >> 16 & 255,
		i >> 8 & 255,
		i & 255,
		73,
		68,
		65,
		84,
		120,
		1
	], o = [
		0,
		498536548,
		997073096,
		651767980,
		0x76dc4190,
		0x6b6b51f4,
		0x4db26158,
		0x5005713c,
		-306674912,
		-0xff06cbc,
		-690576408,
		-882789492,
		-0x649b3d50,
		-0x792c2d2c,
		-0x5ff51d88,
		-0x42420de4
	], s = 1, c = 0;
	for (let e = 0, i = 0, o = r - 1; e < t; e++, o += r - 1) for (a.push(e + 1 < t ? 0 : 1, r & 255, r >> 8, ~r & 255, r >> 8 ^ 255, 0), c = (c + s) % 65521; i < o; i++) {
		let e = n[i] & 255;
		a.push(e), s = (s + e) % 65521, c = (c + s) % 65521;
	}
	a.push(c >> 8, c & 255, s >> 8, s & 255, 0, 0, 0, 0, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130);
	for (let [e, t] of [[12, 29], [37, 41 + i]]) {
		let n = -1;
		for (let r = e; r < t; r++) n ^= a[r], n = n >>> 4 ^ o[n & 15], n = n >>> 4 ^ o[n & 15];
		n = ~n, a[t++] = n >>> 24, a[t++] = n >> 16 & 255, a[t++] = n >> 8 & 255, a[t++] = n & 255;
	}
	return "data:image/png;base64," + btoa(String.fromCharCode(...a));
}
function ss(e) {
	let t = rs(e);
	return os(t.w, t.h, t.rgba);
}
// src/components/sp-plant-photo.ts
var cs, ls = ts({
	thumbHashToAverageRGBA: is,
	thumbHashToDataURL: ss
}), us = qo({ thumbhash: ls }), ds = { rootMargin: "400px" }, fs = 150, ps = [
	"backgroundColor",
	"backgroundImage",
	"backgroundSize"
], ms = /* @__PURE__ */ new Set(), hs = class extends k {
	constructor(...e) {
		super(...e), this.photoId = null, this.photo = null, this.thumbhash = null, this.name = "", this.size = "small", this.l = V, this._url = null, this._urlFor = null, this._watched = null, this._near = !1, this._painted = null;
	}
	connectedCallback() {
		super.connectedCallback(), this.hasUpdated && this._sync();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), queueMicrotask(() => {
			this.isConnected || (this._unwatch?.(), this._unwatch = void 0, this._watched = null, this._near = !1, this._release());
		});
	}
	render() {
		return D`<div class="tile" part="tile" data-le>${this.photoId && this.photo ? D`<img alt=${this.l.t("photo.alt", { name: this.name })}>` : this.photoId && this.thumbhash ? "" : D`<ha-icon aria-hidden="true" icon="mdi:sprout"></ha-icon>`}</div>`;
	}
	updated() {
		this._sync();
	}
	_tile() {
		return this.renderRoot.querySelector(".tile");
	}
	_sync() {
		if (!this.isConnected) return;
		let e = this.photoId, t = this._tile();
		e !== this._watched && (this._unwatch?.(), this._unwatch = void 0, this._watched = e, e && t && (this._near ? this._want(e) : this._unwatch = Fo(t, ds, () => {
			this._unwatch = void 0, this._near = !0, this._want(e);
		})));
		let n = this.renderRoot.querySelector("img");
		if (!e || !this.photo || !n) {
			let t = this._url !== null;
			this._release(), this._paint(e ? this.thumbhash : null), t && e && e === this._watched && this._near && this._want(e);
		} else e === this._urlFor && this._attachment || this._show(n, e, this.photo);
	}
	_want(e) {
		this.photoId === e && (this.photo || this._paint(this.thumbhash), this.dispatchEvent(new CustomEvent("photo-wanted", {
			detail: { photoId: e },
			bubbles: !0,
			composed: !0
		})));
	}
	_show(e, t, n) {
		let r = URL.createObjectURL(n), i = {
			url: r,
			loading: "eager",
			fadeDuration: ms.has(t) ? 0 : fs,
			onDisplay: () => {
				this._url === r && ms.add(t);
			},
			onStateChange: (e) => {
				e === "error" && this._url === r && this.dispatchEvent(new CustomEvent("photo-error", {
					bubbles: !0,
					composed: !0
				}));
			}
		};
		this.thumbhash && ls(this.thumbhash) && (i.placeholder = `thumbhash:${this.thumbhash}`), this._clearPaint();
		let a = this._url;
		this._url = r, this._urlFor = t, this._attachment ? this._attachment.update(i) : this._attachment = us.attach(e, i), a && URL.revokeObjectURL(a);
	}
	_release() {
		this._attachment && (this._attachment.destroy(), this._attachment = void 0, this._clearPaint()), this._url && URL.revokeObjectURL(this._url), this._url = null, this._urlFor = null;
	}
	_paint(e) {
		let t = e ? `${e}:${this._near}` : null;
		if (t === this._painted) return;
		this._clearPaint();
		let n = e ? ls(e) : void 0, r = this._tile();
		n && r && (this._painted = t, Object.assign(r.style, n.style, this._near ? n.lazy?.() : void 0));
	}
	_clearPaint() {
		let e = this._tile();
		if (e) for (let t of ps) e.style[t] = "";
		this._painted = null;
	}
};
cs = hs, cs.styles = [
	W,
	u(ns),
	so
], G([A({ attribute: !1 })], hs.prototype, "photoId", void 0), G([A({ attribute: !1 })], hs.prototype, "photo", void 0), G([A({ attribute: !1 })], hs.prototype, "thumbhash", void 0), G([A()], hs.prototype, "name", void 0), G([A({ reflect: !0 })], hs.prototype, "size", void 0), G([A({ attribute: !1 })], hs.prototype, "l", void 0), customElements.get("sp-plant-photo") || customElements.define("sp-plant-photo", hs);
function gs() {
	return new DOMException("The photo request was cancelled.", "AbortError");
}
var _s = new class {
	constructor(e = 4) {
		this._limit = e, this._running = 0, this._waiting = [];
	}
	get running() {
		return this._running;
	}
	get waiting() {
		return this._waiting.length;
	}
	run(e, t, n = !1) {
		return t.aborted ? Promise.reject(gs()) : new Promise((r, i) => {
			let a = {
				start: () => {
					t.removeEventListener("abort", a.drop), this._running++;
					let n = !1, o = () => {
						n || (n = !0, t.removeEventListener("abort", o), this._running--, queueMicrotask(() => this._next()));
					};
					t.addEventListener("abort", o, { once: !0 });
					let s;
					try {
						s = e();
					} catch (e) {
						s = Promise.reject(e);
					}
					s.then(r, i).finally(o);
				},
				drop: () => {
					let e = this._waiting.indexOf(a);
					e >= 0 && this._waiting.splice(e, 1), i(gs());
				}
			};
			this._running < this._limit ? a.start() : (t.addEventListener("abort", a.drop, { once: !0 }), n ? this._waiting.unshift(a) : this._waiting.push(a));
		});
	}
	_next() {
		for (; this._running < this._limit && this._waiting.length;) this._waiting.shift().start();
	}
}(), vs = 3e4;
function ys(e, t = Date.now()) {
	return e >= 5 ? null : t + vs * 2 ** (e - 1);
}
// src/components/sp-care-photo.ts
var bs, xs = { rootMargin: "400px" }, Ss = 150, Cs = [
	"backgroundColor",
	"backgroundImage",
	"backgroundSize"
], ws = /* @__PURE__ */ new Set(), Ts = class extends k {
	constructor(...e) {
		super(...e), this.plantId = "", this.eventId = "", this.photoId = "", this.version = "", this.thumbhash = null, this.size = "thumb", this.variant = "thumb", this.eager = !1, this.alt = "", this._failed = !1, this._key = null, this._url = null, this._attempts = 0;
	}
	connectedCallback() {
		super.connectedCallback(), this.hasUpdated && this._sync();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), queueMicrotask(() => {
			this.isConnected || this._release();
		});
	}
	render() {
		return D`<div class="box" data-le>${this._failed || !this.version ? D`<ha-icon aria-hidden="true" icon="mdi:image-off-outline"></ha-icon>` : D`<img alt=${this.alt}>`}</div>`;
	}
	updated() {
		this._sync();
	}
	_sync() {
		if (!this.isConnected || !this.hass || !this.photoId || !this.version) return;
		let e = `${this.plantId}/${this.eventId}/${this.photoId}/${this.variant}/${this.version}`;
		if (e === this._key) return;
		this._release(), this._key = e, this._failed = !1, this._attempts = 0, this._paint();
		let t = this.renderRoot.querySelector(".box");
		this.eager || !t ? this._load(e) : this._unwatch = Fo(t, xs, () => {
			this._unwatch = void 0, this._load(e);
		});
	}
	_load(e) {
		let t = this.hass;
		if (!t || e !== this._key) return;
		let { plantId: n, eventId: r, photoId: i, version: a, variant: o } = this, s = new AbortController();
		this._abort = s, _s.run(() => z.fetchCarePhoto(t, n, r, i, a, o, s.signal), s.signal, this.eager).then((t) => {
			s.signal.aborted || e !== this._key || this._show(e, t);
		}).catch(() => {
			s.signal.aborted || e !== this._key || this._fail();
		});
	}
	_fail() {
		this._attachment && (this._attachment.destroy(), this._attachment = void 0), this._url && URL.revokeObjectURL(this._url), this._url = null, this._clearPaint(), this._failed = !0;
		let e = this._key, t = ys(++this._attempts);
		clearTimeout(this._retry), e && t !== null && (this._retry = setTimeout(() => {
			this._retry = void 0, this.isConnected && e === this._key && (this._failed = !1, this._paint(), this.updateComplete.then(() => this._load(e)));
		}, Math.max(0, t - Date.now())));
	}
	_show(e, t) {
		let n = this.renderRoot.querySelector("img");
		if (!n) return;
		let r = URL.createObjectURL(t), i = {
			url: r,
			loading: "eager",
			fadeDuration: ws.has(e) ? 0 : Ss,
			onDisplay: () => {
				this._url === r && ws.add(e);
			},
			onStateChange: (e) => {
				e === "error" && this._url === r && this._fail();
			}
		};
		this.thumbhash && ls(this.thumbhash) && (i.placeholder = `thumbhash:${this.thumbhash}`), this._clearPaint();
		let a = this._url;
		this._url = r, this._attachment ? this._attachment.update(i) : this._attachment = us.attach(n, i), a && URL.revokeObjectURL(a);
	}
	_release() {
		clearTimeout(this._retry), this._retry = void 0, this._abort?.abort(), this._abort = void 0, this._unwatch?.(), this._unwatch = void 0, this._attachment && (this._attachment.destroy(), this._attachment = void 0), this._clearPaint(), this._url && URL.revokeObjectURL(this._url), this._url = null, this._key = null;
	}
	_paint() {
		let e = this.thumbhash ? ls(this.thumbhash) : void 0, t = this.renderRoot.querySelector(".box");
		e && t && Object.assign(t.style, e.style, e.lazy?.());
	}
	_clearPaint() {
		let e = this.renderRoot.querySelector(".box");
		if (e) for (let t of Cs) e.style[t] = "";
	}
};
bs = Ts, bs.styles = [
	W,
	u(ns),
	d`
    :host { display: block; width: 100%; height: 100%; }
    .box { width: 100%; height: 100%; overflow: hidden; display: grid; place-items: center; border-radius: inherit;
      background-color: color-mix(in srgb, var(--sp-primary) 12%, transparent); color: var(--sp-text-secondary); }
    img { width: 100%; height: 100%; object-fit: cover; display: block; }
    :host([size="large"]) .box { background-color: transparent; }
    :host([size="large"]) img { object-fit: contain; }
    ha-icon { --mdc-icon-size: 22px; }
  `
], G([A({ attribute: !1 })], Ts.prototype, "hass", void 0), G([A({ attribute: !1 })], Ts.prototype, "plantId", void 0), G([A({ attribute: !1 })], Ts.prototype, "eventId", void 0), G([A({ attribute: !1 })], Ts.prototype, "photoId", void 0), G([A({ attribute: !1 })], Ts.prototype, "version", void 0), G([A({ attribute: !1 })], Ts.prototype, "thumbhash", void 0), G([A({ reflect: !0 })], Ts.prototype, "size", void 0), G([A({ attribute: !1 })], Ts.prototype, "variant", void 0), G([A({ type: Boolean })], Ts.prototype, "eager", void 0), G([A()], Ts.prototype, "alt", void 0), G([j()], Ts.prototype, "_failed", void 0), customElements.get("sp-care-photo") || customElements.define("sp-care-photo", Ts);
// src/components/sp-care-sheet.ts
var Es, Ds = "(max-width: 600px), (hover: none) and (max-width: 900px)";
function Os() {
	return typeof window.matchMedia == "function" && window.matchMedia("(max-width: 600px), (hover: none) and (max-width: 900px)").matches;
}
var ks = 100, As = 40, js = .6, Ms = "button, input:not([type=hidden]), select, textarea, a[href], [tabindex]:not([tabindex='-1'])", Ns = class extends k {
	constructor(...e) {
		super(...e), this.label = "", this.closeLabel = "Close", this.locked = !1, this.dropping = !1, this._drag = null, this._pressOnBackdrop = !1, this._lastFocus = null, this._fit = () => {
			let e = window.visualViewport;
			e && (this.style.setProperty("--sp-vvh", `${e.height}px`), this.style.setProperty("--sp-kb", `${Math.max(0, window.innerHeight - e.height - e.offsetTop)}px`));
		};
	}
	get dialog() {
		return this.renderRoot?.querySelector("dialog") ?? null;
	}
	connectedCallback() {
		super.connectedCallback(), window.visualViewport?.addEventListener("resize", this._fit), window.visualViewport?.addEventListener("scroll", this._fit), this._fit(), this.hasUpdated && this.updateComplete.then(() => this._show());
	}
	disconnectedCallback() {
		window.visualViewport?.removeEventListener("resize", this._fit), window.visualViewport?.removeEventListener("scroll", this._fit), super.disconnectedCallback();
	}
	updated() {
		this._show();
	}
	_show() {
		let e = this.dialog;
		if (e && !e.open && this.isConnected) {
			if (typeof e.showModal != "function") e.setAttribute("open", "");
			else try {
				e.showModal();
			} catch {
				e.setAttribute("open", "");
			}
		}
	}
	_closed() {
		if (!this.isConnected) return;
		this._show();
		let e = this._lastFocus;
		e?.isConnected && !e.matches(":disabled") && e.focus({ preventScroll: !0 }), this._request("escape");
	}
	focusClose() {
		this.renderRoot.querySelector(".close")?.focus();
	}
	_request(e) {
		this.dispatchEvent(new CustomEvent("sheet-close-request", {
			detail: { via: e },
			bubbles: !0,
			composed: !0
		}));
	}
	_focusables() {
		let e = [], t = (n) => {
			if (n instanceof HTMLSlotElement) for (let e of n.assignedElements({ flatten: !0 })) t(e);
			else {
				n instanceof HTMLElement && n.matches(Ms) && !n.matches(":disabled") && !n.closest("fieldset[disabled]") && n.getClientRects().length && e.push(n);
				for (let e of n.children) t(e);
			}
		}, n = this.renderRoot.querySelector("slot[name=overlay]");
		if (n?.assignedElements().length) t(n);
		else {
			let e = this.dialog;
			e && t(e);
		}
		return e;
	}
	_keydown(e) {
		if (e.key !== "Tab") return;
		let t = this._focusables();
		if (!t.length) return;
		let n = e.composedPath()[0], r = n ? t.indexOf(n) : -1;
		e.shiftKey && r <= 0 ? (e.preventDefault(), t.at(-1).focus()) : e.shiftKey || r !== -1 && r !== t.length - 1 || (e.preventDefault(), t[0].focus());
	}
	_down(e) {
		if (!(!Os() || e.button > 0 || e.target?.closest?.("button"))) {
			this._drag = {
				id: e.pointerId,
				y: e.clientY,
				dy: 0,
				t: performance.now()
			}, this.dialog?.classList.remove("settle");
			try {
				e.currentTarget.setPointerCapture(e.pointerId);
			} catch {}
		}
	}
	_move(e) {
		let t = this._drag;
		if (!t || e.pointerId !== t.id) return;
		t.dy = Math.max(0, e.clientY - t.y);
		let n = this.locked ? Math.min(t.dy * .2, 24) : t.dy, r = this.dialog;
		r && (r.style.translate = `0 ${n}px`);
	}
	_up(e, t) {
		let n = this._drag;
		if (!n || e.pointerId !== n.id) return;
		this._drag = null;
		let r = n.dy > As && n.dy / Math.max(1, performance.now() - n.t) > js, i = !t && !this.locked && (n.dy > ks || r), a = this.dialog;
		a && (ro() || a.classList.add("settle"), a.style.translate = ""), i && this._request("swipe");
	}
	render() {
		return D`<dialog aria-label=${this.label} @cancel=${(e) => {
			e.preventDefault(), this._request("escape");
		}} @close=${() => this._closed()}
        @pointerdown=${(e) => {
			this._pressOnBackdrop = e.target === e.currentTarget;
		}}
        @click=${(e) => {
			let t = this._pressOnBackdrop && e.target === e.currentTarget;
			this._pressOnBackdrop = !1, t && this._request("backdrop");
		}}
        @focusin=${(e) => {
			this._lastFocus = e.composedPath()[0];
		}} @keydown=${(e) => this._keydown(e)}>
      <div class="top" @pointerdown=${(e) => this._down(e)} @pointermove=${(e) => this._move(e)}
        @pointerup=${(e) => this._up(e, !1)} @pointercancel=${(e) => this._up(e, !0)}>
        <span class="grip" aria-hidden="true"></span>
        <div class="head"><slot name="heading"></slot>
          <button type="button" class="close" aria-label=${this.closeLabel} title=${this.closeLabel} ?disabled=${this.locked} @click=${() => this._request("button")}><ha-icon aria-hidden="true" icon="mdi:close"></ha-icon></button></div>
      </div>
      <div class="body"><slot></slot></div>
      <div class="foot"><slot name="footer"></slot></div>
      <slot name="overlay"></slot>
    </dialog>`;
	}
};
Es = Ns, Es.styles = d`
    :host { display: contents; }
    dialog { position: fixed; box-sizing: border-box; display: none; flex-direction: column; margin: auto; padding: 0; border: 0; overflow: hidden;
      inset: 0; width: min(560px, calc(100vw - 32px)); max-width: none; height: fit-content; max-height: min(85vh, 760px);
      border-radius: var(--ha-dialog-border-radius, 24px); color: var(--primary-text-color, #212121);
      background: var(--ha-dialog-surface-background, var(--mdc-theme-surface, var(--card-background-color, #fff)));
      box-shadow: 0 12px 40px rgba(0, 0, 0, .35); font: inherit; }
    dialog[open] { display: flex; animation: sp-sheet-pop .18s ease-out; }
    dialog::backdrop { background: var(--mdc-dialog-scrim-color, rgba(0, 0, 0, .45)); }
    :host([dropping]) dialog { outline: 2px dashed var(--sp-primary, #009ac7); outline-offset: -6px; }
    dialog *, dialog *::before, dialog *::after { box-sizing: border-box; }
    .top { flex: 0 0 auto; }
    .grip { display: none; }
    .head { display: flex; align-items: center; gap: 8px; padding: 16px 12px 8px 24px; }
    ::slotted([slot="heading"]) { flex: 1 1 auto; min-width: 0; margin: 0; font-size: 22px; font-weight: 400; line-height: 1.3; overflow-wrap: break-word; hyphens: auto; }
    .close { display: grid; place-items: center; flex: 0 0 48px; width: 48px; height: 48px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: inherit; cursor: pointer; }
    .close:hover:not(:disabled) { background: color-mix(in srgb, currentColor 8%, transparent); }
    .close:disabled { opacity: .38; cursor: default; }
    .close:focus-visible { outline: 2px solid var(--sp-primary, #009ac7); outline-offset: -2px; }
    .close ha-icon { --mdc-icon-size: 24px; }
    .body { flex: 1 1 auto; min-height: 0; overflow: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 16px; padding: 8px 24px 16px; }
    .foot { flex: 0 0 auto; padding: 12px 24px 20px; border-top: 1px solid var(--divider-color, #e0e0e0); }
    .settle { transition: translate .18s ease-out; }
    @keyframes sp-sheet-pop { from { opacity: 0; transform: translateY(8px); } }
    @keyframes sp-sheet-up { from { transform: translateY(100%); } }
    @media ${u(Ds)} {
      dialog { inset: auto 0 var(--sp-kb, 0px) 0; width: 100%; max-height: calc(var(--sp-vvh, 100dvh) * .9); margin: 0; border-radius: 16px 16px 0 0; }
      dialog[open] { animation: sp-sheet-up .22s ease-out; }
      .top { touch-action: none; cursor: grab; }
      .grip { display: block; width: 32px; height: 4px; margin: 10px auto 0; border-radius: 2px; background: var(--secondary-text-color, #727272); opacity: .5; }
      .head { padding: 4px calc(4px + env(safe-area-inset-right, 0px)) 4px calc(16px + env(safe-area-inset-left, 0px)); }
      ::slotted([slot="heading"]) { font-size: 18px; font-weight: 500; }
      .body { padding: 8px calc(16px + env(safe-area-inset-right, 0px)) 16px calc(16px + env(safe-area-inset-left, 0px)); }
      .foot { padding: 12px calc(16px + env(safe-area-inset-right, 0px)) calc(12px + env(safe-area-inset-bottom, 0px)) calc(16px + env(safe-area-inset-left, 0px)); }
    }
    @media (prefers-reduced-motion: reduce) { dialog[open] { animation: none; } .settle { transition: none; } }
  `, G([A()], Ns.prototype, "label", void 0), G([A({ attribute: !1 })], Ns.prototype, "closeLabel", void 0), G([A({
	type: Boolean,
	reflect: !0
})], Ns.prototype, "locked", void 0), G([A({
	type: Boolean,
	reflect: !0
})], Ns.prototype, "dropping", void 0), customElements.get("sp-care-sheet") || customElements.define("sp-care-sheet", Ns);
// src/care-photos.ts
function Ps(e) {
	if (typeof e != "object" || !e || Array.isArray(e)) return null;
	let { per_entry: t, per_plant: n, total: r } = e, i = (e) => typeof e == "number" && Number.isSafeInteger(e) && e > 0;
	return i(t) && i(n) && i(r) ? {
		per_entry: t,
		per_plant: n,
		total: r
	} : null;
}
var Fs = /Home Assistant\/(\d+)\.(\d+)\.(\d+)/;
function Is(e) {
	if (!/Android/.test(e)) return !0;
	let t = Fs.exec(e);
	if (!t) return !0;
	let [n, r, i] = t.slice(1).map(Number);
	return n * 1e4 + r * 100 + i >= 20261101;
}
var Ls;
function Rs() {
	return Ls ?? (Ls = Is(typeof navigator > "u" ? "" : navigator.userAgent)), Ls;
}
var zs = 1600;
function Bs() {
	return typeof window < "u" && typeof window.matchMedia == "function" && window.matchMedia("(hover: none)").matches;
}
var Vs = class {
	constructor(e) {
		this.work = null, this.crop = null, this.applied = null, this.generation = 0, this._settle = () => void 0, this.original = e, this.ready = new Promise((e) => {
			this._settle = e;
		});
	}
	get released() {
		return this.original === null;
	}
	setWork(e) {
		this.released ? e.release() : (this.work?.release(), this.work = e, this._settle());
	}
	settle() {
		this._settle();
	}
	release() {
		this.work?.release(), this.work = null, this.original = null, this._settle();
	}
};
function Hs(e = typeof window > "u" ? 1 : window.devicePixelRatio) {
	return e > 1 ? "thumb2x" : "thumb";
}
function Us() {
	let e = /* @__PURE__ */ new Uint8Array(16);
	return crypto.getRandomValues(e), [...e].map((e) => e.toString(16).padStart(2, "0")).join("");
}
var J = (e) => e?.photos?.length ?? 0;
function Ws(e, t, n) {
	return e.t("care_photos.entry", {
		kind: n,
		date: e.date(t.local_date)
	});
}
function Gs(e) {
	return Math.min(1, Math.max(0, Math.floor(e * 4) / 4));
}
function Ks(e, t) {
	return e.number(typeof t == "number" && Number.isFinite(t) && t > 0 ? Math.floor(t / 1048576) : 0);
}
function qs(e) {
	return e instanceof L && [
		"photo_limit",
		"disk_low",
		"upload_cancelled",
		"disk_full",
		"storage_full",
		"unauthorized",
		"integration_not_loaded",
		"not_found"
	].includes(e.code);
}
function Js(e, t, n) {
	if (!(t instanceof L)) return t instanceof Error && t.message ? t.message : n(t);
	let r = t.details.max;
	switch (t.code) {
		case "photo_limit": {
			let n = t.details.scope, i = n === "plant" ? "care_photos.plant_full" : n === "total" ? "care_photos.error_limit_total" : "care_photos.entry_full";
			return e.t(i, { max: typeof r == "number" ? r : "?" });
		}
		case "disk_low": return e.t("care_photos.error_disk_low");
		case "upload_too_large": return e.t("care_photos.error_proxy");
		case "photo_too_large": return e.t("care_photos.error_too_large");
		case "upload_timeout": return e.t("care_photos.error_timeout");
		case "upload_cancelled": return e.t("care_photos.error_cancelled");
		case "invalid_date": return e.t("care.error_date");
		case "photo_key_conflict": return e.t("care_photos.error_key_conflict");
		case "upload_in_progress": return e.t("care_photos.error_in_progress");
		case "note_needs_text": return e.t("care_photos.error_note_needs_text");
		default: return n(t);
	}
}
function Ys(e) {
	if (!(e instanceof L) || e.code !== "disk_low" || e.details.override_allowed !== !0) return null;
	let t = e.details.free_bytes;
	return typeof t == "number" && Number.isFinite(t) ? t : 0;
}
// src/views/care-photos.ts
var Xs = d`
  .photo-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 64px)); gap: 6px; margin-top: 8px; }
  .photo-grid button.thumb, .li button.recent-thumb, .photo-previews .preview { position: relative; display: block; width: 100%; aspect-ratio: 1; padding: 0; border: 0; border-radius: 8px; overflow: hidden; background: transparent; cursor: pointer; min-width: 0; }
  .li button.recent-thumb { width: 40px; height: 40px; flex: none; }
  @media (max-width: 600px) { .li button.recent-thumb { width: 44px; height: 44px; } }
  .photo-grid button.thumb { min-height: 44px; }
  button.thumb:focus-visible, button.recent-thumb:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
  .thumb sp-care-photo, .recent-thumb sp-care-photo { border-radius: inherit; }
  .recent-thumb .more { position: absolute; inset: 0; display: grid; place-items: center; background: rgba(0, 0, 0, .5); color: #fff; font-size: 13px; font-weight: 500; }
  .photo-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .photo-field > .small { margin: 0; }
  /* Four tiles to a row, three on a phone. The 12 px gap keeps the 44 px
     targets that overhang a photo apart from its neighbour's, and focus
     rings clear of the next tile. */
  ul.photo-previews { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px;
    /* Plant colours from the theme: darker on a light card, lighter on a dark one. */
    --sp-leaf: color-mix(in srgb, var(--sp-success) 75%, var(--sp-text));
    --sp-leaf-light: color-mix(in srgb, var(--sp-success) 55%, var(--sp-card));
    --sp-leaf-wash: color-mix(in srgb, var(--sp-success) 12%, transparent);
    --sp-soil: color-mix(in srgb, #9c6a3a 75%, var(--sp-text));
    --sp-warn-line: color-mix(in srgb, var(--sp-warning) 70%, var(--sp-text)); }
  .photo-previews li { position: relative; margin: 0; }
  /* Three larger photos to a row on a phone: the 44 px remove target then
     ends short of the middle of a photo, which opens it. */
  @media (max-width: 600px) { ul.photo-previews { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  /* Add photo: a dashed tile the size of a photo. */
  .photo-previews li.photo-add { display: block; }
  .photo-previews .add-tile { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; width: 100%; aspect-ratio: 1; margin: 0; padding: 4px;
    border: 1px dashed var(--sp-text-secondary); border-radius: 8px; color: color-mix(in srgb, var(--sp-primary) 70%, var(--sp-text)); font-size: 13px; font-weight: 500; line-height: 1.25; text-align: center; cursor: pointer; transition: background-color .15s ease; }
  .photo-previews .add-tile ha-icon { --mdc-icon-size: 24px; }
  .photo-previews .add-tile:hover { background: color-mix(in srgb, var(--sp-primary) 8%, transparent); }
  .photo-previews .add-tile:focus-within { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
  .photo-previews .add-tile.disabled { opacity: .5; cursor: default; background: transparent; }
  .photo-previews .preview { cursor: default; background: color-mix(in srgb, var(--sp-primary) 12%, transparent); }
  /* A prepared photo comes into focus once, when its preview first shows. */
  .photo-previews img { width: 100%; height: 100%; object-fit: cover; display: block; transition: filter .3s ease;
    animation: sp-photo-in .5s ease backwards, sp-photo-focus .9s ease backwards; }
  .photo-previews .removed .preview { opacity: .35; }
  .photo-previews .uploading img { filter: saturate(.75) brightness(.92); }
  .photo-previews .failed .preview { outline: 2px solid var(--sp-warn-line); outline-offset: -2px; }
  .photo-previews .failed .flag { position: absolute; left: 5px; top: 5px; display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: var(--sp-warn-line); color: var(--sp-card); }
  .photo-previews .failed .flag ha-icon { --mdc-icon-size: 16px; }
  /* A photo being prepared: a seedling on a leaf-green wash that sways gently. */
  .photo-previews li.preparing { animation: sp-tile-in .35s cubic-bezier(.2, .9, .3, 1.2) backwards; }
  .photo-previews .preparing .preview { background: var(--sp-leaf-wash); display: grid; place-items: center; }
  .photo-previews .sprout { width: 46px; height: 46px; overflow: visible; }
  .photo-previews .sprout .stem { stroke: var(--sp-leaf); stroke-width: 3; fill: none; stroke-linecap: round; }
  .photo-previews .sprout .soil { fill: var(--sp-soil); opacity: .55; }
  .photo-previews .sprout .lf { fill: var(--sp-leaf); }
  .photo-previews .sprout .lf2 { fill: var(--sp-leaf-light); }
  .photo-previews .sprout .plant { transform-origin: 23px 40px; animation: sp-sway 1.8s ease-in-out infinite; }
  .photo-previews .sprout .l1 { transform-origin: 23px 24px; animation: sp-unfold-l 1.8s ease-in-out infinite; }
  .photo-previews .sprout .l2 { transform-origin: 23px 20px; animation: sp-unfold-r 1.8s ease-in-out infinite; }
  /* Upload progress as a vine growing along the bottom of the photo. It sits
     on a dark fade over the photo, so its light colours suit either theme. */
  .photo-previews .vine { position: absolute; left: 0; right: 0; bottom: 0; height: 22px; background: linear-gradient(to top, rgba(0, 0, 0, .42), rgba(0, 0, 0, 0)); }
  .photo-previews .vine svg { position: absolute; left: 4px; bottom: 3px; width: calc(100% - 8px); height: 16px; overflow: visible; }
  .photo-previews .vine .track { stroke: rgba(255, 255, 255, .35); stroke-width: 2.5; fill: none; stroke-linecap: round; }
  .photo-previews .vine .grow { stroke: color-mix(in srgb, var(--sp-success) 45%, #fff); stroke-width: 3; fill: none; stroke-linecap: round; transition: stroke-dashoffset .12s linear; }
  .photo-previews .vine .vl { fill: color-mix(in srgb, var(--sp-success) 30%, #fff); transform: scale(0); transition: transform .35s cubic-bezier(.2, .9, .3, 1.5); }
  .photo-previews .vine .vl.on { transform: scale(1); }
  .photo-previews .failed .vine .grow { stroke: color-mix(in srgb, var(--sp-warning) 55%, #fff); }
  .photo-previews .failed .vine .vl { fill: color-mix(in srgb, var(--sp-warning) 70%, #fff); }
  .photo-previews .failed .vine .vl.on { transform: scale(1) rotate(35deg); }
  .photo-previews .pct { position: absolute; left: 0; right: 0; top: 6px; text-align: center; font-size: 11px; font-weight: 700; color: #fff; text-shadow: 0 1px 2px rgba(0, 0, 0, .6); }
  /* An uploaded photo: a leaf badge pops in and a green ring fades. */
  .photo-previews .badge { position: absolute; right: 5px; top: 5px; display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: color-mix(in srgb, var(--sp-success) 85%, #000); color: #fff;
    animation: sp-pop .5s cubic-bezier(.2, .9, .3, 1.6) backwards; }
  .photo-previews .badge ha-icon { --mdc-icon-size: 17px; }
  .photo-previews .done .preview::after { content: ""; position: absolute; inset: 0; border-radius: 8px; box-shadow: inset 0 0 0 2px var(--sp-success); animation: sp-ring 1.1s ease-out forwards; }
  @keyframes sp-photo-in { from { opacity: 0; } }
  @keyframes sp-photo-focus { from { filter: blur(10px) saturate(.5); transform: scale(1.08); } }
  @keyframes sp-tile-in { from { opacity: 0; transform: scale(.6); } }
  @keyframes sp-sway { 0%, 100% { transform: rotate(-7deg); } 50% { transform: rotate(7deg); } }
  @keyframes sp-unfold-l { 0%, 100% { transform: rotate(8deg) scale(.92); } 50% { transform: rotate(-6deg) scale(1.05); } }
  @keyframes sp-unfold-r { 0%, 100% { transform: rotate(-8deg) scale(1.04); } 50% { transform: rotate(6deg) scale(.94); } }
  @keyframes sp-pop { 0% { transform: scale(0) rotate(-40deg); } 70% { transform: scale(1.2) rotate(8deg); } 100% { transform: scale(1) rotate(0); } }
  @keyframes sp-ring { to { opacity: 0; } }
  /* The thumbnails of an entry just saved sprout in once, one after another. */
  .photo-grid.sprouting button.thumb.fresh { animation: sp-sprout-in .5s cubic-bezier(.2, .9, .3, 1.3) backwards; animation-delay: calc(var(--i, 0) * 110ms); }
  @keyframes sp-sprout-in { from { opacity: 0; transform: scale(.4) translateY(10px); } }
  /* With reduced motion every state still shows, without movement. */
  @media (prefers-reduced-motion: reduce) {
    .photo-previews li.preparing, .photo-previews img, .photo-previews .sprout .plant, .photo-previews .sprout .l1, .photo-previews .sprout .l2, .photo-previews .badge, .photo-grid.sprouting button.thumb.fresh { animation: none; }
    .photo-previews img, .photo-previews .vine .grow, .photo-previews .vine .vl { transition: none; }
    .photo-previews .done .preview::after { animation: none; opacity: 0; }
  }
  .photo-previews button.remove { position: absolute; top: -6px; right: -6px; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; background: transparent; cursor: pointer; }
  .photo-previews button.remove span { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: rgba(0, 0, 0, .65); color: #fff; }
  .photo-previews button.remove ha-icon { --mdc-icon-size: 18px; }
  .photo-previews button.remove:focus-visible span { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
  /* Crop sits bottom left, remove top right: diagonal corners, so their 44 px
     targets never meet, and the middle of the photo stays free. */
  .photo-previews button.crop { position: absolute; bottom: -6px; left: -6px; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; background: transparent; cursor: pointer; }
  .photo-previews button.crop span { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: rgba(0, 0, 0, .65); color: #fff; }
  .photo-previews button.crop.on span { background: color-mix(in srgb, var(--sp-success) 85%, #000); box-shadow: 0 0 0 2px #fff; }
  .photo-previews button.crop ha-icon { --mdc-icon-size: 18px; }
  .photo-previews button.crop:focus-visible { outline: none; }
  .photo-previews button.crop:focus-visible span { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
  /* With a mouse the crop button shows while the pointer is over the photo or
     focus is inside it; screen readers always find it. */
  @media (hover: hover) {
    .photo-previews button.crop { opacity: 0; transition: opacity .15s ease; }
    .photo-previews li:hover button.crop, .photo-previews li:focus-within button.crop { opacity: 1; }
  }
  /* On a touch screen the whole photo opens it again, for cropping. */
  .photo-previews button.open { position: absolute; inset: 0; width: 100%; height: 100%; padding: 0; margin: 0; border: 0; border-radius: 8px; background: transparent; cursor: pointer; }
  .photo-previews button.open:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
  /* A photo prepared again after a crop: the picture blurs under a seedling. */
  .photo-previews .reprep img { filter: blur(6px) saturate(.5) brightness(1.05); transform: scale(1.04); transition: filter .3s ease, transform .3s ease; }
  .photo-previews .reprep .sprout { position: absolute; inset: 0; margin: auto; }
  .photo-previews .reprep .preview::before { content: ""; position: absolute; inset: 0; background: color-mix(in srgb, var(--sp-success) 12%, transparent); }
  @media (prefers-reduced-motion: reduce) { .photo-previews button.crop, .photo-previews .reprep img { transition: none; } }
  .photo-status:empty { display: none; }
  .photo-status.saved { display: flex; align-items: center; gap: 6px; }
  .photo-status.saved ha-icon { --mdc-icon-size: 18px; flex: none; color: color-mix(in srgb, var(--sp-success) 75%, var(--sp-text)); }
  .photo-alert { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
  .photo-alert p { margin: 0; flex: 1 1 240px; }
  #care-form .drop-hint { margin: 0; }
`;
function Zs(e, t) {
	let n = e.photos[t];
	return D`<sp-care-photo .hass=${e.hass} .plantId=${e.plantId} .eventId=${e.event.id} .photoId=${t} .version=${n?.v ?? ""}
    .thumbhash=${n?.thumbhash ?? null} .variant=${Hs()}></sp-care-photo>`;
}
var Qs = (e, t, n) => e.l.t("care_photos.open", {
	index: t + 1,
	count: n,
	entry: Ws(e.l, e.event, e.kind)
});
function $s(e) {
	let t = e.event.photos ?? [];
	if (!t.length) return O;
	let n = t.filter((t) => e.sprouting?.has(t));
	return D`<span class=${n.length ? "photo-grid sprouting" : "photo-grid"}>${it(t, (e) => e, (r, i) => D`<button type="button" class=${n.includes(r) ? "thumb fresh" : "thumb"} style=${`--i: ${Math.max(0, n.indexOf(r))}`} aria-label=${Qs(e, i, t.length)}
    @click=${(t) => e.onOpen(e.event, i, t.currentTarget)}>${Zs(e, r)}</button>`)}</span>`;
}
function ec(e) {
	let t = e.event.photos ?? [];
	return t.length ? D`<button type="button" class="recent-thumb" aria-label=${Qs(e, 0, t.length)}
    @click=${(t) => e.onOpen(e.event, 0, t.currentTarget)}>${Zs(e, t[0])}${t.length > 1 ? D`<span class="more" aria-hidden="true">${e.l.t("care_photos.more", { count: t.length - 1 })}</span>` : O}</button>` : D`<span></span>`;
}
var tc = (e) => e.status === "picked" && !e.pending && !!e.source?.work && !e.source.released, nc = (e, t) => e.percent(Math.round(t * 100));
function rc(e, t, n) {
	switch (t.status) {
		case "waiting": return e.t("care_photos.item_waiting", { index: n });
		case "uploading": return e.t("care_photos.item_uploading", {
			index: n,
			percent: nc(e, t.announced)
		});
		case "done": return e.t("care_photos.item_done", { index: n });
		case "failed": return e.t("care_photos.item_failed", { index: n });
		default: return t.preparing ? e.t("care_photos.item_preparing", { index: n }) : t.source?.crop ? e.t("care_photos.item_picked_cropped", { index: n }) : e.t("care_photos.item_picked", { index: n });
	}
}
var ic = D`<svg class="sprout" viewBox="0 0 46 46" aria-hidden="true"><ellipse class="soil" cx="23" cy="41" rx="13" ry="3.5"></ellipse><g class="plant">
  <path class="stem" d="M23 40 C 23 32, 22 26, 23 19"></path><g class="l1"><path class="lf" d="M23 25 C 15 25, 9 20, 8 13 C 15 13, 21 17, 23 25 Z"></path></g>
  <g class="l2"><path class="lf2" d="M23 21 C 30 21, 37 16, 38 9 C 31 9, 25 13, 23 21 Z"></path></g></g></svg>`, ac = [
	{
		at: .25,
		x: 20,
		y: 6,
		oy: 8
	},
	{
		at: .5,
		x: 38,
		y: 13,
		oy: 11
	},
	{
		at: .75,
		x: 56,
		y: 4,
		oy: 6
	}
], oc = "M2 10 C 14 4, 22 14, 38 9 S 62 4, 74 9";
function sc(e) {
	let t = Math.min(1, Math.max(0, e));
	return D`<span class="vine" aria-hidden="true"><svg viewBox="0 0 76 16" preserveAspectRatio="none"><path class="track" d=${oc}></path>
    <path class="grow" d=${oc} pathLength="100" stroke-dasharray="100" stroke-dashoffset=${String(Math.round((1 - t) * 1e3) / 10)}></path>
    ${ac.map((e) => Te`<ellipse class=${t >= e.at ? "vl on" : "vl"} cx=${e.x} cy=${e.y} rx="4.5" ry="2.4" style=${`transform-origin: ${e.x}px ${e.oy}px`}></ellipse>`)}</svg></span>`;
}
function cc(e, t) {
	switch (t.status) {
		case "uploading": return D`${sc(t.progress)}<span class="pct" aria-hidden="true">${nc(e, t.progress)}</span>`;
		case "done": return D`<span class="badge" aria-hidden="true"><ha-icon icon="mdi:leaf"></ha-icon></span>`;
		case "failed": return D`${sc(t.progress)}<span class="flag" aria-hidden="true"><ha-icon icon="mdi:alert-circle-outline"></ha-icon></span>`;
		default: return O;
	}
}
function lc(e) {
	let t = e.l, n = e.event?.photos ?? [], r = Math.max(0, e.preparing);
	return D`<div class="photo-field" role="group" aria-labelledby="care-photos-label"><span class="field-label" id="care-photos-label">${t.t("care_form.photos")}</span>
    <ul class="photo-previews" aria-label=${t.t("care_photos.list_label")}>
      ${it(n, (e) => e, (n, r) => {
		let i = e.removed.has(n), a = e.photos[n], o = i ? t.t("care_photos.item_removed", { index: r + 1 }) : t.t("care_photos.item_stored", { index: r + 1 });
		return D`<li class=${i ? "removed" : ""}><span class="preview" role="img" aria-label=${o}><sp-care-photo .hass=${e.hass} .plantId=${e.plantId} .eventId=${e.event.id} .photoId=${n}
            .version=${a?.v ?? ""} .thumbhash=${a?.thumbhash ?? null} .variant=${Hs()}></sp-care-photo></span>
          <button type="button" class="remove" ?disabled=${e.disabled} aria-label=${i ? t.t("care_photos.keep_item", { index: r + 1 }) : t.t("care_photos.remove_item", { index: r + 1 })}
            @click=${() => e.onToggleStored(n)}><span><ha-icon aria-hidden="true" icon=${i ? "mdi:undo" : "mdi:close"}></ha-icon></span></button></li>`;
	})}
      ${it(e.picked, (e) => e.key, (r, i) => {
		let a = n.length + i + 1;
		if (r.pending) return D`<li class="preparing"><span class="preview" role="img" aria-label=${t.t("care_photos.item_preparing", { index: a })}>${ic}</span></li>`;
		let o = !e.disabled && tc(r), s = !!r.source?.crop;
		return D`<li class=${r.preparing ? `${r.status} reprep` : r.status}><span class="preview" role="img" aria-label=${rc(t, r, a)}><img alt="" src=${r.url}>${r.preparing ? ic : O}${cc(t, r)}</span>
          ${o && e.touch && e.onOpen ? D`<button type="button" class="open" aria-label=${t.t("care_photos.open_item", { index: a })} @click=${(t) => e.onOpen?.(r.key, t.currentTarget)}></button>` : O}
          ${r.status === "uploading" || r.status === "done" ? O : D`<button type="button" class="remove" ?disabled=${e.disabled && r.status !== "failed"} aria-label=${t.t("care_photos.remove_item", { index: a })}
            @click=${() => e.onRemovePicked(r.key)}><span><ha-icon aria-hidden="true" icon="mdi:close"></ha-icon></span></button>`}
          ${o && !e.touch && e.onCrop ? D`<button type="button" class=${s ? "crop on" : "crop"} aria-label=${s ? t.t("care_photos.crop_again", { index: a }) : t.t("care_photos.crop_item", { index: a })}
            @click=${(t) => e.onCrop?.(r.key, t.currentTarget)}><span><ha-icon aria-hidden="true" icon="mdi:crop"></ha-icon></span></button>` : O}</li>`;
	})}
      ${it(Array.from({ length: r }, (e, t) => t), (e) => e, (r) => D`<li class="preparing"><span class="preview" role="img"
        aria-label=${t.t("care_photos.item_preparing", { index: n.length + e.picked.length + r + 1 })}>${ic}</span></li>`)}
      ${e.full ? O : D`<li class="photo-add"><label class=${e.disabled ? "add-tile disabled" : "add-tile"}><ha-icon aria-hidden="true" icon="mdi:camera-plus-outline"></ha-icon><span>${t.t("care_photos.add")}</span><input class="file-input" type="file" accept=${e.accept} ?multiple=${e.multiple} ?disabled=${e.disabled}
        @change=${(t) => {
		let n = t.target, r = [...n.files ?? []];
		n.value = "", r.length && e.onPick(r);
	}}></label></li>`}
    </ul>
    ${e.full ? D`<p class="small muted photo-full">${e.full}</p>` : O}
    ${e.dropping ? D`<p class="small drop-hint">${t.t("care_photos.drop")}</p>` : O}</div>`;
}
// src/modal.ts
var uc = /* @__PURE__ */ new WeakSet(), dc = /* @__PURE__ */ new WeakMap();
function fc(e) {
	if (e && !e.open && e.isConnected) {
		if (uc.delete(e), typeof e.showModal != "function") e.setAttribute("open", "");
		else try {
			e.showModal();
		} catch {
			e.setAttribute("open", "");
		}
	}
}
function pc(e) {
	e?.open && (uc.add(e), e.close());
}
function mc(e) {
	let t = e.composedPath()[0];
	t instanceof HTMLElement && dc.set(e.currentTarget, t);
}
function hc(e, t) {
	let n = e.currentTarget;
	if (uc.delete(n) || n.open || !n.isConnected) return;
	fc(n);
	let r = dc.get(n);
	(r?.isConnected && !r.matches(":disabled") ? r : n.querySelector("h2[tabindex]"))?.focus({ preventScroll: !0 }), t();
}
// src/components/sp-photo-viewer.ts
var gc, _c = 50, vc = 120, yc = class extends k {
	constructor(...e) {
		super(...e), this.l = V, this.plantId = "", this.plantName = "", this.event = null, this.kind = "", this.photos = {}, this.items = null, this.index = 0, this.readOnly = !1, this.busy = !1, this._error = "", this._pointer = null, this._stripShown = "";
	}
	firstUpdated() {
		fc(this.renderRoot.querySelector("dialog")), this.renderRoot.querySelector(".frame")?.focus();
	}
	willUpdate() {
		let e = this._list().length;
		e && this.index > e - 1 && (this.index = e - 1);
	}
	updated() {
		if (!this.items) return;
		let e = this._list(), t = Math.min(this.index, e.length - 1), n = `${t}/${e.length}/${e[t]?.photoId ?? ""}`;
		n !== this._stripShown && (this._stripShown = n, this.renderRoot.querySelector(".strip [aria-current=\"true\"]")?.scrollIntoView?.({
			block: "nearest",
			inline: "center",
			behavior: "auto"
		}));
	}
	_list() {
		if (this.items) return this.items;
		let e = this.event;
		return (e?.photos ?? []).map((t) => ({
			event: e,
			photoId: t,
			kind: this.kind
		}));
	}
	close() {
		let e = this._list();
		pc(this.renderRoot.querySelector("dialog")), this.dispatchEvent(new CustomEvent("viewer-close", {
			detail: { photoId: e[Math.min(this.index, e.length - 1)]?.photoId ?? null },
			bubbles: !0,
			composed: !0
		}));
	}
	_go(e) {
		this._show(this.index + e);
	}
	_show(e, t) {
		let n = this._list().length;
		if (e < 0 || e >= n) return;
		this.index = e, this._error = "";
		let r = !!this.renderRoot.activeElement?.closest?.(".strip");
		this.updateComplete.then(() => {
			let e = t ?? (r ? ".strip [aria-current=\"true\"]" : "");
			e ? this.renderRoot.querySelector(e)?.focus() : this.renderRoot.activeElement?.disabled && this.renderRoot.querySelector(".frame")?.focus();
		});
	}
	_keydown(e) {
		e.key === "Tab" ? this._trapFocus(e) : e.composedPath()[0]?.closest?.("ha-dropdown-item") || (e.key === "ArrowLeft" ? (e.preventDefault(), this._go(-1)) : e.key === "ArrowRight" ? (e.preventDefault(), this._go(1)) : e.key === "Home" ? (e.preventDefault(), this._show(0)) : e.key === "End" && (e.preventDefault(), this._show(this._list().length - 1)));
	}
	_trapFocus(e) {
		let t = [...this.renderRoot.querySelectorAll("button:not([disabled]):not([tabindex='-1']), .frame")], n = t[0], r = t.at(-1), i = this.renderRoot.activeElement;
		e.shiftKey && i === n ? (e.preventDefault(), r?.focus()) : !e.shiftKey && i === r && (e.preventDefault(), n?.focus());
	}
	_pointerDown(e) {
		e.pointerType !== "mouse" && (this._pointer = {
			id: e.pointerId,
			x: e.clientX
		});
	}
	_pointerUp(e) {
		let t = this._pointer;
		if (this._pointer = null, !t || t.id !== e.pointerId) return;
		let n = e.clientX - t.x;
		Math.abs(n) >= _c && this._go(n < 0 ? 1 : -1);
	}
	async _download(e, t, n, r) {
		let i = this.hass;
		if (i) try {
			let a = await z.fetchCarePhoto(i, this.plantId, e.id, t, n, "large"), o = URL.createObjectURL(a), s = document.createElement("a"), c = `${this.plantName || "plant"} ${e.local_date} ${r}`.replace(/[^\p{L}\p{N}._-]+/gu, "-");
			s.href = o, s.download = `${c}.webp`, s.rel = "noopener", s.style.display = "none", this.renderRoot.appendChild(s), s.click(), s.remove(), setTimeout(() => URL.revokeObjectURL(o), 1e4);
		} catch {
			this._error = this.l.t("care_photos.load_failed");
		}
	}
	_remove(e) {
		let { event: t, photoId: n } = e;
		this.readOnly || this.busy || window.confirm(this.l.t("care_photos.remove_confirm", {
			kind: e.kind,
			date: this.l.date(t.local_date)
		})) && this.dispatchEvent(new CustomEvent("photo-remove", {
			detail: {
				eventId: t.id,
				photoId: n
			},
			bubbles: !0,
			composed: !0
		}));
	}
	render() {
		let e = this.l, t = this._list();
		if (!t.length) return O;
		let n = Math.min(this.index, t.length - 1), r = t[n], { event: i, photoId: a } = r, o = this.photos[a], s = t.length, c = n + 1, l = (i.photos ?? []).indexOf(a) + 1 || c, u = Ws(e, i, r.kind), d = typeof i.payload.note == "string" ? i.payload.note : typeof i.payload.text == "string" ? i.payload.text : "", f = d.length > vc ? `${d.slice(0, 119)}…` : d, p = f ? e.t("care_photos.alt_note", {
			index: c,
			count: s,
			entry: u,
			note: f
		}) : e.t("care_photos.alt", {
			index: c,
			count: s,
			entry: u
		});
		return D`<dialog aria-labelledby="viewer-title" aria-describedby="viewer-position"
        @cancel=${(e) => {
			e.preventDefault(), this.close();
		}} @focusin=${mc} @close=${(e) => hc(e, () => this.close())} @keydown=${(e) => this._keydown(e)}>
      <div class="bar">
        <button type="button" class="round" aria-label=${e.t("care_photos.close")} @click=${() => this.close()}><ha-icon aria-hidden="true" icon="mdi:close"></ha-icon></button>
        <div class="titles"><h2 id="viewer-title">${e.t("care_photos.viewer_title", {
			kind: r.kind,
			date: e.date(i.local_date)
		})}</h2>
          <p class="position" id="viewer-position" aria-live="polite">${e.t("care_photos.position", {
			index: c,
			count: s
		})}</p></div>
        <ha-dropdown @wa-select=${(e) => {
			e.detail.item.value === "download" && o ? this._download(i, a, o.v, l) : e.detail.item.value === "remove" && this._remove(r);
		}}>
          <button slot="trigger" type="button" class="round" aria-label=${e.t("care_photos.options")}><ha-icon aria-hidden="true" icon="mdi:dots-vertical"></ha-icon></button>
          <ha-dropdown-item value="download" ?disabled=${!o}>${e.t("care_photos.download")}<ha-icon slot="icon" icon="mdi:download"></ha-icon></ha-dropdown-item>
          ${this.readOnly ? O : D`<ha-dropdown-item value="remove" ?disabled=${this.busy}>${e.t("care_photos.remove")}<ha-icon slot="icon" icon="mdi:delete-outline"></ha-icon></ha-dropdown-item>`}
        </ha-dropdown>
      </div>
      <div class="stage" @pointerdown=${(e) => this._pointerDown(e)} @pointerup=${(e) => this._pointerUp(e)} @pointercancel=${() => {
			this._pointer = null;
		}}>
        <button type="button" class="round nav prev" aria-label=${e.t("care_photos.previous")} ?disabled=${n === 0} @click=${() => this._go(-1)}><ha-icon aria-hidden="true" icon="mdi:chevron-left"></ha-icon></button>
        <div class="frame" tabindex="0" role="img" aria-label=${p}>${o ? D`<sp-care-photo size="large" .variant=${"large"} eager .hass=${this.hass} .plantId=${this.plantId} .eventId=${i.id} .photoId=${a}
          .version=${o.v} .thumbhash=${o.thumbhash} style=${`aspect-ratio: ${o.w} / ${o.h}; width: min(100cqw, 100cqh * ${o.w / o.h}); height: auto;`}></sp-care-photo>` : O}</div>
        <button type="button" class="round nav next" aria-label=${e.t("care_photos.next")} ?disabled=${n === s - 1} @click=${() => this._go(1)}><ha-icon aria-hidden="true" icon="mdi:chevron-right"></ha-icon></button>
      </div>
      <div class="foot">
      ${this.items && this.plantName ? D`<p class="meta">${r.age ? `${this.plantName} · ${r.age}` : this.plantName}</p>` : O}
      ${d || this._error ? D`<p class="caption">${this._error ? D`<span role="alert">${this._error}</span>` : d}</p>` : O}
      ${this.items && s > 1 ? D`<div class="strip" role="group" aria-label=${e.t("care_photos.strip")}>${t.map((t, r) => {
			let i = this.photos[t.photoId];
			return D`<button type="button" data-index=${String(r)} aria-label=${e.t("care_photos.position", {
				index: r + 1,
				count: s
			})} aria-current=${r === n ? "true" : "false"}
          tabindex=${r === n ? "0" : "-1"} @click=${() => this._show(r, `.strip [data-index="${r}"]`)}><sp-care-photo .hass=${this.hass} .plantId=${this.plantId} .eventId=${t.event.id} .photoId=${t.photoId}
          .version=${i?.v ?? ""} .thumbhash=${i?.thumbhash ?? null} .variant=${"thumb"}></sp-care-photo></button>`;
		})}</div>` : O}
      </div>
    </dialog>`;
	}
};
gc = yc, gc.styles = [W, d`
    :host { display: contents; }
    dialog { position: fixed; inset: 0; width: 100vw; height: 100dvh; max-width: none; max-height: none; margin: 0; padding: 0; border: 0;
      background: #000; color: #fff; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; overflow: hidden; }
    dialog:not([open]) { display: none; }
    dialog::backdrop { background: #000; }
    .bar { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 8px; padding: 8px 8px 8px 4px; }
    .titles { min-width: 0; }
    h2 { margin: 0; font-size: 1rem; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .position { margin: 0; font-size: 13px; color: #d0d0d0; }
    button.round { display: inline-grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%;
      background: rgba(0, 0, 0, .55); color: #fff; cursor: pointer; flex: none; }
    button.round:hover:not(:disabled) { background: rgba(255, 255, 255, .18); }
    button.round:disabled { opacity: .35; cursor: default; }
    button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
    .stage { position: relative; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 8px; padding: 0 8px; min-height: 0; touch-action: pan-y; }
    .frame { height: 100%; min-height: 0; display: grid; place-items: center; container-type: size; }
    .frame:focus-visible { outline: 2px solid #fff; outline-offset: -2px; }
    .caption { margin: 0; padding: 12px 16px 16px; font-size: 14px; line-height: 1.4; color: #f0f0f0; overflow-wrap: anywhere; max-height: 30dvh; overflow: auto; }
    ha-icon { --mdc-icon-size: 24px; }
    ha-dropdown-item ha-icon { --mdc-icon-size: 20px; }
    .meta { margin: 0; padding: 10px 16px 0; font-size: 13px; color: #d0d0d0; overflow-wrap: anywhere; }
    .meta + .caption { padding-top: 4px; }
    .strip { display: flex; gap: 6px; overflow-x: auto; padding: 8px 16px max(12px, env(safe-area-inset-bottom, 0px)); scrollbar-width: none; }
    .strip::-webkit-scrollbar { display: none; }
    .strip button { flex: none; width: 44px; height: 44px; padding: 0; border: 2px solid transparent; border-radius: 8px; overflow: hidden; background: #222; cursor: pointer; opacity: .6; }
    .strip button[aria-current="true"] { border-color: #9ed36a; opacity: 1; }
    .strip button:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
    .strip sp-care-photo { border-radius: 6px; }
    .foot { min-width: 0; }
    @media (max-width: 600px) { .stage { grid-template-columns: minmax(0, 1fr); padding: 0; } .stage .nav { position: absolute; top: 50%; transform: translateY(-50%); z-index: 1; } .stage .prev { left: 4px; } .stage .next { right: 4px; } }
  `], G([A({ attribute: !1 })], yc.prototype, "hass", void 0), G([A({ attribute: !1 })], yc.prototype, "l", void 0), G([A({ attribute: !1 })], yc.prototype, "plantId", void 0), G([A({ attribute: !1 })], yc.prototype, "plantName", void 0), G([A({ attribute: !1 })], yc.prototype, "event", void 0), G([A({ attribute: !1 })], yc.prototype, "kind", void 0), G([A({ attribute: !1 })], yc.prototype, "photos", void 0), G([A({ attribute: !1 })], yc.prototype, "items", void 0), G([A({ type: Number })], yc.prototype, "index", void 0), G([A({ type: Boolean })], yc.prototype, "readOnly", void 0), G([A({ type: Boolean })], yc.prototype, "busy", void 0), G([j()], yc.prototype, "_error", void 0), customElements.get("sp-photo-viewer") || customElements.define("sp-photo-viewer", yc);
// src/timeline-model.ts
var bc = (e) => "run" in e;
function xc(e) {
	let t = e.payload.note;
	return e.kind === "watering" && !e.photos?.length && !(typeof t == "string" && t.trim());
}
function Sc(e) {
	let t = new Set(e.map((e) => e.kind)).size > 1, n = /* @__PURE__ */ new Map();
	for (let t of Cc(e)) {
		let e = t.local_date, r = e.slice(0, 7), i = n.get(r);
		i || (i = /* @__PURE__ */ new Map(), n.set(r, i));
		let a = i.get(e);
		a ? a.push(t) : i.set(e, [t]);
	}
	return [...n].map(([e, n]) => {
		let r = [];
		for (let [e, i] of n) {
			let n = t ? i.filter(xc) : [], a = [];
			n.length && a.push({
				type: "waterings",
				events: n
			});
			for (let e of i) n.includes(e) || a.push({
				type: "entry",
				event: e
			});
			let o = {
				date: e,
				rows: a
			}, s = n.length === i.length, c = r.at(-1);
			t && s && c && bc(c) ? c.run.push(o) : r.push(t && s ? { run: [o] } : o);
		}
		return {
			month: e,
			days: r
		};
	});
}
function Cc(e) {
	return [...e].sort((e, t) => t.local_date.localeCompare(e.local_date));
}
function wc(e, t) {
	let n = /^(\d{4})-(\d\d)-(\d\d)/.exec(e ?? ""), r = /^(\d{4})-(\d\d)-(\d\d)$/.exec(t);
	if (!n || !r || t <= e.slice(0, 10)) return null;
	let i = (Number(r[1]) - Number(n[1])) * 12 + Number(r[2]) - Number(n[2]) - +(Number(r[3]) < Number(n[3]));
	return Math.max(0, i);
}
function Tc(e, t, n) {
	let r = wc(t, n);
	if (r === null) return "";
	let i = Math.floor(r / 12), a = r % 12;
	return !i && !a ? e.t("timeline.age_new") : i ? a ? e.t("timeline.age", {
		years: i,
		months: a
	}) : e.t("timeline.age_years", { years: i }) : e.t("timeline.age_months", { months: a });
}
function Ec(e) {
	return Cc(e).flatMap((e) => (e.photos ?? []).map((t) => ({
		event: e,
		photoId: t
	})));
}
var Dc = (e, t) => e.calendar(t, {
	month: "long",
	year: "numeric"
}), Oc = (e, t) => e.calendar(t, {
	weekday: "short",
	day: "numeric",
	month: "short"
});
function kc(e, t) {
	let n = t.run[0].date, r = t.run.at(-1).date;
	if (n === r) return Oc(e, n);
	let i = {
		day: "numeric",
		month: "short"
	};
	return e.t("timeline.range", {
		from: e.calendar(r, i),
		to: e.calendar(n, i)
	});
}
// src/care-plan.ts
var Ac = [
	"fertilize",
	"prune",
	"repot",
	"pests",
	"winter_protection",
	"custom"
], jc = {
	fertilize: "mdi:flask-outline",
	prune: "mdi:content-cut",
	repot: "mdi:pot-mix-outline",
	pests: "mdi:bug-outline",
	winter_protection: "mdi:snowflake",
	custom: "mdi:checkbox-marked-circle-outline"
}, Mc = {
	fertilize: "fertilizing",
	prune: "pruning",
	repot: "repotting",
	pests: "task",
	winter_protection: "task",
	custom: "task"
}, Nc = {
	temperature: "°C",
	soil_temperature: "°C",
	humidity: "%",
	moisture: "%",
	illuminance: "lx",
	conductivity: "µS/cm",
	co2: "ppm"
}, Pc = Object.keys(Nc), Fc = [
	24,
	48,
	72
], Ic = [
	"days",
	"weeks",
	"months",
	"years"
], Lc = 4e3, Rc = {
	fertilize: {
		kind: "interval",
		every: 4,
		unit: "weeks",
		growing_season_only: !0
	},
	prune: {
		kind: "yearly",
		start_month: 3,
		end_month: 4
	},
	repot: {
		kind: "interval",
		every: 2,
		unit: "years",
		growing_season_only: !1
	},
	pests: {
		kind: "interval",
		every: 2,
		unit: "weeks",
		growing_season_only: !1
	},
	winter_protection: {
		kind: "interval",
		every: 1,
		unit: "weeks",
		growing_season_only: !1
	},
	custom: {
		kind: "interval",
		every: 1,
		unit: "weeks",
		growing_season_only: !1
	}
};
function zc(e, t) {
	return t.name ?? e.t(`care_task_type.${t.type}`);
}
function Bc(e, t) {
	let n = [];
	for (let r = e;; r = r % 12 + 1) if (n.push(r), r === t || n.length === 12) return n;
}
function Vc(e, t, n = "long") {
	return new Intl.DateTimeFormat(e.language, {
		month: n,
		timeZone: "UTC"
	}).format(Date.UTC(2e3, t - 1, 1));
}
function Hc(e, t, n, r = "long") {
	return t === n ? Vc(e, t, r) : e.t("care_plan.month_range", {
		start: Vc(e, t, r),
		end: Vc(e, n, r)
	});
}
function Uc(e, t, n) {
	let [r, i, a] = t.split("-").map(Number);
	if (!r || !i || !a) return t;
	let o = t.slice(0, 4) === n.slice(0, 4);
	return new Intl.DateTimeFormat(e.language, {
		month: "short",
		day: "numeric",
		...o ? {} : { year: "numeric" },
		timeZone: "UTC"
	}).format(Date.UTC(r, i - 1, a));
}
function Wc(e, t, n, r) {
	if (t.kind === "reading") return e.t("care_plan.schedule_reading", {
		rule: Gc(e, t),
		source: Jc(e, t.source, r)
	});
	if (t.kind === "yearly") return e.t("care_plan.schedule_yearly", { months: Hc(e, t.start_month, t.end_month) });
	let i = e.tn(t.every, `care_plan.every_${t.unit}_one`, `care_plan.every_${t.unit}_other`);
	return t.growing_season_only && n ? e.t("care_plan.schedule_growing_only", { every: i }) : i;
}
function Gc(e, t) {
	let n = qc(e, t.value, t.unit);
	if (!("forecast" in t.source)) return e.t(`care_plan.condition_${t.condition}`, { value: n });
	let { reading: r, hours: i } = t.source.forecast, a = e.t(`care_plan.forecast_rule_${r}_${t.condition}`, { value: n });
	return i === 24 ? a : `${a} · ${Yc(e, i)}`;
}
function Kc(e) {
	return Object.hasOwn(Nc, e);
}
function qc(e, t, n) {
	return I(e, t, n ?? "");
}
function Jc(e, t, n) {
	if ("role" in t) return Kc(t.role) ? F(e, t.role) : t.role;
	let r = "forecast" in t ? t.forecast.entity_id : t.entity_id, i = n?.[r]?.attributes.friendly_name;
	return typeof i == "string" && i.trim() ? i : r;
}
function Yc(e, t) {
	return e.t(t === 72 ? "care_plan.forecast_window_72" : t === 48 ? "care_plan.forecast_window_48" : "care_plan.forecast_window_24");
}
function Xc(e) {
	let t = e?.attributes.supported_features;
	return !!e && e.entity_id.startsWith("weather.") && typeof t == "number" && Number.isInteger(t) && !!(t & 7);
}
function Zc(e, t) {
	let n = (n) => Jc(e, { entity_id: n.entity_id }, t);
	return Object.values(t ?? {}).filter(Xc).sort((e, t) => n(e).localeCompare(n(t)) || e.entity_id.localeCompare(t.entity_id));
}
function Qc(e, t) {
	let n = t?.[e]?.attributes.temperature_unit;
	return typeof n == "string" && rl.has(n) ? n : null;
}
function $c(e, t) {
	return e.mode === "reading" && !e.role && !e.entityId && !!e.forecast && !!e.weatherEntityId && !!t && Object.keys(t).length > 0 && !t[e.weatherEntityId];
}
function el(e, t, n, r) {
	let i = e.care_tasks?.find((e) => e.id === n)?.schedule, a = t?.care.find((e) => e.task_id === n);
	if (i?.kind !== "reading" || !("forecast" in i.source) || !a || a.reading === null) return null;
	let o = i.source.forecast;
	return o.entity_id !== r.entity_id || o.hours !== r.hours || o.reading !== r.reading ? null : {
		value: a.reading,
		unit: a.unit ?? i.unit
	};
}
function tl(e, t, n) {
	if (t.kind !== "reading" || !("forecast" in t.source) || !e.forecast_until) return null;
	let r = Date.parse(e.forecast_until);
	return Number.isFinite(r) && r < n + (t.source.forecast.hours - 1) * 36e5 ? e.forecast_until : null;
}
function nl(e, t, n) {
	let r = {
		weekday: "short",
		hour: "numeric",
		minute: "2-digit"
	}, i;
	try {
		i = new Intl.DateTimeFormat(e.language, {
			...r,
			...n ? { timeZone: n } : {}
		});
	} catch {
		i = new Intl.DateTimeFormat(e.language, r);
	}
	return e.t("care_plan.forecast_short", { time: i.format(Date.parse(t)) });
}
var rl = /* @__PURE__ */ new Set([
	"°C",
	"°F",
	"K"
]);
function il(e, t) {
	return e ? "role" in e ? e.role === "temperature" || e.role === "soil_temperature" : "forecast" in e || t?.[e.entity_id]?.attributes.device_class === "temperature" : !1;
}
function al(e, t) {
	let n = t === "°C" ? e : t === "°F" ? e * 9 / 5 + 32 : t === "K" ? e + 273.15 : null;
	return n === null ? null : Math.round(n * 10) / 10;
}
function ol(e) {
	let t = e.species?.snapshot, n = t?.provider === "openplantbook" ? t.min_temperature : null;
	return typeof n == "number" && Number.isFinite(n) ? n : null;
}
function sl(e, t, n) {
	let r = ol(e), i = Ml(t);
	return r === null || t.mode !== "reading" || t.condition !== "below" || !il(i, n) || i && "forecast" in i && i.forecast.reading !== "low" ? null : al(r, t.readingUnit ?? "°C");
}
function cl(e) {
	let t = e.roles;
	return Pc.filter((e) => {
		let n = t?.[e];
		return Array.isArray(n?.sources) && n.sources.length > 0;
	});
}
function ll(e) {
	return !!e && e.entity_id.startsWith("sensor.") && e.state.trim() !== "" && Number.isFinite(Number(e.state));
}
function ul(e, t, n, r) {
	let i = t && "forecast" in t ? t.forecast : null, a = {
		role: t && "role" in t ? t.role : null,
		entityId: t && "entity_id" in t ? t.entity_id : null,
		forecast: i?.reading ?? null,
		weatherEntityId: i?.entity_id ?? null,
		readingUnit: n
	};
	i && (a.forecastHours = i.hours);
	let o = ol(r), s = o === null ? null : al(o, e.readingUnit ?? "°C"), c = o === null ? null : al(o, n);
	return s !== null && c !== null && s !== c && jl(e.value) === s && (a.value = String(c)), a;
}
function dl(e, t) {
	if ("role" in e) return Kc(e.role) ? Nc[e.role] : null;
	if ("forecast" in e) return Qc(e.forecast.entity_id, t);
	let n = t?.[e.entity_id]?.attributes.unit_of_measurement;
	return typeof n == "string" && n ? n : null;
}
function fl(e, t, n) {
	let r;
	try {
		r = new Intl.DateTimeFormat(e.language, {
			hour: "numeric",
			minute: "2-digit",
			...n ? { timeZone: n } : {}
		});
	} catch {
		r = new Intl.DateTimeFormat(e.language, {
			hour: "numeric",
			minute: "2-digit"
		});
	}
	return r.format(t);
}
function pl(e, t, n, r, i, a) {
	let o = "forecast" in n.source, s = t.reading === null ? null : qc(e, t.reading, t.unit ?? n.unit), c = s !== null && o ? e.t("care_plan.forecast_value", { value: s }) : s;
	switch (t.status) {
		case "due":
		case "overdue": return {
			tone: "care",
			icon: "mdi:alert-circle-outline",
			text: c ? e.t("care_plan.reading_due", { reading: c }) : e.t("care_plan.due_now")
		};
		case "waiting": {
			let t = n.reset_value ?? n.value, o = t === n.value && rl.has(n.unit ?? "") ? e.t(n.condition === "below" ? "care_plan.reading_still_cold" : "care_plan.reading_still_warm") : e.t(n.condition === "below" ? "care_plan.reading_until_above" : "care_plan.reading_until_below", { value: qc(e, t, n.unit) }), s = i ? hl(i, a) : null;
			return {
				tone: "done",
				icon: "mdi:check",
				text: s ? e.t("care_plan.reading_done_on", {
					date: Uc(e, s, r),
					until: o
				}) : e.t("care_plan.reading_waiting", { until: o })
			};
		}
		case "no_reading": return {
			tone: "later",
			icon: "mdi:help-circle-outline",
			text: e.t(o ? "care_plan.forecast_none" : "care_plan.reading_none")
		};
		default: {
			let r = t.due_at ? Date.parse(t.due_at) : NaN;
			if (Number.isFinite(r)) {
				let t = qc(e, n.value, n.unit);
				return {
					tone: "later",
					icon: "mdi:timer-sand",
					text: e.t(n.condition === "below" ? "care_plan.reading_below_since" : "care_plan.reading_above_since", {
						value: t,
						since: fl(e, r - n.for_minutes * 6e4, a),
						time: fl(e, r, a)
					})
				};
			}
			return {
				tone: "later",
				icon: "mdi:gauge",
				text: c ? e.t("care_plan.reading_not_needed", { reading: c }) : e.t("care_plan.reading_not_needed_plain")
			};
		}
	}
}
function ml(e, t, n, r, i = {}) {
	if (n.kind === "reading") return pl(e, t, n, r, i.lastDoneAt ?? null, i.timeZone);
	let a = (t) => t ? Uc(e, t, r) : "";
	switch (t.status) {
		case "overdue": return {
			tone: "overdue",
			icon: "mdi:alarm",
			text: e.tn(t.days ?? 0, "care_plan.overdue_one", "care_plan.overdue_other")
		};
		case "due": return n.kind === "yearly" && t.window_end ? {
			tone: "care",
			icon: "mdi:calendar-clock",
			text: e.t("care_plan.due_until", { date: a(t.window_end) })
		} : {
			tone: "care",
			icon: "mdi:calendar-clock",
			text: e.t("care_plan.due_today")
		};
		case "resting": return {
			tone: "resting",
			icon: "mdi:weather-night",
			text: e.t("care_plan.resting_until", { date: a(t.resume_on ?? t.next_due) })
		};
		case "done": return {
			tone: "done",
			icon: "mdi:check",
			text: e.t("care_plan.done_this_year")
		};
		case "skipped": return {
			tone: "later",
			icon: "mdi:skip-next",
			text: e.t("care_plan.skipped_this_year")
		};
		case "missed": return {
			tone: "later",
			icon: "mdi:calendar-remove-outline",
			text: e.t("care_plan.missed_this_year")
		};
		case "watching":
		case "waiting":
		case "no_reading": return {
			tone: "later",
			icon: "mdi:calendar-blank-outline",
			text: e.t("care_plan.reading_none")
		};
		case "scheduled": {
			if (n.kind === "yearly") return {
				tone: "later",
				icon: "mdi:calendar-blank-outline",
				text: e.t("care_plan.from_date", { date: a(t.next_due) })
			};
			let r = t.days ?? 0;
			return r === 1 ? {
				tone: "later",
				icon: "mdi:calendar-blank-outline",
				text: e.t("care_plan.tomorrow")
			} : r < 14 ? {
				tone: "later",
				icon: "mdi:calendar-blank-outline",
				text: e.tn(r, "care_plan.in_days_one", "care_plan.in_days_other")
			} : r < 60 ? {
				tone: "later",
				icon: "mdi:calendar-blank-outline",
				text: e.tn(Math.round(r / 7), "care_plan.in_weeks_one", "care_plan.in_weeks_other")
			} : {
				tone: "later",
				icon: "mdi:calendar-blank-outline",
				text: e.tn(Math.max(2, Math.round(r / 30.44)), "care_plan.in_months_one", "care_plan.in_months_other")
			};
		}
	}
}
function hl(e, t) {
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
function gl(e, t) {
	let n = e.last_done_at ? hl(e.last_done_at, t) : null, r = e.baseline_done_on;
	return n ? r ? n > r ? n : r : n : r;
}
function _l(e, t) {
	if (t !== "task") return e.find((e) => Mc[e.type] === t);
}
function vl(e) {
	return new Set(e.filter((e) => e.type !== "custom").map((e) => e.type));
}
var yl = {
	mode: "interval",
	every: "4",
	unit: "weeks",
	growingSeasonOnly: !1,
	startMonth: null,
	endMonth: null,
	role: null,
	entityId: null,
	forecast: null,
	weatherEntityId: null,
	forecastHours: 24,
	condition: "below",
	value: "",
	readingUnit: null,
	forHours: "",
	resetValue: ""
};
function bl(e) {
	switch (e.kind) {
		case "interval": return {
			...yl,
			every: String(e.every),
			unit: e.unit,
			growingSeasonOnly: e.growing_season_only
		};
		case "yearly": return {
			...yl,
			mode: "yearly",
			startMonth: e.start_month,
			endMonth: e.end_month
		};
		case "reading": return {
			...yl,
			mode: "reading",
			role: "role" in e.source ? e.source.role : null,
			entityId: "entity_id" in e.source ? e.source.entity_id : null,
			..."forecast" in e.source ? {
				forecast: e.source.forecast.reading,
				weatherEntityId: e.source.forecast.entity_id,
				forecastHours: e.source.forecast.hours
			} : {},
			condition: e.condition,
			value: String(e.value),
			readingUnit: e.unit,
			forHours: e.for_minutes ? String(e.for_minutes / 60) : "",
			resetValue: e.reset_value === null ? "" : String(e.reset_value)
		};
	}
}
function xl(e, t, n, r) {
	let i = {
		type: e,
		name: "",
		instructions: "",
		lastDone: "",
		...bl(Rc[e])
	};
	if (e !== "winter_protection") return i;
	let a = {
		...i,
		mode: "reading",
		condition: "below"
	};
	if (t && cl(t).includes("temperature")) return {
		...a,
		role: "temperature",
		readingUnit: Nc.temperature
	};
	let o = r ? Zc(r, n)[0] : void 0;
	return o ? {
		...a,
		forecast: "low",
		weatherEntityId: o.entity_id,
		readingUnit: Qc(o.entity_id, n)
	} : a;
}
function Sl(e, t, n) {
	let r = xl("winter_protection", e, t, n);
	return !r.role && !r.weatherEntityId;
}
function Cl(e, t, n) {
	let r = ol(e);
	if (r === null) return null;
	let i = xl("winter_protection", e, t, n);
	return {
		...i,
		value: String(al(r, i.readingUnit ?? "°C"))
	};
}
var wl = {
	fertilize: "fertilization",
	prune: "pruning",
	repot: "soil"
}, Tl = ["fertilize", "prune"];
function El(e, t) {
	let n = e.species?.snapshot, r = wl[t];
	if (!n || n.provider !== "openplantbook" || !r) return null;
	let i = n.care_text[r]?.trim();
	return i ? st(i, Lc) : null;
}
function Dl(e) {
	return Tl.flatMap((t) => {
		let n = El(e, t);
		return n ? [{
			type: t,
			text: n
		}] : [];
	});
}
function Ol(e, t, n, r, i) {
	return {
		...xl(e, n, r, i),
		instructions: t
	};
}
function kl(e) {
	return {
		type: e.type,
		name: e.name ?? "",
		instructions: e.instructions ?? "",
		lastDone: e.baseline_done_on ?? "",
		...bl(e.schedule)
	};
}
function Al(e, t, n) {
	return e !== null && t !== null && e === t && n !== e ? {
		startMonth: e,
		endMonth: n
	} : {
		startMonth: n,
		endMonth: n
	};
}
function jl(e) {
	let t = e.trim().replace(",", ".");
	if (!/^[-+]?(\d+(\.\d{0,3})?|\.\d{1,3})$/.test(t)) return null;
	let n = Number(t);
	return Number.isFinite(n) ? n : null;
}
function Ml(e) {
	return e.role ? { role: e.role } : e.entityId ? { entity_id: e.entityId } : e.forecast && e.weatherEntityId ? { forecast: {
		entity_id: e.weatherEntityId,
		reading: e.forecast,
		hours: e.forecastHours
	} } : null;
}
function Nl(e) {
	let t = Ml(e);
	return !!t && "forecast" in t;
}
function Pl(e) {
	let t = e.trim().replace(",", ".");
	if (!t) return 0;
	if (!/^\d+(\.\d+)?$/.test(t)) return null;
	let n = Number(t) * 60, r = Math.round(n);
	return Math.abs(n - r) > 1e-9 || r > 4320 ? null : r;
}
function Fl(e, t) {
	let n = {}, r = Nl(e);
	Ml(e) ? $c(e, t) ? n.source = "care_plan.error_weather_missing" : r && !rl.has(e.readingUnit ?? "") && (n.source = "care_plan.error_weather_unit") : n.source = "care_plan.error_source";
	let i = jl(e.value);
	if (i === null && (n.value = "care_plan.error_value"), !r && Pl(e.forHours) === null && (n.forHours = "care_plan.error_for_hours"), e.resetValue.trim()) {
		let t = jl(e.resetValue);
		t === null ? n.resetValue = "care_plan.error_value" : i !== null && (e.condition === "below" ? t < i : t > i) && (n.resetValue = e.condition === "below" ? "care_plan.error_reset_below" : "care_plan.error_reset_above");
	}
	return n;
}
function Il(e, t) {
	if (e.mode === "reading") {
		let n = Ml(e), r = jl(e.value), i = Nl(e) ? 0 : Pl(e.forHours);
		return !n || r === null || i === null || Object.keys(Fl(e, t)).length ? null : {
			kind: "reading",
			source: n,
			condition: e.condition,
			value: r,
			unit: e.readingUnit,
			for_minutes: i,
			reset_value: e.resetValue.trim() ? jl(e.resetValue) : null
		};
	}
	if (e.mode === "yearly") return e.startMonth !== null && e.endMonth !== null ? {
		kind: "yearly",
		start_month: e.startMonth,
		end_month: e.endMonth
	} : null;
	let n = Number(e.every.trim());
	return !/^\d+$/.test(e.every.trim()) || n < 1 || n > 999 ? null : {
		kind: "interval",
		every: n,
		unit: e.unit,
		growing_season_only: e.growingSeasonOnly
	};
}
function Ll(e, t, n) {
	let r = {}, i = e.name.trim();
	e.type === "custom" && !i ? r.name = "care_plan.error_name_required" : ot(i, 60) || (r.name = "care_plan.error_name_length");
	let a = Il(e, n);
	e.mode === "reading" ? Object.assign(r, Fl(e, n)) : a || (r[e.mode === "yearly" ? "months" : "every"] = e.mode === "yearly" ? "care_plan.error_months" : "care_plan.error_every");
	let o = e.instructions.trim();
	ot(o, 4e3) || (r.instructions = "care_plan.error_instructions_length");
	let s = e.mode === "reading" ? "" : e.lastDone.trim();
	return s && (!/^\d{4}-\d\d-\d\d$/.test(s) || !Number.isFinite(Date.parse(s))) ? r.lastDone = "care_plan.error_last_done" : s && s > t && (r.lastDone = "care_plan.error_last_done_future"), Object.keys(r).length || !a ? {
		input: null,
		errors: r
	} : {
		input: {
			task_type: e.type,
			name: i || null,
			schedule: a,
			instructions: o || null,
			baseline_done_on: s || null
		},
		errors: null
	};
}
function Rl(e) {
	return JSON.stringify(e, (e, t) => t && typeof t == "object" && !Array.isArray(t) ? Object.fromEntries(Object.entries(t).sort(([e], [t]) => e.localeCompare(t))) : t);
}
function zl(e, t) {
	let n = {};
	return t.name !== e.name && (n.name = t.name), Rl(t.schedule) !== Rl(e.schedule) && (n.schedule = t.schedule), t.instructions !== e.instructions && (n.instructions = t.instructions), t.baseline_done_on !== e.baseline_done_on && (n.baseline_done_on = t.baseline_done_on), n;
}
function Bl(e, t, n) {
	let r = zl(e, n), i = zl(t, n), a = zl(e, {
		task_type: t.type,
		name: t.name,
		schedule: t.schedule,
		instructions: t.instructions,
		baseline_done_on: t.baseline_done_on
	}), o = {}, s = [];
	for (let e of Object.keys(r)) e in i && (e in a && s.push(e), Object.assign(o, { [e]: i[e] }));
	return {
		changes: o,
		overlaps: s
	};
}
function Vl(e, t, n, r) {
	let i = zl(t, r), a = kl(n), o = { ...e };
	return "name" in i || (o.name = a.name), "instructions" in i || (o.instructions = a.instructions), "baseline_done_on" in i || (o.lastDone = a.lastDone), "schedule" in i || Object.assign(o, Object.fromEntries(Object.keys(yl).map((e) => [e, a[e]]))), o;
}
function Hl(e, t, n, r) {
	if (t.mode === "reading") return Ul(e, t, r);
	let i = Il(t);
	return i ? Wc(e, i, n) : e.t(t.mode === "yearly" ? "care_plan.summary_pick_months" : "care_plan.summary_enter_interval");
}
function Ul(e, t, n) {
	let r = Ml(t);
	if (!r) return e.t("care_plan.summary_pick_source");
	let i = "role" in r && Kc(r.role) ? e.t(`care_plan.subject_${r.role}`) : "forecast" in r ? e.t(`care_plan.subject_forecast_${r.forecast.reading}`, { window: Wl(e, r.forecast.hours) }) : Jc(e, r, n), a = jl(t.value), o = t.condition === "below";
	if (a === null) return e.t(o ? "care_plan.summary_below_enter" : "care_plan.summary_above_enter", { subject: i });
	let s = [e.t(o ? "care_plan.summary_below" : "care_plan.summary_above", {
		subject: i,
		value: qc(e, a, t.readingUnit)
	})], c = "forecast" in r ? 0 : Pl(t.forHours);
	c && s.push(e.tn(c / 60, "care_plan.summary_for_hours_one", "care_plan.summary_for_hours_other"));
	let l = t.resetValue.trim() ? jl(t.resetValue) : null;
	return l !== null && l !== a && s.push(e.t(o ? "care_plan.summary_again_above" : "care_plan.summary_again_below", { value: qc(e, l, t.readingUnit) })), s.join(" · ");
}
function Wl(e, t) {
	return e.t(t === 72 ? "care_plan.forecast_window_long_72" : t === 48 ? "care_plan.forecast_window_long_48" : "care_plan.forecast_window_long_24");
}
var Gl = /* @__PURE__ */ new Set([
	"revision",
	"care_events",
	"care_tasks",
	"rest_period",
	"snoozed_until"
]);
function Kl(e, t, n = []) {
	return [.../* @__PURE__ */ new Set([...Object.keys(e), ...Object.keys(t)])].every((r) => Gl.has(r) || n.includes(r) || JSON.stringify(e[r]) === JSON.stringify(t[r]));
}
function ql(e, t) {
	return {
		due: `smart_plants:${e}:care_task:${t}:due`,
		next: `smart_plants:${e}:care_task:${t}:next`,
		careDue: `smart_plants:${e}:care_due`
	};
}
function Jl(e, t) {
	return t.name ?? e.t(`care_task_type.${t.type}`);
}
function Yl(e) {
	return e?.care.filter((e) => e.is_due) ?? [];
}
function Xl(e, t, n = 2) {
	let r = t.slice(0, n).map((t) => Jl(e, t)).join(", ");
	return t.length > n ? e.t("care_plan.line_more", {
		names: r,
		count: t.length - n
	}) : r;
}
function Zl(e, t) {
	return !!e && Bc(e.start_month, e.end_month).includes(t);
}
function Ql(e, t) {
	let n = Number(t.slice(0, 4)), r = Number(t.slice(5, 7)), i = e.end_month % 12 + 1;
	return `${i > r ? n : n + 1}-${String(i).padStart(2, "0")}-01`;
}
function $l(e) {
	return e.filter((e) => e.schedule.kind === "interval" && e.schedule.growing_season_only);
}
function eu(e, t, n, r) {
	let i = Zl(t, Number(r.slice(5, 7))), a = $l(n).length;
	return {
		resting: i,
		season: i ? e.t("care_plan.resting_until", { date: Uc(e, Ql(t, r), r) }) : e.t("care_plan.growing_season"),
		tasks: a === 0 ? e.t("care_plan.rest_all_running") : i ? e.tn(a, "care_plan.rest_tasks_off_now_one", "care_plan.rest_tasks_off_now_other") : e.tn(a, "care_plan.rest_tasks_off_one", "care_plan.rest_tasks_off_other")
	};
}
function tu(e, t) {
	let n = t.filter((e) => e.schedule.kind === "interval"), r = n.filter((t) => t.schedule.kind === "interval" && (t.schedule.growing_season_only || !e && t.type === "fertilize")), i = n.filter((e) => e.schedule.kind === "interval" && e.schedule.growing_season_only);
	return {
		startMonth: e?.start_month ?? null,
		endMonth: e?.end_month ?? null,
		off: new Set(r.map((e) => e.id)),
		stored: new Set(i.map((e) => e.id))
	};
}
function nu(e) {
	return e.startMonth === null || e.endMonth === null ? {
		rest: null,
		error: "care_plan.rest_error_months"
	} : Bc(e.startMonth, e.endMonth).length === 12 ? {
		rest: null,
		error: "care_plan.rest_error_whole_year"
	} : {
		rest: {
			start_month: e.startMonth,
			end_month: e.endMonth
		},
		error: null
	};
}
function ru(e, t) {
	return e.flatMap((e) => {
		let n = t.off.has(e.id);
		return n === t.stored.has(e.id) || e.schedule.kind !== "interval" || e.schedule.growing_season_only === n ? [] : [{
			task: e,
			schedule: {
				...e.schedule,
				growing_season_only: n
			}
		}];
	});
}
// src/winter.ts
var iu = 2e5, au = "dormant_storage", ou = {
	temperature: {
		unit: "°C",
		step: "0.1",
		builtin: Ur,
		error: "winter.error_temperature",
		keys: [
			"cold_threshold_celsius",
			"cold_clear_celsius",
			"hot_clear_celsius",
			"hot_threshold_celsius"
		],
		fields: [{
			key: "cold_threshold_celsius",
			label: "winter.field_cold",
			clear: "cold_clear_celsius"
		}, {
			key: "hot_threshold_celsius",
			label: "winter.field_hot",
			clear: "hot_clear_celsius"
		}]
	},
	soil_temperature: {
		unit: "°C",
		step: "0.1",
		builtin: Oi,
		error: "winter.error_soil_temperature",
		keys: [
			"cold_threshold_celsius",
			"cold_clear_celsius",
			"hot_clear_celsius",
			"hot_threshold_celsius"
		],
		fields: [{
			key: "cold_threshold_celsius",
			label: "winter.field_cold",
			clear: "cold_clear_celsius"
		}, {
			key: "hot_threshold_celsius",
			label: "winter.field_hot",
			clear: "hot_clear_celsius"
		}]
	},
	moisture: {
		unit: "%",
		step: "1",
		builtin: {
			min: 15,
			target: 35,
			max: 55
		},
		error: "winter.error_moisture",
		keys: [
			"min",
			"target",
			"max"
		],
		fields: [
			{
				key: "min",
				label: "targets.needs_water"
			},
			{
				key: "target",
				label: "targets.ideal"
			},
			{
				key: "max",
				label: "targets.too_wet"
			}
		]
	},
	illuminance: {
		unit: "lx",
		step: "1",
		builtin: Gi,
		error: "winter.error_light",
		keys: ["target_lux", "clear_lux"],
		fields: [{
			key: "target_lux",
			label: "winter.field_light",
			clear: "clear_lux"
		}]
	},
	conductivity: {
		unit: "µS/cm",
		step: "1",
		builtin: ui,
		error: "winter.error_conductivity",
		keys: [
			"low_threshold_micro_siemens_per_cm",
			"low_clear_micro_siemens_per_cm",
			"high_clear_micro_siemens_per_cm",
			"high_threshold_micro_siemens_per_cm"
		],
		fields: [{
			key: "low_threshold_micro_siemens_per_cm",
			label: "winter.field_low",
			clear: "low_clear_micro_siemens_per_cm"
		}, {
			key: "high_threshold_micro_siemens_per_cm",
			label: "winter.field_high",
			clear: "high_clear_micro_siemens_per_cm"
		}]
	},
	humidity: {
		unit: "%",
		step: "0.1",
		builtin: $r,
		error: "winter.error_humidity",
		keys: [
			"dry_threshold_percent",
			"dry_clear_percent",
			"damp_clear_percent",
			"damp_threshold_percent"
		],
		fields: [{
			key: "dry_threshold_percent",
			label: "winter.field_dry",
			clear: "dry_clear_percent"
		}, {
			key: "damp_threshold_percent",
			label: "winter.field_damp",
			clear: "damp_clear_percent"
		}]
	}
}, su = (e) => typeof e == "object" && !!e && !Array.isArray(e), cu = (e) => typeof e == "number" && Number.isFinite(e), lu = (e) => Math.round(e * 10) / 10;
function uu(e) {
	let t = e.winter_thresholds;
	if (!su(t)) return null;
	let n = {};
	for (let e of yt) {
		let r = t[e];
		if (r !== void 0) {
			if (!su(r) || !ou[e].keys.every((e) => cu(r[e]))) return null;
			n[e] = Object.fromEntries(ou[e].keys.map((e) => [e, r[e]]));
		}
	}
	return Object.keys(n).length ? n : null;
}
function du(e, t) {
	return t === "moisture" ? (U(e)?.sources.length ?? 0) > 0 : (ba(e, t)?.sources.length ?? 0) > 0;
}
function fu(e) {
	return yt.filter((t) => du(e, t));
}
function pu(e, t) {
	let n = ou[t];
	if (t === "moisture") {
		let t = U(e);
		return t ? Object.fromEntries(H.map((e) => [e, t.threshold_overrides[e] ?? t.threshold_defaults[e].value])) : { ...n.builtin };
	}
	let r = e.roles?.[t], i = su(r) && su(r.stress_threshold_overrides) ? r.stress_threshold_overrides : {}, a = su(r) && su(r.species_defaults) ? r.species_defaults : {};
	return Object.fromEntries(n.keys.map((e) => {
		let t = i[e], r = a[e], o = su(r) ? r.value : void 0;
		return [e, cu(t) ? t : cu(o) ? o : n.builtin[e]];
	}));
}
function mu(e) {
	let t = uu(e);
	return Object.fromEntries(fu(e).map((n) => {
		let r = t?.[n] ?? pu(e, n);
		return [n, Object.fromEntries(ou[n].fields.map((e) => [e.key, String(r[e.key])]))];
	}));
}
function hu(e, t, n) {
	return Object.fromEntries(Object.entries(n).map(([n, r]) => {
		let i = e[n] ?? {}, a = t[n] ?? {};
		return [n, Object.fromEntries(Object.entries(r).map(([e, t]) => [e, i[e] !== void 0 && i[e] !== a[e] ? i[e] : t]))];
	}));
}
function gu(e, t) {
	return JSON.stringify(e) === JSON.stringify(t);
}
function _u(e) {
	let t = (e ?? "").trim();
	if (t === "") return null;
	let n = Number(t);
	return Number.isFinite(n) ? n : null;
}
function vu(e, t, n) {
	let r = {};
	for (let i of ou[e].fields) {
		let a = e === "moisture" ? t[i.key] : lu(t[i.key]);
		r[i.key] = a, i.clear && (r[i.clear] = lu(a + n[i.clear] - n[i.key]));
	}
	return r;
}
function yu(e, t, n, r) {
	let a = ou[e], o = iu - (n.clear_lux - n.target_lux), s = {
		values: null,
		error: e === "illuminance" ? r.t(a.error, { max: r.number(o) }) : r.t(a.error, i(r, e === "soil_temperature")),
		invalid: a.fields.map((e) => e.key)
	}, c = a.fields.filter((e) => _u(t[e.key]) === null).map((e) => e.key);
	if (c.length) return {
		values: null,
		error: r.t("winter.error_empty"),
		invalid: c
	};
	let l = Object.fromEntries(a.fields.map((e) => [e.key, _u(t[e.key])])), u = {
		values: null,
		error: null,
		invalid: []
	}, d = vu(e, l, n), f = Object.fromEntries(Object.entries(d).map(([e, t]) => [e, String(t)]));
	switch (e) {
		case "moisture": {
			let [e, t, n] = [
				d.min,
				d.target,
				d.max
			];
			return [
				e,
				t,
				n
			].every((e) => Number.isInteger(e) && e >= 1 && e <= 99) && e < t && t < n && n - e >= 4 ? {
				...u,
				values: d
			} : s;
		}
		case "temperature": return Zr(f, r).error ? s : {
			...u,
			values: d
		};
		case "soil_temperature": return Fi(f, r).error ? s : {
			...u,
			values: d
		};
		case "humidity": return oi(f, r).error ? s : {
			...u,
			values: d
		};
		case "conductivity": return _i(f, r).error ? s : {
			...u,
			values: d
		};
		case "illuminance": return Zi(f, r).error ? s : {
			...u,
			values: d
		};
	}
}
var bu = (e, t) => Object.keys(e).every((n) => Math.abs(e[n] - (t[n] ?? NaN)) < 1e-9);
function xu(e, t, n) {
	let r = {}, i = {}, a = {}, o = uu(e);
	for (let s of yt) {
		let c = t[s];
		if (!c) {
			o?.[s] && (r[s] = o[s]);
			continue;
		}
		let l = pu(e, s), u = o?.[s];
		if (ou[s].unit === "°C" && ou[s].fields.every(({ key: e }) => _u(c[e]) === (u ?? l)[e])) {
			u && !bu(u, l) && (r[s] = u);
			continue;
		}
		let d = yu(s, c, l, n);
		d.error || !d.values ? (i[s] = d.error ?? n.t(ou[s].error), a[s] = d.invalid) : bu(d.values, l) || (r[s] = d.values);
	}
	return {
		thresholds: Object.keys(r).length ? r : null,
		errors: i,
		invalid: a
	};
}
function Su(e, t, n, r, i) {
	let a = _u(r), o = a !== null && ou[t].unit === "°C" ? lu(a) : a, s = i[n];
	return o !== null && Math.abs(o - s) < 1e-9 ? {
		text: e.t("winter.same"),
		changed: !1
	} : {
		text: e.t("winter.normally", { value: I(e, s, ou[t].unit) }),
		changed: !0
	};
}
function Cu(e, t) {
	let n = t.species?.snapshot;
	return (n ? ca(n, e.language) ?? n.latin_name : null) ?? t.name;
}
function wu(e) {
	let t = e.species?.snapshot.survival_min_temperature;
	return cu(t) ? t : null;
}
function Tu(e, t, n) {
	let r = wu(e);
	return r === null || t === "soil_temperature" && !(r < n.cold_threshold_celsius) ? null : r;
}
function Eu(e, t) {
	let n = Math.round(e / 5) * 5;
	return n >= 1 && n < t ? n : Math.max(1, Math.round(e));
}
function Du(e, t, n, r, i) {
	let a = (e) => _u(r?.[e]);
	switch (n) {
		case "temperature":
		case "soil_temperature": {
			let r = Tu(t, n, i);
			return r === null || a("cold_threshold_celsius") === r || n === "soil_temperature" && yu(n, {
				cold_threshold_celsius: String(r),
				hot_threshold_celsius: String(i.hot_threshold_celsius)
			}, i, e).error ? null : {
				text: e.t("winter.suggest_temperature", {
					value: I(e, r, "°C"),
					species: Cu(e, t)
				}),
				apply: { cold_threshold_celsius: String(r) }
			};
		}
		case "moisture": {
			let t = Eu(i.min * 2 / 3, i.min), n = Eu(i.target * 3 / 4, i.target);
			if (t === i.min && n === i.target || a("min") === t && a("target") === n) return null;
			let o = {
				min: String(t),
				target: String(n),
				max: r?.max ?? String(i.max)
			};
			return yu("moisture", o, i, e).error ? null : {
				text: e.t("winter.suggest_moisture", {
					min: e.percent(t),
					target: e.percent(n)
				}),
				apply: {
					min: o.min,
					target: o.target
				}
			};
		}
		case "illuminance": return i.target_lux === 0 || a("target_lux") === 0 ? null : {
			text: e.t("winter.suggest_light"),
			apply: { target_lux: "0" }
		};
		case "conductivity": {
			let t = lu(i.low_threshold_micro_siemens_per_cm / 2);
			return t === i.low_threshold_micro_siemens_per_cm || a("low_threshold_micro_siemens_per_cm") === t ? null : {
				text: e.t("winter.suggest_conductivity", { value: I(e, t, "µS/cm") }),
				apply: { low_threshold_micro_siemens_per_cm: String(t) }
			};
		}
		case "humidity": return null;
	}
}
function Ou(e, t, n, r, i) {
	let a = Tu(t, n, i), o = _u(r?.cold_threshold_celsius);
	return a === null || o === null || o >= a ? null : e.t("winter.warn_survival", {
		species: Cu(e, t),
		value: I(e, a, "°C")
	});
}
function ku(e, t) {
	switch (e) {
		case "temperature":
		case "soil_temperature": return {
			min: t.cold_threshold_celsius,
			max: t.hot_threshold_celsius
		};
		case "moisture": return {
			min: t.min,
			target: t.target,
			max: t.max
		};
		case "illuminance": return {
			min: t.target_lux,
			max: null
		};
		case "conductivity": return {
			min: t.low_threshold_micro_siemens_per_cm,
			max: t.high_threshold_micro_siemens_per_cm
		};
		case "humidity": return {
			min: t.dry_threshold_percent,
			max: t.damp_threshold_percent
		};
	}
}
var Au = (e) => e.charAt(0).toLocaleLowerCase() + e.slice(1);
function ju(e, t, n) {
	return t === "illuminance" && n.min === 0 ? e.t("winter.no_alert") : Au(rn(e, t, n, ou[t].unit));
}
function Mu(e, t) {
	let n = uu(t);
	return yt.filter((e) => n?.[e] || du(t, e)).map((r) => {
		let i = ju(e, r, ku(r, pu(t, r))), a = n?.[r] ? ju(e, r, ku(r, n[r])) : i;
		return {
			role: r,
			check: F(e, r),
			changed: !!n?.[r],
			winter: a,
			normal: i
		};
	});
}
function Nu(e, t) {
	let [n = "", r = ""] = e.t("winter.change", {
		check: "\0",
		winter: t.winter,
		normal: t.normal
	}).split("\0");
	return {
		before: n,
		after: r
	};
}
var Pu = (e) => e.placement?.mode === au;
function Fu(e, t) {
	let n = t.rest_period;
	return n ? Hc(e, n.start_month, n.end_month, "short") : null;
}
function Iu(e, t) {
	let n = Fu(e, t);
	return n && Pu(t) ? e.t("winter.when_both", { months: n }) : n ? e.t("winter.when_rest", { months: n }) : Pu(t) ? e.t("winter.when_storage") : null;
}
function Lu(e, t) {
	let n = e.rest_period, [r, i] = t.split("-").map(Number);
	return !n || !r || !i ? null : `${n.start_month > i ? r : r + 1}-${String(n.start_month).padStart(2, "0")}-01`;
}
function Ru(e, t, n) {
	let r = Lu(t, n);
	if (!r) return null;
	let [i, a, o] = r.split("-").map(Number), s = new Intl.DateTimeFormat(e.language, {
		day: "numeric",
		month: "long",
		timeZone: "UTC"
	}).format(Date.UTC(i, a - 1, o));
	return e.t("winter.next", { date: s });
}
function zu(e, t) {
	if (Pu(e)) return au;
	let n = e.rest_period, r = Number(t.slice(5, 7));
	return !n || !r ? null : (n.start_month <= n.end_month ? r >= n.start_month && r <= n.end_month : r >= n.start_month || r <= n.end_month) ? "rest_period" : null;
}
function Bu(e, t, n) {
	if (!n?.active) return null;
	if (n.reason === "rest_period") {
		let r = n.until ? Number(n.until.slice(5, 7)) : t.rest_period?.end_month;
		if (r) return e.t("winter.chip_until", { month: Vc(e, r) });
	}
	return e.t("winter.chip_storage");
}
function Vu(e, t, n, r) {
	let i = Fu(e, t);
	return n.reason === "rest_period" && i ? e.t("winter.reason_rest", { months: i }) : i !== null && zu({
		...t,
		placement: null
	}, r) === "rest_period" ? e.t("winter.reason_storage_rest", { months: i }) : e.t("winter.reason_storage");
}
function Hu(e, t, n) {
	let r = n.normal_range;
	if (!r || !yt.includes(t)) return null;
	let i = t, a = i === "illuminance" && n.range.min === 0 ? e.t("winter.no_alert_short") : rn(e, i, n.range, n.unit), o = i === "illuminance" && r.min === 0 ? e.t("winter.no_alert") : Au(rn(e, i, r, n.unit));
	return {
		text: a,
		tooltip: e.t("winter.range_tooltip", { normal: o })
	};
}
var Uu = [
	{
		role: "temperature",
		kind: "too_cold"
	},
	{
		role: "soil_temperature",
		kind: "too_cold"
	},
	{
		role: "illuminance",
		kind: "low_light"
	},
	{
		role: "moisture",
		kind: "needs_water"
	}
];
function Wu(e, t) {
	return !t || !Pu(e) || e.winter_thresholds || t.status === "paused" ? !1 : t.problems.some((e) => Uu.some((t) => t.role === e.role && t.kind === e.kind));
}
// src/views/plant.ts
var Gu = [
	"overview",
	"sensors",
	"care",
	"settings"
], Ku = {
	overview: "detail.tab_overview",
	sensors: "detail.tab_sensors",
	care: "detail.tab_care",
	settings: "detail.tab_settings"
}, qu = [
	"watering",
	"fertilizing",
	"pruning",
	"repotting",
	"pest_control",
	"note"
], Ju = {
	watering: "mdi:water",
	fertilizing: "mdi:flask-outline",
	pruning: "mdi:content-cut",
	repotting: "mdi:shovel",
	pest_control: "mdi:spray-bottle",
	note: "mdi:note-text-outline",
	task: "mdi:clipboard-check-outline"
}, Yu = [...qu, "task"], Xu = {
	watering: "var(--sp-info)",
	fertilizing: "var(--amber-color, #c99000)",
	pruning: "var(--teal-color, #009688)",
	repotting: "var(--brown-color, #795548)",
	pest_control: "var(--sp-error)",
	note: "var(--sp-text-secondary)",
	task: "var(--sp-care)"
};
function Zu(e, t, n) {
	let r = t[n], i = r?.attributes.friendly_name;
	if (typeof i == "string" && i.trim()) return i;
	if (!r) return e.t("sensor.missing");
	let a = n.split(".").slice(1).join(".").replaceAll("_", " ");
	return a ? a.charAt(0).toLocaleUpperCase() + a.slice(1) : n;
}
function Qu(e) {
	return typeof e.last_reported == "string" && Number.isFinite(Date.parse(e.last_reported)) ? e.last_reported : e.last_updated;
}
function $u(e, t) {
	let n = F(e, t);
	return e.language !== "en" || /^.[A-Z₀-₉]/.test(n) ? n : n.charAt(0).toLocaleLowerCase() + n.slice(1);
}
function ed(e) {
	return e ? Object.keys(P).filter((t) => e.roles[t]).map((t) => [t, e.roles[t]]) : [];
}
function td(e, t, n = null) {
	return n && e === "moisture" || t.state === "stale" || t.state === "unavailable" ? "off" : t.state === "low" ? e === "moisture" ? "water" : "bad" : t.state === "high" ? e === "moisture" ? "wet" : "bad" : "ok";
}
function nd(e, t, n) {
	switch (t.state) {
		case "ok": return e.t("reading_state.ok");
		case "low": return e.t("reading_state.low");
		case "high": return e.t("reading_state.high");
		case "stale": return t.last_reported ? e.t("reading_state.stale", { age: on(e, t.last_reported, n) }) : e.t("reading_state.stale_no_age");
		case "unavailable": return e.t("reading_state.unavailable");
	}
}
function rd(e, t) {
	return t.value === null ? "—" : I(e, t.value, t.unit);
}
function id(e, t, n, r = null) {
	return t.status === "paused" ? e.t("detail.reason_paused") : t.status === "healthy" || !t.problems.length ? r ? e.t("watering_rest.reason", { when: r }) : e.t("detail.reason_healthy") : t.problems.map((r) => Tn(e, t, r, n)).join(" · ");
}
function ad(e, t, n) {
	let r = ed(t).slice(0, 4);
	return r.length ? D`<ul class="keyreads" aria-label=${e.t("detail.key_readings")}>${r.map(([t, r]) => {
		let i = td(t, r), a = rn(e, t, r.range, r.unit), o = r.state === "stale" && r.last_reported, s = o ? e.t("moisture_bar.last_update", { age: on(e, r.last_reported, n) }) : a, c = i === "water" || i === "wet" || i === "bad", l = o ? null : Hu(e, t, r);
		return D`<li class="kr"><span class="kr-label"><ha-icon aria-hidden="true" .icon=${P[t].icon}></ha-icon>${F(e, t)}</span>
      <span class="kr-value tone-${i}">${rd(e, r)}${c ? D`<span class="sr-only">, ${nd(e, r, n)}</span>` : O}</span>
      ${l ? D`<span class="kr-range">${sd(l)}</span>` : s ? D`<span class="kr-range">${s}</span>` : O}</li>`;
	})}</ul>` : O;
}
function od(e, t, n, r, i, a = null) {
	let o = td(t, n, a), s = n.sources.map((t) => Zu(e, r, t)).join(", "), c = rn(e, t, n.range, n.unit), l = Hu(e, t, n);
	return D`<li class="li"><span class="ic tone-${o}" aria-hidden="true"><ha-icon .icon=${P[t].icon}></ha-icon></span>
    <span class="li-main"><span class="li-title">${F(e, t)}</span>
      <span class="li-sub">${s ? D`${s} · ` : O}<span class="state tone-${o}">${a && t === "moisture" ? e.t("watering_rest.checked_from", { when: a }) : nd(e, n, i)}</span></span></span>
    <span class="li-end"><span class="li-value">${rd(e, n)}</span>${l ? D`<span class="li-sub">${sd(l)}</span>` : c ? D`<span class="li-sub">${c}</span>` : O}</span></li>`;
}
function sd(e) {
	return D`<span class="winter-range" title=${e.tooltip}>${e.text}<ha-icon aria-hidden="true" icon="mdi:snowflake"></ha-icon><span class="sr-only">. ${e.tooltip}</span></span>`;
}
var cd = {
	moisture: "%",
	temperature: "°C",
	humidity: "%",
	illuminance: "lx",
	conductivity: "µS/cm",
	soil_temperature: "°C",
	co2: "ppm",
	battery: "%"
}, ld = {
	"24h": "history.range_24h",
	"7d": "history.range_7d",
	"30d": "history.range_30d",
	"1y": "history.range_1y"
};
function ud(e, t) {
	let { role: n, range: r, reading: i } = t, a = t.status === "loading" ? t.stale : void 0, o = Bn[a ? a.range : r], s = i?.unit || cd[n], c = i && i.state !== "stale" && i.state !== "unavailable" ? i.value : null, l = t.status === "ready" ? Wn(t.points, c, t.now) : a ? Wn(a.points, c, t.now) : [], u = rr(n, i?.range), d = rn(e, n, i?.range, s), f = n === "moisture" && l.length ? $n(l, {
		periodMs: o.periodMs,
		wateredAt: t.lastWatered,
		min: u.min
	}) : null, p = f ? er(e, f, u.min) : null, m = Yu.filter((e) => e !== "watering" || n === "moisture" || n === "conductivity").map((t) => ({
		key: t,
		label: e.t(`history.legend_${t}`),
		color: Xu[t]
	})), h = t.care.map((e) => ({
		t: e.t,
		group: e.kind
	})), g = t.onLogCare ? [...n === "moisture" ? [{
		key: "watering",
		label: e.t("history.log_watering_at")
	}] : [], {
		key: "care",
		label: e.t(n === "moisture" ? "history.log_other_care_at" : "history.log_care_at")
	}] : [], _ = t.status === "loading" ? "" : t.status === "unavailable" ? e.t("history.unavailable") : t.status === "ready" && !l.length ? e.t("history.empty") : "";
	return D`<section class="sp-card history-card" aria-labelledby="history-heading"><div class="card-h"><h3 id="history-heading">${e.t("history.heading")}</h3>
      ${t.status === "unavailable" ? O : D`<button type="button" class="btn text sm" @click=${t.onOpen}>${e.t("history.open_native")}</button>`}</div>
    <div class="card-b">
      <div class="history-bar">
        ${t.roles.length > 1 ? D`<div class="row" role="group" aria-label=${e.t("history.role_label")}>${t.roles.map((r) => D`<button type="button" class="fchip" aria-pressed=${r === n ? "true" : "false"} @click=${() => t.onRole(r)}>${F(e, r)}</button>`)}</div>` : O}
        <span class="spacer"></span>
        <div class="seg" role="group" aria-label=${e.t("history.range_label")}>${Ln.map((n) => D`<button type="button" aria-pressed=${n === r ? "true" : "false"} @click=${() => t.onRange(n)}>${e.t(ld[n])}</button>`)}</div>
      </div>
      ${t.status === "error" ? D`<div class="row"><span class="error-text" role="alert">${e.t("history.error")}</span><button type="button" class="btn text sm" @click=${t.onRetry}>${e.t("history.retry")}</button></div>` : _ ? D`<p class="muted history-message" role="status">${_}</p>` : t.status === "loading" && !a ? dd(e, t, n, m, h, d, u.min) : D`<div class="history-plot ${a ? "stale" : ""}" aria-busy=${a ? "true" : "false"}>${a ? D`<p class="sr-only" role="status">${e.t("history.loading")}</p>` : O}<sp-history-chart .points=${l} .start=${t.now - o.spanMs} .end=${t.now} .periodMs=${o.periodMs} .unit=${s} .band=${u} .markers=${h} .markerGroups=${m}
            .summary=${nr(e, F(e, n), r, l, s)} .bandLabel=${d ? e.t("history.legend_target", { range: d }) : ""}
            .actions=${a ? [] : g} @point-action=${(e) => t.onLogCare?.(e.detail.key === "watering" ? "watering" : null, e.detail.t)} .l=${e}></sp-history-chart></div>`}
      ${p ? D`<p class="small history-rate"><strong>${p.rate}</strong>${p.forecast ? D` <span class="muted">${p.forecast}</span>` : O}</p>` : O}
    </div></section>`;
}
function dd(e, t, n, r, i, a, o) {
	let s = Bn[t.range], c = [
		...a ? [{
			label: e.t("history.legend_target", { range: a }),
			key: "key"
		}] : [],
		{
			label: e.t("history.legend_spread"),
			key: "key"
		},
		...ho(r, i, t.now - s.spanMs, t.now).map((e) => ({
			label: e.label,
			key: "key marker"
		}))
	], l = n === "moisture" ? er(e, {
		ratePerDay: 2.5,
		sinceWatering: t.lastWatered !== null,
		daysToMin: 7
	}, o) : null;
	return D`<div class="history-skeleton" aria-busy="true"><p class="sr-only" role="status">${e.t("history.loading")}</p>
      <span class="sk sk-plot" aria-hidden="true"></span><div class="readout-row" aria-hidden="true"></div>
      <div class="legend sk-reserve" aria-hidden="true">${c.map((e) => D`<span><i class=${e.key}></i>${e.label}</span>`)}</div></div>
    ${l ? D`<p class="small history-rate history-skeleton-rate sk-reserve" aria-hidden="true"><strong>${l.rate}</strong>${l.forecast ? D` <span class="muted">${l.forecast}</span>` : O}</p>` : O}`;
}
function fd(e, t) {
	return t >= 172800 && t % 86400 == 0 ? e.t("duration.days", { count: t / 86400 }) : t >= 3600 && t % 3600 == 0 ? e.t("duration.hours", { count: t / 3600 }) : t >= 60 && t % 60 == 0 ? e.t("duration.minutes", { count: t / 60 }) : e.t("duration.seconds", { count: t });
}
function pd(e, t, n) {
	return Object.entries(t.payload).filter(([, e]) => e !== null && e !== "").map(([t, r]) => `${n(t)}: ${typeof r == "number" && t === "amount" ? e.number(r) : String(r)}`);
}
function md(e) {
	let { key: t, icon: n, header: r, secondary: i, open: a, rendered: o, native: s, toggle: c, willOpen: l, content: u } = e;
	return s ? D`<ha-expansion-panel class="expander" data-section=${t} outlined .header=${r} .secondary=${i} .expanded=${a}
      @expanded-will-change=${(e) => {
		e.target === e.currentTarget && e.detail.expanded && l();
	}}
      @expanded-changed=${(e) => {
		e.target === e.currentTarget && c(e.detail.expanded);
	}}>
      <ha-icon slot="leading-icon" aria-hidden="true" .icon=${n}></ha-icon>
      ${a || o ? D`<div class="expander-body">${u()}</div>` : O}</ha-expansion-panel>` : D`<details class="expander" data-section=${t} ?open=${a} @toggle=${(e) => {
		let t = e.currentTarget.open;
		t !== a && c(t);
	}}>
    <summary><ha-icon aria-hidden="true" .icon=${n}></ha-icon><span class="summary-text"><span class="summary-title">${r}</span><span class="summary-sub">${i}</span></span></summary>
    <div class="expander-body">${u()}</div></details>`;
}
var hd = d`
  .pd { container: plant / inline-size; display: flex; flex-direction: column; gap: 16px; padding-bottom: 32px; --sp-primary-strong: color-mix(in srgb, var(--sp-primary) 78%, #000); }
  .pd .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
  .pd ha-icon { --mdc-icon-size: 20px; flex: none; }
  .pd h2, .pd h3 { margin: 0; line-height: 1.25; }
  .pd p { margin: 0; }
  .pd ul { list-style: none; margin: 0; padding: 0; }
  .pd li { margin: 0; }
  .pd dl { margin: 0; }

  .sp-card { background: var(--ha-card-background, var(--sp-card)); border: 1px solid var(--ha-card-border-color, var(--divider-color, #e0e0e0)); border-radius: var(--ha-card-border-radius, 12px); min-width: 0; }
  .pd section.sp-card, .pd div.sp-card { padding: 0; margin: 0; }
  .pd .spacer { flex: 1; }
  .pd .error-text { color: var(--sp-error); }
  .pd code { font-size: 12.5px; overflow-wrap: anywhere; }
  /* On narrow cards the actions move below the heading instead of squeezing
     it; long words in other languages break at hyphens, not mid-letter. */
  .card-h { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 8px; padding: 12px 16px 4px; min-height: 52px; }
  .card-h h2, .card-h h3 { font-size: 16px; font-weight: 500; flex: 1 1 auto; overflow-wrap: break-word; hyphens: auto; }
  .card-b { padding: 8px 16px 16px; display: flex; flex-direction: column; gap: 12px; }
  .muted, .pd small { color: var(--sp-text-secondary); }
  .small { font-size: 13px; }

  .pd button.btn, .pd a.btn, .pd label.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 40px; height: auto; padding: 6px 18px; border-radius: 20px; border: 0; font: inherit; font-size: 14px; font-weight: 500; cursor: pointer; text-decoration: none; white-space: nowrap; background: transparent; color: inherit; max-width: 100%; margin: 0; }
  .pd .btn ha-icon { --mdc-icon-size: 18px; }
  .pd .btn.filled { background: var(--sp-primary-strong); color: var(--text-primary-color, #fff); }
  .pd .btn.outline { border: 1px solid var(--divider-color, #bdbdbd); color: color-mix(in srgb, var(--sp-primary) 70%, var(--sp-text)); }
  .pd .btn.tonal { background: color-mix(in srgb, var(--sp-primary) 14%, transparent); color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); }
  .pd .btn.text { color: color-mix(in srgb, var(--sp-primary) 70%, var(--sp-text)); padding: 6px 12px; }
  .pd .btn.danger { border: 1px solid color-mix(in srgb, var(--sp-error) 60%, transparent); color: color-mix(in srgb, var(--sp-error) 60%, var(--sp-text)); }
  .pd .btn.sm { min-height: 36px; padding: 4px 14px; font-size: 13px; }
  .pd .btn:hover:not(:disabled) { box-shadow: inset 0 0 0 100px color-mix(in srgb, currentColor 8%, transparent); }
  .pd .btn.filled:hover:not(:disabled) { box-shadow: none; background: color-mix(in srgb, var(--sp-primary) 70%, #000); }
  .pd .btn:disabled { opacity: .55; cursor: default; background: transparent; }
  .pd .btn.filled:disabled { background: var(--sp-primary-strong); }
  .pd label.btn:focus-within { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
  .pd .file-input { position: absolute; width: 1px; height: 1px; opacity: 0; overflow: hidden; min-height: 0; padding: 0; border: 0; }
  .pd button.icon-btn { display: inline-grid; place-items: center; width: 40px; height: 40px; min-height: 40px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--sp-text-secondary); cursor: pointer; flex: none; }
  .pd button.icon-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--sp-text) 8%, transparent); }

  /* Header */
  .hero { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 20px; align-items: start; padding: 20px; }
  .hero-name { font-size: 26px; font-weight: 400; line-height: 1.2; overflow-wrap: anywhere; hyphens: auto; }
  .hero-meta { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 4px; color: var(--sp-text-secondary); font-size: 13.5px; }
  .hero-meta span { display: inline-flex; align-items: center; gap: 4px; }
  .hero-meta ha-icon { --mdc-icon-size: 17px; }
  .hero-status { margin-top: 12px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; }
  .reason { font-size: 13.5px; color: var(--sp-text-secondary); overflow-wrap: anywhere; hyphens: auto; }
  .reason .btn.text.sm { min-height: 0; padding: 0 4px; vertical-align: baseline; }
  .winter-range { display: inline-flex; align-items: center; gap: 4px; color: color-mix(in srgb, var(--sp-info) 62%, #000); }
  .winter-range ha-icon { --mdc-icon-size: 15px; }
  .winter-chip { display: inline-flex; align-items: center; gap: 5px; min-height: 26px; max-width: 100%; padding: 2px 10px 2px 7px; border: 0; border-radius: 13px; font: inherit; font-size: 13px; font-weight: 500; line-height: 1.3; cursor: pointer;
    background: color-mix(in srgb, var(--sp-info) 14%, transparent); color: color-mix(in srgb, var(--sp-info) 62%, #000); text-align: start; }
  .winter-chip ha-icon { --mdc-icon-size: 17px; flex: none; }
  .winter-chip .caret { --mdc-icon-size: 16px; }
  .winter-chip:focus-visible { outline: 2px solid var(--sp-info); outline-offset: 2px; }
  .winter-box { margin-top: 10px; padding: 12px 14px; border-radius: 10px; background: color-mix(in srgb, var(--sp-info) 10%, transparent); font-size: 13.5px; }
  .winter-box p { margin: 0 0 6px; }
  .winter-box ul { margin: 0 0 6px; padding-inline-start: 20px; }
  .winter-box li { margin: 2px 0; }
  .winter-card .card-h h3 { display: flex; align-items: center; gap: 8px; }
  .winter-card .card-h ha-icon { color: color-mix(in srgb, var(--sp-info) 62%, #000); }
  .winter-badge { padding: 2px 10px; border-radius: 12px; font-size: 12.5px; font-weight: 500; background: color-mix(in srgb, var(--sp-info) 14%, transparent); color: color-mix(in srgb, var(--sp-info) 62%, #000); }
  .winter-lines { list-style: none; margin: 6px 0 0; padding: 0; font-size: 14px; }
  .winter-lines li { margin: 4px 0; }
  .winter-lines li.same { color: var(--sp-text-secondary); }
  .winter-never { margin: 8px 0; padding: 10px 12px; border-radius: 8px; background: color-mix(in srgb, var(--sp-warning) 14%, transparent); font-size: 13.5px; }
  .winter-never p { margin: 0 0 4px; }
  .winter-entry { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; padding-top: 12px; border-top: 1px dashed var(--divider-color, #e0e0e0); font-size: 13.5px; color: var(--sp-text-secondary); }
  .winter-entry > ha-icon { color: color-mix(in srgb, var(--sp-info) 62%, #000); --mdc-icon-size: 20px; }
  .winter-entry span { flex: 1 1 16em; }
  .winter-dialog .winter-when { margin: 8px 0 4px; padding: 10px 12px; border-radius: 8px; background: color-mix(in srgb, var(--sp-text) 5%, transparent); }
  .winter-dialog .winter-when.never { background: color-mix(in srgb, var(--sp-warning) 14%, transparent); }
  .winter-group { margin: 0; padding: 12px 0; border: 0; border-top: 1px solid var(--divider-color, #e0e0e0); min-width: 0; }
  .winter-group legend { display: flex; align-items: center; gap: 6px; padding: 0; font-weight: 500; }
  .winter-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(9em, 1fr)); gap: 10px; margin-top: 8px; }
  .winter-field label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; }
  .winter-field input { box-sizing: border-box; width: 100%; }
  .winter-field input.changed { outline: 2px solid var(--sp-info); outline-offset: -1px; }
  .winter-field input.warn { outline: 2px solid var(--sp-warning); outline-offset: -1px; }
  .winter-field small { display: block; margin-top: 2px; font-size: 12px; color: var(--sp-text-secondary); }
  .winter-field small.warn { color: color-mix(in srgb, var(--sp-warning) 70%, var(--sp-text)); }
  .winter-suggestion { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin-top: 10px; padding: 8px 10px; border-radius: 8px; background: color-mix(in srgb, var(--sp-info) 10%, transparent); font-size: 13px; }
  .winter-suggestion > ha-icon { color: color-mix(in srgb, var(--sp-info) 62%, #000); --mdc-icon-size: 18px; }
  .winter-suggestion span { flex: 1 1 14em; }
  .hero-status .snooze { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 2px; max-width: 100%; }
  .pd .hero-status .snooze .btn.sm { min-height: 32px; padding: 2px 10px; }

  /* Snooze dialog */
  .snooze-dialog .snooze-choices { display: flex; flex-direction: column; gap: 4px; }
  .snooze-dialog .snooze-choices legend { margin-bottom: 4px; }
  .snooze-dialog .check { padding: 6px 0; cursor: pointer; }
  .snooze-dialog .check input { margin: 0; flex: none; }
  .snooze-dialog .choice-text { display: flex; flex-direction: column; min-width: 0; }
  .snooze-dialog input[type="date"] { max-width: 240px; }
  .hero-actions { display: flex; gap: 8px; align-items: flex-start; }
  .hero-buttons { display: flex; flex-direction: column; gap: 8px; align-items: stretch; max-width: 240px; }
  /* Labels in any language fit: buttons wrap onto more rows first, and a
     label longer than a whole row wraps inside its button. */
  .pd .hero-buttons .btn { min-width: 0; white-space: normal; overflow-wrap: anywhere; text-align: center; }
  .plant-menu { flex: none; }
  .keyreads { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); border-top: 1px solid var(--divider-color, #e0e0e0); }
  .kr { display: flex; flex-direction: column; padding: 12px 20px; border-inline-end: 1px solid var(--divider-color, #e0e0e0); min-width: 0; }
  .kr:last-child { border-inline-end: 0; }
  .kr-label { display: flex; align-items: center; gap: 5px; font-size: 12.5px; color: var(--sp-text-secondary); }
  .kr-label ha-icon { --mdc-icon-size: 16px; }
  .kr-value { font-size: 20px; font-weight: 500; font-variant-numeric: tabular-nums; }
  .kr-range { font-size: 12px; color: var(--sp-text-secondary); }

  .tone-water { color: color-mix(in srgb, var(--sp-warning) 50%, var(--sp-text)); }
  .tone-wet { color: color-mix(in srgb, var(--sp-info) 50%, var(--sp-text)); }
  .tone-bad { color: color-mix(in srgb, var(--sp-error) 55%, var(--sp-text)); }
  .tone-ok.state { color: color-mix(in srgb, var(--sp-success) 55%, var(--sp-text)); }
  .tone-off.state { color: var(--sp-text-secondary); }

  /* Tabs */
  ha-tab-group { display: block; --ha-tab-track-color: var(--divider-color, #e0e0e0); }
  .tablist { display: flex; gap: 4px; border-bottom: 1px solid var(--divider-color, #e0e0e0); overflow-x: auto; scrollbar-width: none; }
  .tablist button[role="tab"] { border: 0; border-bottom: 2px solid transparent; border-radius: 0; background: transparent; min-height: 48px; padding: 0 16px; font: inherit; font-weight: 500; color: var(--sp-text-secondary); cursor: pointer; white-space: nowrap; }
  .tablist button[role="tab"][aria-selected="true"] { color: color-mix(in srgb, var(--sp-primary) 70%, var(--sp-text)); border-bottom-color: var(--sp-primary); }
  .tabpanel { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .tabpanel:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: 4px; }

  /* Lists */
  .cols { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 16px; align-items: start; }
  .stack { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .list { display: flex; flex-direction: column; }
  .li { display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 10px 16px; min-height: 60px; }
  .li + .li { border-top: 1px solid var(--divider-color, #e0e0e0); }
  .ic { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; background: color-mix(in srgb, var(--sp-text) 7%, transparent); color: var(--sp-text-secondary); }
  .ic.tone-water { background: color-mix(in srgb, var(--sp-warning) 18%, transparent); }
  .ic.tone-wet { background: color-mix(in srgb, var(--sp-info) 16%, transparent); }
  .ic.tone-bad { background: color-mix(in srgb, var(--sp-error) 15%, transparent); }
  .ic.tone-ok { background: color-mix(in srgb, var(--sp-success) 15%, transparent); color: color-mix(in srgb, var(--sp-success) 55%, var(--sp-text)); }
  .ic.tonal { background: color-mix(in srgb, var(--sp-primary) 12%, transparent); color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); }
  .li-main { display: flex; flex-direction: column; min-width: 0; }
  .li-title { font-size: 15px; overflow-wrap: anywhere; }
  .li-sub { font-size: 13px; color: var(--sp-text-secondary); overflow-wrap: anywhere; hyphens: auto; }
  .li-end { display: flex; flex-direction: column; align-items: flex-end; text-align: end; font-variant-numeric: tabular-nums; }
  .li-end .li-sub { font-size: 12px; }
  .li-value { font-size: 16px; font-weight: 500; white-space: nowrap; }
  .li-actions { display: flex; align-items: center; gap: 4px; }
  .empty-box { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 12px; border: 1px dashed var(--divider-color, #e0e0e0); border-radius: 8px; font-size: 13px; color: var(--sp-text-secondary); }
  .kv { display: grid; grid-template-columns: minmax(90px, 130px) minmax(0, 1fr); gap: 10px 12px; font-size: 14px; }
  .kv dt { color: var(--sp-text-secondary); }
  .kv dd { margin: 0; overflow-wrap: anywhere; }
  .kv .btn.text { padding: 0; min-height: 0; }
  dl.sensors, dl.other-targets { display: grid; grid-template-columns: minmax(110px, 180px) minmax(0, 1fr); gap: 12px 16px; align-items: baseline; }
  dl.sensors dt, dl.other-targets dt { color: var(--sp-text-secondary); }
  dl.sensors dd, dl.other-targets dd { margin: 0; }
  dl.sensors .editor, dl.other-targets .threshold-editor { margin-top: 8px; }
  .tag { display: inline-flex; align-items: center; min-height: 24px; padding: 0 10px; margin: 0 4px 4px 0; border-radius: 12px; background: color-mix(in srgb, var(--sp-text) 7%, transparent); font-size: 12.5px; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }

  /* Automations card: rows link to Home Assistant's editor */
  .rel > li + li { border-top: 1px solid var(--divider-color, #e0e0e0); }
  .rel .li { min-height: 56px; padding-block: 8px; }
  .rel a.li { color: inherit; text-decoration: none; }
  /* Light enough that the secondary text keeps a 4.5:1 contrast. */
  .rel a.li:hover { background: color-mix(in srgb, var(--sp-text) 3%, transparent); }
  .rel a.li:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: -2px; }
  .rel-end { display: flex; align-items: center; gap: 2px; color: var(--sp-text-secondary); }
  .rel-more { padding: 2px 2px 6px; }
  .rel-kind { color: var(--sp-text); }

  /* ⋮ menu: items stay on one line, the number of notifications is plain grey
     text, and dividers separate groups. wa-divider draws itself where Home
     Assistant defines it. */
  .panel-appbar ha-dropdown-item { white-space: nowrap; }
  .menu-count { color: var(--secondary-text-color, #727272); font-size: 14px; font-variant-numeric: tabular-nums; }
  wa-divider:not(:defined) { display: block; height: 1px; margin: 4px 0; background: var(--divider-color, #e0e0e0); }
  .pd .rel-group { margin: 0; padding: 14px 16px 4px; border-top: 1px solid var(--divider-color, #e0e0e0); font-size: 13px; font-weight: 500; line-height: 1.25; color: var(--sp-text-secondary); }
  .rel-foot { border-top: 1px solid var(--divider-color, #e0e0e0); padding-top: 12px; }

  /* Expanders */
  .expander { display: block; border-radius: var(--ha-card-border-radius, 12px); background: var(--ha-card-background, var(--sp-card)); --expansion-panel-summary-padding: 4px 16px; --expansion-panel-content-padding: 0 16px 16px; }
  details.expander { border: 1px solid var(--divider-color, #e0e0e0); }
  details.expander > summary { display: flex; align-items: center; gap: 14px; padding: 12px 16px; cursor: pointer; min-height: 56px; }
  details.expander > summary::marker { content: ""; }
  .summary-text { display: flex; flex-direction: column; min-width: 0; }
  .summary-title { font-weight: 500; }
  .summary-sub { font-size: 13px; color: var(--sp-text-secondary); overflow-wrap: anywhere; hyphens: auto; }
  details.expander > .expander-body { padding: 0 16px 16px; }
  .expander-body { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .expander-body section { border: 0; padding: 0; margin: 0; background: transparent; border-radius: 0; }
  .expander-body section + section { border-top: 1px solid var(--divider-color, #e0e0e0); padding-top: 16px; }
  .expander-body h3 { font-size: 15px; font-weight: 500; margin: 0 0 8px; }

  /* Settings */
  .setrow { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px 16px; align-items: center; padding: 14px 16px; }
  .setrow + .setrow { border-top: 1px solid var(--divider-color, #e0e0e0); }
  .setrow-h { font-size: 15px; }
  .setrow-d { font-size: 13px; color: var(--sp-text-secondary); overflow-wrap: anywhere; hyphens: auto; }
  .setrow-editor { grid-column: 1 / -1; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .setrow-editor label { margin: 4px 0; }
  /* After the button rules, which reset margins: header actions stay at the end when they wrap. */
  .pd .card-h > :not(h2, h3) { margin-inline-start: auto; }
  .setrow-editor .actions, .card-b .actions { margin-top: 4px; }
  .thr { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  .thr label { margin: 0; }
  .thr .error-text, .threshold-editor .error-text { color: color-mix(in srgb, var(--sp-error) 75%, var(--sp-text)); }
  /* Clear of the focus ring, which reaches 6 px out of the field. */
  .thr .error-text { display: block; margin-top: 7px; }
  .thr input[aria-invalid="true"], .threshold-editor input[aria-invalid="true"] { border-color: var(--sp-error); }
  .field-suffix { display: flex; align-items: center; gap: 6px; }
  .field-suffix input { flex: 1; min-width: 0; }

  /* Care */
  .care-filters { display: flex; flex-direction: column; gap: 8px; padding: 4px 16px 8px; }
  .care-filters p { margin: 0; }
  .pd button.fchip { min-height: 32px; height: auto; padding: 4px 12px; border-radius: 8px; border: 1px solid var(--divider-color, #bdbdbd); background: var(--ha-card-background, var(--sp-card)); font-size: 13px; color: var(--sp-text); cursor: pointer; }
  .pd button.fchip[aria-pressed="true"] { background: color-mix(in srgb, var(--sp-primary) 14%, transparent); border-color: transparent; color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); font-weight: 500; }
  /* The status line, with the Plan chip at its end while there is no plan.
     They share one line: the text is cut short before the chip wraps. */
  .care-status { display: flex; align-items: center; gap: 8px; min-height: 28px; }
  .care-status p { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pd button.plan-chip { position: relative; flex: none; white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; min-height: 28px; height: auto; margin: 0 0 0 auto; padding: 0 12px 0 8px; border: 1px solid var(--divider-color, #bdbdbd); border-radius: 14px;
    background: transparent; color: color-mix(in srgb, var(--sp-primary) 70%, var(--sp-text)); font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; }
  .pd button.plan-chip ha-icon { --mdc-icon-size: 16px; }
  .pd button.plan-chip:hover { background: color-mix(in srgb, var(--sp-primary) 8%, transparent); }
  /* Touch targets of 44 px around the small chip. */
  .pd button.plan-chip::after { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 44px; transform: translateY(-50%); }
  .care-plan.flash { animation: sp-card-flash 1.4s ease-out; }
  @keyframes sp-card-flash { 0%, 40% { box-shadow: 0 0 0 3px color-mix(in srgb, var(--sp-primary) 55%, transparent); } 100% { box-shadow: 0 0 0 3px transparent; } }
  .care-plan h3:focus { outline: none; }
  /* The entry just saved: highlighted for a moment; with reduced motion only a
     bar at its start, which keeps the text's contrast. */
  .care-history .li:focus { outline: none; }
  .care-history .li:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: -2px; }
  .care-history .li.flash { animation: sp-row-flash 2s ease-out; }
  @keyframes sp-row-flash { 0%, 35% { background: color-mix(in srgb, var(--sp-primary) 16%, transparent); box-shadow: inset 4px 0 0 var(--sp-primary); } 100% { background: transparent; box-shadow: inset 4px 0 0 transparent; } }
  .care-more { display: flex; justify-content: center; padding: 4px 16px 8px; border-top: 1px solid var(--divider-color, #e0e0e0); }
  /* Small buttons keep their look and get a 44 px tall target. */
  .care-more .btn.sm, #care-form .care-stale .btn.sm, #care-form .photo-alert .btn.sm { position: relative; }
  .care-more .btn.sm::after, #care-form .care-stale .btn.sm::after, #care-form .photo-alert .btn.sm::after { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 44px; transform: translateY(-50%); }
  @media (prefers-reduced-motion: reduce) {
    .care-plan.flash { animation: none; box-shadow: 0 0 0 3px color-mix(in srgb, var(--sp-primary) 40%, transparent); }
    .care-history .li.flash { animation: none; box-shadow: inset 4px 0 0 var(--sp-primary); }
  }

  /* The care form overlay. Fields take the whole width with 16 px between
     them; labels sit above their field. */
  #care-form-heading { flex: 1 1 auto; min-width: 0; margin: 0; font-size: 22px; font-weight: 400; line-height: 1.3; overflow-wrap: break-word; hyphens: auto; }
  #care-form-heading:focus { outline: none; }
  #care-form fieldset { display: flex; flex-direction: column; gap: 16px; min-width: 0; margin: 0; padding: 0; border: 0; }
  #care-form label, #care-form .field-label { display: flex; flex-direction: column; gap: 6px; margin: 0; font-size: 13px; font-weight: 500; color: var(--sp-text-secondary); }
  #care-form label.add-tile { flex-direction: column; gap: 4px; color: color-mix(in srgb, var(--sp-primary) 70%, var(--sp-text)); }
  #care-form input:not([type=file]), #care-form select { width: 100%; min-height: 48px; margin: 0; padding: 10px 12px; font-size: 16px; font-weight: 400; color: var(--sp-text);
    background: var(--input-fill-color, color-mix(in srgb, var(--sp-text) 5%, var(--sp-card))); border: 1px solid var(--divider-color, #e0e0e0); border-bottom-color: var(--sp-text-secondary); border-radius: 8px 8px 4px 4px; }
  #care-form input:not([type=file]):focus, #care-form select:focus { outline: 2px solid var(--sp-primary); outline-offset: -1px; }
  #care-form .care-kind { margin: 0; }
  #care-form .care-saved { display: flex; align-items: center; gap: 8px; margin: 0; }
  #care-form .care-saved ha-icon { color: color-mix(in srgb, var(--sp-success) 75%, var(--sp-text)); }
  #care-form .care-foot { display: flex; flex-direction: column; gap: 12px; }
  #care-form .care-foot p { margin: 0; }
  #care-form .care-error { color: color-mix(in srgb, var(--sp-error) 80%, var(--sp-text)); font-size: 13px; }
  #care-form .care-stale { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 12px; font-size: 13px; color: var(--sp-text-secondary); }
  #care-form .care-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 8px; margin: 0; }
  #care-form .care-actions button { flex: 0 0 auto; }
  #care-form .btn.save[aria-disabled="true"] { opacity: .7; cursor: default; }
  /* A question over the form, such as "Discard?". */
  #care-form .care-ask-layer { position: absolute; inset: 0; z-index: 3; display: flex; flex-direction: column; justify-content: flex-end; background: rgba(0, 0, 0, .25); }
  #care-form .care-ask { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 16px 24px 20px; border-top: 1px solid var(--divider-color, #e0e0e0);
    background: var(--ha-dialog-surface-background, var(--mdc-theme-surface, var(--sp-card))); box-shadow: 0 -8px 24px rgba(0, 0, 0, .2); }
  #care-form .care-ask p { flex: 1 1 auto; margin: 0; font-size: 16px; font-weight: 500; }
  #care-form .btn.filled.danger { border: 0; background: color-mix(in srgb, var(--sp-error) 80%, #000); color: #fff; }
  @media ${u(Ds)} {
    #care-form-heading { font-size: 18px; font-weight: 500; }
    #care-form .care-actions .cancel { display: none; }
    #care-form .care-actions .save { flex: 1 1 auto; min-height: 48px; }
    #care-form .care-ask { padding: 16px calc(16px + env(safe-area-inset-right, 0px)) calc(16px + env(safe-area-inset-bottom, 0px)) calc(16px + env(safe-area-inset-left, 0px)); }
    #care-form .care-ask .btn { min-height: 44px; }
  }

  /* History */
  .history-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .history-bar .spacer { flex: 1; }
  .pd .seg { display: inline-flex; border: 1px solid var(--divider-color, #bdbdbd); border-radius: 8px; overflow: hidden; }
  .pd .seg button { min-height: 32px; height: auto; margin: 0; padding: 4px 12px; border: 0; border-radius: 0; background: transparent; font: inherit; font-size: 13px; color: var(--sp-text-secondary); cursor: pointer; white-space: nowrap; }
  .pd .seg button + button { border-inline-start: 1px solid var(--divider-color, #bdbdbd); }
  .pd .seg button[aria-pressed="true"] { background: color-mix(in srgb, var(--sp-primary) 14%, transparent); color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); font-weight: 500; }
  .pd .seg button:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: -2px; }
  .history-message { min-height: 120px; display: grid; place-items: center; text-align: center; }
  /* The placeholder takes the chart's height: the plot, its readout row and the legend. */
  ${mo(".history-skeleton")}
  .history-skeleton .sk-plot { height: 200px; border-radius: 4px; }
  /* Text that only holds its place: unseen, with a pulsing bar over each line. */
  .sk-reserve { position: relative; }
  .sk-reserve > * { visibility: hidden; }
  .sk-reserve::after { content: ""; position: absolute; inset: 3px 25% 3px 0; border-radius: 6px;
    background: color-mix(in srgb, var(--primary-text-color, #212121) 8%, transparent);
    background: repeating-linear-gradient(to bottom, color-mix(in srgb, var(--primary-text-color, #212121) 8%, transparent) 0 calc(1lh - 8px), transparent calc(1lh - 8px) 1lh);
    animation: sp-pulse 1.4s ease-in-out infinite alternate; }
  @media (prefers-reduced-motion: reduce) { .sk-reserve::after { animation: none; } }
  .care-skeleton .sk-ic { width: 40px; height: 40px; }
  .care-skeleton .li-main { gap: 6px; }
  .care-skeleton .sk-title { width: 45%; height: 14px; }
  .care-skeleton .sk-meta { width: 30%; }
  .history-plot { transition: opacity 150ms ease-out; }
  .history-plot.stale { opacity: .5; pointer-events: none; }
  @media (prefers-reduced-motion: reduce) { .history-plot { transition: none; } }
  .history-rate strong { font-weight: 500; }

  ha-alert { display: block; }
  .alert-fallback { display: flex; gap: 12px; align-items: flex-start; padding: 12px 14px; border-radius: 8px; background: color-mix(in srgb, var(--sp-warning) 14%, transparent); }
  .alert-title { font-weight: 500; }

  @container plant (max-width: 700px) {
    .hero { grid-template-columns: auto minmax(0, 1fr); gap: 14px; padding: 14px; }
    .hero-name { font-size: 21px; }
    .hero-actions { grid-column: 1 / -1; }
    .hero-buttons { flex: 1; flex-direction: row; flex-wrap: wrap; min-width: 0; max-width: none; }
    .hero-buttons .btn { flex: 1 1 auto; }
    .keyreads { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .kr { padding: 10px 14px; }
    .kr:nth-child(2n) { border-inline-end: 0; }
    .kr:nth-child(n+3) { border-top: 1px solid var(--divider-color, #e0e0e0); }
    .cols { grid-template-columns: minmax(0, 1fr); }
    .setrow { grid-template-columns: minmax(0, 1fr); }
    .setrow > .btn, .setrow > .row { justify-self: start; margin-inline-start: -12px; }
    .thr { grid-template-columns: minmax(0, 1fr); }
    .li { padding: 10px 12px; gap: 10px; }
    .pd .rel-group { padding-inline: 12px; }
    .kv { grid-template-columns: minmax(0, 1fr); gap: 2px 0; }
    .kv dd { margin-bottom: 8px; }
    dl.sensors, dl.other-targets { grid-template-columns: minmax(0, 1fr); gap: 2px 0; }
    dl.sensors dd, dl.other-targets dd { margin-bottom: 10px; }
  }
`, gd = d`
  .tl { padding: 0 16px 16px; --sp-tl-muted: color-mix(in srgb, var(--sp-text-secondary) 75%, var(--sp-text)); --sp-leaf: color-mix(in srgb, var(--sp-success) 75%, var(--sp-text)); --sp-leaf-wash: color-mix(in srgb, var(--sp-success) 14%, transparent); }
  /* Months are sections for their names, not cards. */
  .tl section.tl-month { margin: 0; padding: 0; border: 0; border-radius: 0; background: none; }
  .tl-month-h { position: sticky; top: var(--sp-timeline-sticky, 0px); z-index: 1; margin: 0; padding: 12px 0 8px; background: var(--ha-card-background, var(--sp-card));
    font-size: 13px; font-weight: 500; letter-spacing: .06em; text-transform: uppercase; color: var(--sp-text-secondary); }
  .tl-days, .tl-entries { list-style: none; margin: 0; padding: 0; }
  .tl-days { position: relative; }
  .tl-days::before { content: ""; position: absolute; left: 19px; top: 0; bottom: 0; width: 2px; border-radius: 1px; background: color-mix(in srgb, var(--sp-leaf) 45%, var(--divider-color, #e0e0e0)); }
  .tl-month:last-child .tl-days::before { bottom: 24px; }
  .tl-day { position: relative; padding: 0 0 14px 52px; }
  .tl-day-h { display: flex; align-items: center; min-height: 28px; margin: 0 0 6px; font-size: 13px; font-weight: 500; }
  .tl-day-h::before { content: ""; position: absolute; left: 15px; top: 9px; box-sizing: border-box; width: 10px; height: 10px; border-radius: 50%;
    background: var(--ha-card-background, var(--sp-card)); border: 3px solid var(--sp-leaf); }
  .tl-date { display: inline-flex; align-items: center; flex-wrap: wrap; padding: 2px 10px; border-radius: 12px; background: var(--sp-leaf-wash); color: color-mix(in srgb, var(--sp-success) 55%, var(--sp-text)); }
  .tl-age { font-weight: 400; }
  .tl-entries { display: grid; gap: 8px; }
  .tl-entry { position: relative; padding: 12px 14px; border-radius: 12px; background: color-mix(in srgb, var(--sp-text) 5%, transparent); min-width: 0; }
  .tl-entry.menu { padding-inline-end: 4px; }
  .tl-entry:focus { outline: none; }
  .tl-entry:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
  .tl-entry.flash { animation: sp-tl-flash 2s ease-out; }
  @keyframes sp-tl-flash { 0%, 35% { background: color-mix(in srgb, var(--sp-primary) 16%, transparent); box-shadow: inset 4px 0 0 var(--sp-primary); } }
  .tl-eh { display: flex; align-items: center; gap: 8px; min-height: 24px; }
  .tl-entry.menu .tl-eh { margin-block: -8px; min-height: 40px; }
  .tl-eh ha-icon { --mdc-icon-size: 18px; flex: none; color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); }
  .tl-title { flex: 1 1 auto; min-width: 0; font-weight: 500; overflow-wrap: anywhere; }
  .tl-eh time { flex: none; font-size: 13px; color: var(--sp-tl-muted); font-variant-numeric: tabular-nums; }
  .tl-sub { margin: 2px 0 0; font-size: 13px; color: var(--sp-tl-muted); overflow-wrap: anywhere; }
  .tl-note { margin: 6px 0 0; white-space: pre-line; overflow-wrap: anywhere; }
  .tl-entry.menu .tl-sub, .tl-entry.menu .tl-note, .tl-entry.menu .tl-photos { margin-inline-end: 10px; }
  .tl-slim { display: flex; align-items: center; gap: 8px; min-height: 32px; padding: 2px 4px; font-size: 13px; color: var(--sp-text-secondary); }
  .tl-slim ha-icon { --mdc-icon-size: 18px; flex: none; color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); }
  .tl-photos { display: grid; gap: 6px; margin-top: 10px; grid-template-columns: repeat(var(--n, 2), minmax(0, 120px)); }
  .tl-photos.n1 { grid-template-columns: minmax(0, 180px); }
  .tl-photos button { position: relative; display: block; width: 100%; aspect-ratio: 1; padding: 0; border: 0; border-radius: 10px; overflow: hidden; background: var(--sp-leaf-wash); cursor: zoom-in; min-width: 0; }
  .tl-photos button:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
  .tl-photos sp-care-photo { border-radius: inherit; transition: transform .25s ease; }
  @media (hover: hover) { .tl-photos button:hover sp-care-photo { transform: scale(1.03); } }
  .tl-photos.sprouting button.fresh { animation: sp-sprout-in .5s cubic-bezier(.2, .9, .3, 1.3) backwards; animation-delay: calc(var(--i, 0) * 110ms); }
  /* The card's heading and chips keep 16 px on a phone too; the timeline
     lines up with them. */
  @media (max-width: 600px) {
    .tl-days::before { left: 15px; }
    .tl-day { padding-left: 44px; }
    .tl-day-h::before { left: 11px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .tl-photos sp-care-photo { transition: none; }
    .tl-photos button:hover sp-care-photo { transform: none; }
    .tl-entry.flash, .tl-photos.sprouting button.fresh { animation: none; }
    .tl-entry.flash { box-shadow: inset 4px 0 0 var(--sp-primary); }
  }
`, _d = (e) => (t) => {
	let n = `care_field.${t}`;
	return B(n) ? e.t(n) : t;
};
function vd(e) {
	let { note: t, text: n } = e.payload;
	return typeof t == "string" && t.trim() ? t : typeof n == "string" && n.trim() ? n : "";
}
function yd(e, t) {
	let n = t.photos ?? [];
	if (!n.length) return O;
	let r = e.sprouting?.eventId === t.id ? n.filter((t) => e.sprouting.photos.has(t)) : [], i = Ws(e.l, t, e.title(t)), a = Hs();
	return D`<div class=${`tl-photos n${Math.min(n.length, 4)}${r.length ? " sprouting" : ""}`} style=${`--n: ${n.length}`}>${it(n, (e) => e, (o, s) => {
		let c = e.photos[o];
		return D`<button type="button" class=${r.includes(o) ? "fresh" : ""} style=${`--i: ${Math.max(0, r.indexOf(o))}`} data-photo=${o}
      aria-label=${e.l.t("care_photos.open", {
			index: s + 1,
			count: n.length,
			entry: i
		})} @click=${(n) => e.onOpen(t, o, n.currentTarget)}>
      <sp-care-photo .hass=${e.hass} .plantId=${e.plantId} .eventId=${t.id} .photoId=${o} .version=${c?.v ?? ""} .thumbhash=${c?.thumbhash ?? null} .variant=${a}></sp-care-photo></button>`;
	})}</div>`;
}
function bd(e, t, n) {
	let r = e.l, i = vd(t), a = [...t.provenance === "sensor" ? [r.t("care.from_sensor")] : [], ...pd(r, {
		...t,
		payload: {
			...t.payload,
			note: null,
			text: null
		}
	}, _d(r))], o = n ? D`<time datetime=${t.occurred_at}>${r.recordedTime(t.occurred_at)}</time>` : O, s = e.menu?.(t);
	return D`<li class=${[
		"tl-entry",
		s ? "menu" : "",
		e.flash === t.id ? "flash" : ""
	].filter(Boolean).join(" ")} data-event=${t.id} tabindex="-1">
    <div class="tl-eh"><ha-icon aria-hidden="true" .icon=${Ju[t.kind]}></ha-icon><span class="tl-title">${e.title(t)}</span>${o}${s ?? O}</div>
    ${a.length ? D`<p class="tl-sub">${a.join(" · ")}</p>` : O}
    ${i ? D`<p class="tl-note">${i}</p>` : O}
    ${yd(e, t)}</li>`;
}
function xd(e, t) {
	return D`<li class="tl-slim"><ha-icon aria-hidden="true" .icon=${Ju.watering}></ha-icon><span>${e.tn(t, "timeline.watered_one", "timeline.watered_other")}</span></li>`;
}
function Sd(e, t, n) {
	return t.type === "waterings" ? xd(e.l, t.events.length) : bd(e, t.event, n);
}
function Cd(e, t, n) {
	return D`<div class=${t} role="heading" aria-level=${String(e)}>${n}</div>`;
}
function wd(e, t, n) {
	let r = n ? Tc(e.l, e.acquiredAt, n) : "";
	return D`<span class="tl-date">${t}${r ? D`<span class="tl-age">&nbsp;· ${r}</span>` : O}</span>`;
}
function Td(e, t) {
	if (bc(t)) {
		let n = t.run.reduce((e, t) => e + t.rows.reduce((e, t) => e + (t.type === "waterings" ? t.events.length : 1), 0), 0);
		return D`<li class="tl-day">${Cd(e.level + 1, "tl-day-h", wd(e, kc(e.l, t), t.run.length === 1 ? t.run[0].date : null))}
      <ul class="tl-entries">${xd(e.l, n)}</ul></li>`;
	}
	let n = t.rows.length > 1;
	return D`<li class="tl-day">${Cd(e.level + 1, "tl-day-h", wd(e, Oc(e.l, t.date), t.date))}
    <ul class="tl-entries">${t.rows.map((t) => Sd(e, t, n))}</ul></li>`;
}
function Ed(e) {
	return D`<div class="tl">${Sc(e.events).map((t) => {
		let n = Dc(e.l, t.month);
		return D`<section class="tl-month" aria-label=${n}>${Cd(e.level, "tl-month-h", n)}
      <ol class="tl-days">${t.days.map((t) => Td(e, t))}</ol></section>`;
	})}</div>`;
}
// src/components/sp-photo-review.ts
var Dd, Od = 160, kd = class extends k {
	constructor(...e) {
		super(...e), this.l = V, this.items = [], this.mode = "new", this.error = "", this.waiting = null, this.announcement = "", this._index = 0, this._live = "", this._target = -1, this._touching = !1, this._closing = !1;
	}
	get _track() {
		return this.renderRoot.querySelector(".track");
	}
	willUpdate(e) {
		this._index > this.items.length - 1 && (this._index = Math.max(0, this.items.length - 1)), e.has("announcement") && this.announcement && (this._live = this.announcement);
	}
	firstUpdated() {
		let e = this.renderRoot.querySelector("dialog");
		e && !e.open && e.showModal?.(), e?.addEventListener("gesturestart", (e) => e.preventDefault());
		let t = this._track;
		t && typeof ResizeObserver == "function" && (this._resize = new ResizeObserver(() => {
			this._target = -1, t.scrollLeft = this._index * t.clientWidth;
		}), this._resize.observe(t)), this.renderRoot.querySelector(".crop")?.focus({ preventScroll: !0 });
	}
	updated(e) {
		if (e.has("items")) {
			let e = this._track;
			e && (this._target = -1, e.scrollLeft = this._index * e.clientWidth);
		}
	}
	disconnectedCallback() {
		clearTimeout(this._snapTimer), this._resize?.disconnect(), this._resize = void 0, super.disconnectedCallback();
	}
	get index() {
		return this._index;
	}
	_setIndex(e) {
		e !== this._index && (this._index = e, this._live = this.l.t("care_photos.position", {
			index: e + 1,
			count: this.items.length
		}));
	}
	_go(e) {
		let t = Math.min(Math.max(e, 0), this.items.length - 1);
		if (t < 0) return;
		this._target = t;
		let n = this._track;
		n?.scrollTo?.({
			left: t * n.clientWidth,
			behavior: ro() ? "auto" : "smooth"
		}), this._setIndex(t);
	}
	_scroll() {
		let e = this._track;
		if (!e) return;
		let t = Math.max(1, e.clientWidth);
		if (this._target >= 0) {
			if (Math.abs(e.scrollLeft - this._target * t) < 2) this._target = -1;
			else return;
		}
		this._setIndex(Math.min(Math.max(Math.round(e.scrollLeft / t), 0), this.items.length - 1)), clearTimeout(this._snapTimer), this._snapTimer = setTimeout(() => this._snapBack(), Od);
	}
	_snapBack() {
		let e = this._track;
		if (!e || this._touching) return;
		let t = Math.max(1, e.clientWidth), n = Math.min(Math.max(Math.round(e.scrollLeft / t), 0), this.items.length - 1);
		Math.abs(e.scrollLeft - n * t) > 1 && this._go(n);
	}
	_keydown(e) {
		e.key === "Tab" ? this._trapFocus(e) : e.key === "ArrowLeft" ? (e.preventDefault(), this._go(this._index - 1)) : e.key === "ArrowRight" && (e.preventDefault(), this._go(this._index + 1));
	}
	_trapFocus(e) {
		let t = [...this.renderRoot.querySelectorAll("button:not([disabled]), .track")].filter((e) => !(e.closest(".nav") && getComputedStyle(e).display === "none")), n = t[0], r = t.at(-1), i = this.renderRoot.activeElement;
		e.shiftKey && (i === n || !i) ? (e.preventDefault(), r?.focus()) : e.shiftKey || i !== r && i || (e.preventDefault(), n?.focus());
	}
	_emit(e) {
		let t = this.renderRoot.querySelector("dialog");
		t?.open && (this._closing = !0, t.close()), this.dispatchEvent(new CustomEvent(e, {
			bubbles: !0,
			composed: !0
		}));
	}
	_crop(e) {
		let t = this.items[this._index];
		t && this.dispatchEvent(new CustomEvent("review-crop", {
			detail: {
				key: t.key,
				trigger: e.currentTarget
			},
			bubbles: !0,
			composed: !0
		}));
	}
	render() {
		let e = this.l, t = this.items, n = t.length, r = Math.min(this._index, Math.max(0, n - 1)), i = t[r], a = i?.number ?? r + 1, o = i?.cropped ? e.t("care_photos.crop_again", { index: a }) : e.t("care_photos.crop_item", { index: a }), s = this.mode === "new" ? e.tn(n, "photo_review.discard_one", "photo_review.discard_other") : e.t("photo_review.close"), c = (t, r) => this.mode === "edit" ? e.t(t.cropped ? "care_photos.item_picked_cropped" : "care_photos.item_picked", { index: t.number }) : e.t(t.cropped ? "photo_review.alt_cropped" : "care_photos.position", {
			index: r + 1,
			count: n
		});
		return D`<dialog class=${n > 1 ? "multi" : ""} aria-label=${e.t("photo_review.title")}
        @cancel=${(e) => {
			e.preventDefault(), this._emit("review-close");
		}} @close=${() => {
			this._closing ? this._closing = !1 : this.isConnected && this._emit("review-close");
		}} @keydown=${(e) => this._keydown(e)}>
      <div class="head">
        <button type="button" class="round close" aria-label=${s} title=${s} @click=${() => this._emit("review-close")}><ha-icon aria-hidden="true" icon="mdi:close"></ha-icon></button>
        <span class="counter" aria-hidden="true">${n > 1 ? e.t("photo_review.counter", {
			index: r + 1,
			count: n
		}) : ""}</span>
        <button type="button" class=${i?.cropped ? "round crop on" : "round crop"} aria-label=${o} title=${o} aria-busy=${this.waiting !== null && this.waiting === i?.key ? "true" : "false"}
          @click=${(e) => this._crop(e)}><ha-icon aria-hidden="true" icon="mdi:crop"></ha-icon></button>
      </div>
      ${this.error ? D`<p class="error" role="alert">${this.error}</p>` : O}
      <div class="track" tabindex="0" role="group" aria-label=${e.t("photo_review.photos")} @scroll=${() => this._scroll()}
        @touchstart=${{
			handleEvent: () => {
				this._touching = !0;
			},
			passive: !0
		}}
        @touchend=${() => {
			this._touching = !1, clearTimeout(this._snapTimer), this._snapTimer = setTimeout(() => this._snapBack(), Od);
		}}
        @touchcancel=${() => {
			this._touching = !1;
		}}>
        ${it(t, (e) => e.key, (e, t) => D`<div class="slide" aria-hidden=${t === r ? "false" : "true"}><img draggable="false" src=${e.url} alt=${c(e, t)}></div>`)}
      </div>
      ${n > 1 ? D`<button type="button" class="round nav prev" aria-label=${e.t("care_photos.previous")} ?disabled=${r === 0} @click=${() => this._go(r - 1)}><ha-icon aria-hidden="true" icon="mdi:chevron-left"></ha-icon></button>
        <button type="button" class="round nav next" aria-label=${e.t("care_photos.next")} ?disabled=${r === n - 1} @click=${() => this._go(r + 1)}><ha-icon aria-hidden="true" icon="mdi:chevron-right"></ha-icon></button>` : O}
      <div class="foot">
        ${n > 1 ? D`<ul class="thumbs">${it(t, (e) => e.key, (t, i) => D`<li><button type="button" aria-label=${e.t("photo_review.show", {
			index: i + 1,
			count: n
		})} aria-current=${i === r ? "true" : "false"}
          @click=${() => this._go(i)}><img alt="" src=${t.url}></button></li>`)}</ul>` : O}
        <button type="button" class="done" @click=${() => this._emit("review-done")}>${e.t(this.mode === "new" ? "photo_review.add" : "photo_review.done")}</button>
      </div>
      <p class="sr-only" aria-live="polite">${this._live}</p>
    </dialog>`;
	}
};
Dd = kd, Dd.styles = [qa, d`
    :host { display: contents; }
    dialog { --rv-fg: #f2f4ef; --rv-panel: #181b16; --rv-accent: #4fb3e8; --rv-accent-fg: #04202e; --rv-leaf: #8cc663;
      position: fixed; inset: 0; box-sizing: border-box; width: 100%; height: 100%; max-width: 100%; max-height: 100%; margin: 0; padding: 0; border: 0;
      background: #000; color: var(--rv-fg); overflow: hidden; overscroll-behavior: contain; touch-action: none; font: inherit; }
    dialog[open] { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; animation: sp-review-in .2s ease-out; }
    dialog::backdrop { background: #000; }
    dialog *, dialog *::before, dialog *::after { box-sizing: border-box; }
    button { font: inherit; color: inherit; }
    button:focus-visible { outline: 3px solid var(--rv-accent); outline-offset: 1px; }
    ha-icon { --mdc-icon-size: 24px; }
    .head { position: absolute; top: 0; left: 0; right: 0; z-index: 3; display: flex; align-items: center; gap: 8px; pointer-events: none;
      padding: calc(6px + env(safe-area-inset-top, 0px)) calc(16px + env(safe-area-inset-right, 0px)) 18px calc(16px + env(safe-area-inset-left, 0px)); }
    .head > * { pointer-events: auto; }
    .round { display: grid; place-items: center; flex: 0 0 44px; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: rgba(0, 0, 0, .38); color: #fff; cursor: pointer; transition: background-color .15s ease; }
    .round:hover:not(:disabled) { background: rgba(255, 255, 255, .16); }
    .round:disabled { opacity: .35; cursor: default; }
    .round.on { background: var(--rv-leaf); color: #10200a; }
    .round[aria-busy="true"] { opacity: .6; }
    .counter { flex: 1; min-width: 0; text-align: center; font-weight: 500; font-variant-numeric: tabular-nums; color: #fff; text-shadow: 0 1px 2px rgba(0, 0, 0, .6); }
    .track { grid-row: 1; display: flex; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; scrollbar-width: none; overscroll-behavior-x: contain; touch-action: pan-x; }
    .track::-webkit-scrollbar { display: none; }
    .track:focus-visible { outline: 3px solid var(--rv-accent); outline-offset: -3px; }
    .slide { flex: 0 0 100%; width: 100%; height: 100%; scroll-snap-align: center; scroll-snap-stop: always;
      padding: calc(56px + env(safe-area-inset-top, 0px)) env(safe-area-inset-right, 0px) 8px env(safe-area-inset-left, 0px); }
    .slide img { display: block; width: 100%; height: 100%; object-fit: contain; user-select: none; -webkit-user-drag: none; }
    .nav { position: absolute; top: calc(50% - 56px); z-index: 2; display: none; }
    .nav.prev { left: calc(16px + env(safe-area-inset-left, 0px)); }
    .nav.next { right: calc(16px + env(safe-area-inset-right, 0px)); }
    @media (hover: hover) { dialog.multi .nav { display: grid; } }
    .error { position: absolute; z-index: 3; left: 50%; transform: translateX(-50%); top: calc(60px + env(safe-area-inset-top, 0px)); width: min(92%, 420px); margin: 0;
      padding: 10px 12px; border-radius: 8px; background: #3a2a12; color: #ffe2b8; font-size: 13px; }
    .foot { display: flex; align-items: center; gap: 12px; background: var(--rv-panel);
      padding: 10px calc(16px + env(safe-area-inset-right, 0px)) calc(10px + env(safe-area-inset-bottom, 0px)) calc(16px + env(safe-area-inset-left, 0px)); }
    .thumbs { list-style: none; margin: 0 0 0 -3px; padding: 3px; display: flex; gap: 6px; flex: 1 1 auto; min-width: 0; overflow-x: auto; scrollbar-width: none; }
    .thumbs::-webkit-scrollbar { display: none; }
    .thumbs li { margin: 0; }
    .thumbs button { display: block; width: 48px; height: 48px; padding: 0; border: 0; border-radius: 8px; overflow: hidden; background: #222; cursor: pointer; opacity: .55; transition: opacity .15s ease; }
    .thumbs button[aria-current="true"] { opacity: 1; box-shadow: 0 0 0 2px var(--rv-accent); }
    .thumbs img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .done { margin-left: auto; flex: 0 0 auto; min-height: 44px; padding: 0 20px; border-radius: 22px; border: 0; background: var(--rv-accent); color: var(--rv-accent-fg); font-weight: 700; cursor: pointer; }
    .done:focus-visible { outline-color: #fff; outline-offset: 3px; }
    @media (orientation: landscape) and (max-height: 520px) {
      .slide { padding-top: calc(48px + env(safe-area-inset-top, 0px)); }
      .foot { padding-top: 6px; padding-bottom: calc(6px + env(safe-area-inset-bottom, 0px)); }
    }
    @keyframes sp-review-in { from { opacity: 0; transform: scale(.97); } }
    @media (prefers-reduced-motion: reduce) { dialog[open] { animation: none; } .round, .thumbs button { transition: none; } }
  `], G([A({ attribute: !1 })], kd.prototype, "l", void 0), G([A({ attribute: !1 })], kd.prototype, "items", void 0), G([A()], kd.prototype, "mode", void 0), G([A()], kd.prototype, "error", void 0), G([A({ attribute: !1 })], kd.prototype, "waiting", void 0), G([A()], kd.prototype, "announcement", void 0), G([j()], kd.prototype, "_index", void 0), G([j()], kd.prototype, "_live", void 0), customElements.get("sp-photo-review") || customElements.define("sp-photo-review", kd);
// src/crop-geometry.ts
var Ad = [
	"free",
	"1:1",
	"4:3",
	"3:4"
], jd = [
	"nw",
	"ne",
	"sw",
	"se"
], Md = (e, t, n) => Math.min(n, Math.max(t, e)), Nd = {
	"1:1": 1,
	"4:3": 4 / 3,
	"3:4": .75
}, Pd = (e) => e === "free" ? 0 : Nd[e], Fd = (e, t) => t % 2 ? {
	width: e.height,
	height: e.width
} : {
	width: e.width,
	height: e.height
};
function Id(e) {
	let t = Math.min(e.width, e.height);
	return Math.min(e.width, e.height, Math.max(.05 * t, 40));
}
function Ld(e, t, n, r = 0, i = 0) {
	let { width: a, height: o } = e, s = n;
	switch (t) {
		case 1: return [
			0,
			s,
			-s,
			0,
			r + o * s,
			i
		];
		case 2: return [
			-s,
			0,
			0,
			-s,
			r + a * s,
			i + o * s
		];
		case 3: return [
			0,
			-s,
			s,
			0,
			r,
			i + a * s
		];
		default: return [
			s,
			0,
			0,
			s,
			r,
			i
		];
	}
}
var Rd = (e) => ({
	rotation: 0,
	aspect: "free",
	rect: {
		x: 0,
		y: 0,
		width: e.width,
		height: e.height
	}
});
function zd(e, t) {
	if (!t) return Rd(e);
	let n = Fd(e, t.rotation);
	return {
		rotation: t.rotation,
		aspect: t.aspect,
		rect: {
			x: t.x * n.width,
			y: t.y * n.height,
			width: t.width * n.width,
			height: t.height * n.height
		}
	};
}
function Bd(e, t) {
	let { rect: n } = e;
	return e.rotation === 0 && n.x < .5 && n.y < .5 && n.width > t.width - 1 && n.height > t.height - 1;
}
function Vd(e, t) {
	if (Bd(e, t)) return null;
	let n = Fd(t, e.rotation), { rect: r } = e;
	return {
		rotation: e.rotation,
		aspect: e.aspect,
		x: r.x / n.width,
		y: r.y / n.height,
		width: r.width / n.width,
		height: r.height / n.height
	};
}
var Hd = (e, t) => e === t || !!e && !!t && e.rotation === t.rotation && e.aspect === t.aspect && [
	[e.x, t.x],
	[e.y, t.y],
	[e.width, t.width],
	[e.height, t.height]
].every(([e, t]) => Math.abs(e - t) < 1e-6);
function Ud(e, t) {
	let n = Fd(t, e.rotation);
	return {
		x: e.x * n.width,
		y: e.y * n.height,
		width: e.width * n.width,
		height: e.height * n.height
	};
}
function Wd(e, t, n) {
	let r = e ? Ud(e, t) : {
		width: t.width,
		height: t.height
	}, i = Math.min(1, n / Math.max(r.width, r.height));
	return {
		width: Math.max(1, Math.round(r.width * i)),
		height: Math.max(1, Math.round(r.height * i))
	};
}
function Gd(e, t, n) {
	let r = Pd(t);
	if (!r) return {
		...e,
		aspect: t
	};
	let i = Fd(n, e.rotation), { rect: a } = e, o = a.x + a.width / 2, s = a.y + a.height / 2, c = i.width, l = c / r;
	return l > i.height && (l = i.height, c = l * r), {
		...e,
		aspect: t,
		rect: {
			x: Md(o - c / 2, 0, i.width - c),
			y: Md(s - l / 2, 0, i.height - l),
			width: c,
			height: l
		}
	};
}
function Kd(e, t) {
	let n = Fd(t, e.rotation), { rect: r } = e, i = e.aspect === "4:3" ? "3:4" : e.aspect === "3:4" ? "4:3" : e.aspect;
	return {
		rotation: (e.rotation + 1) % 4,
		aspect: i,
		rect: {
			x: n.height - (r.y + r.height),
			y: r.x,
			width: r.height,
			height: r.width
		}
	};
}
function qd(e, t, n, r) {
	return {
		...e,
		x: Md(e.x + t, 0, r.width - e.width),
		y: Md(e.y + n, 0, r.height - e.height)
	};
}
function Jd(e, t, n, r, i, a) {
	let o = t[1] === "e", s = t[0] === "s", c = o ? e.x : e.x + e.width, l = s ? e.y : e.y + e.height, u = o ? n.x - c : c - n.x, d = s ? n.y - l : l - n.y, f = o ? r.width - c : c, p = s ? r.height - l : l, m = Id(r), h, g;
	return i ? (h = a === "x" ? u : a === "y" ? d * i : Math.max(u, d * i), h = Md(h, Math.max(m, m * i), f), g = h / i, g > p && (g = p, h = g * i)) : (h = Md(u, m, f), g = Md(d, m, p)), {
		x: o ? c : c - h,
		y: s ? l : l - g,
		width: h,
		height: g
	};
}
function Yd(e, t, n, r = n) {
	let i = Math.max(1e-4, Math.min((t.width - 2 * n) / e.width, (t.height - 2 * r) / e.height));
	return {
		scale: i,
		x: (t.width - e.width * i) / 2 - e.x * i,
		y: (t.height - e.height * i) / 2 - e.y * i
	};
}
var Xd = (e, t) => ({
	x: (t.x - e.x) / e.scale,
	y: (t.y - e.y) / e.scale
}), Zd = (e, t) => ({
	x: e.x + t.x * e.scale,
	y: e.y + t.y * e.scale,
	width: t.width * e.scale,
	height: t.height * e.scale
});
function Qd(e, t, n, r, i) {
	let a = Id(i), o = Md(t, Math.max(e.width / i.width, e.height / i.height), Math.min(e.width / a, e.height / a)), s = Math.min(i.width, e.width / o), c = Math.min(i.height, e.height / o), l = r.x - n.x * o, u = r.y - n.y * o;
	return {
		x: Md((e.x - l) / o, 0, i.width - s),
		y: Md((e.y - u) / o, 0, i.height - c),
		width: s,
		height: c
	};
}
var $d = (e, t) => (t ? .1 : .01) * Math.max(e.width, e.height);
function ef(e, t, n, r, i, a) {
	let o = t[1] === "e" ? e.x + e.width : e.x, s = t[0] === "s" ? e.y + e.height : e.y;
	return Jd(e, t, {
		x: o + n,
		y: s + r
	}, i, a, n ? "x" : "y");
}
// src/components/sp-photo-crop.ts
var tf, nf = {
	ArrowLeft: [-1, 0],
	ArrowRight: [1, 0],
	ArrowUp: [0, -1],
	ArrowDown: [0, 1]
}, rf = 1.12, af = 220, of = 350, sf = 40, cf = 32, lf = {
	free: "photo_crop.aspect_free",
	"1:1": "photo_crop.aspect_square",
	"4:3": "photo_crop.aspect_landscape",
	"3:4": "photo_crop.aspect_portrait"
}, uf = {
	nw: "photo_crop.corner_nw",
	ne: "photo_crop.corner_ne",
	sw: "photo_crop.corner_sw",
	se: "photo_crop.corner_se"
}, df = class extends k {
	constructor(...e) {
		super(...e), this.l = V, this.work = null, this.crop = null, this.touch = !1, this._state = null, this._view = {
			scale: 1,
			x: 0,
			y: 0
		}, this._active = !1, this._live = "", this._stage = {
			width: 0,
			height: 0
		}, this._pointers = /* @__PURE__ */ new Map(), this._gesture = null, this._animation = 0, this._closing = !1;
	}
	get _size() {
		return {
			width: this.work?.width ?? 1,
			height: this.work?.height ?? 1
		};
	}
	get _turned() {
		return Fd(this._size, this._state?.rotation ?? 0);
	}
	get _canvas() {
		return this.renderRoot.querySelector("canvas");
	}
	get _stageElement() {
		return this.renderRoot.querySelector(".stage");
	}
	willUpdate() {
		!this._state && this.work && (this._state = zd(this._size, this.crop));
	}
	firstUpdated() {
		let e = this.renderRoot.querySelector("dialog");
		e && !e.open && e.showModal?.();
		let t = this._stageElement;
		t && typeof ResizeObserver == "function" && (this._resize = new ResizeObserver(() => this._layout()), this._resize.observe(t)), e?.addEventListener("gesturestart", (e) => e.preventDefault()), this._layout(), this.renderRoot.querySelector(".frame")?.focus({ preventScroll: !0 });
	}
	updated() {
		this._draw();
	}
	disconnectedCallback() {
		cancelAnimationFrame(this._animation), clearTimeout(this._announceTimer), this._resize?.disconnect(), this._resize = void 0, this._pointers.clear(), this._gesture = null, super.disconnectedCallback();
	}
	_layout() {
		let e = this._stageElement, t = this._canvas;
		if (!e || !t || !this._state) return;
		this._stage = {
			width: e.clientWidth,
			height: e.clientHeight
		};
		let n = Math.min(3, window.devicePixelRatio || 1);
		t.width = Math.max(1, Math.round(this._stage.width * n)), t.height = Math.max(1, Math.round(this._stage.height * n)), this._settle(!1);
	}
	_settle(e) {
		cancelAnimationFrame(this._animation);
		let t = this._state;
		if (!t) return;
		let n = Yd(t.rect, this._stage, sf, cf);
		if (!e || ro()) {
			this._view = n;
			return;
		}
		let r = t.rect, i = Zd(this._view, r), a = Zd(n, r), o = performance.now(), s = (e) => {
			let t = Math.min(1, (e - o) / af), n = 1 - (1 - t) ** 3, c = i.x + (a.x - i.x) * n, l = i.y + (a.y - i.y) * n, u = (i.width + (a.width - i.width) * n) / r.width;
			this._view = {
				scale: u,
				x: c - r.x * u,
				y: l - r.y * u
			}, t < 1 && (this._animation = requestAnimationFrame(s));
		};
		this._animation = requestAnimationFrame(s);
	}
	_draw() {
		let e = this._canvas, t = this.work, n = this._state;
		if (!e || !t || !n || !this._stage.width) return;
		let r = e.getContext("2d");
		if (!r) return;
		let i = e.width / this._stage.width;
		r.setTransform(1, 0, 0, 1, 0, 0), r.clearRect(0, 0, e.width, e.height);
		let [a, o, s, c, l, u] = Ld(this._size, n.rotation, this._view.scale, this._view.x, this._view.y);
		r.setTransform(a * i, o * i, s * i, c * i, l * i, u * i), r.imageSmoothingEnabled = !0, r.imageSmoothingQuality = "high", r.drawImage(t.image, 0, 0), r.setTransform(1, 0, 0, 1, 0, 0);
	}
	_set(e, t = !0) {
		this._state && (this._state = {
			...this._state,
			rect: e
		}, t && (this._view = Yd(e, this._stage, sf, cf)));
	}
	_result() {
		let e = this._state ?? Rd(this._size), t = Vd(e, this._size);
		return {
			crop: t,
			...Wd(t, this.work?.original ?? this._size, zs),
			whole: Bd(e, this._size)
		};
	}
	_announce() {
		clearTimeout(this._announceTimer), this._announceTimer = setTimeout(() => {
			let e = this._state;
			if (!e) return;
			let { width: t, height: n } = this._result(), r = this._turned;
			this._live = this.l.t("photo_crop.live", {
				width: t,
				height: n,
				left: this.l.percent(Math.round(e.rect.x / r.width * 100)),
				top: this.l.percent(Math.round(e.rect.y / r.height * 100))
			});
		}, of);
	}
	_point(e) {
		let t = this._stageElement?.getBoundingClientRect();
		if (!t) return {
			x: 0,
			y: 0
		};
		let n = t.width ? this._stage.width / t.width : 1;
		return {
			x: (e.clientX - t.left) * n,
			y: (e.clientY - t.top) * n
		};
	}
	_pinchStart() {
		let e = this._state;
		if (!e) return;
		this._settle(!1);
		let [t, n] = [...this._pointers.values()], r = {
			x: (t.x + n.x) / 2,
			y: (t.y + n.y) / 2
		};
		this._gesture = {
			kind: "pinch",
			distance: Math.hypot(t.x - n.x, t.y - n.y) || 1,
			scale: this._view.scale,
			frame: Zd(this._view, e.rect),
			anchor: Xd(this._view, r)
		};
	}
	_pointerDown(e) {
		let t = this._state;
		if (!t || e.pointerType === "mouse" && e.button !== 0) return;
		e.preventDefault();
		try {
			this._stageElement?.setPointerCapture(e.pointerId);
		} catch {}
		let n = this._point(e);
		if (this._pointers.set(e.pointerId, n), this._pointers.size === 2) {
			this._pinchStart(), this._active = !0;
			return;
		}
		if (this._pointers.size > 2) return;
		let r = e.target?.closest?.(".corner")?.dataset.corner;
		r ? (cancelAnimationFrame(this._animation), this._gesture = {
			kind: "corner",
			corner: r,
			rect: { ...t.rect }
		}) : (this._settle(!1), this._gesture = {
			kind: "pan",
			start: n,
			rect: { ...t.rect }
		}), this._active = !0;
	}
	_pointerMove(e) {
		let t = this._gesture, n = this._state;
		if (!this._pointers.has(e.pointerId) || !t || !n) return;
		let r = this._point(e);
		this._pointers.set(e.pointerId, r);
		let i = Pd(n.aspect), a = this._turned;
		if (t.kind === "pinch") {
			if (this._pointers.size < 2) return;
			let [e, n] = [...this._pointers.values()], r = {
				x: (e.x + n.x) / 2,
				y: (e.y + n.y) / 2
			};
			this._set(Qd(t.frame, t.scale * Math.hypot(e.x - n.x, e.y - n.y) / t.distance, t.anchor, r, a));
		} else if (t.kind === "corner") this._set(Jd(t.rect, t.corner, Xd(this._view, r), a, i), !1);
		else if (t.kind === "pan") {
			let e = this._view.scale;
			this._set(qd(t.rect, -(r.x - t.start.x) / e, -(r.y - t.start.y) / e, a));
		}
	}
	_pointerEnd(e) {
		if (this._pointers.delete(e.pointerId)) {
			if (this._pointers.size === 0) {
				let e = this._gesture?.kind;
				this._gesture = null, this._active = !1, (e === "corner" || e === "none") && this._settle(!0), this._announce();
			} else this._gesture?.kind === "pinch" && (this._gesture = { kind: "none" });
		}
	}
	_wheel(e) {
		let t = this._state;
		if (!t) return;
		e.preventDefault();
		let n = e.deltaMode === 1 || e.deltaX === 0 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 50;
		if (e.ctrlKey || n) this._zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0015)), this._point(e));
		else {
			let n = this._view.scale;
			this._settle(!1), this._set(qd(t.rect, e.deltaX / n, e.deltaY / n, this._turned));
		}
		this._announce();
	}
	_zoom(e, t) {
		this._settle(!1);
		let n = this._state;
		if (!n) return;
		let r = Zd(this._view, n.rect), i = t ?? {
			x: r.x + r.width / 2,
			y: r.y + r.height / 2
		};
		this._set(Qd(r, this._view.scale * e, Xd(this._view, i), i, this._turned));
	}
	_keydown(e) {
		if (e.key === "Tab") {
			this._trapFocus(e);
			return;
		}
		let t = this._state;
		if (!t) return;
		let n = e.composedPath()[0], r = nf[e.key], i = $d(this._turned, e.shiftKey);
		if (n?.classList.contains("frame")) {
			if (r) e.preventDefault(), this._set(qd(t.rect, r[0] * i, r[1] * i, this._turned));
			else if (e.key === "+" || e.key === "=") e.preventDefault(), this._zoom(rf);
			else if (e.key === "-" || e.key === "_") e.preventDefault(), this._zoom(1 / rf);
			else return;
			this._announce();
		} else n?.classList.contains("corner") && r && (e.preventDefault(), this._set(ef(t.rect, n.dataset.corner, r[0] * i, r[1] * i, this._turned, Pd(t.aspect))), this._announce());
	}
	_trapFocus(e) {
		let t = [...this.renderRoot.querySelectorAll("button:not([disabled])")], n = t[0], r = t.at(-1), i = this.renderRoot.activeElement;
		e.shiftKey && (i === n || !i) ? (e.preventDefault(), r?.focus()) : e.shiftKey || i !== r && i || (e.preventDefault(), n?.focus());
	}
	_aspect(e) {
		let t = this._state;
		t && (this._state = Gd(t, e, this._size), this._settle(!0), this._announce());
	}
	_rotate() {
		let e = this._state;
		e && (this._state = Kd(e, this._size), this._settle(!1), clearTimeout(this._announceTimer), this._live = this.l.t("photo_crop.live_rotated", { degrees: this._state.rotation * 90 }));
	}
	_reset() {
		this._state && (this._state = Rd(this._size), this._settle(!0), this._announce());
	}
	_close(e) {
		let t = e === "crop-apply" ? { crop: this._result().crop } : void 0, n = this.renderRoot.querySelector("dialog");
		n?.open && (this._closing = !0, n.close()), this.dispatchEvent(new CustomEvent(e, {
			detail: t,
			bubbles: !0,
			composed: !0
		}));
	}
	render() {
		let e = this.l, t = this._state, n = this._result(), r = t ? Zd(this._view, t.rect) : null, i = (e) => r ? `left: ${e[1] === "e" ? r.x + r.width : r.x}px; top: ${e[0] === "s" ? r.y + r.height : r.y}px;` : "", a = e.t("photo_crop.size", {
			width: n.width,
			height: n.height
		});
		return D`<dialog aria-labelledby="crop-title" @cancel=${(e) => {
			e.preventDefault(), this._close("crop-cancel");
		}} @close=${() => {
			this._closing ? this._closing = !1 : this.isConnected && this._close("crop-cancel");
		}} @keydown=${(e) => this._keydown(e)}>
      <div class="head"><h2 id="crop-title">${e.t("photo_crop.title")}</h2><button type="button" class="text" @click=${() => this._reset()}>${e.t("photo_crop.reset")}</button></div>
      <div class=${this._active ? "stage active" : "stage"} @pointerdown=${(e) => this._pointerDown(e)} @pointermove=${(e) => this._pointerMove(e)}
        @pointerup=${(e) => this._pointerEnd(e)} @pointercancel=${(e) => this._pointerEnd(e)} @wheel=${{
			handleEvent: (e) => this._wheel(e),
			passive: !1
		}}>
        <canvas aria-hidden="true"></canvas>
        ${r ? D`<button type="button" class="frame" style=${`left: ${r.x}px; top: ${r.y}px; width: ${r.width}px; height: ${r.height}px;`}
          aria-label=${e.t("photo_crop.frame", {
			width: n.width,
			height: n.height
		})} aria-describedby="crop-keys"><span class="grid"></span></button>
        ${jd.map((t) => D`<button type="button" class="corner ${t}" data-corner=${t} style=${i(t)} aria-label=${e.t(uf[t])} aria-describedby="crop-corner-keys"><i></i></button>`)}` : O}
      </div>
      <div class="foot">
        <div class="tools">
          <div class="aspects" role="group" aria-label=${e.t("photo_crop.aspect")}>${Ad.map((n) => D`<button type="button" class="chip" aria-pressed=${t?.aspect === n ? "true" : "false"}
            aria-label=${e.t(lf[n])} @click=${() => this._aspect(n)}>${n === "free" ? e.t("photo_crop.free") : n}</button>`)}</div>
          <span class="sep" aria-hidden="true"></span>
          <button type="button" class="icon" aria-label=${e.t("photo_crop.rotate")} title=${e.t("photo_crop.rotate")} @click=${() => this._rotate()}><ha-icon aria-hidden="true" icon="mdi:rotate-right"></ha-icon></button>
        </div>
        <p class="hint">${e.t(this.touch ? "photo_crop.hint_touch" : "photo_crop.hint_mouse")}</p>
        <div class="actions"><button type="button" class="text" @click=${() => this._close("crop-cancel")}>${e.t("common.cancel")}</button>
          <span class="result"><span>${e.t(n.whole ? "photo_crop.result_whole" : "photo_crop.result")}</span><span>${a}</span></span>
          <button type="button" class="apply" @click=${() => this._close("crop-apply")}>${e.t("photo_crop.apply")}</button></div>
      </div>
      <p class="sr-only" id="crop-keys">${e.t("photo_crop.keys")}</p>
      <p class="sr-only" id="crop-corner-keys">${e.t("photo_crop.corner_keys")}</p>
      <p class="sr-only" aria-live="polite">${this._live}</p>
    </dialog>`;
	}
};
tf = df, tf.styles = [qa, d`
    :host { display: contents; }
    dialog { --ed-bg: #0f110e; --ed-panel: #181b16; --ed-fg: #f2f4ef; --ed-muted: #aab2a3; --ed-chip: #262a22; --ed-line: rgba(255, 255, 255, .18);
      --ed-chip-on: #d8eefa; --ed-chip-on-fg: #0b3a52; --ed-accent: #4fb3e8; --ed-accent-fg: #04202e; --ed-shade: rgba(0, 0, 0, .58);
      position: fixed; inset: 0; box-sizing: border-box; width: 100%; height: 100%; max-width: 100%; max-height: 100%; margin: 0; padding: 0; border: 0;
      background: var(--ed-bg); color: var(--ed-fg); overflow: hidden; touch-action: none; overscroll-behavior: contain; font: inherit; }
    dialog[open] { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr) auto; animation: sp-crop-in .22s ease-out; }
    dialog::backdrop { background: rgba(0, 0, 0, .62); }
    dialog *, dialog *::before, dialog *::after { box-sizing: border-box; }
    button { font: inherit; color: inherit; }
    button:focus-visible { outline: 3px solid var(--ed-accent); outline-offset: 2px; }
    ha-icon { --mdc-icon-size: 22px; }
    /* Head and foot keep a 16 px edge, beyond the safe area. */
    .head { display: flex; align-items: center; gap: 8px; min-height: 56px; padding: calc(6px + env(safe-area-inset-top, 0px)) calc(16px + env(safe-area-inset-right, 0px)) 6px calc(16px + env(safe-area-inset-left, 0px)); }
    h2 { margin: 0; flex: 1; min-width: 0; font-size: 18px; font-weight: 500; }
    .text { min-height: 44px; padding: 0 14px; border-radius: 22px; border: 0; background: transparent; font-weight: 500; cursor: pointer; }
    .text:hover { background: rgba(255, 255, 255, .08); }
    .stage { position: relative; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; cursor: grab; min-height: 0;
      margin: 0 env(safe-area-inset-right, 0px) 0 env(safe-area-inset-left, 0px); }
    .stage.active, .stage.active .frame { cursor: grabbing; }
    canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
    .frame { position: absolute; padding: 0; border: 0; background: transparent; border-radius: 0; cursor: grab;
      box-shadow: 0 0 0 200vmax var(--ed-shade); outline: 1.5px solid rgba(255, 255, 255, .95); outline-offset: 0; }
    .frame:focus-visible { outline: 3px solid var(--ed-accent); outline-offset: 0; }
    .grid { position: absolute; inset: 0; opacity: 0; transition: opacity .2s ease; pointer-events: none;
      background:
        linear-gradient(to right, transparent calc(33.333% - .5px), rgba(255, 255, 255, .55) calc(33.333% - .5px), rgba(255, 255, 255, .55) calc(33.333% + .5px), transparent calc(33.333% + .5px), transparent calc(66.666% - .5px), rgba(255, 255, 255, .55) calc(66.666% - .5px), rgba(255, 255, 255, .55) calc(66.666% + .5px), transparent calc(66.666% + .5px)),
        linear-gradient(to bottom, transparent calc(33.333% - .5px), rgba(255, 255, 255, .55) calc(33.333% - .5px), rgba(255, 255, 255, .55) calc(33.333% + .5px), transparent calc(33.333% + .5px), transparent calc(66.666% - .5px), rgba(255, 255, 255, .55) calc(66.666% - .5px), rgba(255, 255, 255, .55) calc(66.666% + .5px), transparent calc(66.666% + .5px)); }
    .stage.active .grid, .frame:focus-visible .grid { opacity: 1; }
    .corner { position: absolute; width: 44px; height: 44px; margin: -22px 0 0 -22px; padding: 0; border: 0; border-radius: 50%; background: transparent; z-index: 2; }
    .corner.nw, .corner.se { cursor: nwse-resize; }
    .corner.ne, .corner.sw { cursor: nesw-resize; }
    .corner i { position: absolute; width: 20px; height: 20px; border: 0 solid #fff; filter: drop-shadow(0 0 1px rgba(0, 0, 0, .6)); }
    .corner.nw i { left: 19px; top: 19px; border-width: 4px 0 0 4px; }
    .corner.ne i { right: 19px; top: 19px; border-width: 4px 4px 0 0; }
    .corner.sw i { left: 19px; bottom: 19px; border-width: 0 0 4px 4px; }
    .corner.se i { right: 19px; bottom: 19px; border-width: 0 4px 4px 0; }
    .corner:focus-visible { outline: 3px solid var(--ed-accent); outline-offset: -4px; }
    .foot { display: grid; gap: 10px; align-content: end; background: var(--ed-panel);
      padding: 10px calc(16px + env(safe-area-inset-right, 0px)) calc(10px + env(safe-area-inset-bottom, 0px)) calc(16px + env(safe-area-inset-left, 0px)); }
    .tools, .aspects { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 8px; }
    .chip { min-height: 44px; min-width: 52px; padding: 0 12px; border-radius: 22px; border: 1px solid var(--ed-line); background: var(--ed-chip); font-weight: 500; cursor: pointer; font-variant-numeric: tabular-nums; }
    .chip[aria-pressed="true"] { background: var(--ed-chip-on); color: var(--ed-chip-on-fg); border-color: transparent; }
    .icon { display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border-radius: 50%; border: 1px solid var(--ed-line); background: var(--ed-chip); cursor: pointer; }
    .sep { width: 1px; height: 28px; margin: 0 2px; background: var(--ed-line); }
    .hint { margin: 0; text-align: center; color: var(--ed-muted); font-size: 12.5px; }
    .actions { display: flex; align-items: center; gap: 12px; }
    .result { flex: 1; min-width: 0; display: grid; text-align: center; line-height: 1.35; color: var(--ed-muted); font-size: 12.5px; font-variant-numeric: tabular-nums; }
    .result span { white-space: nowrap; }
    .apply { min-height: 44px; padding: 0 20px; border-radius: 22px; border: 0; background: var(--ed-accent); color: var(--ed-accent-fg); font-weight: 700; cursor: pointer; }
    .apply:focus-visible { outline-color: #fff; outline-offset: 3px; }
    /* A phone held sideways: the photo on the left, the controls in a column on the right. */
    @media (orientation: landscape) and (max-height: 520px) {
      dialog[open] { grid-template-columns: minmax(0, 1fr) 248px; grid-template-rows: auto minmax(0, 1fr); }
      .stage { grid-column: 1; grid-row: 1 / span 2; margin-right: 0; }
      .head { grid-column: 2; grid-row: 1; min-height: 48px; background: var(--ed-panel); padding-left: 16px; }
      h2 { font-size: 16px; }
      .text { padding: 0 10px; }
      .foot { grid-column: 2; grid-row: 2; padding-left: 16px; }
      .sep, .hint { display: none; }
      .aspects { gap: 6px; flex-wrap: nowrap; }
      .chip { min-width: 44px; padding: 0 6px; }
      .actions { flex-wrap: wrap; justify-content: space-between; gap: 8px; }
      .result { flex-basis: 100%; order: -1; }
      .apply { padding: 0 14px; }
    }
    @media (min-width: 861px) and (min-height: 521px) {
      dialog { width: min(980px, calc(100% - 64px)); height: min(780px, calc(100% - 64px)); margin: auto; border-radius: 16px; }
    }
    @keyframes sp-crop-in { from { opacity: 0; transform: scale(.97); } }
    @media (prefers-reduced-motion: reduce) { dialog[open] { animation: none; } .grid { transition: none; } }
  `], G([A({ attribute: !1 })], df.prototype, "l", void 0), G([A({ attribute: !1 })], df.prototype, "work", void 0), G([A({ attribute: !1 })], df.prototype, "crop", void 0), G([A({ type: Boolean })], df.prototype, "touch", void 0), G([j()], df.prototype, "_state", void 0), G([j()], df.prototype, "_view", void 0), G([j()], df.prototype, "_active", void 0), G([j()], df.prototype, "_live", void 0), customElements.get("sp-photo-crop") || customElements.define("sp-photo-crop", df);
// src/ha-elements.ts
function Y(e, t = customElements) {
	return t.get(e) !== void 0;
}
// src/views/care-plan.ts
function ff(e) {
	let { l: t, plant: n } = e, r = n.care_tasks ?? [], i = r.length >= 20;
	return D`<section class="sp-card care-plan" aria-labelledby="care-plan-heading">
    <div class="card-h"><h3 id="care-plan-heading" tabindex="-1">${t.t("care_plan.heading")}</h3>
      <span class="row care-plan-actions">${r.length ? D`<button type="button" class="btn text sm" ?disabled=${e.disabled || i} title=${i ? t.t("care_plan.full") : ""} @click=${e.onAdd}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${t.t("care_plan.add_task")}</button>` : O}
        <ha-dropdown @wa-select=${(t) => {
		t.detail.item.value === "rest" && e.onRest();
	}}>
          <button slot="trigger" type="button" class="icon-btn" ?disabled=${e.disabled} aria-label=${t.t("care_plan.plan_menu")}><ha-icon aria-hidden="true" icon="mdi:dots-vertical"></ha-icon></button>
          <ha-dropdown-item value="rest" ?disabled=${e.disabled}>${t.t(n.rest_period ? "care_plan.rest_edit" : "care_plan.rest_set")}<ha-icon slot="icon" icon="mdi:weather-night"></ha-icon></ha-dropdown-item>
        </ha-dropdown></span></div>
    ${n.rest_period ? pf(e, n.rest_period) : O}
    ${r.length ? D`<ul class="list task-list" aria-label=${t.t("care_plan.tasks_label")}>${r.map((t) => mf(e, t))}</ul>` : D`<div class="card-b"><div class="empty-box"><span>${t.t("care_plan.empty")}</span>
          <button type="button" class="btn tonal sm" ?disabled=${e.disabled} @click=${e.onAdd}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${t.t("care_plan.add_task")}</button></div></div>`}
  </section>`;
}
function pf(e, t) {
	let { l: n } = e, r = Number(e.today.slice(5, 7)), i = eu(n, t, e.plant.care_tasks ?? [], e.today), a = Hc(n, t.start_month, t.end_month, "short");
	return D`<div class="restline">
    <ha-icon aria-hidden="true" icon="mdi:weather-night"></ha-icon>
    <div class="restline-main"><div class="restline-top"><span class="restline-title">${n.t("care_plan.rest_period")}</span>
        <span class="months" role="img" aria-label=${n.t("care_plan.rest_months_label", { months: Hc(n, t.start_month, t.end_month) })}>${Array.from({ length: 12 }, (e, t) => t + 1).map((e) => D`<i class="${Zl(t, e) ? "on" : ""} ${e === r ? "now" : ""}">${Vc(n, e, "narrow")}</i>`)}</span>
        <span aria-hidden="true">${a}</span></div>
      <div class="restline-text"><b>${i.season}</b> · ${i.tasks}</div></div>
    <button type="button" class="btn text sm" ?disabled=${e.disabled} aria-label=${n.t("care_plan.rest_edit")} @click=${e.onRest}>${n.t("care_plan.edit")}</button>
  </div>`;
}
function mf(e, t) {
	let { l: n } = e, r = zc(n, t), i = e.overview?.care.find((e) => e.task_id === t.id), a = i ? ml(n, i, t.schedule, e.today, {
		lastDoneAt: t.last_done_at,
		timeZone: e.timeZone
	}) : null, o = gl(t, e.timeZone), s = i ? tl(i, t.schedule, Date.now()) : null, c = e.disabled || e.pending.has(t.id), l = [
		[
			"mark_done",
			"care_plan.menu_mark_done",
			"mdi:check-circle-outline"
		],
		...t.schedule.kind === "reading" ? [] : [[
			"skip",
			"care_plan.menu_skip",
			"mdi:skip-next-outline"
		]],
		[
			"edit",
			"care_plan.menu_edit",
			"mdi:pencil-outline"
		],
		[
			"automate",
			"care_plan.menu_automate",
			"mdi:robot-outline"
		],
		[
			"delete",
			"care_plan.menu_delete",
			"mdi:delete-outline"
		]
	];
	return D`<li class="li task">
    <span class="ic tonal" aria-hidden="true"><ha-icon .icon=${jc[t.type]}></ha-icon></span>
    <span class="li-main"><span class="li-title">${r}</span>
      <span class="li-sub">${Wc(n, t.schedule, e.plant.rest_period ?? null, e.states)} · ${o ? n.t("care_plan.last_done", { date: Uc(n, o, e.today) }) : n.t("care_plan.never_done")}${s ? D`<br>${nl(n, s, e.timeZone)}` : O}</span></span>
    <span class="task-side">${a ? D`<span class="cchip tone-${a.tone}"><ha-icon aria-hidden="true" .icon=${a.icon}></ha-icon><span>${a.text}</span></span>` : O}
      ${i?.is_due ? D`<button type="button" class="btn tonal sm" ?disabled=${c} aria-label=${n.t("care_plan.done_label", { name: r })} @click=${() => e.onDone(t)}><ha-icon aria-hidden="true" icon="mdi:check"></ha-icon>${n.t("care_plan.done")}</button>` : O}</span>
    <ha-dropdown class="task-menu" @wa-select=${(n) => e.onAction(t, n.detail.item.value)}>
      <button slot="trigger" type="button" class="icon-btn" ?disabled=${c} aria-label=${n.t("care_plan.task_menu", { name: r })}><ha-icon aria-hidden="true" icon="mdi:dots-vertical"></ha-icon></button>
      ${l.map(([e, t, r]) => D`<ha-dropdown-item value=${e} ?disabled=${c}>${n.t(t)}<ha-icon slot="icon" icon=${r}></ha-icon></ha-dropdown-item>`)}
    </ha-dropdown>
  </li>`;
}
function hf(e, t) {
	return e.t(t.taskId ? "care_plan.edit_title" : "care_plan.add_title");
}
function gf(e) {
	return e.state.step === 1 ? _f(e) : Tf(e);
}
function _f(e) {
	let { l: t, plant: n } = e, r = vl(n.care_tasks ?? []), i = Dl(n), a = ol(n), o = a === null ? null : Cl(n, e.states, t), s = n.species?.snapshot.latin_name ?? n.species?.snapshot.common_name ?? "";
	return D`<p class="muted">${t.t("care_plan.add_intro")}</p>
    ${i.length || o ? D`<section class="suggestions" aria-labelledby="suggestions-heading">
      <h4 id="suggestions-heading"><ha-icon aria-hidden="true" icon="mdi:auto-fix"></ha-icon><span>${t.t("care_plan.suggestions_for")} <i>${s}</i></span></h4>
      ${i.map(({ type: n, text: i }) => {
		let a = t.t(`care_task_type.${n}`), o = i.length > vf, s = e.state.expanded === n;
		return D`<div class="suggestion">
          <div class="suggestion-main"><span class="suggestion-source"><ha-icon aria-hidden="true" icon="mdi:book-open-variant"></ha-icon>${t.t("care_plan.suggestion_source", { topic: t.t(n === "fertilize" ? "care_plan.note_fertilization" : "care_plan.note_pruning") })}</span>
            <q class=${o && !s ? "clamped" : ""} id="suggestion-${n}">${i}</q>
            ${o ? D`<button type="button" class="linkbtn" aria-expanded=${s ? "true" : "false"} aria-controls="suggestion-${n}" @click=${() => e.onExpand(s ? null : n)}>${t.t(s ? "care_plan.show_less" : "care_plan.show_more")}</button>` : O}</div>
          ${r.has(n) ? D`<span class="small muted">${t.t("care_plan.preset_exists")}</span>` : D`<button type="button" class="btn tonal sm" ?disabled=${e.busy} @click=${() => e.onSuggestion(n, i)}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${t.t("care_plan.suggestion_add", { name: a })}</button>`}
        </div>`;
	})}
      ${o && a !== null ? D`<div class="suggestion">
          <div class="suggestion-main"><span class="suggestion-source"><ha-icon aria-hidden="true" icon="mdi:book-open-variant"></ha-icon>${t.t("care_plan.suggestion_source", { topic: t.t("care_plan.note_min_temperature") })}</span>
            <span class="suggestion-value">${t.t("care_plan.grows_above", { value: qc(t, a, "°C") })}</span></div>
          ${r.has("winter_protection") ? D`<span class="small muted">${t.t("care_plan.preset_exists")}</span>` : D`<button type="button" class="btn tonal sm" ?disabled=${e.busy} @click=${() => e.onDraft(o)}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${t.t("care_plan.suggestion_add_winter")}</button>`}
        </div>` : O}</section>
      <span class="field-label">${t.t("care_plan.from_scratch")}</span>` : O}
    <div class="presets" role="list">${Ac.map((i) => {
		let a = r.has(i), o = !a && i === "winter_protection" && Sl(n, e.states, t), s = a ? t.t("care_plan.preset_exists") : i === "custom" ? t.t("care_plan.preset_custom") : i === "winter_protection" ? t.t("care_plan.preset_winter") : Wc(t, Cf(xl(i)), n.rest_period ?? null);
		return D`<div role="listitem"><button type="button" class="preset" ?disabled=${a || e.busy} @click=${() => e.onPreset(i)}>
        <span class="ic tonal" aria-hidden="true"><ha-icon .icon=${jc[i]}></ha-icon></span>
        <span class="preset-text"><span class="preset-name">${t.t(`care_task_type.${i}`)}</span><span class="preset-d">${s}</span>
          ${o ? D`<span class="preset-hint">${t.t("care_plan.preset_winter_needs_source")}</span>` : O}</span></button></div>`;
	})}</div>
    <div class="actions dialog-actions"><span class="spacer"></span><button type="button" @click=${e.onCancel}>${t.t("common.cancel")}</button></div>`;
}
var vf = 160;
function yf(t, r) {
	let { l: i, plant: a, state: o } = t, s = o.draft, c = o.errors, l = t.states, u = cl(a);
	s.role && Kc(s.role) && !u.includes(s.role) && u.push(s.role);
	let d = Nl(s) ? s.forecast : null, f = !s.role && !d && (!!s.entityId || !!o.otherSensor), p = s.role ? `role:${s.role}` : d ? `forecast:${d}` : f ? "other" : "", m = Zc(i, l), h = m.length > 0 || !!d, g = $c(s, l), _ = s.forecastHours, v = (e) => {
		let n = i.t(`care_plan.forecast_row_${e}`, { window: Yc(i, _) }), r = s.weatherEntityId ? el(a, t.overview, o.taskId, {
			entity_id: s.weatherEntityId,
			reading: e,
			hours: _
		}) : null;
		return r ? i.t("care_plan.reading_role_value", {
			role: n,
			value: qc(i, r.value, r.unit)
		}) : n;
	}, y = m.some((e) => e.entity_id === s.weatherEntityId), b = m.length === 1 && (y || !d) ? i.t("care_plan.reading_group_forecast_entity", { name: Jc(i, { entity_id: m[0].entity_id }, l) }) : i.t("care_plan.reading_group_forecast"), x = (e, n) => {
		n && (t.onEditor({ otherSensor: !1 }), t.onChange(ul(s, { forecast: {
			entity_id: n,
			reading: e,
			hours: _
		} }, Qc(n, l), a)));
	}, S = (e) => {
		let n = t.overview?.roles[e]?.value;
		return typeof n == "number" ? i.t("care_plan.reading_role_value", {
			role: F(i, e),
			value: qc(i, n, Nc[e])
		}) : F(i, e);
	}, C = (e) => {
		if (e === "other") {
			t.onEditor({ otherSensor: !0 }), t.onChange(ul(s, null, null, a));
			return;
		}
		if (e === "forecast:low" || e === "forecast:high") {
			let t = s.weatherEntityId && m.some((e) => e.entity_id === s.weatherEntityId) ? s.weatherEntityId : null;
			x(e === "forecast:low" ? "low" : "high", t ?? m[0]?.entity_id ?? s.weatherEntityId);
			return;
		}
		let n = e.slice(5);
		Kc(n) && (t.onEditor({ otherSensor: !1 }), t.onChange(ul(s, { role: n }, Nc[n], a)));
	}, w = (e) => {
		e && t.onChange(ul(s, { entity_id: e }, dl({ entity_id: e }, l), a));
	}, T = s.readingUnit ?? "", E = sl(a, s, l), ee = jl(s.value);
	return D`<label>${i.t("care_plan.reading")}<select aria-invalid=${c.source ? "true" : "false"} aria-describedby=${c.source ? "task-source-error" : O} @change=${(e) => C(e.target.value)}>
      <option value="" disabled ?selected=${p === ""}>${i.t("care_plan.reading_choose")}</option>
      ${u.length ? D`<optgroup label=${i.t("care_plan.reading_group_plant")}>${u.map((e) => D`<option value="role:${e}" ?selected=${p === `role:${e}`}>${S(e)}</option>`)}</optgroup>` : O}
      <optgroup label=${i.t("care_plan.reading_group_other")}><option value="other" ?selected=${p === "other"}>${i.t("care_plan.reading_other")}</option></optgroup>
      ${h ? D`<optgroup label=${b}>${["low", "high"].map((e) => D`<option value="forecast:${e}" ?selected=${p === `forecast:${e}`}>${v(e)}</option>`)}</optgroup>` : O}</select></label>
    ${f ? xf(t, w) : O}
    ${d && (m.length > 1 || !y) ? bf(t, m, g, (e) => x(d, e)) : O}
    ${c.source === "care_plan.error_weather_missing" ? O : wf("task-source-error", r("source"))}
    <div class="grid2">
      <label>${i.t("care_plan.due_when")}<select @change=${(e) => t.onChange({ condition: e.target.value === "above" ? "above" : "below" })}>
        <option value="below" ?selected=${s.condition === "below"}>${i.t("care_plan.below")}</option>
        <option value="above" ?selected=${s.condition === "above"}>${i.t("care_plan.above")}</option></select></label>
      <label>${i.t("care_plan.value")}<span class="suffix-field"><input type="text" inputmode="decimal" required .value=${n(i, s.value, T)} placeholder=${i.t("care_plan.value_placeholder")}
          aria-invalid=${c.value ? "true" : "false"} aria-describedby=${c.value ? "task-value-error" : O}
          @input=${(e) => t.onChange({ value: kf(i, T, e.target.value) })}>${T ? D`<span class="suffix">${e(i, T)}</span>` : O}</span></label></div>
    ${wf("task-value-error", r("value"))}
    ${E === null ? O : ee === E ? D`<div class="note-hint small"><ha-icon aria-hidden="true" icon="mdi:book-open-variant"></ha-icon><span>${i.t("care_plan.min_temp_applied")}</span></div>` : D`<div class="note-hint small"><ha-icon aria-hidden="true" icon="mdi:book-open-variant"></ha-icon><span>${i.t("care_plan.min_temp_hint", { value: qc(i, E, s.readingUnit ?? "°C") })}</span>
          <button type="button" class="btn text sm" ?disabled=${t.busy} aria-label=${i.t("care_plan.min_temp_use_label", { value: qc(i, E, s.readingUnit ?? "°C") })} @click=${() => t.onChange({ value: String(E) })}>${i.t("care_plan.min_temp_use")}</button></div>`}`;
}
function bf(e, t, n, r) {
	let { l: i } = e, a = e.state.draft, o = e.states, s = a.weatherEntityId, c = !!s && t.some((e) => e.entity_id === s);
	return D`<label>${i.t("care_plan.weather_entity")}<select aria-invalid=${n ? "true" : "false"} aria-describedby=${n ? "task-weather-error" : O} @change=${(e) => r(e.target.value)}>
      ${s && !c ? D`<option value="" disabled selected>${n ? s : Jc(i, { entity_id: s }, o)}</option>` : O}
      ${t.map((e) => D`<option value=${e.entity_id} ?selected=${e.entity_id === s}>${Jc(i, { entity_id: e.entity_id }, o)}</option>`)}</select></label>
    ${n ? wf("task-weather-error", i.t("care_plan.error_weather_missing")) : O}`;
}
function xf(e, t) {
	let { l: n } = e, r = e.state.draft, i = e.states, a = r.entityId ? D`<span class="small muted chosen-sensor">${Jc(n, { entity_id: r.entityId }, i)} · <code>${r.entityId}</code></span>` : O;
	if (Y("ha-entity-picker") && e.hass) return D`<ha-entity-picker .hass=${e.hass} .label=${n.t("care_plan.reading_sensor")} .placeholder=${n.t("wizard.search_sensors")} .value=${r.entityId ?? ""} .includeDomains=${["sensor"]}
      .entityFilter=${(e) => ll(e)} @value-changed=${(e) => t(e.detail.value ?? "")}></ha-entity-picker>${a}`;
	let o = Object.values(i ?? {}).filter(ll).sort((e, t) => Jc(n, { entity_id: e.entity_id }, i).localeCompare(Jc(n, { entity_id: t.entity_id }, i)));
	return D`<label>${n.t("care_plan.reading_sensor")}<select @change=${(e) => t(e.target.value)}>
    <option value="" disabled ?selected=${!r.entityId}>${o.length ? n.t("care_plan.reading_choose") : n.t("care_plan.reading_no_sensors")}</option>
    ${o.map((e) => D`<option value=${e.entity_id} ?selected=${e.entity_id === r.entityId}>${Jc(n, { entity_id: e.entity_id }, i)}</option>`)}</select></label>`;
}
function Sf(t, r) {
	let { l: i } = t, a = t.state.draft, o = t.state.errors, s = a.readingUnit ?? "", c = (e, t, n) => t ? `${e} ${n}` : e, l = Nl(a);
	return D`<div id="task-more"><div class="grid2">
      ${l ? D`<label>${i.t("care_plan.look_ahead")}<select aria-describedby="task-ahead-hint" @change=${(e) => t.onChange({ forecastHours: Number(e.target.value) })}>
          ${Fc.map((e) => D`<option value=${e} ?selected=${a.forecastHours === e}>${i.t(`care_plan.look_ahead_${e}`)}</option>`)}</select></label>` : D`<label>${i.t("care_plan.for_hours")}<span class="suffix-field"><input type="number" inputmode="decimal" min="0" max=${72} step="any" .value=${a.forHours}
          aria-invalid=${o.forHours ? "true" : "false"} aria-describedby=${c("task-for-hint", !!o.forHours, "task-for-error")}
          @input=${(e) => t.onChange({ forHours: e.target.value })}><span class="suffix">${i.t("care_plan.hours")}</span></span></label>`}
      <label>${i.t(a.condition === "below" ? "care_plan.reset_after_above" : "care_plan.reset_after_below")}<span class="suffix-field"><input type="text" inputmode="decimal" .value=${n(i, a.resetValue, s)} placeholder=${n(i, a.value.trim(), s)}
          aria-invalid=${o.resetValue ? "true" : "false"} aria-describedby=${c("task-reset-hint", !!o.resetValue, "task-reset-error")}
          @input=${(e) => t.onChange({ resetValue: kf(i, s, e.target.value) })}>${s ? D`<span class="suffix">${e(i, s)}</span>` : O}</span></label></div>
    ${l ? O : wf("task-for-error", r("forHours"))}${wf("task-reset-error", r("resetValue"))}
    ${l ? D`<span class="small muted" id="task-ahead-hint">${i.t("care_plan.look_ahead_hint")}</span>` : D`<span class="small muted" id="task-for-hint">${i.t("care_plan.for_hours_hint")}</span>`}
    <span class="small muted" id="task-reset-hint">${i.t("care_plan.reset_hint")}</span></div>`;
}
function Cf(e) {
	return e.mode === "yearly" ? {
		kind: "yearly",
		start_month: e.startMonth ?? 1,
		end_month: e.endMonth ?? 1
	} : {
		kind: "interval",
		every: Number(e.every),
		unit: e.unit,
		growing_season_only: e.growingSeasonOnly
	};
}
function wf(e, t) {
	return t ? D`<span class="error-text small" id=${e}>${t}</span>` : O;
}
function Tf(e) {
	let { l: t, plant: n, state: r } = e, i = r.draft, a = r.errors, o = (e) => {
		let n = a[e];
		return n ? t.t(n) : void 0;
	}, s = t.t(`care_task_type.${i.type}`), c = i.type === "custom", l = n.rest_period ?? null, u = i.startMonth !== null && i.endMonth !== null ? new Set(Bc(i.startMonth, i.endMonth)) : /* @__PURE__ */ new Set(), d = (e) => e.target.value, f = El(n, i.type), p = i.mode === "reading", m = r.moreOpen || !!a.lastDone || !!a.forHours || !!a.resetValue;
	return D`${r.error ? D`<p class="error" role="alert">${r.error}</p>` : O}
    <div class="task-summary"><ha-icon aria-hidden="true" .icon=${jc[i.type]}></ha-icon>
      <span><span class="summary-name">${i.name.trim() || s}</span> · ${Hl(t, i, l, e.states)}</span></div>
    <label>${c ? t.t("care_plan.name") : t.t("care_plan.name_optional")}
      <input type="text" maxlength=${ct(60)} .value=${i.name} placeholder=${c ? "" : s} ?required=${c}
        aria-invalid=${a.name ? "true" : "false"} aria-describedby=${a.name ? "task-name-error" : O}
        @input=${(t) => e.onChange({ name: d(t) })}></label>
    ${wf("task-name-error", o("name"))}
    <div class="field-group"><span class="field-label" id="task-mode-label">${t.t("care_plan.when_due")}</span>
      <div class="seg" role="group" aria-labelledby="task-mode-label">
        <button type="button" aria-pressed=${i.mode === "interval" ? "true" : "false"} @click=${() => e.onChange({ mode: "interval" })}>${t.t("care_plan.mode_interval")}</button>
        <button type="button" aria-pressed=${i.mode === "yearly" ? "true" : "false"} @click=${() => e.onChange({ mode: "yearly" })}>${t.t("care_plan.mode_yearly")}</button>
        <button type="button" aria-pressed=${p ? "true" : "false"} @click=${() => e.onChange({ mode: "reading" })}>${t.t("care_plan.mode_reading")}</button></div></div>
    ${p ? yf(e, o) : i.mode === "interval" ? D`<div class="grid2">
        <label>${t.t("care_plan.every")}<input type="number" inputmode="numeric" min="1" max="999" step="1" .value=${i.every}
          aria-invalid=${a.every ? "true" : "false"} aria-describedby=${a.every ? "task-every-error" : O}
          @input=${(t) => e.onChange({ every: d(t) })}></label>
        <label>${t.t("care_plan.unit")}<select .value=${i.unit} @change=${(t) => e.onChange({ unit: t.target.value })}>
          ${Ic.map((e) => D`<option value=${e} ?selected=${e === i.unit}>${t.t(`care_plan.unit_${e}`)}</option>`)}</select></label></div>
      ${wf("task-every-error", o("every"))}
      ${l ? D`<div><label class="check"><input type="checkbox" aria-describedby="task-growing-hint" .checked=${i.growingSeasonOnly} @change=${(t) => e.onChange({ growingSeasonOnly: t.target.checked })}>
        <span>${t.t("care_plan.growing_only")}</span></label>
        <span class="small muted growing-hint" id="task-growing-hint">${t.t("care_plan.growing_only_hint", { months: Hc(t, l.start_month, l.end_month) })}</span></div>` : O}` : D`<div class="field-group"><span class="field-label" id="task-months-label">${t.t("care_plan.months")}</span>
        <div class="monthpick" role="group" aria-labelledby="task-months-label" aria-describedby=${a.months ? "task-months-error task-months-hint" : "task-months-hint"}>
          ${Array.from({ length: 12 }, (e, t) => t + 1).map((n) => D`<button type="button" aria-pressed=${u.has(n) ? "true" : "false"} aria-description=${Vc(t, n)} @click=${() => e.onMonth(n)}>${Vc(t, n, "short")}</button>`)}</div>
        <span class="small muted" id="task-months-hint">${t.t("care_plan.months_hint")}</span>
        ${wf("task-months-error", o("months"))}</div>`}
    <label>${t.t("care_plan.instructions")}<textarea rows=${i.instructions.length > vf ? 6 : 3} maxlength=${ct(Lc)} .value=${i.instructions} placeholder=${t.t("care_plan.instructions_placeholder")}
      aria-invalid=${a.instructions ? "true" : "false"} aria-describedby=${a.instructions ? "task-instructions-error" : O}
      @input=${(t) => e.onChange({ instructions: t.target.value })}></textarea></label>
    ${wf("task-instructions-error", o("instructions"))}
    ${f && !i.instructions.trim() ? D`<div class="note-hint small"><ha-icon aria-hidden="true" icon="mdi:book-open-variant"></ha-icon><span>${t.t("care_plan.note_hint")}</span>
        <button type="button" class="btn text sm" ?disabled=${e.busy} @click=${() => e.onChange({ instructions: f })}>${t.t("care_plan.note_use")}</button></div>` : f && i.instructions === f ? D`<div class="note-hint small"><ha-icon aria-hidden="true" icon="mdi:book-open-variant"></ha-icon><span>${t.t("care_plan.note_applied")}</span></div>` : O}
    <div class="more-options">
      <button type="button" class="btn text sm" aria-expanded=${m ? "true" : "false"} aria-controls="task-more" @click=${e.onToggleMore}>
        <ha-icon aria-hidden="true" icon=${m ? "mdi:chevron-up" : "mdi:chevron-down"}></ha-icon>${t.t("care_plan.more_options")}${p && !m ? D`<span class="more-hint">&nbsp;· ${t.t(Nl(i) ? "care_plan.more_options_forecast" : "care_plan.more_options_reading")}</span>` : O}</button>
      ${m && p ? Sf(e, o) : m ? D`<div id="task-more"><label>${t.t("care_plan.last_done_field")}
        <input type="date" max=${e.today} .value=${i.lastDone} aria-invalid=${a.lastDone ? "true" : "false"} aria-describedby="task-last-done-hint${a.lastDone ? " task-last-done-error" : ""}"
          @input=${(t) => e.onChange({ lastDone: d(t) })}></label>
        <span class="small muted" id="task-last-done-hint">${t.t("care_plan.last_done_hint")}</span>${wf("task-last-done-error", o("lastDone"))}</div>` : O}
    </div>
    <div class="actions dialog-actions">
      ${r.taskId ? D`<button type="button" class="danger-text" ?disabled=${e.busy} @click=${e.onDelete}>${t.t("care_plan.delete")}</button><span class="spacer"></span>` : D`<button type="button" ?disabled=${e.busy} @click=${e.onBack}>${t.t("care_plan.back")}</button><span class="spacer"></span>`}
      <button type="button" ?disabled=${e.busy} @click=${e.onCancel}>${t.t("common.cancel")}</button>
      <button type="button" class="primary" ?disabled=${e.busy || $c(i, e.states)} @click=${e.onSave}>${t.t(r.taskId ? "care_plan.save" : "care_plan.add_task")}</button></div>`;
}
function Ef(e) {
	let { l: t, plant: n, draft: r } = e, i = (n.care_tasks ?? []).filter((e) => e.schedule.kind === "interval"), a = r.startMonth !== null && r.endMonth !== null ? new Set(Bc(r.startMonth, r.endMonth)) : /* @__PURE__ */ new Set();
	return D`<p class="muted">${t.t("care_plan.rest_intro")}</p>
    <div class="field-group"><span class="field-label" id="rest-months-label">${t.t("care_plan.rest_months")}</span>
      <div class="monthpick" role="group" aria-labelledby="rest-months-label" aria-describedby=${e.error ? "rest-error rest-months-hint" : "rest-months-hint"}>
        ${Array.from({ length: 12 }, (e, t) => t + 1).map((n) => D`<button type="button" aria-pressed=${a.has(n) ? "true" : "false"} aria-description=${Vc(t, n)} @click=${() => e.onMonth(n)}>${Vc(t, n, "short")}</button>`)}</div>
      <span class="small muted" id="rest-months-hint">${t.t("care_plan.months_hint")}</span>
      ${e.error ? D`<span class="error-text small" id="rest-error">${e.error}</span>` : O}</div>
    <fieldset class="rest-tasks"><legend class="field-label">${t.t("care_plan.rest_off_heading")}</legend>
      ${i.length ? i.map((n) => D`<div><label class="check"><input type="checkbox" .checked=${r.off.has(n.id)} aria-describedby="rest-task-${n.id}"
          @change=${(t) => e.onToggle(n.id, t.target.checked)}><span>${zc(t, n)}</span></label>
          <span class="small muted growing-hint" id="rest-task-${n.id}">${Wc(t, n.schedule, null)}</span></div>`) : D`<p class="small muted">${t.t("care_plan.rest_no_repeating")}</p>`}</fieldset>
    <div class="actions dialog-actions">
      ${n.rest_period ? D`<button type="button" class="danger-text" ?disabled=${e.busy} @click=${e.onRemove}>${t.t("care_plan.rest_remove")}</button>` : O}<span class="spacer"></span>
      <button type="button" ?disabled=${e.busy} @click=${e.onCancel}>${t.t("common.cancel")}</button>
      <button type="button" class="primary" ?disabled=${e.busy} @click=${e.onSave}>${t.t("care_plan.save")}</button></div>`;
}
function Df(e) {
	let { l: t } = e;
	return D`<p class="muted">${t.t("care_plan.automate_intro")}</p>
    <ul class="list automate-list">${e.rows.map((n) => D`<li class="li"><span class="ic tonal" aria-hidden="true"><ha-icon .icon=${n.icon}></ha-icon></span>
      <span class="li-main"><span class="li-title">${n.entityId ? D`<code>${n.entityId}</code>` : t.t("care_plan.automate_missing")}</span>
        <span class="li-sub">${n.description}${n.note ? D`<br>${n.note}` : O}</span></span>
      ${n.entityId ? D`<button type="button" class="icon-btn" aria-label=${t.t("care_plan.copy", { entity: n.entityId })} @click=${() => e.onCopy(n.entityId)}><ha-icon aria-hidden="true" icon="mdi:content-copy"></ha-icon></button>` : D`<span></span>`}</li>`)}</ul>
    <p class="small automate-hint"><ha-icon aria-hidden="true" icon="mdi:lightbulb-outline"></ha-icon><span>${t.t("care_plan.automate_action_before")}<code>smart_plants.log_care</code>${t.t("care_plan.automate_action_after")}</span></p>
    <div class="actions dialog-actions"><span class="spacer"></span><button type="button" @click=${e.onClose}>${t.t("care_plan.close")}</button>
      <button type="button" class="primary" @click=${e.onOpenEditor}>${t.t("care_plan.open_automation_editor")}</button></div>`;
}
var Of = d`
  .care-plan .task { grid-template-columns: 40px minmax(0, 1fr) auto 40px; }
  .care-plan .task-side { display: flex; align-items: center; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
  .cchip { display: inline-flex; align-items: center; gap: 4px; min-height: 26px; padding: 2px 10px 2px 7px; border-radius: 13px; font-size: 13px; font-weight: 500; line-height: 1.3; max-width: 100%; }
  .cchip ha-icon { --mdc-icon-size: 16px; }
  .cchip.tone-care { background: color-mix(in srgb, var(--sp-care) 15%, transparent); color: color-mix(in srgb, var(--sp-care) 55%, var(--sp-text)); }
  .cchip.tone-overdue { background: color-mix(in srgb, var(--sp-error) 15%, transparent); color: color-mix(in srgb, var(--sp-error) 55%, var(--sp-text)); }
  .cchip.tone-later, .cchip.tone-resting { background: color-mix(in srgb, var(--sp-text) 7%, transparent); color: color-mix(in srgb, var(--sp-text-secondary) 55%, var(--sp-text)); }
  .cchip.tone-done { background: color-mix(in srgb, var(--sp-success) 15%, transparent); color: color-mix(in srgb, var(--sp-success) 55%, var(--sp-text)); }
  .care-note { display: flex; align-items: center; gap: 6px; }
  .care-plan-actions { gap: 0; }
  .restline { display: grid; grid-template-columns: 20px minmax(0, 1fr) auto; gap: 4px 10px; align-items: start; padding: 0 8px 12px 16px; font-size: 13px; color: var(--sp-text-secondary); }
  .restline > ha-icon { --mdc-icon-size: 18px; margin-top: 2px; }
  .restline-top { display: flex; align-items: center; gap: 4px 10px; flex-wrap: wrap; }
  .restline-title, .restline-text b { font-weight: 500; color: var(--sp-text); }
  .restline-text { margin-top: 4px; }
  .months { display: inline-flex; gap: 2px; }
  .months i { font-style: normal; width: 18px; height: 18px; border-radius: 4px; display: grid; place-items: center; font-size: 10.5px; background: color-mix(in srgb, var(--sp-text) 7%, transparent); color: color-mix(in srgb, var(--sp-text-secondary) 55%, var(--sp-text)); }
  .months i.on { background: color-mix(in srgb, var(--sp-care) 18%, transparent); color: color-mix(in srgb, var(--sp-care) 55%, var(--sp-text)); font-weight: 500; }
  .months i.now { box-shadow: inset 0 0 0 1.5px var(--sp-text-secondary); }
  .pd .care-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .care-kind { display: flex; flex-direction: column; gap: 2px; margin: 8px 0; }
  .care-note ha-icon { --mdc-icon-size: 18px; color: color-mix(in srgb, var(--sp-care) 55%, var(--sp-text)); }

  dialog.care-dialog { width: min(560px, calc(100vw - 32px)); }
  .care-dialog .dialog-body { display: flex; flex-direction: column; gap: 12px; }
  .care-dialog label { margin: 0; }
  .care-dialog textarea { width: 100%; resize: vertical; max-height: 40vh; overflow-y: auto; }
  .care-dialog .suggestions { border: 1px solid var(--divider-color, #e0e0e0); border-radius: 12px; overflow: hidden; padding: 0; margin: 0; }
  .care-dialog .suggestions h4 { display: flex; align-items: center; gap: 8px; margin: 0; padding: 10px 14px; font-size: 13.5px; font-weight: 500; background: color-mix(in srgb, var(--sp-primary) 10%, transparent); color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); }
  .care-dialog .suggestions h4 ha-icon { --mdc-icon-size: 18px; }
  .care-dialog .suggestion { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px 12px; align-items: start; padding: 12px 14px; }
  .care-dialog .suggestion + .suggestion { border-top: 1px solid var(--divider-color, #e0e0e0); }
  .care-dialog .suggestion-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .care-dialog .suggestion-source { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--sp-text-secondary); }
  .care-dialog .suggestion-source ha-icon, .care-dialog .note-hint ha-icon { --mdc-icon-size: 16px; color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); }
  .care-dialog .suggestion q { font-size: 14px; overflow-wrap: anywhere; }
  .care-dialog .suggestion-value { font-size: 14px; font-weight: 500; }
  .care-dialog .suggestion q.clamped { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; overflow: hidden; }
  .care-dialog .linkbtn { align-self: flex-start; padding: 0; min-height: 24px; border: 0; background: none; color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; text-decoration: underline; }
  .care-dialog .note-hint { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; color: var(--sp-text-secondary); margin-top: -4px; }
  .care-dialog .note-hint .btn { margin-inline-start: -4px; }
  .care-dialog .dialog-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 8px; }
  .care-dialog .dialog-actions .spacer { flex: 1; }
  .care-dialog .error-text { display: block; color: color-mix(in srgb, var(--sp-error) 75%, var(--sp-text)); }
  .care-dialog .danger-text { color: color-mix(in srgb, var(--sp-error) 60%, var(--sp-text)); }
  .care-dialog .presets { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .care-dialog button.preset { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 12px; align-items: center; width: 100%; height: 100%; text-align: start; padding: 10px 12px; border-radius: 12px; background: var(--ha-card-background, var(--sp-card)); }
  .care-dialog button.preset:disabled { opacity: .6; cursor: default; }
  .care-dialog .preset-text { display: flex; flex-direction: column; min-width: 0; }
  .care-dialog .preset-name { font-weight: 500; }
  .care-dialog .preset-d { font-size: 12.5px; color: var(--sp-text-secondary); }
  .care-dialog .preset-hint { margin-top: 2px; font-size: 12px; color: var(--sp-text-secondary); }
  .care-dialog .task-summary { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 12px; background: color-mix(in srgb, var(--sp-text) 6%, transparent); }
  .care-dialog .summary-name { font-weight: 500; }
  .care-dialog .field-group { display: flex; flex-direction: column; gap: 6px; }
  .care-dialog .field-label { font-size: 14px; }
  .care-dialog .seg { display: flex; }
  .care-dialog .seg button { flex: 1; min-height: 40px; }
  .care-dialog .grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; align-items: start; }
  .care-dialog .monthpick { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 4px; }
  .care-dialog .monthpick button { min-height: 40px; padding: 4px 0; font-size: 12.5px; border-radius: 8px; }
  .care-dialog .monthpick button[aria-pressed="true"], .care-dialog .seg button[aria-pressed="true"] { background: color-mix(in srgb, var(--sp-primary) 14%, transparent); color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); border-color: transparent; font-weight: 500; }
  .care-dialog .check { align-items: flex-start; }
  .care-dialog .growing-hint { display: block; margin-inline-start: 34px; }
  .care-dialog #task-more { display: flex; flex-direction: column; gap: 4px; }
  .care-dialog .more-options .btn { margin-inline-start: -14px; }
  .care-dialog .more-hint { font-weight: 400; color: var(--sp-text-secondary); }
  .care-dialog #task-more .grid2 { margin-bottom: 4px; }
  .care-dialog .suffix-field { position: relative; display: block; }
  .care-dialog .suffix-field input { width: 100%; padding-inline-end: 56px; }
  .care-dialog .suffix-field .suffix { position: absolute; inset-inline-end: 12px; top: 50%; transform: translateY(-50%); color: var(--sp-text-secondary); pointer-events: none; }
  .care-dialog .chosen-sensor { overflow-wrap: anywhere; }
  .care-dialog .rest-tasks { border: 0; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
  .care-dialog .rest-tasks legend { padding: 0; margin-bottom: 6px; }
  .care-dialog .automate-list { border: 1px solid var(--divider-color, #e0e0e0); border-radius: 12px; }
  .care-dialog .automate-hint { display: flex; gap: 8px; align-items: flex-start; }
  @media (max-width: 600px) {
    .care-dialog .presets { grid-template-columns: minmax(0, 1fr); }
    .care-dialog .suggestion { grid-template-columns: minmax(0, 1fr); }
    .care-dialog .monthpick { grid-template-columns: repeat(6, minmax(0, 1fr)); }
    .care-dialog #task-more .grid2 { grid-template-columns: minmax(0, 1fr); }
  }
  @container plant (max-width: 700px) {
    .care-plan .task { grid-template-columns: 40px minmax(0, 1fr) 40px; align-items: start; }
    .care-plan .task-side { grid-column: 2 / -1; grid-row: 2; justify-content: flex-start; }
    .care-plan .task-menu { grid-column: 3; grid-row: 1; }
    .restline { grid-template-columns: 20px minmax(0, 1fr); }
    .restline > .btn { grid-column: 2; justify-self: start; margin-inline-start: -12px; }
  }
`;
function kf(e, t, n) {
	if (t !== "°C" || e.temperatureUnit !== "°F") return n;
	let i = jl(n);
	return i === null ? n : String(Number(Number(r(e, String(i), t)).toFixed(3)));
}
// src/image.ts
var Af = 5242880, jf = 2048, Mf = 41943040, Nf = 64e6, Pf = [
	jf,
	1600,
	1280
], Ff = [
	.85,
	.75,
	.65,
	.55
], If = 262144, Lf = [
	"image/jpeg",
	"image/png",
	"image/webp"
], Rf = ["image/heic", "image/heif"], zf = [
	"heic",
	"heix",
	"mif1",
	"msf1"
], Bf = (e) => Rf.includes(e.type) || (e.type === "" || e.type === "application/octet-stream") && /\.hei[cf]$/i.test(e.name), Vf = (e) => /iPhone|iPad|iPod/.test(e.userAgent) || /Macintosh/.test(e.userAgent) && e.maxTouchPoints > 1, Hf = (e = navigator) => (Vf(e) ? Lf : [
	...Lf,
	...Rf,
	".heic",
	".heif"
]).join(","), Uf = [
	"",
	"application/octet-stream",
	"image/jpg"
];
async function Wf(e, t, n, r) {
	let i = r && Bf(e), a = !i && Uf.includes(e.type);
	if (!i && !a && !Lf.includes(e.type) || e.size === 0 || e.size > t) throw Error(n.t(t > 5242880 ? "image_error.type_or_input_size" : "image_error.type_or_size"));
	let o;
	try {
		o = new Uint8Array(await e.slice(0, 12).arrayBuffer());
	} catch {
		throw Error(n.t("image_error.unreadable"));
	}
	let s = (...e) => e.every((e, t) => o[t] === e), c = (e, t) => String.fromCharCode(...o.subarray(e, t)), l = s(255, 216, 255) ? "image/jpeg" : s(137, 80, 78, 71, 13, 10, 26, 10) ? "image/png" : s(82, 73, 70, 70) && o[8] === 87 && o[9] === 69 && o[10] === 66 && o[11] === 80 ? "image/webp" : c(4, 8) === "ftyp" && zf.includes(c(8, 12)) ? "image/heic" : null, u = i ? "image/heic" : a ? l !== null && Lf.includes(l) ? l : null : e.type;
	if (l === null || l !== u) throw Error(n.t("image_error.signature"));
	return l;
}
async function Gf(e, t) {
	if (![
		"image/jpeg",
		"image/png",
		"image/webp"
	].includes(t)) return null;
	let n;
	try {
		n = new Uint8Array(await e.slice(0, t === "image/jpeg" ? If : 30).arrayBuffer());
	} catch {
		return null;
	}
	let r = new DataView(n.buffer, n.byteOffset, n.byteLength), i = (e) => String.fromCharCode(...n.subarray(e, e + 4)), a = (e, t) => e > 0 && t > 0 ? {
		width: e,
		height: t
	} : null;
	if (t === "image/png") return n.length >= 24 && i(12) === "IHDR" ? a(r.getUint32(16), r.getUint32(20)) : null;
	if (t === "image/webp") {
		if (n.length < 30) return null;
		let e = (e) => r.getUint16(e, !0) + (r.getUint8(e + 2) << 16);
		switch (i(12)) {
			case "VP8 ": return n[23] === 157 && n[24] === 1 && n[25] === 42 ? a(r.getUint16(26, !0) & 16383, r.getUint16(28, !0) & 16383) : null;
			case "VP8L": {
				if (n[20] !== 47) return null;
				let e = r.getUint32(21, !0);
				return a((e & 16383) + 1, (e >>> 14 & 16383) + 1);
			}
			case "VP8X": return a(e(24) + 1, e(27) + 1);
			default: return null;
		}
	}
	let o = 2;
	for (; o + 4 <= n.length;) {
		if (n[o] !== 255) return null;
		let e = n[o + 1];
		if (e === 255) {
			o += 1;
			continue;
		}
		if (e === 1 || e >= 208 && e <= 216) {
			o += 2;
			continue;
		}
		if (e === 217 || e === 218) return null;
		let t = r.getUint16(o + 2);
		if (t < 2) return null;
		if (e >= 192 && e <= 207 && e !== 196 && e !== 200 && e !== 204) return o + 9 <= n.length ? a(r.getUint16(o + 7), r.getUint16(o + 5)) : null;
		o += 2 + t;
	}
	return null;
}
async function Kf(e, t, n = !1) {
	if (typeof createImageBitmap == "function") try {
		let t = await createImageBitmap(e, { imageOrientation: "from-image" });
		return {
			source: t,
			width: t.width,
			height: t.height,
			release: () => t.close()
		};
	} catch {}
	let r = URL.createObjectURL(e);
	try {
		let e = new Image();
		return await new Promise((t, n) => {
			e.onload = () => t(), e.onerror = () => n(/* @__PURE__ */ Error("decode")), e.src = r;
		}), {
			source: e,
			width: e.naturalWidth,
			height: e.naturalHeight,
			release: () => void 0
		};
	} catch {
		throw Error(t.t(n ? "image_error.heic_decode" : "image_error.decode"));
	} finally {
		URL.revokeObjectURL(r);
	}
}
var qf = (e, t) => Number.isInteger(e) && Number.isInteger(t) && e >= 1 && t >= 1;
async function Jf(e, t = V) {
	let n = await Wf(e, Af, t, !1), { width: r, height: i, release: a } = await Kf(e, t);
	if (a(), !qf(r, i) || r > 2048 || i > 2048) throw Error(t.t("image_error.dimensions"));
	return {
		format: n,
		bytes: e.size,
		width: r,
		height: i
	};
}
function Yf(e, t, n) {
	return new Promise((r) => {
		e.toBlob((e) => r(e), t, n);
	});
}
var Xf;
function Zf() {
	if (Xf === void 0) try {
		let e = document.createElement("canvas");
		e.width = 1, e.height = 1, Xf = e.toDataURL("image/webp").startsWith("data:image/webp");
	} catch {
		Xf = !1;
	}
	return Xf;
}
function Qf(e, t, n, r, i, a, o) {
	if (!r) {
		e.drawImage(t, 0, 0, a, o);
		return;
	}
	let s = Ud(r, n);
	e.setTransform(...Ld(n, r.rotation, i, -s.x * i, -s.y * i)), e.drawImage(t, 0, 0), e.setTransform(1, 0, 0, 1, 0, 0);
}
function $f(e, t, n) {
	let r = Math.min(1, jf / Math.max(t, n)), i = document.createElement("canvas");
	i.width = Math.max(1, Math.round(t * r)), i.height = Math.max(1, Math.round(n * r));
	let a = i.getContext("2d");
	return a ? (a.imageSmoothingEnabled = !0, a.imageSmoothingQuality = "high", a.drawImage(e, 0, 0, i.width, i.height), {
		image: i,
		width: i.width,
		height: i.height,
		original: {
			width: t,
			height: n
		},
		release: () => {
			i.width = 0, i.height = 0;
		}
	}) : (i.width = 0, i.height = 0, null);
}
async function ep(e, t, n = 1024) {
	let r = {
		width: e.width,
		height: e.height
	}, i = Ud(t, r), a = Math.min(1, n / Math.max(i.width, i.height)), o = document.createElement("canvas");
	try {
		o.width = Math.max(1, Math.round(i.width * a)), o.height = Math.max(1, Math.round(i.height * a));
		let n = o.getContext("2d");
		if (!n) return null;
		let s = Zf();
		return s || (n.fillStyle = "#fff", n.fillRect(0, 0, o.width, o.height)), n.imageSmoothingEnabled = !0, n.imageSmoothingQuality = "high", Qf(n, e.image, r, t, a, o.width, o.height), await Yf(o, s ? "image/webp" : "image/jpeg", .85);
	} finally {
		o.width = 0, o.height = 0;
	}
}
async function tp(e, t = V, n = {}) {
	let r = n.crop ?? null, i = await Wf(e, Mf, t, !0), a = i === "image/heic", o = await Gf(e, i);
	if (o && o.width * o.height > Nf) throw Error(t.t("image_error.too_many_pixels"));
	let { source: s, width: c, height: l, release: u } = await Kf(e, t, a), d;
	try {
		if (!qf(c, l)) throw Error(t.t("image_error.decode"));
		if (c * l > Nf) throw Error(t.t("image_error.too_many_pixels"));
		if (n.onWorkingCopy) {
			let e = $f(s, c, l);
			e && n.onWorkingCopy(e);
		}
		if (!r && !a && c <= 2048 && l <= 2048 && e.size <= 972800) return e.type === i ? e : new File([e], e.name, {
			type: i,
			lastModified: e.lastModified
		});
		let o = document.createElement("canvas");
		d = o;
		let u = Zf(), f = 0, p = {
			width: c,
			height: l
		}, m = r ? Ud(r, p) : p, h = Math.max(m.width, m.height);
		for (let n of Pf) {
			let i = Math.min(1, n / h);
			if (h * i === f) continue;
			f = h * i, o.width = Math.max(1, Math.round(m.width * i)), o.height = Math.max(1, Math.round(m.height * i));
			let a = o.getContext("2d");
			if (!a) throw Error(t.t("image_error.resize"));
			let c = () => {
				u || (a.fillStyle = "#fff", a.fillRect(0, 0, o.width, o.height)), a.imageSmoothingEnabled = !0, a.imageSmoothingQuality = "high", Qf(a, s, p, r, i, o.width, o.height);
			};
			c();
			for (let n of Ff) {
				let r = u ? await Yf(o, "image/webp", n) : null;
				if (r?.type !== "image/webp" && (u && (u = !1, c()), r = await Yf(o, "image/jpeg", n)), !r || !Lf.includes(r.type)) throw Error(t.t("image_error.resize"));
				if (r.size > 0 && r.size <= 972800) {
					let t = r.type === "image/webp" ? "webp" : "jpg";
					return new File([r], `${e.name.replace(/\.[^.]*$/, "") || "photo"}.${t}`, { type: r.type });
				}
			}
		}
		throw Error(t.t("image_error.too_large_to_upload"));
	} finally {
		d && (d.width = 0, d.height = 0), u();
	}
}
// src/bundle-version.ts
function np(e) {
	try {
		return new URL(e).searchParams.get("v") || null;
	} catch {
		return null;
	}
}
function rp(e, t) {
	return !!e && !!t && e !== t;
}
// src/snooze.ts
var ip = [
	{
		choice: "1",
		days: 1,
		label: "snooze.preset_1"
	},
	{
		choice: "3",
		days: 3,
		label: "snooze.preset_3"
	},
	{
		choice: "7",
		days: 7,
		label: "snooze.preset_7"
	},
	{
		choice: "14",
		days: 14,
		label: "snooze.preset_14"
	}
], ap = /^(\d{4})-(\d\d)-(\d\d)$/;
function op(e, t) {
	let n = ap.exec(e);
	return n ? new Date(Date.UTC(Number(n[1]), Number(n[2]) - 1, Number(n[3]) + t)).toISOString().slice(0, 10) : e;
}
function sp(e, t) {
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
function cp(e, t) {
	let n = sp(e, t), r = Date.UTC(n.year, n.month - 1, n.day, n.hour % 24, n.minute, n.second);
	return Math.round((r - Math.floor(e / 1e3) * 1e3) / 6e4);
}
function lp(e, t) {
	let n = ap.exec(e);
	if (!n) return null;
	let r = Date.UTC(Number(n[1]), Number(n[2]) - 1, Number(n[3]), 23, 59, 59), i = cp(r, t);
	i = cp(r - i * 6e4, t);
	let a = i < 0 ? "-" : "+", o = Math.abs(i);
	return `${e}T23:59:59${a}${String(Math.floor(o / 60)).padStart(2, "0")}:${String(o % 60).padStart(2, "0")}`;
}
function up(e, t, n, r) {
	let i = ip.find((t) => t.choice === e);
	return i ? lp(op(t, i.days), r) : fp(n, t) ? lp(n, r) : null;
}
function dp(e) {
	return {
		min: op(e, 1),
		max: op(e, 365)
	};
}
function fp(e, t) {
	if (!ap.test(e) || op(e, 0) !== e) return !1;
	let { min: n, max: r } = dp(t);
	return e >= n && e <= r;
}
function pp(e, t = Date.now()) {
	if (!e) return null;
	let n = Date.parse(e);
	return Number.isFinite(n) && n > t ? e : null;
}
function mp(e, t) {
	let n = Date.parse(e);
	if (!Number.isFinite(n)) return null;
	let r = sp(n - 1e3, t);
	return `${String(r.year).padStart(4, "0")}-${String(r.month).padStart(2, "0")}-${String(r.day).padStart(2, "0")}`;
}
function hp(e, t, n) {
	let r = ap.exec(t);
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
function gp(e, t, n, r, i = Date.now()) {
	let a = pp(t, i), o = a ? mp(a, r) : null;
	return o ? e.t("snooze.chip", { date: hp(e, o, n).replace(/\s/g, "\xA0") }) : null;
}
// src/watering-rest.ts
var _p = 864e5, vp = 3e5;
function yp(e, t) {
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
var bp = ({ value: e, range: t }) => e !== null && (t.min !== null && e < t.min || t.max !== null && e > t.max);
function xp(e, t, n, r = Date.now()) {
	let i = t?.roles.moisture;
	if (!t || !i || i.state !== "ok" || !bp(i) || t.status === "paused" || !t.last_watered_at) return null;
	let a = Date.parse(t.last_watered_at), o = a + _p;
	if (!Number.isFinite(a) || a > r + vp || o <= r) return null;
	let s = hl(new Date(r).toISOString(), n), c = hl(new Date(o).toISOString(), n), l = Math.round((Date.parse(c) - Date.parse(s)) / 864e5);
	return `${l <= 1 ? new Intl.RelativeTimeFormat(e.language, { numeric: "auto" }).format(l, "day") : e.calendar(c, { weekday: "long" })} ${e.recordedTime(`T${yp(o, n)}`)}`;
}
// src/styles.ts
var Sp = d`
  :host{display:block;color:var(--primary-text-color,#212121);font-family:var(--paper-font-body1_-_font-family,system-ui,sans-serif);line-height:1.5;overflow-wrap:anywhere}
  *{box-sizing:border-box} .update-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border-left:4px solid var(--info-color,#039be5);padding:8px 16px;margin-bottom:16px;background:var(--card-background-color,#fff)} .update-banner p{margin:0} main{width:100%;max-width:none;margin:0;padding:0} .panel-content{width:100%;max-width:1280px;margin:0 auto;padding:16px 24px 24px} header,.actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap} header{justify-content:space-between;margin-bottom:24px}
  .page-title{font-size:inherit;font-weight:inherit;margin:inherit;line-height:inherit}
  h1,h2,h3{line-height:1.2} h1{font-size:1.8rem} h2{font-size:1.3rem} h3{font-size:1.1rem} p{overflow-wrap:anywhere}
  section,article,.card{background:var(--card-background-color,#fff);border:1px solid var(--divider-color,#ddd);border-radius:var(--ha-card-border-radius,12px);padding:20px;margin-bottom:16px} section>h2:first-child{margin-top:0}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px}
  label{display:grid;gap:6px;margin:12px 0}input,select,textarea,button{font:inherit;color:inherit;min-height:44px;border:1px solid var(--divider-color,#aaa);border-radius:8px;padding:8px 12px;background:var(--card-background-color,#fff);max-width:100%}input,select{width:100%}button{cursor:pointer;transition:border-color .16s ease,transform .16s ease}button:hover:not(:disabled){border-color:var(--primary-color,#007bad)}button.primary{background:var(--secondary-background-color,#f5f5f5);color:var(--primary-text-color,#212121);border:2px solid var(--primary-color,#007bad);font-weight:600}button:disabled{opacity:1;color:var(--secondary-text-color,#666);background:var(--secondary-background-color,#f5f5f5);border-color:var(--divider-color,#ddd);cursor:default}a{color:var(--primary-color,#007bad)}
  :focus-visible{outline:3px solid var(--primary-color,#03a9f4);outline-offset:3px}.check{display:flex;align-items:center;gap:10px}.check input{width:24px;height:24px;min-height:24px}.actions{margin-top:20px}small,.muted{display:block;color:var(--secondary-text-color,#666)}.error{border-left:4px solid var(--error-color,#b00020);padding:16px;background:var(--card-background-color,#fff);color:var(--error-color,#b00020)}.notice{border-left:4px solid var(--warning-color,#f90);padding:16px}fieldset{border:0;padding:0;margin:0;min-width:0}legend{font-weight:600}.empty{text-align:center;padding:48px 16px}.name{font-weight:600;text-align:left}.prose{white-space:pre-wrap}li{margin-bottom:12px}dl{display:grid;grid-template-columns:minmax(90px,1fr) 2fr;gap:4px 12px}dd{margin:0;overflow-wrap:anywhere}dt{color:var(--secondary-text-color,#666)}img.preview{max-width:100%;max-height:320px;object-fit:contain;border-radius:8px}dialog{color:var(--primary-text-color,#212121);background:var(--card-background-color,#fff);border:1px solid var(--divider-color,#ddd);border-radius:16px;padding:24px;max-width:min(600px,calc(100vw - 32px));max-height:85vh;overflow:auto}dialog::backdrop{background:rgba(0,0,0,.5)}nav ol{display:flex;flex-wrap:wrap;gap:8px;padding:0;list-style:none}nav li{padding:6px 10px;border-radius:8px;background:var(--secondary-background-color,#eee)}[aria-current=step]{font-weight:bold;border:2px solid var(--primary-color,#03a9f4)}.load-error{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px}
  .stepper{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 12px!important;scrollbar-width:thin}.stepper li{display:flex;align-items:center;gap:8px;flex:0 0 auto;margin:0;color:var(--secondary-text-color,#666);font-size:.9rem}.step-number{display:grid;place-items:center;width:26px;height:26px;border:1px solid var(--divider-color,#aaa);border-radius:50%;font-size:.8rem}.stepper [aria-current=step]{color:var(--primary-text-color,#212121);border:0;font-weight:600}.stepper [aria-current=step] .step-number{background:var(--primary-color,#007bad);border-color:var(--primary-color,#007bad);color:var(--text-primary-color,#fff)}
  .choice-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px;margin:20px 0}.choice-card{display:grid;gap:8px;text-align:left;min-height:112px;padding:18px;background:var(--secondary-background-color,#f5f5f5);border-color:var(--divider-color,#ddd)}.choice-card strong{font-size:1.05rem}.choice-card span{color:var(--secondary-text-color,#666)}.choice-card.selected{border:2px solid var(--primary-color,#007bad);background:var(--primary-background-color,#eaf6fa)}.provider-help,.default-summary{padding:16px;border-radius:12px;background:var(--secondary-background-color,#f5f5f5);margin:16px 0}.provider-help{border-inline-start:4px solid var(--primary-color,#007bad)}.provider-help p{margin:8px 0}.advanced-disclosure{border:1px solid var(--divider-color,#ddd);border-radius:12px;padding:0 16px;margin:20px 0}.advanced-disclosure summary{cursor:pointer;font-weight:600;padding:16px 0}.advanced-disclosure[open]{padding-bottom:12px}.result-list{padding-inline-start:20px}.result-list button{text-align:left}
   .detail-tabs{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 12px;margin:8px 0 16px}.detail-tabs button{flex:0 0 auto;background:var(--secondary-background-color,#f5f5f5);border-color:transparent}.detail-tabs button[aria-current=page]{background:var(--secondary-background-color,#f5f5f5);color:var(--primary-text-color,#212121);border:2px solid var(--primary-color,#007bad);font-weight:600}.plant-overview-card{padding:0;overflow:hidden}.overview-heading{display:flex;align-items:center;gap:20px;padding:24px;background:var(--secondary-background-color,#f5f5f5)}.overview-avatar{width:84px;height:84px;flex:0 0 84px;object-fit:cover;border-radius:16px}.overview-avatar.placeholder{display:grid;place-items:center;background:var(--secondary-background-color,#f5f5f5);color:var(--primary-text-color,#212121);font-size:2rem;font-weight:700;border:1px solid var(--divider-color,#ddd)}.overview-heading h2{font-size:1.8rem;margin:4px 0}.overview-heading>section,.overview-heading>article{padding:0;margin:0;border:0;background:transparent}.eyebrow{font-size:.75rem;font-weight:700;letter-spacing:.08em;color:var(--secondary-text-color,#666);margin:0}.overview-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding:20px}.overview-metrics article{display:grid;gap:4px;margin:0;background:var(--secondary-background-color,#f5f5f5);border:0}.overview-metrics article span{color:var(--secondary-text-color,#666)}.overview-metrics article strong{font-size:1.45rem}.overview-sensors,.overview-care{border:0;border-top:1px solid var(--divider-color,#ddd);border-radius:0;margin:0}.overview-sensors h2,.overview-care h2{margin-top:0}.overview-heading button{margin-top:8px}
  .detail-heading{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:4px 2px 8px}.detail-heading h2{font-size:1.5rem;margin:0}.detail-heading p{margin:4px 0;color:var(--secondary-text-color,#666)}.detail-heading a{color:var(--primary-text-color,#212121);text-decoration:underline;text-underline-offset:3px}
  @media(max-width:600px){.panel-content{padding:16px 16px 16px}section,article{padding:16px}.actions button{flex:1 1 auto}header{align-items:flex-start}dl{grid-template-columns:1fr}dd{margin-bottom:8px}.stepper li span:last-child{display:none}.stepper li[aria-current=step] span:last-child{display:inline}.choice-card{min-height:0}.overview-heading{align-items:flex-start;flex-direction:column;padding:18px}.overview-metrics{grid-template-columns:1fr;padding:14px}.detail-tabs button{font-size:.9rem;padding:8px}}
`, Cp, wp = [
	"ha-area-picker",
	"ha-entity-picker",
	"ha-selector",
	"ha-alert",
	"ha-expansion-panel",
	"ha-dropdown",
	"ha-dropdown-item"
], Tp = tn.filter((e) => e !== "moisture"), Ep = "/config/integrations/integration/smart_plants", Dp = "https://open.plantbook.io/apikey/", Op = /* @__PURE__ */ new Set([
	"api_error.storage_full",
	"api_error.pending_operations_full",
	"api_error.storage_failed"
]), X = class extends k {
	constructor(...e) {
		super(...e), this.areas = [], this.entities = [], this.devices = [], this.states = {}, this.blocked = !1, this.navigationContext = 0, this.photoStatus = "", this.step = 1, this.busy = !1, this.error = "", this.name = "", this.area = "", this.photo = null, this.photoUrl = null, this.photoError = "", this.photoChecking = !1, this.dragging = !1, this.moisture = ia(), this.extras = [], this.pendingRole = null, this.roleMenu = !1, this.expanded = /* @__PURE__ */ new Set(), this.opened = /* @__PURE__ */ new Set(), this.query = "", this.results = [], this.searched = !1, this.preview = null, this.accepted = !1, this.speciesError = "", this.common = "", this.latin = "", this.acquired = "", this.placement = "", this.category = "", this.tagText = "", this.draft = null, this.finalRequest = null, this.rejected = !1, this.created = null, this.generation = 0, this.lifecycle = 0, this.photoCheck = 0, this.entityById = /* @__PURE__ */ new Map(), this.areaOfEntity = /* @__PURE__ */ new Map(), this.pendingPrefill = null;
	}
	get knownAreas() {
		let e = new Map(this.areas.map((e) => [e.area_id, e]));
		for (let [t, n] of Object.entries(this.hass?.areas ?? {})) !e.has(t) && n && n.area_id === t && typeof n.name == "string" && e.set(t, {
			area_id: t,
			name: n.name
		});
		return [...e.values()];
	}
	get l() {
		return Mr(this.hass);
	}
	connectedCallback() {
		super.connectedCallback();
		for (let e of wp) Y(e) || customElements.whenDefined(e).then(() => this.requestUpdate());
		this.photo && !this.photoUrl && (this.photoUrl = URL.createObjectURL(this.photo)), !this.draft && !this.created && this.start();
	}
	disconnectedCallback() {
		this.lifecycle++, this.generation++, this.busy = !1, this.photoUrl && (URL.revokeObjectURL(this.photoUrl), this.photoUrl = null), super.disconnectedCallback();
	}
	willUpdate(e) {
		let t = e.get("hass");
		if ((e.has("blocked") && this.blocked || t && t.connection !== this.hass.connection) && (this.lifecycle++, this.busy = !1, this.generation++, this.finalRequest || (this.preview = null, this.accepted = !1)), e.has("entities") || e.has("devices")) {
			this.entityById = new Map(this.entities.map((e) => [e.entity_id, e]));
			let e = new Map(this.devices.map((e) => [e.id, e.area_id]));
			this.areaOfEntity = new Map(this.entities.flatMap((t) => {
				let n = t.area_id || (t.device_id ? e.get(t.device_id) : null);
				return n ? [[t.entity_id, n]] : [];
			}));
		}
	}
	async start() {
		if (this.busy || this.blocked) return;
		let e = this.lifecycle;
		this.busy = !0;
		try {
			let t = await z.startWizard(this.hass);
			e === this.lifecycle && this.isConnected && (this.draft = t);
		} catch (t) {
			e === this.lifecycle && this.fail(t);
		} finally {
			e === this.lifecycle && (this.busy = !1);
			let t = this.pendingPrefill;
			this.pendingPrefill = null, t && e === this.lifecycle && this.draft && this.prefill(t);
		}
	}
	commonName(e) {
		let t = ca(e, this.l.language);
		return t && t !== e.latin_name ? t : null;
	}
	message(e) {
		let t = e instanceof L ? `api_error.${e.code}` : "";
		return Op.has(t) && B(t) ? this.l.t(t) : e instanceof L && [
			"integration_not_loaded",
			"unauthorized",
			"invalid_format",
			"invalid_response",
			"provider_disabled",
			"provider_authentication",
			"provider_rate_limit",
			"provider_timeout",
			"provider_outage",
			"provider_malformed_response",
			"not_found"
		].includes(e.code) ? this.l.t("wizard.error_code", { code: e.code }) : this.l.t("wizard.error_generic");
	}
	fail(e, t = !1) {
		let n = this.message(e);
		t ? this.speciesError = n : this.error = n, e instanceof L && ["integration_not_loaded", "unauthorized"].includes(e.code) && this.dispatchEvent(new CustomEvent("backend-unavailable", {
			detail: n,
			bubbles: !0,
			composed: !0
		}));
	}
	emit(e) {
		this.dispatchEvent(new CustomEvent(e, {
			bubbles: !0,
			composed: !0
		}));
	}
	get defaults() {
		return {
			...Nr,
			...this.accepted ? this.preview?.snapshot.threshold_defaults.moisture : {}
		};
	}
	get providerInfo() {
		return this.capabilities.providers.find((e) => e.provider === "openplantbook");
	}
	manual() {
		this.generation++, this.preview = null, this.accepted = !1, this.results = [], this.searched = !1, this.speciesError = "";
	}
	async search() {
		if (this.busy || this.blocked || this.query.trim().length < 3) return;
		let e = this.lifecycle;
		if (!ot(this.query.trim(), 100)) {
			this.speciesError = this.l.t("species.error_query_length");
			return;
		}
		let t = ++this.generation;
		this.busy = !0, this.speciesError = "", this.preview = null, this.accepted = !1;
		try {
			let e = await z.searchSpecies(this.hass, "openplantbook", this.query.trim(), this.hass.language ?? "en");
			t === this.generation && (this.results = e, this.searched = !0);
		} catch (e) {
			t === this.generation && this.fail(e, !0);
		} finally {
			e === this.lifecycle && (this.busy = !1);
		}
	}
	async choose(e) {
		if (!this.draft || this.busy || this.blocked) return;
		let t = this.lifecycle, n = ++this.generation;
		this.busy = !0, this.accepted = !1, this.preview = null, this.speciesError = "";
		try {
			let t = await z.previewWizard(this.hass, this.draft, e.provider, e.provider_ref, this.hass.language ?? "en");
			n === this.generation && (this.preview = t);
		} catch (e) {
			n === this.generation && this.fail(e, !0);
		} finally {
			t === this.lifecycle && (this.busy = !1);
		}
	}
	setOverride(e, t) {
		this.moisture = {
			...this.moisture,
			threshold_overrides: {
				...this.moisture.threshold_overrides,
				[e]: t.trim() === "" ? null : Number(t)
			}
		};
	}
	stateOf(e) {
		return this.states[e];
	}
	friendly(e) {
		let t = this.stateOf(e)?.attributes.friendly_name;
		return typeof t == "string" && t.trim() ? t : e;
	}
	valueText(e) {
		let t = this.stateOf(e);
		if (!t || [
			"unknown",
			"unavailable",
			""
		].includes(t.state)) return this.l.t("wizard.sensor_unavailable");
		let n = typeof t.attributes.unit_of_measurement == "string" ? t.attributes.unit_of_measurement : "", r = Number(t.state);
		return Number.isFinite(r) ? I(this.l, r, n) : t.state;
	}
	fits(e, t) {
		if (!t.entity_id.startsWith("sensor.") || this.entityById.get(t.entity_id)?.platform === "smart_plants") return !1;
		let n = t.attributes.device_class, r = t.attributes.unit_of_measurement;
		if (e === "moisture") return n === "moisture";
		let i = _a(e);
		return !!i && n === i.deviceClass && typeof r == "string" && i.acceptedUnits.includes(r);
	}
	roleFor(e) {
		let t = tn.find((t) => t !== "soil_temperature" && this.fits(t, e)) ?? null;
		return t === "temperature" && /soil|boden/i.test(`${e.entity_id} ${this.friendly(e.entity_id)}`) ? "soil_temperature" : t;
	}
	get assignedIds() {
		return [...this.moisture.sources.map((e) => e.entity_id), ...this.extras.map((e) => e.entity_id)];
	}
	get takenRoles() {
		return /* @__PURE__ */ new Set([...this.moisture.sources.length ? ["moisture"] : [], ...this.extras.map((e) => e.role)]);
	}
	source(e) {
		return {
			entity_id: e,
			registry_id: this.entityById.get(e)?.id ?? null
		};
	}
	assign(e, t) {
		t && !this.assignedIds.includes(t) && (e === "moisture" ? this.moisture = {
			...this.moisture,
			sources: [this.source(t)],
			primary_entity_id: t
		} : this.extras = [...this.extras.filter((t) => t.role !== e), {
			role: e,
			entity_id: t
		}], this.pendingRole === e && (this.pendingRole = null));
	}
	prefill(e) {
		if (this.busy && !this.draft && this.step === 1) this.pendingPrefill = e;
		else if (!(this.step !== 1 || this.busy || this.name || this.assignedIds.length)) {
			e.area && this.knownAreas.some((t) => t.area_id === e.area) && (this.area = e.area);
			for (let t of e.sensors) this.states[t.entity_id] && this.assign(t.role, t.entity_id);
		}
	}
	unassign(e) {
		e === "moisture" ? this.moisture = {
			...this.moisture,
			sources: [],
			primary_entity_id: null
		} : this.extras = this.extras.filter((t) => t.role !== e);
	}
	suggestions() {
		if (!this.area) return [];
		let e = this.takenRoles, t = new Set(this.assignedIds);
		return Object.values(this.states).flatMap((n) => {
			if (t.has(n.entity_id) || this.areaOfEntity.get(n.entity_id) !== this.area) return [];
			let r = this.roleFor(n);
			return r && !e.has(r) ? [{
				role: r,
				entity_id: n.entity_id,
				name: this.friendly(n.entity_id)
			}] : [];
		}).sort((e, t) => tn.indexOf(e.role) - tn.indexOf(t.role) || e.name.localeCompare(t.name));
	}
	async pickPhoto(e) {
		if (this.clearPhoto(), !e) return;
		let t = ++this.photoCheck;
		this.photoChecking = !0;
		try {
			let n = await tp(e, this.l);
			if (t !== this.photoCheck) return;
			this.photo = n, this.photoUrl = URL.createObjectURL(n);
		} catch (e) {
			t === this.photoCheck && (this.photoError = e.message);
		} finally {
			t === this.photoCheck && (this.photoChecking = !1);
		}
	}
	clearPhoto() {
		this.photoCheck++, this.photoChecking = !1, this.photoUrl && URL.revokeObjectURL(this.photoUrl), this.photo = null, this.photoUrl = null, this.photoError = "";
	}
	async go(e) {
		this.step = e, this.roleMenu = !1, await this.updateComplete, this.shadowRoot?.querySelector("h2")?.focus();
	}
	async next() {
		if (!(this.busy || this.blocked || !this.draft)) {
			if (this.error = "", this.step === 1) {
				if (!this.name.trim()) {
					this.error = this.l.t("wizard.error_name");
					return;
				}
				if (this.photoChecking) return;
				await this.go(2);
			} else this.step === 2 && await this.go(3);
		}
	}
	back() {
		this.busy || this.finalRequest || (this.error = "", (this.step === 2 || this.step === 3) && this.go(this.step === 3 ? 2 : 1));
	}
	toggle(e, t) {
		t && (this.opened = /* @__PURE__ */ new Set([...this.opened, e]));
		let n = new Set(this.expanded);
		t ? n.add(e) : n.delete(e), this.expanded = n;
	}
	validate() {
		let e = this.l;
		if (!this.name.trim() || !ot(this.name.trim(), 200)) return e.t("wizard.error_name_length");
		if (this.area && !this.knownAreas.some((e) => e.area_id === this.area)) return e.t("wizard.error_area");
		if (this.preview && !this.accepted) return this.toggle("species", !0), e.t("wizard.error_accept_preview");
		if (oa(this.moisture, this.defaults, e)) return this.toggle("species", !0), e.t("wizard.error_targets");
		if (this.acquired && !Number.isFinite(Date.parse(this.acquired))) return this.toggle("details", !0), e.t("wizard.error_acquired");
		let t = Oa(this.category, Da(this.tagText), e);
		return t && this.toggle("details", !0), t;
	}
	request(e) {
		let t = Object.fromEntries(this.extras.map(({ role: e, entity_id: t }) => {
			let n = fa(this.source(t), this.entities), r = n ? {
				entity_id: n.entity_id,
				registry_id: n.id
			} : {
				entity_id: t,
				registry_id: null
			};
			return [e, {
				sources: [r],
				primary_entity_id: r.entity_id
			}];
		})), n = this.placement ? {
			mode: this.placement,
			exposure: null,
			rain_exposure: null,
			container: null
		} : null;
		return structuredClone({
			draft_id: e.draft_id,
			draft_token: e.draft_token,
			expected_revision: 0,
			confirmed: !0,
			name: this.name.trim(),
			acquired_at: this.acquired ? new Date(this.acquired).toISOString() : null,
			area_id: this.area || null,
			placement: n,
			category: this.category.trim() || null,
			tags: Da(this.tagText),
			moisture: ma(this.moisture, this.entities),
			...this.extras.length ? { roles: t } : {},
			...this.accepted && this.preview ? { accepted_preview: {
				preview_token: this.preview.preview_token,
				provider: this.preview.provider,
				operation: "select"
			} } : { species: ua(this.common, this.latin) }
		});
	}
	async create() {
		if (this.busy || this.blocked || !this.draft) return;
		if (!this.finalRequest) {
			if (this.error = this.validate() ?? "", this.error) return;
			this.finalRequest = this.request(this.draft);
		}
		this.busy = !0, this.error = "";
		let e = this.lifecycle, t = this.navigationContext;
		try {
			let n = await z.createWizard(this.hass, this.finalRequest);
			if (e !== this.lifecycle || !this.isConnected) return;
			this.created = n, this.step = 4, this.dispatchEvent(new CustomEvent("plant-created", {
				detail: {
					plant: n,
					photo: this.photo,
					navigationContext: t
				},
				bubbles: !0,
				composed: !0
			})), await this.updateComplete, this.shadowRoot?.querySelector("h2")?.focus();
		} catch (t) {
			e === this.lifecycle && (this.fail(t), this.rejected = t instanceof L && t.code === "invalid_format");
		} finally {
			e === this.lifecycle && (this.busy = !1);
		}
	}
	startFresh() {
		this.finalRequest = null, this.rejected = !1, this.preview = null, this.accepted = !1, this.results = [], this.searched = !1, this.error = "", this.draft = null, this.go(1), this.start();
	}
	restart() {
		this.lifecycle++, this.generation++, this.busy = !1, this.clearPhoto(), Object.assign(this, {
			name: "",
			area: "",
			moisture: ia(),
			extras: [],
			pendingRole: null,
			roleMenu: !1,
			expanded: /* @__PURE__ */ new Set(),
			opened: /* @__PURE__ */ new Set(),
			query: "",
			results: [],
			searched: !1,
			preview: null,
			accepted: !1,
			speciesError: "",
			common: "",
			latin: "",
			acquired: "",
			placement: "",
			category: "",
			tagText: "",
			draft: null,
			finalRequest: null,
			rejected: !1,
			created: null,
			error: ""
		}), this.emit("wizard-restart"), this.go(1), this.start();
	}
	render() {
		let e = this.l;
		if (this.step === 4 && this.created) return this.renderDone();
		let t = [
			e.t("wizard.step_plant"),
			e.t("wizard.step_sensors"),
			e.t("wizard.step_review")
		], n = this.busy || this.blocked || !!this.finalRequest, r = this.step === 3 ? D`<button type="button" class="btn filled" ?disabled=${this.busy || this.blocked || !this.draft} @click=${() => void this.create()}><ha-icon aria-hidden="true" icon="mdi:check"></ha-icon>${this.finalRequest ? e.t("wizard.retry_create") : e.t("wizard.create")}</button>` : D`<button type="button" class="btn filled" ?disabled=${this.busy || this.blocked || !this.draft || this.photoChecking} @click=${() => void this.next()}>${this.step === 2 && !this.assignedIds.length ? e.t("wizard.skip") : e.t("wizard.next")}</button>`;
		return D`<div class="wz" lang=${e.language}>
      <div class="stepline"><span>${e.t("wizard.step_of", {
			step: this.step,
			total: 3,
			name: t[this.step - 1]
		})}</span>
        <span class="all" aria-hidden="true">${t.map((e, t) => D`${t ? " · " : ""}${t + 1 === this.step ? D`<b>${e}</b>` : e}`)}</span></div>
      <div class="bars" aria-hidden="true">${[
			1,
			2,
			3
		].map((e) => D`<span class=${e <= this.step ? "on" : ""}></span>`)}</div>
      <div class="card">
        <fieldset style="border:0;margin:0;padding:0;min-width:0" ?disabled=${n}>
          ${this.step === 1 ? this.renderPlant() : this.step === 2 ? this.renderSensors() : this.renderReview()}
        </fieldset>
        ${this.error ? D`<p class="error" role="alert" style="margin-top:14px">${this.error}</p>` : O}
        ${!this.draft && !this.busy ? D`<p style="margin-top:14px"><button type="button" class="btn outline sm" @click=${() => void this.start()}>${e.t("wizard.retry_draft")}</button></p>` : O}
        ${this.finalRequest ? D`<p class="notice" style="margin-top:14px">${e.t("wizard.final_request_retained")}</p>` : O}
        ${this.rejected ? D`<p style="margin-top:14px">${e.t("wizard.rejected")}</p><p style="margin-top:8px"><button type="button" class="btn outline sm" ?disabled=${this.busy || this.blocked} @click=${() => this.startFresh()}>${e.t("wizard.start_fresh")}</button></p>` : O}
      </div>
      <div class="actions">
        ${this.step === 1 ? D`<button type="button" class="btn text" ?disabled=${this.busy} @click=${() => this.emit("wizard-close")}>${e.t("common.cancel")}</button>` : D`<button type="button" class="btn text" ?disabled=${this.busy || !!this.finalRequest} @click=${() => this.back()}>${e.t("wizard.back")}</button>`}
        <span class="end">${r}</span>
      </div>
      <p class="status small muted" role="status">${this.busy ? e.t("wizard.working") : ""}</p>
    </div>`;
	}
	renderPlant() {
		let e = this.l, t = this.hass?.locale?.language ?? this.hass?.language ?? e.language, n = (e) => e.charAt(0).toLocaleUpperCase(t) + e.slice(1), r = Y("ha-area-picker") && this.hass ? D`<ha-area-picker .hass=${this.hass} .label=${e.t("wizard.area")} .value=${this.area || void 0} .noAdd=${!0} .disabled=${this.busy || this.blocked} @value-changed=${(e) => {
			this.area = e.detail.value ?? "";
		}}></ha-area-picker>` : D`<div class="field"><label for="area">${e.t("wizard.area")}</label><select id="area" aria-describedby="area-helper" @change=${(e) => {
			this.area = e.target.value;
		}}>
          <option value="" ?selected=${!this.area}>${e.t("wizard.no_area")}</option>
          ${this.area && !this.knownAreas.some((e) => e.area_id === this.area) ? D`<option value=${this.area} selected>${e.t("area.missing_option", { area: this.area })}</option>` : O}
          ${this.knownAreas.map((e) => D`<option value=${e.area_id} ?selected=${e.area_id === this.area}>${e.name}</option>`)}</select><ha-icon class="trail" aria-hidden="true" icon="mdi:menu-down"></ha-icon></div>`;
		return D`<h2 tabindex="-1">${e.t("wizard.plant_heading")}</h2><p class="intro">${e.t("wizard.plant_intro")}</p>
      <div class="stack">
        <label class="field">${e.t("wizard.plant_name")}<input required maxlength=${ct(200)} autocomplete="off" .value=${this.name} @input=${(e) => {
			this.name = e.target.value;
		}} @keydown=${(e) => {
			e.key === "Enter" && this.next();
		}}></label>
        <div>${r}<div class="helper" id="area-helper">${e.t("wizard.area_helper")}</div></div>
        <div><div class="field"><label for="placement">${e.t("placement.label")}</label><select id="placement" ?disabled=${this.busy || this.blocked} @change=${(e) => {
			this.placement = e.target.value;
		}}>
          <option value="" ?selected=${!this.placement}>${e.t("common.not_specified")}</option>
          ${Pr.map((t) => D`<option value=${t} ?selected=${t === this.placement}>${n(Ma(e, t))}</option>`)}</select><ha-icon class="trail" aria-hidden="true" icon="mdi:menu-down"></ha-icon></div></div>
        ${this.renderPhoto()}
      </div>`;
	}
	renderPhoto() {
		let e = this.l, t = (e, t) => {
			e.preventDefault(), this.dragging = t;
		}, n = (e) => D`<input class="sr-only" type="file" accept=${Hf()} aria-label=${e} aria-describedby="photo-hint" ?disabled=${this.busy || this.blocked}
      @change=${(e) => {
			let t = e.target;
			this.pickPhoto(t.files?.[0]), t.value = "";
		}}>`, r = this.photoChecking ? e.t("wizard.photo_checking") : this.photo ? e.t("wizard.photo_pending") : e.t("wizard.photo_hint");
		return D`<div><div class="drop ${this.photo ? "has" : ""} ${this.dragging ? "over" : ""}" @dragover=${(e) => t(e, !0)} @dragleave=${(e) => t(e, !1)}
        @drop=${(e) => {
			t(e, !1), !this.busy && !this.blocked && this.pickPhoto(e.dataTransfer?.files?.[0]);
		}}>
      ${this.photo && this.photoUrl ? D`<img src=${this.photoUrl} alt="">
          <span class="grow" dir="auto" title=${this.photo.name}>${this.photo.name}</span>
          <label class="btn text sm pick">${e.t("wizard.photo_change")}${n(e.t("wizard.photo_change_label"))}</label>
          <button type="button" class="btn text sm" aria-label=${e.t("wizard.photo_remove_label")} @click=${() => this.clearPhoto()}>${e.t("wizard.photo_remove")}</button>` : D`<label><ha-icon aria-hidden="true" icon="mdi:camera-plus-outline"></ha-icon>
          <span class="grow">${e.t("wizard.photo_add")} <span class="muted">${e.t("wizard.photo_optional")}</span></span>${n(e.t("wizard.photo_label"))}</label>`}
      </div><div class="helper" id="photo-hint">${r}</div>${this.photoError ? D`<p class="error" role="alert">${this.photoError}</p>` : O}</div>`;
	}
	sensorPicker(e, t) {
		let n = this.l, r = this.assignedIds;
		if (Y("ha-entity-picker") && this.hass) return D`<ha-entity-picker .hass=${this.hass} .label=${t} .placeholder=${n.t("wizard.search_sensors")} .value=${""} .includeDomains=${["sensor"]} .excludeEntities=${r}
        .entityFilter=${(t) => this.fits(e, t)} @value-changed=${(t) => {
			t.detail.value && this.assign(e, t.detail.value);
		}}></ha-entity-picker>`;
		let i = Object.values(this.states).filter((t) => !r.includes(t.entity_id) && this.fits(e, t)).map((e) => ({
			id: e.entity_id,
			text: `${this.friendly(e.entity_id)} · ${this.valueText(e.entity_id)}`,
			near: !!this.area && this.areaOfEntity.get(e.entity_id) === this.area
		})).sort((e, t) => e.text.localeCompare(t.text)), a = i.filter((e) => e.near), o = i.filter((e) => !e.near), s = this.knownAreas.find((e) => e.area_id === this.area)?.name, c = (e) => D`<option value=${e.id}>${e.text}</option>`;
		return D`<div class="field"><label for="sensor-${e}">${t}</label><select id="sensor-${e}" @change=${(t) => this.assign(e, t.target.value)}>
        <option value="" selected>${i.length ? n.t("wizard.choose_sensor") : n.t("wizard.no_suitable_sensors")}</option>
        ${a.length && s ? D`<optgroup label=${n.t("wizard.group_in_area", { area: s })}>${a.map(c)}</optgroup><optgroup label=${n.t("wizard.group_other")}>${o.map(c)}</optgroup>` : i.map(c)}
      </select><ha-icon class="trail" aria-hidden="true" icon="mdi:menu-down"></ha-icon></div>`;
	}
	assignedRow(e, t) {
		let n = this.l, r = this.friendly(t);
		return D`<div class="item assigned"><span class="ic" aria-hidden="true"><ha-icon .icon=${P[e].icon}></ha-icon></span>
      <div><div>${r}</div><div class="small muted">${n.t("wizard.sensor_reading", {
			role: F(n, e),
			value: this.valueText(t)
		})}</div></div>
      <button type="button" class="iconbtn" aria-label=${n.t("wizard.remove_sensor", { name: r })} @click=${() => this.unassign(e)}><ha-icon aria-hidden="true" icon="mdi:close"></ha-icon></button></div>`;
	}
	renderSensors() {
		let e = this.l, t = this.moisture.sources[0]?.entity_id, n = this.knownAreas.find((e) => e.area_id === this.area)?.name, r = this.suggestions(), i = Tp.filter((e) => !this.takenRoles.has(e) && e !== this.pendingRole);
		return D`<h2 tabindex="-1">${e.t("wizard.sensors_heading")}</h2><p class="intro">${e.t("wizard.sensors_intro")}</p>
      <div class="stack">
        ${t ? this.assignedRow("moisture", t) : this.sensorPicker("moisture", e.t("wizard.moisture_sensor"))}
        ${this.extras.length ? D`<div class="rows">${this.extras.map((e) => this.assignedRow(e.role, e.entity_id))}</div>` : O}
        ${this.pendingRole ? D`<div class="item pending"><div>${this.sensorPicker(this.pendingRole, e.t("wizard.role_sensor", { role: F(e, this.pendingRole) }))}</div>
          <button type="button" class="iconbtn" aria-label=${e.t("wizard.discard_role", { role: F(e, this.pendingRole) })} @click=${() => {
			this.pendingRole = null;
		}}><ha-icon aria-hidden="true" icon="mdi:close"></ha-icon></button></div>` : O}
        ${n ? D`<h3 class="caption">${e.t("wizard.suggested", { area: n })}</h3>
          ${r.length ? D`<div class="rows">${r.map((t) => D`<div class="item sugg"><span class="ic" aria-hidden="true"><ha-icon .icon=${P[t.role].icon}></ha-icon></span>
            <div><div>${t.name}</div><div class="small muted">${e.t("wizard.sensor_reading", {
			role: F(e, t.role),
			value: this.valueText(t.entity_id)
		})}</div></div>
            <button type="button" class="btn text sm" aria-label=${e.t("wizard.add_label", { name: t.name })} @click=${() => this.assign(t.role, t.entity_id)}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${e.t("wizard.add")}</button></div>`)}</div>` : D`<p class="small muted">${e.t("wizard.no_suggestions", { area: n })}</p>`}` : O}
        ${i.length ? D`<div class="add-another">${this.renderRoleMenu(i)}<span class="small muted">${e.t("wizard.add_another_hint")}</span></div>` : O}
      </div>`;
	}
	renderRoleMenu(e) {
		let t = this.l, n = (e) => D`<button type="button" class="btn outline sm" slot=${e ? "trigger" : O} aria-expanded=${e ? O : String(this.roleMenu)} @click=${e ? O : () => {
			this.roleMenu = !this.roleMenu;
		}}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${t.t("wizard.add_another")}</button>`;
		return Y("ha-dropdown") && Y("ha-dropdown-item") ? D`<ha-dropdown @wa-select=${(e) => {
			let t = e.detail.item.value;
			Tp.includes(t) && (this.pendingRole = t);
		}}>
        ${n(!0)}${e.map((e) => D`<ha-dropdown-item value=${e}><ha-icon slot="icon" .icon=${P[e].icon}></ha-icon>${F(t, e)}</ha-dropdown-item>`)}</ha-dropdown>` : D`${n(!1)}${this.roleMenu ? D`<div class="role-menu">${e.map((e) => D`<button type="button" class="btn outline sm" @click=${() => {
			this.pendingRole = e, this.roleMenu = !1;
		}}><ha-icon aria-hidden="true" .icon=${P[e].icon}></ha-icon>${F(t, e)}</button>`)}</div>` : O}`;
	}
	alert(e, t, n = "") {
		return Y("ha-alert") ? D`<ha-alert alert-type=${e} .title=${n}>${t}</ha-alert>` : D`<div class="alert ${e}" role=${e === "warning" ? "alert" : "note"}><ha-icon aria-hidden="true" icon=${e === "warning" ? "mdi:alert-outline" : "mdi:information-outline"}></ha-icon><div>${n ? D`<b>${n}</b> ` : O}${t}</div></div>`;
	}
	expander(e, t, n, r, i) {
		let a = this.expanded.has(e);
		return Y("ha-expansion-panel") ? D`<ha-expansion-panel class="expander" data-section=${e} outlined .header=${n} .secondary=${r} .expanded=${a}
        @expanded-will-change=${(t) => {
			t.target === t.currentTarget && t.detail.expanded && (this.opened = /* @__PURE__ */ new Set([...this.opened, e]));
		}}
        @expanded-changed=${(t) => {
			t.target === t.currentTarget && this.toggle(e, t.detail.expanded);
		}}>
        <ha-icon slot="leading-icon" aria-hidden="true" .icon=${t}></ha-icon>
        ${a || this.opened.has(e) ? D`<div class="expander-body">${i()}</div>` : O}</ha-expansion-panel>` : D`<details class="expander" data-section=${e} ?open=${a} @toggle=${(t) => {
			let n = t.currentTarget.open;
			n !== a && this.toggle(e, n);
		}}>
      <summary><ha-icon aria-hidden="true" .icon=${t}></ha-icon><span class="summary-text"><span class="summary-title">${n}</span><span class="summary-sub">${r}</span></span><ha-icon aria-hidden="true" icon=${a ? "mdi:chevron-up" : "mdi:chevron-down"}></ha-icon></summary>
      ${a ? D`<div class="expander-body">${i()}</div>` : O}</details>`;
	}
	renderReview() {
		let e = this.l, t = this.moisture.sources[0]?.entity_id, n = this.area ? this.knownAreas.find((e) => e.area_id === this.area)?.name ?? e.t("area.missing_option", { area: this.area }) : e.t("wizard.no_area"), r = this.defaults, i = (e) => this.moisture.threshold_overrides[e] ?? r[e], a = this.accepted && this.preview ? this.preview.snapshot.latin_name ?? this.preview.snapshot.common_name : [this.common.trim(), this.latin.trim()].filter(Boolean).join(" · "), o = this.accepted && a ? e.t("wizard.species_summary_accepted", { species: a }) : a ? e.t("wizard.species_summary_manual", {
			species: a,
			min: e.percent(i("min")),
			max: e.percent(i("max"))
		}) : e.t("wizard.species_summary_default", {
			min: e.percent(i("min")),
			max: e.percent(i("max"))
		});
		return D`<h2 tabindex="-1">${e.t("wizard.review_heading")}</h2>
      <div class="review">
        <div class="li"><span class="ic" aria-hidden="true"><ha-icon icon="mdi:sprout"></ha-icon></span><div><div class="p">${this.name.trim()}</div><div class="s">${n}${this.photo ? ` · ${e.t("wizard.with_photo")}` : ""}</div></div>
          <button type="button" class="btn text sm" aria-label=${e.t("wizard.edit_plant")} @click=${() => void this.go(1)}>${e.t("wizard.edit")}</button></div>
        <div class="li"><span class="ic" aria-hidden="true"><ha-icon icon="mdi:access-point"></ha-icon></span><div><div class="p">${t ? this.friendly(t) : e.t("wizard.no_moisture")}</div><div class="s">${this.extras.length ? this.extras.map((e) => this.friendly(e.entity_id)).join(", ") : e.t("wizard.no_other_sensors")}</div></div>
          <button type="button" class="btn text sm" aria-label=${e.t("wizard.edit_sensors")} @click=${() => void this.go(2)}>${e.t("wizard.edit")}</button></div>
      </div>
      ${t ? O : D`<div style="margin-top:6px">${this.alert("warning", e.t("wizard.no_moisture_warning"))}</div>`}
      <div class="sections">
        ${this.expander("species", "mdi:leaf", e.t("wizard.species_section"), o, () => this.renderSpecies())}
        ${this.expander("details", "mdi:tag-outline", e.t("wizard.details_section"), e.t("wizard.details_summary"), () => this.renderDetails())}
      </div>`;
	}
	renderSpecies() {
		let e = this.l, t = this.providerInfo, n = this.defaults, r = H.some((e) => this.moisture.threshold_overrides[e] !== null), i = {
			min: e.t("wizard.target_min"),
			target: e.t("wizard.target_ideal"),
			max: e.t("wizard.target_max")
		};
		return D`${t?.available ? this.accepted && this.preview ? D`<div class="species-chip"><ha-icon aria-hidden="true" icon="mdi:leaf"></ha-icon>
        <div class="grow"><div><i>${this.preview.snapshot.latin_name}</i>${this.commonName(this.preview.snapshot) ? ` · ${this.commonName(this.preview.snapshot)}` : ""}</div><div class="small muted">${this.preview.snapshot.attribution}</div></div>
        <button type="button" class="btn text sm" @click=${() => this.manual()}>${e.t("wizard.remove_species")}</button></div>` : D`<div class="search"><label class="field">${e.t("wizard.species_search")}<input type="search" autocomplete="off" maxlength=${ct(100)} aria-describedby="search-hint" .value=${this.query}
          @input=${(e) => {
			this.query = e.target.value, this.generation++, this.results = [], this.searched = !1, this.preview = null, this.accepted = !1;
		}}
          @keydown=${(e) => {
			e.key === "Enter" && (e.preventDefault(), this.search());
		}}></label>
          <button type="button" class="btn outline" ?disabled=${this.busy || this.query.trim().length < 3} @click=${() => void this.search()}><ha-icon aria-hidden="true" icon="mdi:magnify"></ha-icon>${e.t("wizard.search_button")}</button></div>
        <span class="helper" id="search-hint" style="padding-top:0;margin-top:-8px">${e.t("wizard.search_hint")}</span>
        ${this.speciesError ? D`<p class="error" role="alert">${this.speciesError}</p><button type="button" class="btn text sm flush" @click=${() => this.manual()}>${e.t("common.continue_manually")}</button>` : O}
        ${this.searched && !this.results.length ? D`<p class="small muted">${e.t("wizard.no_matches")}</p>` : O}
        ${this.results.length && !this.preview ? D`<ul class="results" aria-label=${e.t("wizard.results")}>${this.results.map((e) => D`<li><button type="button" @click=${() => void this.choose(e)}>${e.common_name ?? e.latin_name} · ${e.latin_name}</button><small>${e.attribution}</small></li>`)}</ul>` : O}
        ${this.preview ? D`<div class="preview">${Ka(e, this.preview.snapshot, void 0, null)}</div>
          <label class="check"><input type="checkbox" .checked=${this.accepted} @change=${(e) => {
			this.accepted = e.target.checked, this.error = "";
		}}>${e.t("wizard.accept_species")}</label>
          <button type="button" class="btn text sm flush" @click=${() => this.manual()}>${e.t("wizard.remove_species")}</button>` : O}` : t ? this.alert("info", D`${e.t("wizard.provider_unavailable_body")}<span class="alert-links"><a href=${Ep} @click=${(e) => {
			e.preventDefault(), history.pushState(null, "", Ep), window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: !1 } }));
		}}>${e.t("wizard.open_options")}</a><a href=${Dp} target="_blank" rel="noreferrer">${e.t("wizard.openplantbook_credentials_link")}</a></span>`, e.t("wizard.provider_unavailable_title")) : O}
      ${this.accepted || this.preview ? O : D`<h3>${e.t("wizard.manual_species")}</h3><div class="two">
        <label class="field">${e.t("species.common_name")}<input maxlength=${ct(200)} .value=${this.common} @input=${(e) => {
			this.common = e.target.value;
		}}></label>
        <label class="field">${e.t("species.scientific_name")}<input maxlength=${ct(200)} .value=${this.latin} @input=${(e) => {
			this.latin = e.target.value;
		}}></label></div>`}
      <fieldset class="thr"><legend>${e.t("wizard.targets_label")}</legend>
        ${H.map((e) => D`<div class="field"><label for="target-${e}">${i[e]}</label><span class="suffix"><input id="target-${e}" type="number" min="1" max="99" step="1" inputmode="numeric" .value=${String(this.moisture.threshold_overrides[e] ?? n[e])}
          @input=${(t) => this.setOverride(e, t.target.value)}
          @change=${(t) => {
			let r = t.target;
			r.value.trim() || (r.value = String(n[e]));
		}}><span aria-hidden="true">%</span></span></div>`)}
      </fieldset>
      <p class="helper" style="padding:0">${this.accepted ? e.t("wizard.targets_species") : e.t("wizard.targets_default")}</p>
      ${r ? D`<button type="button" class="btn text sm flush" @click=${() => {
			this.moisture = {
				...this.moisture,
				threshold_overrides: {
					min: null,
					target: null,
					max: null
				}
			};
		}}>${e.t("wizard.targets_reset")}</button>` : O}`;
	}
	renderDetails() {
		let e = this.l, t = this.hass?.locale?.language ?? this.hass?.language ?? e.language;
		return D`<div class="two">
      ${Y("ha-selector") && this.hass ? D`<ha-selector .hass=${this.hass} .selector=${{ date: {} }} .label=${e.t("wizard.acquired_date")} .value=${this.acquired || void 0} .required=${!1} @value-changed=${(e) => {
			this.acquired = e.detail.value ?? "";
		}}></ha-selector>` : D`<label class="field">${e.t("wizard.acquired_date")}<input type="date" lang=${t} .value=${this.acquired} @input=${(e) => {
			this.acquired = e.target.value;
		}}></label>`}
      <label class="field">${e.t("taxonomy.category")}<input maxlength=${ct(60)} .value=${this.category} @input=${(e) => {
			this.category = e.target.value;
		}}></label>
      <div><label class="field">${e.t("wizard.tags")}<input maxlength=${ct(2e3)} aria-describedby="tags-hint" .value=${this.tagText} @input=${(e) => {
			this.tagText = e.target.value;
		}}></label><div class="helper" id="tags-hint">${e.t("wizard.tags_hint")}</div></div>
    </div>`;
	}
	renderDone() {
		let e = this.l, t = this.created, n = this.area ? this.knownAreas.find((e) => e.area_id === this.area)?.name : void 0;
		return D`<div class="wz" lang=${e.language}><div class="card done">
      <div class="big" aria-hidden="true"><ha-icon icon="mdi:check"></ha-icon></div>
      <h2 tabindex="-1">${e.t("wizard.done_heading", { name: t.name })}</h2>
      <p>${n ? e.t("wizard.done_body_area", { area: n }) : e.t("wizard.done_body")}</p>
      <p class="small" role="status">${this.photoStatus}</p>
      <div class="row"><button type="button" class="btn filled" @click=${() => this.dispatchEvent(new CustomEvent("wizard-open-plant", {
			detail: { plantId: t.id },
			bubbles: !0,
			composed: !0
		}))}>${e.t("wizard.open_plant")}</button>
        <button type="button" class="btn outline" @click=${() => this.emit("wizard-close")}>${e.t("wizard.back_to_plants")}</button>
        <button type="button" class="btn outline" ?disabled=${this.blocked} @click=${() => this.restart()}>${e.t("wizard.add_another_plant")}</button></div>
      <p class="small muted" id="done-notifications">${e.t("wizard.done_notifications")}</p>
      <div class="row"><button type="button" class="btn text" aria-describedby="done-notifications" @click=${() => this.dispatchEvent(new CustomEvent("wizard-notifications", {
			detail: { plantId: t.id },
			bubbles: !0,
			composed: !0
		}))}><ha-icon aria-hidden="true" icon="mdi:bell-outline"></ha-icon>${e.t("wizard.done_notifications_action")}</button></div>
    </div></div>`;
	}
};
Cp = X, Cp.styles = [
	W,
	qa,
	d`
    :host { display: block; container-type: inline-size; color: var(--sp-text);
      --sp-primary-strong: color-mix(in srgb, var(--sp-primary) 78%, #000);
      /* Secondary text a little darker than the theme's so it keeps 4.5:1 on tinted rows and filled fields. */
      --wz-muted: color-mix(in srgb, var(--sp-text-secondary) 78%, var(--sp-text));
      --wz-divider: var(--divider-color, #e0e0e0);
      --wz-card: var(--ha-card-background, var(--card-background-color, #fff));
      --wz-fill: var(--input-fill-color, color-mix(in srgb, var(--sp-text) 5%, var(--wz-card)));
      --wz-tonal: color-mix(in srgb, var(--sp-primary) 12%, transparent);
      --wz-tonal-fg: color-mix(in srgb, var(--sp-primary) 65%, var(--sp-text));
      --wz-off: color-mix(in srgb, var(--sp-text) 7%, transparent); }
    * { box-sizing: border-box; }
    button, input, select { font: inherit; color: inherit; }
    :focus-visible { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
    h2[tabindex]:focus { outline: none; }
    ha-icon { --mdc-icon-size: 20px; flex: none; }
    p { margin: 0; }
    .wz { max-width: 680px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; hyphens: auto; overflow-wrap: anywhere; }
    .stepline { display: flex; justify-content: space-between; gap: 12px; font-size: 13px; color: var(--wz-muted); }
    .stepline b { color: var(--sp-text); font-weight: 500; }
    .bars { display: flex; gap: 8px; }
    .bars span { flex: 1; height: 4px; border-radius: 2px; background: color-mix(in srgb, var(--sp-text) 10%, transparent); }
    .bars span.on { background: var(--sp-primary); }
    .card { background: var(--wz-card); border: 1px solid var(--ha-card-border-color, var(--wz-divider)); border-radius: var(--ha-card-border-radius, 12px); padding: 20px; }
    h2 { font-size: 22px; font-weight: 400; line-height: 1.25; margin: 0 0 4px; }
    .intro { color: var(--wz-muted); margin: 0 0 16px; }
    .stack { display: flex; flex-direction: column; gap: 14px; }
    .muted { color: var(--wz-muted); }
    .small { font-size: 12.5px; }

    /* Filled text fields in the style of Home Assistant's inputs. */
    .field { position: relative; display: block; min-height: 56px; padding: 7px 12px 0; border-radius: 4px 4px 0 0; background: var(--wz-fill);
      border-bottom: 1px solid var(--input-idle-line-color, #8a8a8a); font-size: 12px; color: var(--wz-muted); cursor: text; }
    .field:focus-within { border-bottom: 2px solid var(--sp-primary); color: color-mix(in srgb, var(--sp-primary) 70%, var(--sp-text)); }
    .field input, .field select { display: block; width: 100%; min-height: 32px; margin: 0; padding: 2px 0 6px; border: 0; background: transparent; outline: none; font-size: 16px; color: var(--sp-text); }
    .field select { appearance: none; padding-inline-end: 28px; cursor: pointer; }
    .field select option, .field select optgroup { color: var(--sp-text); background: var(--wz-card); }
    .field .trail { position: absolute; inset-inline-end: 10px; top: 18px; color: var(--wz-muted); pointer-events: none; }
    .field .suffix { display: flex; align-items: center; gap: 4px; font-size: 16px; color: var(--sp-text); }
    .field .suffix input { flex: 1; min-width: 0; }
    .field > label { display: block; cursor: inherit; }
    .helper { font-size: 12px; color: var(--wz-muted); padding: 4px 12px 0; }
    ha-area-picker, ha-entity-picker, ha-selector { display: block; }

    /* One compact row; the hint or upload note sits below it like a field helper. */
    .drop { display: flex; align-items: center; gap: 10px; min-height: 48px; padding-block: 4px; padding-inline: 12px 4px; border: 1.5px dashed var(--wz-divider); border-radius: 12px; }
    .drop.has { border-style: solid; padding-inline-start: 6px; }
    .drop.over { border-color: var(--sp-primary); background: var(--wz-tonal); }
    .drop:not(.has):focus-within, .drop .pick:focus-within { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
    .drop > label { display: flex; align-items: center; gap: 10px; flex: 1; align-self: stretch; cursor: pointer; }
    .drop ha-icon { --mdc-icon-size: 22px; color: var(--wz-tonal-fg); flex: none; }
    .drop .grow { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .drop .pick { cursor: pointer; }
    .drop img { width: 36px; height: 36px; border-radius: 8px; object-fit: cover; flex: none; }

    .caption { margin: 6px 0 0; font-size: 12px; font-weight: 400; letter-spacing: .05em; text-transform: uppercase; color: var(--wz-muted); }
    .rows { display: flex; flex-direction: column; gap: 8px; }
    .item { display: grid; grid-template-columns: 36px minmax(0, 1fr) auto; gap: 10px; align-items: center; padding: 8px 10px; border-radius: 10px; }
    .item.sugg { border: 1px solid var(--wz-divider); }
    .item.assigned { background: var(--wz-tonal); }
    .item .ic { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; background: var(--wz-off); color: var(--wz-muted); }
    .item.assigned .ic { background: var(--wz-card); color: var(--wz-tonal-fg); }
    .item.pending { grid-template-columns: minmax(0, 1fr) auto; padding: 0; }
    .add-another { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
    .role-menu { display: flex; flex-wrap: wrap; gap: 6px; }

    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 40px; padding: 0 18px; border: 0; border-radius: 20px; cursor: pointer;
      font-size: 14px; font-weight: 500; white-space: nowrap; background: transparent; color: var(--wz-tonal-fg); text-decoration: none; }
    .btn ha-icon { --mdc-icon-size: 18px; }
    .btn.filled { background: var(--sp-primary-strong); color: var(--text-primary-color, #fff); }
    .btn.text { padding: 0 12px; }
    .btn.text:hover:not(:disabled) { background: color-mix(in srgb, var(--sp-primary) 10%, transparent); }
    .btn.outline { border: 1px solid var(--wz-divider); }
    .btn.sm { min-height: 32px; padding: 0 14px; font-size: 13px; }
    .btn.flush { padding: 0; min-height: 32px; align-self: flex-start; }
    .btn:disabled { opacity: .5; cursor: default; }
    .iconbtn { width: 40px; height: 40px; display: inline-grid; place-items: center; border: 0; border-radius: 50%; background: transparent; cursor: pointer; color: var(--sp-text); }
    .iconbtn:hover { background: color-mix(in srgb, var(--sp-text) 6%, transparent); }

    .actions { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .actions .end { display: flex; gap: 10px; margin-inline-start: auto; }

    .review { display: flex; flex-direction: column; }
    .li { display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 10px 0; min-height: 60px; }
    .li + .li { border-top: 1px solid var(--wz-divider); }
    .li .ic { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; background: var(--wz-tonal); color: var(--wz-tonal-fg); }
    .li .p { font-size: 15px; }
    .li .s { font-size: 13px; color: var(--wz-muted); }
    .sections { display: flex; flex-direction: column; gap: 14px; margin-top: 12px; }

    .expander { display: block; border-radius: 12px; background: var(--wz-card); --expansion-panel-summary-padding: 4px 16px; --expansion-panel-content-padding: 0 16px; }
    ha-expansion-panel.expander .expander-body { padding: 12px 0 16px; }
    details.expander { border: 1px solid var(--wz-divider); }
    details.expander > summary { display: flex; align-items: center; gap: 14px; padding: 12px 16px; min-height: 56px; cursor: pointer; list-style: none; }
    details.expander > summary::-webkit-details-marker { display: none; }
    .summary-text { display: flex; flex-direction: column; min-width: 0; flex: 1; }
    .summary-title { font-weight: 500; }
    .summary-sub { font-size: 12.5px; color: var(--wz-muted); }
    details.expander > .expander-body { padding: 0 16px 16px; }
    .expander-body { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
    .expander-body h3 { margin: 4px 0 0; font-size: 14px; font-weight: 500; }
    .thr { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; border: 0; margin: 0; padding: 0; min-width: 0; }
    .thr legend { padding: 0; margin-bottom: 8px; font-size: 14px; font-weight: 500; }
    .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; align-items: start; }
    .search { display: flex; gap: 10px; align-items: flex-start; }
    .search .field { flex: 1; }
    .search .btn { margin-top: 8px; }
    .results { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
    .results li { display: flex; flex-direction: column; gap: 2px; padding: 8px 12px; border: 1px solid var(--wz-divider); border-radius: 10px; }
    .results li:hover { border-color: var(--sp-primary); }
    .results button { text-align: start; padding: 0; border: 0; background: transparent; cursor: pointer; font-weight: 500; color: var(--wz-tonal-fg); }
    .results small { color: var(--wz-muted); font-size: 12px; }
    .preview { border: 1px solid var(--wz-divider); border-radius: 10px; padding: 12px 14px; }
    .preview article { display: flex; flex-direction: column; gap: 6px; }
    .preview h3, .preview h4 { margin: 4px 0 0; font-size: 14px; font-weight: 500; }
    .preview dl { display: grid; grid-template-columns: minmax(90px, 1fr) 2fr; gap: 2px 12px; margin: 0; font-size: 13px; }
    .preview dt { color: var(--wz-muted); }
    .preview dd { margin: 0; }
    .preview details > summary { cursor: pointer; font-size: 13px; color: var(--primary-color); padding: 4px 0; }
    .preview details[open] > summary { margin-bottom: 6px; }
    .preview .muted { color: var(--wz-muted); }
    .check { display: flex; align-items: center; gap: 10px; font-weight: 500; cursor: pointer; }
    .check input { width: 20px; height: 20px; margin: 0; accent-color: var(--sp-primary-strong); }
    .species-chip { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 10px; background: var(--wz-tonal); }
    .species-chip .grow { flex: 1; min-width: 0; }

    ha-alert { display: block; }
    .alert { display: flex; gap: 12px; align-items: flex-start; padding: 12px 14px; border-radius: 8px; font-size: 13.5px; color: var(--sp-text); }
    .alert.warning { background: color-mix(in srgb, var(--sp-warning) 18%, transparent); }
    .alert.info { background: color-mix(in srgb, var(--sp-info) 14%, transparent); }
    .alert.warning > ha-icon { color: color-mix(in srgb, var(--sp-warning) 60%, var(--sp-text)); }
    .alert.info > ha-icon { color: color-mix(in srgb, var(--sp-info) 60%, var(--sp-text)); }
    .alert b { font-weight: 500; }
    .alert-links { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 6px; }
    .alert-links a, a.link { color: var(--wz-tonal-fg); font-weight: 500; }
    .error { padding: 12px 14px; border-radius: 8px; border-inline-start: 4px solid var(--sp-error); background: color-mix(in srgb, var(--sp-error) 8%, transparent); color: var(--sp-text); }
    .notice { padding: 12px 14px; border-radius: 8px; border-inline-start: 4px solid var(--sp-warning); background: color-mix(in srgb, var(--sp-warning) 10%, transparent); }
    .status:empty { display: none; }

    .done { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 36px 20px; text-align: center; }
    .done .big { width: 72px; height: 72px; border-radius: 50%; display: grid; place-items: center;
      background: color-mix(in srgb, var(--sp-success) 16%, transparent); color: color-mix(in srgb, var(--sp-success) 55%, var(--sp-text)); }
    .done .big ha-icon { --mdc-icon-size: 40px; }
    .done h2 { margin: 6px 0 0; }
    .done p { max-width: 46ch; color: var(--wz-muted); }
    .done .row { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 8px; }

    @container (max-width: 600px) {
      .stepline .all { display: none; }
      .card { padding: 16px; }
      .thr, .two { grid-template-columns: minmax(0, 1fr); }
      /* The action row stays reachable at the bottom of the screen while the step scrolls. */
      .actions { position: sticky; bottom: 0; z-index: 2; padding: 10px 0 calc(10px + env(safe-area-inset-bottom, 0px)); background: var(--primary-background-color, var(--wz-card)); }
    }
  `
], G([A({ attribute: !1 })], X.prototype, "hass", void 0), G([A({ attribute: !1 })], X.prototype, "capabilities", void 0), G([A({ attribute: !1 })], X.prototype, "areas", void 0), G([A({ attribute: !1 })], X.prototype, "entities", void 0), G([A({ attribute: !1 })], X.prototype, "devices", void 0), G([A({ attribute: !1 })], X.prototype, "states", void 0), G([A({ type: Boolean })], X.prototype, "blocked", void 0), G([A({ type: Number })], X.prototype, "navigationContext", void 0), G([A()], X.prototype, "photoStatus", void 0), G([j()], X.prototype, "step", void 0), G([j()], X.prototype, "busy", void 0), G([j()], X.prototype, "error", void 0), G([j()], X.prototype, "name", void 0), G([j()], X.prototype, "area", void 0), G([j()], X.prototype, "photo", void 0), G([j()], X.prototype, "photoUrl", void 0), G([j()], X.prototype, "photoError", void 0), G([j()], X.prototype, "photoChecking", void 0), G([j()], X.prototype, "dragging", void 0), G([j()], X.prototype, "moisture", void 0), G([j()], X.prototype, "extras", void 0), G([j()], X.prototype, "pendingRole", void 0), G([j()], X.prototype, "roleMenu", void 0), G([j()], X.prototype, "expanded", void 0), G([j()], X.prototype, "opened", void 0), G([j()], X.prototype, "query", void 0), G([j()], X.prototype, "results", void 0), G([j()], X.prototype, "searched", void 0), G([j()], X.prototype, "preview", void 0), G([j()], X.prototype, "accepted", void 0), G([j()], X.prototype, "speciesError", void 0), G([j()], X.prototype, "common", void 0), G([j()], X.prototype, "latin", void 0), G([j()], X.prototype, "acquired", void 0), G([j()], X.prototype, "placement", void 0), G([j()], X.prototype, "category", void 0), G([j()], X.prototype, "tagText", void 0), G([j()], X.prototype, "draft", void 0), G([j()], X.prototype, "finalRequest", void 0), G([j()], X.prototype, "rejected", void 0), G([j()], X.prototype, "created", void 0), customElements.get("smart-plants-wizard") || customElements.define("smart-plants-wizard", X);
function kp(e) {
	let t = e.find((e) => e.platform === "smart_plants" && e.unique_id === "smart_plants:all_plants");
	return t && !t.disabled_by ? t.entity_id : null;
}
var Ap = [
	0,
	15,
	30,
	60,
	120
], jp = "smart_plants_", Mp = [
	"needs_water",
	"problems",
	"care_tasks"
], Np = /* @__PURE__ */ new Set([
	"send_message",
	"notify",
	"persistent_notification"
]), Pp = new Uint32Array([
	0x428a2f98,
	0x71374491,
	0xb5c0fbcf,
	0xe9b5dba5,
	961987163,
	0x59f111f1,
	0x923f82a4,
	0xab1c5ed5,
	0xd807aa98,
	310598401,
	607225278,
	0x550c7dc3,
	0x72be5d74,
	0x80deb1fe,
	0x9bdc06a7,
	0xc19bf174,
	0xe49b69c1,
	0xefbe4786,
	0xfc19dc6,
	604807628,
	770255983,
	0x4a7484aa,
	0x5cb0a9dc,
	0x76f988da,
	0x983e5152,
	0xa831c66d,
	0xb00327c8,
	0xbf597fc7,
	0xc6e00bf3,
	0xd5a79147,
	0x6ca6351,
	338241895,
	666307205,
	773529912,
	0x4d2c6dfc,
	0x53380d13,
	0x650a7354,
	0x766a0abb,
	0x81c2c92e,
	0x92722c85,
	0xa2bfe8a1,
	0xa81a664b,
	0xc24b8b70,
	0xc76c51a3,
	0xd192e819,
	0xd6990624,
	0xf40e3585,
	275423344,
	430227734,
	506948616,
	659060556,
	883997877,
	958139571,
	0x4ed8aa4a,
	0x5b9cca4f,
	0x682e6ff3,
	0x748f82ee,
	0x78a5636f,
	0x84c87814,
	0x8cc70208,
	0x90befffa,
	0xa4506ceb,
	0xbef9a3f7,
	0xc67178f2
]);
function Fp(e) {
	let t = new TextEncoder().encode(e), n = Math.ceil((t.length + 9) / 64) * 64, r = new Uint8Array(n);
	r.set(t), r[t.length] = 128;
	let i = new DataView(r.buffer);
	i.setUint32(n - 8, Math.floor(t.length / 536870912)), i.setUint32(n - 4, t.length * 8);
	let a = new Uint32Array([
		0x6a09e667,
		0xbb67ae85,
		0x3c6ef372,
		0xa54ff53a,
		0x510e527f,
		0x9b05688c,
		528734635,
		0x5be0cd19
	]), o = /* @__PURE__ */ new Uint32Array(64), s = (e, t) => e >>> t | e << 32 - t;
	for (let e = 0; e < n; e += 64) {
		for (let t = 0; t < 16; t++) o[t] = i.getUint32(e + t * 4);
		for (let e = 16; e < 64; e++) {
			let t = s(o[e - 15], 7) ^ s(o[e - 15], 18) ^ o[e - 15] >>> 3, n = s(o[e - 2], 17) ^ s(o[e - 2], 19) ^ o[e - 2] >>> 10;
			o[e] = o[e - 16] + t + o[e - 7] + n;
		}
		let [t, n, r, c, l, u, d, f] = [...a];
		for (let e = 0; e < 64; e++) {
			let i = f + (s(l, 6) ^ s(l, 11) ^ s(l, 25)) + (l & u ^ ~l & d) + Pp[e] + o[e] >>> 0, a = (s(t, 2) ^ s(t, 13) ^ s(t, 22)) + (t & n ^ t & r ^ n & r) >>> 0;
			f = d, d = u, u = l, l = c + i >>> 0, c = r, r = n, n = t, t = i + a >>> 0;
		}
		[
			t,
			n,
			r,
			c,
			l,
			u,
			d,
			f
		].forEach((e, t) => {
			a[t] = a[t] + e;
		});
	}
	return [...a].map((e) => e.toString(16).padStart(8, "0")).join("");
}
function Ip(e, t) {
	let n = `${jp}${e}`;
	return t ? `${n}_${Fp([...t].sort().join(",")).slice(0, 8)}` : n;
}
var Lp = (e) => `${e.slice(0, 5)}:00`, Rp = (e) => e % 60 == 0 ? { hours: e / 60 } : { minutes: e };
function zp(e, t) {
	if (t === 0) return e.t("notifications.delay_none");
	let n = t % 60 == 0;
	return new Intl.NumberFormat(e.language, {
		style: "unit",
		unit: n ? "hour" : "minute",
		unitDisplay: "long"
	}).format(n ? t / 60 : t);
}
function Bp(e, t, n, r) {
	switch (e.kind) {
		case "entity": return {
			action: "notify.send_message",
			target: { entity_id: e.entityId },
			data: {
				title: n,
				message: r
			}
		};
		case "service": return {
			action: `notify.${e.service}`,
			data: {
				title: n,
				message: r
			}
		};
		case "persistent": return {
			action: "persistent_notification.create",
			data: {
				title: n,
				message: r,
				notification_id: t === "needs_water" ? `${jp}${t}_{{ trigger.device_id }}` : `${jp}${t}`
			}
		};
	}
}
function Vp(e, t) {
	let n = Ip(e.kind, e.plantDeviceIds), r = e.plantDeviceIds ? { target: { device_id: [...e.plantDeviceIds].sort() } } : e.allPlantsEntityId ? { target: { entity_id: [e.allPlantsEntityId] } } : {};
	return e.kind === "daily_report" ? {
		alias: t.t("notifications.alias_daily"),
		description: t.t("notifications.description_daily"),
		mode: "single",
		triggers: [{
			trigger: "time",
			at: Lp(e.time),
			id: n
		}],
		conditions: [{
			condition: "smart_plants.needs_attention",
			...r,
			options: {
				include: [...Mp],
				include_snoozed: !1
			}
		}],
		actions: [{
			action: "smart_plants.get_report",
			...r,
			data: {
				include: [...Mp],
				include_snoozed: !1,
				language: t.language
			},
			response_variable: "report"
		}, Bp(e.target, e.kind, "{{ report.title }}", "{{ report.message }}")]
	} : {
		alias: t.t("notifications.alias_water"),
		description: e.delayMinutes ? t.t("notifications.description_water", { delay: zp(t, e.delayMinutes) }) : t.t("notifications.description_water_now"),
		mode: "queued",
		max: 20,
		triggers: [{
			trigger: "smart_plants.needs_water",
			id: n,
			...r,
			options: {
				behavior: "each",
				...e.delayMinutes ? { for: Rp(e.delayMinutes) } : {},
				include_snoozed: !1
			}
		}],
		...e.quiet ? { conditions: [{
			condition: "not",
			conditions: [{
				condition: "time",
				after: Lp(e.quiet.from),
				before: Lp(e.quiet.to)
			}]
		}] } : {},
		actions: [Bp(e.target, e.kind, t.t("notifications.msg_water_title", { plant: "{{ trigger.plant }}" }), t.t("notifications.msg_water_body"))]
	};
}
function Hp(e, t) {
	let n = (e, t) => e.label.localeCompare(t.label), r = Object.values(e).filter((e) => e.entity_id.startsWith("notify.")).map((e) => ({
		kind: "entity",
		entityId: e.entity_id,
		label: typeof e.attributes.friendly_name == "string" && e.attributes.friendly_name ? e.attributes.friendly_name : e.entity_id
	})).sort(n), i = Object.keys(t?.notify ?? {}).filter((e) => !Np.has(e)).map((e) => ({
		kind: "service",
		service: e,
		label: e
	})).sort(n);
	return [
		...r,
		...i,
		{ kind: "persistent" }
	];
}
function Up(e) {
	return e.kind === "entity" ? `entity:${e.entityId}` : e.kind === "service" ? `service:${e.service}` : "persistent";
}
function Wp(e) {
	if (!e || typeof e != "object") return null;
	let t = e.triggers ?? e.trigger, n = Array.isArray(t) ? t : t ? [t] : [];
	for (let e of n) {
		let t = e && typeof e == "object" ? e.id : void 0;
		if (typeof t == "string" && t.startsWith("smart_plants_")) return t;
	}
	return null;
}
function Gp(e, t) {
	if (!/_[0-9a-f]{8}$/.test(t)) return null;
	let n = e && typeof e == "object" ? e : {}, r = (e) => Array.isArray(e) ? e : e ? [e] : [], i = (e) => r(e).filter((e) => typeof e == "string" && e !== "");
	for (let [e, t] of [
		["triggers", "trigger"],
		["conditions", "condition"],
		["actions", "action"]
	]) for (let a of r(n[e] ?? n[t])) {
		if (!a || typeof a != "object") continue;
		let e = a, t = e.trigger ?? e.platform ?? e.condition ?? e.action ?? e.service;
		if (typeof t != "string" || !t.startsWith("smart_plants")) continue;
		let n = e.target && typeof e.target == "object" ? e.target.device_id : void 0, r = [.../* @__PURE__ */ new Set([...i(n), ...i(e.device_id)])];
		if (r.length) return r.sort();
	}
	return [];
}
function Kp(e, t, n, r) {
	if (!t) return e.t("notifications.covers_all");
	let i = n.filter((e) => r.some((n) => t.includes(n.id) && n.identifiers.some(([t, n]) => t === "smart_plants" && n === e.id))).map((e) => e.name).sort((t, n) => t.localeCompare(n, e.language));
	return i.length ? e.t("notifications.covers", { plants: new Intl.ListFormat(e.language, { type: "conjunction" }).format(i) }) : e.t("notifications.covers_none");
}
async function qp(e, t, n = 8, r) {
	let i = Array(t.length).fill(null), a = 0;
	return await Promise.all(Array.from({ length: Math.min(n, t.length) }, async () => {
		for (; !r?.aborted && a < t.length;) {
			let n = a++, r = t[n];
			try {
				let t = await e.connection.sendMessagePromise({
					type: "automation/config",
					entity_id: r
				}), a = Wp(t?.config);
				a && (i[n] = {
					entityId: r,
					marker: a,
					deviceIds: Gp(t?.config, a)
				});
			} catch {}
		}
	})), i.filter((e) => e !== null);
}
function Jp(e, t, n) {
	let r = location.href;
	e.dispatchEvent(new CustomEvent("hass-automation-editor", {
		detail: { data: t },
		bubbles: !0,
		composed: !0
	})), requestAnimationFrame(() => {
		location.href === r && (history.pushState(null, "", "/config/automation/edit/new"), window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: !1 } })), n());
	});
}
// src/views/notifications.ts
var Yp, Xp, Zp = class extends k {
	constructor(...e) {
		super(...e), this.plants = [], this.devices = [], this.entities = [], this.states = {}, this.plantId = null, this._draft = {
			kind: "daily_report",
			time: "08:00",
			delayMinutes: 30,
			quiet: !1,
			quietFrom: "22:00",
			quietTo: "07:00",
			allPlants: !0,
			plantIds: /* @__PURE__ */ new Set(),
			target: "",
			error: ""
		}, this.found = null;
	}
	connectedCallback() {
		super.connectedCallback(), this.plantId && !this.hasUpdated && (this._draft = {
			...this._draft,
			allPlants: !1,
			plantIds: /* @__PURE__ */ new Set([this.plantId])
		});
	}
	firstUpdated() {
		fc(this.shadowRoot?.querySelector("dialog")), this.shadowRoot?.querySelector("h2")?.focus();
	}
	updated() {
		let e = this.shadowRoot?.querySelector("#water-delay");
		e && (e.value = String(this._draft.delayMinutes));
		let t = this.shadowRoot?.querySelector("#send-to"), n = this._targets();
		t && (t.value = Up(n.find((e) => Up(e) === this._draft.target) ?? n[0]));
	}
	_close() {
		pc(this.shadowRoot?.querySelector("dialog")), this.dispatchEvent(new CustomEvent("notifications-close"));
	}
	_trapFocus(e) {
		if (e.key !== "Tab") return;
		let t = [...e.currentTarget.querySelectorAll("button:not([disabled]),a[href],input:not([disabled]),select:not([disabled])")], n = t[0], r = t.at(-1), i = this.shadowRoot?.activeElement;
		e.shiftKey && (i === n || i?.matches("#notifications-title")) ? (e.preventDefault(), r?.focus()) : !e.shiftKey && i === r && (e.preventDefault(), n?.focus());
	}
	_edit(e) {
		this._draft = {
			...this._draft,
			error: "",
			...e
		};
	}
	_targets() {
		return Hp(this.states, this.hass?.services);
	}
	_choosable() {
		return this.plants.map((e) => ({
			id: e.id,
			name: e.name,
			deviceId: da(e, this.devices)?.id ?? ""
		})).filter((e) => e.deviceId).sort((e, t) => e.name.localeCompare(t.name));
	}
	_deviceIds() {
		return this._draft.allPlants ? null : this._choosable().filter((e) => this._draft.plantIds.has(e.id)).map((e) => e.deviceId);
	}
	_open() {
		let e = this._draft, t = this._deviceIds();
		if (t && !t.length) {
			this._edit({ error: this.l.t("notifications.error_no_plants") }), this.updateComplete.then(() => this.shadowRoot?.querySelector(".plant-choices input")?.focus());
			return;
		}
		let n = this._targets(), r = n.find((t) => Up(t) === e.target) ?? n[0], i = Vp({
			kind: e.kind,
			time: e.time,
			delayMinutes: e.delayMinutes,
			quiet: e.kind === "needs_water" && e.quiet ? {
				from: e.quietFrom,
				to: e.quietTo
			} : null,
			plantDeviceIds: t,
			allPlantsEntityId: kp(this.entities),
			target: r
		}, this.l), a = this.l, o = this.getRootNode().host ?? this, s = (e) => o.dispatchEvent(new CustomEvent("hass-notification", {
			bubbles: !0,
			composed: !0,
			detail: {
				message: e,
				duration: 8e3
			}
		}));
		Jp(this, i, () => s(a.t("notifications.editor_fallback"))), this._close();
	}
	render() {
		let e = this.l, t = this._draft, n = this._targets(), r = n.filter((e) => e.kind === "entity"), i = n.filter((e) => e.kind === "service"), a = n.find((e) => Up(e) === t.target) ?? n[0], o = this._choosable(), s = this._deviceIds(), c = (!s || s.length > 0) && (this.found ?? []).some((e) => e.marker === Ip(t.kind, s) && this.states[e.entityId]), l = (e, t) => D`<option value=${Up(e)} ?selected=${Up(e) === Up(a)}>${t}</option>`;
		return D`<dialog class="care-dialog notifications-dialog" aria-labelledby="notifications-title" aria-describedby="notifications-intro" @cancel=${(e) => {
			e.preventDefault(), this._close();
		}} @focusin=${mc} @close=${(e) => hc(e, () => this._close())} @keydown=${(e) => this._trapFocus(e)}>
      <h2 id="notifications-title" tabindex="-1">${e.t("notifications.add_title")}</h2>
      <div class="dialog-body">
        <p class="muted hint" id="notifications-intro">${e.t("notifications.intro")}</p>
        <fieldset class="choices"><legend class="field-label">${e.t("notifications.kind")}</legend>
          <div class="preset">
            <label class="check"><input type="radio" name="notification-kind" value="daily_report" .checked=${t.kind === "daily_report"} aria-describedby="daily-help" @change=${() => this._edit({ kind: "daily_report" })}>
              <span class="choice-text"><span>${e.t("notifications.daily")}</span><span class="small muted" id="daily-help">${e.t("notifications.daily_help")}</span></span></label>
            ${t.kind === "daily_report" ? D`<div class="preset-fields"><label>${e.t("notifications.daily_time")}<input id="daily-time" type="time" required .value=${t.time} @change=${(e) => this._edit({ time: e.target.value || "08:00" })}></label></div>` : O}
          </div>
          <div class="preset">
            <label class="check"><input type="radio" name="notification-kind" value="needs_water" .checked=${t.kind === "needs_water"} @change=${() => this._edit({ kind: "needs_water" })}>
              <span class="choice-text"><span>${e.t("notifications.water")}</span></span></label>
            ${t.kind === "needs_water" ? D`<div class="preset-fields">
              <label>${e.t("notifications.water_delay")}<select id="water-delay" @change=${(e) => this._edit({ delayMinutes: Number(e.target.value) })}>
                ${Ap.map((n) => D`<option value=${String(n)} ?selected=${t.delayMinutes === n}>${zp(e, n)}</option>`)}</select></label>
              <label class="check"><input type="checkbox" .checked=${t.quiet} aria-describedby="quiet-help" @change=${(e) => this._edit({ quiet: e.target.checked })}>
                <span class="choice-text"><span>${e.t("notifications.quiet")}</span><span class="small muted" id="quiet-help">${e.t("notifications.quiet_help")}</span></span></label>
              ${t.quiet ? D`<label>${e.t("notifications.quiet_from")}<input id="quiet-from" type="time" required .value=${t.quietFrom} @change=${(e) => this._edit({ quietFrom: e.target.value || "22:00" })}></label>
                <label>${e.t("notifications.quiet_to")}<input id="quiet-to" type="time" required .value=${t.quietTo} @change=${(e) => this._edit({ quietTo: e.target.value || "07:00" })}></label>` : O}
            </div>` : O}
          </div>
        </fieldset>
        <fieldset class="choices"><legend class="field-label">${e.t("notifications.plants")}</legend>
          <label class="check"><input type="radio" name="notification-plants" value="all" .checked=${t.allPlants} @change=${() => this._edit({ allPlants: !0 })}><span>${e.t("notifications.plants_all")}</span></label>
          <label class="check"><input type="radio" name="notification-plants" value="choose" .checked=${!t.allPlants} ?disabled=${!o.length} @change=${() => this._edit({ allPlants: !1 })}><span>${e.t("notifications.plants_choose")}</span></label>
          ${t.allPlants ? O : D`<div class="plant-choices">${o.map((e) => D`<label class="check"><input type="checkbox" .checked=${t.plantIds.has(e.id)} aria-invalid=${t.error ? "true" : "false"} aria-describedby=${t.error ? "plants-error" : O}
              @change=${(n) => {
			let r = new Set(t.plantIds);
			n.target.checked ? r.add(e.id) : r.delete(e.id), this._edit({ plantIds: r });
		}}><span>${e.name}</span></label>`)}
            ${t.error ? D`<span class="error-text small" id="plants-error" role="alert">${t.error}</span>` : O}</div>`}
        </fieldset>
        <label>${e.t("notifications.send_to")}<select id="send-to" @change=${(e) => this._edit({ target: e.target.value })}>
          ${r.length ? D`<optgroup label=${e.t("notifications.group_entities")}>${r.map((e) => l(e, e.kind === "entity" ? e.label : ""))}</optgroup>` : O}
          ${i.length ? D`<optgroup label=${e.t("notifications.group_services")}>${i.map((e) => l(e, e.kind === "service" ? e.label : ""))}</optgroup>` : O}
          ${l({ kind: "persistent" }, e.t("notifications.persistent"))}
        </select></label>
        ${c ? D`<p class="hint" role="status">${e.t("notifications.exists")}</p>` : O}
        <p class="small muted hint">${e.t("notifications.yaml_help")}</p>
        <div class="actions dialog-actions"><span class="spacer"></span>
          <button type="button" @click=${() => this._close()}>${e.t("common.cancel")}</button>
          <button type="button" class="primary" @click=${() => this._open()}>${e.t("notifications.open_editor")}</button></div>
      </div></dialog>`;
	}
};
Yp = Zp, Yp.styles = [
	W,
	Sp,
	Of,
	d`
    .choice-text { display: flex; flex-direction: column; min-width: 0; }
    .care-dialog h3 { margin: 4px 0 0; font-size: 1rem; }
    .preset { display: flex; flex-direction: column; gap: 8px; }
    .preset-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr)); gap: 12px; padding-inline-start: 34px; }
    .preset-fields .check { grid-column: 1 / -1; }
    .preset-fields .check input, .plant-choices .check input { flex: 0 0 24px; width: 24px; height: 24px; min-height: 24px; }
    .plant-choices { display: flex; flex-direction: column; gap: 4px; padding-inline-start: 34px; }
    .plant-choices .check, .choices .check { margin: 4px 0; }
    .hint { margin: 0; }
    @media (max-width: 600px) { .preset-fields, .plant-choices { padding-inline-start: 0; } .preset-fields { grid-template-columns: 1fr; } }
  `
], G([A({ attribute: !1 })], Zp.prototype, "hass", void 0), G([A({ attribute: !1 })], Zp.prototype, "l", void 0), G([A({ attribute: !1 })], Zp.prototype, "plants", void 0), G([A({ attribute: !1 })], Zp.prototype, "devices", void 0), G([A({ attribute: !1 })], Zp.prototype, "entities", void 0), G([A({ attribute: !1 })], Zp.prototype, "states", void 0), G([A({ attribute: !1 })], Zp.prototype, "plantId", void 0), G([j()], Zp.prototype, "_draft", void 0), G([A({ attribute: !1 })], Zp.prototype, "found", void 0);
var Qp = class extends k {
	constructor(...e) {
		super(...e), this.plants = [], this.devices = [], this.states = {}, this.found = null, this._toggling = /* @__PURE__ */ new Set(), this._toggleError = null;
	}
	_add(e) {
		this.dispatchEvent(new CustomEvent("notifications-add", { detail: { trigger: e } }));
	}
	_link(e) {
		e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (e.preventDefault(), history.pushState(null, "", e.currentTarget.getAttribute("href")), window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: !1 } })));
	}
	async _toggle(e, t) {
		let n = t.checked, r = this.hass;
		if (r && !this._toggling.has(e)) {
			this._toggling = /* @__PURE__ */ new Set([...this._toggling, e]), this._toggleError = null;
			try {
				await r.connection.sendMessagePromise({
					type: "call_service",
					domain: "automation",
					service: n ? "turn_on" : "turn_off",
					target: { entity_id: e }
				});
			} catch (r) {
				t.checked = this.states[e]?.state === "on";
				let i = this.states[e], a = typeof i?.attributes.friendly_name == "string" && i.attributes.friendly_name ? i.attributes.friendly_name : e, o = r && typeof r == "object" && "message" in r && typeof r.message == "string" && r.message ? r.message : this.l.t("api_error.unknown");
				this._toggleError = {
					entityId: e,
					message: this.l.t(n ? "notifications.toggle_on_failed" : "notifications.toggle_off_failed", {
						name: a,
						error: o
					})
				};
			} finally {
				let t = new Set(this._toggling);
				t.delete(e), this._toggling = t;
			}
		}
	}
	render() {
		let e = this.l;
		if (!this.found) return D`<p class="muted" role="status">${e.t("notifications.loading")}</p>`;
		let t = this.found.map((e) => ({
			...e,
			state: this.states[e.entityId]
		})).filter((e) => e.state);
		return t.length ? D`<div class="notify-page"><section class="existing" aria-labelledby="notifications-existing">
      <h2 id="notifications-existing">${e.t("notifications.existing")}</h2>
      <ul class="notify-list">${t.map(({ entityId: t, state: n, deviceIds: r }) => {
			let i = typeof n.attributes.friendly_name == "string" && n.attributes.friendly_name ? n.attributes.friendly_name : t, a = n.attributes.last_triggered, o = n.attributes.id, s = typeof a == "string" && a ? e.t("notifications.last_sent", { time: on(e, a) }) : e.t("notifications.never_sent");
			return D`<li>
          <input class="switch" type="checkbox" role="switch" aria-label=${i} aria-describedby=${`sent-${t}`} .checked=${n.state === "on"} ?disabled=${this._toggling.has(t) || n.state === "unavailable"}
            @change=${(e) => void this._toggle(t, e.target)}>
          <span class="row-text"><span>${i}</span><span class="small muted"><span class="covers">${Kp(e, r, this.plants, this.devices)}</span> · <span id=${`sent-${t}`}>${s}</span></span></span>
          ${typeof o == "string" && o ? D`<a href=${`/config/automation/edit/${encodeURIComponent(o)}`} @click=${(e) => this._link(e)} aria-label=${e.t("notifications.edit_label", { name: i })}>${e.t("notifications.edit")}</a>` : D`<span></span>`}
          ${this._toggleError?.entityId === t ? D`<span class="error-text small toggle-error" role="alert">${this._toggleError.message}</span>` : O}
        </li>`;
		})}</ul></section>
      <div class="actions"><button type="button" class="primary" @click=${(e) => this._add(e.currentTarget)}>${e.t("notifications.add")}</button></div></div>` : D`<div class="notify-page"><section class="notify-empty" aria-labelledby="notifications-empty">
      <span class="notify-empty-icon" aria-hidden="true"><ha-icon icon="mdi:bell-outline"></ha-icon></span>
      <div class="row-text"><h2 id="notifications-empty">${e.t("notifications.empty_heading")}</h2>
        <p class="small muted">${e.t("notifications.empty_body")}</p>
        <div><button type="button" class="primary" @click=${(e) => this._add(e.currentTarget)}>${e.t("notifications.empty_action")}</button></div></div>
    </section></div>`;
	}
};
Xp = Qp, Xp.styles = [
	W,
	Sp,
	d`
    .notify-list { list-style: none; padding: 0; margin: 0; border: 1px solid var(--divider-color, #ddd); border-radius: 12px; }
    .notify-list li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 4px 12px; align-items: center; padding: 10px 14px; margin: 0; }
    .notify-list li + li { border-top: 1px solid var(--divider-color, #ddd); }
    /* A native checkbox drawn like Home Assistant's own switch: a track with a
       thumb that slides to the end when on. It uses the same theme colours, so
       it follows light and dark themes. The input stays native so its label,
       description, Space key and focus ring work as for any checkbox. */
    .notify-list .switch {
      --track: var(--ha-switch-background-color, var(--ha-color-fill-disabled-quiet-resting, var(--secondary-background-color, #f3f3f3)));
      --edge: var(--ha-switch-border-color, var(--ha-color-border-neutral-normal, #989898));
      --thumb: var(--ha-switch-thumb-background-color, var(--ha-color-on-neutral-normal, #5e5e5e));
      appearance: none; -webkit-appearance: none; box-sizing: border-box; flex: none;
      width: 48px; height: 24px; min-height: 24px; margin: 0; border: 1px solid var(--edge); border-radius: 12px; cursor: pointer;
      background: radial-gradient(circle closest-side, var(--thumb) 8.5px, transparent 9px) no-repeat 0 50% / 22px 22px, var(--track);
      transition: background-position 150ms ease, background-color 150ms ease, border-color 150ms ease;
    }
    .notify-list .switch:checked {
      --track: var(--ha-switch-checked-background-color, var(--ha-color-fill-primary-normal-resting, #dff3fc));
      --edge: var(--ha-switch-checked-border-color, var(--ha-color-border-primary-loud, var(--primary-color, #009ac7)));
      --thumb: var(--ha-switch-checked-thumb-background-color, var(--ha-color-on-primary-normal, var(--primary-color, #009ac7)));
      background-position: 100% 50%, 0 0;
    }
    .notify-list .switch:dir(rtl) { background-position: 100% 50%, 0 0; }
    .notify-list .switch:checked:dir(rtl) { background-position: 0 50%, 0 0; }
    .notify-list .switch:disabled { opacity: var(--ha-switch-disabled-opacity, 0.3); cursor: not-allowed; }
    @media (prefers-reduced-motion: reduce) { .notify-list .switch { transition: none; } }
    @media (forced-colors: active) {
      .notify-list .switch { forced-color-adjust: none; --track: Canvas; --edge: CanvasText; --thumb: CanvasText; }
      .notify-list .switch:checked { --edge: Highlight; --thumb: Highlight; }
      .notify-list .switch:disabled { --edge: GrayText; --thumb: GrayText; opacity: 1; }
    }
    .notify-list .row-text { display: flex; flex-direction: column; min-width: 0; }
    .existing { padding: 0; border: 0; margin: 0; background: none; }
    .notify-empty { display: flex; gap: 12px; align-items: flex-start; margin: 0; background: none; padding: 12px 14px; border: 1px solid var(--divider-color, #ddd); border-radius: 12px; }
    .notify-empty-icon { flex: none; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%;
      background: color-mix(in srgb, var(--primary-color, #009ac7) 12%, transparent); color: var(--primary-color, #009ac7); }
    .notify-empty h2 { margin: 0; }
    .notify-empty p { margin: 2px 0 8px; }
    .notify-list a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 8px; }
    .notify-list .toggle-error { grid-column: 1 / -1; }
    .notify-page { display: flex; flex-direction: column; gap: 16px; max-width: 760px; }
    .existing h2 { margin: 0 0 8px; font-size: 1rem; font-weight: 500; }
    .notify-page .actions { margin: 0; }
  `
], G([A({ attribute: !1 })], Qp.prototype, "hass", void 0), G([A({ attribute: !1 })], Qp.prototype, "l", void 0), G([A({ attribute: !1 })], Qp.prototype, "plants", void 0), G([A({ attribute: !1 })], Qp.prototype, "devices", void 0), G([A({ attribute: !1 })], Qp.prototype, "states", void 0), G([A({ attribute: !1 })], Qp.prototype, "found", void 0), G([j()], Qp.prototype, "_toggling", void 0), G([j()], Qp.prototype, "_toggleError", void 0), customElements.get("smart-plants-notifications-page") || customElements.define("smart-plants-notifications-page", Qp), customElements.get("smart-plants-notifications") || customElements.define("smart-plants-notifications", Zp);
// src/views/archive.ts
var $p;
function em(e, t) {
	let n = new Date(e), r = new Date(t);
	if (Number.isNaN(n.getTime()) || Number.isNaN(r.getTime()) || r < n) return 0;
	let i = (r.getUTCFullYear() - n.getUTCFullYear()) * 12 + r.getUTCMonth() - n.getUTCMonth();
	return r.getUTCDate() < n.getUTCDate() && --i, Math.max(0, i);
}
function tm(e, t) {
	let n = new Date(e).getTime(), r = new Date(t).getTime();
	return Number.isNaN(n) || Number.isNaN(r) || r < n ? 0 : Math.floor((r - n) / 864e5);
}
function nm(e, t, n) {
	if (t === 0 && n !== void 0) return n ? e.tn(n, "archive.days_one", "archive.days_other") : e.t("archive.less_than_day");
	let r = Math.floor(t / 12), i = t % 12, a = r ? e.tn(r, "archive.years_one", "archive.years_other") : "", o = i || !r ? e.tn(i, "archive.months_one", "archive.months_other") : "";
	return a && o ? e.t("archive.duration_both", {
		years: a,
		months: o
	}) : a || o;
}
function rm(e, t) {
	return /^\d{4}-\d{2}-\d{2}$/.test(t) ? e.date(t) : e.date(new Date(t).toISOString().slice(0, 10));
}
function im(e, t) {
	let n = new Date(t);
	return Number.isNaN(n.getTime()) ? t : new Intl.DateTimeFormat(e.language, {
		month: "short",
		year: "numeric",
		timeZone: "UTC"
	}).format(n);
}
function am(e, t) {
	let n = t.species?.snapshot;
	if (!n) return "";
	let r = ca(n, e.language);
	return [n.latin_name, r].filter(Boolean).join(" · ");
}
var Z = class extends k {
	constructor(...e) {
		super(...e), this.plantId = null, this.archivedCount = 0, this._list = null, this._detail = null, this._error = "", this._photos = {}, this._photoMeta = {}, this._dialog = null, this._check = null, this._name = "", this._shareSensors = !1, this._busy = !1, this._dialogError = "", this._careFilter = "all", this._viewer = null, this._viewerReturn = null, this._request = 0, this._photoRequests = /* @__PURE__ */ new Map();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._cancelPhotos(), this._photos = {}, this._request++;
	}
	willUpdate(e) {
		e.has("plantId") && (this._cancelPhotos(), this._viewer = null, this._viewerReturn = null, this._careFilter = "all"), (e.has("plantId") || e.has("hass") && !e.get("hass") && this.hass || e.has("archivedCount") && e.get("archivedCount") !== void 0 && !this.plantId) && this._load();
	}
	updated(e) {
		e.has("_dialog") && this._dialog && (fc(this.shadowRoot?.querySelector("dialog")), this.shadowRoot?.querySelector("dialog h2")?.focus());
	}
	_friendly(e) {
		let t = e instanceof L ? `api_error.${e.code}` : "";
		return this.l.t(B(t) ? t : "api_error.unknown");
	}
	async _load() {
		let e = this.hass;
		if (!e) return;
		let t = ++this._request, n = this.plantId;
		this._error = "";
		try {
			if (n) {
				this._detail = null;
				let r = await z.archiveGet(e, n);
				if (t !== this._request) return;
				this._detail = r;
			} else {
				let { plants: n, photoMeta: r } = await z.archiveList(e);
				if (t !== this._request) return;
				this._list = n, this._photoMeta = {
					...this._photoMeta,
					...r
				};
			}
		} catch (e) {
			if (t !== this._request) return;
			if (n && e instanceof L && e.code === "not_found") {
				this._open(null, !0);
				return;
			}
			this._error = this._friendly(e);
		}
	}
	_cancelPhotos() {
		for (let e of this._photoRequests.values()) e.abort();
		this._photoRequests.clear();
	}
	_photo(e, t) {
		let n = this.hass, r = e.image;
		if (!n || !r) return;
		let i = `${e.id}/${r.id}/${t}`;
		if (this._photos[i] || this._photoRequests.has(i)) return;
		let a = new AbortController();
		this._photoRequests.set(i, a), _s.run(() => z.fetchImage(n, e.id, r.id, a.signal, t), a.signal).then((e) => {
			!a.signal.aborted && this.isConnected && (this._photos = {
				...this._photos,
				[i]: e
			});
		}).catch(() => void 0).finally(() => {
			this._photoRequests.get(i) === a && this._photoRequests.delete(i);
		});
	}
	_renderPhoto(e, t) {
		let n = e.image;
		return D`<sp-plant-photo size=${t === "thumb" ? "small" : "large"} .l=${this.l} .name=${e.name} .photoId=${n?.id ?? null}
      .photo=${n ? this._photos[`${e.id}/${n.id}/${t}`] ?? null : null} .thumbhash=${n ? this._photoMeta[n.id]?.thumbhash ?? null : null}
      @photo-wanted=${() => this._photo(e, t)}></sp-plant-photo>`;
	}
	_open(e, t = !1) {
		this.dispatchEvent(new CustomEvent("archive-open", { detail: {
			plantId: e,
			replace: t
		} }));
	}
	async _openRestore() {
		let e = this.hass, t = this._detail;
		if (e && t && !this._busy) {
			this._busy = !0, this._dialogError = "";
			try {
				let n = await z.restoreCheck(e, t.id);
				this._check = n, this._name = n.suggested_name, this._shareSensors = !1, this._dialog = "restore";
			} catch (e) {
				this._error = this._friendly(e);
			} finally {
				this._busy = !1;
			}
		}
	}
	_close() {
		pc(this.shadowRoot?.querySelector("dialog")), this._dialog = null, this._dialogError = "", this._check = null, this.updateComplete.then(() => this.shadowRoot?.querySelector(".footer button")?.focus());
	}
	async _restore() {
		let e = this.hass, t = this._detail, n = this._check;
		if (!e || !t || !n || this._busy) return;
		let r = this._name.trim();
		if (!r) this._dialogError = this.l.t("archive.restore_name_required");
		else if (!ot(r, 200)) this._dialogError = this.l.t("archive.restore_name_length");
		else {
			this._busy = !0, this._dialogError = "";
			try {
				let i = await z.restore(e, t.id, t.revision, r, this._shareSensors, n);
				pc(this.shadowRoot?.querySelector("dialog")), this._dialog = null, this.dispatchEvent(new CustomEvent("archive-restored", { detail: { plant: i } }));
			} catch (e) {
				e instanceof L && e.code === "conflict" ? await this._recheck(n) : this._dialogError = this._friendly(e);
			} finally {
				this._busy = !1;
			}
		}
	}
	async _recheck(e) {
		let t = this.hass, n = this._detail;
		if (t && n) try {
			let r = await z.restoreCheck(t, n.id);
			if (this._dialog !== "restore" || this._detail !== n) return;
			let i = (e) => e.sources_in_use.map((e) => e.entity_id).sort().join(",");
			r.name_taken && (!e.name_taken || i(r) === i(e)) && (this._name = r.suggested_name), this._shareSensors = !1, this._check = r, this._dialogError = this.l.t("archive.restore_changed");
		} catch (e) {
			this._dialogError = this._friendly(e);
		}
	}
	async _delete() {
		let e = this.hass, t = this._detail;
		if (e && t && !this._busy) {
			this._busy = !0, this._dialogError = "";
			try {
				await z.deleteArchived(e, t.id, t.revision), pc(this.shadowRoot?.querySelector("dialog")), this._dialog = null, this.dispatchEvent(new CustomEvent("archive-deleted", { detail: {
					plantId: t.id,
					name: t.name
				} }));
			} catch (e) {
				this._dialogError = this._friendly(e);
			} finally {
				this._busy = !1;
			}
		}
	}
	_trapFocus(e) {
		if (e.key !== "Tab") return;
		let t = [...e.currentTarget.querySelectorAll("button:not([disabled]),input:not([disabled])")], n = t[0], r = t.at(-1), i = this.shadowRoot?.activeElement;
		e.shiftKey && (i === n || i?.matches("h2")) ? (e.preventDefault(), r?.focus()) : !e.shiftKey && i === r && (e.preventDefault(), n?.focus());
	}
	_roleText(e) {
		return nn(e) ? F(this.l, e) : e;
	}
	_renderList() {
		let e = this.l, t = this._list;
		return t ? t.length ? D`<div class="archive">
      <section class="sp-card" aria-label=${e.t("archive.title")}><ul class="archive-list">${it(t, (e) => e.id, (t) => {
			let n = am(e, t), r = e.t("archive.date_range", {
				start: im(e, t.acquired_at ?? t.created_at),
				end: im(e, t.archived_at)
			});
			return D`<li><button type="button" class="archive-row" @click=${() => this._open(t.id)}>
          ${this._renderPhoto(t, "thumb")}
          <span class="row-text"><span>${t.name}</span>${n ? D`<span class="small muted">${n}</span>` : O}</span>
          <span class="small muted">${r}</span></button></li>`;
		})}</ul></section></div>` : D`<div class="archive"><p>${e.t("archive.empty")}</p><div><button type="button" @click=${() => this.dispatchEvent(new CustomEvent("archive-close"))}>${e.t("panel.back_to_overview")}</button></div></div>` : D`<p class="muted" role="status">${e.t("archive.loading")}</p>`;
	}
	_renderDetail() {
		let e = this.l, t = this._detail;
		if (!t) return D`<p class="muted" role="status">${e.t("archive.loading")}</p>`;
		let n = am(e, t), r = t.acquired_at ?? t.created_at, i = (t) => {
			let n = `care_field.${t}`;
			return B(n) ? e.t(n) : t;
		}, a = t.events.reduce((e, t) => e + J(t), 0), o = [...Object.keys(Ju).map((e) => [e, t.events.filter((t) => t.kind === e).length]).filter(([, e]) => e > 0).map(([t, n]) => e.t("archive.care_count", {
			kind: e.t(`care_kind.${t}`),
			count: n
		})), ...a ? [e.t("care_photos.archive_count", { count: a })] : []].join(" · "), s = !!a && this._careFilter === "photos", c = (n) => $s({
			l: e,
			hass: this.hass,
			plantId: t.id,
			event: n,
			photos: t.care_photos ?? {},
			kind: e.t(`care_kind.${n.kind}`),
			onOpen: (e, t, n) => {
				this._viewerReturn = n, this._viewer = {
					eventId: e.id,
					index: t
				};
			}
		});
		return D`<div class="archive pd">
      <section class="sp-card"><div class="hero">
        ${this._renderPhoto(t, "thumb2x")}
        <div class="row-text"><h2>${t.name}</h2>${n ? D`<span class="muted">${n}</span>` : O}${t.area_name ? D`<span class="small muted">${t.area_name}</span>` : O}</div></div>
        <dl class="facts">
          ${t.acquired_at ? D`<dt>${e.t("archive.fact_acquired")}</dt><dd>${rm(e, t.acquired_at)}</dd>` : O}
          <dt>${e.t("archive.fact_added")}</dt><dd>${rm(e, t.created_at)}</dd>
          <dt>${e.t("archive.fact_retired")}</dt><dd>${rm(e, t.archived_at)}</dd>
          <dt>${e.t("archive.fact_monitored")}</dt><dd>${nm(e, em(r, t.archived_at), tm(r, t.archived_at))}</dd>
        </dl></section>
      <section class="sp-card" aria-labelledby="archive-care"><div class="card-h"><h3 id="archive-care">${e.t("archive.care_heading")}</h3></div>
        ${a ? D`<div class="care-filters"><div class="row" role="group" aria-label=${e.t("care.filter_label")}>${["all", "photos"].map((t) => D`<button type="button" class="fchip"
          aria-pressed=${s === (t === "photos") ? "true" : "false"} @click=${() => {
			this._careFilter = t;
		}}>${t === "all" ? e.t("care.filter_all") : e.t("care_photos.filter")}</button>`)}</div>
          <p class="small muted">${o}</p></div>` : o ? D`<p class="small muted card-b">${o}</p>` : O}
        ${s ? Ed({
			l: e,
			hass: this.hass,
			plantId: t.id,
			events: t.events.filter((e) => J(e) > 0),
			photos: t.care_photos ?? {},
			acquiredAt: t.acquired_at,
			title: (t) => e.t(`care_kind.${t.kind}`),
			level: 4,
			onOpen: (e, n, r) => this._openTimeline(t, e, n, r)
		}) : t.events.length ? D`<ul class="list" aria-label=${e.t("care.events_label")}>${t.events.map((t) => {
			let n = pd(e, t, i);
			return D`<li class="li"><span class="ic tonal" aria-hidden="true"><ha-icon .icon=${Ju[t.kind]}></ha-icon></span>
            <span class="li-main"><span class="li-title">${e.t(`care_kind.${t.kind}`)}</span><span class="li-sub"><time datetime=${t.occurred_at}>${e.recordedDateTime(t.occurred_at)}</time>${n.map((e) => D` · <span class="prose">${e}</span>`)}</span>${c(t)}</span><span></span></li>`;
		})}</ul>` : D`<p class="card-b muted">${e.t("care.empty")}</p>`}</section>
      <div class="footer">
        <button type="button" class="btn filled" ?disabled=${this._busy} @click=${() => void this._openRestore()}><ha-icon aria-hidden="true" icon="mdi:restore"></ha-icon>${e.t("archive.restore")}</button>
        <button type="button" class="btn danger" ?disabled=${this._busy} @click=${() => {
			this._dialogError = "", this._dialog = "delete";
		}}><ha-icon aria-hidden="true" icon="mdi:delete-outline"></ha-icon>${e.t("archive.delete")}</button>
      </div>
      ${this._dialog === "restore" ? this._renderRestoreDialog(t) : this._dialog === "delete" ? this._renderDeleteDialog(t) : O}
      ${this._renderViewer(t)}
    </div>`;
	}
	_timelineItems(e) {
		return Ec(e.events).map(({ event: t, photoId: n }) => ({
			event: t,
			photoId: n,
			kind: this.l.t(`care_kind.${t.kind}`),
			age: Tc(this.l, e.acquired_at, t.local_date)
		}));
	}
	_openTimeline(e, t, n, r) {
		let i = this._timelineItems(e).findIndex((e) => e.event.id === t.id && e.photoId === n);
		this._viewerReturn = r, this._viewer = {
			eventId: t.id,
			index: Math.max(0, i),
			timeline: !0
		};
	}
	_renderViewer(e) {
		let t = this._viewer;
		if (!t) return O;
		let n = t.timeline ? this._timelineItems(e) : null, r = t.timeline ? void 0 : e.events.find((e) => e.id === t.eventId);
		return (n ? !n.length : !r) ? O : D`<sp-photo-viewer .hass=${this.hass} .l=${this.l} .plantId=${e.id} .plantName=${e.name} .event=${r ?? null} .items=${n} .kind=${r ? this.l.t(`care_kind.${r.kind}`) : ""}
      .photos=${e.care_photos ?? {}} .index=${t.index} readOnly @viewer-close=${(e) => {
			this._viewer = null;
			let t = this._viewerReturn;
			this._viewerReturn = null;
			let r = n ? e.detail?.photoId : null;
			this.updateComplete.then(() => {
				((r ? this.renderRoot.querySelector(`.tl [data-photo="${CSS.escape(r)}"]`) : null) ?? (t?.isConnected ? t : null))?.focus();
			});
		}}></sp-photo-viewer>`;
	}
	_renderRestoreDialog(e) {
		let t = this.l, n = this._check;
		if (!n) return O;
		let r = n.blocked === "limit" ? t.t("archive.restore_blocked_limit") : n.blocked === "busy" ? t.t("archive.restore_blocked_busy") : "";
		return D`<dialog aria-labelledby="restore-title" @cancel=${(e) => {
			e.preventDefault(), this._close();
		}} @focusin=${mc} @close=${(e) => hc(e, () => this._close())} @keydown=${(e) => this._trapFocus(e)}>
      <h2 id="restore-title" tabindex="-1">${t.t("archive.restore_title", { name: e.name })}</h2>
      <p>${t.t("archive.restore_body")}</p>
      ${r ? D`<p class="error" role="alert">${r}</p>` : D`
        ${n.name_taken ? D`<div class="field"><label for="restore-name">${t.t("archive.restore_name")}</label>
          <input id="restore-name" type="text" maxlength=${ct(200)} .value=${this._name} aria-describedby="restore-name-help" @input=${(e) => {
			this._name = e.target.value;
		}}>
          <span class="small muted" id="restore-name-help">${t.t("archive.restore_name_taken", { name: e.name })}</span></div>` : O}
        ${n.sources_in_use.length ? D`<div><p class="small">${t.t("archive.restore_in_use")}</p>
          <ul class="sensor-list small">${n.sources_in_use.map((e) => D`<li>${this._roleText(e.role)} · ${e.entity_id} → ${e.plants.join(", ")}</li>`)}</ul>
          <label class="check"><input type="checkbox" .checked=${this._shareSensors} @change=${(e) => {
			this._shareSensors = e.target.checked;
		}}><span>${t.t("archive.restore_share")}</span></label></div>` : O}
        ${n.sources_missing.length ? D`<div><p class="small">${t.t("archive.restore_missing")}</p>
          <ul class="sensor-list small">${n.sources_missing.map((e) => D`<li>${this._roleText(e.role)} · ${e.entity_id}</li>`)}</ul></div>` : O}
        ${n.area_missing ? D`<p class="small">${t.t("archive.restore_area_missing", { area: e.area_name ?? "" })}</p>` : O}`}
      ${this._dialogError ? D`<p class="error" role="alert">${this._dialogError}</p>` : O}
      <div class="actions"><button type="button" @click=${() => this._close()}>${t.t("common.cancel")}</button>
        <button type="button" class="primary" ?disabled=${this._busy || !!r} @click=${() => void this._restore()}>${n.sources_in_use.length && !this._shareSensors ? t.t("archive.restore_without") : t.t("archive.restore_confirm")}</button></div></dialog>`;
	}
	_renderDeleteDialog(e) {
		let t = this.l;
		return D`<dialog aria-labelledby="delete-title" @cancel=${(e) => {
			e.preventDefault(), this._close();
		}} @focusin=${mc} @close=${(e) => hc(e, () => this._close())} @keydown=${(e) => this._trapFocus(e)}>
      <h2 id="delete-title" tabindex="-1">${t.t("archive.delete_title", { name: e.name })}</h2>
      <p>${t.t("archive.delete_body")}</p>
      ${this._dialogError ? D`<p class="error" role="alert">${this._dialogError}</p>` : O}
      <div class="actions"><button type="button" @click=${() => this._close()}>${t.t("common.cancel")}</button>
        <button type="button" class="primary" ?disabled=${this._busy} @click=${() => void this._delete()}>${t.t("archive.delete_confirm")}</button></div></dialog>`;
	}
	render() {
		return D`${this._error ? D`<p class="error" role="alert">${this._error}</p>` : O}${this.plantId ? this._renderDetail() : this._renderList()}`;
	}
};
$p = Z, $p.styles = [
	W,
	Sp,
	hd,
	Xs,
	gd,
	d`
    :host { display: block; }
    .archive { display: flex; flex-direction: column; gap: 16px; max-width: 760px; }
    .archive-list { list-style: none; margin: 0; padding: 0; }
    .archive-list li { margin: 0; }
    .archive-row { display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; gap: 12px; align-items: center; width: 100%; min-height: 60px; padding: 10px 16px; border: 0; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; border-radius: 0; }
    .archive-list li + li .archive-row { border-top: 1px solid var(--divider-color, #e0e0e0); }
    .archive-row:hover { background: color-mix(in srgb, currentColor 5%, transparent); }
    .archive-row:focus-visible { outline: 2px solid var(--sp-primary, var(--primary-color)); outline-offset: -2px; }
    .row-text { display: flex; flex-direction: column; min-width: 0; }
    .row-text span { overflow: hidden; text-overflow: ellipsis; }
    .hero { display: flex; gap: 16px; align-items: center; padding: 16px; flex-wrap: wrap; }
    .hero h2 { margin: 0; font-size: 1.25rem; font-weight: 500; }
    .hero .row-text { gap: 2px; }
    .facts { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 6px 16px; margin: 0; padding: 0 16px 16px; }
    .facts dt { color: var(--secondary-text-color); }
    .facts dd { margin: 0; }
    .card-h { padding: 12px 16px 0; }
    .card-h h3 { margin: 0; font-size: 1rem; font-weight: 500; }
    .footer { display: flex; gap: 8px; flex-wrap: wrap; justify-content: space-between; }
    .sensor-list { margin: 4px 0 0; padding-inline-start: 20px; }
    dialog label.check { display: flex; gap: 8px; align-items: flex-start; }
    dialog .field { display: flex; flex-direction: column; gap: 4px; }
    dialog input[type=text] { min-height: 40px; }
  `
], G([A({ attribute: !1 })], Z.prototype, "hass", void 0), G([A({ attribute: !1 })], Z.prototype, "l", void 0), G([A({ attribute: !1 })], Z.prototype, "plantId", void 0), G([A({ attribute: !1 })], Z.prototype, "archivedCount", void 0), G([j()], Z.prototype, "_list", void 0), G([j()], Z.prototype, "_detail", void 0), G([j()], Z.prototype, "_error", void 0), G([j()], Z.prototype, "_photos", void 0), G([j()], Z.prototype, "_photoMeta", void 0), G([j()], Z.prototype, "_dialog", void 0), G([j()], Z.prototype, "_check", void 0), G([j()], Z.prototype, "_name", void 0), G([j()], Z.prototype, "_shareSensors", void 0), G([j()], Z.prototype, "_busy", void 0), G([j()], Z.prototype, "_dialogError", void 0), G([j()], Z.prototype, "_careFilter", void 0), G([j()], Z.prototype, "_viewer", void 0), customElements.get("smart-plants-archive") || customElements.define("smart-plants-archive", Z);
// src/views/overview.ts
var om, sm = "https://github.com/mikekuss/home-assistant-smart-plants/blob/main/docs/getting-started.md", cm = {
	all: {
		label: "overview.tile_all",
		count: ["overview.tile_count_all_one", "overview.tile_count_all_other"],
		icon: "mdi:sprout",
		tone: "var(--sp-primary)"
	},
	water: {
		label: "overview.tile_water",
		count: ["overview.tile_count_water_one", "overview.tile_count_water_other"],
		icon: "mdi:water-alert",
		tone: "var(--sp-warning)"
	},
	problems: {
		label: "overview.tile_problems",
		count: ["overview.tile_count_problems_one", "overview.tile_count_problems_other"],
		icon: "mdi:alert-circle",
		tone: "var(--sp-error)"
	},
	sensors: {
		label: "overview.tile_sensors",
		count: ["overview.tile_count_sensors_one", "overview.tile_count_sensors_other"],
		icon: "mdi:clock-alert-outline",
		tone: "var(--sp-disabled)"
	},
	care: {
		label: "overview.tile_care",
		count: ["overview.tile_count_care_one", "overview.tile_count_care_other"],
		icon: "mdi:calendar-check-outline",
		tone: "var(--sp-care)"
	}
}, lm = {
	attention: "overview.sort_attention",
	name: "overview.sort_name",
	area: "overview.sort_area"
}, um = {
	attention: "mdi:alert-circle-outline",
	name: "mdi:sort-alphabetical-ascending",
	area: "mdi:texture-box"
}, Q = class extends k {
	constructor(...e) {
		super(...e), this.l = V, this.plants = [], this.overview = {}, this.areaNames = {}, this.thumbnails = {}, this.photoMeta = {}, this.watering = /* @__PURE__ */ new Set(), this.loading = !1, this.pending = !1, this.blocked = !1, this.now = void 0, this.timeZone = void 0, this.hidden = !1, this._filter = "all", this._sort = "attention", this._query = "", this._wasSkeleton = !1;
	}
	_emit(e, t) {
		this.dispatchEvent(new CustomEvent(e, {
			detail: t,
			bubbles: !0,
			composed: !0
		}));
	}
	_items() {
		let e = this.now ?? Date.now();
		return this.plants.map((t) => {
			let n = t.species?.snapshot.latin_name ?? t.species?.snapshot.common_name ?? null, r = this.areaNames[t.id] ?? null, i = this.overview[t.id], a = pp(i ? i.snoozed_until : t.snoozed_until, e) !== null;
			return {
				id: t.id,
				name: t.name,
				areaName: r,
				status: i?.status,
				snoozed: a,
				plant: t,
				overview: i,
				species: n,
				careDue: Yl(i).length > 0,
				searchText: [
					t.name,
					r,
					...t.species ? la(t.species.snapshot) : [],
					t.category,
					...t.tags
				].filter(Boolean).join(" ")
			};
		});
	}
	_clear() {
		this._filter = "all", this._query = "";
	}
	render() {
		let e = this.l;
		if (this.hidden) return O;
		let t = this._skeleton();
		return !t && !this.plants.length ? this._renderEmpty() : D`<div class="content" aria-busy=${t ? "true" : O}>
      ${t ? this._renderSkeletonTop() : this._renderSummary()}
      <div class="listbar">
        <label class="search"><ha-icon aria-hidden="true" icon="mdi:magnify"></ha-icon>
          <input type="search" .value=${this._query} placeholder=${e.t("overview.search")} aria-label=${e.t("overview.search")} @input=${(e) => {
			this._query = e.target.value;
		}}></label>
        <ha-dropdown @wa-select=${(e) => {
			let t = e.detail.item.value;
			jn.includes(t) && (this._sort = t);
		}}>
          <button slot="trigger" class="pill" type="button" aria-label=${e.t("overview.sort_button", { sort: e.t(lm[this._sort]) })}><ha-icon aria-hidden="true" icon="mdi:sort"></ha-icon>${e.t(lm[this._sort])}<ha-icon aria-hidden="true" icon="mdi:menu-down"></ha-icon></button>
          ${jn.map((t) => D`<ha-dropdown-item value=${t} ?checked=${this._sort === t}>
            ${this._sort === t ? D`<ha-icon slot="icon" icon="mdi:check"></ha-icon>` : D`<ha-icon slot="icon" .icon=${um[t]}></ha-icon>`}${e.t(lm[t])}</ha-dropdown-item>`)}
        </ha-dropdown>
      </div>
      ${t ? this._renderSkeletonList() : this._renderResults()}
    </div>
    <button type="button" class="fab" ?disabled=${this.blocked} @click=${() => this._emit("add-plant")}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${e.t("panel.add_plant")}</button>`;
	}
	_skeleton() {
		return this.pending || this.loading && !this.plants.length;
	}
	updated() {
		let e = !this.hidden && this._skeleton();
		this._wasSkeleton && !e && !this.hidden && this.renderRoot.querySelectorAll(".summary, .countline, .grid, .group-heading, .no-results").forEach((e) => io(e)), this._wasSkeleton = e;
	}
	_renderSummary() {
		let e = this._items(), t = kn.filter((t) => t !== "care" || e.some((e) => An("care", e.status, e.careDue, e.snoozed)) || this._filter === "care");
		return D`<div class="summary ${t.length === 5 ? "five" : ""}" role="group" aria-label=${this.l.t("overview.filter_label")}>${t.map((t) => this._renderTile(t, e.filter((e) => An(t, e.status, e.careDue, e.snoozed)).length))}</div>`;
	}
	_renderResults() {
		let e = this.l, t = this._items(), n = t.filter((e) => An(this._filter, e.status, e.careDue, e.snoozed) && Mn(e, this._query)), r = this._filter !== "all";
		return D`<div class="countline"><p role="status">${e.tn(t.length, "list.count_filtered_one", "list.count_filtered_other", {
			shown: n.length,
			total: t.length
		})}${r ? ` · ${e.t(cm[this._filter].label)}` : ""}</p>
        ${r || this._query ? D`<button type="button" class="text-button" @click=${() => this._clear()}>${e.t("overview.clear_filter")}</button>` : O}</div>
      ${n.length ? this._renderList(n) : this._renderNoResults()}`;
	}
	_renderSkeletonTop() {
		return D`<div class="summary" aria-hidden="true">${[
			0,
			1,
			2,
			3
		].map(() => D`<div class="tile sk-tile"><span class="sk round sk-ico"></span><span class="txt"><span class="sk sk-num"></span><span class="sk line sk-lbl"></span></span></div>`)}</div>`;
	}
	_renderSkeletonList() {
		let e = this.plants.length || 3;
		return D`<div class="countline"><p class="sr-only" role="status">${this.l.t("list.loading")}</p><span class="sk sk-count" aria-hidden="true"></span></div>
      <ul class="grid" aria-hidden="true">${Array.from({ length: e }, () => D`<li><div class="card">
        <div class="head"><span class="sk sk-avatar"></span><span class="title"><span class="sk sk-name"></span><span class="sk line sk-sub"></span></span></div>
        <div class="status"><span class="sk sk-chip"></span><span class="sk line sk-reason"></span></div>
        <div class="readings"><span class="sk sk-bar"></span></div>
        <div class="foot"><span class="sk line sk-last"></span><span class="sk sk-button"></span></div>
      </div></li>`)}</ul>`;
	}
	_renderTile(e, t) {
		let n = cm[e];
		return D`<button type="button" class="tile ${t === 0 ? "zero" : ""}" style="--tone:${n.tone}" aria-pressed=${this._filter === e ? "true" : "false"}
      @click=${() => {
			this._filter = this._filter === e && e !== "all" ? "all" : e;
		}}>
      <span class="ico" aria-hidden="true"><ha-icon .icon=${n.icon}></ha-icon></span>
      <span class="txt"><span class="num">${this.l.number(t)}</span><span class="lbl">${this.l.tn(t, ...n.count)}</span></span></button>`;
	}
	_renderList(e) {
		return this._sort === "area" ? In(e).map((e) => D`<h2 class="group-heading"><ha-icon aria-hidden="true" icon="mdi:texture-box"></ha-icon>${e.area ?? this.l.t("overview.no_area")} <span class="n">· ${this.l.number(e.items.length)}</span></h2>
      <ul class="grid">${it(e.items, (e) => e.id, (e) => D`<li>${this._renderCard(e)}</li>`)}</ul>`) : D`<ul class="grid">${it(Fn(e, this._sort), (e) => e.id, (e) => D`<li>${this._renderCard(e)}</li>`)}</ul>`;
	}
	_renderCard(e) {
		let t = this.l, n = e.overview, r = e.plant, i = n ? Cn(t, n) : null, a = n ? En(t, n, this.now) : "", o = n?.roles.moisture, s = n ? On(n) : [], c = xp(t, n, this.timeZone, this.now), l = `plant-${r.id}`, u = this.now ?? Date.now(), d = gp(t, n ? n.snoozed_until : r.snoozed_until, hl(new Date(u).toISOString(), this.timeZone) ?? "", this.timeZone, u);
		return D`<article class="card" aria-labelledby=${l}>
      <div class="head">${this._renderPhoto(r)}
        <div class="title"><div role="heading" aria-level=${this._sort === "area" ? "3" : "2"}><button type="button" class="name" id=${l} @click=${() => this._emit("open-plant", { plantId: r.id })}>${r.name}</button></div>
          <span class="sub">${e.areaName ? D`<ha-icon aria-hidden="true" icon="mdi:texture-box"></ha-icon>${e.areaName}` : O}${e.areaName && e.species ? " · " : ""}${e.species ? D`<i>${e.species}</i>` : O}</span></div></div>
      ${n && i ? D`<div class="status"><div class="chiprow"><sp-status-chip .status=${n.status} .label=${i.label} .more=${i.more} .l=${t}></sp-status-chip>${d ? D`<sp-snooze-chip .label=${d}></sp-snooze-chip>` : O}${n.winter?.active ? D`<sp-winter-icon .label=${t.t("winter.icon_label")}></sp-winter-icon>` : O}</div>${a ? D`<span class="reason">${a}</span>` : O}</div>` : O}
      ${this._renderCare(n)}
      ${n && n.status === "no_sensors" && !s.length ? D`<div class="empty-box"><span>${t.t("card.no_sensors")}</span><button type="button" class="text-button" @click=${() => this._emit("open-plant", {
			plantId: r.id,
			section: "sensors"
		})} aria-label=${t.t("card.assign_label", { name: r.name })}>${t.t("card.assign")}</button></div>` : o || s.length ? D`<div class="readings">
          ${o ? D`<sp-moisture-bar .value=${o.value} .range=${o.range} .state=${o.state} .lastReported=${o.last_reported} .checkedFrom=${c} .now=${this.now} .l=${t}></sp-moisture-bar>` : O}
          ${s.length ? D`<div class="chips">${s.map(([e, n]) => D`<sp-reading-chip .role=${e} .value=${n.value} .unit=${n.unit} .state=${n.state} .range=${n.range} .l=${t}></sp-reading-chip>`)}</div>` : O}
        </div>` : O}
      <div class="foot"><span class="last"><ha-icon aria-hidden="true" icon="mdi:history"></ha-icon>${Dn(t, n?.last_watered_at ?? null, this.now)}</span>
        <button type="button" class="tonal" ?disabled=${this.blocked || this.watering.has(r.id)} aria-label=${t.t("overview.log_watering_label", { name: r.name })} @click=${() => this._emit("log-watering", { plantId: r.id })}><ha-icon aria-hidden="true" icon="mdi:water"></ha-icon>${t.t("card.log_watering")}</button></div>
    </article>`;
	}
	_renderPhoto(e) {
		let t = e.image?.id ?? null, n = this.thumbnails[e.id];
		return D`<sp-plant-photo .photoId=${t} .photo=${t && n?.imageId === t ? n.blob : null}
      .thumbhash=${t ? this.photoMeta[t]?.thumbhash ?? null : null} .name=${e.name} .l=${this.l}></sp-plant-photo>`;
	}
	_renderCare(e) {
		let t = Yl(e);
		if (!t.length) return O;
		let n = this.l, r = t.some((e) => e.status === "overdue");
		return D`<p class="care ${r ? "overdue" : ""}"><ha-icon aria-hidden="true" icon=${r ? "mdi:alarm" : "mdi:calendar-check-outline"}></ha-icon>
      <span>${n.t("card.care_due", { tasks: Xl(n, t) })}${r ? D`<span class="sr-only"> (${n.t("card.care_overdue")})</span>` : O}</span></p>`;
	}
	_renderEmpty() {
		let e = this.l;
		return D`<sp-empty-state icon="mdi:sprout" .heading=${e.t("overview.empty_heading")}>${e.t("overview.empty_body")}
      <button slot="actions" type="button" class="filled" ?disabled=${this.blocked} @click=${() => this._emit("add-plant")}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${e.t("panel.add_plant")}</button>
      <a slot="actions" class="text-button" href=${sm} target="_blank" rel="noopener noreferrer">${e.t("overview.how_it_works")}</a></sp-empty-state>`;
	}
	_renderNoResults() {
		let e = this.l, t = this._query.trim() ? e.t("overview.no_match_query", { query: this._query.trim() }) : e.t("overview.no_match_filter", { filter: e.t(cm[this._filter].label) });
		return D`<sp-empty-state class="no-results" compact icon="mdi:magnify-remove-outline" .heading=${e.t("overview.no_match_heading")}>${t}
      <button slot="actions" type="button" class="text-button" @click=${() => this._clear()}>${e.t("overview.show_all")}</button></sp-empty-state>`;
	}
};
om = Q, om.styles = [
	W,
	Ya,
	d`
    /* White text on the theme's primary colour needs a slightly darker fill to reach 4.5:1. */
    :host { display: block; container-type: inline-size; --sp-primary-strong: color-mix(in srgb, var(--sp-primary) 78%, #000); }
    :host([hidden]) { display: none; }
    .content { display: flex; flex-direction: column; gap: 16px; padding-bottom: 88px; }
    button { font: inherit; color: inherit; }
    :focus-visible { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
    ha-icon { --mdc-icon-size: 20px; flex: none; }

    .summary { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
    .tile { display: flex; align-items: center; gap: 12px; padding: 12px 14px; text-align: start; cursor: pointer; min-width: 0;
      background: var(--ha-card-background, var(--sp-card)); border: 1px solid var(--ha-card-border-color, var(--divider-color, #e0e0e0)); border-radius: var(--ha-card-border-radius, 12px); }
    /* Hover tints the border, not the fill, so secondary text keeps its contrast. */
    .tile:hover { border-color: color-mix(in srgb, var(--sp-primary) 55%, var(--divider-color, #e0e0e0)); }
    .tile[aria-pressed="true"] { border-color: var(--sp-primary); box-shadow: inset 0 0 0 1px var(--sp-primary); }
    .tile .ico { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; flex: none;
      background: color-mix(in srgb, var(--tone) 16%, transparent); color: color-mix(in srgb, var(--tone) 55%, var(--sp-text)); }
    .tile .num { display: block; font-size: 22px; font-weight: 500; line-height: 1.1; font-variant-numeric: tabular-nums; }
    .tile .lbl { display: block; font-size: 13px; color: var(--sp-text-secondary); overflow-wrap: anywhere; hyphens: auto; }
    .tile.zero .num { color: var(--sp-text-secondary); }
    .summary.five { grid-template-columns: repeat(5, minmax(0, 1fr)); }
    .care { display: flex; align-items: center; gap: 6px; margin: 0 14px 10px; font-size: 13px; min-width: 0; color: color-mix(in srgb, var(--sp-care) 55%, var(--sp-text)); }
    .care.overdue { color: color-mix(in srgb, var(--sp-error) 60%, var(--sp-text)); }
    .care ha-icon { --mdc-icon-size: 17px; }
    .care > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }

    .listbar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
    .search { flex: 1 1 220px; display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px; border-radius: 20px; color: var(--sp-text-secondary);
      background: var(--ha-card-background, var(--sp-card)); border: 1px solid var(--divider-color, #e0e0e0); }
    .search:focus-within { border-color: var(--sp-primary); }
    .search input { flex: 1; min-width: 0; height: 100%; border: 0; outline: 0; background: transparent; color: var(--sp-text); font: inherit; }
    .pill { display: inline-flex; align-items: center; gap: 6px; height: 40px; padding: 0 10px 0 14px; border-radius: 20px; cursor: pointer; font-size: 14px;
      background: var(--ha-card-background, var(--sp-card)); border: 1px solid var(--divider-color, #e0e0e0); }
    .icon-space { display: inline-block; width: 20px; }
    ha-dropdown-item[checked] { color: var(--sp-primary); font-weight: 500; }

    .countline { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; font-size: 13px; color: var(--sp-text-secondary); }
    .countline p { margin: 0; }
    .text-button { border: 0; background: transparent; color: color-mix(in srgb, var(--sp-primary) 70%, var(--sp-text)); font-weight: 500; cursor: pointer; padding: 6px 10px; border-radius: 16px; }
    .text-button:hover { background: color-mix(in srgb, var(--sp-primary) 10%, transparent); }

    .group-heading { display: flex; align-items: center; gap: 8px; margin: 4px 0 0; font-size: 14px; font-weight: 500; color: var(--sp-text-secondary); }
    .group-heading .n { font-weight: 400; }
    .grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 12px; align-items: start; }

    .card { position: relative; display: flex; flex-direction: column; min-width: 0;
      background: var(--ha-card-background, var(--sp-card)); border: 1px solid var(--ha-card-border-color, var(--divider-color, #e0e0e0));
      border-radius: var(--ha-card-border-radius, 12px); box-shadow: var(--ha-card-box-shadow, none); }
    .card:hover { box-shadow: 0 2px 10px color-mix(in srgb, #000 10%, transparent); }
    .head { display: flex; gap: 12px; padding: 14px 14px 10px; align-items: flex-start; }
    .title { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
    .name { all: unset; font-size: 16px; font-weight: 500; line-height: 1.3; color: var(--sp-text); cursor: pointer; overflow-wrap: anywhere; }
    .name::after { content: ""; position: absolute; inset: 0; border-radius: var(--ha-card-border-radius, 12px); }
    .name:focus-visible { outline: none; }
    .name:focus-visible::after { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
    .sub { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; font-size: 13px; color: var(--sp-text-secondary); }
    .sub ha-icon { --mdc-icon-size: 16px; }
    .status { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 0 14px 10px; }
    .chiprow { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; max-width: 100%; }
    .reason { font-size: 13px; color: var(--sp-text-secondary); overflow-wrap: anywhere; hyphens: auto; }
    .readings { display: flex; flex-direction: column; gap: 10px; padding: 4px 14px 12px; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .empty-box { position: relative; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 0 14px 12px; padding: 10px 12px;
      border: 1px dashed var(--divider-color, #e0e0e0); border-radius: 8px; font-size: 13px; color: var(--sp-text-secondary); }
    .foot { position: relative; z-index: 1; margin-top: auto; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 8px 6px 14px;
      border-top: 1px solid var(--divider-color, #e0e0e0); }
    .last { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--sp-text-secondary); min-width: 0; }
    .last ha-icon { --mdc-icon-size: 17px; }
    .tonal { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 14px; border: 0; border-radius: 16px; cursor: pointer; font-size: 13px; font-weight: 500; white-space: nowrap;
      background: color-mix(in srgb, var(--sp-primary) 14%, transparent); color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); }
    .tonal ha-icon { --mdc-icon-size: 17px; }
    .tonal:disabled { opacity: .5; cursor: default; }
    .filled { display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 20px; border: 0; border-radius: 20px; cursor: pointer; font-weight: 500;
      background: var(--sp-primary-strong); color: var(--text-primary-color, #fff); }
    .filled:disabled { opacity: .5; cursor: default; }
    a.text-button { text-decoration: none; display: inline-flex; align-items: center; }
    .no-results { background: var(--ha-card-background, var(--sp-card)); border: 1px solid var(--divider-color, #e0e0e0); border-radius: var(--ha-card-border-radius, 12px); }
    /* Placeholders sized like a tile, the count line and a card with one reading. */
    .tile.sk-tile { cursor: default; }
    .sk-ico { width: 40px; height: 40px; flex: none; }
    .sk-tile .txt { display: flex; flex-direction: column; gap: 6px; flex: 1; }
    .sk-num { width: 28px; height: 18px; }
    .sk-lbl { width: 70%; }
    .sk-count { width: 110px; height: 12px; margin: 3px 0; }
    .sk-avatar { width: 56px; height: 56px; border-radius: 12px; flex: none; }
    .sk-name { width: 55%; height: 16px; margin: 2px 0 4px; }
    .sk-sub { width: 38%; }
    .sk-chip { width: 96px; height: 28px; border-radius: 14px; }
    .sk-reason { width: 72%; }
    .sk-bar { height: 52px; border-radius: 8px; }
    .sk-last { width: 42%; }
    .sk-button { width: 96px; height: 32px; border-radius: 16px; flex: none; }

    .fab { position: fixed; right: max(16px, env(safe-area-inset-right, 0px)); bottom: calc(16px + env(safe-area-inset-bottom, 0px)); z-index: 3;
      display: inline-flex; align-items: center; gap: 10px; height: 56px; padding: 0 22px 0 18px; border: 0; border-radius: 28px; cursor: pointer; font-size: 15px; font-weight: 500;
      background: var(--sp-primary-strong); color: var(--text-primary-color, #fff); box-shadow: 0 3px 8px color-mix(in srgb, #000 25%, transparent); }
    .fab ha-icon { --mdc-icon-size: 24px; }
    .fab:disabled { opacity: .6; cursor: default; }

    /* Five tiles need more room than four: medium widths use three columns so labels such as
       "Sensor issues" (German "Sensorprobleme") never break inside a word. */
    @container (min-width: 601px) and (max-width: 900px) {
      .summary.five { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    /* Phones: the tiles become one row of compact filter chips, so the first plant
       stays near the top. The row scrolls sideways when the chips do not fit. */
    @container (max-width: 600px) {
      .summary, .summary.five { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; margin: 0 -16px; padding: 2px 16px; }
      .summary::-webkit-scrollbar { display: none; }
      .tile { flex: none; gap: 6px; height: 36px; padding: 0 12px 0 6px; border-radius: 18px; }
      .tile .ico, .sk-ico { width: 26px; height: 26px; }
      .sk-tile { width: 112px; }
      .sk-tile .txt { flex-direction: row; align-items: center; }
      .sk-num { width: 14px; height: 12px; }
      .tile .ico ha-icon { --mdc-icon-size: 16px; }
      .tile .txt { display: inline-flex; align-items: baseline; gap: 5px; white-space: nowrap; }
      .tile .num { display: inline; font-size: 14px; line-height: 1; }
      .tile .lbl { display: inline; overflow-wrap: normal; }
      .grid { grid-template-columns: 1fr; }
    }
  `
], G([A({ attribute: !1 })], Q.prototype, "l", void 0), G([A({ attribute: !1 })], Q.prototype, "plants", void 0), G([A({ attribute: !1 })], Q.prototype, "overview", void 0), G([A({ attribute: !1 })], Q.prototype, "areaNames", void 0), G([A({ attribute: !1 })], Q.prototype, "thumbnails", void 0), G([A({ attribute: !1 })], Q.prototype, "photoMeta", void 0), G([A({ attribute: !1 })], Q.prototype, "watering", void 0), G([A({ type: Boolean })], Q.prototype, "loading", void 0), G([A({ type: Boolean })], Q.prototype, "pending", void 0), G([A({ type: Boolean })], Q.prototype, "blocked", void 0), G([A({ attribute: !1 })], Q.prototype, "now", void 0), G([A({ attribute: !1 })], Q.prototype, "timeZone", void 0), G([A({
	type: Boolean,
	reflect: !0
})], Q.prototype, "hidden", void 0), G([j()], Q.prototype, "_filter", void 0), G([j()], Q.prototype, "_sort", void 0), G([j()], Q.prototype, "_query", void 0), customElements.get("smart-plants-overview") || customElements.define("smart-plants-overview", Q);
function dm(e) {
	let { friendly_name: t, last_triggered: n, id: r } = e.attributes;
	return {
		entityId: e.entity_id,
		name: typeof t == "string" && t.trim() ? t : e.entity_id,
		status: e.state === "on" ? "on" : e.state === "off" ? "off" : "unavailable",
		lastTriggered: typeof n == "string" && Number.isFinite(Date.parse(n)) ? n : null,
		editPath: typeof r == "string" && r ? `/config/automation/edit/${encodeURIComponent(r)}` : null
	};
}
function fm(e, t, n, r) {
	let i = (e, t) => Number(e.status !== "on") - Number(t.status !== "on") || e.name.localeCompare(t.name, r, { sensitivity: "base" }) || e.entityId.localeCompare(t.entityId), a = (e, t) => [...new Set(e)].flatMap((e) => {
		let r = n[e];
		return r && !t.has(e) ? [dm(r)] : [];
	}).sort(i);
	return {
		plant: a(e, /* @__PURE__ */ new Set()),
		allPlants: a(t, new Set(e))
	};
}
function pm(e, t) {
	let n = !t && e.length > 5;
	return {
		shown: n ? e.slice(0, 5) : e,
		more: n
	};
}
function mm(e, t, n = Date.now()) {
	let r = t.lastTriggered ? e.t("automations.last_ran", { time: on(e, t.lastTriggered, Math.max(n, Date.parse(t.lastTriggered))) }) : e.t("automations.never_ran");
	return t.editPath ? r : `${e.t("automations.yaml")} · ${r}`;
}
// src/panel.ts
var hm, gm = Object.fromEntries([
	{
		problemRole: "temperature_stress",
		configRole: "temperature",
		keys: Wr,
		defaults: Ur,
		unit: "°C",
		min: "-40",
		max: "80",
		step: "0.1",
		labels: {
			cold_threshold_celsius: "threshold_field.cold_trigger",
			cold_clear_celsius: "threshold_field.cold_clear",
			hot_clear_celsius: "threshold_field.hot_clear",
			hot_threshold_celsius: "threshold_field.hot_trigger"
		},
		validate: (e, t, n) => Zr(e, t, n),
		seed: (e) => Qr(e)
	},
	{
		problemRole: "humidity_stress",
		configRole: "humidity",
		keys: ei,
		defaults: $r,
		unit: "%",
		min: "0",
		max: "100",
		step: "0.1",
		labels: {
			dry_threshold_percent: "threshold_field.dry_trigger",
			dry_clear_percent: "threshold_field.dry_clear",
			damp_clear_percent: "threshold_field.damp_clear",
			damp_threshold_percent: "threshold_field.damp_trigger"
		},
		validate: (e, t, n) => oi(e, t, n),
		seed: (e) => li(e)
	},
	{
		problemRole: "conductivity_stress",
		configRole: "conductivity",
		keys: di,
		defaults: ui,
		unit: "µS/cm",
		min: "0",
		max: "10000",
		step: "0.1",
		labels: {
			low_threshold_micro_siemens_per_cm: "threshold_field.low_trigger",
			low_clear_micro_siemens_per_cm: "threshold_field.low_clear",
			high_clear_micro_siemens_per_cm: "threshold_field.high_clear",
			high_threshold_micro_siemens_per_cm: "threshold_field.high_trigger"
		},
		validate: (e, t) => _i(e, t),
		seed: (e) => vi(e)
	},
	{
		problemRole: "co2_stress",
		configRole: "co2",
		keys: bi,
		defaults: yi,
		unit: "ppm",
		min: "0",
		max: "10000",
		step: "1",
		labels: {
			threshold_ppm: "threshold_field.high_trigger",
			clear_ppm: "threshold_field.high_clear"
		},
		validate: (e, t) => Ei(e, t),
		seed: (e) => Di(e)
	},
	{
		problemRole: "soil_temperature_stress",
		configRole: "soil_temperature",
		keys: ki,
		defaults: Oi,
		unit: "°C",
		min: "-20",
		max: "60",
		step: "0.1",
		labels: {
			cold_threshold_celsius: "threshold_field.cold_trigger",
			cold_clear_celsius: "threshold_field.cold_clear",
			hot_clear_celsius: "threshold_field.hot_clear",
			hot_threshold_celsius: "threshold_field.hot_trigger"
		},
		validate: (e, t) => Fi(e, t),
		seed: (e) => Ii(e)
	},
	{
		problemRole: "low_battery",
		configRole: "battery",
		keys: Ri,
		defaults: Li,
		unit: "%",
		min: "0",
		max: "100",
		step: "1",
		labels: {
			threshold_percent: "threshold_field.low_trigger",
			clear_percent: "threshold_field.low_clear"
		},
		validate: (e, t) => Ui(e, t),
		seed: (e) => Wi(e)
	},
	{
		problemRole: "low_light",
		configRole: "illuminance",
		keys: Ki,
		defaults: Gi,
		unit: "lx",
		min: "0",
		max: "200000",
		step: "0.1",
		labels: {
			target_lux: "threshold_field.target",
			clear_lux: "threshold_field.clear"
		},
		validate: (e, t) => Zi(e, t),
		seed: (e) => Qi(e)
	}
].map((e) => [e.problemRole, e])), _m = "M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z", vm = "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2Z", ym = "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2Z", bm = "M17.75 21.16L15 18.16L16.16 17L17.75 18.59L21.34 15L22.5 16.41L17.75 21.16M10 21H12.8C13.04 21.41 13.33 21.79 13.65 22.13C13.29 22.66 12.69 23 12 23C10.9 23 10 22.11 10 21M3 20V19L5 17V11C5 7.9 7.03 5.18 10 4.29V4C10 2.9 10.9 2 12 2C13.11 2 14 2.9 14 4V4.29C16.97 5.18 19 7.9 19 11V12.08L18 12L17 12.08V11C17 8.24 14.76 6 12 6C9.24 6 7 8.24 7 11V18H12C12 18.7 12.12 19.37 12.34 20H3Z", xm = "M21 3H3v6h1v12h16V9h1V3ZM5 5h14v2H5V5Zm1 4h12v10H6V9Zm3 2v2h6v-2H9Z", Sm = "M3 6h18v2H3V6Zm0 5h18v2H3v-2Zm0 5h18v2H3v-2Z", Cm = /^\/plant\/([^/]+)(?:\/(sensors))?\/?$/, wm = /^\/notifications\/?$/, Tm = /^\/retired(?:\/([^/]+))?\/?$/, Em = "new-note", Dm = (e) => {
	let t = new Date(e);
	return (/* @__PURE__ */ new Date(t.getTime() - t.getTimezoneOffset() * 6e4)).toISOString().slice(0, 16);
}, Om = 3e4, km = 2500, Am = 10, jm = 2e3, Mm = {
	fertilizing: ["product", "amount"],
	pruning: ["part"],
	repotting: ["container", "medium"],
	pest_control: ["pest", "product"]
};
async function Nm(e, t, n, r, i = () => !0) {
	try {
		return await z.uploadImage(e, t, n, r);
	} catch (a) {
		if (!(a instanceof L && a.code === "revision_conflict")) throw a;
		let o = (await z.list(e)).find((e) => e.id === t);
		if (!o || o.revision === n || !i(o)) throw a;
		return await z.uploadImage(e, t, o.revision, r);
	}
}
function Pm(e) {
	let t = -e.getTimezoneOffset();
	return `${new Date(e.getTime() + t * 6e4).toISOString().slice(0, 19)}${t < 0 ? "-" : "+"}${String(Math.floor(Math.abs(t) / 60)).padStart(2, "0")}:${String(Math.abs(t) % 60).padStart(2, "0")}`;
}
var Fm = "smart_plants.history_role", Im = "smart_plants.history_range", Lm = 3e5, Rm = 3e4, zm = 400, Bm = 2e3, Vm = 1e3, Hm = (e, t) => e !== t && (e?.state !== t?.state || JSON.stringify(e?.attributes) !== JSON.stringify(t?.attributes)), Um = (e, t) => !!e && !!t && e !== t && (e.attributes.snoozed_until ?? null) !== (t.attributes.snoozed_until ?? null);
function Wm(e) {
	try {
		return localStorage.getItem(e);
	} catch {
		return null;
	}
}
function Gm(e, t) {
	try {
		localStorage.setItem(e, t);
	} catch {}
}
var $ = class i extends k {
	constructor(...e) {
		super(...e), this.narrow = !1, this._plants = [], this._loading = !0, this._error = "", this._notice = "", this._view = { kind: "list" }, this._detailSection = "overview", this._formBusy = !1, this._capabilities = null, this._updateAvailable = !1, this._blocked = !0, this._areas = [], this._entities = [], this._devices = [], this._states = {}, this._evaluations = {}, this._health = {}, this._healthError = "", this._careHistory = null, this._historyRole = ((e) => nn(e) ? e : "moisture")(Wm(Fm)), this._historyRange = ((e) => Vn(e) ? e : "7d")(Wm(Im)), this._history = null, this._careError = "", this._careLoadError = "", this._careDate = "", this._careNote = "", this._careKind = "watering", this._careFields = {}, this._careEditingId = null, this._registryError = "", this._areaReview = !1, this._overview = {}, this._overviewError = "", this._statusRead = !1, this._thumbnails = {}, this._photoMeta = {}, this._watering = /* @__PURE__ */ new Set(), this._edits = null, this._conflict = null, this._allSensors = !1, this._preview = null, this._provider = "manual", this._query = "", this._results = [], this._related = [], this._relatedAllPlants = [], this._relatedExpanded = /* @__PURE__ */ new Set(), this._image = null, this._imageFor = null, this._imageLoading = !1, this._imageError = null, this._dialog = null, this._archivedCount = 0, this._rejected = [], this._removing = null, this._refreshWaits = !1, this._snoozeDraft = null, this._winterDraft = null, this._winterBase = null, this._winterStored = null, this._winterChanged = !1, this._winterOpen = !1, this._restEditor = null, this._taskEditor = null, this._automateTaskId = null, this._carePending = /* @__PURE__ */ new Set(), this._careTaskId = null, this._wizardStarted = !1, this._notificationsOpen = !1, this._notificationsReturn = null, this._notifications = null, this._notificationsFor = null, this._notificationsRequest = 0, this._creationNotice = "", this._creationPhoto = "", this._createdPlantId = null, this._thresholdRole = null, this._thresholdEdits = null, this._thresholdBaseline = null, this._thresholdError = "", this._targetsChecked = !1, this._pendingThresholdSwitch = null, this._sourceRole = null, this._sourceEdits = null, this._sourceBaseline = null, this._sourceError = "", this._sourceUnavailable = null, this._pendingSourceSwitch = null, this._sourceMode = "combine", this._moistureMode = null, this._moistureSourceError = "", this._expanded = /* @__PURE__ */ new Set(), this._opened = /* @__PURE__ */ new Set(), this._settingsOpen = /* @__PURE__ */ new Set(), this._careFilter = "all", this._careFormOpen = !1, this._careLimit = Am, this._careAsk = null, this._careFlash = null, this._careInitial = "", this._careReturn = null, this._careReturnKey = "", this._careReturnSection = null, this._careSavedId = null, this._careAnnounce = "", this._carePicked = [], this._careRemoved = /* @__PURE__ */ new Set(), this._photoStatus = "", this._photoAlert = "", this._photoRetry = null, this._lowDisk = null, this._photoDrop = !1, this._formRetry = !1, this._viewer = null, this._viewerReturn = null, this._pickKey = 0, this._lowDiskEntry = null, this._notePending = null, this._savedNote = null, this._formGen = 0, this._preparing = 0, this._preparingGen = 0, this._photoSavedText = "", this._sproutEvent = null, this._sproutPhotos = /* @__PURE__ */ new Set(), this._pickQueue = Promise.resolve(), this._staged = [], this._review = null, this._cropping = null, this._cropWaiting = null, this._hoverChanged = () => this.requestUpdate(), this._allSourceSensors = !1, this._base = null, this._baseArea = "", this._imageKey = null, this._imageRequest = 0, this._thumbnailKeys = {}, this._thumbnailAborts = /* @__PURE__ */ new Map(), this._thumbnailWanted = /* @__PURE__ */ new Set(), this._thumbnailRetries = /* @__PURE__ */ new Map(), this._request = 0, this._careRequest = 0, this._historyRequest = 0, this._historyLoadedAt = 0, this._providerRequest = 0, this._context = 0, this._subscriptionGeneration = 0, this._focusReturn = null, this._registriesDue = !1, this._registryLive = !1, this._ownWriteAt = -1e400, this._relatedFor = null, this._relatedRequest = 0, this._relatedAt = -1e400, this._registryChanged = () => {
			this._refresh();
		}, this._ready = () => {
			this._thumbnailRetries.clear(), this._refresh();
		}, this._disconnected = () => {
			this._context++, this._formBusy = !1, this._removing = null, this._blocked = !0, this._request++, this._providerRequest++, this._preview = null, this._clearImage(), this._error = this._l.t("error.disconnected");
		}, this._visible = () => {
			document.hidden || this._refreshQuietly();
		}, this._routeApplied = null, this._beforeUnload = (e) => {
			e.preventDefault(), e.returnValue = "";
		}, this._unloadGuard = !1;
	}
	get _l() {
		return Mr(this.hass);
	}
	willUpdate(e) {
		this._viewer && this._careHistory && (this._viewer.timeline ? !this._timelineItems().length : !J(this._careHistory.events.find((e) => e.id === this._viewer?.eventId))) && this._closeViewer(), this._review && !this._reviewItems().length && this._finishReview(this._review.mode === "new" ? "discard" : "done"), this._cropping && !this._sourceOf(this._cropping.key) && this._closeCrop(), e.has("hass") && (this.hass?.states && (this._states = Object.fromEntries(Object.entries(this.hass.states).filter(([e, t]) => Gt(t) && t.entity_id === e))), this._syncImage()), this._syncHistory();
	}
	updated(e) {
		this._syncUnloadGuard(), this._applyRoute(), e.has("hass") && (this.hass?.connection !== this._connection && (this._unbind(), this._bind(), this._refresh()), this.hass?.user?.is_admin === !1 && this._unbind(), this._watchCare(e.get("hass"))), this._syncRelated(), this._syncNotifications(), this._fadeLoaded(e);
		let t = this.shadowRoot?.querySelector("dialog"), n = null;
		try {
			n = this.shadowRoot?.activeElement;
		} catch {
			n = null;
		}
		t?.open && (!n || !t.contains(n) || n.matches(":disabled")) && t.querySelector("button")?.focus(), this._keepCareFocus(n);
	}
	_keepCareFocus(e) {
		if (this._careAsk) return;
		let t = this.shadowRoot?.querySelector("sp-care-sheet");
		t?.dialog?.open && (!e?.isConnected || e.matches(":disabled") || e.closest("fieldset[disabled]")) && (t.querySelector(".photo-alert .retry:not(:disabled)") ?? t.querySelector(".care-stale .reload:not(:disabled)") ?? t.querySelector("[slot=heading]"))?.focus({ preventScroll: !0 });
	}
	_fadeLoaded(e) {
		if (e.has("_history")) {
			let t = e.get("_history");
			t?.status === "loading" && !t.stale && this._history?.status === "ready" && this._history.key === t.key && io(this.shadowRoot?.querySelector(".history-plot"));
		}
		e.has("_careHistory") && e.get("_careHistory") === null && this._careHistory && this.shadowRoot?.querySelectorAll(".care-content").forEach((e) => io(e));
	}
	connectedCallback() {
		super.connectedCallback(), this.hasUpdated && (this._bind(), this._refresh(), this._syncImage());
		for (let e of [
			"ha-tab-group",
			"ha-expansion-panel",
			"ha-alert",
			"ha-area-picker",
			"ha-menu-button"
		]) customElements.whenDefined(e).then(() => this.requestUpdate());
		this._timer = setInterval(() => {
			document.hidden || this._refreshQuietly();
		}, Rm), document.addEventListener("visibilitychange", this._visible), this._hoverQuery = typeof window.matchMedia == "function" ? window.matchMedia("(hover: none)") : void 0, this._hoverQuery?.addEventListener?.("change", this._hoverChanged);
	}
	disconnectedCallback() {
		this._context++, this._formBusy = !1, this._request++, this._providerRequest++, this._clearImage(), this._clearThumbnails(!0), this._unbind(), clearInterval(this._timer), document.removeEventListener("visibilitychange", this._visible), this._clearCareTimer(), this._resetCarePhotos(), window.clearTimeout(this._careFlashTimer), window.clearTimeout(this._planFlashTimer), window.removeEventListener("beforeunload", this._beforeUnload), this._unloadGuard = !1, this._hoverQuery?.removeEventListener?.("change", this._hoverChanged), super.disconnectedCallback();
	}
	_refreshQuietly() {
		!this._formBusy && !this._loading && this.isConnected && this._refresh(!1, !this._registryLive);
	}
	_watchCare(e) {
		let t = e?.states, n = this.hass?.states;
		if (!t || !n || t === n) return;
		let r = this._view.kind === "detail" ? `smart_plants:${this._view.plantId}:care` : null;
		this._entities.some((e) => e.platform === "smart_plants" && (r !== null && e.unique_id.startsWith(r) && Hm(t[e.entity_id], n[e.entity_id]) || e.entity_id.startsWith("binary_sensor.") && Um(t[e.entity_id], n[e.entity_id]))) && (this._carePending.size || this._watering.size || Date.now() - this._ownWriteAt < Bm || this._scheduleCareRefresh());
	}
	_scheduleCareRefresh() {
		this._careTimer === void 0 && (this._careTimer = setTimeout(() => {
			this._careTimer = void 0, this.isConnected && (this._formBusy ? this._scheduleCareRefresh() : this._refresh(!1, !1));
		}, zm));
	}
	_clearCareTimer() {
		clearTimeout(this._careTimer), this._careTimer = void 0;
	}
	_syncRelated() {
		let e = this._view.kind === "detail" ? this._plantById(this._view.plantId) : void 0;
		if (!e || !this.hass || this._blocked || !this.isConnected) return;
		let t = [
			e.id,
			da(e, this._devices)?.id ?? "",
			kp(this._entities) ?? ""
		].join(" "), n = Object.keys(this._states).filter((e) => e.startsWith("automation.")).sort().join(" "), r = this._relatedFor;
		(r?.target !== t || r.automations !== n) && (this._relatedFor = {
			target: t,
			automations: n
		}, r?.target === t ? this._scheduleRelated() : this._loadRelated());
	}
	_scheduleRelated() {
		this._relatedTimer === void 0 && (this._relatedTimer = setTimeout(() => {
			this._relatedTimer = void 0, this._loadRelated();
		}, Math.max(0, this._relatedAt + Vm - Date.now())));
	}
	_loadRelated() {
		clearTimeout(this._relatedTimer), this._relatedTimer = void 0;
		let e = this._view.kind === "detail" ? this._plantById(this._view.plantId) : void 0, t = this.hass;
		if (!e || !t) return;
		let n = da(e, this._devices), r = kp(this._entities), i = ++this._relatedRequest;
		this._relatedAt = Date.now(), Promise.allSettled([n ? z.related(t, n.id) : [], r ? z.relatedToEntity(t, r) : []]).then(([e, t]) => {
			i === this._relatedRequest && (e.status === "fulfilled" && (this._related = e.value), t.status === "fulfilled" && (this._relatedAllPlants = t.value), (e.status === "rejected" || t.status === "rejected") && (this._notice = this._l.t("notice.related_failed")));
		});
	}
	_forgetRelated() {
		clearTimeout(this._relatedTimer), this._relatedTimer = void 0, this._relatedRequest++, this._relatedFor = null;
	}
	_bind() {
		if (!this.hass || this.hass.user?.is_admin === !1 || this._connection) return;
		let e = this.hass.connection;
		this._connection = e;
		let t = this._subscriptionGeneration;
		e.addEventListener?.("ready", this._ready), e.addEventListener?.("disconnected", this._disconnected), z.subscribeRegistry(this.hass, this._registryChanged).then((n) => {
			this._connection !== e || t !== this._subscriptionGeneration || !this.isConnected ? n() : (this._unsubscribe = n, this._registryLive = !!e.subscribeEvents);
		}).catch(() => {
			this._registryError = this._l.t("error.registry_updates");
		}), e.subscribeEvents?.(() => {
			this._notificationsFor = null, this._syncNotifications();
		}, "automation_reloaded").then((n) => {
			this._connection !== e || t !== this._subscriptionGeneration || !this.isConnected ? n() : this._notificationsUnsubscribe = n;
		}).catch(() => void 0);
	}
	_syncNotifications() {
		let e = this.hass;
		if (!e || this._blocked || !this.isConnected || e.user?.is_admin === !1) return;
		let t = Object.keys(this._states).filter((e) => e.startsWith("automation.")).sort(), n = t.join(" ");
		if (this._notificationsFor === n) return;
		this._notificationsFor = n;
		let r = ++this._notificationsRequest;
		this._notificationsAbort?.abort();
		let i = new AbortController();
		this._notificationsAbort = i, qp(e, t, void 0, i.signal).then((e) => {
			r === this._notificationsRequest && !i.signal.aborted && this.isConnected && (this._notificationsAbort = void 0, this._notifications = e);
		});
	}
	_notificationCount() {
		return (this._notifications ?? []).filter((e) => this._states[e.entityId]).length;
	}
	_unbind() {
		this._context++, this._formBusy = !1, this._request++, this._providerRequest++, this._preview = null, this._blocked = !0, this._clearImage(), this._clearThumbnails(), this._forgetRelated(), this._subscriptionGeneration++, this._unsubscribe?.(), this._unsubscribe = void 0, this._registryLive = !1, this._notificationsUnsubscribe?.(), this._notificationsUnsubscribe = void 0, this._notificationsRequest++, this._notificationsFor = null, this._notificationsAbort?.abort(), this._notificationsAbort = void 0, this._connection?.removeEventListener?.("ready", this._ready), this._connection?.removeEventListener?.("disconnected", this._disconnected), this._connection = void 0;
	}
	_clearThumbnails(e = !1) {
		for (let e of this._thumbnailAborts.values()) e.abort();
		this._thumbnailAborts.clear(), this._thumbnailRetries.clear(), e && this._thumbnailWanted.clear(), this._thumbnails = {}, this._thumbnailKeys = {};
	}
	_thumbnailNear(e) {
		let t = this._plants.find((t) => t.image?.id === e);
		t && !this._thumbnailWanted.has(t.id) && (this._thumbnailWanted.add(t.id), this._syncThumbnails());
	}
	_syncThumbnails() {
		if (this._blocked || !this.hass || this.hass.user?.is_admin === !1 || !this.isConnected) {
			this._clearThumbnails();
			return;
		}
		if (this._view.kind !== "list") {
			for (let [e, t] of this._thumbnailAborts) t.abort(), delete this._thumbnailKeys[e];
			this._thumbnailAborts.clear(), this._thumbnailWanted.clear();
			return;
		}
		let e = this.hass, t = new Map(this._plants.filter((e) => e.image).map((e) => [e.id, e.image.id])), n = (e, t) => `${e}:${t}`;
		for (let e of Object.keys(this._thumbnailKeys)) {
			let r = t.get(e);
			(r === void 0 || this._thumbnailKeys[e] !== n(e, r)) && (this._thumbnailAborts.get(e)?.abort(), this._thumbnailAborts.delete(e), delete this._thumbnailKeys[e]);
		}
		let r = Object.keys(this._thumbnails).filter((e) => this._thumbnails[e].imageId !== t.get(e));
		if (r.length) {
			let e = { ...this._thumbnails };
			for (let t of r) delete e[t];
			this._thumbnails = e;
		}
		for (let [e, n] of this._thumbnailRetries) t.get(e) !== n.imageId && this._thumbnailRetries.delete(e);
		let i = Date.now();
		for (let [r, a] of t) {
			let t = n(r, a);
			if (!this._thumbnailWanted.has(r) || this._thumbnailKeys[r] === t) continue;
			if (this._thumbnails[r]?.imageId === a) {
				this._thumbnailKeys[r] = t;
				continue;
			}
			let o = this._thumbnailRetries.get(r);
			if (o && (o.retryAt === null || i < o.retryAt)) continue;
			this._thumbnailKeys[r] = t;
			let s = new AbortController();
			this._thumbnailAborts.set(r, s), _s.run(() => z.fetchImage(e, r, a, s.signal, "thumb"), s.signal).then((e) => {
				s.signal.aborted || this._thumbnailKeys[r] !== t || (this._thumbnailAborts.delete(r), this._thumbnailRetries.delete(r), this._thumbnails = {
					...this._thumbnails,
					[r]: {
						imageId: a,
						blob: e
					}
				});
			}).catch(() => {
				if (s.signal.aborted || this._thumbnailKeys[r] !== t) return;
				this._thumbnailAborts.delete(r), delete this._thumbnailKeys[r];
				let e = this._thumbnailRetries.get(r), n = (e?.imageId === a ? e.attempts : 0) + 1;
				this._thumbnailRetries.set(r, {
					imageId: a,
					attempts: n,
					retryAt: ys(n)
				});
			});
		}
	}
	_clearImage(e = !1) {
		this._imageRequest++, this._imageAbort?.abort(), this._imageAbort = void 0, this._imageKey = null, e || (this._image = null, this._imageFor = null), this._imageLoading = !1, this._imageError = null;
	}
	_syncImage() {
		if (this._blocked || this.hass?.user?.is_admin === !1) {
			this._clearImage();
			return;
		}
		let e = this._view.kind === "detail" ? this._plantById(this._view.plantId) : void 0, t = this.hass && e?.image ? `${e.id}:${e.image.id}` : null;
		if (t === this._imageKey || !this.isConnected || (this._clearImage(this._image !== null && this._imageFor === e?.image?.id), this._imageKey = t, !t || !this.hass || !e?.image)) return;
		let n = this._imageRequest, r = new AbortController();
		this._imageAbort = r, this._imageLoading = !0;
		let i = this.hass, a = e.id, o = e.image.id;
		_s.run(() => z.fetchImage(i, a, o, r.signal, "thumb2x"), r.signal, !0).then((e) => {
			n === this._imageRequest && this.isConnected && (this._imageAbort = void 0, this._image = e, this._imageFor = o, this._imageLoading = !1);
		}).catch((e) => {
			n === this._imageRequest && (this._imageAbort = void 0, this._imageLoading = !1, e instanceof DOMException && e.name === "AbortError" || (this._imageError = this._friendly(e)));
		});
	}
	async _refresh(e = !0, t = !0) {
		if (!this.isConnected || !this.hass || this.hass.user?.is_admin === !1) return;
		if (t && (this._registriesDue = !0), this._removing && this._base?.id === this._removing) {
			this._refreshWaits = !0;
			return;
		}
		this._refreshWaits = !1;
		let n = ++this._request, r = this.hass, a = this._registriesDue;
		this._clearCareTimer(), e && (this._loading = !0);
		try {
			let t = await z.info(r), { plants: o, rejected: s, archivedCount: c, photoMeta: l } = await z.listWithArchive(r);
			if (n !== this._request || !this.isConnected) return;
			if (this._capabilities = t, this._blocked = !1, this._plants = o, this._rejected = s, this._archivedCount = c, this._photoMeta = l, this._updateAvailable = rp(i.bundleVersion, t.bundle_version), e && (this._error = ""), this._base) {
				let e = o.find((e) => e.id === this._base?.id);
				if (e && e.revision !== this._base.revision && (Kl(this._base, e) && !this._conflict ? this._formBusy || this._rebaseEdits(this._base, e) : this._dialog === "winter" && !this._conflict && Kl(this._base, e, ["winter_thresholds"]) ? (this._absorbWinterChange(e), this._formBusy || this._rebaseEdits(this._base, e)) : this._setConflict(this._base, e)), !e) {
					let e = s.includes(this._base.id);
					this._context++, this._formBusy = !1, this._closeDialog(), this._base = null, this._conflict = null, this._edits = null, this._notice = this._l.t(e ? "notice.unreadable_open" : "notice.deleted_elsewhere"), this.updateComplete.then(() => this.shadowRoot?.querySelector("h1")?.focus());
				}
			}
			this._syncImage();
			let u = z.overview(r).then((e) => ({
				entries: e,
				error: null
			}), (e) => ({
				entries: null,
				error: e
			}));
			if (a) try {
				let [e, t, i, a] = await Promise.all([
					z.areas(r),
					z.entities(r),
					z.devices(r),
					r.states ? null : z.states(r)
				]);
				if (n !== this._request) return;
				if (this._registriesDue = !1, this._areas = e, this._entities = t, this._devices = i, this._states = r.states ? Object.fromEntries(Object.entries(r.states).filter(([e, t]) => Gt(t) && t.entity_id === e)) : Object.fromEntries((a ?? []).map((e) => [e.entity_id, e])), this._registryError = "", this._base && this._edits) {
					let e = da(this._base, i)?.area_id ?? "";
					if (e !== this._baseArea) {
						let t = this._edits.area !== this._baseArea;
						this._notice = this._l.t(t ? "notice.area_changed_retained" : "notice.area_changed_synced", {
							from: this._areaName(this._baseArea),
							to: this._areaName(e)
						}), t || this._edit({ area: e }), this._areaReview = t, this._baseArea = e;
					}
				}
			} catch (e) {
				n === this._request && (this._registryError = this._friendly(e));
			}
			let d = await u;
			if (n === this._request && (d.entries ? (this._overview = Object.fromEntries(d.entries.map((e) => [e.plant_id, e])), this._overviewError = "") : (this._overview = {}, this._overviewError = this._friendly(d.error)), this._statusRead = !0), n === this._request && this._syncThumbnails(), this._view.kind === "detail") {
				let e = this._view.plantId;
				try {
					let t = await z.evaluation(r, e);
					n === this._request && (this._evaluations = {
						...this._evaluations,
						[e]: t
					});
				} catch {
					if (n === this._request) {
						let t = { ...this._evaluations };
						delete t[e], this._evaluations = t;
					}
				}
			}
			if (this._view.kind === "detail") {
				let e = this._view.plantId;
				await this._loadCare(e, this._context, n);
				try {
					let t = await z.plantHealth(r, e);
					n === this._request && (this._health = {
						...this._health,
						[e]: t
					}, this._healthError = "");
				} catch (t) {
					if (n === this._request) {
						let n = { ...this._health };
						delete n[e], this._health = n, this._healthError = this._friendly(t);
					}
				}
			}
		} catch (e) {
			n === this._request && (this._error = this._friendly(e), this._blocked = !0, this._statusRead = !0, this._clearImage());
		} finally {
			n === this._request && (this._loading = !1);
		}
	}
	_friendly(e) {
		let t = e instanceof L ? `api_error.${e.code}` : "";
		return B(t) ? this._l.t(t) : e instanceof L ? Js(this._l, e, () => this._l.t("api_error.unknown")) : this._l.t("api_error.unknown");
	}
	_plantById(e) {
		return this._plants.find((t) => t.id === e);
	}
	_applyRoute() {
		let e = this.route?.path ?? "";
		if (wm.test(e)) {
			if (e === this._routeApplied) return;
			this._routeApplied = e, this._view.kind !== "notifications" && this._show({
				kind: "notifications",
				from: null
			}, !0);
			return;
		}
		if (this._routeApplied && wm.test(this._routeApplied) && this._view.kind === "notifications") {
			this._routeApplied = null, this._leaveNotifications();
			return;
		}
		let t = Tm.exec(e);
		if (t) {
			if (e === this._routeApplied) return;
			this._routeApplied = e;
			let n = null;
			try {
				n = t[1] ? decodeURIComponent(t[1]) : null;
			} catch {
				n = null;
			}
			(this._view.kind !== "archive" || this._view.plantId !== n) && this._show({
				kind: "archive",
				plantId: n
			}, !0);
			return;
		}
		if (this._routeApplied && Tm.test(this._routeApplied) && this._view.kind === "archive") {
			this._routeApplied = null, this._show({ kind: "list" }, !0);
			return;
		}
		let n = Cm.exec(e);
		if (!n) {
			this._routeApplied = null;
			return;
		}
		if (e === this._routeApplied || this._loading || this._blocked) return;
		this._routeApplied = e;
		let r;
		try {
			r = decodeURIComponent(n[1]);
		} catch {
			return;
		}
		this._plantById(r) ? this._openFromOverview({
			plantId: r,
			...n[2] ? { section: "sensors" } : {}
		}, !0) : this._clearRoute();
	}
	_clearRoute() {
		let e = this.route?.path ?? "";
		(Cm.test(e) || wm.test(e) || Tm.test(e)) && (history.replaceState(null, "", this.route?.prefix || "/smart-plants"), window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: !0 } })));
	}
	_plantAreaNames() {
		return Object.fromEntries(this._plants.map((e) => {
			let t = da(e, this._devices)?.area_id;
			return [e.id, t ? this._areaName(t) : null];
		}));
	}
	_areaName(e) {
		return this._areas.find((t) => t.area_id === e)?.name ?? (e || this._l.t("area.none"));
	}
	_setConflict(e, t) {
		let n = [
			"name",
			"acquired_at",
			"placement",
			"watering_detection",
			"category",
			"tags",
			"species",
			"image",
			"lifecycle_state",
			"roles",
			"winter_thresholds"
		].filter((n) => JSON.stringify(e[n]) !== JSON.stringify(t[n])).map((n) => n === "roles" ? this._l.t("conflict.roles_changed") : n === "winter_thresholds" ? this._l.t("conflict.winter_changed") : `${this._l.t(`conflict_field.${n}`)}: ${JSON.stringify(e[n])} → ${JSON.stringify(t[n])}`);
		this._conflict = {
			before: e,
			after: t,
			changes: n
		}, this._preview = null, this._providerRequest++;
	}
	_beginEdit(e) {
		let t = U(e);
		this._base = structuredClone(e), this._baseArea = da(e, this._devices)?.area_id ?? "", this._edits = {
			name: e.name,
			acquired: e.acquired_at ?? "",
			placement: structuredClone(e.placement),
			wateringDetection: e.watering_detection ?? null,
			category: e.category ?? "",
			tagText: e.tags.join(", "),
			area: this._baseArea,
			common: e.species?.snapshot.common_name ?? "",
			latin: e.species?.snapshot.latin_name ?? "",
			moisture: t ? aa(t) : null
		}, this._conflict = null, this._areaReview = !1, this._targetsChecked = !1, this._preview = null, this._results = [], this._provider = "manual", this._thresholdRole = null, this._thresholdEdits = null, this._thresholdBaseline = null, this._thresholdError = "", this._pendingThresholdSwitch = null, this._sourceRole = null, this._sourceEdits = null, this._sourceBaseline = null, this._sourceError = "", this._pendingSourceSwitch = null, this._allSourceSensors = !1, this._sourceUnavailable = null, this._moistureSourceError = "";
	}
	_show(e, t = !1) {
		let n = this._view.kind === "detail" && (e.kind !== "detail" || e.plantId !== this._view.plantId);
		if (!t && n && this._photosUnsaved() && !window.confirm(this._l.t("care_photos.leave_confirm"))) return;
		let r = Cm.exec(this.route?.path ?? "");
		if (r && (e.kind !== "detail" || encodeURIComponent(e.plantId) !== r[1]) && this._clearRoute(), wm.test(this.route?.path ?? "") && e.kind !== "notifications" && this._clearRoute(), Tm.test(this.route?.path ?? "") && e.kind !== "archive" && this._clearRoute(), this._context++, this._closeDialog(), this._formBusy = !1, this._notificationsOpen = !1, this._notificationsReturn = null, e.kind !== "detail" && this._resetCarePhotos(), this._providerRequest++, this._view = e, this._error = "", this._notice = "", this._healthError = "", this._careHistory = null, this._careError = "", this._careLoadError = "", this._forgetRelated(), this._related = [], this._relatedAllPlants = [], this._relatedExpanded = /* @__PURE__ */ new Set(), e.kind === "create" && (this._wizardStarted = !0), e.kind === "detail") {
			this._detailSection = "overview", this._expanded = /* @__PURE__ */ new Set(), this._opened = /* @__PURE__ */ new Set(), this._settingsOpen = /* @__PURE__ */ new Set(), this._moistureMode = null, this._winterOpen = !1, this._careFilter = "all", this._careLimit = Am, this._careFormOpen = !1, this._careEditingId = null, this._careSavedId = null, this._careReturn = null, this._careReturnKey = "", this._careReturnSection = null, this._careAnnounce = "", this._careAsk?.answer(!1), window.clearTimeout(this._careFlashTimer), this._careFlash = null, this._careTaskId = null, this._careKind = "watering", this._careFields = {}, this._resetCarePhotos();
			let t = /* @__PURE__ */ new Date();
			this._careDate = (/* @__PURE__ */ new Date(t.getTime() - t.getTimezoneOffset() * 6e4)).toISOString().slice(0, 16), this._careNote = "";
			let n = this._plantById(e.plantId);
			n && this._beginEdit(n);
			let r = e.plantId, i = this.hass, a = this._context;
			i && !this._blocked && (this._loadCare(r, a), z.evaluation(i, r).then((e) => {
				a === this._context && (this._evaluations = {
					...this._evaluations,
					[r]: e
				});
			}).catch(() => void 0), z.plantHealth(i, r).then((e) => {
				a === this._context && (this._health = {
					...this._health,
					[r]: e
				}, this._healthError = "");
			}).catch((e) => {
				if (a === this._context) {
					let t = { ...this._health };
					delete t[r], this._health = t, this._healthError = this._friendly(e);
				}
			}));
		} else this._base = null, this._edits = null, this._conflict = null;
		this._syncImage(), this._syncThumbnails(), this.updateComplete.then(() => this.shadowRoot?.querySelector("h1")?.focus());
	}
	_handleMenuAction(e) {
		e.detail.item.value === "add-plant" && this._show({ kind: "create" }), e.detail.item.value === "back-to-overview" && this._show({ kind: "list" }), e.detail.item.value === "notifications" && this._openNotificationsPage(), e.detail.item.value === "archive" && !this._formBusy && this._openArchive(null), e.detail.item.value === "snooze-all" && this._openSnoozeAll(), e.detail.item.value === "integration-options" && this._navigate("/config/integrations/integration/smart_plants"), e.detail.item.value === "documentation" && window.open(sm, "_blank", "noopener,noreferrer");
	}
	_handlePlantAction(e, t) {
		let n = da(e, this._devices);
		t === "open-device" && n && this._navigate(`/config/devices/device/${encodeURIComponent(n.id)}`), t === "download-diagnostics" && this._downloadDiagnostics(e), t === "toggle-monitoring" && this._toggleMonitoring(e), t === "snooze" && this._openSnooze(e), t === "delete-plant" && this._openDialog("delete", this._plantMenuTrigger()), t === "retire-plant" && this._openDialog("retire", this._plantMenuTrigger());
	}
	_plantMenuTrigger() {
		return this.shadowRoot?.querySelector(".plant-menu [slot=trigger]") ?? null;
	}
	_openNotificationsPage() {
		this._formBusy || (this._show({
			kind: "notifications",
			from: this._view.kind === "detail" ? this._view.plantId : null
		}), this._navigate(`${this.route?.prefix || "/smart-plants"}/notifications`));
	}
	_openArchive(e, t = !1) {
		this._show({
			kind: "archive",
			plantId: e
		});
		let n = `${this.route?.prefix || "/smart-plants"}/retired${e ? `/${encodeURIComponent(e)}` : ""}`;
		location.pathname !== n && (t ? (history.replaceState(null, "", n), window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: !0 } }))) : this._navigate(n));
	}
	_leaveNotifications() {
		let e = this._view.kind === "notifications" ? this._view.from : null;
		this._show(e && this._plantById(e) ? {
			kind: "detail",
			plantId: e
		} : { kind: "list" });
	}
	_openNotifications(e) {
		this._notificationsReturn = e, this._notificationsOpen = !0;
	}
	_closeNotifications() {
		this._notificationsOpen = !1;
		let e = this._notificationsReturn?.isConnected ? this._notificationsReturn : this.shadowRoot?.querySelector(".panel-appbar ha-dropdown [slot=trigger]");
		this._notificationsReturn = null, e?.focus();
	}
	_navigate(e) {
		history.pushState(null, "", e), window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: !1 } }));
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
	_openFromOverview(e, t = !1) {
		this._show({
			kind: "detail",
			plantId: e.plantId
		}, t), e.section && (this._detailSection = e.section);
	}
	_selectSection(e) {
		Gu.includes(e) && e !== this._detailSection && (this._detailSection = e);
	}
	_openSection(e) {
		this._selectSection(e);
		let t = this._context;
		this.updateComplete.then(() => {
			if (t !== this._context) return;
			let n = this.shadowRoot;
			(n?.querySelector(`#tab-${e}`) ?? [...n?.querySelectorAll("ha-tab-group-tab") ?? []].find((t) => t.panel === e))?.focus();
		});
	}
	_goTo(e, t, n) {
		this._selectSection(e), n && this._setExpanded(n, !0);
		let r = this._context;
		this.updateComplete.then(() => {
			if (r !== this._context || !t) return;
			let e = this.shadowRoot?.querySelector(t);
			e?.scrollIntoView?.({ block: "nearest" }), e?.focus();
		});
	}
	_setExpanded(e, t) {
		let n = new Set(this._expanded);
		t ? n.add(e) : n.delete(e), this._expanded = n;
	}
	_followQuickWrite(e) {
		this._base?.id === e.id && !this._conflict && !this._formBusy && this._base.revision + 1 === e.revision && this._rebaseEdits(this._base, e);
	}
	async _withRevision(e, t) {
		let n = this._plantById(e);
		if (!n) throw new L("not_found", "Plant not found.");
		try {
			return await t(n.revision);
		} catch (n) {
			if (!(n instanceof L && n.code === "revision_conflict")) throw n;
			await this._refresh(!1);
			let r = this._plantById(e);
			if (!r) throw n;
			return await t(r.revision);
		}
	}
	_setWatering(e, t) {
		let n = new Set(this._watering);
		t ? n.add(e) : n.delete(e), this._watering = n;
	}
	_adopt(e) {
		this._ownWriteAt = Date.now();
		let t = this._plantById(e.id);
		(!t || t.revision <= e.revision) && (this._plants = this._plants.map((t) => t.id === e.id ? e : t));
		let n = this._overview[e.id];
		n && n.revision < e.revision && (this._overview = {
			...this._overview,
			[e.id]: {
				...n,
				revision: e.revision
			}
		});
	}
	async _logWatering(e) {
		let t = this._plantById(e);
		if (!this.hass || !t || this._blocked || this._watering.has(e)) return;
		let n = this.hass, r = this._l;
		this._setWatering(e, !0), this._error = "", this._request++;
		try {
			let i = await this._withRevision(e, (t) => z.addWatering(n, e, t, Pm(/* @__PURE__ */ new Date()), null));
			this._adopt(i.plant), this._followQuickWrite(i.plant);
			let a = this._overview[e];
			a && (this._overview = {
				...this._overview,
				[e]: {
					...a,
					last_watered_at: i.event.occurred_at
				}
			}), this._toast(r.t("watering.logged", { name: t.name }), {
				text: r.t("watering.undo"),
				action: () => {
					this._confirmPhotoLoss(e, i.event.id, J(i.event)) && this._undoWatering(e, t.name, i.event.id);
				}
			});
		} catch (e) {
			this._error = this._friendly(e);
		} finally {
			this._setWatering(e, !1), this._refresh(!1);
		}
	}
	async _undoWatering(e, t, n) {
		if (!this.hass || this._blocked) return;
		let r = this.hass;
		this._request++;
		try {
			let i = await this._withRevision(e, (t) => z.deleteCareEvent(r, e, t, n));
			this._adopt(i.plant), this._followQuickWrite(i.plant);
			let a = this._overview[e];
			a && (this._overview = {
				...this._overview,
				[e]: {
					...a,
					last_watered_at: i.summary.last_watered_at
				}
			}), this._toast(this._l.t("watering.removed", { name: t }));
		} catch (e) {
			this._error = this._friendly(e);
		} finally {
			this._refresh(!1);
		}
	}
	async _loadCare(e, t, n) {
		if (!this.hass) return;
		let r = ++this._careRequest;
		try {
			let i = await z.careHistory(this.hass, e);
			r === this._careRequest && t === this._context && (n === void 0 || n === this._request) && this._view.kind === "detail" && this._view.plantId === e && (this._careHistory = i, this._careLoadError = "");
		} catch (e) {
			r === this._careRequest && t === this._context && (n === void 0 || n === this._request) && (this._careHistory = null, this._careLoadError = this._friendly(e));
		}
	}
	_renderCareMissing(e) {
		let t = this._l;
		return this._careLoadError ? D`<div class="card-b load-error" role="alert"><span>${t.t("care.load_failed", { error: this._careLoadError })}</span>
      <button type="button" class="btn text sm" @click=${(t) => this._retryCare(e, t.currentTarget)}>${t.t("history.retry")}</button></div>` : D`<div class="care-skeleton" aria-busy="true"><p class="sr-only" role="status">${t.t("care.loading")}</p>
      <ul class="list" aria-hidden="true">${[0, 1].map(() => D`<li class="li"><span class="sk round sk-ic"></span><span class="li-main"><span class="sk line sk-title"></span><span class="sk line sk-meta"></span></span><span></span></li>`)}</ul></div>`;
	}
	_retryCare(e, t) {
		let n = this._context;
		this._careLoadError = "", this._loadCare(e, n).then(() => this._refocus(t, n));
	}
	_refocus(e, t) {
		this.updateComplete.then(() => {
			t === this._context && !e.isConnected && this.shadowRoot?.querySelector("h1")?.focus();
		});
	}
	_renderStatusError() {
		let e = this._l;
		return D`<div class="error load-error" role="alert"><span>${e.t("overview.status_unavailable", { error: this._overviewError })}</span>
      <button type="button" class="btn text sm" ?disabled=${this._loading} @click=${(e) => {
			let t = e.currentTarget, n = this._context;
			this._refresh(!1).then(() => this._refocus(t, n));
		}}>${e.t("history.retry")}</button></div>`;
	}
	_historyEntity(e, t) {
		let n = `smart_plants:${e.id}:${t}`;
		return this._entities.find((e) => e.platform === "smart_plants" && e.unique_id === n && e.entity_id.startsWith("sensor."))?.entity_id;
	}
	_historyRoles(e) {
		return tn.filter((t) => ((t === "moisture" ? U(e) : ba(e, t))?.sources.length ?? 0) > 0 && this._historyEntity(e, t) !== void 0);
	}
	_historyTarget(e) {
		let t = this._historyRoles(e), n = t.includes(this._historyRole) ? this._historyRole : t[0], r = n ? this._historyEntity(e, n) : void 0;
		return n && r ? {
			role: n,
			roles: t,
			entityId: r,
			key: `${r}|${this._historyRange}`
		} : null;
	}
	_syncHistory(e = !1) {
		let t = this._view.kind === "detail" && this._detailSection === "overview" ? this._plantById(this._view.plantId) : void 0;
		if (!t || !this.hass || this._blocked || !this.isConnected) return;
		let n = this._historyTarget(t);
		if (!n) return;
		let { key: r, entityId: i, role: a } = n, o = this._history?.key === r;
		if (o && !e && Date.now() - this._historyLoadedAt < Lm) return;
		let s = ++this._historyRequest;
		if (this._historyLoadedAt = Date.now(), !o || this._history?.status !== "ready") {
			let e = this._history, t = e?.key.slice(e.key.lastIndexOf("|") + 1), n = e && !o && e.key.startsWith(`${i}|`) && t ? e.status === "ready" ? e.points.length ? {
				range: t,
				points: e.points
			} : void 0 : e.stale : void 0;
			this._history = {
				key: r,
				status: "loading",
				points: [],
				...n ? { stale: n } : {}
			};
		}
		let c = Bn[this._historyRange], l = a === "temperature" || a === "soil_temperature" ? { temperature: "°C" } : void 0;
		z.statistics(this.hass, i, new Date(Date.now() - c.spanMs), c.period, l).then((e) => {
			s === this._historyRequest && (this._history = {
				key: r,
				status: "ready",
				points: e
			});
		}).catch((e) => {
			s === this._historyRequest && (this._history = {
				key: r,
				status: e instanceof L && e.code === "unknown_command" ? "unavailable" : "error",
				points: []
			});
		});
	}
	_renderHistory(e) {
		let t = this._historyTarget(e);
		if (!t) return O;
		let n = this._l, r = this._overview[e.id], i = this._history?.key === t.key ? this._history : null, a = (this._careHistory?.events ?? []).map((e) => ({
			t: Date.parse(e.occurred_at),
			kind: e.kind
		})).filter((e) => Number.isFinite(e.t)), o = r?.last_watered_at ? Date.parse(r.last_watered_at) : NaN;
		return ud(n, {
			roles: t.roles,
			role: t.role,
			range: this._historyRange,
			status: i?.status ?? "loading",
			points: i?.points ?? [],
			stale: i?.stale,
			reading: r?.roles[t.role],
			care: a,
			lastWatered: Number.isFinite(o) ? o : null,
			now: Date.now(),
			onLogCare: this._blocked ? null : (e, n) => this._logCareAt(e ?? (t.role === "moisture" ? "fertilizing" : "watering"), n, e === null),
			onRole: (e) => {
				this._historyRole = e, Gm(Fm, e);
			},
			onRange: (e) => {
				this._historyRange = e, Gm(Im, e);
			},
			onOpen: () => {
				this.dispatchEvent(new CustomEvent("hass-more-info", {
					bubbles: !0,
					composed: !0,
					detail: { entityId: t.entityId }
				}));
			},
			onRetry: () => this._syncHistory(!0)
		});
	}
	_carePayload(e = !1) {
		let t = this._careNote.trim() || null;
		switch (this._careKind) {
			case "watering":
			case "task": return { note: t };
			case "fertilizing": {
				let e = this._careFields.amount?.trim() ? Number(this._careFields.amount) : null;
				return {
					product: this._careFields.product?.trim() || null,
					amount: e,
					unit: e === null ? null : this._careFields.unit || null,
					note: t
				};
			}
			case "pruning": return {
				part: this._careFields.part?.trim() || null,
				note: t
			};
			case "repotting": return {
				container: this._careFields.container?.trim() || null,
				medium: this._careFields.medium?.trim() || null,
				note: t
			};
			case "pest_control": return {
				pest: this._careFields.pest?.trim() || null,
				product: this._careFields.product?.trim() || null,
				note: t
			};
			case "note": return { text: (this._careFields.text?.trim() ?? "") || (e ? null : "") };
		}
	}
	_editCare(e) {
		this._careEditingId = e.id, this._careKind = e.kind, this._careNote = typeof e.payload.note == "string" ? e.payload.note : "", this._careDate = Dm(e.occurred_at);
		let t = e.payload;
		this._careFields = Object.fromEntries(Object.entries(t).map(([e, t]) => [e, t == null ? "" : String(t)])), this._careError = "", this._formGen++, this._clearPicked(), this._careRemoved = /* @__PURE__ */ new Set(), this._photoStatus = "", this._photoAlert = "";
	}
	_eventTitle(e, t) {
		let n = t.task_id ? (e.care_tasks ?? []).find((e) => e.id === t.task_id) : void 0;
		return t.kind === "task" && n ? zc(this._l, n) : this._l.t(`care_kind.${t.kind}`);
	}
	_photoLimits() {
		return this.hass?.user?.is_admin === !1 ? null : Ps(this._capabilities?.care_photo_limits);
	}
	_plantPhotoCount() {
		return (this._careHistory?.events ?? []).reduce((e, t) => e + J(t), 0);
	}
	_photoRoom(e, t) {
		let n = this._l, r = (t?.photos ?? []).filter((e) => !this._careRemoved.has(e)).length, i = e.per_entry - r - this._carePicked.length, a = e.per_plant - this._plantPhotoCount() + this._careRemoved.size - this._carePicked.length;
		return i <= 0 ? {
			room: 0,
			full: n.t("care_photos.entry_full", { max: e.per_entry })
		} : a <= 0 ? {
			room: 0,
			full: n.t("care_photos.plant_full", { max: e.per_plant })
		} : {
			room: Math.min(i, a),
			full: ""
		};
	}
	_clearPicked() {
		for (let e of [...this._carePicked, ...this._staged]) this._dropEntry(e);
		this._staged = [], this._review = null, this._cropping = null, this._cropWaiting = null, this._carePicked = [], this._photoDrop = !1, this._notePending = null, this._savedNote = null;
	}
	_clearPhotoRetry() {
		for (let e of this._photoRetry?.photos ?? []) URL.revokeObjectURL(e.url);
		this._photoRetry = null;
	}
	_resetCarePhotos() {
		this._formGen++, this._uploadAbort?.abort(), this._uploadAbort = void 0;
		let e = this._lowDisk;
		this._lowDisk = null, e?.answer(!1), this._clearPicked(), this._clearPhotoRetry(), this._careRemoved = /* @__PURE__ */ new Set(), this._photoStatus = "", this._photoAlert = "", this._lowDiskEntry = null, this._viewer = null, this._viewerReturn = null, window.clearTimeout(this._sproutTimer), this._sproutEvent = null, this._sproutPhotos = /* @__PURE__ */ new Set(), this._photoSavedText = "";
	}
	_editedEvent() {
		return this._careEditingId ? this._careHistory?.events.find((e) => e.id === this._careEditingId) : void 0;
	}
	_pickPhotos(e) {
		if (!e.length || !this._photoLimits() || this._formBusy) return Promise.resolve();
		if (Bs()) return this._stagePhotos(e);
		let t = this._formGen;
		this._preparingGen !== t && (this._preparingGen = t, this._preparing = 0, this._pickQueue = Promise.resolve()), this._preparing += e.length;
		let n = { left: e.length }, r = this._pickQueue.then(() => this._preparePicked(e, t, n)).finally(() => {
			this._preparingGen === t && (this._preparing = Math.max(0, this._preparing - n.left));
		});
		return this._pickQueue = r.catch(() => void 0), r;
	}
	_preparingNow() {
		return this._preparingGen === this._formGen ? this._preparing : 0;
	}
	async _preparePicked(e, t, n) {
		let r = this._photoLimits();
		if (!r || this._formBusy || t !== this._formGen) return;
		let i = () => {
			n.left--, this._preparingGen === t && (this._preparing = Math.max(0, this._preparing - 1));
		}, a = this._l, o = this._context, s = this._careEditingId, c = [], l = 0, u = "";
		this._photoAlert = "", this._formRetry = !1, this._photoStatus = "";
		let d = () => t !== this._formGen || o !== this._context || s !== this._careEditingId || !(this._careFormOpen || this._careEditingId);
		for (let t of e) {
			let e = this._photoRoom(r, this._editedEvent());
			if (e.room <= 0) {
				l++, u = e.full, i();
				continue;
			}
			let n, o = new Vs(t);
			try {
				n = await tp(t, a, { onWorkingCopy: (e) => o.setWork(e) });
			} catch (e) {
				if (o.release(), d()) return;
				c.push(a.t("care_photos.unusable", {
					name: t.name,
					reason: e.message
				})), i();
				continue;
			}
			if (o.settle(), d()) {
				o.release();
				return;
			}
			this._carePicked = [...this._carePicked, {
				key: ++this._pickKey,
				photoKey: Us(),
				file: n,
				url: URL.createObjectURL(n),
				status: "picked",
				progress: 0,
				announced: 0,
				position: 0,
				error: "",
				source: o
			}], i();
		}
		l && c.push(u === a.t("care_photos.entry_full", { max: r.per_entry }) ? a.tn(l, "care_photos.too_many_one", "care_photos.too_many_other", { max: r.per_entry }) : u), this._photoAlert = c.join(" ");
	}
	_removePicked(e) {
		let t = this._carePicked.find((t) => t.key === e);
		t && this._dropEntry(t), this._carePicked = this._carePicked.filter((t) => t.key !== e), this._photoAlert = "";
	}
	_recropping() {
		return this._carePicked.filter((e) => e.preparing || e.pending).length;
	}
	_photosPreparing() {
		return this._preparingNow() + this._recropping();
	}
	_refused(e, t, n) {
		let r = this._l, i = (n?.photos ?? []).filter((e) => !this._careRemoved.has(e)).length;
		return t.per_entry - i - this._carePicked.length <= t.per_plant - this._plantPhotoCount() + this._careRemoved.size - this._carePicked.length ? r.tn(e, "care_photos.too_many_one", "care_photos.too_many_other", { max: t.per_entry }) : r.t("care_photos.plant_full", { max: t.per_plant });
	}
	_entry(e) {
		return this._staged.find((t) => t.key === e) ?? this._carePicked.find((t) => t.key === e);
	}
	_dropEntry(e) {
		e.source?.release(), URL.revokeObjectURL(e.url), e.preview && URL.revokeObjectURL(e.preview);
	}
	_stagePhotos(e) {
		let t = this._photoLimits();
		if (!t) return Promise.resolve();
		let n = this._formGen;
		this._preparingGen !== n && (this._preparingGen = n, this._preparing = 0, this._pickQueue = Promise.resolve());
		let r = this._editedEvent(), { room: i, full: a } = this._photoRoom(t, r), o = e.slice(0, Math.max(0, i - this._preparingNow()));
		if (this._photoAlert = "", this._formRetry = !1, this._photoStatus = "", o.length < e.length && (this._photoAlert = i > 0 ? this._refused(e.length - o.length, t, r) : a), !o.length) return Promise.resolve();
		for (let e of this._staged) this._dropEntry(e);
		this._staged = o.map((e) => ({
			key: ++this._pickKey,
			photoKey: Us(),
			file: e,
			url: URL.createObjectURL(e),
			status: "picked",
			progress: 0,
			announced: 0,
			position: 0,
			error: "",
			source: new Vs(e),
			pending: !0
		}));
		let s = this.shadowRoot?.querySelector("#care-form .photo-add input[type=file]") ?? null;
		return this._review = {
			mode: "new",
			keys: this._staged.map((e) => e.key),
			trigger: s,
			error: "",
			announcement: ""
		}, Promise.all(this._staged.map((e) => this._queuePrepare(e.key, e.source))).then(() => void 0);
	}
	_queuePrepare(e, t) {
		let n = t.generation, r = this._pickQueue.then(() => this._prepareEntry(e, t, n));
		return this._pickQueue = r.catch(() => void 0), r;
	}
	async _prepareEntry(e, t, n) {
		let r = t.original, i = this._l, a = () => t.released || t.generation !== n || this._entry(e)?.source !== t;
		if (!r || a()) return;
		let o = t.crop, s;
		try {
			s = await tp(r, i, {
				crop: o,
				onWorkingCopy: t.work ? void 0 : (e) => t.setWork(e)
			});
		} catch (n) {
			t.settle(), a() || this._prepareFailed(e, t, r.name, n.message);
			return;
		}
		t.settle();
		let c = this._entry(e);
		!a() && c && c.status === "picked" && (t.applied = o, URL.revokeObjectURL(c.url), c.preview && URL.revokeObjectURL(c.preview), this._updatePhoto(e, {
			file: s,
			url: URL.createObjectURL(s),
			preview: "",
			pending: !1,
			preparing: !1
		}));
	}
	_prepareFailed(e, t, n, r) {
		let i = this._entry(e);
		if (!i) return;
		if (!i.pending) {
			i.preview && URL.revokeObjectURL(i.preview), t.crop = t.applied, t.generation++, this._updatePhoto(e, {
				preparing: !1,
				preview: ""
			}), this._photoAlert = this._l.t("photo_crop.failed", {
				name: n,
				reason: r
			});
			return;
		}
		let a = this._l.t("care_photos.unusable", {
			name: n,
			reason: r
		});
		this._dropEntry(i), this._staged = this._staged.filter((t) => t.key !== e), this._carePicked = this._carePicked.filter((t) => t.key !== e);
		let o = this._review;
		o?.keys.includes(e) && (this._review = {
			...o,
			keys: o.keys.filter((t) => t !== e),
			error: a
		}), this._photoAlert = [this._photoAlert, a].filter(Boolean).join(" ");
	}
	_finishReview(e) {
		let t = this._review;
		if (!t) return;
		if (this._review = null, this._cropWaiting = null, this._cropping && this._closeCrop(), t.mode === "new") {
			let t = this._staged;
			this._staged = [];
			let n = this._photoLimits(), r = this._editedEvent(), { room: i, full: a } = e === "add" && n ? this._photoRoom(n, r) : {
				room: 0,
				full: ""
			}, o = Math.max(0, i);
			for (let e of t.slice(o)) this._dropEntry(e);
			e === "add" && n && o < t.length && (this._photoAlert = o ? this._refused(t.length - o, n, r) : a), o && (this._carePicked = [...this._carePicked, ...t.slice(0, o)]);
		}
		let n = t.trigger;
		this.updateComplete.then(() => {
			(n?.isConnected ? n : this.shadowRoot?.querySelector("#care-form .photo-add input[type=file], #care-form .photo-previews li:last-child button"))?.focus({ preventScroll: !0 });
		});
	}
	_openReview(e, t) {
		this._formBusy || (this._review = {
			mode: "edit",
			keys: [e],
			trigger: t,
			error: "",
			announcement: ""
		});
	}
	_reviewItems() {
		let e = this._review;
		if (!e) return [];
		let t = this._editedEvent()?.photos?.length ?? 0;
		return e.keys.flatMap((n, r) => {
			let i = this._entry(n);
			if (!i?.source || i.source.released || e.mode === "edit" && i.pending) return [];
			let a = e.mode === "new" ? r + 1 : t + this._carePicked.indexOf(i) + 1;
			return [{
				key: n,
				url: i.preview || i.url,
				cropped: !!i.source.crop,
				number: a
			}];
		});
	}
	_sourceOf(e) {
		let t = this._entry(e)?.source;
		return t && !t.released ? t : null;
	}
	_reviewNumber(e) {
		return this._reviewItems().find((t) => t.key === e)?.number ?? 1;
	}
	async _requestCrop(e, t) {
		let n = this._sourceOf(e);
		if (n && !this._formBusy) {
			if (!n.work) {
				let t = this._reviewNumber(e);
				if (this._cropWaiting = e, this._review && (this._review = {
					...this._review,
					announcement: this._l.t("photo_review.crop_waiting", { index: t })
				}), await n.ready, this._cropWaiting !== e) return;
				this._cropWaiting = null;
				let r = this._review;
				if (!r?.keys.includes(e) || n.released) return;
				if (!n.work) {
					this._review = {
						...r,
						error: this._l.t("photo_review.crop_unavailable", { index: t })
					};
					return;
				}
			}
			this._cropping = {
				key: e,
				trigger: t
			};
		}
	}
	_closeCrop() {
		let e = this._cropping?.trigger;
		this._cropping = null, this.updateComplete.then(() => {
			e?.isConnected && e.focus({ preventScroll: !0 });
		});
	}
	_applyCrop(e, t) {
		let n = this._sourceOf(e), r = this._entry(e);
		if (this._closeCrop(), !n || !r || Hd(n.crop, t)) return;
		n.crop = t, n.generation++;
		let i = this._review;
		i?.keys.includes(e) && (this._review = {
			...i,
			announcement: this._l.t(t ? "photo_review.cropped" : "photo_review.uncropped", { index: this._reviewNumber(e) })
		}), r.preview && URL.revokeObjectURL(r.preview), this._updatePhoto(e, {
			preview: "",
			preparing: !r.pending
		}), this._showCrop(e, n, n.generation), this._queuePrepare(e, n);
	}
	async _showCrop(e, t, n) {
		let r = t.work, i = t.crop;
		if (!r || !i) return;
		let a = null;
		try {
			a = await ep(r, i);
		} catch {
			a = null;
		}
		let o = this._entry(e);
		a && !t.released && t.generation === n && o && (o.preparing || o.pending) && this._updatePhoto(e, { preview: URL.createObjectURL(a) });
	}
	_renderReview() {
		let e = this._review;
		if (!e) return O;
		let t = this._reviewItems();
		return t.length ? D`<sp-photo-review .l=${this._l} .items=${t} .mode=${e.mode} .error=${e.error} .waiting=${this._cropWaiting} .announcement=${e.announcement}
      @review-crop=${(e) => void this._requestCrop(e.detail.key, e.detail.trigger)}
      @review-done=${() => this._finishReview(e.mode === "new" ? "add" : "done")}
      @review-close=${() => this._finishReview(e.mode === "new" ? "discard" : "done")}></sp-photo-review>` : O;
	}
	_renderCropEditor() {
		let e = this._cropping, t = e ? this._sourceOf(e.key) : null;
		return !e || !t?.work ? O : D`<sp-photo-crop .l=${this._l} .work=${t.work} .crop=${t.crop} ?touch=${Bs()}
      @crop-apply=${(t) => this._applyCrop(e.key, t.detail.crop)} @crop-cancel=${() => this._closeCrop()}></sp-photo-crop>`;
	}
	_toggleStoredPhoto(e) {
		let t = new Set(this._careRemoved);
		t.has(e) ? t.delete(e) : t.add(e), this._careRemoved = t, this._photoAlert = "";
	}
	_updatePhoto(e, t) {
		let n = (n) => n.some((t) => t.key === e) ? n.map((n) => n.key === e ? {
			...n,
			...t
		} : n) : n;
		this._carePicked = n(this._carePicked), this._staged = n(this._staged), this._photoRetry && (this._photoRetry = {
			...this._photoRetry,
			photos: n(this._photoRetry.photos)
		});
	}
	_photoProgress(e, t, n) {
		let r = Gs(t), i = [...this._carePicked, ...this._photoRetry?.photos ?? []].find((t) => t.key === e.key);
		this._updatePhoto(e.key, {
			progress: t,
			announced: r
		}), i?.announced !== r && (this._photoStatus = this._l.t("care_photos.uploading", {
			index: e.position,
			count: n,
			percent: this._l.percent(Math.round(r * 100))
		}));
	}
	_askLowDisk(e) {
		return this._lowDisk?.answer(!1), new Promise((t) => {
			this._lowDisk = {
				free: e,
				answer: (e) => {
					this._lowDisk = null, t(e);
				}
			};
		});
	}
	async _uploadOne(e, t, n, r, i, a, o) {
		let s = !1, c = typeof n == "string" ? n : Em;
		for (;;) try {
			let s = {
				signal: o,
				allowLowDisk: this._lowDiskEntry === c,
				photoKey: i.photoKey,
				onProgress: (e) => this._photoProgress(i, e, a)
			};
			return typeof n == "string" ? await z.uploadCarePhoto(e, t, n, r, i.file, s) : await z.uploadPhotoNote(e, t, r, n.occurredAt, n.text, i.file, s);
		} catch (n) {
			if (n instanceof L && n.code === "revision_conflict" && !s) {
				s = !0;
				let i = (await z.list(e)).find((e) => e.id === t);
				if (!i || i.revision === r) throw n;
				r = i.revision;
				continue;
			}
			let i = Ys(n);
			if (i !== null && this._lowDiskEntry !== c) {
				if (!await this._askLowDisk(i)) throw new L("upload_cancelled", "The upload was cancelled.");
				this._lowDiskEntry = c;
				continue;
			}
			throw n;
		}
	}
	async _uploadPhotos(e, t, n, r, i, a, o = {}) {
		let s = this._l, c = o.total ?? i.length, l = o.gen ?? this._formGen, u = new AbortController();
		this._uploadAbort = u;
		let d = n, f = new Set(typeof n == "string" ? this._careHistory?.events.find((e) => e.id === n)?.photos ?? [] : []);
		for (let e of i) e.source?.release(), e.preview && URL.revokeObjectURL(e.preview);
		let p = i.map((e, t) => ({
			...e,
			source: void 0,
			preparing: !1,
			preview: "",
			position: e.position || t + 1
		})), m = null, h = null, g = null, _ = "", v = [], y = 0, b = () => (this._uploadAbort === u && (this._uploadAbort = void 0), {
			plant: m,
			event: h,
			uploaded: y,
			aborted: !0
		});
		if (l !== this._formGen) return b();
		for (let e of p) this._updatePhoto(e.key, {
			status: "waiting",
			progress: 0,
			announced: 0,
			position: e.position,
			error: "",
			source: void 0,
			preparing: !1,
			preview: ""
		});
		let x = (e, t) => {
			this._uploadAbort === u && (this._uploadAbort = void 0);
			for (let e of p) this._updatePhoto(e.key, {
				status: "picked",
				progress: 0,
				announced: 0,
				position: 0
			});
			return typeof d != "string" && (this._notePending = t ? p[0].photoKey : null), this._photoStatus = "", this._photoAlert = e, this._formRetry = !0, {
				plant: m,
				event: h,
				uploaded: 0,
				aborted: !1
			};
		}, S = (e, t) => {
			URL.revokeObjectURL(e.url), this._carePicked = this._carePicked.filter((t) => t.key !== e.key), this._photoAlert = t;
		};
		for (let n of p) {
			if (u.signal.aborted || l !== this._formGen) return b();
			if (g) v.push({
				...n,
				status: "failed"
			}), this._updatePhoto(n.key, { status: "failed" });
			else {
				this._updatePhoto(n.key, { status: "uploading" }), this._photoStatus = s.t("care_photos.uploading", {
					index: n.position,
					count: c,
					percent: s.percent(0)
				});
				try {
					let i = await this._uploadOne(e, t, d, m?.revision ?? r, n, c, u.signal);
					if (l !== this._formGen) return b();
					m = i.plant, h = i.event, y++, typeof d != "string" && (this._lowDiskEntry === Em && (this._lowDiskEntry = i.event.id), this._notePending = null, this._savedNote = i.event.id, d = i.event.id), this._careHistory && (this._careHistory = {
						...this._careHistory,
						care_photos: {
							...this._careHistory.care_photos,
							...i.carePhotos
						}
					}), this._updatePhoto(n.key, {
						status: "done",
						progress: 1,
						announced: 1
					});
				} catch (e) {
					if (u.signal.aborted || l !== this._formGen) return b();
					let t = Js(s, e, (e) => this._friendly(e));
					if (e instanceof L && e.code === "photo_key_conflict") {
						if (S(n, t), typeof d != "string") {
							this._uploadAbort === u && (this._uploadAbort = void 0);
							for (let e of p) e.key !== n.key && this._updatePhoto(e.key, {
								status: "picked",
								progress: 0,
								announced: 0,
								position: 0
							});
							return this._notePending = null, this._formRetry = !1, this._photoStatus = "", {
								plant: m,
								event: h,
								uploaded: 0,
								aborted: !1
							};
						}
						continue;
					}
					if (typeof d != "string") return x(t, e instanceof L && (e.code === "upload_timeout" || e.code === "unknown_error"));
					_ || (_ = t), v.push({
						...n,
						status: "failed",
						error: t
					}), this._updatePhoto(n.key, {
						status: "failed",
						error: t
					}), qs(e) && (g = e);
				}
			}
		}
		this._uploadAbort === u && (this._uploadAbort = void 0);
		let C = v.length === 1 ? s.t("care_photos.failed", {
			kind: a,
			index: v[0].position,
			count: c,
			reason: _
		}) : s.t("care_photos.failed_many", {
			kind: a,
			failed: v.length,
			count: c,
			reason: _
		});
		if (v.length && o.keepOnFailure && !y) return x(C, !1);
		if (!v.length && y < p.length && this._photoAlert) return this._photoStatus = "", {
			plant: m,
			event: h,
			uploaded: y,
			aborted: !1
		};
		let w = new Set(v.map((e) => e.key)), T = this._photoRetry;
		if (this._carePicked = this._carePicked.filter((e) => !w.has(e.key)), T) for (let e of T.photos) w.has(e.key) || URL.revokeObjectURL(e.url);
		return v.length ? (this._photoRetry = {
			plantId: t,
			eventId: String(d),
			kind: a,
			photos: v,
			total: c,
			message: C
		}, this._photoStatus = "") : (this._photoRetry = null, this._photoStatus = s.tn(J(h ?? void 0) || y, "care_photos.saved_one", "care_photos.saved_other", { kind: a }), this._photoSavedText = this._photoStatus), y && typeof d == "string" && this._sprout(d, (h?.photos ?? []).filter((e) => !f.has(e))), {
			plant: m,
			event: h,
			uploaded: y,
			aborted: !1
		};
	}
	_sprout(e, t) {
		window.clearTimeout(this._sproutTimer), t.length ? (this._sproutPhotos = new Set(t), this._sproutEvent = e, this._sproutTimer = window.setTimeout(() => {
			this._sproutEvent = null, this._sproutPhotos = /* @__PURE__ */ new Set();
		}, km)) : this._sproutEvent = null;
	}
	async _retryPhotos() {
		let e = this._photoRetry, t = this.hass;
		if (!e || !t || this._formBusy) return;
		let n = this._plantById(e.plantId)?.revision;
		n !== void 0 && (await this._mutate(async () => (await this._uploadPhotos(t, e.plantId, e.eventId, n, e.photos, e.kind, { total: e.total })).plant ?? void 0, !1, void 0, "care"), !this._error && !this._photoRetry && this._careSavedId && this._careFormOpen && this._closeCareForm());
	}
	async _removeCarePhoto(e, t) {
		let n = this.hass;
		if (!n) return;
		let r = -1;
		await this._mutate(async () => {
			let i = await this._withRevision(e, (r) => z.deleteCarePhoto(n, e, t.eventId, t.photoId, r));
			return r = J(i.event), i.plant;
		}, !1, void 0, "care", () => this._l.t("care_photos.removed")), r === 0 && this._viewer?.eventId === t.eventId && !this._viewer.timeline && this._closeViewer();
	}
	async _onRevision(e, t, n, r) {
		try {
			return await r(n);
		} catch (i) {
			if (!(i instanceof L && i.code === "revision_conflict")) throw i;
			let a = (await z.list(e)).find((e) => e.id === t);
			if (!a || a.revision === n) throw i;
			return await r(a.revision);
		}
	}
	async _saveEdit(e, t, n, r, i, a, o, s, c, l) {
		let u = t, d = J(n), f = r === "note" && a.text === null, p = () => {
			if (l !== this._formGen) throw new DOMException("The form was closed.", "AbortError");
		}, m = async () => {
			p(), u = (await this._onRevision(e, t.id, u.revision, (o) => z.editCareEvent(e, t.id, o, n.id, r, i, a))).plant;
		}, h = async (r) => {
			p(), u = (await this._onRevision(e, t.id, u.revision, (i) => z.deleteCarePhoto(e, t.id, n.id, r, i))).plant, d--;
		}, g = !f || d > 0;
		g && await m();
		let _ = [];
		for (let e of o) f && d === 1 ? _.push(e) : await h(e);
		if (s.length) {
			let r = await this._uploadPhotos(e, t.id, n.id, u.revision, s, c, {
				keepOnFailure: !0,
				gen: l
			});
			if (r.plant && (u = r.plant), r.aborted || !r.uploaded) return {
				plant: u,
				complete: !1
			};
		}
		g || await m();
		for (let e of _) await h(e);
		return {
			plant: u,
			complete: !0
		};
	}
	_confirmPhotoLoss(e, t, n) {
		let r = (this._view.kind === "detail" && this._view.plantId === e ? this._careHistory : null)?.events.find((e) => e.id === t), i = r ? J(r) : n;
		return !i || window.confirm(this._l.tn(i, "care_photos.undo_confirm_one", "care_photos.undo_confirm_other"));
	}
	_openViewer(e, t, n) {
		this._viewerReturn = n, this._viewer = {
			eventId: e.id,
			index: t
		};
	}
	_openTimelineViewer(e, t, n) {
		let r = this._timelineItems().findIndex((n) => n.event.id === e.id && n.photoId === t);
		this._viewerReturn = n, this._viewer = {
			eventId: e.id,
			index: Math.max(0, r),
			timeline: !0
		};
	}
	_timelineItems() {
		let e = this._view.kind === "detail" ? this._plantById(this._view.plantId) : void 0, { events: t, filter: n } = this._visibleCare();
		return !e || n !== "photos" ? [] : Ec(t).map(({ event: t, photoId: n }) => ({
			event: t,
			photoId: n,
			kind: this._eventTitle(e, t),
			age: Tc(this._l, e.acquired_at, t.local_date)
		}));
	}
	_closeViewer(e) {
		let t = !!this._viewer?.timeline;
		this._viewer = null;
		let n = this._viewerReturn;
		this._viewerReturn = null, this.updateComplete.then(() => {
			let r = this.shadowRoot;
			((t && e ? r?.querySelector(`.care-history .tl [data-photo="${CSS.escape(e)}"]`) : null) ?? (n?.isConnected ? n : null) ?? r?.querySelector("#care-heading") ?? r?.querySelector("h1"))?.focus();
		});
	}
	_renderViewer(e) {
		let t = this._viewer;
		if (!t) return O;
		let n = t.timeline ? this._timelineItems() : null, r = t.timeline ? void 0 : this._careHistory?.events.find((e) => e.id === t.eventId);
		return (n ? !n.length : !r || !J(r)) ? O : D`<sp-photo-viewer .hass=${this.hass} .l=${this._l} .plantId=${e.id} .plantName=${e.name} .event=${r ?? null} .items=${n} .kind=${r ? this._eventTitle(e, r) : ""}
      .photos=${this._careHistory?.care_photos ?? {}} .index=${t.index} ?readOnly=${!this._photoLimits()} ?busy=${this._formBusy || this._blocked || !!this._conflict}
      @viewer-close=${(e) => this._closeViewer(e.detail?.photoId)} @photo-remove=${(t) => void this._removeCarePhoto(e.id, t.detail)}></sp-photo-viewer>`;
	}
	_thumbOptions(e, t) {
		return {
			l: this._l,
			hass: this.hass,
			plantId: e.id,
			event: t,
			photos: this._careHistory?.care_photos ?? {},
			kind: this._eventTitle(e, t),
			onOpen: (e, t, n) => this._openViewer(e, t, n)
		};
	}
	_historyThumbOptions(e, t) {
		return {
			...this._thumbOptions(e, t),
			sprouting: this._sproutEvent === t.id ? this._sproutPhotos : void 0
		};
	}
	_renderFormPhotos(e, t, n) {
		let r = this._photoLimits();
		if (!r) return O;
		let { room: i, full: a } = this._photoRoom(r, t), o = Math.min(this._preparingNow(), i);
		return lc({
			l: this._l,
			hass: this.hass,
			plantId: e.id,
			event: t,
			photos: this._careHistory?.care_photos ?? {},
			removed: this._careRemoved,
			picked: this._carePicked,
			preparing: o,
			full: a,
			multiple: Rs(),
			accept: Hf(),
			disabled: n,
			dropping: this._photoDrop,
			onPick: (e) => void this._pickPhotos(e),
			onRemovePicked: (e) => this._removePicked(e),
			onToggleStored: (e) => this._toggleStoredPhoto(e),
			touch: Bs(),
			onCrop: (e, t) => void this._requestCrop(e, t),
			onOpen: (e, t) => this._openReview(e, t)
		});
	}
	_renderPhotoMessages() {
		let e = this._l, t = this._photoRetry, n = this._lowDisk, r = !this._formBusy && !this._photoStatus, i = this._carePicked.filter((e) => !e.pending).length, a = this._photoLimits(), o = (a ? Math.min(this._preparingNow(), this._photoRoom(a, this._editedEvent()).room) : this._preparingNow()) + this._recropping(), s = this._photoStatus || [o ? e.tn(o, "care_photos.preparing_one", "care_photos.preparing_other") : "", r && i ? e.tn(i, "care_photos.after_save_one", "care_photos.after_save_other") : ""].filter(Boolean).join(" "), c = !!s && s === this._photoSavedText;
		return D`<p class=${c ? "small photo-status saved" : "small photo-status"} role="status">${c ? D`<ha-icon aria-hidden="true" icon="mdi:leaf"></ha-icon>` : O}${s}</p>
      ${this._photoAlert && this._formRetry || this._notePending ? D`<div class="photo-alert" role="alert"><p>${[this._photoAlert, this._notePending ? e.t("care_photos.note_unknown") : ""].filter(Boolean).join(" ")}</p>
        ${this._notePending ? D`<button type="button" class="btn text sm" ?disabled=${this._formBusy || this._blocked || !!this._conflict} @click=${() => {
			let e = this._view.kind === "detail" ? this._plantById(this._view.plantId) : void 0;
			e && this._discardPendingNote(e);
		}}>${e.t("care_photos.discard")}</button>` : O}
        <button type="button" class="btn tonal sm retry" ?disabled=${this._formBusy || this._blocked || !!this._conflict} @click=${() => {
			let e = this._view.kind === "detail" ? this._plantById(this._view.plantId) : void 0;
			e && this._saveCare(e);
		}}>${e.t("care_photos.retry")}</button></div>` : this._photoAlert ? D`<p class="error" role="alert">${this._photoAlert}</p>` : O}
      ${n ? D`<div class="photo-alert" role="alert"><p>${e.t("care_photos.low_disk", { free: Ks(e, n.free) })}</p>
        <button type="button" class="btn text sm" @click=${() => n.answer(!1)}>${e.t("common.cancel")}</button>
        <button type="button" class="btn filled sm" @click=${() => n.answer(!0)}>${e.t("care_photos.low_disk_upload")}</button></div>` : O}
      ${t ? D`<div class="photo-alert" role="alert"><p>${t.message}</p>
        <button type="button" class="btn text sm" ?disabled=${this._formBusy} @click=${() => {
			this._clearPhotoRetry(), this._careSavedId && this._careFormOpen && this._closeCareForm();
		}}>${e.t("care_photos.skip")}</button>
        <button type="button" class="btn tonal sm retry" ?disabled=${this._formBusy || this._blocked || !!this._conflict} @click=${() => void this._retryPhotos()}>${e.t("care_photos.retry")}</button></div>` : O}`;
	}
	async _saveCare(e) {
		let t = this._careHistory;
		if (this._photosPreparing() || this._formBusy) return;
		if (!this.hass || !t || t.revision !== e.revision || this._formBusy || this._blocked || this._conflict) {
			this._careError = this._l.t("care.error_refresh_save");
			return;
		}
		let n = new Date(this._careDate);
		if (!this._careDate || Number.isNaN(n.getTime()) || n.getTime() > Date.now() || (/* @__PURE__ */ new Date(n.getTime() - n.getTimezoneOffset() * 6e4)).toISOString().slice(0, 16) !== this._careDate) {
			this._careError = this._l.t("care.error_date");
			return;
		}
		let r = this._careFields, i = this._editedEvent(), a = (i?.photos ?? []).filter((e) => this._careRemoved.has(e)), o = this._carePicked.filter((e) => e.status !== "done"), s = !i && this._savedNote ? this._careHistory?.events.find((e) => e.id === this._savedNote) : void 0, c = this._careKind === "note" && !this._careTaskId && (i ? J(i) - a.length : J(s)) + o.length > 0, l = this._carePayload(c), u = typeof l.note == "string" ? l.note : null;
		if (this._careKind !== "note" && u && !ot(u, 500)) {
			this._careError = this._l.t("care.error_note_length");
			return;
		}
		if (this._careKind === "fertilizing" && l.amount !== null && (!Number.isFinite(l.amount) || Number(l.amount) <= 0 || Number(l.amount) > 1e5 || !l.unit)) {
			this._careError = this._l.t("care.error_amount");
			return;
		}
		if (this._careKind === "note" && (l.text === "" || typeof l.text == "string" && !ot(l.text, 1e3))) {
			this._careError = this._l.t("care.error_note_text");
			return;
		}
		if ((Mm[this._careKind] ?? []).some((e) => !ot(r[e] ?? "", 120))) {
			this._careError = this._l.t("care.error_details_length");
			return;
		}
		let d = -n.getTimezoneOffset(), f = `${d < 0 ? "-" : "+"}${String(Math.floor(Math.abs(d) / 60)).padStart(2, "0")}:${String(Math.abs(d) % 60).padStart(2, "0")}`, p = i && this._careDate === Dm(i.occurred_at) ? i.occurred_at : `${this._careDate}:00${f}`, m = this.hass;
		this._careError = "";
		let h = this._careTaskId, g = this._careKind, _ = h ? this._eventTitle(e, {
			kind: "task",
			task_id: h
		}) : this._eventTitle(e, {
			kind: g,
			task_id: i?.task_id ?? null
		});
		!this._formRetry && this._lowDiskEntry === Em && (this._lowDiskEntry = null), this._photoAlert = "", this._photoStatus = "", this._formRetry = !1, o.length && this._clearPhotoRetry();
		let v = this._formGen, y = () => {
			if (v !== this._formGen) throw new DOMException("The form was closed.", "AbortError");
		}, b = !0, x = null;
		await this._mutate(async () => {
			try {
				if (i) {
					x = i.id;
					let t = await this._saveEdit(m, e, i, g, p, l, a, o, _, v);
					return b = t.complete, t.plant;
				}
				if (this._savedNote || this._notePending || g === "note" && l.text === null) {
					let t = this._plantById(e.id) ?? e, n = this._savedNote ? this._careHistory?.events.find((e) => e.id === this._savedNote) ?? null : null, r = o;
					if (!this._savedNote) {
						let i = o.find((e) => e.photoKey === this._notePending) ?? o[0];
						r = o.filter((e) => e !== i);
						let a = await this._uploadPhotos(m, e.id, {
							occurredAt: p,
							text: typeof l.text == "string" ? l.text : ""
						}, t.revision, [i], _, {
							total: o.length,
							gen: v
						});
						if (a.aborted || !a.uploaded || !a.event || !a.plant) return b = !1, a.plant ?? void 0;
						n = a.event, t = a.plant;
					}
					let i = this._savedNote;
					if (x = i, n && (n.payload.text ?? null) === (l.text ?? null) && n.occurred_at === p && n.kind === g || (y(), t = (await this._onRevision(m, e.id, t.revision, (t) => z.editCareEvent(m, e.id, t, i, g, p, l))).plant), !r.length) return t;
					let a = await this._uploadPhotos(m, e.id, i, t.revision, r, _, {
						total: o.length,
						gen: v
					});
					return a.aborted && (b = !1), a.plant ?? t;
				}
				y();
				let t = h ? await z.completeCareTask(m, e.id, h, e.revision, {
					occurred_at: p,
					note: u
				}) : await z.addCareEvent(m, e.id, e.revision, g, p, l), n = "event" in t ? t.event.id : t.event_id;
				if (x = n, !o.length) return t.plant;
				let r = await this._uploadPhotos(m, e.id, n, t.plant.revision, o, _, { gen: v });
				return r.aborted && (b = !1), r.plant ?? t.plant;
			} catch (e) {
				if (e instanceof DOMException && e.name === "AbortError") {
					b = !1;
					return;
				}
				throw e;
			}
		}, !1, void 0, i || o.length ? "care" : !1, () => b ? this._l.t("notice.saved") : null), !this._error && b && v === this._formGen && (this._careEditingId = null, this._careTaskId = null, this._careKind = "watering", this._careFields = {}, this._careNote = "", this._careRemoved = /* @__PURE__ */ new Set(), this._clearPicked(), this._careSavedId = x, !this._photoRetry?.photos.length && !this._photoAlert ? this._closeCareForm() : this._careInitial = this._careSnapshot());
	}
	async _discardPendingNote(e) {
		let t = this._notePending, n = this.hass;
		if (!t || !n || this._formBusy) return;
		this._formBusy = !0, this._photoAlert = "", this._photoStatus = "";
		let r = this._context, i = !1;
		try {
			let a = null;
			try {
				a = await z.findPhotoNote(n, e.id, t, AbortSignal.timeout(Om));
			} catch (e) {
				if (e instanceof L && e.code === "photo_key_conflict") {
					this._dropPendingPick(t, this._l.t("care_photos.error_key_conflict"));
					return;
				}
				if (!(e instanceof L && e.code === "not_found")) {
					this._photoAlert = Js(this._l, e, (e) => this._friendly(e));
					return;
				}
			}
			if (r !== this._context) return;
			if (!a) {
				i = !0;
				return;
			}
			let o = a.event, s = J(o);
			if (!await this._askInSheet(this._l.tn(s, "care_form.delete_note_one", "care_form.delete_note_other", { count: s }), this._l.t("care_form.delete"), this._l.t("care_form.keep_note"))) return;
			try {
				let t = await this._onRevision(n, e.id, this._plantById(e.id)?.revision ?? e.revision, (t) => z.deleteCareEvent(n, e.id, t, o.id));
				if (r !== this._context) return;
				this._adopt(t.plant), this._followQuickWrite(t.plant), i = !0;
			} catch (e) {
				this._photoAlert = this._friendly(e);
			}
		} finally {
			r === this._context && (this._formBusy = !1, i && (this._notePending = null, this._closeCareForm(), this._refresh(!1)));
		}
	}
	_dropPendingPick(e, t) {
		let n = this._carePicked.find((t) => t.photoKey === e);
		n && URL.revokeObjectURL(n.url), this._carePicked = this._carePicked.filter((t) => t.photoKey !== e), this._notePending = null, this._formRetry = !1, this._photoAlert = t;
	}
	_photosUnsaved() {
		return !!this._notePending || !!this._uploadAbort || !!this._photoRetry?.photos.length || this._carePicked.some((e) => e.status !== "done");
	}
	_syncUnloadGuard() {
		let e = this.isConnected && (!!this._notePending || this._formBusy && !!this._uploadAbort);
		e !== this._unloadGuard && (this._unloadGuard = e, e ? window.addEventListener("beforeunload", this._beforeUnload) : window.removeEventListener("beforeunload", this._beforeUnload));
	}
	async _deleteCare(e, t) {
		if (!this.hass || !this._careHistory || this._careHistory.revision !== e.revision) {
			this._careError = this._l.t("care.error_refresh_delete");
			return;
		}
		let n = this._l.t(`care_kind_phrase.${t.kind}`), r = J(t);
		if (!window.confirm(r ? this._l.tn(r, "care.confirm_delete_photos_one", "care.confirm_delete_photos_other", { kind: n }) : this._l.t("care.confirm_delete", { kind: n }))) return;
		let i = this.hass;
		await this._mutate(async () => (await z.deleteCareEvent(i, e.id, e.revision, t.id)).plant);
	}
	_openCareForm() {
		if (this._careFormOpen || this._careEditingId !== null) {
			this._showCareSheet();
			return;
		}
		this._formGen++, this._careTaskId = null, this._careKind = "watering", this._careFields = {}, this._careNote = "", this._careError = "";
		let e = /* @__PURE__ */ new Date();
		this._careDate = (/* @__PURE__ */ new Date(e.getTime() - e.getTimezoneOffset() * 6e4)).toISOString().slice(0, 16), this._showCareSheet("select, input");
	}
	_logCareAt(e, t, n = !1) {
		if (this._formBusy || this._notePending) return;
		let r = new Date(Math.min(t, Date.now()));
		this._formGen++, this._careEditingId && (this._clearPicked(), this._careRemoved = /* @__PURE__ */ new Set()), this._careEditingId = null, this._careTaskId = null, this._careKind = e, this._careFields = {}, this._careNote = "", this._careError = "", this._careDate = (/* @__PURE__ */ new Date(r.getTime() - r.getTimezoneOffset() * 6e4)).toISOString().slice(0, 16), this._showCareSheet(n ? "select" : "input[type=datetime-local]");
	}
	_focused() {
		return this.shadowRoot?.activeElement ?? null;
	}
	_careSnapshot() {
		return JSON.stringify([
			this._careEditingId,
			this._careTaskId,
			this._careKind,
			this._careDate,
			this._careFields,
			this._careNote,
			this._carePicked.map((e) => e.key),
			[...this._careRemoved]
		]);
	}
	_careDirty() {
		return this._careSnapshot() !== this._careInitial || this._staged.length > 0 || this._photosPreparing() > 0 || !!this._photoRetry?.photos.length;
	}
	_careSheetShown() {
		return this._view.kind === "detail" && this._detailSection === "care" && (this._careFormOpen || this._careEditingId !== null);
	}
	_careLocked() {
		return this._formBusy || !!this._uploadAbort || !!this._notePending || !!this._lowDisk;
	}
	_showCareSheet(e, t = !1, n = this._focused()) {
		let r = this._careFormOpen;
		r || (this._careReturn = n, this._careReturnKey = n?.dataset.careOpen ?? "", this._careReturnSection = this._detailSection, this._careAsk = null, this._careSavedId = null, this._careAnnounce = ""), this._careFormOpen = !0, r || (this._careInitial = this._careSnapshot()), this._selectSection("care");
		let i = this._context;
		this.updateComplete.then(async () => {
			let n = this.shadowRoot?.querySelector("sp-care-sheet");
			if (i !== this._context || !n) return;
			await n.updateComplete;
			let r = n.querySelector("[slot=heading]");
			((e && (t || !Os()) ? n.querySelector(e) : null) ?? r)?.focus({ preventScroll: !0 });
		});
	}
	_requestCareClose() {
		if (this._careAsk) {
			this._careAsk.answer(!1);
			return;
		}
		if (this._careLocked()) return;
		if (!this._careDirty()) {
			this._closeCareForm();
			return;
		}
		let e = this._l, t = !!this._careSavedId && !!this._photoRetry?.photos.length;
		this._askInSheet(e.t(t ? "care_form.discard_photos_q" : "care_form.discard_q"), e.t("care_form.discard"), e.t(t ? "care_form.keep_note" : "care_form.keep")).then((e) => {
			e && this._closeCareForm();
		});
	}
	_askInSheet(e, t, n) {
		this._careAsk?.answer(!1);
		let r = this._focused();
		return new Promise((i) => {
			let a = (e) => {
				this._careAsk?.answer === a && (this._careAsk = null, i(e), e || this.updateComplete.then(() => {
					let e = this.shadowRoot?.querySelector("sp-care-sheet");
					e && (r && r !== e && e.contains(r) && !r.matches(":disabled") ? r.focus() : e.locked ? e.querySelector("[slot=heading]")?.focus() : e.focusClose());
				}));
			};
			this._careAsk = {
				text: e,
				confirm: t,
				cancel: n,
				answer: a
			}, this.updateComplete.then(() => this.shadowRoot?.querySelector("#care-form .care-ask .keep")?.focus());
		});
	}
	_closeCareForm() {
		if (this._notePending) {
			let e = this._view.kind === "detail" ? this._plantById(this._view.plantId) : void 0;
			e && this._discardPendingNote(e);
			return;
		}
		this._formGen++, this._uploadAbort?.abort(), this._uploadAbort = void 0;
		let e = this._lowDisk;
		this._lowDisk = null, e?.answer(!1), this._careAsk?.answer(!1), this._formRetry = !1;
		let t = this._photoStatus && this._photoStatus === this._photoSavedText ? this._photoStatus : "";
		this._careFormOpen = !1, this._careEditingId = null, this._careTaskId = null, this._careKind = "watering", this._careFields = {}, this._careNote = "", this._careError = "", this._clearPicked(), this._clearPhotoRetry(), this._careRemoved = /* @__PURE__ */ new Set(), this._photoAlert = "", this._photoStatus = "";
		let n = this._careSavedId;
		this._careSavedId = null;
		let r = this._careReturn, i = this._careReturnKey, a = this._careReturnSection;
		if (this._careReturn = null, this._careReturnKey = "", this._careReturnSection = null, n) {
			this._careAnnounce = t || this._l.t("care_form.saved"), this._flashCare(n);
			return;
		}
		a && this._selectSection(a);
		let o = this._context;
		this.updateComplete.then(() => {
			if (o !== this._context) return;
			let e = this.shadowRoot, t = (e) => e?.isConnected && !e.matches(":disabled") ? e : null, n = a && a !== "care" ? e?.querySelector(`#tab-${a}`) ?? [...e?.querySelectorAll("ha-tab-group-tab") ?? []].find((e) => e.panel === a) : null;
			(t(r) ?? t(i ? e?.querySelector(`[data-care-open="${i}"]`) : null) ?? n ?? e?.querySelector(".care-history .card-h button") ?? e?.querySelector("h1"))?.focus();
		});
	}
	_flashCare(e) {
		let t = this._careHistory?.events.find((t) => t.id === e);
		if (t) {
			let { events: e } = this._visibleCare();
			e.includes(t) || (this._careFilter = "all", e = this._visibleCare().events);
			let n = e.indexOf(t);
			n >= this._careLimit && (this._careLimit = Math.ceil((n + 1) / Am) * Am);
		}
		window.clearTimeout(this._careFlashTimer), this._careFlash = e, this._careFlashTimer = window.setTimeout(() => {
			this._careFlash = null;
		}, jm);
		let n = this._context;
		this.updateComplete.then(() => {
			if (n !== this._context) return;
			let t = [...this.shadowRoot?.querySelectorAll(".care-history li[data-event]") ?? []].find((t) => t.dataset.event === e), r = t ?? this.shadowRoot?.querySelector(".care-history .card-h button");
			t?.scrollIntoView?.({
				block: "center",
				behavior: ro() ? "auto" : "smooth"
			}), r?.focus({ preventScroll: !!t });
		});
	}
	_visibleCare() {
		let e = this._careHistory, t = !!e?.events.some((e) => J(e)), n = new Set(e?.events.map((e) => e.kind)).size > 1 || t, r = !n || this._careFilter === "photos" && !t ? "all" : this._careFilter;
		return {
			events: e?.events.filter((e) => r === "all" || (r === "photos" ? J(e) > 0 : e.kind === r)) ?? [],
			filter: r,
			showFilters: n,
			hasPhotos: t
		};
	}
	_showOlder() {
		let e = this._careLimit;
		this._careLimit += Am, this.updateComplete.then(() => this.shadowRoot?.querySelectorAll(".care-history li[data-event]")[e]?.focus());
	}
	_jumpToPlan() {
		let e = this.shadowRoot?.querySelector(".care-plan");
		e && (e.scrollIntoView?.({
			block: "center",
			behavior: ro() ? "auto" : "smooth"
		}), window.clearTimeout(this._planFlashTimer), e.classList.remove("flash"), e.offsetWidth, e.classList.add("flash"), this._planFlashTimer = window.setTimeout(() => e.classList.remove("flash"), jm), (e.querySelector(".empty-box button:not(:disabled)") ?? e.querySelector("#care-plan-heading"))?.focus({ preventScroll: !0 }));
	}
	_reloadCareForm() {
		this._conflict && this._reviewConflict(), this._refresh(!1);
	}
	_renderCare(e) {
		let t = this._l, n = this._careHistory, r = (e) => t.t(`care_kind.${e}`), i = (e) => t.t(`care_kind_phrase.${e}`), a = this._formBusy || !!this._conflict || !!this._notePending, o = this._photoLimits(), { events: s, filter: c, showFilters: l, hasPhotos: u } = this._visibleCare(), d = s.slice(0, this._careLimit), f = [
			["all", t.t("care.filter_all")],
			...qu.map((e) => [e, e === "note" ? t.t("care.filter_notes") : r(e)]),
			...u ? [["photos", t.t("care_photos.filter")]] : []
		], p = (e) => {
			let n = `care_field.${e}`;
			return B(n) ? t.t(n) : e;
		}, m = (t) => this._eventTitle(e, t), h = this._today(), g = ff({
			l: t,
			plant: e,
			overview: this._overview[e.id],
			today: h,
			timeZone: this._timeZone(),
			states: this._states,
			disabled: a || this._blocked,
			pending: this._carePending,
			onAdd: () => this._openTaskEditor(),
			onRest: () => this._openRestEditor(e),
			onDone: (t) => void this._completeTask(e.id, t),
			onAction: (t, n) => this._taskAction(e, t, n)
		}), _ = (e.care_tasks ?? []).length > 0 || !!e.rest_period, v = !!o && this._plantPhotoCount() >= o.per_plant, y = (n) => {
			let s = t.recordedDateTime(n.occurred_at), c = !!o && J(n) >= o.per_entry;
			return D`<ha-dropdown @wa-select=${(t) => {
				let r = t.detail.item.value, i = t.currentTarget.querySelector("[slot=trigger]");
				r === "edit" || r === "add_photos" ? (this._careTaskId = null, this._editCare(n), this._showCareSheet(r === "add_photos" ? ".photo-add input" : "select, input", r === "add_photos", i)) : r === "delete" && this._deleteCare(e, n);
			}}>
        <button slot="trigger" type="button" class="icon-btn" ?disabled=${a} aria-label=${t.t("care.event_menu", {
				kind: r(n.kind),
				date: s
			})}><ha-icon aria-hidden="true" icon="mdi:dots-vertical"></ha-icon></button>
        ${o ? D`<ha-dropdown-item value="add_photos" ?disabled=${a || c || v}>${t.t("care_photos.add_menu")}<ha-icon slot="icon" icon="mdi:camera-plus-outline"></ha-icon>${c || v ? D`<span slot="details" class="small">${c ? t.t("care_photos.entry_full", { max: o.per_entry }) : t.t("care_photos.plant_full", { max: o.per_plant })}</span>` : O}</ha-dropdown-item>` : O}
        <ha-dropdown-item value="edit" ?disabled=${a}>${t.t("care.edit_kind", { kind: i(n.kind) })}<ha-icon slot="icon" icon="mdi:pencil-outline"></ha-icon></ha-dropdown-item>
        <ha-dropdown-item value="delete" ?disabled=${a}>${t.t("care.delete_kind", { kind: i(n.kind) })}<ha-icon slot="icon" icon="mdi:delete-outline"></ha-icon></ha-dropdown-item>
      </ha-dropdown>`;
		};
		return D`${_ ? g : O}
      ${this._careError && !this._careFormOpen ? D`<p class="error" role="alert">${this._careError}</p>` : O}
      <section class="sp-card care-history" aria-labelledby="care-heading"><p class="sr-only care-announce" role="status">${this._careAnnounce}</p><div class="card-h"><h3 id="care-heading" tabindex="-1">${t.t("care.heading")}</h3>
        <button type="button" class="btn text sm" aria-haspopup="dialog" ?disabled=${this._blocked} @click=${() => this._openCareForm()}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${t.t("detail.log_care")}</button></div>
      ${n?.events.length ? D`<div class="care-filters">
        ${l ? D`<div class="row" role="group" aria-label=${t.t("care.filter_label")}>${f.map(([e, t]) => D`<button type="button" class="fchip" aria-pressed=${c === e ? "true" : "false"} @click=${() => {
			this._careFilter = e, this._careLimit = Am;
		}}>${t}</button>`)}</div>` : O}
        <div class="care-status"><p class="small muted" role="status">${n.summary.watering_count ? [t.tn(n.summary.watering_count, "care.watering_count_one", "care.watering_count_other"), ...n.summary.last_watered_local_date ? [t.t("care.last_watered", { date: Uc(t, n.summary.last_watered_local_date, h) })] : []].join(" · ") : t.t("care.never_watered")}</p>
          ${_ ? O : D`<button type="button" class="plan-chip" @click=${() => this._jumpToPlan()}><ha-icon aria-hidden="true" icon="mdi:calendar-check-outline"></ha-icon>${t.t("care_form.plan")}</button>`}</div>
      </div>` : O}
      <div class="care-content">${n ? n.events.length ? s.length ? c === "photos" ? Ed({
			l: t,
			hass: this.hass,
			plantId: e.id,
			events: s,
			photos: n.care_photos ?? {},
			acquiredAt: e.acquired_at,
			title: m,
			level: 4,
			flash: this._careFlash,
			sprouting: {
				eventId: this._sproutEvent,
				photos: this._sproutPhotos
			},
			menu: y,
			onOpen: (e, t, n) => this._openTimelineViewer(e, t, n)
		}) : D`<ul class="list" aria-label=${t.t("care.events_label")}>${it(d, (e) => e.id, (n) => {
			let r = pd(t, n, p), i = t.recordedDateTime(n.occurred_at);
			return D`<li class=${this._careFlash === n.id ? "li flash" : "li"} data-event=${n.id} tabindex="-1"><span class="ic tonal" aria-hidden="true"><ha-icon .icon=${Ju[n.kind]}></ha-icon></span>
            <span class="li-main"><span class="li-title">${m(n)}</span><span class="li-sub"><time datetime=${n.occurred_at}>${i}</time>${n.provenance === "sensor" ? ` · ${t.t("care.from_sensor")}` : O}${r.map((e) => D` · <span class="prose">${e}</span>`)}</span>${$s(this._historyThumbOptions(e, n))}</span>
            ${y(n)}</li>`;
		})}</ul>
        ${s.length > d.length ? D`<div class="care-more"><button type="button" class="btn text sm" @click=${() => this._showOlder()}><ha-icon aria-hidden="true" icon="mdi:chevron-down"></ha-icon>${t.t("care_form.show_older")}</button></div>` : O}` : D`<p class="card-b muted">${t.t("care.filter_empty")}</p>` : D`<p class="card-b muted">${t.t("care.empty")}</p>` : this._renderCareMissing(e.id)}</div></section>
      ${_ ? O : g}
      ${this._careFormOpen || this._careEditingId !== null ? this._renderCareSheet(e) : O}`;
	}
	_renderCareSheet(e) {
		let t = this._l, n = this._careHistory, r = (e) => {
			let n = `care_field.${e}`;
			return B(n) ? t.t(n) : e;
		}, i = (e) => t.t(`care_kind.${e}`), a = (e) => t.t(`care_kind_phrase.${e}`), o = this._photoLimits(), s = this._careTaskId ? (e.care_tasks ?? []).find((e) => e.id === this._careTaskId) : void 0, c = this._careEditingId ? n?.events.find((e) => e.id === this._careEditingId) : void 0, l = !s && !!c && (c.kind === "task" || !!c.task_id), u = !this._careEditingId && !s ? _l(e.care_tasks ?? [], this._careKind) : void 0, d = this._blocked || !!this._conflict || !n || n.revision !== e.revision, f = this._formBusy || !!this._notePending || d, p = !s && ((c?.photos ?? []).some((e) => !this._careRemoved.has(e)) || this._carePicked.length > 0), m = (e) => e === "text" && p ? t.t("care_photos.note_label") : r(e), h = !!o && !f, g = !!this._careSavedId, _ = s ? t.t("care_form.task_done", { name: zc(t, s) }) : this._careEditingId ? t.t("care.edit_kind", { kind: a(this._careKind) }) : t.t("detail.log_care"), v = this._formBusy && !this._careAsk, y = v ? t.t("care_form.saving") : s ? t.t("care_form.done") : this._careEditingId ? t.t("care_form.save") : t.t("care.record"), b = this._careAsk;
		return D`<sp-care-sheet id="care-form" .label=${_} .closeLabel=${t.t("care.close_form")} ?locked=${this._careLocked()} ?dropping=${this._photoDrop}
        @sheet-close-request=${() => this._requestCareClose()}
        @dragover=${(e) => {
			h && !g && e.dataTransfer?.types.includes("Files") && (e.preventDefault(), this._photoDrop = !0);
		}}
        @dragleave=${(e) => {
			e.currentTarget.contains(e.relatedTarget) || (this._photoDrop = !1);
		}}
        @drop=${(e) => {
			if (!h || g) return;
			e.preventDefault(), this._photoDrop = !1;
			let t = [...e.dataTransfer?.files ?? []];
			t.length && this._pickPhotos(t);
		}}>
      <h2 slot="heading" id="care-form-heading" tabindex="-1">${_}</h2>
      ${g ? D`<p class="care-saved"><ha-icon aria-hidden="true" icon="mdi:check-circle-outline"></ha-icon>${t.t("care_form.saved")}</p>` : D`<fieldset ?disabled=${f} aria-busy=${this._formBusy ? "true" : "false"}>
        <legend class="sr-only">${_}</legend>
        ${s ? O : l ? D`<p class="care-kind"><span class="small muted">${t.t("care.type")}</span><span>${this._eventTitle(e, {
			...c,
			kind: this._careKind
		})}</span></p>` : D`<label>${t.t("care.type")}<select aria-label=${t.t("care.type")} .value=${this._careKind} @change=${(e) => {
			this._careKind = e.target.value, this._careFields = {};
		}}>${qu.map((e) => D`<option value=${e} ?selected=${e === this._careKind}>${i(e)}</option>`)}</select></label>`}
        ${u ? D`<p class="small care-note"><ha-icon aria-hidden="true" .icon=${"mdi:check-circle-outline"}></ha-icon><span>${t.t("care_plan.form_also_marks", { name: zc(t, u) })}</span></p>` : O}
        <label>${t.t("care.when")}<input type="datetime-local" .value=${this._careDate} @input=${(e) => this._careDate = e.target.value}></label>
        ${[...Mm[this._careKind] ?? [], ...this._careKind === "note" ? ["text"] : []].map((e) => D`<label>${m(e)}<input aria-label=${m(e)} type=${e === "amount" ? "number" : "text"} maxlength=${ct(e === "text" ? 1e3 : 120)} .value=${this._careFields[e] ?? ""} @input=${(t) => this._careFields = {
			...this._careFields,
			[e]: t.target.value
		}}></label>`)}
        ${this._careKind === "fertilizing" ? D`<label>${t.t("care.unit")}<select aria-label=${t.t("care.unit")} .value=${this._careFields.unit ?? ""} @change=${(e) => this._careFields = {
			...this._careFields,
			unit: e.target.value
		}}><option value="">${t.t("care.no_amount")}</option><option value="g">g</option><option value="mL">mL</option></select></label>` : O}
        ${this._careKind === "note" ? O : D`<label>${t.t("care.note_optional")}<input type="text" maxlength=${ct(500)} .value=${this._careNote} @input=${(e) => this._careNote = e.target.value}></label>`}
        ${this._renderFormPhotos(e, c, f)}
      </fieldset>`}
      <div slot="footer" class="care-foot">
        ${this._careError ? D`<p class="care-error" role="alert">${this._careError}</p>` : O}
        ${this._error ? D`<p class="care-error" role="alert">${this._error}</p>` : O}
        ${d && (!g || this._photoRetry?.photos.length) ? D`<div class="care-stale" role="status"><p>${t.t(this._blocked ? "care_form.offline" : "care_form.stale")}</p><button type="button" class="btn text sm reload" ?disabled=${this._formBusy} @click=${() => this._reloadCareForm()}>${t.t("care_form.reload")}</button></div>` : O}
        ${o ? this._renderPhotoMessages() : O}
        ${g ? D`<div class="actions care-actions">${this._photoRetry?.photos.length ? O : D`<button type="button" class="btn filled save" @click=${() => this._requestCareClose()}>${t.t("care_form.close")}</button>`}</div>` : D`<div class="actions care-actions">
          <button type="button" class="btn text cancel" ?disabled=${this._careLocked()} @click=${() => this._requestCareClose()}>${t.t("common.cancel")}</button>
          <button type="button" class="btn filled save" ?disabled=${this._photosPreparing() > 0 || f && !this._formBusy} aria-disabled=${this._formBusy ? "true" : "false"} aria-busy=${v ? "true" : "false"}
            @click=${() => void this._saveCare(e)}>${y}</button></div>`}
      </div>
      ${b ? D`<div slot="overlay" class="care-ask-layer" @click=${(e) => {
			e.target === e.currentTarget && b.answer(!1);
		}}>
        <div class="care-ask" role="alertdialog" aria-modal="true" aria-labelledby="care-ask-text"><p id="care-ask-text">${b.text}</p>
          <button type="button" class="btn text keep" @click=${() => b.answer(!1)}>${b.cancel}</button>
          <button type="button" class="btn filled danger go" @click=${() => b.answer(!0)}>${b.confirm}</button></div></div>` : O}
    </sp-care-sheet>`;
	}
	async _saveTargets(e) {
		let t = this._edits?.moisture;
		t && (this._targetsChecked = oa(t, this._defaults(e), this._l) !== null, this._targetsChecked ? this._focusInvalid(".thr") : await this._save("moisture"));
	}
	_focusInvalid(e) {
		let t = this._context;
		this.updateComplete.then(() => {
			if (t !== this._context) return;
			let n = this.shadowRoot?.querySelector(`${e} input[aria-invalid="true"]`);
			n?.focus({ preventScroll: !0 }), n?.scrollIntoView?.({ block: "center" });
		});
	}
	_edit(e) {
		this._edits && (this._edits = {
			...this._edits,
			...e
		}, e.moisture && (this._moistureSourceError = "", this._targetsChecked && this._base && oa(e.moisture, this._defaults(this._base), this._l) === null && (this._targetsChecked = !1)));
	}
	async _save(e) {
		let t = this._base, n = this._edits;
		if (!this.hass || !t || !n || this._formBusy || this._blocked || this._conflict || e === "area" && this._areaReview) return;
		if (e === "area" && (this._registryError || n.area && !this._areas.some((e) => e.area_id === n.area))) {
			this._error = this._l.t("error.area_reconnect");
			return;
		}
		let r = this.hass, i = {
			plant_id: t.id,
			expected_revision: t.revision
		};
		if (e === "identity") {
			if (!n.name.trim() || !ot(n.name.trim(), 200) || n.acquired && !Number.isFinite(Date.parse(n.acquired))) {
				this._error = this._l.t("error.identity");
				return;
			}
			Object.assign(i, {
				name: n.name.trim(),
				acquired_at: n.acquired ? new Date(n.acquired).toISOString() : null,
				placement: n.placement,
				watering_detection: n.wateringDetection
			});
		}
		if (e === "taxonomy") {
			let e = Oa(n.category, Da(n.tagText), this._l);
			if (e) {
				this._error = e;
				return;
			}
			Object.assign(i, {
				category: n.category.trim() || null,
				tags: Da(n.tagText)
			});
		}
		if (e === "species" && (i.species = ua(n.common, n.latin)), e === "moisture") {
			if (!n.moisture) return;
			if (this._registryError) {
				this._error = this._l.t("error.moisture_reconnect");
				return;
			}
			let e = oa(n.moisture, this._defaults(t), this._l);
			if (e) {
				this._error = e;
				return;
			}
		}
		await this._mutate(async () => e === "area" ? await z.setArea(r, t.id, t.revision, n.area || null) : e === "moisture" && n.moisture ? z.configureMoisture(r, t.id, t.revision, ma(n.moisture, this._entities)) : z.update(r, i), !1, e);
	}
	async _mutate(e, t = !1, n, r = !1, i = () => this._l.t("notice.saved")) {
		if (this._formBusy || this._blocked || this._conflict && !r) return;
		this._formBusy = !0, this._error = "";
		let a = this._context, o = this._base, s = this._edits?.area;
		this._request++, t && (this._removing = o?.id ?? null);
		try {
			let c = await e();
			if (a !== this._context || !this.isConnected) return;
			if (c) {
				let e = i();
				e && this._toast(e);
				let t = this._plantById(c.id);
				if (t && t.revision > c.revision) {
					await this._refresh(!1);
					return;
				}
				this._plants = this._plants.map((e) => e.id === c.id ? c : e), r === "care" && o && this._base?.id === c.id ? this._carePhotosSaved(o, c) : r && o && this._base?.id === c.id ? this._photoUploaded(o, c) : o && this._base?.id === c.id && this._rebaseEdits(o, c, n), n === "area" && s !== void 0 && (this._baseArea = s, this._edit({ area: s }), this._areaReview = !1), this._syncImage();
			}
			t && (this._plants = this._plants.filter((e) => e.id !== o?.id), this._show({ kind: "list" }, !0)), await this._refresh(!1);
		} catch (e) {
			if (t && (this._removing = null), a !== this._context || !this.isConnected) return;
			this._error = this._friendly(e), e instanceof L && e.code === "revision_conflict" && await this._refresh(!1), e instanceof L && ["integration_not_loaded", "unauthorized"].includes(e.code) && (this._blocked = !0, this._clearImage());
		} finally {
			a === this._context && (this._formBusy = !1), t && (this._removing = null, this._refreshWaits && this._refresh(!1));
		}
	}
	_carePhotosSaved(e, t) {
		!this._conflict && Kl(e, t) ? this._rebaseEdits(e, t) : this._setConflict(this._conflict?.before ?? e, t);
	}
	_photoUploaded(e, t) {
		let n = (e) => ({
			...e,
			image: t.image
		});
		!this._conflict && Kl(e, t, ["image"]) ? this._rebaseEdits(e, t) : (this._setConflict(n(this._conflict?.before ?? e), t), this._base && (this._base = n(this._base)));
	}
	_defaults(e) {
		let t = U(e);
		return t ? {
			min: t.threshold_defaults.min.value,
			target: t.threshold_defaults.target.value,
			max: t.threshold_defaults.max.value
		} : Nr;
	}
	_reviewConflict() {
		if (!this._conflict || !this._edits) return;
		let e = this._sourceConflictFields(this._conflict.after);
		this._rebaseEdits(this._conflict.before, this._conflict.after);
		let t = this._l;
		this._notice = [
			t.t("conflict.reviewed"),
			...e.length ? [t.t("conflict.reviewed_overlap", { fields: this._sourceFieldList(e) })] : [],
			t.t("conflict.reviewed_species")
		].join(" ");
	}
	_sourceFieldList(e) {
		return e.map((e) => this._l.t(`source_field.${e}`)).join(", ");
	}
	_sourceConflictFields(e) {
		if (!this._sourceRole || !this._sourceEdits || !this._sourceBaseline) return [];
		let t = ba(e, this._sourceRole);
		return t ? [
			"sources",
			"primary_entity_id",
			"aggregation",
			"stale_after_seconds"
		].filter((e) => JSON.stringify(this._sourceEdits[e]) !== JSON.stringify(this._sourceBaseline[e]) && JSON.stringify(t[e]) !== JSON.stringify(this._sourceBaseline[e])) : [];
	}
	_rebaseEdits(e, t, n) {
		if (!this._edits) return;
		let r = this._edits, i = this._areaReview, a = this._sourceRole, o = this._sourceEdits, s = this._sourceBaseline, c = this._thresholdRole, l = this._thresholdEdits, u = this._thresholdBaseline, d = {};
		r.name !== e.name && (d.name = r.name), r.acquired !== (e.acquired_at ?? "") && (d.acquired = r.acquired), JSON.stringify(r.placement) !== JSON.stringify(e.placement) && (d.placement = r.placement), r.wateringDetection !== (e.watering_detection ?? null) && (d.wateringDetection = r.wateringDetection), r.category !== (e.category ?? "") && (d.category = r.category), JSON.stringify(Da(r.tagText)) !== JSON.stringify(e.tags) && (d.tagText = r.tagText), r.area !== this._baseArea && (d.area = r.area), r.common !== (e.species?.snapshot.common_name ?? "") && (d.common = r.common), r.latin !== (e.species?.snapshot.latin_name ?? "") && (d.latin = r.latin);
		let f = U(e), p = U(t);
		if (r.moisture && f && p) {
			let e = aa(p);
			for (let t of [
				"sources",
				"primary_entity_id",
				"aggregation",
				"stale_after_seconds"
			]) JSON.stringify(r.moisture[t]) !== JSON.stringify(f[t]) && Object.assign(e, { [t]: structuredClone(r.moisture[t]) });
			for (let t of H) r.moisture.threshold_overrides[t] !== f.threshold_overrides[t] && (e.threshold_overrides[t] = r.moisture.threshold_overrides[t]);
			d.moisture = e;
		}
		let m = {
			identity: [
				"name",
				"acquired",
				"placement",
				"wateringDetection"
			],
			taxonomy: ["category", "tagText"],
			area: ["area"],
			species: ["common", "latin"],
			moisture: ["moisture"]
		};
		if (n) for (let e of m[n]) delete d[e];
		if (this._beginEdit(t), this._edit(d), this._areaReview = i, a && o && s) {
			let e = ba(t, a);
			if (e) {
				let t = xa(e), n = structuredClone(t);
				for (let e of [
					"sources",
					"primary_entity_id",
					"aggregation",
					"stale_after_seconds"
				]) JSON.stringify(o[e]) !== JSON.stringify(s[e]) && Object.assign(n, { [e]: structuredClone(o[e]) });
				this._sourceRole = a, this._sourceBaseline = t, this._sourceEdits = n;
			}
		}
		if (c && l && u) {
			let e = gm[c];
			if (e) {
				let n = e.seed(this._persistedRoleOverrides(e, t)), r = { ...n };
				for (let t of e.keys) l[t] !== u[t] && (r[t] = l[t]);
				this._thresholdRole = c, this._thresholdBaseline = n, this._thresholdEdits = r;
			}
		}
	}
	async _searchSpecies() {
		if (!this.hass || this._formBusy || this._blocked || this._query.trim().length < 3) return;
		let e = this._context;
		if (!ot(this._query.trim(), 100)) {
			this._error = this._l.t("species.error_query_length");
			return;
		}
		let t = ++this._providerRequest;
		this._formBusy = !0, this._error = "", this._preview = null;
		try {
			let e = await z.searchSpecies(this.hass, this._provider, this._query.trim(), this.hass.language ?? "en");
			t === this._providerRequest && (this._results = e, e.length || (this._notice = this._l.t("species.no_matches")));
		} catch (e) {
			t === this._providerRequest && (this._error = this._friendly(e));
		} finally {
			e === this._context && (this._formBusy = !1);
		}
	}
	async _previewSpecies(e) {
		if (!this.hass || !this._base || this._formBusy || this._blocked || this._conflict) return;
		let t = this._context, n = this.shadowRoot?.activeElement, r = ++this._providerRequest, i = this._base;
		this._formBusy = !0, this._error = "", this._preview = null;
		try {
			let t = e ? await z.previewSpecies(this.hass, e.provider, e.provider_ref, this.hass.language ?? "en", i.id) : await z.previewSpeciesRefresh(this.hass, i.id, this.hass.language ?? "en");
			if (!e && (t.provider !== i.species?.provider || t.snapshot.provider_ref !== i.species?.snapshot.provider_ref)) throw new L("invalid_response", "Species refresh returned a different species.");
			r === this._providerRequest && this._base?.revision === i.revision && (this._preview = t, this._openDialog("species", n));
		} catch (e) {
			r === this._providerRequest && (this._error = this._friendly(e));
		} finally {
			t === this._context && (this._formBusy = !1);
		}
	}
	_openDialog(e, t = this.shadowRoot?.activeElement) {
		this._focusReturn = t, this._dialog = e;
		let n = this._context;
		this.updateComplete.then(() => {
			if (n !== this._context || this._dialog !== e) return;
			let t = this.shadowRoot?.querySelector("dialog");
			fc(t), t?.querySelector(e === "delete" || e === "retire" ? "button" : "h2")?.focus();
		});
	}
	_closeDialog() {
		pc(this.shadowRoot?.querySelector("dialog")), this._dialog = null, this._taskEditor = null, this._automateTaskId = null, this._restEditor = null, this._snoozeDraft = null, this._winterDraft = null, this._winterBase = null, this._winterStored = null, this._winterChanged = !1, (this._focusReturn?.isConnected && !this._focusReturn.matches(":disabled") ? this._focusReturn : this.shadowRoot?.querySelector("h1"))?.focus(), this._focusReturn = null;
	}
	_renderDialog() {
		if (!this._dialog || !this._base || this._dialog === "snooze_all") return O;
		if (this._dialog === "care_task" || this._dialog === "care_automate" || this._dialog === "care_rest") return this._renderCareDialog(this._base.id);
		if (this._dialog === "snooze") return this._renderSnoozeDialog(this._base.id);
		if (this._dialog === "retire") return this._renderRetireDialog(this._base);
		if (this._dialog === "winter") return this._renderWinterDialog(this._base.id);
		if (this._dialog === "winter_remove") return this._renderWinterRemoveDialog(this._base.id);
		let e = this._base, t = this._preview, n = this._l;
		return D`<dialog aria-labelledby="dialog-title" @cancel=${(e) => {
			e.preventDefault(), this._closeDialog();
		}} @focusin=${mc} @close=${(e) => hc(e, () => {
			this._closeDialog();
		})} @keydown=${(e) => this._trapFocus(e)}><h2 id="dialog-title" tabindex="-1">${this._dialog === "delete" ? n.t("dialog.delete_title", { name: e.name }) : n.t("dialog.species_title")}</h2>
      ${this._dialog === "delete" ? D`<p>${n.t("dialog.delete_body")}</p><p>${n.t("dialog.delete_retire_hint")}</p>` : t ? Ka(n, t.snapshot, t, e) : D`<p>${n.t("dialog.preview_invalid")}</p>`}
      <div class="actions"><button @click=${() => this._closeDialog()}>${n.t("common.cancel")}</button>${this._dialog === "delete" ? D`<button class="retire-instead" ?disabled=${this._formBusy || this._blocked || !!this._conflict} @click=${() => {
			this._dialog = "retire", this.updateComplete.then(() => {
				let e = this.shadowRoot?.querySelector("dialog");
				fc(e), e?.querySelector("h2")?.focus();
			});
		}}>${n.t("dialog.delete_retire_instead")}</button>` : O}<button class="primary" ?disabled=${this._formBusy || this._blocked || !!this._conflict || this._dialog === "species" && !t} @click=${() => {
			let n = this._dialog;
			if (this._closeDialog(), !this.hass) return;
			let r = this.hass;
			n === "delete" ? this._mutate(() => z.delete(r, e.id, e.revision), !0) : t && this._mutate(() => z.applySpecies(r, e.id, e.revision, t.preview_token, t.provider, t.operation), !1, "species");
		}}>${this._dialog === "delete" ? n.t("dialog.delete_confirm") : n.t("dialog.species_confirm")}</button></div></dialog>`;
	}
	_renderRetireDialog(e) {
		let t = this._l, n = this._related.length;
		return D`<dialog aria-labelledby="dialog-title" @cancel=${(e) => {
			e.preventDefault(), this._closeDialog();
		}} @focusin=${mc} @close=${(e) => hc(e, () => {
			this._closeDialog();
		})} @keydown=${(e) => this._trapFocus(e)}><h2 id="dialog-title" tabindex="-1">${t.t("dialog.retire_title", { name: e.name })}</h2>
      <p>${t.t("dialog.retire_body")}</p>
      ${n ? D`<p class="notice" role="note">${t.tn(n, "dialog.retire_automations_one", "dialog.retire_automations_other")}</p>` : O}
      <div class="actions"><button @click=${() => this._closeDialog()}>${t.t("common.cancel")}</button><button class="primary" ?disabled=${this._formBusy || this._blocked || !!this._conflict} @click=${() => {
			this._closeDialog(), this._retire(e);
		}}>${t.t("dialog.retire_confirm")}</button></div></dialog>`;
	}
	async _retire(e) {
		let t = this.hass;
		if (!t) return;
		let n = Km(e), r = da(e, this._devices)?.area_id ?? "", i = !1;
		if (await this._mutate(async () => {
			await z.archive(t, e.id, e.revision), i = !0;
		}, !0), !i) return;
		let a = this._l;
		this._toast(a.t("archive.retired_toast", { name: e.name }), n.length ? {
			text: a.t("archive.retired_new_plant"),
			action: () => this._startWithSensors(n, r)
		} : {
			text: a.t("archive.retired_open"),
			action: () => this._openArchive(null)
		});
	}
	_startWithSensors(e, t) {
		this._formBusy || this._blocked || (this._show({ kind: "create" }), this.updateComplete.then(() => this.shadowRoot?.querySelector("smart-plants-wizard")?.prefill({
			area: t,
			sensors: e
		})));
	}
	async _restored(e) {
		this._toast(this._l.t("archive.restored_toast", { name: e.name })), this._plants = [...this._plants.filter((t) => t.id !== e.id), e], this._show({
			kind: "detail",
			plantId: e.id
		}), await this._refresh(!1);
	}
	async _archiveDeleted(e) {
		this._toast(this._l.t("archive.deleted_toast", { name: e })), await this._refresh(!1), this._archivedCount ? this._openArchive(null, !0) : this._show({ kind: "list" });
	}
	_trapFocus(e) {
		if (e.key !== "Tab") return;
		let t = [...e.currentTarget.querySelectorAll("button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary")], n = t[0], r = t.at(-1);
		e.shiftKey && (this.shadowRoot?.activeElement === n || this.shadowRoot?.activeElement?.matches("#dialog-title")) ? (e.preventDefault(), r?.focus()) : !e.shiftKey && this.shadowRoot?.activeElement === r && (e.preventDefault(), n?.focus());
	}
	_timeZone() {
		let e = this.hass?.config?.time_zone;
		return typeof e == "string" && e ? e : void 0;
	}
	_today() {
		return hl((/* @__PURE__ */ new Date()).toISOString(), this._timeZone()) ?? (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
	}
	_openTaskEditor(e) {
		this._taskEditor = e ? {
			step: 2,
			taskId: e.id,
			baseline: structuredClone(e),
			draft: kl(e),
			errors: {},
			error: "",
			moreOpen: e.baseline_done_on !== null
		} : {
			step: 1,
			taskId: null,
			draft: xl("custom"),
			errors: {},
			error: "",
			moreOpen: !1
		}, this._openDialog("care_task");
	}
	_setTaskEditor(e, t = !1) {
		this._taskEditor && (this._taskEditor = {
			...this._taskEditor,
			...e
		}, t && this.updateComplete.then(() => this.shadowRoot?.querySelector("#dialog-title")?.focus()));
	}
	_editTaskDraft(e) {
		let t = this._taskEditor;
		if (!t) return;
		let n = {
			...t.draft,
			...e
		}, r = Object.keys(t.errors).length ? Ll(n, this._today(), this._states).errors ?? {} : {};
		this._taskEditor = {
			...t,
			draft: n,
			errors: r
		};
	}
	async _saveTask(e) {
		let t = this._taskEditor, n = this.hass, r = this._l;
		if (!t || !n || this._formBusy || this._blocked) return;
		let i = Ll(t.draft, this._today(), this._states);
		if (!i.input) {
			this._setTaskEditor({
				errors: i.errors,
				moreOpen: t.moreOpen || !!i.errors.lastDone || !!i.errors.forHours || !!i.errors.resetValue
			}), this.updateComplete.then(() => this.shadowRoot?.querySelector("dialog [aria-invalid=true], dialog .monthpick button")?.focus());
			return;
		}
		let a = i.input, o = this._context, s = zc(r, {
			type: a.task_type,
			name: a.name
		});
		this._formBusy = !0, this._setTaskEditor({
			errors: {},
			error: ""
		}), this._request++;
		try {
			let i;
			if (t.taskId) {
				let o = t.taskId, s = () => this._plantById(e)?.care_tasks?.find((e) => e.id === o), c = s(), l = t.baseline ?? c;
				if (!c || !l) {
					this._setTaskEditor({ error: r.t("care_plan.error_task_gone") });
					return;
				}
				let u = [];
				if (i = await this._withRevision(e, async (r) => {
					let i = s();
					if (!i) throw new L("not_found", "Care task not found.");
					let c = Bl(l, i, a);
					if (c.overlaps.length) {
						u = c.overlaps;
						let e = this._taskEditor;
						this._setTaskEditor({
							baseline: structuredClone(i),
							draft: e ? Vl(e.draft, l, i, a) : t.draft
						});
					} else return Object.keys(c.changes).length ? z.updateCareTask(n, e, o, r, c.changes) : void 0;
				}), u.length) {
					let e = u.map((e) => r.t(`care_plan.overlap_${e}`)).join(", ");
					this._setTaskEditor({ error: r.t("care_plan.error_overlap", { fields: e }) });
					return;
				}
			} else i = (await this._withRevision(e, (t) => z.createCareTask(n, e, t, a))).plant;
			if (o !== this._context) return;
			i && (this._adopt(i), this._followQuickWrite(i)), this._formBusy = !1, this._closeDialog(), this._toast(r.t(t.taskId ? "care_plan.saved_toast" : "care_plan.added_toast", { name: s }));
		} catch (e) {
			o === this._context && this._setTaskEditor({ error: this._friendly(e) });
		} finally {
			o === this._context && (this._formBusy = !1, this._refresh(!1));
		}
	}
	_openRestEditor(e) {
		this._restEditor = {
			draft: tu(e.rest_period ?? null, e.care_tasks ?? []),
			error: ""
		}, this._openDialog("care_rest");
	}
	_editRest(e) {
		let t = this._restEditor;
		if (!t) return;
		let n = {
			...t.draft,
			...e
		}, r = t.error ? ((e) => e.error ? this._l.t(e.error) : "")(nu(n)) : "";
		this._restEditor = {
			draft: n,
			error: r
		};
	}
	async _saveRest(e, t = !1) {
		let n = this._restEditor, r = this.hass, i = this._l;
		if (!n || !r || this._formBusy || this._blocked) return;
		let a = t ? null : nu(n.draft);
		if (a && !a.rest) {
			this._restEditor = {
				...n,
				error: i.t(a.error)
			};
			return;
		}
		let o = a?.rest ?? null, s = this._context;
		this._formBusy = !0, this._restEditor = {
			...n,
			error: ""
		}, this._request++;
		try {
			let a = this._plantById(e);
			if (!a) return;
			let c = a;
			if (JSON.stringify(o) !== JSON.stringify(a.rest_period ?? null) && (c = await this._withRevision(e, (t) => z.setRestPeriod(r, e, t, o)), this._adopt(c), this._followQuickWrite(c)), !t) {
				let { off: t, stored: i } = n.draft, a = [.../* @__PURE__ */ new Set([...t, ...i])].filter((e) => t.has(e) !== i.has(e));
				for (let t of a) {
					let i = await this._withRevision(e, async (i) => {
						let a = ru((this._plantById(e)?.care_tasks ?? []).filter((e) => e.id === t), n.draft)[0];
						return a ? z.updateCareTask(r, e, t, i, { schedule: a.schedule }) : void 0;
					});
					i && (c = i, this._adopt(c), this._followQuickWrite(c));
				}
			}
			if (s !== this._context) return;
			this._formBusy = !1, this._closeDialog(), this._toast(i.t(t ? "care_plan.rest_removed_toast" : "care_plan.rest_saved_toast"));
		} catch (e) {
			s === this._context && this._restEditor && (this._restEditor = {
				...this._restEditor,
				error: this._friendly(e)
			});
		} finally {
			s === this._context && (this._formBusy = !1, this._refresh(!1));
		}
	}
	_setCarePending(e, t) {
		let n = new Set(this._carePending);
		t ? n.add(e) : n.delete(e), this._carePending = n;
	}
	async _careTaskWrite(e, t, n, r) {
		let i = this.hass;
		if (!i || this._blocked || this._formBusy || this._carePending.has(t)) return null;
		let a = this._context;
		this._setCarePending(t, !0), this._careError = "", this._request++;
		try {
			let t = await this._withRevision(e, (e) => n(i, e));
			if (a === this._context) {
				let e = r(t);
				this._adopt(e), this._followQuickWrite(e);
			}
			return t;
		} catch (e) {
			return a === this._context && (this._careError = this._friendly(e)), null;
		} finally {
			this._setCarePending(t, !1), a === this._context && this._refresh(!1);
		}
	}
	async _completeTask(e, t) {
		let n = this._l, r = zc(n, t), i = await this._careTaskWrite(e, t.id, (n, r) => z.completeCareTask(n, e, t.id, r), (e) => e.plant);
		i && this._toast(n.t("care_plan.done_toast", { name: r }), {
			text: n.t("care_plan.undo"),
			action: () => {
				this._confirmPhotoLoss(e, i.event_id, J(i.plant.care_events?.find((e) => e.id === i.event_id))) && this._careTaskWrite(e, t.id, (t, n) => z.deleteCareEvent(t, e, n, i.event_id), (e) => e.plant);
			}
		});
	}
	async _skipTask(e, t) {
		let n = this._l, r = zc(n, t), i = await this._careTaskWrite(e, t.id, (n, r) => z.skipCareTask(n, e, t.id, r), (e) => e.plant);
		i && this._toast(n.t("care_plan.skipped_toast", { name: r }), {
			text: n.t("care_plan.undo"),
			action: () => void this._careTaskWrite(e, t.id, (n, r) => z.undoSkipCareTask(n, e, t.id, r, i.previous_skipped_on), (e) => e)
		});
	}
	async _deleteTask(e, t) {
		let n = this._l, r = zc(n, t);
		window.confirm(n.t("care_plan.confirm_delete", { name: r })) && (this._dialog && this._closeDialog(), await this._careTaskWrite(e, t.id, (n, r) => z.deleteCareTask(n, e, t.id, r), (e) => e) && this._toast(n.t("care_plan.deleted_toast", { name: r })));
	}
	_taskAction(e, t, n) {
		switch (n) {
			case "mark_done": {
				let e = Mc[t.type];
				if (this._formBusy || this._notePending) return;
				this._formGen++, this._clearPicked(), this._careRemoved = /* @__PURE__ */ new Set(), this._photoAlert = "", this._photoStatus = "", this._formRetry = !1, this._careEditingId = null, this._careFields = {}, this._careNote = "", this._careError = "", this._careTaskId = e === "task" ? t.id : null, this._careKind = e;
				let n = /* @__PURE__ */ new Date();
				this._careDate = (/* @__PURE__ */ new Date(n.getTime() - n.getTimezoneOffset() * 6e4)).toISOString().slice(0, 16), this._showCareSheet("input, select");
				return;
			}
			case "skip":
				this._skipTask(e.id, t);
				return;
			case "edit":
				this._openTaskEditor(t);
				return;
			case "automate":
				this._automateTaskId = t.id, this._openDialog("care_automate");
				return;
			case "delete":
				this._deleteTask(e.id, t);
				return;
		}
	}
	_automateRows(e, t) {
		let n = this._l, r = ql(e.id, t.id), i = (e) => this._entities.find((t) => t.platform === "smart_plants" && t.unique_id === e)?.entity_id ?? null;
		return [
			{
				icon: "mdi:toggle-switch-outline",
				entityId: i(r.due),
				description: n.t("care_plan.automate_due", { name: zc(n, t) })
			},
			...t.schedule.kind === "reading" ? [] : [{
				icon: "mdi:calendar-clock",
				entityId: i(r.next),
				description: n.t("care_plan.automate_next"),
				note: n.t("care_plan.automate_next_disabled")
			}],
			{
				icon: "mdi:calendar-check-outline",
				entityId: i(r.careDue),
				description: n.t("care_plan.automate_care_due")
			}
		];
	}
	_copyEntityId(e) {
		let t = this._l, n = typeof navigator > "u" ? void 0 : navigator.clipboard;
		n ? n.writeText(e).then(() => this._toast(t.t("care_plan.copied", { entity: e })), () => this._toast(t.t("care_plan.copy_failed"))) : this._toast(t.t("care_plan.copy_failed"));
	}
	_renderCareDialog(e) {
		let t = this._l, n = this._plantById(e);
		if (!n) return O;
		let r = "", i = O;
		if (this._dialog === "care_task" && this._taskEditor) {
			let e = this._taskEditor;
			r = hf(t, e), i = gf({
				l: t,
				plant: n,
				overview: this._overview[n.id],
				hass: this.hass,
				states: this._states,
				state: e,
				today: this._today(),
				busy: this._formBusy || this._blocked,
				onPreset: (e) => this._setTaskEditor({
					step: 2,
					draft: xl(e, n, this._states, t),
					errors: {},
					error: "",
					moreOpen: !1,
					otherSensor: !1
				}, !0),
				onSuggestion: (e, r) => this._setTaskEditor({
					step: 2,
					draft: Ol(e, r, n, this._states, t),
					errors: {},
					error: "",
					moreOpen: !1,
					otherSensor: !1
				}, !0),
				onDraft: (e) => this._setTaskEditor({
					step: 2,
					draft: e,
					errors: {},
					error: "",
					moreOpen: !1,
					otherSensor: !1
				}, !0),
				onEditor: (e) => this._setTaskEditor(e),
				onExpand: (e) => this._setTaskEditor({ expanded: e }),
				onBack: () => this._setTaskEditor({
					step: 1,
					errors: {},
					error: ""
				}, !0),
				onChange: (e) => this._editTaskDraft(e),
				onMonth: (e) => {
					let t = this._taskEditor?.draft;
					t && this._editTaskDraft(Al(t.startMonth, t.endMonth, e));
				},
				onToggleMore: () => this._setTaskEditor({ moreOpen: !this._taskEditor?.moreOpen }),
				onSave: () => void this._saveTask(n.id),
				onCancel: () => this._closeDialog(),
				onDelete: () => {
					let t = n.care_tasks?.find((t) => t.id === e.taskId);
					t && this._deleteTask(n.id, t);
				}
			});
		} else if (this._dialog === "care_rest" && this._restEditor) {
			let e = this._restEditor;
			r = t.t("care_plan.rest_period"), i = Ef({
				l: t,
				plant: n,
				draft: e.draft,
				error: e.error,
				busy: this._formBusy || this._blocked,
				onMonth: (e) => {
					let t = this._restEditor;
					t && this._editRest({ ...Al(t.draft.startMonth, t.draft.endMonth, e) });
				},
				onToggle: (e, t) => {
					let n = this._restEditor;
					if (!n) return;
					let r = new Set(n.draft.off);
					t ? r.add(e) : r.delete(e), this._editRest({ off: r });
				},
				onSave: () => void this._saveRest(n.id),
				onRemove: () => void this._saveRest(n.id, !0),
				onCancel: () => this._closeDialog()
			});
		} else if (this._dialog === "care_automate") {
			let e = n.care_tasks?.find((e) => e.id === this._automateTaskId);
			e ? (r = t.t("care_plan.automate_title", { name: zc(t, e) }), i = Df({
				l: t,
				rows: this._automateRows(n, e),
				onCopy: (e) => this._copyEntityId(e),
				onOpenEditor: () => {
					this._closeDialog(), this._navigate("/config/automation/edit/new");
				},
				onClose: () => this._closeDialog()
			})) : i = D`<p>${t.t("care_plan.error_task_gone")}</p><div class="actions dialog-actions"><span class="spacer"></span><button type="button" @click=${() => this._closeDialog()}>${t.t("care_plan.close")}</button></div>`;
		}
		return D`<dialog class="care-dialog" aria-labelledby="dialog-title" @cancel=${(e) => {
			e.preventDefault(), this._formBusy || this._closeDialog();
		}} @focusin=${mc} @close=${(e) => hc(e, () => {
			this._formBusy || this._closeDialog();
		})} @keydown=${(e) => this._trapFocus(e)}>
      <h2 id="dialog-title" tabindex="-1">${r}</h2><div class="dialog-body">${i}</div></dialog>`;
	}
	async _uploadImage(e, t) {
		if (!this.hass || this._formBusy || this._blocked) return;
		let n = this._context;
		this._formBusy = !0;
		let r;
		try {
			r = await tp(t, this._l);
		} catch (e) {
			n === this._context && (this._error = e.message);
			return;
		} finally {
			n === this._context && (this._formBusy = !1);
		}
		if (n !== this._context || !this.isConnected || this._view.kind !== "detail" || this._view.plantId !== e.id) return;
		let i = this.hass, a = this._plantById(e.id)?.revision;
		i && a !== void 0 && await this._mutate(() => Nm(i, e.id, a, r), !1, void 0, !0);
	}
	_renderPhotoRow(e) {
		let t = this._l, n = this._formBusy || this._blocked || !!this._conflict, r = e.image ? this._imageLoading ? D`<span role="status">${t.t("photo.loading")}</span>` : this._imageError ? D`<span class="error-text" role="alert">${t.t("photo.load_failed", { error: this._imageError })}</span> <button type="button" class="btn text sm" @click=${() => {
			this._clearImage(), this._syncImage();
		}}>${t.t("photo.retry")}</button>` : t.t("photo.stored", {
			type: e.image.content_type,
			width: e.image.width,
			height: e.image.height
		}) : t.t("photo.none");
		return D`<div class="setrow"><div><div class="setrow-h">${t.t("settings.photo")}</div><div class="setrow-d">${r}</div></div>
      <div class="row">
        <label class="btn text sm">${e.image ? t.t("photo.replace") : t.t("photo.upload")}<input class="file-input" type="file" accept=${Hf()} ?disabled=${n} @change=${(t) => {
			let n = t.target, r = n.files?.[0];
			n.value = "", r && this._uploadImage(e, r);
		}}></label>
        ${e.image ? D`<button type="button" class="btn text sm" ?disabled=${n} @click=${() => {
			if (this.hass) {
				let t = this.hass;
				this._mutate(() => z.deleteImage(t, e.id, e.revision));
			}
		}}>${t.t("photo.remove")}</button>` : O}
      </div></div>`;
	}
	_saveButton(e, t) {
		return D`<button class="primary" @click=${() => void this._save(e)}>${t}</button>`;
	}
	_renderOverallHealth(e) {
		let t = this._health[e.id], n = this._l, r = n.t("section.overall_health_unavailable");
		return D`<section aria-labelledby="overall-health-heading"><h3 id="overall-health-heading">${n.t("section.overall_health")}</h3>
      ${t ? D`
        <p role="status" aria-live="polite">${t.available && t.health_score !== null ? n.t("section.overall_health_available_summary", { score: t.health_score }) : n.t("section.overall_health_unavailable_detail")}</p>
        <dl class="overall-health">
          <dt>${n.t("section.overall_health_confidence")}</dt><dd>${Br(t.confidence_label, n)} — ${zr(t.confidence_label, n)}</dd>
          <dt>${n.t("section.overall_health_included_roles")}</dt><dd>${t.contributors.length ? D`<ul class="contributors">${t.contributors.map((e) => D`<li>${Rr(e, n)}</li>`)}</ul>` : n.t("section.overall_health_none_contributing")}</dd>
          <dt>${n.t("section.overall_health_configured_unavailable")}</dt><dd>${(() => {
			let e = t.configured.filter((e) => !t.contributors.includes(e));
			return e.length ? D`<ul class="configured-unavailable">${e.map((e) => D`<li>${Rr(e, n)}</li>`)}</ul>` : n.t("section.overall_health_all_included");
		})()}</dd>
        </dl>
      ` : D`<p role="status">${this._healthError ? `${r} ${this._healthError}` : r}</p>`}
    </section>`;
	}
	_renderDiagnostics(n) {
		let r = this._l, i = na(n, this._entities, this._states, r), a = i.filter((e) => e.status === "on").length, o = a === 0 ? r.t("section.advanced_diagnostics_zero_active") : r.tn(a, "section.advanced_diagnostics_one_active", "section.advanced_diagnostics_many_active");
		return D`<section aria-labelledby="diagnostics-heading"><h3 id="diagnostics-heading">${r.t("section.advanced_diagnostics")}</h3>
      <p role="status" aria-live="polite">${o}</p>
      <p>${r.t("section.advanced_diagnostics_description")}</p>
      <dl class="diagnostics">${i.map((i) => {
			let a = i.status === "not_configured" ? [] : ta(n, i.role, this._entities, this._states, r);
			return D`<dt>${i.label}</dt><dd class=${"status-" + i.status}>${this._problemStatusText(i.status)}${i.reason ? D` — ${this._problemReason(i.reason)}` : O}${a.length ? D`<ul class="thresholds" aria-label=${r.t("section.effective_thresholds_label", { label: i.label })}>${a.map((n) => D`<li><span class="threshold-label">${n.label}</span>: <span class="threshold-value">${n.value === null ? "—" : `${r.number(t(r, n.value, n.unit))} ${e(r, n.unit)}`}</span></li>`)}</ul>` : O}</dd>`;
		})}</dl></section>`;
	}
	_problemStatusText(e) {
		let t = this._l;
		return e === "on" ? t.t("section.advanced_diagnostics_status_problem") : e === "off" ? t.t("section.advanced_diagnostics_status_ok") : e === "unavailable" ? t.t("section.advanced_diagnostics_status_unavailable") : t.t("section.advanced_diagnostics_status_not_configured");
	}
	_renderOtherTargets(n) {
		let r = this._l, i = na(n, this._entities, this._states, r).filter((e) => e.status !== "not_configured" && gm[e.role]), a = this._pendingThresholdSwitch, o = this._thresholdRole ? gm[this._thresholdRole] : null, s = o ? r.t(`problem_phrase.${o.problemRole}`) : "", c = a ? r.t(`problem_phrase.${a.spec.problemRole}`) : "";
		return D`${this._overview[n.id]?.winter?.active ? D`<p class="notice winter-in-use" role="note">${r.t("winter.other_targets_active")}</p>` : O}
      ${a ? D`<p class="notice threshold-switch-alert" role="alert">${r.t("section.advanced_diagnostics_switch_prompt", {
			current: s,
			pending: c
		})}
        <button type="button" class="primary" @click=${() => this._confirmDiscardAndSwitch()}>${r.t("section.advanced_diagnostics_switch_discard")}</button>
        <button type="button" @click=${() => {
			this._pendingThresholdSwitch = null;
		}}>${r.t("section.advanced_diagnostics_switch_keep")}</button>
      </p>` : O}
      ${i.length ? D`<dl class="other-targets">${i.map((i) => {
			let a = gm[i.role], o = ta(n, i.role, this._entities, this._states, r), s = this._thresholdRole === i.role && this._thresholdEdits !== null;
			return D`<dt>${i.label}</dt><dd>${o.length ? D`<ul class="thresholds" aria-label=${r.t("section.effective_thresholds_label", { label: i.label })}>${o.map((n) => D`<li><span class="threshold-label">${n.label}</span>: <span class="threshold-value">${n.value === null ? "—" : `${r.number(t(r, n.value, n.unit))} ${e(r, n.unit)}`}</span></li>`)}</ul>` : O}
          <button class="threshold-toggle btn outline sm" type="button" aria-expanded=${s ? "true" : "false"} aria-controls=${`${i.role}-editor`} ?disabled=${this._formBusy || this._blocked || !!this._conflict} @click=${() => this._toggleThresholdEdit(a, n)}>${s ? r.t("section.advanced_diagnostics_cancel_edit") : r.t("section.advanced_diagnostics_edit_thresholds")}</button>${s ? this._renderThresholdEditor(a, n) : O}</dd>`;
		})}</dl>` : D`<p>${r.t("other_targets.none")}</p>`}
      ${!uu(n) && fu(n).length ? D`<div class="winter-entry"><ha-icon aria-hidden="true" icon="mdi:snowflake"></ha-icon><span>${r.t("winter.add_hint")}</span>
        <button type="button" class="btn text sm" ?disabled=${this._formBusy || this._blocked || !!this._conflict} @click=${() => this._openWinterEditor(n)}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${r.t("winter.add")}</button></div>` : O}`;
	}
	_problemReason(e) {
		let t = `problem_reason.${e}`;
		return B(t) ? this._l.t(t) : e;
	}
	_persistedRoleOverrides(e, t) {
		let n = t.roles?.[e.configRole];
		if (!n || typeof n != "object") return null;
		let r = n.stress_threshold_overrides;
		if (!r || typeof r != "object") return null;
		let i = {};
		for (let t of e.keys) {
			let e = r[t];
			i[t] = e === null || typeof e == "number" ? e : null;
		}
		return i;
	}
	_inheritedThresholds(e, t) {
		let n = t.roles?.[e.configRole], r = n && typeof n == "object" ? n.species_defaults : void 0, i = { ...e.defaults }, a = /* @__PURE__ */ new Set();
		if (r && typeof r == "object") for (let t of e.keys) {
			let e = r[t], n = e && typeof e == "object" ? e.value : void 0;
			typeof n == "number" && Number.isFinite(n) && (i[t] = n, a.add(t));
		}
		return {
			values: i,
			species: a
		};
	}
	_toggleThresholdEdit(e, t) {
		this._thresholdRole === e.problemRole && this._thresholdEdits !== null ? (this._thresholdRole = null, this._thresholdEdits = null, this._thresholdBaseline = null, this._thresholdError = "", this._pendingThresholdSwitch = null) : this._thresholdRole && this._thresholdRole !== e.problemRole && this._hasUnsavedThresholdChanges() ? this._pendingThresholdSwitch = {
			spec: e,
			plant: t
		} : this._openThresholdEditor(e, t);
	}
	_openThresholdEditor(e, t) {
		let n = e.seed(this._persistedRoleOverrides(e, t));
		this._thresholdRole = e.problemRole, this._thresholdEdits = n, this._thresholdBaseline = { ...n }, this._thresholdError = "", this._pendingThresholdSwitch = null;
	}
	_hasUnsavedThresholdChanges() {
		if (!this._thresholdEdits || !this._thresholdBaseline) return !1;
		for (let e of Object.keys(this._thresholdEdits)) if ((this._thresholdEdits[e] ?? "") !== (this._thresholdBaseline[e] ?? "")) return !0;
		return !1;
	}
	_confirmDiscardAndSwitch() {
		let e = this._pendingThresholdSwitch;
		e && this._openThresholdEditor(e.spec, e.plant);
	}
	_editThreshold(e, t, n) {
		this._thresholdEdits && (this._thresholdEdits = {
			...this._thresholdEdits,
			...e
		}, this._thresholdError && !t.validate(this._thresholdEdits, this._l, this._inheritedThresholds(t, n).values).error && (this._thresholdError = ""));
	}
	_renderThresholdEditor(i, a) {
		let o = this._thresholdEdits;
		if (!o) return O;
		let s = this._l, c = this._inheritedThresholds(i, a), l = this._thresholdError ? i.validate(o, s, c.values).error : null, u = l ? ea($i[i.problemRole], o, c.values) : [], d = `${i.problemRole}-error`, f = (l) => D`<label>${s.t(i.labels[l], { unit: e(s, i.unit) })}<input type="number" step=${i.step} min=${n(s, i.min, i.unit)} max=${n(s, i.max, i.unit)} inputmode="decimal" .value=${n(s, o[l] ?? "", i.unit)} aria-invalid=${u.includes(l) ? "true" : "false"} aria-describedby=${u.includes(l) ? `${d} ${i.problemRole}-${l}-hint` : `${i.problemRole}-${l}-hint`} @input=${(e) => this._editThreshold({ [l]: r(s, e.target.value, i.unit, this._thresholdBaseline?.[l]) }, i, a)}></label><small id=${`${i.problemRole}-${l}-hint`}>${s.t(c.species.has(l) ? "threshold.species_default_effective" : "threshold.default_effective", {
			default: s.number(t(s, c.values[l], i.unit)),
			unit: e(s, i.unit)
		})}</small><button type="button" @click=${() => this._editThreshold({ [l]: "" }, i, a)}>${s.t("threshold.inherit")}</button>`;
		return D`<div id=${`${i.problemRole}-editor`} class="threshold-editor" role="group" aria-label=${s.t("threshold.group_label", { label: s.t(`problem_phrase.${i.problemRole}`) })}>
      <p>${s.t(i.problemRole === "low_light" ? "threshold.intro_light" : "threshold.intro")}</p>
      <fieldset ?disabled=${this._formBusy || this._blocked || !!this._conflict}>
        <div class="grid">${i.keys.map((e) => D`<div>${f(e)}</div>`)}</div>
        ${l ? D`<p class="error" id=${d} role="alert">${l}</p>` : O}
        <div class="actions">
          <button type="button" @click=${() => this._editThreshold(Object.fromEntries(i.keys.map((e) => [e, ""])), i, a)}>${s.t("threshold.inherit_all")}</button>
          <button type="button" @click=${() => {
			this._thresholdRole = null, this._thresholdEdits = null, this._thresholdBaseline = null, this._thresholdError = "", this._pendingThresholdSwitch = null;
		}}>${s.t("common.cancel")}</button>
          <button type="button" class="primary" @click=${() => void this._saveThresholds(i, a)}>${s.t("threshold.save")}</button>
        </div>
      </fieldset>
    </div>`;
	}
	async _saveThresholds(e, t) {
		if (!this.hass || !this._thresholdEdits || this._formBusy || this._blocked || this._conflict) return;
		let { values: n, error: r } = e.validate(this._thresholdEdits, this._l, this._inheritedThresholds(e, t).values);
		if (r) {
			this._thresholdError = r, this._focusInvalid(`#${e.problemRole}-editor`);
			return;
		}
		if (this._thresholdError = "", e.unit === "°C" && this._thresholdBaseline) for (let t of e.keys) {
			let e = this._thresholdBaseline[t];
			e && e === this._thresholdEdits[t] && (n[t] = Number(e));
		}
		let i = this.hass;
		await this._mutate(() => z.setThresholdOverrides(i, t.id, t.revision, e.configRole, n), !1, void 0, !1, () => this._l.t(`threshold_saved.${e.problemRole}`)), this._error || (this._thresholdRole = null, this._thresholdEdits = null, this._thresholdBaseline = null, this._pendingThresholdSwitch = null);
	}
	_sourceSummary(e, t) {
		let n = t === "moisture" ? U(e) : ba(e, t), r = this._l;
		if (!n) return r.t("sensors.summary_unavailable");
		if (!n.sources.length) return r.t("sensors.summary_empty");
		let i = [r.tn(n.sources.length, "sensors.source_count_one", "sensors.source_count_other"), Fa(r, n.aggregation)];
		return n.primary_entity_id && n.sources.length > 1 && i.push(r.t("sensors.summary_primary", { name: Zu(r, this._states, n.primary_entity_id) })), i.push(r.t("sensors.summary_stale", { duration: fd(r, n.stale_after_seconds) })), i.join(" · ");
	}
	_toggleSourceEdit(e, t, n = "combine") {
		if (this._sourceRole === e && this._sourceEdits !== null) {
			if (this._sourceMode !== n) {
				this._sourceMode = n;
				return;
			}
			this._sourceRole = null, this._sourceEdits = null, this._sourceBaseline = null, this._sourceError = "", this._pendingSourceSwitch = null;
		} else this._openSensorEditor(e, t, n);
	}
	_openSensorEditor(e, t, n) {
		e === "moisture" ? (this._moistureMode = n, this._focusEditor(n, e)) : this._sourceRole === e && this._sourceEdits !== null ? (this._sourceMode = n, this._focusEditor(n, e)) : this._sourceRole && this._sourceRole !== e && this._hasUnsavedSourceChanges() ? this._pendingSourceSwitch = {
			role: e,
			plant: t,
			mode: n
		} : this._openSourceEditor(e, t, n);
	}
	_focusEditor(e, t) {
		if (e !== "pick") return;
		let n = this._context;
		this.updateComplete.then(() => {
			if (n !== this._context) return;
			let e = this.shadowRoot?.querySelector(`#${t}-picker-heading`);
			e?.scrollIntoView?.({ block: "nearest" }), e?.focus();
		});
	}
	_openSourceEditor(e, t, n = "combine") {
		let r = ba(t, e);
		if (!r) {
			this._sourceUnavailable = {
				role: e,
				plantId: t.id,
				revision: t.revision,
				mode: n
			}, this._pendingSourceSwitch = null;
			return;
		}
		let i = xa(r);
		this._sourceRole = e, this._sourceEdits = i, this._sourceBaseline = structuredClone(i), this._sourceMode = n, this._sourceError = "", this._pendingSourceSwitch = null, this._allSourceSensors = !1, this._sourceUnavailable = null, this._focusEditor(n, e);
	}
	_sourceRefused(e, t, n) {
		let r = this._sourceUnavailable;
		return !!r && r.role === t && r.mode === n && r.plantId === e.id && r.revision === e.revision && !ba(e, t);
	}
	_hasUnsavedSourceChanges() {
		return !this._sourceEdits || !this._sourceBaseline ? !1 : JSON.stringify(this._sourceEdits) !== JSON.stringify(this._sourceBaseline);
	}
	_confirmSourceSwitch() {
		let e = this._pendingSourceSwitch;
		e && this._openSourceEditor(e.role, e.plant, e.mode);
	}
	_editSource(e) {
		this._sourceEdits && (this._sourceEdits = {
			...this._sourceEdits,
			...e
		});
	}
	_closeSourceEditor() {
		this._sourceRole = null, this._sourceEdits = null, this._sourceBaseline = null, this._sourceError = "", this._pendingSourceSwitch = null;
	}
	_closeMoistureEditor() {
		let e = this._base ? U(this._base) : null;
		if (e && this._edits?.moisture) {
			let t = aa(e);
			this._edit({ moisture: {
				...this._edits.moisture,
				sources: t.sources,
				primary_entity_id: t.primary_entity_id,
				aggregation: t.aggregation,
				stale_after_seconds: t.stale_after_seconds
			} });
		}
		this._moistureMode = null, this._moistureSourceError = "";
	}
	async _saveMoistureSensors() {
		if (this._edits?.moisture && wa(this._edits.moisture)) {
			this._moistureSourceError = this._l.t("validation.main_sensor");
			return;
		}
		let e = this._base && this._edits?.moisture ? oa(this._edits.moisture, this._defaults(this._base), this._l) : null;
		e ? this._moistureSourceError = e : (this._moistureSourceError = "", await this._save("moisture"), this._error || (this._moistureMode = null));
	}
	_assignedSensors(e) {
		let t = ["moisture", ...ga.map((e) => e.role)], n = Object.keys(P);
		return t.sort((e, t) => n.indexOf(e) - n.indexOf(t)).flatMap((t) => {
			let n = t === "moisture" ? U(e) : ba(e, t);
			return n ? n.sources.map((e) => {
				let r = fa(e, this._entities);
				return {
					role: t,
					entityId: r?.entity_id ?? e.entity_id,
					main: n.primary_entity_id === e.entity_id,
					several: n.sources.length > 1,
					own: r?.platform === "smart_plants"
				};
			}) : [];
		});
	}
	_sensorValue(e) {
		let t = this._states[e], n = this._l;
		if (!t) return "";
		let r = Number(t.state), i = typeof t.attributes.unit_of_measurement == "string" ? t.attributes.unit_of_measurement : "";
		return t.state.trim() !== "" && Number.isFinite(r) ? I(n, r, i) : t.state === "unavailable" || t.state === "unknown" ? n.t("sources.unavailable") : t.state;
	}
	async _sensorAction(e, t, n, r) {
		if (r === "change") {
			this._openSensorEditor(t, e, "pick");
			return;
		}
		if (!this.hass || this._formBusy || this._blocked || this._conflict) return;
		if (this._registryError) {
			this._error = this._l.t("error.sources_reconnect");
			return;
		}
		let i = this.hass, a = t === "moisture" ? U(e) : ba(e, t);
		if (r === "remove" && a?.primary_entity_id === n && wa({
			...a,
			sources: a.sources.filter((e) => e.entity_id !== n),
			primary_entity_id: null
		})) {
			this._notice = "", this._error = this._l.t("error.remove_main_sensor", { name: Zu(this._l, this._states, n) });
			return;
		}
		if (t === "moisture") {
			let t = U(e);
			if (!t) return;
			let a = aa(t);
			if (r === "remove") a.sources = a.sources.filter((e) => e.entity_id !== n), a.primary_entity_id === n && (a.primary_entity_id = null);
			else if (r === "primary") a.primary_entity_id = n;
			else return;
			await this._mutate(() => z.configureMoisture(i, e.id, e.revision, ma(a, this._entities)));
			return;
		}
		let o = ba(e, t);
		if (o) {
			if (r === "remove") {
				let r = Ta({
					...o,
					sources: o.sources.filter((e) => e.entity_id !== n)
				}, this._entities).sources;
				await this._mutate(() => z.setRoleSources(i, e.id, e.revision, t, r));
			} else r === "primary" && await this._mutate(() => z.setRolePrimary(i, e.id, e.revision, t, n));
		}
	}
	_staleAlert(e) {
		let t = this._l, n = this._overview[e.id]?.roles.moisture;
		if (!n || n.state !== "stale") return O;
		let r = n.sources.map((e) => Zu(t, this._states, e)).join(", ") || F(t, "moisture"), i = n.last_reported ? t.t("stale_alert.title", {
			name: r,
			age: on(t, n.last_reported)
		}) : t.t("stale_alert.title_no_age", { name: r });
		return Y("ha-alert") ? D`<ha-alert class="stale-alert" alert-type="warning" .title=${i}>${t.t("stale_alert.body")}</ha-alert>` : D`<div class="alert-fallback stale-alert" role="alert"><ha-icon aria-hidden="true" icon="mdi:alert-outline"></ha-icon><div><p class="alert-title">${i}</p><p>${t.t("stale_alert.body")}</p></div></div>`;
	}
	_renderSensorsTab(e) {
		let t = this._l, n = this._formBusy || this._blocked || !!this._conflict, r = this._pendingSourceSwitch, i = _a(this._sourceRole ?? ""), a = this._assignedSensors(e), o = [...U(e)?.sources.length ? [] : ["moisture"], ...ga.filter((t) => !ba(e, t.role)?.sources.length).map((e) => e.role)], s = ga.find((t) => this._sourceRefused(e, t.role, "pick"));
		return D`${this._staleAlert(e)}
      ${r ? D`<div class="notice" role="alert"><p>${t.t("sensors.switch_prompt", { role: i ? $u(t, i.role) : this._sourceRole ?? "" })}</p>
        <button type="button" class="primary" @click=${() => this._confirmSourceSwitch()}>${t.t("section.advanced_diagnostics_switch_discard")}</button>
        <button type="button" @click=${() => {
			this._pendingSourceSwitch = null;
		}}>${t.t("section.advanced_diagnostics_switch_keep")}</button></div>` : O}
      <section class="sp-card" aria-labelledby="assigned-heading"><div class="card-h"><h3 id="assigned-heading">${t.t("assigned.heading")}</h3></div>
        ${a.length ? D`<ul class="list">${a.map((r) => {
			let i = Zu(t, this._states, r.entityId), a = this._states[r.entityId], o = a ? t.t("assigned.updated", { age: on(t, Qu(a)) }) : t.t("assigned.not_found");
			return D`<li class="li"><span class="ic" aria-hidden="true"><ha-icon .icon=${P[r.role].icon}></ha-icon></span>
            <span class="li-main"><span class="li-title">${i}</span><span class="li-sub">${F(t, r.role)} · ${o}${r.main && r.several ? ` · ${t.t("assigned.main")}` : ""}${r.own ? ` · ${t.t("assigned.own_sensor")}` : ""}</span></span>
            <span class="li-actions"><span class="li-value">${this._sensorValue(r.entityId)}</span>
              <ha-dropdown @wa-select=${(t) => void this._sensorAction(e, r.role, r.entityId, t.detail.item.value)}>
                <button slot="trigger" type="button" class="icon-btn" ?disabled=${n} aria-label=${t.t("assigned.menu", { name: i })}><ha-icon aria-hidden="true" icon="mdi:dots-vertical"></ha-icon></button>
                <ha-dropdown-item value="change">${t.t("assigned.change", { role: $u(t, r.role) })}<ha-icon slot="icon" icon="mdi:pencil-outline"></ha-icon></ha-dropdown-item>
                ${r.several && !r.main ? D`<ha-dropdown-item value="primary">${t.t("assigned.make_main")}<ha-icon slot="icon" icon="mdi:star-outline"></ha-icon></ha-dropdown-item>` : O}
                <ha-dropdown-item value="remove">${t.t("assigned.remove")}<ha-icon slot="icon" icon="mdi:link-variant-off"></ha-icon></ha-dropdown-item>
              </ha-dropdown></span></li>`;
		})}</ul>` : D`<p class="card-b muted">${t.t("assigned.empty")}</p>`}
        <div class="card-b"><div class="row">${o.length ? D`<ha-dropdown class="add-sensor" @wa-select=${(t) => this._openSensorEditor(t.detail.item.value, e, "pick")}>
            <button slot="trigger" type="button" class="btn tonal" ?disabled=${n}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${t.t("assigned.add")}</button>
            ${o.map((e) => D`<ha-dropdown-item value=${e}>${F(t, e)}<ha-icon slot="icon" .icon=${P[e].icon}></ha-icon></ha-dropdown-item>`)}
          </ha-dropdown><span class="small muted">${t.t("assigned.available", { roles: o.map((e) => F(t, e)).join(", ") })}</span>` : D`<span class="small muted">${t.t("assigned.all_assigned")}</span>`}</div>
          ${s ? D`<p id=${`${s.role}-sources-unavailable`} class="error" role="alert">${t.t("sensors.refused", { role: F(t, s.role) })}</p>` : O}
        </div></section>
      ${this._moistureMode === "pick" ? this._renderPicker("moisture", e) : O}
      ${this._sourceRole && this._sourceEdits && this._sourceMode === "pick" ? this._renderPicker(this._sourceRole, e) : O}
      ${this._expander("combine", "mdi:call-merge", t.t("combine.heading"), t.t("combine.secondary"), () => this._renderCombine(e))}
      ${this._expander("troubleshooting", "mdi:stethoscope", t.t("troubleshooting.heading"), t.t("troubleshooting.secondary"), () => this._renderTroubleshooting(e))}`;
	}
	_renderPicker(e, t) {
		let n = this._l, r = F(n, e), i = this._formBusy || this._blocked || !!this._conflict, a = this._edits, o;
		return o = e === "moisture" ? a?.moisture ? D`<div id="moisture-sources-editor" class="editor"><fieldset ?disabled=${i}>${Wa(n, a.moisture, this._defaults(t), this._entities, this._states, this._allSensors, (e) => this._allSensors = e, (e) => this._edit({ moisture: e }), "pick")}
        ${this._moistureSourceError ? D`<p class="error" role="alert">${this._moistureSourceError}</p>` : O}
        <div class="actions"><button type="button" @click=${() => this._closeMoistureEditor()}>${n.t("common.cancel")}</button><button type="button" class="primary" @click=${() => void this._saveMoistureSensors()}>${n.t("sensors.save_moisture")}</button></div></fieldset></div>` : D`<p class="error" role="alert">${n.t("moisture.incompatible")}</p>` : this._renderSourceEditor(e, t), D`<section class="sp-card picker" aria-labelledby=${`${e}-picker-heading`}><div class="card-h"><h3 id=${`${e}-picker-heading`} tabindex="-1">${n.t("sensors.edit_heading", { role: r })}</h3></div>
      <div class="card-b">${o}</div></section>`;
	}
	_renderSourceEditor(e, t) {
		let n = _a(e), r = this._sourceEdits, i = this._l;
		return !n || !r ? O : D`<div id=${`${e}-sources-editor`} class="editor"><fieldset ?disabled=${this._formBusy || this._blocked || !!this._conflict}>
      ${Ga(i, n, r, this._entities, this._states, this._allSourceSensors, (e) => this._allSourceSensors = e, (e) => this._editSource(e), this._sourceMode)}
      ${this._sourceError ? D`<p class="error" role="alert">${this._sourceError}</p>` : O}
      <div class="actions">
        <button type="button" @click=${() => this._closeSourceEditor()}>${i.t("common.cancel")}</button>
        <button type="button" class="primary" @click=${() => void this._saveRoleSources(e, t)}>${i.t("sensors.save", { role: $u(i, e) })}</button>
      </div></fieldset></div>`;
	}
	_renderCombine(e) {
		let t = this._l, n = this._formBusy || this._blocked || !!this._conflict, r = this._edits, i = this._moistureMode === "combine";
		return D`<dl class="sensors">
        <dt>${F(t, "moisture")}</dt><dd>${this._sourceSummary(e, "moisture")}
          <button class="source-toggle btn text sm" type="button" aria-expanded=${i ? "true" : "false"} aria-controls="moisture-sources-editor" aria-label=${i ? t.t("common.cancel") : t.t("combine.edit_label", { role: $u(t, "moisture") })} ?disabled=${n || !r?.moisture} @click=${() => {
			i ? this._closeMoistureEditor() : this._moistureMode = "combine";
		}}>${i ? t.t("common.cancel") : t.t("sensors.edit")}</button>
          ${i && r?.moisture ? D`<div id="moisture-sources-editor" class="editor"><fieldset ?disabled=${n}>${Wa(t, r.moisture, this._defaults(e), this._entities, this._states, this._allSensors, (e) => this._allSensors = e, (e) => this._edit({ moisture: e }), "combine")}
            ${this._moistureSourceError ? D`<p class="error" role="alert">${this._moistureSourceError}</p>` : O}
            <div class="actions"><button type="button" @click=${() => this._closeMoistureEditor()}>${t.t("common.cancel")}</button><button type="button" class="primary" @click=${() => void this._saveMoistureSensors()}>${t.t("sensors.save_moisture")}</button></div></fieldset></div>` : O}</dd>
        ${ga.map((r) => {
			let i = this._sourceRole === r.role && this._sourceEdits !== null && this._sourceMode === "combine", a = F(t, r.role);
			return D`<dt>${a}</dt><dd>${this._sourceSummary(e, r.role)}
            <button class="source-toggle btn text sm" type="button" aria-expanded=${i ? "true" : "false"} aria-controls=${`${r.role}-sources-editor`} aria-label=${i ? t.t("common.cancel") : t.t("combine.edit_label", { role: $u(t, r.role) })} ?disabled=${n} @click=${() => this._toggleSourceEdit(r.role, e, "combine")}>${i ? t.t("common.cancel") : t.t("sensors.edit")}</button>
            ${i ? this._renderSourceEditor(r.role, e) : O}
            ${!i && this._sourceRefused(e, r.role, "combine") ? D`<p id=${`${r.role}-sources-unavailable`} class="error" role="alert">${t.t("sensors.refused", { role: a })}</p>` : O}
            </dd>`;
		})}
      </dl>`;
	}
	_renderTroubleshooting(e) {
		let t = this._l, n = da(e, this._devices), r = this._evaluations[e.id], i = ["moisture", ...ga.map((e) => e.role)].flatMap((t) => {
			let n = t === "moisture" ? U(e) : ba(e, t);
			return n?.sources.length ? [{
				role: t,
				c: n
			}] : [];
		});
		return D`<section aria-labelledby="entities-heading"><h3 id="entities-heading">${t.t("troubleshooting.entities_heading")}</h3>
        <dl class="kv entity-ids">${i.map(({ role: e, c: n }) => D`<dt>${F(t, e)}</dt><dd>${n.sources.map((e) => {
			let r = fa(e, this._entities)?.entity_id ?? e.entity_id;
			return D`<div><code>${r}</code>${r === n.primary_entity_id ? D` <span class="muted">(${t.t("assigned.main")})</span>` : O}</div>`;
		})}</dd>`)}
          <dt>${t.t("troubleshooting.plant_id")}</dt><dd><code>${e.id}</code></dd>
          ${n ? D`<dt>${t.t("troubleshooting.device_id")}</dt><dd><code>${n.id}</code></dd>` : O}</dl></section>
      <section aria-labelledby="evaluation-heading"><h3 id="evaluation-heading">${t.t("troubleshooting.moisture_heading")}</h3>
        ${r ? D`<dl class="kv moisture-evaluation"><dt>${t.t("troubleshooting.moisture_value")}</dt><dd>${r.computed_percent === null ? "—" : t.percent(r.computed_percent)}</dd>
          <dt>${t.t("troubleshooting.moisture_health")}</dt><dd>${r.health_score === null ? "—" : t.t("section.overall_health_available_summary", { score: r.health_score })}</dd>
          ${r.reasons.length ? D`<dt>${t.t("troubleshooting.reasons")}</dt><dd>${r.reasons.join(" ")}</dd>` : O}</dl>` : D`<p>${t.t("troubleshooting.no_evaluation")}</p>`}</section>
      ${this._renderOverallHealth(e)}
      ${this._renderDiagnostics(e)}
      <section aria-labelledby="download-heading"><h3 id="download-heading">${t.t("troubleshooting.download_heading")}</h3>
        <p class="small muted">${t.t("troubleshooting.download_hint")}</p>
        <div class="row"><button type="button" class="btn outline sm" @click=${() => this._downloadDiagnostics(e)}><ha-icon aria-hidden="true" icon="mdi:download"></ha-icon>${t.t("detail.menu_download")}</button></div></section>`;
	}
	_internalLink(e, t) {
		e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (e.preventDefault(), this._navigate(t));
	}
	_downloadDiagnostics(e) {
		let t = da(e, this._devices), n = {
			generated_at: (/* @__PURE__ */ new Date()).toISOString(),
			plant: {
				id: e.id,
				revision: e.revision,
				lifecycle_state: e.lifecycle_state,
				created_at: e.created_at,
				has_photo: e.image !== null,
				care_event_count: this._careHistory?.events.length ?? null,
				species: e.species ? {
					provider: e.species.provider,
					provider_ref: e.species.snapshot.provider_ref,
					source_status: e.species.snapshot.source_status,
					fetched_at: e.species.snapshot.fetched_at
				} : null
			},
			device_id: t?.id ?? null,
			roles: e.roles ?? null,
			status: this._overview[e.id] ?? null,
			moisture_evaluation: this._evaluations[e.id] ?? null,
			overall_health: this._health[e.id] ?? null,
			problem_checks: na(e, this._entities, this._states, this._l).map((e) => ({
				role: e.role,
				status: e.status,
				reason: e.reason
			})),
			related_automations: this._related,
			related_all_plants_automations: this._relatedAllPlants
		}, r = URL.createObjectURL(new Blob([JSON.stringify(n, null, 2)], { type: "application/json" })), i = document.createElement("a");
		i.href = r, i.download = `smart-plants-${e.id}-diagnostics.json`, i.click(), setTimeout(() => URL.revokeObjectURL(r), 1e3);
	}
	_openSnooze(e) {
		let t = this._today(), n = pp(e.snoozed_until), r = n ? mp(n, this._timeZone()) : null;
		this._snoozeDraft = r && fp(r, t) ? {
			choice: "date",
			date: r,
			error: ""
		} : {
			choice: "1",
			date: dp(t).min,
			error: ""
		}, this._openDialog("snooze", this._plantMenuTrigger());
	}
	_saveSnooze(e) {
		let t = this._snoozeDraft, n = this._plantById(e);
		if (!t || !n || !this.hass) return;
		let r = up(t.choice, this._today(), t.date, this._timeZone());
		if (!r) {
			this._snoozeDraft = {
				...t,
				error: this._l.t("snooze.error_date")
			}, this.updateComplete.then(() => this.shadowRoot?.querySelector("#snooze-date")?.focus());
			return;
		}
		let i = this.hass;
		this._closeDialog(), this._mutate(() => z.snooze(i, n.id, n.revision, r));
	}
	_resumeSnooze(e) {
		let t = this._plantById(e);
		if (!t || !this.hass) return;
		let n = this.hass;
		this._dialog && this._closeDialog(), this._mutate(() => z.snooze(n, t.id, t.revision, null)).then(() => this.shadowRoot?.querySelector("h1")?.focus());
	}
	_renderSnoozeDialog(e) {
		let t = this._plantById(e), n = this._snoozeDraft;
		if (!t || !n) return O;
		let r = this._l, i = this._today(), a = pp(t.snoozed_until), o = a ? mp(a, this._timeZone()) : null, s = this._formBusy || this._blocked || !!this._conflict;
		return D`<dialog class="care-dialog snooze-dialog" aria-labelledby="dialog-title" aria-describedby="snooze-intro" @cancel=${(e) => {
			e.preventDefault(), this._closeDialog();
		}} @focusin=${mc} @close=${(e) => hc(e, () => {
			this._closeDialog();
		})} @keydown=${(e) => this._trapFocus(e)}>
      <h2 id="dialog-title" tabindex="-1">${r.t(o ? "snooze.title_change" : "snooze.title", { name: t.name })}</h2>
      <div class="dialog-body">
        <p class="muted" id="snooze-intro">${r.t("snooze.intro")}</p>
        ${o ? D`<p class="snooze-current">${r.t("snooze.current", { date: hp(r, o, i) })}</p>` : O}
        ${this._renderSnoozeChoices(n, i)}
        <div class="actions dialog-actions">
          ${o ? D`<button type="button" ?disabled=${s} @click=${() => this._resumeSnooze(t.id)}>${r.t("snooze.resume")}</button>` : O}<span class="spacer"></span>
          <button type="button" @click=${() => this._closeDialog()}>${r.t("common.cancel")}</button>
          <button type="button" class="primary" ?disabled=${s} @click=${() => this._saveSnooze(t.id)}>${r.t("snooze.confirm")}</button></div>
      </div></dialog>`;
	}
	_renderSnoozeChoices(e, t) {
		let n = this._l, r = dp(t), i = (t) => {
			this._snoozeDraft = {
				...e,
				choice: t,
				error: ""
			};
		};
		return D`<fieldset class="snooze-choices"><legend class="field-label">${n.t("snooze.choices")}</legend>
          ${ip.map((r) => D`<label class="check"><input type="radio" name="snooze-choice" value=${r.choice} .checked=${e.choice === r.choice} @change=${() => i(r.choice)}>
            <span class="choice-text"><span>${n.t(r.label)}</span><span class="small muted">${n.t("snooze.preset_until", { date: hp(n, op(t, r.days), t) })}</span></span></label>`)}
          <label class="check"><input type="radio" name="snooze-choice" value="date" .checked=${e.choice === "date"} @change=${() => i("date")}><span class="choice-text"><span>${n.t("snooze.preset_date")}</span></span></label>
        </fieldset>
        ${e.choice === "date" ? D`<div class="field-group"><label for="snooze-date" class="field-label">${n.t("snooze.date_label")}</label>
          <input id="snooze-date" type="date" min=${r.min} max=${r.max} .value=${e.date} aria-invalid=${e.error ? "true" : "false"} aria-describedby=${e.error ? "snooze-error snooze-date-hint" : "snooze-date-hint"}
            @input=${(t) => {
			this._snoozeDraft = {
				...e,
				date: t.target.value,
				error: ""
			};
		}}>
          <span class="small muted" id="snooze-date-hint">${n.t("snooze.date_hint")}</span>
          ${e.error ? D`<span class="error-text small" id="snooze-error" role="alert">${e.error}</span>` : O}</div>` : O}`;
	}
	_activePlants() {
		return this._plants.filter((e) => e.lifecycle_state === "active");
	}
	_openSnoozeAll() {
		this._snoozeDraft = {
			choice: "1",
			date: dp(this._today()).min,
			error: ""
		}, this._openDialog("snooze_all", this.shadowRoot?.querySelector(".panel-appbar ha-dropdown [slot=trigger]") ?? null);
	}
	_saveSnoozeAll() {
		let e = this._snoozeDraft;
		if (!e) return;
		let t = up(e.choice, this._today(), e.date, this._timeZone());
		t ? (this._closeDialog(), this._snoozeMany(t)) : (this._snoozeDraft = {
			...e,
			error: this._l.t("snooze.error_date")
		}, this.updateComplete.then(() => this.shadowRoot?.querySelector("#snooze-date")?.focus()));
	}
	async _snoozeMany(e) {
		if (!this.hass || this._formBusy || this._blocked) return;
		let t = this.hass, n = this._l, r = await this._snoozeWrite(() => z.snoozeMany(t, e));
		if (!r) return;
		let i = r.plants.length, a = Object.fromEntries(r.plants.map((e) => [e.id, e.snoozed_until ?? null])), o = e ? mp(e, this._timeZone()) : null, s = i ? o ? n.tn(i, "snooze.all_done_one", "snooze.all_done_other", { date: hp(n, o, this._today()) }) : n.tn(i, "snooze.all_resumed_one", "snooze.all_resumed_other") : n.t("snooze.all_unchanged");
		this._toast(s, i ? {
			text: n.t("snooze.undo"),
			action: () => void this._restoreSnoozes(r.previous, a)
		} : void 0);
	}
	async _restoreSnoozes(e, t) {
		if (!this.hass || this._formBusy || this._blocked) return;
		let n = this.hass, r = this._l, i = await this._snoozeWrite(() => z.restoreSnoozes(n, e, t));
		if (!i) return;
		let a = i.skipped.length;
		this._toast(a ? i.plants.length ? r.tn(a, "snooze.all_undone_kept_one", "snooze.all_undone_kept_other") : r.t("snooze.all_undo_none") : r.t("snooze.all_undone"));
	}
	async _snoozeWrite(e) {
		this._formBusy = !0, this._error = "";
		let t = this._context;
		this._request++;
		try {
			let t = await e();
			for (let e of t.plants) {
				this._adopt(e);
				let t = this._overview[e.id];
				t && (this._overview = {
					...this._overview,
					[e.id]: {
						...t,
						snoozed_until: e.snoozed_until ?? null
					}
				});
			}
			return t;
		} catch (e) {
			return t !== this._context || !this.isConnected || (this._error = this._friendly(e), e instanceof L && ["integration_not_loaded", "unauthorized"].includes(e.code) && (this._blocked = !0, this._clearImage())), null;
		} finally {
			t === this._context && (this._formBusy = !1), this._refresh(!1);
		}
	}
	_renderSnoozeAllDialog() {
		let e = this._snoozeDraft;
		if (!e) return O;
		let t = this._l, n = this._today(), r = Date.now(), i = this._activePlants(), a = this._plants.length > i.length, o = up(e.choice, n, e.date, this._timeZone()), s = o ? Date.parse(o) : NaN, c = i.filter((e) => {
			let t = pp(e.snoozed_until, r);
			return t !== null && Date.parse(t) >= s;
		}).length, l = i.filter((e) => pp(e.snoozed_until, r) !== null).length, u = this._formBusy || this._blocked, d = [
			c === i.length ? t.t("snooze.all_none") : t.tn(i.length - c, "snooze.all_summary_one", "snooze.all_summary_other"),
			a ? t.t("snooze.all_paused") : "",
			c && c < i.length ? t.tn(c, "snooze.all_kept_one", "snooze.all_kept_other") : ""
		].filter(Boolean).join(" ");
		return D`<dialog class="care-dialog snooze-dialog" aria-labelledby="dialog-title" aria-describedby="snooze-intro" @cancel=${(e) => {
			e.preventDefault(), this._closeDialog();
		}} @focusin=${mc} @close=${(e) => hc(e, () => {
			this._closeDialog();
		})} @keydown=${(e) => this._trapFocus(e)}>
      <h2 id="dialog-title" tabindex="-1">${t.t("snooze.title_all")}</h2>
      <div class="dialog-body">
        <p class="muted" id="snooze-intro">${t.t("snooze.intro")}</p>
        ${this._renderSnoozeChoices(e, n)}
        <p class="snooze-summary" id="snooze-summary" aria-live="polite">${d}</p>
        ${l ? D`<p class="small muted" id="snooze-resume-hint">${t.tn(l, "snooze.resume_all_hint_one", "snooze.resume_all_hint_other")}</p>` : O}
        <div class="actions dialog-actions">
          ${l ? D`<button type="button" ?disabled=${u} aria-describedby="snooze-resume-hint" @click=${() => {
			this._closeDialog(), this._snoozeMany(null);
		}}>${t.t("snooze.resume_all")}</button>` : O}<span class="spacer"></span>
          <button type="button" @click=${() => this._closeDialog()}>${t.t("common.cancel")}</button>
          <button type="button" class="primary" ?disabled=${u || o !== null && c === i.length} aria-describedby="snooze-summary" @click=${() => this._saveSnoozeAll()}>${t.t("snooze.confirm")}</button></div>
      </div></dialog>`;
	}
	_toggleMonitoring(e) {
		if (!this.hass) return;
		let t = this.hass;
		this._mutate(() => e.lifecycle_state === "active" ? z.disable(t, e.id, e.revision) : z.reenable(t, e.id, e.revision));
	}
	_expander(e, t, n, r, i) {
		return md({
			key: e,
			icon: t,
			header: n,
			secondary: r,
			content: i,
			open: this._expanded.has(e),
			rendered: this._opened.has(e),
			native: Y("ha-expansion-panel"),
			toggle: (t) => this._setExpanded(e, t),
			willOpen: () => {
				this._opened = /* @__PURE__ */ new Set([...this._opened, e]);
			}
		});
	}
	async _saveRoleSources(e, t) {
		if (!this.hass || !this._sourceEdits || this._formBusy || this._blocked || this._conflict) return;
		if (this._registryError) {
			this._sourceError = this._l.t("error.sources_reconnect");
			return;
		}
		let n = Sa(this._sourceEdits, this._l) ?? (wa(this._sourceEdits) ? this._l.t("validation.main_sensor") : null);
		if (n) {
			this._sourceError = n;
			return;
		}
		this._sourceError = "";
		let r = this.hass, i = Ta(this._sourceEdits, this._entities), a = ba(t, e);
		await this._mutate(async () => {
			let n = t.revision, o = t;
			return a && JSON.stringify(a.sources) === JSON.stringify(i.sources) || (o = await z.setRoleSources(r, t.id, n, e, i.sources), n = o.revision), a && ba(o, e)?.primary_entity_id === i.primary_entity_id || (o = await z.setRolePrimary(r, t.id, n, e, i.primary_entity_id), n = o.revision), a && a.aggregation === i.aggregation || (o = await z.setRoleAggregation(r, t.id, n, e, i.aggregation), n = o.revision), a && a.stale_after_seconds === i.stale_after_seconds || (o = await z.setRoleStaleAfter(r, t.id, n, e, i.stale_after_seconds), n = o.revision), o;
		}, !1, void 0, !1, () => this._l.t("sensors.saved", { role: F(this._l, e) })), this._error || (this._sourceRole = null, this._sourceEdits = null, this._sourceBaseline = null, this._pendingSourceSwitch = null);
	}
	_openWinterEditor(e) {
		this._dialog && this._closeDialog(), this._winterDraft = mu(e), this._winterBase = this._winterDraft, this._winterStored = uu(e), this._winterChanged = !1, this._openDialog("winter");
	}
	_absorbWinterChange(e) {
		let t = this._winterDraft, n = this._winterBase;
		if (!t || !n) return;
		let r = uu(e);
		if (gu(r, this._winterStored)) return;
		let i = mu(e);
		this._winterDraft = hu(t, n, i), this._winterBase = i, this._winterStored = r, this._winterChanged = !0;
	}
	_editWinter(e, t) {
		let n = this._winterDraft;
		n && (this._winterDraft = {
			...n,
			[e]: {
				...n[e],
				...t
			}
		});
	}
	_changePlacement() {
		this._dialog && this._closeDialog(), this._winterOpen = !1, this._goTo("settings", "[data-section=\"more_details\"] select", "more_details");
	}
	_setRestFromWinter(e) {
		this._dialog && this._closeDialog(), this._openRestEditor(e);
	}
	async _writeWinter(e, t, n) {
		let r = this.hass;
		if (!r || this._formBusy || this._blocked) return null;
		let i = this._context;
		this._formBusy = !0, this._error = "", this._request++;
		let a = (t) => z.setWinterThresholds(r, e, t, n);
		try {
			let n = this._plantById(e);
			if (!n) throw new L("not_found", "Plant not found.");
			if (!gu(uu(n), t)) return "changed";
			let r;
			try {
				r = await a(n.revision);
			} catch (t) {
				if (!(t instanceof L && t.code === "revision_conflict")) throw t;
				await this._refresh(!1);
				let o = this._plantById(e);
				if (!o) throw t;
				if (!Kl(n, o)) return i === this._context ? "changed" : null;
				r = await a(o.revision);
			}
			return i === this._context ? (this._formBusy = !1, this._adopt(r), this._base?.id === r.id && !this._conflict && Kl(this._base, r, ["winter_thresholds"]) && this._rebaseEdits(this._base, r), r) : null;
		} catch (e) {
			return i === this._context && (this._error = this._friendly(e)), null;
		} finally {
			i === this._context && (this._formBusy = !1, this._refresh(!1));
		}
	}
	async _saveWinter(e) {
		let t = this._plantById(e), n = this._winterDraft, r = this._l;
		if (!t || !n) return;
		let { thresholds: i, errors: a } = xu(t, n, r);
		if (Object.keys(a).length) return;
		let o = await this._writeWinter(e, this._winterStored, i);
		o && o !== "changed" && (this._closeDialog(), this._toast(r.t(i === null ? "winter.removed" : "winter.saved")));
	}
	async _removeWinter(e) {
		let t = this._plantById(e), n = this._l, r = t ? uu(t) : null;
		if (this._closeDialog(), !r) return;
		let i = await this._writeWinter(e, r, null);
		i && i !== "changed" && this._toast(n.t("winter.removed"), {
			text: n.t("winter.undo"),
			action: () => void this._writeWinter(e, null, r).then((e) => {
				this._toast(n.t(e && e !== "changed" ? "winter.restored" : "winter.undo_failed"));
			})
		});
	}
	_renderWinterLine(e) {
		if (!e.changed) return D`<li class="same">${this._l.t("winter.same_summary", { check: e.check })}</li>`;
		let t = Nu(this._l, e);
		return D`<li>${t.before}<strong>${e.check}</strong>${t.after}</li>`;
	}
	_renderWinterNever(e) {
		let t = this._l;
		return D`<div class="winter-never" role="note"><p>${t.t("winter.never")}</p>
      <div class="row"><button type="button" class="btn text sm" @click=${() => this._setRestFromWinter(e)}>${t.t("care_plan.rest_set")}</button>
        <button type="button" class="btn text sm" @click=${() => this._changePlacement()}>${t.t("winter.change_placement")}</button></div></div>`;
	}
	_renderWinterCard(e) {
		if (!uu(e)) return O;
		let t = this._l, n = this._overview[e.id], r = this._formBusy || this._blocked || !!this._conflict, i = this._today(), a = n?.winter ? n.winter.active : zu(e, i) !== null, o = Iu(t, e), s = e.lifecycle_state === "disabled" ? t.t("winter.paused") : !a && e.rest_period ? Ru(t, e, i) : null;
		return D`<section class="sp-card winter-card" aria-labelledby="winter-heading"><div class="card-h"><h3 id="winter-heading"><ha-icon aria-hidden="true" icon="mdi:snowflake"></ha-icon>${t.t("winter.title")}${a ? D`<span class="winter-badge">${t.t("winter.active_now")}</span>` : O}</h3></div>
      <div class="card-b">${o ? D`<p class="small muted">${o}${s ? D` ${s}` : O}</p>` : this._renderWinterNever(e)}
        <ul class="winter-lines">${Mu(t, e).map((e) => this._renderWinterLine(e))}</ul>
        <div class="row"><span class="spacer"></span><button type="button" class="btn danger sm" ?disabled=${r} @click=${() => this._openDialog("winter_remove")}>${t.t("winter.remove")}</button>
          <button type="button" class="btn filled sm" ?disabled=${r} @click=${() => this._openWinterEditor(e)}>${t.t("winter.edit")}</button></div></div></section>`;
	}
	_renderWinterBox(e, t) {
		let n = this._l;
		return D`<div class="winter-box" id="winter-box"><p>${Vu(n, e, t, this._today())}</p>
      <ul>${Mu(n, e).filter((e) => e.changed).map((e) => this._renderWinterLine(e))}</ul>
      <button type="button" class="btn text sm" ?disabled=${this._formBusy || this._blocked || !!this._conflict} @click=${() => this._openWinterEditor(e)}>${n.t("winter.edit")}</button></div>`;
	}
	_renderWinterDialog(e) {
		let t = this._plantById(e), n = this._winterDraft;
		if (!t || !n) return O;
		let r = this._l, i = this._formBusy || this._blocked || !!this._conflict, a = Iu(r, t), { thresholds: o, errors: s, invalid: c } = xu(t, n, r), l = o === null && !uu(t), u = fu(t);
		return D`<dialog class="care-dialog winter-dialog" aria-labelledby="dialog-title" aria-describedby="winter-intro" @cancel=${(e) => {
			e.preventDefault(), this._formBusy || this._closeDialog();
		}} @focusin=${mc} @close=${(e) => hc(e, () => {
			this._formBusy || this._closeDialog();
		})} @keydown=${(e) => this._trapFocus(e)}>
      <h2 id="dialog-title" tabindex="-1">${r.t("winter.editor_title", { name: t.name })}</h2>
      <div class="dialog-body">
        <p class="muted" id="winter-intro">${r.t("winter.editor_intro")}</p>
        ${a ? D`<p class="winter-when">${r.t("winter.editor_when", { when: a })}</p>` : this._renderWinterNever(t)}
        ${u.map((e) => this._renderWinterGroup(t, e, n[e] ?? {}, s[e], c[e] ?? []))}
        ${this._winterChanged && !this._conflict ? D`<p class="notice" role="status">${r.t("winter.changed_elsewhere")}</p>` : O}
        ${this._conflict ? D`<p class="error" role="alert">${r.t("winter.conflict")}</p>` : O}
        ${this._error ? D`<p class="error" role="alert">${this._error}</p>` : O}
        <div class="actions dialog-actions"><span class="spacer"></span>
          <button type="button" @click=${() => this._closeDialog()}>${r.t("common.cancel")}</button>
          <button type="button" class="primary" ?disabled=${i || l || Object.keys(s).length > 0} @click=${() => void this._saveWinter(t.id)}>${r.t("winter.save")}</button></div>
      </div></dialog>`;
	}
	_renderWinterGroup(t, i, a, o, s) {
		let c = this._l, l = ou[i], u = pu(t, i), d = Du(c, t, i, a, u), f = i === "temperature" || i === "soil_temperature" ? Ou(c, t, i, a, u) : null, p = `winter-${i}-error`;
		return D`<fieldset class="winter-group"><legend><ha-icon aria-hidden="true" .icon=${P[i].icon}></ha-icon>${F(c, i)}</legend>
      <div class="winter-fields">${l.fields.map((t) => {
			let d = Su(c, i, t.key, a[t.key], u), m = f !== null && t.key === "cold_threshold_celsius", h = `winter-${i}-${t.key}-hint`, g = !!o && s.includes(t.key);
			return D`<div class="winter-field"><label>${c.t(t.label)}<span class="field-suffix"><input type="number" step=${l.step} inputmode="decimal" class=${m ? "warn" : d.changed ? "changed" : ""}
            .value=${n(c, a[t.key] ?? "", l.unit)} aria-invalid=${g ? "true" : "false"} aria-describedby=${g ? `${h} ${p}` : h}
            @input=${(e) => this._editWinter(i, { [t.key]: r(c, e.target.value, l.unit, this._winterBase?.[i]?.[t.key]) })}><span>${e(c, l.unit)}</span></span></label>
          <small id=${h} class=${m ? "warn" : ""}>${m ? f : d.text}${i === "illuminance" ? D` · ${c.t("winter.light_off_hint")}` : O}</small></div>`;
		})}</div>
      ${o ? D`<p class="error-text small" id=${p} role="alert">${o}</p>` : O}
      ${d ? D`<div class="winter-suggestion"><ha-icon aria-hidden="true" icon="mdi:snowflake"></ha-icon><span>${d.text}</span>
        <button type="button" class="btn text sm" @click=${() => this._editWinter(i, d.apply)}>${c.t("winter.use")}</button></div>` : O}
    </fieldset>`;
	}
	_renderWinterRemoveDialog(e) {
		let t = this._plantById(e);
		if (!t) return O;
		let n = this._l, r = this._formBusy || this._blocked || !!this._conflict;
		return D`<dialog class="care-dialog winter-remove-dialog" aria-labelledby="dialog-title" aria-describedby="winter-remove-body" @cancel=${(e) => {
			e.preventDefault(), this._closeDialog();
		}} @focusin=${mc} @close=${(e) => hc(e, () => {
			this._closeDialog();
		})} @keydown=${(e) => this._trapFocus(e)}>
      <h2 id="dialog-title" tabindex="-1">${n.t("winter.remove_title")}</h2>
      <div class="dialog-body"><p id="winter-remove-body">${n.t("winter.remove_body", { name: t.name })}</p>
        <div class="actions dialog-actions"><span class="spacer"></span>
          <button type="button" @click=${() => this._closeDialog()}>${n.t("common.cancel")}</button>
          <button type="button" class="primary" ?disabled=${r} @click=${() => void this._removeWinter(t.id)}>${n.t("winter.remove")}</button></div>
      </div></dialog>`;
	}
	_renderHeader(e) {
		let t = this._l, n = this._overview[e.id], r = da(e, this._devices)?.area_id, i = e.species?.snapshot.latin_name ?? e.species?.snapshot.common_name ?? null, a = n ? Cn(t, n) : null, o = gp(t, e.snoozed_until, this._today(), this._timeZone()), s = this._formBusy || this._blocked || !!this._conflict, c = Bu(t, e, n?.winter);
		return D`<div class="sp-card header-card">
      <div class="hero">
        <sp-plant-photo size="large" .photoId=${e.image?.id ?? null} .photo=${this._imageFor === e.image?.id ? this._image : null} .thumbhash=${e.image ? this._photoMeta[e.image.id]?.thumbhash ?? null : null} .name=${e.name} .l=${t} @photo-error=${() => {
			this._imageError = t.t("photo.decode_failed");
		}}></sp-plant-photo>
        <div class="hero-text">
          <h2 class="hero-name">${e.name}</h2>
          <div class="hero-meta">${r ? D`<span><ha-icon aria-hidden="true" icon="mdi:texture-box"></ha-icon>${this._areaName(r)}</span>` : O}
            <span><ha-icon aria-hidden="true" icon="mdi:leaf"></ha-icon>${i ? D`<i>${i}</i>` : t.t("detail.no_species")}</span></div>
          ${n && a || o || c ? D`<div class="hero-status">${n && a ? D`<sp-status-chip .status=${n.status} .label=${a.label} .more=${a.more} .l=${t}></sp-status-chip>` : O}
            ${o ? D`<span class="snooze"><sp-snooze-chip .label=${o}></sp-snooze-chip><button type="button" class="btn text sm" ?disabled=${s} aria-label=${t.t("snooze.resume_label", { name: e.name })} @click=${() => this._resumeSnooze(e.id)}>${t.t("snooze.resume")}</button></span>` : O}
            ${c ? D`<button type="button" class="winter-chip" aria-expanded=${this._winterOpen ? "true" : "false"} aria-controls="winter-box" @click=${() => {
			this._winterOpen = !this._winterOpen;
		}}><ha-icon aria-hidden="true" icon="mdi:snowflake"></ha-icon><span>${c}</span><ha-icon class="caret" aria-hidden="true" .icon=${this._winterOpen ? "mdi:menu-up" : "mdi:menu-down"}></ha-icon></button>` : O}
            ${n ? D`<span class="reason">${id(t, n, void 0, xp(t, n, this._timeZone()))}${Wu(e, n) ? D` · ${t.t("winter.hint_storage")} <button type="button" class="btn text sm" ?disabled=${s} @click=${() => this._openWinterEditor(e)}>${t.t("winter.add")}</button>` : O}</span>` : O}</div>` : O}
          ${c && this._winterOpen && n?.winter ? this._renderWinterBox(e, n.winter) : O}
          ${this._renderCareChips(e, n)}
        </div>
        <div class="hero-actions">
          <div class="hero-buttons">
            <button type="button" class="btn filled" ?disabled=${this._blocked || this._watering.has(e.id) || !!this._conflict} @click=${() => void this._logWatering(e.id)}><ha-icon aria-hidden="true" icon="mdi:water"></ha-icon>${t.t("card.log_watering")}</button>
            <button type="button" class="btn outline" @click=${() => this._openCareForm()}><ha-icon aria-hidden="true" icon="mdi:note-edit-outline"></ha-icon>${t.t("detail.log_care")}</button>
          </div>
          <ha-dropdown class="plant-menu" @wa-select=${(t) => this._handlePlantAction(e, t.detail.item.value)}>
            <button slot="trigger" type="button" class="icon-btn" aria-label=${t.t("detail.plant_menu", { name: e.name })}><ha-icon aria-hidden="true" icon="mdi:dots-vertical"></ha-icon></button>
            <ha-dropdown-item value="snooze" ?disabled=${s || e.lifecycle_state !== "active"}>${pp(e.snoozed_until) ? t.t("snooze.menu_change") : t.t("snooze.menu")}<ha-icon slot="icon" icon="mdi:alarm-snooze"></ha-icon></ha-dropdown-item>
            <wa-divider role="separator"></wa-divider>
            <ha-dropdown-item value="open-device" ?disabled=${!da(e, this._devices)}>${t.t("detail.menu_open_device")}<ha-icon slot="icon" icon="mdi:open-in-new"></ha-icon></ha-dropdown-item>
            <ha-dropdown-item value="download-diagnostics">${t.t("detail.menu_download")}<ha-icon slot="icon" icon="mdi:download"></ha-icon></ha-dropdown-item>
            <wa-divider role="separator"></wa-divider>
            <ha-dropdown-item value="toggle-monitoring" ?disabled=${s}>${e.lifecycle_state === "active" ? t.t("manage.pause") : t.t("manage.resume")}<ha-icon slot="icon" .icon=${e.lifecycle_state === "active" ? "mdi:pause-circle-outline" : "mdi:play-circle-outline"}></ha-icon></ha-dropdown-item>
            <ha-dropdown-item value="retire-plant" ?disabled=${s}>${t.t("manage.retire_menu")}<ha-icon slot="icon" icon="mdi:archive-outline"></ha-icon></ha-dropdown-item>
            <ha-dropdown-item value="delete-plant" ?disabled=${s}>${t.t("manage.delete")}<ha-icon slot="icon" icon="mdi:delete-outline"></ha-icon></ha-dropdown-item>
          </ha-dropdown>
        </div>
      </div>
      ${ad(t, n)}
    </div>`;
	}
	_renderCareChips(e, t) {
		let n = this._l, r = Yl(t);
		if (!r.length) return O;
		let i = this._today(), a = r.slice(0, 2).map((t) => {
			let r = e.care_tasks?.find((e) => e.id === t.task_id), a = r ? ml(n, t, r.schedule, i, {
				lastDoneAt: r.last_done_at,
				timeZone: this._timeZone()
			}) : null;
			return D`<li class="cchip tone-${a?.tone ?? "care"}"><ha-icon aria-hidden="true" .icon=${a?.icon ?? "mdi:calendar-clock"}></ha-icon><span>${Jl(n, t)}${a?.tone === "overdue" ? D`<span class="sr-only"> (${a.text})</span>` : O}</span></li>`;
		});
		return D`<ul class="care-chips" aria-label=${n.t("care_plan.due_chips_label")}>${a}${r.length > 2 ? D`<li class="cchip tone-later"><span aria-hidden="true">+${n.number(r.length - 2)}</span><span class="sr-only">${n.t("care_plan.more_due", { count: r.length - 2 })}</span></li>` : O}</ul>`;
	}
	_renderTabs() {
		let e = this._l;
		return Y("ha-tab-group") ? D`<ha-tab-group class="tabs" @wa-tab-show=${(e) => this._selectSection(e.detail.name)}>
        ${Gu.map((t) => D`<ha-tab-group-tab slot="nav" .panel=${t} .active=${this._detailSection === t}>${e.t(Ku[t])}</ha-tab-group-tab>`)}</ha-tab-group>` : D`<div class="tablist" role="tablist" aria-label=${e.t("detail.sections_label")} @keydown=${(e) => {
			let t = Gu.indexOf(this._detailSection), n = e.key === "ArrowRight" ? (t + 1) % Gu.length : e.key === "ArrowLeft" ? (t + Gu.length - 1) % Gu.length : e.key === "Home" ? 0 : e.key === "End" ? Gu.length - 1 : -1;
			n < 0 || (e.preventDefault(), this._selectSection(Gu[n]), this.updateComplete.then(() => this.shadowRoot?.querySelector(`#tab-${Gu[n]}`)?.focus()));
		}}>${Gu.map((t) => {
			let n = this._detailSection === t;
			return D`<button type="button" role="tab" id=${`tab-${t}`} aria-controls="detail-panel" aria-selected=${n ? "true" : "false"} tabindex=${n ? "0" : "-1"} @click=${() => this._selectSection(t)}>${e.t(Ku[t])}</button>`;
		})}</div>`;
	}
	_renderOverviewTab(e) {
		let t = this._l, n = this._overview[e.id], r = ed(n), i = this._careHistory, a = i?.events.slice(0, 3) ?? [], o = da(e, this._devices), s = !e.placement || !e.acquired_at || !e.category || !e.tags.length, c = e.species?.snapshot, l = c ? ca(c, t.language) : null;
		return D`<div class="cols">
      <div class="stack">
        <section class="sp-card" aria-labelledby="readings-heading"><div class="card-h"><h3 id="readings-heading">${t.t("readings.heading")}</h3>
          ${r.length ? D`<button type="button" class="btn text sm" @click=${() => this._openSection("sensors")}>${t.t("readings.manage")}</button>` : O}</div>
          ${r.length ? D`<ul class="list">${r.map(([e, r]) => od(t, e, r, this._states, void 0, xp(t, n, this._timeZone())))}</ul>` : !n && this._overviewError ? D`<p class="card-b muted">${t.t("readings.unavailable")}</p>` : D`<div class="card-b"><div class="empty-box"><span>${n?.status === "paused" ? t.t("detail.reason_paused") : t.t("readings.empty")}</span><button type="button" class="btn tonal sm" @click=${() => this._openSection("sensors")}>${t.t("readings.assign")}</button></div></div>`}
        </section>
        ${this._renderHistory(e)}
        <section class="sp-card" aria-labelledby="recent-heading"><div class="card-h"><h3 id="recent-heading">${t.t("recent.heading")}</h3>
          ${i?.events.length ? D`<button type="button" class="btn text sm" @click=${() => this._openSection("care")}>${t.t("recent.show_all")}</button>` : O}</div>
          <div class="care-content">${i ? a.length ? D`<ul class="list">${a.map((n) => D`<li class="li"><span class="ic tonal" aria-hidden="true"><ha-icon .icon=${Ju[n.kind]}></ha-icon></span>
            <span class="li-main"><span class="li-title">${t.t(`care_done.${n.kind}`)}</span><span class="li-sub">${t.date(n.local_date)}</span></span>${ec(this._thumbOptions(e, n))}</li>`)}</ul>` : D`<div class="card-b"><div class="empty-box"><span>${t.t("care.empty")}</span><button type="button" class="btn tonal sm" data-care-open="recent" @click=${() => this._openCareForm()}>${t.t("detail.log_care")}</button></div></div>` : this._renderCareMissing(e.id)}</div>
        </section>
      </div>
      <div class="stack">
        <section class="sp-card" aria-labelledby="about-heading"><div class="card-h"><h3 id="about-heading">${t.t("about.heading")}</h3>
          <button type="button" class="icon-btn" aria-label=${t.t("about.edit")} @click=${() => this._openSection("settings")}><ha-icon aria-hidden="true" icon="mdi:pencil-outline"></ha-icon></button></div>
          <div class="card-b"><dl class="kv about">
            <dt>${t.t("about.species")}</dt><dd>${c ? D`${c.latin_name ? D`<i>${c.latin_name}</i>` : O}${l && l !== c.latin_name ? D`${c.latin_name ? " · " : ""}${l}` : O}
              <div class="small muted">${c.source_status === "provider" ? t.t("about.species_provider", { provider: c.provider === "openplantbook" ? "OpenPlantBook" : c.provider }) : t.t("about.species_manual")}</div>` : D`<button type="button" class="btn text sm" @click=${() => this._openSetting("species")}>${t.t("about.add_species")}</button>`}</dd>
            <dt>${t.t("about.area")}</dt><dd>${o?.area_id ? this._areaName(o.area_id) : t.t("area.none")}</dd>
            ${e.placement ? D`<dt>${t.t("about.placement")}</dt><dd>${((e) => e.charAt(0).toLocaleUpperCase() + e.slice(1))(Ma(t, e.placement.mode))}</dd>` : O}
            ${e.acquired_at ? D`<dt>${t.t("about.since")}</dt><dd>${t.date(e.acquired_at.slice(0, 10))}</dd>` : O}
            ${e.category ? D`<dt>${t.t("about.category")}</dt><dd>${e.category}</dd>` : O}
            ${e.tags.length ? D`<dt>${t.t("about.tags")}</dt><dd>${e.tags.map((e) => D`<span class="tag">${e}</span>`)}</dd>` : O}
          </dl>
          ${s ? D`<button type="button" class="btn text sm" @click=${() => this._openSection("settings")}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${t.t("about.add_details")}</button>` : O}</div></section>
        ${this._renderAutomations(o)}
      </div></div>`;
	}
	_renderAutomations(e) {
		let t = this._l, n = fm(this._related, this._relatedAllPlants, this._states, t.language), r = e ? `/config/automation/edit/new?add_automation_element=trigger&target_device_id=${encodeURIComponent(e.id)}` : "", i = e ? `/config/devices/device/${encodeURIComponent(e.id)}` : "", a = e ? D`<div class="row"><a class="btn outline sm" href=${i} @click=${(e) => this._internalLink(e, i)}><ha-icon aria-hidden="true" icon="mdi:devices"></ha-icon>${t.t("automations.open_device")}</a>
      <a class="btn outline sm" href=${r} @click=${(e) => this._internalLink(e, r)}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${t.t("automations.create")}</a></div>` : O, o = n.plant.length > 0 || n.allPlants.length > 0, s = e ? D`<div class="row"><button type="button" class="btn text sm" @click=${(e) => this._openNotifications(e.currentTarget)}><ha-icon aria-hidden="true" icon="mdi:bell-outline"></ha-icon>${t.t("automations.notifications")}</button></div>` : O;
		return D`<section class="sp-card" aria-labelledby="automations-heading"><div class="card-h"><h3 id="automations-heading">${t.t("automations.heading")}</h3></div>
      ${o ? D`${this._renderAutomationGroup("plant", n.plant)}${this._renderAutomationGroup("allPlants", n.allPlants)}
        <div class="card-b rel-foot">${a}${s}</div>` : D`<div class="card-b"><p class="small muted">${t.t("automations.body")}</p>${a}${s}</div>`}</section>`;
	}
	_renderAutomationGroup(e, t) {
		if (!t.length) return O;
		let n = this._l, { shown: r, more: i } = pm(t, this._relatedExpanded.has(e)), a = e === "plant" ? "automations-plant" : "automations-all-plants";
		return D`${e === "allPlants" ? D`<h4 class="rel-group" id="automations-all-plants-heading">${n.t("automations.all_plants")}</h4>` : O}
      <ul class="list rel" id=${a} tabindex="-1" aria-labelledby=${e === "plant" ? "automations-heading" : "automations-all-plants-heading"}>${r.map((e) => this._renderAutomationRow(e))}</ul>
      ${i ? D`<div class="rel-more"><button type="button" class="btn text sm" @click=${() => this._showAllAutomations(e, a)}>${n.t("automations.show_all", { count: t.length })}</button></div>` : O}`;
	}
	_renderAutomationRow(e) {
		let t = this._l, n = e.editPath, r = (this._notifications ?? []).some((t) => t.entityId === e.entityId), i = e.status === "on" ? "tonal" : e.status === "unavailable" ? "tone-bad" : "", a = e.status === "off" ? D`<span class="cchip tone-later">${t.t("automations.off")}</span>` : e.status === "unavailable" ? D`<span class="cchip tone-overdue"><ha-icon aria-hidden="true" icon="mdi:alert-circle-outline"></ha-icon>${t.t("automations.unavailable")}</span>` : O, o = D`<span class="ic ${i}" aria-hidden="true"><ha-icon icon=${r ? "mdi:bell-outline" : "mdi:robot"}></ha-icon></span>
      <span class="li-main"><span class="li-title">${e.name}</span><span class="li-sub">${r ? D`<span class="rel-kind">${t.t("automations.notification")}</span> · ` : O}${mm(t, e)}</span></span>
      <span class="rel-end">${a}${n ? D`<ha-icon aria-hidden="true" icon="mdi:chevron-right"></ha-icon>` : O}</span>`;
		return D`<li>${n ? D`<a class="li" href=${n} @click=${(e) => this._internalLink(e, n)}>${o}</a>` : D`<div class="li">${o}</div>`}</li>`;
	}
	_showAllAutomations(e, t) {
		let n = new Set(this._relatedExpanded);
		n.add(e), this._relatedExpanded = n, this.updateComplete.then(() => {
			let e = this.shadowRoot?.querySelector(`#${t}`);
			(e?.querySelector("li:nth-child(n+6) a") ?? e)?.focus();
		});
	}
	_openSetting(e) {
		let t = new Set(this._settingsOpen);
		t.add(e), this._settingsOpen = t, this._goTo("settings", `#setting-${e}-editor input, #setting-${e}-editor select, #setting-${e}-editor ha-area-picker`);
	}
	_closeSetting(e) {
		let t = new Set(this._settingsOpen);
		t.delete(e), this._settingsOpen = t;
	}
	_settingRow(e, t, n, r, i, a = !1) {
		let o = this._l, s = a || this._settingsOpen.has(e);
		return D`<div class="setrow"><div><div class="setrow-h" id=${`setting-${e}`}>${t}</div><div class="setrow-d">${n}</div></div>
      <button type="button" class="btn text sm" aria-expanded=${s ? "true" : "false"} aria-controls=${`setting-${e}-editor`} ?disabled=${a} @click=${() => s ? this._closeSetting(e) : this._openSetting(e)}>${s ? o.t("settings.close") : r}</button>
      ${s ? D`<div class="setrow-editor" id=${`setting-${e}-editor`}>${i()}</div>` : O}</div>`;
	}
	_renderSettingsTab(e) {
		let t = this._l, n = this._edits, r = U(e), i = this._formBusy || this._blocked || !!this._conflict, a = da(e, this._devices), o = e.species?.snapshot, s = o ? o.latin_name ?? o.common_name ?? t.t("snapshot.species") : "", c = o ? D`<i>${s}</i> · ${o.source_status === "provider" ? t.t("settings.species_provider", {
			provider: o.provider === "openplantbook" ? "OpenPlantBook" : o.provider,
			date: t.date(o.fetched_at.slice(0, 10))
		}) : t.t("about.species_manual")}` : t.t("settings.species_none"), l = Y("ha-area-picker") && this.hass ? D`<ha-area-picker .hass=${this.hass} .label=${t.t("area.label")} .value=${n.area || void 0} .noAdd=${!0} .disabled=${i || !!this._registryError || this._areaReview} @value-changed=${(e) => this._edit({ area: e.detail.value ?? "" })}></ha-area-picker>` : D`<fieldset ?disabled=${i || !!this._registryError || this._areaReview}>${La(t, n.area, this._areas, (e) => this._edit({ area: e }))}</fieldset>`, u = this._defaults(e), d = r ? H.some((e) => r.threshold_defaults[e].source === "provider") : !1, f = r ? H.some((e) => r.threshold_overrides[e] !== null) : !1, p = d && !f ? t.t("targets.from_species") : "", m = this._targetsChecked && n.moisture ? sa(n.moisture.threshold_overrides, u, t) : {}, h = this._targetsChecked && n.moisture && !Object.keys(m).length ? oa(n.moisture, u, t) : null, g = {
			min: "targets.needs_water",
			target: "targets.ideal",
			max: "targets.too_wet"
		}, _ = e.lifecycle_state === "active";
		return D`<section class="sp-card" aria-labelledby="plant-settings-heading"><div class="card-h"><h3 id="plant-settings-heading">${t.t("settings.plant_heading")}</h3></div>
        ${this._settingRow("name", t.t("settings.name"), e.name, t.t("settings.rename"), () => D`<fieldset ?disabled=${i}>${Aa(t.t("detail.name"), n.name, (e) => this._edit({ name: e }))}
          <div class="actions"><button type="button" @click=${() => {
			this._edit({ name: e.name }), this._closeSetting("name");
		}}>${t.t("common.cancel")}</button>${this._saveButton("identity", t.t("settings.save_name"))}</div></fieldset>`)}
        ${this._settingRow("area", t.t("settings.area"), this._areaName(a?.area_id ?? ""), t.t("settings.change_area"), () => D`
          ${this._areaReview ? D`<p class="notice">${t.t("detail.area_review")}</p><div class="row"><button type="button" @click=${() => this._areaReview = !1}>${t.t("detail.area_reviewed")}</button><button type="button" @click=${() => {
			this._edit({ area: this._baseArea }), this._areaReview = !1;
		}}>${t.t("detail.area_use_current")}</button></div>` : O}
          ${l}<div class="actions"><button type="button" ?disabled=${i} @click=${() => {
			this._edit({ area: this._baseArea }), this._closeSetting("area");
		}}>${t.t("common.cancel")}</button><button type="button" class="primary" ?disabled=${i || !!this._registryError || this._areaReview} @click=${() => void this._save("area")}>${t.t("detail.save_area")}</button></div>`, this._areaReview)}
        ${this._renderPhotoRow(e)}
        ${this._settingRow("species", t.t("settings.species"), c, o ? t.t("settings.change_species") : t.t("settings.find_species"), () => D`
          ${e.species ? Ka(t, e.species.snapshot, void 0, e) : O}<fieldset ?disabled=${i}>
          ${e.species?.snapshot.provider_ref ? D`<button type="button" @click=${() => void this._previewSpecies()}>${t.t("species.preview_refresh")}</button>` : O}
          ${ja(t, t.t("species.provider"), this._provider, [{
			value: "manual",
			label: t.t("species.manual")
		}, ...this._capabilities?.providers.filter((e) => e.available && e.search_supported).map((e) => ({
			value: e.provider,
			label: e.provider === "openplantbook" ? "OpenPlantBook" : e.provider
		})) ?? []], (e) => {
			this._providerRequest++, this._provider = e, this._preview = null, this._results = [];
		})}
          ${this._provider === "manual" ? D`${Aa(t.t("species.common_name"), n.common, (e) => this._edit({ common: e }))}${Aa(t.t("species.scientific_name"), n.latin, (e) => this._edit({ latin: e }))}<p class="small muted">${t.t("species.manual_hint")}</p><div class="actions">${this._saveButton("species", t.t("species.save_manual"))}</div>` : D`${Aa(t.t("species.search"), this._query, (e) => {
			this._query = e, this._providerRequest++, this._results = [], this._preview = null;
		}, "text", 100)}<div class="actions"><button type="button" @click=${() => void this._searchSpecies()}>${t.t("species.search")}</button></div><ul class="result-list">${this._results.map((e) => D`<li><button type="button" @click=${() => void this._previewSpecies(e)}>${e.common_name ?? e.latin_name} · ${e.latin_name}</button><small>${e.attribution}</small></li>`)}</ul><button type="button" @click=${() => {
			this._provider = "manual", this._providerRequest++, this._preview = null;
		}}>${t.t("common.continue_manually")}</button>`}</fieldset>`)}
      </section>
      <section class="sp-card" aria-labelledby="targets-heading"><div class="card-h"><h3 id="targets-heading">${t.t("targets.heading")}</h3></div>
        <div class="card-b">${r && n.moisture ? D`${p ? D`<p class="small muted">${p}</p>` : O}
          <fieldset ?disabled=${i}><div class="thr">${H.map((e) => {
			let r = n.moisture.threshold_overrides[e], i = m[e];
			return D`<div><label>${t.t(g[e])}<span class="field-suffix"><input type="number" min="1" max="99" step="1" inputmode="numeric" aria-label=${t.t(g[e])} .value=${r === null ? "" : String(r)} placeholder=${String(u[e])} aria-invalid=${i ? "true" : "false"} aria-describedby=${i ? `target-${e}-error target-${e}-hint` : `target-${e}-hint`}
              @input=${(t) => {
				let r = t.target.value;
				this._edit({ moisture: {
					...n.moisture,
					threshold_overrides: {
						...n.moisture.threshold_overrides,
						[e]: r.trim() === "" ? null : Number(r)
					}
				} });
			}}><span aria-hidden="true">%</span></span></label>
              ${i ? D`<small class="error-text" id=${`target-${e}-error`}>${i}</small>` : O}<small id=${`target-${e}-hint`}>${r === null ? t.t("targets.default_hint", { value: t.percent(u[e]) }) : t.t("targets.custom_hint", { value: t.percent(u[e]) })}</small></div>`;
		})}</div>
          ${h ? D`<p class="error" role="alert">${t.t("targets.error_sensors", { error: h })}</p>` : O}
          <div class="row"><button type="button" class="btn text sm" @click=${() => this._edit({ moisture: {
			...n.moisture,
			threshold_overrides: {
				min: null,
				target: null,
				max: null
			}
		} })}>${t.t("targets.reset")}</button><span class="spacer"></span>
            <button type="button" class="btn filled sm" @click=${() => void this._saveTargets(e)}>${t.t("targets.save")}</button></div></fieldset>` : D`<p class="error" role="alert">${t.t("moisture.incompatible")}</p>`}</div></section>
      ${this._renderWinterCard(e)}
      ${this._expander("other_targets", "mdi:tune-variant", t.t("other_targets.heading"), t.t("other_targets.secondary"), () => this._renderOtherTargets(e))}
      ${this._expander("more_details", "mdi:tag-outline", t.t("more_details.heading"), t.t("more_details.secondary"), () => D`
        <fieldset ?disabled=${i}>${Ra(t, n.placement, (e) => this._edit({ placement: e }))}
          ${za(t, n.wateringDetection, n.placement, (e) => this._edit({ wateringDetection: e }))}
          <label>${t.t("detail.acquired")}<input type="date" .value=${n.acquired.slice(0, 10)} @input=${(e) => this._edit({ acquired: e.target.value })}></label>
          <div class="actions">${this._saveButton("identity", t.t("more_details.save_identity"))}</div></fieldset>
        <fieldset ?disabled=${i}>${Aa(t.t("taxonomy.category"), n.category, (e) => this._edit({ category: e }), "text", 60)}${Aa(t.t("taxonomy.tags"), n.tagText, (e) => this._edit({ tagText: e }), "text", 2e3)}
          <div class="actions">${this._saveButton("taxonomy", t.t("taxonomy.save"))}</div></fieldset>`)}
      <section class="sp-card" aria-labelledby="manage-heading"><div class="card-h"><h3 id="manage-heading">${t.t("manage.heading")}</h3></div>
        <div class="setrow"><div><div class="setrow-h">${_ ? t.t("manage.pause") : t.t("manage.resume")}</div><div class="setrow-d">${_ ? t.t("manage.pause_hint") : t.t("manage.resume_hint")}</div></div>
          <button type="button" class="btn outline sm" ?disabled=${i} @click=${() => this._toggleMonitoring(e)}>${_ ? t.t("manage.pause_button") : t.t("manage.resume_button")}</button></div>
        <div class="setrow"><div><div class="setrow-h">${t.t("manage.retire")}</div><div class="setrow-d">${t.t("manage.retire_hint")}</div></div>
          <button type="button" class="btn outline sm" ?disabled=${i} @click=${() => this._openDialog("retire")}>${t.t("manage.retire_button")}</button></div>
        <div class="setrow"><div><div class="setrow-h">${t.t("manage.delete")}</div><div class="setrow-d">${t.t("manage.delete_hint")}</div></div>
          <button type="button" class="btn danger sm" ?disabled=${i} @click=${() => this._openDialog("delete")}>${t.t("manage.delete_button")}</button></div>
      </section>`;
	}
	_renderDetail(e) {
		let t = this._l, n = this._plantById(e), r = this._edits;
		if (!n || !r) return D`<p>${t.t("detail.not_found")}</p>`;
		let i = this._conflict ? this._sourceConflictFields(this._conflict.after) : [];
		return D`<div class="pd">
      ${this._conflict ? D`<section class="notice" role="alert"><h2>${t.t("conflict.heading")}</h2><p>${t.t("conflict.revision", {
			before: this._conflict.before.revision,
			after: this._conflict.after.revision
		})}</p><ul>${this._conflict.changes.map((e) => D`<li class="prose">${e}</li>`)}</ul>${i.length ? D`<p>${t.t("conflict.source_overlap", { fields: this._sourceFieldList(i) })}</p>` : O}<div class="actions"><button @click=${() => this._reviewConflict()}>${t.t("conflict.retain")}</button><button @click=${() => this._beginEdit(n)}>${t.t("conflict.discard")}</button></div></section>` : O}
      ${this._overviewError ? this._renderStatusError() : O}
      ${this._renderHeader(n)}
      ${this._renderTabs()}
      <div class="tabpanel" id="detail-panel" role="tabpanel" aria-label=${t.t(Ku[this._detailSection])}>${{
			overview: () => this._renderOverviewTab(n),
			sensors: () => this._renderSensorsTab(n),
			care: () => this._renderCare(n),
			settings: () => this._renderSettingsTab(n)
		}[this._detailSection]()}</div>
      ${this._renderDialog()}${this._renderViewer(n)}${this._renderReview()}${this._renderCropEditor()}</div>`;
	}
	_closeWizard() {
		this._formBusy || (this._clearCreationNotice(), this._wizardStarted = !1, this._show({ kind: "list" }));
	}
	_openCreated(e) {
		!this._formBusy && this._plantById(e) && (this._clearCreationNotice(), this._wizardStarted = !1, this._show({
			kind: "detail",
			plantId: e
		}));
	}
	_notifyCreated(e) {
		!this._formBusy && this._plantById(e) && (this._openCreated(e), this._openNotifications(null));
	}
	_clearCreationNotice() {
		this._creationNotice.endsWith(this._l.t("created.uploading")) || (this._creationNotice = "", this._creationPhoto = "", this._createdPlantId = null);
	}
	async _created(e) {
		let { plant: t, photo: n, navigationContext: r } = e.detail, i = this.hass, a = this._view.kind === "create" && r === this._context, o = n && t.revision === 1 && t.image === null;
		a || (this._wizardStarted = !1);
		let s = this._plantById(t.id);
		(!s || s.revision <= t.revision) && (this._plants = [...this._plants.filter((e) => e.id !== t.id), t]), this._createdPlantId = t.id;
		let c = this._l, l = c.t("created.notice", { name: t.name }), u = c.t("created.uploading"), d = (e) => {
			this._creationPhoto = e, this._creationNotice = e ? `${l} ${e}` : l;
		};
		if (d(o ? u : n ? c.t("created.photo_skipped") : ""), this._refresh(!1), o && i) {
			try {
				if (await Jf(n, c), !this.isConnected || this.hass?.connection !== i.connection || this._blocked) return;
				let e = await Nm(i, t.id, t.revision, n, (e) => e.image === null);
				if (!this.isConnected || this.hass?.connection !== i.connection) return;
				this._base?.id === t.id && this._base.revision < e.revision && !this._formBusy && this._photoUploaded(this._base, e), this._createdPlantId === t.id && d(c.t("created.photo_uploaded"));
			} catch (e) {
				if (!this.isConnected || this.hass?.connection !== i.connection) return;
				this._createdPlantId === t.id && d(`${c.t("created.photo_failed")} ${this._friendly(e)}`);
			} finally {
				this._createdPlantId === t.id && this._creationNotice.endsWith(u) && d(c.t("created.photo_interrupted"));
			}
			await this._refresh(!1);
		}
	}
	_reload() {
		window.location.reload();
	}
	_renderSidebarButton() {
		return Y("ha-menu-button") ? D`<ha-menu-button slot="navigationIcon" .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>` : !this.narrow && this.hass?.dockedSidebar !== "always_hidden" ? O : D`<ha-icon-button slot="navigationIcon" class="sidebar-toggle" .label=${this.hass?.localize?.("ui.sidebar.sidebar_toggle") || this._l.t("panel.sidebar")} .path=${Sm} @click=${() => this.dispatchEvent(new CustomEvent("hass-toggle-menu", {
			bubbles: !0,
			composed: !0
		}))}></ha-icon-button>`;
	}
	render() {
		let e = this._l;
		if (this.hass?.user?.is_admin === !1) return D`<main><div class="panel-content"><p role="alert">${e.t("panel.admin_required")}</p></div></main>`;
		let t = this.hass?.localize?.("ui.common.menu") || e.t("panel.menu"), n = this._view.kind === "detail" ? this._plantById(this._view.plantId) : void 0, r = this._notificationCount(), i = D`<ha-dropdown-item value="notifications">${e.t("overview.menu_notifications")}<ha-icon slot="icon" icon="mdi:bell-outline"></ha-icon>${r ? D`<span slot="details" class="menu-count">${r}</span>` : O}</ha-dropdown-item>`, a = r && this._view.kind !== "create" && this._view.kind !== "notifications" ? D`<ha-icon-button slot="actionItems" class="header-bell" .label=${e.tn(r, "panel.bell_one", "panel.bell_other")} .path=${bm}
      @click=${() => this._openNotificationsPage()}></ha-icon-button>` : O, o = this._archivedCount && this._view.kind === "list" ? D`<ha-icon-button slot="actionItems" class="header-archive" .label=${e.t("archive.menu")} .path=${xm}
      @click=${() => {
			this._formBusy || this._openArchive(null);
		}}></ha-icon-button>` : O;
		return D`<main><ha-top-app-bar-fixed class="panel-appbar" .narrow=${this.narrow}>
       ${this._view.kind === "detail" ? D`<ha-icon-button slot="navigationIcon" class="back" .label=${e.t("detail.back")} .path=${ym} @click=${() => {
			this._formBusy || this._show({ kind: "list" });
		}}></ha-icon-button>` : this._view.kind === "notifications" ? D`<ha-icon-button slot="navigationIcon" class="back" .label=${e.t("detail.back")} .path=${ym} @click=${() => this._leaveNotifications()}></ha-icon-button>` : this._view.kind === "archive" ? D`<ha-icon-button slot="navigationIcon" class="back" .label=${e.t("detail.back")} .path=${ym} @click=${() => {
			this._view.kind === "archive" && this._view.plantId && this._archivedCount ? this._openArchive(null, !0) : this._show({ kind: "list" });
		}}></ha-icon-button>` : this._renderSidebarButton()}
       <h1 slot="title" class="page-title" tabindex="-1">${n ? n.name : this._view.kind === "notifications" ? e.t("notifications.title") : this._view.kind === "archive" ? e.t("archive.title") : "Smart Plants"}</h1>
       ${o}${a}
       <ha-dropdown slot="actionItems" @wa-select=${this._handleMenuAction}>
         <ha-icon-button slot="trigger" .label=${t} .path=${_m}></ha-icon-button>
         ${this._view.kind !== "list" && this._view.kind !== "detail" ? D`<ha-dropdown-item value="back-to-overview" ?disabled=${this._formBusy}>${e.t("panel.back_to_overview")}</ha-dropdown-item>` : O}
         <ha-dropdown-item value="add-plant" ?disabled=${this._blocked}>${e.t("panel.add_plant")}<ha-svg-icon slot="icon" .path=${vm}></ha-svg-icon></ha-dropdown-item>
         ${this._view.kind === "list" || this._view.kind === "detail" ? D`<wa-divider role="separator"></wa-divider>${i}` : O}
         ${this._view.kind === "list" && this._archivedCount ? D`<ha-dropdown-item value="archive">${e.t("archive.menu")}<ha-icon slot="icon" icon="mdi:archive-outline"></ha-icon><span slot="details" class="menu-count">${this._archivedCount}</span></ha-dropdown-item>` : O}
         ${this._view.kind === "list" && this._activePlants().length >= 2 ? D`<ha-dropdown-item value="snooze-all" ?disabled=${this._formBusy || this._blocked}>${e.t("snooze.menu_all")}<ha-icon slot="icon" icon="mdi:alarm-snooze"></ha-icon></ha-dropdown-item>` : O}
         <wa-divider role="separator"></wa-divider>
         <ha-dropdown-item value="integration-options">${e.t("overview.integration_options")}<ha-icon slot="icon" icon="mdi:cog-outline"></ha-icon></ha-dropdown-item>
         <ha-dropdown-item value="documentation">${e.t("overview.documentation")}<ha-icon slot="icon" icon="mdi:help-circle-outline"></ha-icon></ha-dropdown-item>
       </ha-dropdown>
       <div class="panel-content">${this._updateAvailable ? D`<div class="update-banner" role="status"><p>${e.t("panel.update_available")}</p><button type="button" @click=${() => this._reload()}>${e.t("panel.reload")}</button></div>` : O}${this._error && !this._careSheetShown() ? D`<p class="error" role="alert">${this._error}</p>` : O}${this._notice ? D`<p class="notice" role="status">${this._notice}</p>` : O}${this._registryError ? D`<p class="notice" role="alert">${e.t("panel.registry_unavailable")}</p>` : O}${this._view.kind === "list" && this._rejected.length ? D`<p class="notice" role="status">${e.tn(this._rejected.length, "notice.unreadable_one", "notice.unreadable_other")}</p>` : O}
      ${this._creationNotice && this._view.kind !== "create" ? D`<p class="notice" role="status">${this._creationNotice}</p>${this._createdPlantId && (this._view.kind !== "detail" || this._view.plantId !== this._createdPlantId) ? D`<button ?disabled=${this._formBusy} @click=${() => {
			this._createdPlantId && this._show({
				kind: "detail",
				plantId: this._createdPlantId
			});
		}}>${e.t("panel.open_created")}</button>` : O}` : O}
      ${this._view.kind === "list" && this._overviewError ? this._renderStatusError() : O}
      <smart-plants-overview ?hidden=${this._view.kind !== "list"} .l=${e} .plants=${this._plants} .overview=${this._overview} .areaNames=${this._plantAreaNames()}
        .thumbnails=${this._thumbnails} .photoMeta=${this._photoMeta} .watering=${this._watering} .timeZone=${this._timeZone()} .loading=${this._loading} .pending=${!this._statusRead} .blocked=${this._blocked}
        @photo-wanted=${(e) => this._thumbnailNear(e.detail.photoId)} @open-plant=${(e) => this._openFromOverview(e.detail)} @add-plant=${() => this._show({ kind: "create" })} @log-watering=${(e) => void this._logWatering(e.detail.plantId)}></smart-plants-overview>
      ${this._view.kind === "detail" ? this._renderDetail(this._view.plantId) : O}
      ${this._view.kind === "notifications" ? D`<smart-plants-notifications-page .hass=${this.hass} .l=${e} .plants=${this._plants} .devices=${this._devices} .states=${this._states} .found=${this._notifications}
        @notifications-add=${(e) => this._openNotifications(e.detail.trigger)}></smart-plants-notifications-page>` : O}
      ${this._view.kind === "archive" ? D`<smart-plants-archive .hass=${this.hass} .l=${e} .plantId=${this._view.plantId} .archivedCount=${this._archivedCount}
        @archive-open=${(e) => this._openArchive(e.detail.plantId, e.detail.replace ?? !1)}
        @archive-close=${() => this._show({ kind: "list" })}
        @archive-restored=${(e) => void this._restored(e.detail.plant)}
        @archive-deleted=${(e) => void this._archiveDeleted(e.detail.name)}></smart-plants-archive>` : O}
      ${this._notificationsOpen && this._view.kind !== "create" ? D`<smart-plants-notifications .hass=${this.hass} .l=${e} .plants=${this._plants} .devices=${this._devices} .entities=${this._entities} .states=${this._states} .found=${this._notifications} .plantId=${n?.id ?? null}
        @notifications-close=${() => this._closeNotifications()}></smart-plants-notifications>` : O}
      ${this._dialog === "snooze_all" && this._view.kind === "list" ? this._renderSnoozeAllDialog() : O}
      ${this._wizardStarted && this._capabilities ? D`<div ?hidden=${this._view.kind !== "create"}><smart-plants-wizard .hass=${this.hass} .capabilities=${this._capabilities} .areas=${this._areas} .entities=${this._entities} .devices=${this._devices} .states=${this._states} .blocked=${this._blocked} .navigationContext=${this._context} .photoStatus=${this._creationPhoto} @plant-created=${(e) => void this._created(e)} @wizard-close=${() => this._closeWizard()} @wizard-open-plant=${(e) => this._openCreated(e.detail.plantId)} @wizard-notifications=${(e) => this._notifyCreated(e.detail.plantId)} @wizard-restart=${() => this._clearCreationNotice()} @backend-unavailable=${(e) => {
			this._blocked = !0, this._error = e.detail;
		}}></smart-plants-wizard></div>` : O}
        <p role="status" aria-live="polite">${this._formBusy ? e.t("panel.busy") : ""}</p></div></ha-top-app-bar-fixed></main>`;
	}
};
hm = $, hm.styles = [
	W,
	Ya,
	Sp,
	hd,
	Of,
	Xs,
	gd
], hm.bundleVersion = np(import.meta.url), G([A({ attribute: !1 })], $.prototype, "hass", void 0), G([A({ attribute: !1 })], $.prototype, "panel", void 0), G([A({
	type: Boolean,
	reflect: !0
})], $.prototype, "narrow", void 0), G([A({ attribute: !1 })], $.prototype, "route", void 0), G([j()], $.prototype, "_plants", void 0), G([j()], $.prototype, "_loading", void 0), G([j()], $.prototype, "_error", void 0), G([j()], $.prototype, "_notice", void 0), G([j()], $.prototype, "_view", void 0), G([j()], $.prototype, "_detailSection", void 0), G([j()], $.prototype, "_formBusy", void 0), G([j()], $.prototype, "_capabilities", void 0), G([j()], $.prototype, "_updateAvailable", void 0), G([j()], $.prototype, "_blocked", void 0), G([j()], $.prototype, "_areas", void 0), G([j()], $.prototype, "_entities", void 0), G([j()], $.prototype, "_devices", void 0), G([j()], $.prototype, "_states", void 0), G([j()], $.prototype, "_evaluations", void 0), G([j()], $.prototype, "_health", void 0), G([j()], $.prototype, "_healthError", void 0), G([j()], $.prototype, "_careHistory", void 0), G([j()], $.prototype, "_historyRole", void 0), G([j()], $.prototype, "_historyRange", void 0), G([j()], $.prototype, "_history", void 0), G([j()], $.prototype, "_careError", void 0), G([j()], $.prototype, "_careLoadError", void 0), G([j()], $.prototype, "_careDate", void 0), G([j()], $.prototype, "_careNote", void 0), G([j()], $.prototype, "_careKind", void 0), G([j()], $.prototype, "_careFields", void 0), G([j()], $.prototype, "_careEditingId", void 0), G([j()], $.prototype, "_registryError", void 0), G([j()], $.prototype, "_areaReview", void 0), G([j()], $.prototype, "_overview", void 0), G([j()], $.prototype, "_overviewError", void 0), G([j()], $.prototype, "_statusRead", void 0), G([j()], $.prototype, "_thumbnails", void 0), G([j()], $.prototype, "_photoMeta", void 0), G([j()], $.prototype, "_watering", void 0), G([j()], $.prototype, "_edits", void 0), G([j()], $.prototype, "_conflict", void 0), G([j()], $.prototype, "_allSensors", void 0), G([j()], $.prototype, "_preview", void 0), G([j()], $.prototype, "_provider", void 0), G([j()], $.prototype, "_query", void 0), G([j()], $.prototype, "_results", void 0), G([j()], $.prototype, "_related", void 0), G([j()], $.prototype, "_relatedAllPlants", void 0), G([j()], $.prototype, "_relatedExpanded", void 0), G([j()], $.prototype, "_image", void 0), G([j()], $.prototype, "_imageLoading", void 0), G([j()], $.prototype, "_imageError", void 0), G([j()], $.prototype, "_dialog", void 0), G([j()], $.prototype, "_archivedCount", void 0), G([j()], $.prototype, "_rejected", void 0), G([j()], $.prototype, "_snoozeDraft", void 0), G([j()], $.prototype, "_winterDraft", void 0), G([j()], $.prototype, "_winterChanged", void 0), G([j()], $.prototype, "_winterOpen", void 0), G([j()], $.prototype, "_restEditor", void 0), G([j()], $.prototype, "_taskEditor", void 0), G([j()], $.prototype, "_automateTaskId", void 0), G([j()], $.prototype, "_carePending", void 0), G([j()], $.prototype, "_careTaskId", void 0), G([j()], $.prototype, "_wizardStarted", void 0), G([j()], $.prototype, "_notificationsOpen", void 0), G([j()], $.prototype, "_notifications", void 0), G([j()], $.prototype, "_creationNotice", void 0), G([j()], $.prototype, "_creationPhoto", void 0), G([j()], $.prototype, "_createdPlantId", void 0), G([j()], $.prototype, "_thresholdRole", void 0), G([j()], $.prototype, "_thresholdEdits", void 0), G([j()], $.prototype, "_thresholdBaseline", void 0), G([j()], $.prototype, "_thresholdError", void 0), G([j()], $.prototype, "_targetsChecked", void 0), G([j()], $.prototype, "_pendingThresholdSwitch", void 0), G([j()], $.prototype, "_sourceRole", void 0), G([j()], $.prototype, "_sourceEdits", void 0), G([j()], $.prototype, "_sourceBaseline", void 0), G([j()], $.prototype, "_sourceError", void 0), G([j()], $.prototype, "_sourceUnavailable", void 0), G([j()], $.prototype, "_pendingSourceSwitch", void 0), G([j()], $.prototype, "_sourceMode", void 0), G([j()], $.prototype, "_moistureMode", void 0), G([j()], $.prototype, "_moistureSourceError", void 0), G([j()], $.prototype, "_expanded", void 0), G([j()], $.prototype, "_opened", void 0), G([j()], $.prototype, "_settingsOpen", void 0), G([j()], $.prototype, "_careFilter", void 0), G([j()], $.prototype, "_careFormOpen", void 0), G([j()], $.prototype, "_careLimit", void 0), G([j()], $.prototype, "_careAsk", void 0), G([j()], $.prototype, "_careFlash", void 0), G([j()], $.prototype, "_careSavedId", void 0), G([j()], $.prototype, "_careAnnounce", void 0), G([j()], $.prototype, "_carePicked", void 0), G([j()], $.prototype, "_careRemoved", void 0), G([j()], $.prototype, "_photoStatus", void 0), G([j()], $.prototype, "_photoAlert", void 0), G([j()], $.prototype, "_photoRetry", void 0), G([j()], $.prototype, "_lowDisk", void 0), G([j()], $.prototype, "_photoDrop", void 0), G([j()], $.prototype, "_formRetry", void 0), G([j()], $.prototype, "_viewer", void 0), G([j()], $.prototype, "_notePending", void 0), G([j()], $.prototype, "_preparing", void 0), G([j()], $.prototype, "_sproutEvent", void 0), G([j()], $.prototype, "_staged", void 0), G([j()], $.prototype, "_review", void 0), G([j()], $.prototype, "_cropping", void 0), G([j()], $.prototype, "_cropWaiting", void 0), G([j()], $.prototype, "_allSourceSensors", void 0);
function Km(e) {
	let t = e.roles ?? {};
	return tn.flatMap((e) => {
		let n = t[e], r = Array.isArray(n?.sources) ? n.sources : [], i = (typeof n?.primary_entity_id == "string" ? n.primary_entity_id : null) ?? (typeof r[0]?.entity_id == "string" ? r[0].entity_id : null);
		return i ? [{
			role: e,
			entity_id: i
		}] : [];
	});
}
customElements.get("smart-plants-panel") || customElements.define("smart-plants-panel", $);
export { $ as SmartPlantsPanel, Km as retiredSensors };
