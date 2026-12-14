
(() => {
  "use strict";

  const doc = document;
  const issues = [];
  const HTML_NS = "http://www.w3.org/1999/xhtml";

  const elements = [...doc.querySelectorAll("*")]
    .filter(el => el.namespaceURI === HTML_NS);

  function report(severity, rule, message, element) {
    issues.push({
      severity,
      rule,
      message,
      element
    });
  }

  const error = (rule, msg, el) =>
    report("error", rule, msg, el);

  const warn = (rule, msg, el) =>
    report("warning", rule, msg, el);

  const words = str => str.trim().split(/\s+/);

  const interactive = [
    "a[href]",
    "button",
    "input:not([type=hidden i])",
    "select",
    "textarea",
    "details",
    "iframe",
    "embed",
    "label",
    "audio[controls]",
    "video[controls]",
    "img[usemap]"
  ].join(",");

  // ── Document structure ───────────────────

  if (
    !doc.doctype ||
    doc.doctype.name.toLowerCase() !== "html"
  ) {
    error("doctype", "Missing or invalid HTML doctype.",
      doc.documentElement);
  }

  if (!doc.documentElement.getAttribute("lang")?.trim()) {
    warn("document-lang", "Document language is missing.",
      doc.documentElement);
  }

  const titles = doc.querySelectorAll("head > title");

  if (titles.length !== 1) {
    warn("document-title",
      "The document should contain exactly one title.",
      doc.head);
  } else if (!titles[0].textContent.trim()) {
    error("empty-title", "Document title is empty.", titles[0]);
  }

  // ── Validation rule definitions ──────────

  const obsolete = new Set(words(`
    acronym applet basefont big blink center
    dir font frame frameset isindex keygen
    marquee nobr noframes plaintext strike
    tt xmp
  `));

  const voidElements = new Set(words(`
    area base br col embed hr img input
    link meta param source track wbr
  `));

  const booleanAttributes = words(`
    allowfullscreen async autofocus autoplay
    checked controls default defer disabled
    formnovalidate inert ismap itemscope loop
    multiple muted nomodule novalidate open
    playsinline readonly required reversed
    selected
  `);

  const requiredParents = {
    li: "ul, ol, menu",
    dt: "dl, dl > div",
    dd: "dl, dl > div",
    tr: "table, thead, tbody, tfoot",
    td: "tr",
    th: "tr",
    thead: "table",
    tbody: "table",
    tfoot: "table",
    caption: "table",
    colgroup: "table",
    col: "colgroup",
    area: null,
    figcaption: "figure",
    summary: "details",
    legend: "fieldset"
  };

  const allowedChildren = {
    ul: "li, script, template",
    ol: "li, script, template",
    menu: "li, script, template",
    table: `
      caption, colgroup, thead, tbody,
      tfoot, tr, script, template
    `,
    thead: "tr, script, template",
    tbody: "tr, script, template",
    tfoot: "tr, script, template",
    tr: "td, th, script, template",
    picture: "source, img, script, template",
    colgroup: "col, template"
  };

  const blockContent = [
    "address", "article", "aside", "blockquote",
    "div", "dl", "fieldset", "figure", "footer",
    "form", "h1", "h2", "h3", "h4", "h5", "h6",
    "header", "hr", "main", "nav", "ol",
    "p", "pre", "section", "table", "ul"
  ].join(",");

  const obsoleteAttributes = {
    align: "div,p,h1,h2,h3,h4,h5,h6,table,td,th,img",
    bgcolor: "body,table,tr,td,th",
    border: "img,table",
    cellpadding: "table",
    cellspacing: "table",
    valign: "tr,td,th,thead,tbody,tfoot",
    background: "body",
    frameborder: "iframe",
    language: "script"
  };

  const inputTypes = new Set(words(`
    hidden text search tel url email password
    date month week time datetime-local
    number range color checkbox radio file
    submit image reset button
  `));

  // ── Build ID index ───────────────────────

  const ids = new Map();

  for (const el of doc.querySelectorAll("[id]")) {
    const id = el.getAttribute("id");

    if (!id || /[\t\n\f\r ]/.test(id)) {
      error("invalid-id",
        `Invalid ID value: "${id}".`, el);
    }

    if (ids.has(id)) {
      error("duplicate-id",
        `Duplicate ID "${id}".`, el);
    } else {
      ids.set(id, el);
    }
  }

  // ── Inspect each HTML element ─────────────

  for (const el of elements) {
    const tag = el.localName;

    if (obsolete.has(tag)) {
      error("obsolete-element",
        `The <${tag}> element is obsolete.`, el);
    }

    if (voidElements.has(tag) && el.childNodes.length) {
      error("void-content",
        `<${tag}> must not contain children.`, el);
    }

    // Parent restrictions

    const parentRule = requiredParents[tag];

    if (typeof parentRule === "string" &&
        !el.parentElement?.matches(parentRule)) {
      error("invalid-parent",
        `<${tag}> requires a parent matching ${parentRule}.`,
        el);
    }

    // Child restrictions

    const childRule = allowedChildren[tag];

    if (typeof childRule === "string") {
      for (const child of el.children) {
        if (!child.matches(childRule)) {
          error("invalid-child",
            `<${child.localName}> is not allowed inside <${tag}>.`,
            child);
        }
      }

      for (const node of el.childNodes) {
        if (node.nodeType === 3 &&
            /[^\t\n\f\r ]/.test(node.data)) {
          error("unexpected-text",
            `Text is not allowed directly inside <${tag}>.`,
            el);
        }
      }
    }

    // Invalid descendants

    if (tag === "p") {
      for (const child of el.querySelectorAll(blockContent)) {
        error("paragraph-content",
          `<${child.localName}> is not phrasing content.`,
          child);
      }
    }

    if (tag === "a" || tag === "button") {
      const selector = interactive + ",[tabindex]" +
        (tag === "a" ? ",a" : "");

      for (const child of el.querySelectorAll(selector)) {
        error("nested-interactive",
          `<${child.localName}> is not allowed inside <${tag}>.`,
          child);
      }
    }

    if (tag === "form" && el.parentElement?.closest("form")) {
      error("nested-form", "Forms cannot be nested.", el);
    }

    if (tag === "label" && el.parentElement?.closest("label")) {
      error("nested-label", "Labels cannot be nested.", el);
    }

    // Obsolete attributes

    for (const [attr, selector] of
         Object.entries(obsoleteAttributes)) {
      if (el.hasAttribute(attr) && el.matches(selector)) {
        error("obsolete-attribute",
          `Attribute "${attr}" is obsolete on <${tag}>.`,
          el);
      }
    }

    // Boolean attribute microsyntax

    for (const attr of booleanAttributes) {
      if (!el.hasAttribute(attr)) continue;

      const value = el.getAttribute(attr);

      if (value !== "" && value.toLowerCase() !== attr) {
        error("boolean-attribute",
          `Invalid value "${value}" for boolean attribute "${attr}".`,
          el);
      }
    }

    // Required attributes

    if (tag === "img") {
      if (!el.hasAttribute("alt")) {
        warn("missing-alt",
          "Image is missing an alt attribute.", el);
      }

      if (!el.getAttribute("src")?.trim() &&
          !el.getAttribute("srcset")?.trim()) {
        error("missing-image-source",
          "Image has neither src nor srcset.", el);
      }
    }

    // Enumerated attributes

    if (tag === "input" && el.hasAttribute("type")) {
      const type = el.getAttribute("type").toLowerCase();

      if (!inputTypes.has(type)) {
        error("invalid-input-type",
          `Unknown input type "${type}".`, el);
      }
    }

    if (tag === "button" && el.hasAttribute("type")) {
      const type = el.getAttribute("type").toLowerCase();

      if (!["submit", "reset", "button"].includes(type)) {
        error("invalid-button-type",
          `Invalid button type "${type}".`, el);
      }
    }

    if (el.hasAttribute("tabindex") &&
        !/^[\t\n\f\r ]*-?\d+$/.test(
          el.getAttribute("tabindex")
        )) {
      error("invalid-tabindex",
        "tabindex must be an integer.", el);
    }

    // ID references

    const references = [
      "aria-labelledby",
      "aria-describedby",
      "aria-controls",
      "aria-owns",
      "aria-activedescendant",
      "aria-details",
      "aria-errormessage",
      "headers"
    ];

    if (tag === "label" || tag === "output") {
      references.push("for");
    }

    if (tag === "input") references.push("list");

    if (el.matches(
      "button,fieldset,input,object,output,select,textarea"
    )) references.push("form");

    for (const attr of references) {
      if (!el.hasAttribute(attr)) continue;

      for (const id of words(el.getAttribute(attr))) {
        if (id && !ids.has(id)) {
          error("broken-id-reference",
            `"${attr}" references nonexistent ID "${id}".`,
            el);
        }
      }
    }

    if (tag === "label" && el.hasAttribute("for")) {
      const target = ids.get(el.getAttribute("for"));

      if (target && !target.matches(
        "button,input:not([type=hidden i]),meter," +
        "output,progress,select,textarea"
      ) && !target.localName.includes("-")) {
        error("invalid-label-target",
          "Label references a non-labelable element.", el);
      }
    }

    // Basic accessibility heuristics

    if (el.matches(`
      input:not([type=hidden i]):not([type=submit i])
      :not([type=reset i]):not([type=button i])
      :not([type=image i]), select, textarea
    `.replace(/\s+:not/g, ":not"))) {
      if (!el.labels?.length &&
          !el.getAttribute("aria-label")?.trim() &&
          !el.getAttribute("aria-labelledby")?.trim() &&
          !el.getAttribute("title")?.trim()) {
        warn("unlabelled-control",
          "Form control may lack an accessible name.", el);
      }
    }
  }

  // ── Heading hierarchy heuristic ──────────

  let previousLevel = 0;

  for (const el of doc.querySelectorAll("h1,h2,h3,h4,h5,h6")) {
    const level = Number(el.localName.slice(1));

    if (previousLevel && level > previousLevel + 1) {
      warn("heading-order",
        `Heading jumps from h${previousLevel} to h${level}.`,
        el);
    }

    previousLevel = level;
  }

  // ── Results ──────────────────────────────

  const errors = issues.filter(i => i.severity === "error");
  const warnings = issues.filter(i => i.severity === "warning");

  console.group("NuLite — Live DOM validation");

  console.log(
    `${elements.length} elements checked. ` +
    `${errors.length} errors, ${warnings.length} warnings.`
  );

  console.table(issues.map((issue, index) => ({
    index,
    severity: issue.severity,
    rule: issue.rule,
    message: issue.message,
    element: issue.element?.localName
  })));

  for (const issue of issues) {
    const log = issue.severity === "error"
      ? console.error
      : console.warn;

    log.call(console, issue.message, issue.element);
  }

  console.groupEnd();

  // ── Floating results panel ───────────────

  doc.getElementById("__nulite_panel__")?.remove();

  const host = doc.createElement("div");
  host.id = "__nulite_panel__";

  const shadow = host.attachShadow({ mode: "open" });

  Object.assign(host.style, {
    position: "fixed",
    right: "16px",
    bottom: "16px",
    width: "min(460px, calc(100vw - 32px))",
    zIndex: "2147483647"
  });

  function create(tag, text, parent, styles = {}) {
    const node = doc.createElement(tag);

    if (text != null) node.textContent = text;

    Object.assign(node.style, styles);
    parent.append(node);

    return node;
  }

  const panel = create("section", null, shadow, {
    background: "#18181b",
    color: "#f4f4f5",
    font: "14px/1.5 system-ui, sans-serif",
    padding: "16px",
    border: "1px solid #52525b",
    borderRadius: "14px",
    boxShadow: "0 12px 40px #0005",
    maxHeight: "75vh",
    overflow: "auto"
  });

  const close = create("button", "✕", panel, {
    float: "right",
    cursor: "pointer",
    color: "white",
    background: "transparent",
    border: "0",
    fontSize: "18px"
  });

  close.onclick = () => host.remove();

  create("h2", "NuLite · DOM Checker", panel, {
    fontSize: "18px",
    margin: "0 0 8px"
  });

  create("p",
    `${elements.length} elements checked`, panel);

  create("p",
    `${errors.length} errors · ${warnings.length} warnings`,
    panel, { fontWeight: "bold" });

  if (!issues.length) {
    create("p", "✓ No issues detected by NuLite.", panel, {
      color: "#86efac"
    });
  }

  for (const issue of [...errors, ...warnings]) {
    const row = create("button", null, panel, {
      display: "block",
      width: "100%",
      textAlign: "left",
      background: "#27272a",
      color: "#fafafa",
      border: "0",
      borderLeft: `3px solid ${
        issue.severity === "error" ? "#f87171" : "#fbbf24"
      }`,
      borderRadius: "5px",
      padding: "10px",
      margin: "8px 0",
      cursor: "pointer",
      font: "inherit"
    });

    create("strong", issue.severity.toUpperCase(), row, {
      color: issue.severity === "error"
        ? "#f87171" : "#fbbf24",
      fontSize: "11px",
      display: "block"
    });

    create("span", issue.message, row);

    row.onclick = () => {
      const el = issue.element;
      if (!el) return;

      el.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });

      el.animate([
        { outline: "4px solid #f59e0b" },
        { outline: "4px solid transparent" },
        { outline: "4px solid #f59e0b" },
        { outline: "4px solid transparent" }
      ], { duration: 1800 });

      console.log(issue.message, el);
    };
  }

  doc.body.append(host);

  return { errors, warnings, issues };
})();
