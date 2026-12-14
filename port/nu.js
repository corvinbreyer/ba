javascript:(() => {
    "use strict";

    const doc = document;
    const pageURL = location.href;
    const report = window.open("about:blank", "_blank");

    if (!report) {
        alert("Please allow pop-ups to open the validation report.");
        return;
    }

    report.opener = null;

    const messages = [];
    const lines = [];
    const positions = new WeakMap();
    const elements = [...doc.querySelectorAll("*")].filter(
        el => el.namespaceURI === "http://www.w3.org/1999/xhtml"
    );

    const voidElements = new Set(
        "area base br col embed hr img input link meta param source track wbr"
            .split(" ")
    );

    const obsoleteElements = new Set(
        "acronym applet basefont big blink center dir font frame frameset isindex keygen marquee menuitem noframes plaintext strike tt xmp"
            .split(" ")
    );

    const booleanAttributes = new Set(
        "allowfullscreen async autofocus autoplay checked controls default defer disabled formnovalidate hidden inert ismap itemscope loop multiple muted nomodule novalidate open playsinline readonly required reversed selected"
            .split(" ")
    );

    const inputTypes = new Set(
        "hidden text search tel url email password date month week time datetime-local number range color checkbox radio file submit image reset button"
            .split(" ")
    );

    const blockElements = new Set(
        "address article aside blockquote div dl fieldset footer form h1 h2 h3 h4 h5 h6 header hgroup hr main menu nav ol p pre section table ul"
            .split(" ")
    );

    const escapeHTML = value => String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

    // ----------------------------------------
    // 1. Serialize DOM and map element positions
    // ----------------------------------------

    function addLine(text) {
        lines.push(text);
        return lines.length;
    }

    function serialize(node, depth = 0) {
        const indent = "  ".repeat(depth);

        if (node.nodeType === 10) {
            let declaration = "<!DOCTYPE " + node.name;

            if (node.publicId) {
                declaration += ' PUBLIC "' + node.publicId + '"';

                if (node.systemId) {
                    declaration += ' "' + node.systemId + '"';
                }
            } else if (node.systemId) {
                declaration += ' SYSTEM "' + node.systemId + '"';
            }

            positions.set(node, addLine(declaration + ">"));
            return;
        }

        if (node.nodeType === 8) {
            addLine(indent + "<!--" + node.data + "-->");
            return;
        }

        if (node.nodeType === 3) {
            if (!node.data.trim()) return;

            const raw = node.parentElement &&
                /^(script|style)$/i.test(
                    node.parentElement.localName
                );

            const text = raw
                ? node.data
                : escapeHTML(node.data);

            text.split(/\r?\n/).forEach(
                line => addLine(indent + line)
            );

            return;
        }

        if (node.nodeType !== 1) return;

        const tag = node.localName;

        const attributes = [...node.attributes]
            .map(attr =>
                attr.name + '="' +
                escapeHTML(attr.value)
                    .replace(/\n/g, "&#10;")
                    .replace(/\r/g, "&#13;") +
                '"'
            )
            .join(" ");

        const openingTag =
            "<" + tag +
            (attributes ? " " + attributes : "") +
            ">";

        positions.set(
            node,
            addLine(indent + openingTag)
        );

        if (
            node.namespaceURI ===
                "http://www.w3.org/1999/xhtml" &&
            voidElements.has(tag)
        ) return;

        const children = tag === "template" && node.content
            ? node.content.childNodes
            : node.childNodes;

        [...children].forEach(
            child => serialize(child, depth + 1)
        );

        addLine(indent + "</" + tag + ">");
    }

    [...doc.childNodes].forEach(node => serialize(node));

    // ----------------------------------------
    // 2. Validation message helpers
    // ----------------------------------------

    function message(severity, text, nodes = [], rule = "") {
        if (!Array.isArray(nodes)) nodes = [nodes];

        const locations = nodes
            .map(node => positions.get(node))
            .filter(Number.isInteger);

        messages.push({
            severity,
            text,
            locations: [...new Set(locations)],
            rule
        });
    }

    const error = (text, nodes, rule) =>
        message("error", text, nodes, rule);

    const warning = (text, nodes, rule) =>
        message("warning", text, nodes, rule);

    const info = (text, nodes, rule) =>
        message("info", text, nodes, rule);

    // ----------------------------------------
    // 3. Document-level validation
    // ----------------------------------------

    if (!doc.doctype) {
        error(
            "The document is missing a doctype.",
            doc.documentElement,
            "doctype"
        );
    } else if (
        doc.doctype.name.toLowerCase() !== "html" ||
        doc.doctype.publicId ||
        (
            doc.doctype.systemId &&
            doc.doctype.systemId !== "about:legacy-compat"
        )
    ) {
        warning(
            "The document does not use a standard modern HTML doctype.",
            doc.doctype,
            "doctype"
        );
    }

    if (doc.compatMode === "BackCompat") {
        warning(
            "The document is rendered in quirks mode.",
            doc.documentElement,
            "quirks-mode"
        );
    }

    const titles = doc.head
        ? [...doc.head.querySelectorAll("title")]
        : [];

    if (!titles.length) {
        error(
            "The document head is missing a title element.",
            doc.head || doc.documentElement,
            "document-title"
        );
    }

    if (titles.length > 1) {
        error(
            "The document head contains multiple title elements.",
            titles,
            "document-title"
        );
    }

    titles.forEach(title => {
        if (!title.textContent.trim()) {
            error(
                "The title element must not be empty.",
                title,
                "document-title"
            );
        }
    });

    if (!doc.documentElement.getAttribute("lang")?.trim()) {
        warning(
            "Consider adding a lang attribute to the html element.",
            doc.documentElement,
            "document-language"
        );
    }

    // ----------------------------------------
    // 4. IDs and duplicate attributes
    // ----------------------------------------

    const ids = new Map();

    doc.querySelectorAll("[id]").forEach(el => {
        const id = el.getAttribute("id");

        if (!ids.has(id)) ids.set(id, []);
        ids.get(id).push(el);

        if (!id || /[\t\n\f\r ]/.test(id)) {
            error(
                'Invalid ID value "' + id +
                '". IDs must be nonempty and contain no ASCII whitespace.',
                el,
                "invalid-id"
            );
        }
    });

    ids.forEach((nodes, id) => {
        if (nodes.length > 1) {
            error(
                'Duplicate ID "' + id + '".',
                nodes,
                "duplicate-id"
            );
        }
    });

    // ----------------------------------------
    // 5. Parent and child relationships
    // ----------------------------------------

    const requiredParents = {
        li: ["ul", "ol", "menu"],
        dt: ["dl", "div"],
        dd: ["dl", "div"],
        tr: ["table", "thead", "tbody", "tfoot"],
        td: ["tr"],
        th: ["tr"],
        thead: ["table"],
        tbody: ["table"],
        tfoot: ["table"],
        caption: ["table"],
        colgroup: ["table"],
        col: ["colgroup"],
        optgroup: ["select"],
        legend: ["fieldset"],
        figcaption: ["figure"],
        summary: ["details"],
        source: ["picture", "audio", "video"],
        track: ["audio", "video"],
        area: null
    };

    const allowedChildren = {
        ul: ["li", "script", "template"],
        ol: ["li", "script", "template"],
        menu: ["li", "script", "template"],
        table: [
            "caption", "colgroup", "thead",
            "tbody", "tfoot", "tr",
            "script", "template"
        ],
        thead: ["tr", "script", "template"],
        tbody: ["tr", "script", "template"],
        tfoot: ["tr", "script", "template"],
        tr: ["td", "th", "script", "template"],
        colgroup: ["col", "template"]
    };

    // ----------------------------------------
    // 6. Element and attribute validation
    // ----------------------------------------

    for (const el of elements) {
        const tag = el.localName;
        const parent = el.parentElement;
        const parentTag = parent?.localName;

        if (obsoleteElements.has(tag)) {
            error(
                'The "' + tag + '" element is obsolete.',
                el,
                "obsolete-element"
            );
        }

        if (
            requiredParents[tag] &&
            !requiredParents[tag].includes(parentTag)
        ) {
            error(
                'Element "' + tag +
                '" is not allowed as a child of "' +
                (parentTag || "document") + '".',
                [parent, el],
                "invalid-parent"
            );
        }

        if (
            (tag === "dt" || tag === "dd") &&
            parentTag === "div" &&
            parent.parentElement?.localName !== "dl"
        ) {
            error(
                'Element "' + tag +
                '" must be inside a dl or its grouping div.',
                [parent, el],
                "description-list"
            );
        }

        if (tag === "area" && !el.closest("map")) {
            error(
                "The area element requires a map ancestor.",
                el,
                "image-map"
            );
        }

        if (allowedChildren[tag]) {
            [...el.children].forEach(child => {
                if (
                    !allowedChildren[tag]
                        .includes(child.localName)
                ) {
                    error(
                        'Element "' + child.localName +
                        '" is not allowed as a child of "' +
                        tag + '".',
                        [el, child],
                        "invalid-child"
                    );
                }
            });

            [...el.childNodes].forEach(child => {
                if (
                    child.nodeType === 3 &&
                    child.textContent.trim()
                ) {
                    error(
                        'Unexpected text content inside "' +
                        tag + '".',
                        el,
                        "unexpected-text"
                    );
                }
            });
        }

        if (tag === "p") {
            el.querySelectorAll("*").forEach(child => {
                if (blockElements.has(child.localName)) {
                    error(
                        'Element "' + child.localName +
                        '" is not allowed inside a p element.',
                        [el, child],
                        "paragraph-content"
                    );
                }
            });
        }

        if (tag === "form" && parent?.closest("form")) {
            error(
                "A form element must not contain another form.",
                [parent.closest("form"), el],
                "nested-form"
            );
        }

        if (tag === "a" && parent?.closest("a")) {
            error(
                "An a element must not contain another a element.",
                [parent.closest("a"), el],
                "nested-anchor"
            );
        }

        const interactiveSelector = [
            "a[href]",
            "button",
            "input:not([type='hidden' i])",
            "select",
            "textarea",
            "details",
            "iframe",
            "label",
            "audio[controls]",
            "video[controls]",
            "img[usemap]"
        ].join(",");

        if (
            tag === "button" ||
            (tag === "a" && el.hasAttribute("href"))
        ) {
            el.querySelectorAll(
                interactiveSelector + ",[tabindex]"
            ).forEach(child => {
                error(
                    'Interactive or focusable element "' +
                    child.localName +
                    '" is not allowed inside "' + tag + '".',
                    [el, child],
                    "nested-interactive"
                );
            });
        }

        // Boolean attributes

        [...el.attributes].forEach(attr => {
            const name = attr.name.toLowerCase();
            const value = attr.value;

            if (
                booleanAttributes.has(name) &&
                name !== "hidden" &&
                value !== "" &&
                value.toLowerCase() !== name
            ) {
                error(
                    'Bad value "' + value +
                    '" for boolean attribute "' + name +
                    '". Its presence already means true.',
                    el,
                    "boolean-attribute"
                );
            }

            if (
                name === "hidden" &&
                !["", "hidden", "until-found"]
                    .includes(value.toLowerCase())
            ) {
                warning(
                    'Unexpected value "' + value +
                    '" for the hidden attribute.',
                    el,
                    "hidden-attribute"
                );
            }
        });

        if (
            el.hasAttribute("tabindex") &&
            !/^-?\d+$/.test(
                el.getAttribute("tabindex").trim()
            )
        ) {
            error(
                "The tabindex attribute must be an integer.",
                el,
                "tabindex"
            );
        }

        if (Number(el.getAttribute("tabindex")) > 0) {
            warning(
                "Positive tabindex values may disrupt the natural focus order.",
                el,
                "focus-order"
            );
        }

        // Images

        if (tag === "img") {
            if (!el.hasAttribute("alt")) {
                warning(
                    "The img element is missing an alt attribute.",
                    el,
                    "image-alt"
                );
            }

            if (
                !el.getAttribute("src")?.trim() &&
                !el.getAttribute("srcset")?.trim()
            ) {
                error(
                    "The img element requires a nonempty src or srcset attribute.",
                    el,
                    "image-source"
                );
            }
        }

        // Input elements

        if (tag === "input") {
            const type = (
                el.getAttribute("type") || "text"
            ).toLowerCase();

            if (!inputTypes.has(type)) {
                error(
                    'Bad value "' + type +
                    '" for the type attribute on input.',
                    el,
                    "input-type"
                );
            }

            if (
                type === "image" &&
                !el.getAttribute("alt")?.trim()
            ) {
                error(
                    "An image input requires alternative text.",
                    el,
                    "input-alt"
                );
            }
        }

        // Labels

        if (tag === "label" && el.hasAttribute("for")) {
            const target = doc.getElementById(
                el.getAttribute("for")
            );

            if (!target) {
                error(
                    'The label references a nonexistent ID "' +
                    el.getAttribute("for") + '".',
                    el,
                    "label-reference"
                );
            } else if (
                !target.matches(
                    "button, input:not([type='hidden' i])," +
                    "meter, output, progress, select, textarea"
                ) &&
                !target.localName.includes("-")
            ) {
                error(
                    "The for attribute does not reference a labelable element.",
                    [el, target],
                    "label-reference"
                );
            }
        }

        // ARIA references

        const referenceAttributes = [
            "aria-labelledby",
            "aria-describedby",
            "aria-controls",
            "aria-owns",
            "aria-activedescendant",
            "aria-details",
            "aria-errormessage",
            "aria-flowto"
        ];

        referenceAttributes.forEach(attr => {
            if (!el.hasAttribute(attr)) return;

            const references = el.getAttribute(attr)
                .trim()
                .split(/\s+/)
                .filter(Boolean);

            references.forEach(id => {
                if (!doc.getElementById(id)) {
                    warning(
                        'Attribute "' + attr +
                        '" references a nonexistent ID "' +
                        id + '".',
                        el,
                        "aria-id-reference"
                    );
                }
            });
        });

        // Form accessibility

        if (
            el.matches(
                "input:not([type='hidden' i])" +
                ":not([type='submit' i])" +
                ":not([type='reset' i])" +
                ":not([type='button' i])" +
                ":not([type='image' i]), select, textarea"
            )
        ) {
            const labelledBy = (
                el.getAttribute("aria-labelledby") || ""
            ).trim().split(/\s+/).filter(Boolean);

            const hasName =
                el.getAttribute("aria-label")?.trim() ||
                labelledBy.some(id =>
                    doc.getElementById(id)?.textContent.trim()
                ) ||
                el.getAttribute("title")?.trim() ||
                [...(el.labels || [])].some(
                    label => label.textContent.trim()
                );

            if (!hasName) {
                warning(
                    "This form control may lack an accessible name.",
                    el,
                    "accessible-name"
                );
            }
        }

        // Buttons

        if (
            tag === "button" &&
            el.closest("form") &&
            !el.hasAttribute("type")
        ) {
            info(
                'A button inside a form defaults to type="submit". Consider specifying its type explicitly.',
                el,
                "button-type"
            );
        }

        // Iframes

        if (
            tag === "iframe" &&
            !el.getAttribute("title")?.trim() &&
            !el.getAttribute("aria-label")?.trim() &&
            !el.getAttribute("aria-labelledby")?.trim()
        ) {
            warning(
                "The iframe may lack an accessible name.",
                el,
                "iframe-title"
            );
        }

        // Links

        if (
            tag === "a" &&
            el.hasAttribute("href") &&
            /^#[^#]+$/.test(el.getAttribute("href"))
        ) {
            const fragment = el.getAttribute("href").slice(1);

            try {
                const id = decodeURIComponent(fragment);

                if (
                    !doc.getElementById(id) &&
                    ![...doc.getElementsByName(id)].some(
                        node => node.localName === "a"
                    ) &&
                    id.toLowerCase() !== "top" &&
                    !id.includes(":~:text=")
                ) {
                    warning(
                        'Fragment link references a nonexistent target "' +
                        id + '".',
                        el,
                        "fragment-link"
                    );
                }
            } catch {
                warning(
                    "The fragment identifier may contain invalid URL encoding.",
                    el,
                    "fragment-encoding"
                );
            }
        }
    }

    // ----------------------------------------
    // 7. Additional document checks
    // ----------------------------------------

    const mains = [
        ...doc.querySelectorAll("main:not([hidden])")
    ];

    if (mains.length > 1) {
        error(
            "A document must not contain more than one main element without a hidden attribute.",
            mains,
            "multiple-main"
        );
    }

    const bases = [...doc.querySelectorAll("base[href]")];

    if (bases.length > 1) {
        error(
            "Multiple base elements specify an href attribute.",
            bases,
            "multiple-base"
        );
    }

    doc.querySelectorAll("details").forEach(el => {
        const summaries = [...el.children].filter(
            child => child.localName === "summary"
        );

        if (summaries.length > 1) {
            error(
                "A details element must not contain multiple summary children.",
                summaries,
                "details-summary"
            );
        }

        if (
            summaries.length &&
            el.firstElementChild !== summaries[0]
        ) {
            error(
                "The summary element must be the first element child of details.",
                [el, summaries[0]],
                "details-summary"
            );
        }
    });

    const headings = [
        ...doc.querySelectorAll("h1,h2,h3,h4,h5,h6")
    ];

    let previousHeading = null;

    headings.forEach(heading => {
        const level = Number(heading.localName[1]);

        if (
            previousHeading &&
            level > Number(previousHeading.localName[1]) + 1
        ) {
            warning(
                "Heading level skipped. Check the document heading hierarchy.",
                [previousHeading, heading],
                "heading-order"
            );
        }

        previousHeading = heading;
    });

    // ----------------------------------------
    // 8. Sort and count messages
    // ----------------------------------------

    const severityOrder = {
        error: 0,
        warning: 1,
        info: 2
    };

    messages.sort((a, b) =>
        severityOrder[a.severity] -
        severityOrder[b.severity] ||
        (a.locations[0] || 0) -
        (b.locations[0] || 0)
    );

    const counts = {
        error: 0,
        warning: 0,
        info: 0
    };

    messages.forEach(msg => counts[msg.severity]++);

    // ----------------------------------------
    // 9. Generate highlighted HTML excerpts
    // ----------------------------------------

    function excerpt(lineNumber, radius = 2) {
        const start = Math.max(1, lineNumber - radius);
        const end = Math.min(
            lines.length,
            lineNumber + radius
        );

        let html = '<div class="snippet">';

        for (let n = start; n <= end; n++) {
            const selected = n === lineNumber;

            html +=
                '<div class="code-line' +
                (selected ? " highlighted" : "") +
                '">' +
                '<a class="line-number" href="#L' + n + '">' +
                n + "</a>" +
                "<code>" +
                escapeHTML(lines[n - 1]) +
                "</code></div>";
        }

        return html + "</div>";
    }

    function renderMessage(msg, index) {
        const label =
            msg.severity.charAt(0).toUpperCase() +
            msg.severity.slice(1);

        return `
            <li class="message ${msg.severity}"
                data-severity="${msg.severity}">

                <div class="message-heading">
                    <span class="badge">${label}</span>
                    <span class="message-number">
                        #${index + 1}
                    </span>
                    <strong>${escapeHTML(msg.text)}</strong>
                </div>

                ${msg.locations.map(n => `
                    <p class="location">
                        At DOM line
                        <a href="#L${n}">${n}</a>
                    </p>
                    ${excerpt(n)}
                `).join("")}

                <div class="rule">
                    Rule: ${escapeHTML(msg.rule)}
                </div>
            </li>
        `;
    }

    const sourceHTML = lines.map((line, index) => `
        <div class="code-line source-line"
             id="L${index + 1}">
            <a class="line-number"
               href="#L${index + 1}">
                ${index + 1}
            </a>
            <code>${escapeHTML(line)}</code>
        </div>
    `).join("");

    // ----------------------------------------
    // 10. Build the report in a new tab
    // ----------------------------------------

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport"
      content="width=device-width, initial-scale=1">

<title>DOM HTML Checker</title>

<style>
    :root {
        color-scheme: light dark;
        --background: #ffffff;
        --foreground: #24292f;
        --muted: #656d76;
        --border: #d0d7de;
        --panel: #f6f8fa;
        --error: #b42318;
        --warning: #946200;
        --info: #175cd3;
        --success: #18743a;
        --highlight: #fff1bd;
        --link: #0969da;
    }

    @media (prefers-color-scheme: dark) {
        :root {
            --background: #0d1117;
            --foreground: #e6edf3;
            --muted: #9198a1;
            --border: #30363d;
            --panel: #161b22;
            --error: #ff7b72;
            --warning: #e3b341;
            --info: #79c0ff;
            --success: #56d364;
            --highlight: #493d16;
            --link: #58a6ff;
        }
    }

    * {
        box-sizing: border-box;
    }

    body {
        margin: 0;
        background: var(--background);
        color: var(--foreground);
        font: 15px/1.6 system-ui, sans-serif;
    }

    main {
        max-width: 1150px;
        margin: auto;
        padding: 32px 24px;
    }

    h1 {
        font-size: 30px;
        margin-bottom: 4px;
        letter-spacing: -0.8px;
    }

    h2 {
        font-size: 21px;
        margin-top: 32px;
    }

    a {
        color: var(--link);
    }

    .subtitle,
    .location,
    .rule,
    .muted {
        color: var(--muted);
    }

    .url {
        overflow-wrap: anywhere;
        font-family: monospace;
    }

    .summary {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin: 24px 0;
    }

    .stat {
        flex: 1;
        min-width: 125px;
        border: 1px solid var(--border);
        padding: 15px;
        border-radius: 8px;
        background: var(--panel);
    }

    .stat strong {
        display: block;
        font-size: 26px;
    }

    .error-text {
        color: var(--error);
    }

    .warning-text {
        color: var(--warning);
    }

    .info-text {
        color: var(--info);
    }

    .success {
        color: var(--success);
        padding: 16px;
        border: 1px solid var(--border);
        border-radius: 6px;
    }

    .toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 16px;
        padding: 12px 0;
    }

    .toolbar label {
        cursor: pointer;
    }

    button, input {
        font: inherit;
    }

    button {
        border: 1px solid var(--border);
        background: var(--panel);
        color: var(--foreground);
        border-radius: 6px;
        padding: 7px 12px;
        cursor: pointer;
    }

    button:hover {
        opacity: .8;
    }

    #search {
        padding: 9px 12px;
        border: 1px solid var(--border);
        border-radius: 6px;
        background: var(--background);
        color: var(--foreground);
        width: 100%;
        max-width: 450px;
    }

    .messages {
        padding: 0;
        list-style: none;
    }

    .message {
        border: 1px solid var(--border);
        border-left: 4px solid;
        border-radius: 6px;
        padding: 16px;
        margin: 14px 0;
    }

    .message.error {
        border-left-color: var(--error);
    }

    .message.warning {
        border-left-color: var(--warning);
    }

    .message.info {
        border-left-color: var(--info);
    }

    .message-heading {
        display: flex;
        align-items: baseline;
        flex-wrap: wrap;
        gap: 8px;
    }

    .badge {
        font-size: 12px;
        font-weight: 700;
        text-transform: uppercase;
    }

    .error .badge {
        color: var(--error);
    }

    .warning .badge {
        color: var(--warning);
    }

    .info .badge {
        color: var(--info);
    }

    .message-number {
        color: var(--muted);
        font-size: 12px;
    }

    .location {
        font-size: 13px;
        margin-bottom: 6px;
    }

    .rule {
        margin-top: 10px;
        font-size: 11px;
        font-family: monospace;
    }

    .snippet,
    .source {
        border: 1px solid var(--border);
        background: var(--panel);
        border-radius: 5px;
        overflow-x: auto;
        padding: 8px 0;
        font: 13px/1.7 ui-monospace,
              SFMono-Regular, Consolas, monospace;
    }

    .code-line {
        display: flex;
        min-width: max-content;
        padding-right: 12px;
    }

    .line-number {
        display: inline-block;
        flex-shrink: 0;
        width: 65px;
        padding-right: 16px;
        text-align: right;
        color: var(--muted);
        text-decoration: none;
        user-select: none;
    }

    code {
        white-space: pre;
        font: inherit;
    }

    .highlighted,
    .source-line:target {
        background: var(--highlight);
    }

    .source-line:target {
        outline: 1px solid var(--warning);
        scroll-margin-top: 60px;
    }

    details > summary {
        cursor: pointer;
        font-weight: 600;
    }

    footer {
        margin-top: 40px;
        border-top: 1px solid var(--border);
        padding-top: 16px;
        font-size: 13px;
        color: var(--muted);
    }

    [hidden] {
        display: none !important;
    }
</style>
</head>

<body>
<main>

    <h1>DOM HTML Checker</h1>

    <p class="subtitle">
        Live DOM validation report
    </p>

    <p>
        <strong>Document:</strong>
        <span class="url">${escapeHTML(pageURL)}</span>
    </p>

    <p class="muted">
        Checked on ${escapeHTML(new Date().toLocaleString())}.
        Inspected ${elements.length} HTML elements.
    </p>

    <div class="summary">
        <div class="stat error-text">
            <strong>${counts.error}</strong>
            Errors
        </div>

        <div class="stat warning-text">
            <strong>${counts.warning}</strong>
            Warnings
        </div>

        <div class="stat info-text">
            <strong>${counts.info}</strong>
            Info
        </div>

        <div class="stat">
            <strong>${lines.length}</strong>
            DOM lines
        </div>
    </div>

    ${counts.error === 0 ? `
        <p class="success">
            No errors found by the implemented validation rules.
        </p>
    ` : ""}

    <h2>Validation messages</h2>

    <div class="toolbar">
        <label>
            <input type="checkbox"
                   data-filter="error" checked>
            Errors
        </label>

        <label>
            <input type="checkbox"
                   data-filter="warning" checked>
            Warnings
        </label>

        <label>
            <input type="checkbox"
                   data-filter="info" checked>
            Info
        </label>

        <button id="copy-report">
            Copy report
        </button>

        <button id="save-report">
            Save report
        </button>
    </div>

    <input id="search"
           type="search"
           aria-label="Search validation messages"
           placeholder="Search validation messages...">

    <p id="visible-count" class="muted"></p>

    <ol class="messages">
        ${messages.map(renderMessage).join("")}
    </ol>

    ${messages.length === 0 ? `
        <p>No validation messages were generated.</p>
    ` : ""}

    <h2>Document source</h2>

    <p class="muted">
        Line numbers refer to a formatted snapshot of the
        live DOM, not the original HTML response.
    </p>

    <details id="source-details">
        <summary>Show complete DOM source</summary>

        <div class="toolbar">
            <button id="copy-source">
                Copy HTML
            </button>
        </div>

        <div class="source">
            ${sourceHTML}
        </div>
    </details>

    <footer>
        DOM HTML Checker · Local, heuristic validation.
        Not an official W3C service.
        No document data is transmitted externally.
    </footer>

</main>
</body>
</html>`;

    report.document.open();
    report.document.write(html);
    report.document.close();

    // ----------------------------------------
    // 11. Report interactions
    // ----------------------------------------

    const rd = report.document;

    function updateFilters() {
        const enabled = [
            ...rd.querySelectorAll("[data-filter]:checked")
        ].map(input => input.dataset.filter);

        const query = rd.getElementById("search")
            .value.toLowerCase().trim();

        let visible = 0;

        rd.querySelectorAll(".message").forEach(el => {
            const matches =
                enabled.includes(el.dataset.severity) &&
                el.textContent.toLowerCase().includes(query);

            el.hidden = !matches;

            if (matches) visible++;
        });

        rd.getElementById("visible-count").textContent =
            "Showing " + visible +
            " of " + messages.length + " messages.";
    }

    rd.querySelectorAll("[data-filter]").forEach(input => {
        input.addEventListener("change", updateFilters);
    });

    rd.getElementById("search").addEventListener(
        "input",
        updateFilters
    );

    rd.addEventListener("click", event => {
        const link = event.target.closest('a[href^="#L"]');

        if (link) {
            rd.getElementById("source-details").open = true;

            event.preventDefault();

            const target = rd.getElementById(
                link.getAttribute("href").slice(1)
            );

            if (target) {
                report.location.hash = target.id;

                target.scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });
            }
        }
    });

    function plainReport() {
        return [
            "DOM HTML Checker",
            pageURL,
            "",
            counts.error + " errors, " +
            counts.warning + " warnings, " +
            counts.info + " informational messages",
            "",
            ...messages.map((msg, index) => [
                (index + 1) + ". " +
                    msg.severity.toUpperCase() +
                    ": " + msg.text,
                ...msg.locations.flatMap(n => {
                    const start = Math.max(1, n - 2);
                    const end = Math.min(lines.length, n + 2);
                    const result = [];

                    for (let i = start; i <= end; i++) {
                        result.push(
                            (i === n ? "> " : "  ") +
                            i + " | " + lines[i - 1]
                        );
                    }

                    return result;
                }),
                ""
            ].join("\n"))
        ].join("\n");
    }

    async function copyText(text, button) {
        try {
            await report.navigator.clipboard.writeText(text);
        } catch {
            const textarea = rd.createElement("textarea");
            textarea.value = text;
            rd.body.appendChild(textarea);
            textarea.select();

            let copied = false;

            try {
                copied = rd.execCommand("copy");
            } catch {}

            textarea.remove();

            if (!copied) {
                report.prompt("Copy the following text:", text);
                return;
            }
        }

        const original = button.textContent;
        button.textContent = "Copied!";

        report.setTimeout(() => {
            button.textContent = original;
        }, 1500);
    }

    rd.getElementById("copy-report").addEventListener(
        "click",
        event => copyText(plainReport(), event.currentTarget)
    );

    rd.getElementById("copy-source").addEventListener(
        "click",
        event => copyText(
            lines.join("\n"),
            event.currentTarget
        )
    );

    rd.getElementById("save-report").addEventListener(
        "click",
        () => {
            const blob = new report.Blob(
                [plainReport()],
                { type: "text/plain;charset=utf-8" }
            );

            const url = report.URL.createObjectURL(blob);
            const link = rd.createElement("a");

            link.href = url;
            link.download = "dom-validation-report.txt";

            rd.body.appendChild(link);
            link.click();
            link.remove();

            report.setTimeout(
                () => report.URL.revokeObjectURL(url),
                1000
            );
        }
    );

    updateFilters();
})();
