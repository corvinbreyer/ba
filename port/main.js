const tests = {
  imagesMissingAlt() {
    const images = [...__bar_all("img")];
    const missingAlt = images.filter(img => !img.hasAttribute("alt"));

    return {
      id: 'R1012',
      reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-1-1-1b-alternativtexte-fuer-grafiken-und-objekte', 'Prüfschritt aufrufen'],
      reqInfo: ['Prüfschritt 9.1.1.1b', 'Alternativtexte für Grafiken und Objekte'],
      title: "<i class='ti ti-photo-x'></i> Bilder ohne Alt-Tag",
      status: missingAlt.length === 0 ? "pass" : "fail",
      content: missingAlt.length === 0
        ? "Alle Bilder haben ein vorhandenes <code>alt</code>-Attribut."
        : `
          <p><strong>${missingAlt.length}</strong> Bild(er) besitzen kein <code>alt</code>-Attribut.</p>
          <ol>
            ${missingAlt.slice(0, 15).map((img, i) => `
              <li>Element: <code>${__bar_escapeHtml(img.outerHTML.slice(0, 200))}</code><br>
              Quelle: <a href="${__bar_escapeHtml(img.src)}" target="_blank">${__bar_escapeHtml(img.src.slice(0, 200))}</a><br>
              Position: <code>${getDomPath(img)}</code>${img.hasAttribute('src') ? `<br>
              <img src="${img.src}" height="100">` : ''}</li>
            `).join("")}
          </ol>
          ${missingAlt.length > 15 ? "<p>Es werden nur die ersten 15 Probleme angezeigt.</p>" : ""}
        `
    };
  },

  imagesEmptyAlt() {
    const images = [...__bar_all("img")];
    const emptyAltImages = images.filter(img => img.hasAttribute("alt") && img.getAttribute("alt").trim() === "");

    return {
      id: 'R1013',
      reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-1-1-1c-leere-alt-attribute-fuer-layoutgrafiken', 'Prüfschritt aufrufen'],
      reqInfo: ['Prüfschritt 9.1.1.1c', 'Leere alt-Attribute für Layoutgrafiken'],
      title: "<i class='ti ti-photo-question'></i> Bilder mit leerem Alt-Tag",
      status: emptyAltImages.length === 0 ? "pass" : "check",
      content: emptyAltImages.length === 0
        ? "<p>Alle Alt-Texte in Bildern sind befüllt.</p>"
        : `
          <p><strong>${emptyAltImages.length}</strong> ${emptyAltImages.length == 1 ? 'Bild hat' : 'Bilder haben'} einen leeren <code>alt</code>-Tag. ${emptyAltImages.length == 1 ? 'Dieses Bild darf' : 'Diese Bilder dürfen'} daher <strong>keinen wichtigen Informationsgehalt</strong> besitzen, da diese${emptyAltImages.length == 1 ? 's' : ''} als Schmuckbild${emptyAltImages.length == 1 ? '' : 'er'} interpretiert ${emptyAltImages.length == 1 ? 'wird' : 'werden'}.<br>Bitte kontrolliere, ob das so korrekt ist.</p>
          <ol>
            ${emptyAltImages.slice(0, 15).map((img, i) => `
              <li>Quelle: <a href="${__bar_escapeHtml(img.src)}" target="_blank">${__bar_escapeHtml(img.src.slice(0, 200))}</a><br>
              Element: <code>${__bar_escapeHtml(img.outerHTML.slice(0, 200))}</code><br>
              Position: <code>${getDomPath(img)}</code>${img.hasAttribute('src') ? `<br>
              <img src="${img.src}" height="100">` : ''}</li>
            `).join("")}
          </ol>
          ${emptyAltImages.length > 15 ? "<p>Es werden nur die ersten 15 Probleme angezeigt.</p>" : ""}
        `
    };
  },

  linksWithoutText() {
    const links = [...__bar_all("a")];

    const isHidden = (el) => {
      if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;

      const style = window.getComputedStyle(el);

      return (
        el.hidden ||
        el.getAttribute("aria-hidden") === "true" ||
        style.display === "none" ||
        style.visibility === "hidden"
      );
    };

    const getVisibleText = (el) => {
      if (!el) return "";

      let text = "";

      const walk = (node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          text += node.textContent;
          return;
        }

        if (node.nodeType !== Node.ELEMENT_NODE) return;

        if (isHidden(node)) return;

        for (const child of node.childNodes) {
          walk(child);
        }
      };

      walk(el);

      return text.trim();
    };

    const getAriaLabelledByText = (el) => {
      const labelledBy = el.getAttribute("aria-labelledby");
      if (!labelledBy) return "";

      return labelledBy
        .split(/\s+/)
        .map(id => document.getElementById(id))
        .filter(Boolean)
        .map(labelEl => getVisibleText(labelEl) || labelEl.textContent.trim())
        .join(" ")
        .trim();
    };

    const getImageAltText = (el) => {
      return [...el.querySelectorAll("img, input[type='image']")]
        .filter(img => !isHidden(img))
        .map(img => img.getAttribute("alt"))
        .filter(alt => alt && alt.trim())
        .join(" ")
        .trim();
    };

    const getSvgTitleText = (el) => {
      return [...el.querySelectorAll("svg title")]
        .filter(title => !isHidden(title.closest("svg")))
        .map(title => title.textContent.trim())
        .filter(Boolean)
        .join(" ")
        .trim();
    };

    const getTitleAttributeText = (el) => {
      return (el.getAttribute("title") || "").trim();
    };

    const getAccessibleName = (a) => {
      // 1. aria-labelledby has high priority
      const labelledByText = getAriaLabelledByText(a);
      if (labelledByText) return labelledByText;

      // 2. aria-label
      const ariaLabel = (a.getAttribute("aria-label") || "").trim();
      if (ariaLabel) return ariaLabel;

      // 3. Visible text content
      const visibleText = getVisibleText(a);
      if (visibleText) return visibleText;

      // 4. Image alt text inside link
      const imageAltText = getImageAltText(a);
      if (imageAltText) return imageAltText;

      // 5. SVG title inside link
      const svgTitleText = getSvgTitleText(a);
      if (svgTitleText) return svgTitleText;

      // 6. title attribute fallback
      // Technically can contribute to accessible name,
      // but it is not ideal as the only label.
      const titleText = getTitleAttributeText(a);
      if (titleText) return titleText;

      return "";
    };

    const badLinks = links.filter(a => !getAccessibleName(a));

    return {
      id: 'R1244',
      reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-2-4-4-aussagekraeftige-linktexte', 'Prüfschritt aufrufen'],
      reqInfo: ['Prüfschritt 9.2.4.4', 'Aussagekräftige Linktexte'],
      title: "<i class='ti ti-link'></i> Links ohne zugänglichen Namen",
      status: badLinks.length === 0 ? "pass" : "fail",
      content: badLinks.length === 0
        ? "<p>Keine Links ohne zugänglichen Namen gefunden.</p>"
        : `
          <p><strong>${badLinks.length}</strong> Link${badLinks.length == 1 ? '' : 's'} scheinen keinen zugänglichen Namen zu haben.</p>
          <p>Ein Link sollte üblicherweise einen sichtbaren Text haben. Links können auch mit Text-Alternativen versehen werden, wie beispielsweise <code>aria-label</code>, <code>aria-labelledby</code>, <code>alt</code>-Texten oder einem SVG <code>title</code>.</p>
          <ol>
            ${badLinks.slice(0, 20).map(a => `
              <li>
                Element: <code>${__bar_escapeHtml(a.outerHTML.slice(0, 200))}</code><br>
                Link zu: <a href="${__bar_escapeHtml(a.href)}" target="_blank">${__bar_escapeHtml(a.href.slice(0, 200))}</a><br>
                Position: <code>${getDomPath(a)}</code>
                <details class="clone">
                  <summary><p class="toggleText">Element anzeigen</p></summary>
                  <div class="inline-content details-content">
                    <div class="clonedElement">${cloneEl(a)}</div>
                  </div>
                </details>
              </li>
            `).join("")}
          </ol>
        `
    };
  },

  checkHeadings() {
    const headings = [...__bar_all("h1, h2, h3, h4, h5, h6")];
    const jumps = [];

    if (headings.length <= 0) {
      return {
        id: 'R1031',
        reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-1-3-1a-html-strukturelemente-fuer-ueberschriften', 'Prüfschritt aufrufen'],
        reqInfo: ['Prüfschritt 9.1.3.1a', 'HTML-Strukturelemente für Überschriften'],
        title: "<i class='ti ti-h-3'></i> Sprünge in Überschriften",
        status: "check",
        content: `<p>Es wurden keine Überschriften oder ähnliche Elemente auf der Seite gefunden. Sollte es sich um eine inhaltsreiche Seite handeln, sollte dies vermieden werden.</p>`
      };
    }

    const head1s = [...__bar_all('h1')];
    let h1res = ['check', 'Es wurden keine H1 Überschriften auf der Seite gefunden. Dies verstößt nicht gegen die WCAG Richtlinien, ist aber auch nicht ideal oder empfohlen; vor allem, da andere Überschriften auf der Seite existieren.'];
    if (head1s.length == 1) h1res = ['pass', `Es wurde eine H1 Überschrift auf der Seite gefunden: <strong>${head1s[0].textContent}</strong>. Dies bildet das übliche Verhalten von Webseiten ab.`];
    if (head1s.length > 1) h1res = ['check', 'Es wurde mehr als eine H1 Überschrift auf der Seite gefunden. Dies verstößt nicht gegen die WCAG-Richtlinien, doch ist eine Seite mit nur einer H1 Überschrift häufig einfacher zu verstehen.'];

    for (let i = 1; i < headings.length; i++) {
      const previous = headings[i - 1];
      const current = headings[i];

      const previousLevel = Number(previous.tagName.substring(1));
      const currentLevel = Number(current.tagName.substring(1));

      if (currentLevel > previousLevel + 1) {
        jumps.push({
          from: previous,
          to: current,
          fromLevel: previousLevel,
          toLevel: currentLevel
        });
      }
    }

    let prevHLevel = +headings[0].tagName.substring(1);
    let headingList_content = (headings.length === 0)
        ? "<p>Keine Überschriften auf der Seite gefunden.</p>"
        : `
          <p><strong>${headings.length}</strong> Überschriften gefunden.</p>
          <ol>
            ${headings.map((el, i) => {
              const level = parseInt(el.tagName.substring(1), 10);
              const text = (el.textContent || "").trim() || "(no text)";
              const indent = (level - 1) * 16;
              const isJump = (level > (prevHLevel + 1));
              prevHLevel = level;

              return `
                <li style="margin-left:${indent}px" ${isJump ? 'class="highlight-temp"' : ''}>
                  <strong>&lt;h${level}&gt;</strong> ${__bar_escapeHtml(text)}
                </li>
              `;
            }).join("")}
          </ol>
        `;

    let headingJumps_content = (jumps.length === 0)
        ? "<p>Keine Sprünge in Überschriften gefunden.</p>"
        : `
          <p><strong>${jumps.length}</strong> Sprünge in Überschriften gefunden.</p>
          <ol>
            ${jumps.slice(0, 15).map((jump, i) => `
              <li>
                <strong>Sprung von &lt;h${jump.fromLevel}&gt; zu &lt;h${jump.toLevel}&gt;</strong><br>
                <strong>"${__bar_escapeHtml((jump.from.textContent || "").trim() || "[ohne Text]")}"</strong> zu <strong>"${__bar_escapeHtml((jump.to.textContent || "").trim() || "[ohne Text]")}"</strong><br>
                Position: <code>${__bar_escapeHtml(getDomPath(jump.to))}</code>
                <details class="clone">
                  <summary><p class="toggleText">Element anzeigen</p></summary>
                  <div class="inline-content details-content">
                    <div class="clonedElement">${cloneEl(jump.to)}</div>
                  </div>
                </details>
              </li>
            `).join("")}
          </ol>
          ${jumps.length > 15 ? "<p>Es werden nur die ersten 15 Probleme angezeigt.</p>" : ""}
        `;

    const invalidHeadings = [...document.querySelectorAll('*')]
      .filter(el => /^h\d+$/i.test(el.tagName))
      .filter(el => {
        const level = Number(el.tagName.slice(1));
        return level < 1 || level > 6;
      });

    let invalidHeadings_content = (invalidHeadings.length === 0)
        ? ''
        : `
          <p><strong>${invalidHeadings.length}</strong> invalide Überschriften gefunden.</p>
          <ol>
            ${invalidHeadings.slice(0, 15).map((el, i) => `
              <li>
                <strong>Ungültiges Element: &lt;${el.tagName.toLowerCase()}&gt;</strong><br>
                <strong>"${el.textContent}"</strong><br>
                Position: <code>${__bar_escapeHtml(getDomPath(el))}</code>
                <details class="clone">
                  <summary><p class="toggleText">Element anzeigen</p></summary>
                  <div class="inline-content details-content">
                    <div class="clonedElement">${cloneEl(el)}</div>
                  </div>
                </details>
              </li>
            `).join("")}
          </ol>
          ${invalidHeadings.length > 15 ? "<p>Es werden nur die ersten 15 Probleme angezeigt.</p>" : ""}
        `;

    let resStatus = jumps.length === 0 ? (headings.length === 0 ? "check" : "pass") : "fail"; //maybe the headings.length fork is obsolete but oh well
    if (resStatus == 'pass') resStatus = h1res[0]; //set status to "h1 check status" if "heading jumps check" passed

    return {
      id: 'R1031',
      reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-1-3-1a-html-strukturelemente-fuer-ueberschriften', 'Prüfschritt aufrufen'],
      reqInfo: ['Prüfschritt 9.1.3.1a', 'HTML-Strukturelemente für Überschriften'],
      title: "<i class='ti ti-h-3'></i> Sprünge in Überschriften",
      status: resStatus,
      content: `<p>${h1res[1]}</p>
      ${invalidHeadings_content}
      ${headingJumps_content}
        <details>
          <summary><p class="toggleText">Alle ${headings.length} Überschriften anzeigen</code></p></summary>
          ${headingList_content}
        </details>
      `
    };
  },

  checkIds() {
    const visible = (el) => {
      if (!el || !el.isConnected) return false;
      if (el.hidden || el.getAttribute("aria-hidden") === "true") return false;

      const style = window.getComputedStyle(el);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        style.opacity === "0"
      ) {
        return false;
      }

      if (!el.offsetParent && style.position !== "fixed") return false;

      return true;
    };

    const elementsWithId = Array.from(__bar_all("[id]")).filter(visible);

    const idMap = new Map();
    const emptyElements = [];

    elementsWithId.forEach((el) => {
      const id = el.getAttribute("id") || "";

      if (!id.trim()) {
        emptyElements.push(el);
        return;
      }

      if (!idMap.has(id)) {
        idMap.set(id, []);
      }

      idMap.get(id).push(el);
    });

    const duplicateIds = Array.from(idMap.entries())
      .filter(([, elements]) => elements.length > 1);

    const issueCount = duplicateIds.length + emptyElements.length;

    let status = "pass";
    if (issueCount > 0) status = "fail";

    let content = "<p>Keine Probleme mit IDs gefunden.</p>";

    if (issueCount > 0) {
      content = "";
      content += `<p>Doppelte IDs: <strong>${duplicateIds.length}</strong><br>
      Leere IDs: <strong>${emptyElements.length}</strong></p>`;

      if (duplicateIds.length > 0) {
        content += duplicateIds.map(([key, elements]) => {
          return `
            <h4>Doppelte IDs: <code>#${key}</code></h4>
            <p>Es wurden ${elements.length} Elemente mit der gesetzten ID <code>#${key}</code> gefunden.</p>
            <details class="clone">
              <summary><p class="toggleText">Elemente anzeigen</p></summary>
              <div class="inline-content details-content">
                ${elements.map(el => `
                  <div class="clonedElement">${cloneEl(el)}</div>
                `).join("")}
              </div>
            </details>
          `;
        }).join("");
      }

      if (emptyElements.length > 0) {
        content += `
          <h4>Leere IDs</h4>
          <details class="clone">
            <summary><p class="toggleText">Elemente anzeigen</p></summary>
            <div class="inline-content details-content">
              ${emptyElements.map(el => `
                <div class="clonedElement">${cloneEl(el)}</div>
              `).join("")}
            </div>
          </details>
        `;
      }
    }

    return {
      id: 'R1411',
      reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-4-1-1-korrekte-syntax', 'Prüfschritt aufrufen'],
      reqInfo: ['Prüfschritt 9.4.1.1', 'Korrekte Syntax'],
      title: "<i class='ti ti-hash'></i> Elemente IDs",
      status,
      content
    };
  },

  checkDuplicateAttributes() {
    const visible = (el) => {
      if (!el || !el.isConnected) return false;
      if (el.hidden || el.getAttribute("aria-hidden") === "true") return false;

      const style = window.getComputedStyle(el);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        style.opacity === "0"
      ) {
        return false;
      }

      if (!el.offsetParent && style.position !== "fixed") return false;

      return true;
    };

    const allVisibleElements = Array.from(__bar_all("*")).filter(visible);
    const affectedElements = [];

    allVisibleElements.forEach((el) => {
      const names = Array.from(el.attributes).map((attr) => attr.name.toLowerCase());
      const counts = new Map();

      names.forEach((name) => {
        counts.set(name, (counts.get(name) || 0) + 1);
      });

      const duplicates = Array.from(counts.entries()).filter(([, count]) => count > 1);

      if (duplicates.length > 0) {
        affectedElements.push(el);
      }
    });

    let status = "pass";
    if (affectedElements.length > 0) status = "fail";

    let content = "<p>Keine doppelten Attribute gefunden.</p>";

    if (affectedElements.length > 0) {
      content = `<p>Elemente mit doppelten Attributen gefunden: ${affectedElements.length}.</p>`;
    }

    return {
      id: 'R1411',
      reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-4-1-1-korrekte-syntax', 'Prüfschritt aufrufen'],
      reqInfo: ['Prüfschritt 9.4.1.1', 'Korrekte Syntax'],
      title: "<i class='ti ti-tags'></i> Doppelte Attribute",
      status,
      content
    };
  },

  checkLandmarks() {
    const LANDMARK_SELECTORS = {
      header: 'header:not([role]), [role="banner"]',
      nav: 'nav:not([role]), [role="navigation"]',
      main: 'main:not([role]), [role="main"]',
      aside: 'aside:not([role]), [role="complementary"]',
      footer: 'footer:not([role]), [role="contentinfo"]'
    };

    function __bar_escapeHtml(value) {
      return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    }

    function isHiddenFromAT(el) {
      return el.hidden || el.getAttribute("aria-hidden") === "true";
    }

    function isVisible(el) {
      if (!el || isHiddenFromAT(el)) return false;

      const style = window.getComputedStyle(el);

      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        style.visibility === "collapse"
      ) {
        return false;
      }

      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }

    function isPageLevelHeaderOrFooter(el) {
      if (!el) return false;

      return !el.closest("article, aside, main, nav, section");
    }

    function getAccessibleName(el) {
      const ariaLabel = el.getAttribute("aria-label");
      if (ariaLabel && ariaLabel.trim()) return ariaLabel.trim();

      const labelledBy = el.getAttribute("aria-labelledby");
      if (labelledBy) {
        const text = labelledBy
          .split(/\s+/)
          .map((id) => __bar_g(id))
          .filter(Boolean)
          .map((node) => (node.textContent || "").trim())
          .filter(Boolean)
          .join(" ");

        if (text) return text;
      }

      return "";
    }

    function getLandmarkElements(type) {
      const elements = Array.from(__bar_all(LANDMARK_SELECTORS[type]));

      if (type === "header" || type === "footer") {
        return elements.filter((el) => {
          const explicitRole = el.getAttribute("role");
          if (explicitRole === "banner" || explicitRole === "contentinfo") {
            return true;
          }

          return isPageLevelHeaderOrFooter(el);
        });
      }

      return elements;
    }

    function hasFocusableTarget(el) {
      if (!el) return false;

      const tag = el.tagName.toLowerCase();
      const tabindex = el.getAttribute("tabindex");

      return (
        ["a", "button", "input", "select", "textarea"].includes(tag) ||
        tabindex !== null
      );
    }

    function getSkipLinks() {
      const links = Array.from(__bar_all('a[href^="#"]'));

      return links
        .map((link) => {
          const href = link.getAttribute("href");
          const id = href && href.length > 1 ? decodeURIComponent(href.slice(1)) : "";
          const target = id ? __bar_g(id) : null;
          const text = (link.textContent || "").trim();

          const looksLikeSkipLink =
            /skip|spring|springen|direkt|inhalt|content|hauptinhalt|main/i.test(text) ||
            /content|main|hauptinhalt|inhalt/i.test(id);

          return {
            link,
            text,
            href,
            target,
            targetVisible: target ? isVisible(target) : false,
            targetFocusable: target ? hasFocusableTarget(target) : false,
            looksLikeSkipLink
          };
        })
        .filter((item) => item.looksLikeSkipLink);
    }

    function getFramesWithoutTitle() {
      return Array.from(__bar_all("frame, iframe"))
        .filter(isVisible)
        .filter((frame) => {
          const title = frame.getAttribute("title");
          return !title || !title.trim();
        });
    }

    const details = Object.keys(LANDMARK_SELECTORS).map((type) => {
      const elements = getLandmarkElements(type);
      const visibleElements = elements.filter(isVisible);

      return {
        type,
        count: elements.length,
        visibleCount: visibleElements.length,
        namedCount:
          type === "nav" || type === "aside"
            ? visibleElements.filter((el) => getAccessibleName(el)).length
            : null,
        elements,
        visibleElements
      };
    });

    const byType = Object.fromEntries(details.map((item) => [item.type, item]));

    const skipLinks = getSkipLinks();
    const workingSkipLinks = skipLinks.filter((item) => item.target && item.targetVisible);
    const framesWithoutTitle = getFramesWithoutTitle();

    const messages = [];
    const notes = [];

    let status = "pass";

    const mainCount = byType.main.visibleCount;
    const navCount = byType.nav.visibleCount;
    const hasWorkingSkipLink = workingSkipLinks.length > 0;
    const hasMainLandmark = mainCount === 1;
    const hasAnyBypassMechanism = hasWorkingSkipLink || hasMainLandmark;

    // Harte Probleme
    if (mainCount > 1) {
      status = "fail";
      messages.push(`Mehrere sichtbare Hauptbereiche gefunden (${mainCount}). Es sollte in der Regel genau einen <code>main</code> bzw. <code>role="main"</code> geben.`);
    }

    if (byType.main.count > 0 && mainCount === 0) {
      status = "fail";
      messages.push(`<code>main</code> bzw. <code>role="main"</code> ist vorhanden, aber nicht sichtbar oder für assistive Technologien verborgen.`);
    }

    if (!hasAnyBypassMechanism) {
      status = "fail";
      messages.push(
        `Kein verlässlicher Mechanismus zum Umgehen wiederholter Blöcke gefunden: weder funktionierender Sprunglink noch sichtbarer <code>main</code>/<code>role="main"</code>.`
      );
    }

    // Wahrscheinliche Prüfpunkte / manuelle Prüfung
    if (status !== "fail") {
      if (!hasWorkingSkipLink) {
        status = "check";
        notes.push(
          `Kein funktionierender Sprunglink zum Hauptinhalt erkannt. Mit Landmarken kann diese Anforderung zwar erfüllt sein, ein sichtbarer/fokussierbarer Skiplink sollte aber manuell geprüft werden.`
        );
      }

      if (navCount === 0) {
        status = "check";
        notes.push(
          `Keine sichtbare Navigation-Landmarke gefunden. Das ist nicht automatisch ein Fehler, wenn die Seite keine wiederkehrende Navigation hat oder ein anderer Bypass-Mechanismus vorhanden ist.`
        );
      }

      if (navCount > 1 && byType.nav.namedCount < navCount) {
        status = "check";
        notes.push(
          `Mehrere sichtbare Navigationsbereiche gefunden, aber nicht alle sind eindeutig benannt. Mehrere <code>nav</code> bzw. <code>role="navigation"</code>-Bereiche sollten unterscheidbare Namen haben.`
        );
      }

      if (byType.aside.visibleCount > 1 && byType.aside.namedCount < byType.aside.visibleCount) {
        status = "check";
        notes.push(
          `Mehrere sichtbare ergänzende Bereiche gefunden, aber nicht alle sind eindeutig benannt.`
        );
      }

      if (byType.header.visibleCount === 0) {
        notes.push(`Kein seitenweiter <code>header</code>/<code>role="banner"</code> gefunden. Nicht automatisch ein Fehler.`);
        if (status === "pass") status = "check";
      }

      if (byType.footer.visibleCount === 0) {
        notes.push(`Kein seitenweiter <code>footer</code>/<code>role="contentinfo"</code> gefunden. Nicht automatisch ein Fehler.`);
        if (status === "pass") status = "check";
      }
    }

    // Frames / iframes: eher eigener Teilaspekt
    if (framesWithoutTitle.length > 0) {
      if (status === "pass") status = "check";
      notes.push(
        `${framesWithoutTitle.length} sichtbare(s) <code>iframe</code>/<code>frame</code>-Element(e) ohne <code>title</code>-Attribut gefunden.`
      );
    }

    if (skipLinks.length > 0 && workingSkipLinks.length === 0) {
      status = "fail";
      messages.push(
        `Sprunglink-Kandidat(en) gefunden, aber kein Ziel ist vorhanden und sichtbar.`
      );
    }

    const summaryList = details
      .map((item) => {
        const label = `<code>${__bar_escapeHtml(item.type)}</code>`;
        let base = `${label}: gefunden <strong>${item.count}</strong>, sichtbar <strong>${item.visibleCount}</strong>`;

        if (item.namedCount !== null && item.visibleCount > 1) {
          base += `, benannt <strong>${item.namedCount}</strong>`;
        }

        return base;
      })
      .join("<br>");

    const skipLinkSummary =
      `Sprunglink-Kandidaten: <strong>${skipLinks.length}</strong>, funktionierend: <strong>${workingSkipLinks.length}</strong>`;

    const frameSummary =
      `Sichtbare Frames/iFrames ohne Titel: <strong>${framesWithoutTitle.length}</strong>`;

    const allMessages = [...messages, ...notes];

    let msgOutHead = "Keine Probleme";
    if (status === "check") msgOutHead = "Manuell prüfen / Anmerkungen";
    if (status === "fail") msgOutHead = "Probleme";

    const msgOutput = allMessages.length
      ? `<h4>${msgOutHead}</h4><ul>${allMessages.map((msg) => `<li>${msg}</li>`).join("")}</ul>`
      : `<p>Es wurde ein plausibler Mechanismus zum Umgehen wiederholter Blöcke gefunden.</p>`;

    return {
      id: "R1241",
      reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-2-4-1-bereiche-ueberspringbar', 'Prüfschritt aufrufen'],
      reqInfo: ['Prüfschritt 9.2.4.1', 'Bereiche überspringbar'],
      title: "<i class='ti ti-template'></i> Landmarken / Blöcke umgehen",
      status,
      content: `
        <p>${summaryList}<br>${skipLinkSummary}<br>${frameSummary}</p>
        ${msgOutput}
      `
    };
  },

  pruefeLangAttribut() {
    const htmlEl = document.documentElement;
    const hasLang = htmlEl && htmlEl.hasAttribute("lang");
    const langValue = hasLang ? String(htmlEl.getAttribute("lang") || "").trim() : "";

    let status = "pass";
    let content = "Das <code>&lt;html&gt;</code>-Element hat ein gesetztes und nicht-leeres <code>lang</code>-Attribut.";

    if (!htmlEl) {
      status = "fail";
      content = "Es konnte kein <code>&lt;html&gt;</code>-Element gefunden werden. Dies gehört zu den Grundbausteinen einer Seite und sollte immer vorhanden sein.";
    } else if (!hasLang) {
      status = "fail";
      content = `Attribut <code>lang</code> fehlt für das <code>&lt;html&gt;</code>-Element. Dies ist wichtig, damit beispielsweise Screenreader wissen, in welcher Sprache die Seite primär ist.`;
    } else if (!langValue) {
      status = "fail";
      content = `Das <code>&lt;html&gt;</code>-Element hat ein leeres <code>lang</code>-Attribut. Ein korrekt ausgefüllter Wert ist wichtig, damit beispielsweise Screenreader wissen, in welcher Sprache die Seite primär ist.`;
    }

    content = `<p>${content}</p>`;

    return {
      id: 'R1311',
      reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-3-1-1-hauptsprache-angegeben', 'Prüfschritt aufrufen'],
      reqInfo: ['Prüfschritt 9.3.1.1', 'Hauptsprache angegeben'],
      title: "<i class='ti ti-language'></i> lang-Attribut prüfen",
      status,
      content
    };
  },

  pruefeAutocompleteAttribute() {
    const selector = "input, textarea, select";
    const allElements = Array.from(__bar_all(selector));

    const ignoredInputTypes = new Set([
      "hidden",
      "submit",
      "reset",
      "button",
      "image",
      "file",
      "range",
      "color",
      "checkbox",
      "radio",
      "search"
    ]);

    const candidateInputTypes = new Set([
      "text",
      "email",
      "tel",
      "url",
      "password",
      "number",
      "date",
      "month",
      "week",
      "time",
      "datetime-local"
    ]);

    const validAutocompleteTokens = new Set([
      "name",
      "honorific-prefix",
      "given-name",
      "additional-name",
      "family-name",
      "honorific-suffix",
      "nickname",
      "username",
      "new-password",
      "current-password",
      "one-time-code",
      "organization-title",
      "organization",
      "street-address",
      "address-line1",
      "address-line2",
      "address-line3",
      "address-level4",
      "address-level3",
      "address-level2",
      "address-level1",
      "country",
      "country-name",
      "postal-code",
      "cc-name",
      "cc-given-name",
      "cc-additional-name",
      "cc-family-name",
      "cc-number",
      "cc-exp",
      "cc-exp-month",
      "cc-exp-year",
      "cc-csc",
      "cc-type",
      "transaction-currency",
      "transaction-amount",
      "language",
      "bday",
      "bday-day",
      "bday-month",
      "bday-year",
      "sex",
      "url",
      "photo",
      "tel",
      "tel-country-code",
      "tel-national",
      "tel-area-code",
      "tel-local",
      "tel-local-prefix",
      "tel-local-suffix",
      "tel-extension",
      "email",
      "impp"
    ]);

    const purposeRules = [
      {
        key: "email",
        expected: "email",
        typeHint: ["email"],
        patterns: [
          /\be-?mail\b/i,
          /\bemail\b/i,
          /\bmail\b/i
        ]
      },
      {
        key: "tel",
        expected: "tel",
        typeHint: ["tel"],
        patterns: [
          /\btelefon\b/i,
          /\bphone\b/i,
          /\btel\b/i,
          /\bmobile\b/i,
          /\bmobil\b/i,
          /\bhandy\b/i
        ]
      },
      {
        key: "given-name",
        expected: "given-name",
        patterns: [
          /\bvorname\b/i,
          /\bfirst.?name\b/i,
          /\bgiven.?name\b/i
        ]
      },
      {
        key: "family-name",
        expected: "family-name",
        patterns: [
          /\bnachname\b/i,
          /\blast.?name\b/i,
          /\bsurname\b/i,
          /\bfamily.?name\b/i
        ]
      },
      {
        key: "name",
        expected: "name",
        patterns: [
          /\bvoller?\s+name\b/i,
          /\bfull.?name\b/i,
          /\bname\b/i
        ]
      },
      {
        key: "username",
        expected: "username",
        patterns: [
          /\bbenutzername\b/i,
          /\busername\b/i,
          /\blogin\b/i,
          /\buser.?id\b/i
        ]
      },
      {
        key: "current-password",
        expected: "current-password",
        typeHint: ["password"],
        patterns: [
          /\bpasswort\b/i,
          /\bpassword\b/i
        ]
      },
      {
        key: "organization",
        expected: "organization",
        patterns: [
          /\bfirma\b/i,
          /\bunternehmen\b/i,
          /\bcompany\b/i,
          /\borganization\b/i,
          /\borganis(?:ation|ation)\b/i
        ]
      },
      {
        key: "street-address",
        expected: "street-address",
        patterns: [
          /\bstra(?:ß|ss)e\b/i,
          /\bstreet\b/i,
          /\baddress\b/i,
          /\badresse\b/i
        ]
      },
      {
        key: "address-level2",
        expected: "address-level2",
        patterns: [
          /\bort\b/i,
          /\bstadt\b/i,
          /\bcity\b/i,
          /\btown\b/i
        ]
      },
      {
        key: "postal-code",
        expected: "postal-code",
        patterns: [
          /\bplz\b/i,
          /\bzip\b/i,
          /\bpostal\b/i,
          /\bpostleitzahl\b/i
        ]
      },
      {
        key: "country-name",
        expected: "country-name",
        patterns: [
          /\bland\b/i,
          /\bcountry\b/i
        ]
      },
      {
        key: "cc-name",
        expected: "cc-name",
        patterns: [
          /\bkarteninhaber\b/i,
          /\bcardholder\b/i,
          /\bname on card\b/i
        ]
      },
      {
        key: "cc-number",
        expected: "cc-number",
        patterns: [
          /\bkreditkarte\b/i,
          /\bcard.?number\b/i,
          /\bkartennummer\b/i,
          /\bcc-?number\b/i
        ]
      },
      {
        key: "cc-exp",
        expected: "cc-exp",
        patterns: [
          /\bablaufdatum\b/i,
          /\bexpiry\b/i,
          /\bexpiration\b/i,
          /\bgültig bis\b/i
        ]
      },
      {
        key: "cc-csc",
        expected: "cc-csc",
        patterns: [
          /\bcvv\b/i,
          /\bcvc\b/i,
          /\bcsc\b/i,
          /\bsicherheitscode\b/i
        ]
      },
      {
        key: "bday",
        expected: "bday",
        patterns: [
          /\bgeburtsdatum\b/i,
          /\bdate of birth\b/i,
          /\bbirthday\b/i
        ]
      }
    ];

    const exclusionPatterns = [
      /\bi am human\b/i,
      /\bnot a robot\b/i,
      /\bcaptcha\b/i,
      /\bsecurity check\b/i,
      /\bsicherheitsabfrage\b/i,
      /\bsearch\b/i,
      /\bsuche\b/i,
      /\bfilter\b/i,
      /\bkommentar\b/i,
      /\bcomment\b/i,
      /\bnachricht\b/i,
      /\bmessage\b/i,
      /\bfeedback\b/i,
      /\bquantity\b/i,
      /\bmenge\b/i,
      /\bcoupon\b/i,
      /\bgutschein\b/i,
      /\bpromo\b/i,
      /\bvoucher\b/i,
      /\bkundennummer\b/i,
      (/\bcustomer.?number\b/i),
      (/\bclient.?id\b/i),
      (/\baccount.?number\b/i),
      (/\bvertragsnummer\b/i)
    ];

    function getFieldText(el) {
      const parts = [];

      const id = el.getAttribute("id");
      if (id) {
        try {
          const label = document.querySelector(`label[for="${CSS.escape(id)}"]`);
          if (label && label.textContent) parts.push(label.textContent);
        } catch (e) {}
      }

      const wrappingLabel = el.closest("label");
      if (wrappingLabel && wrappingLabel.textContent) {
        parts.push(wrappingLabel.textContent);
      }

      const ariaLabel = el.getAttribute("aria-label");
      if (ariaLabel) parts.push(ariaLabel);

      const ariaLabelledBy = el.getAttribute("aria-labelledby");
      if (ariaLabelledBy) {
        ariaLabelledBy.split(/\s+/).forEach(function (refId) {
          const ref = __bar_g(refId);
          if (ref && ref.textContent) parts.push(ref.textContent);
        });
      }

      const placeholder = el.getAttribute("placeholder");
      if (placeholder) parts.push(placeholder);

      const name = el.getAttribute("name");
      if (name) parts.push(name);

      if (id) parts.push(id);

      return parts.join(" ").replace(/\s+/g, " ").trim();
    }

    function isRelevantControl(el) {
      if (!el || el.disabled) return false;

      const tag = el.tagName.toLowerCase();

      if (tag === "select") return true;

      if (tag === "textarea") {
        return false;
      }

      if (tag === "input") {
        const type = (el.getAttribute("type") || "text").toLowerCase();
        if (ignoredInputTypes.has(type)) return false;
        return candidateInputTypes.has(type) || type === "";
      }

      return false;
    }

    function isExcludedByContext(el, fieldText) {
      if (!fieldText) return false;
      return exclusionPatterns.some(function (pattern) {
        return pattern.test(fieldText);
      });
    }

    function inferPurpose(el, fieldText) {
      const type = (el.getAttribute("type") || "").toLowerCase();

      for (const rule of purposeRules) {
        if (rule.typeHint && rule.typeHint.includes(type)) {
          return rule.expected;
        }
      }

      for (const rule of purposeRules) {
        if (rule.patterns.some(function (pattern) { return pattern.test(fieldText); })) {
          return rule.expected;
        }
      }

      return null;
    }

    function validateAutocompleteValue(value) {
      const normalized = String(value || "").trim().toLowerCase();

      if (!normalized) {
        return { valid: false, normalized: normalized, reason: "Leerer Wert" };
      }

      if (normalized === "on" || normalized === "off") {
        return { valid: true, normalized: normalized, reason: "" };
      }

      const tokens = normalized.split(/\s+/).filter(Boolean);
      let i = 0;

      if (tokens[i] && /^section-[a-z0-9_-]+$/i.test(tokens[i])) i++;
      if (tokens[i] === "shipping" || tokens[i] === "billing") i++;

      let remaining = tokens.slice(i);
      if (!remaining.length) {
        return { valid: false, normalized: normalized, reason: "Kein Feldzweck angegeben" };
      }

      if (remaining[remaining.length - 1] === "webauthn") {
        remaining = remaining.slice(0, -1);
      }

      const fieldToken = remaining.join(" ");

      if (!validAutocompleteTokens.has(fieldToken)) {
        return {
          valid: false,
          normalized: normalized,
          reason: `Unbekannter oder nicht unterstützter Wert "${fieldToken}"`
        };
      }

      return { valid: true, normalized: normalized, reason: "" };
    }

    function matchesExpectedPurpose(normalizedAutocomplete, expected) {
      if (!expected) return true;
      if (normalizedAutocomplete === "on" || normalizedAutocomplete === "off") return false;
      return normalizedAutocomplete === expected || normalizedAutocomplete.endsWith(" " + expected);
    }

    const inspected = [];
    const failures = [];
    const warnings = [];
    const excluded = [];

    allElements.forEach(function (el) {
      if (!isRelevantControl(el)) {
        return;
      }

      const fieldText = getFieldText(el);
      const path = getDomPath(el);

      if (isExcludedByContext(el, fieldText)) {
        excluded.push({
          path: path,
          reason: "Ausgenommen, da das Feld nach Beschriftung/Kontext nicht wie ein personenbezogenes Nutzerfeld wirkt."
        });
        return;
      }

      const expectedPurpose = inferPurpose(el, fieldText);

      if (!expectedPurpose) {
        excluded.push({
          path: path,
          reason: "Nicht geprüft, da kein eindeutiger personenbezogener Eingabezweck erkennbar ist."
        });
        return;
      }

      inspected.push({
        el: el,
        path: path,
        expectedPurpose: expectedPurpose,
        fieldText: fieldText
      });
    });

    inspected.forEach(function (entry) {
      const el = entry.el;
      const path = entry.path;
      const expectedPurpose = entry.expectedPurpose;
      const autocomplete = el.getAttribute("autocomplete");

      if (autocomplete === null) {
        failures.push({
          path: path,
          cloned: cloneEl(el),
          message: `Für dieses personenbezogene Feld fehlt ein autocomplete-Wert. Erwartet wäre z.B. "${expectedPurpose}".`
        });
        return;
      }

      const validation = validateAutocompleteValue(autocomplete);

      if (!validation.valid) {
        failures.push({
          path: path,
          cloned: cloneEl(el),
          message: `Ungültiger autocomplete-Wert "${autocomplete}" (${validation.reason}).`
        });
        return;
      }

      if (!matchesExpectedPurpose(validation.normalized, expectedPurpose)) {
        warnings.push({
          path: path,
          cloned: cloneEl(el),
          message: `autocomplete="${autocomplete}" ist vorhanden, passt aber vermutlich nicht zum erkannten Zweck "${expectedPurpose}".`
        });
        return;
      }
    });

    let status = "pass";

    if (failures.length > 0) {
      status = "fail";
    } else if (warnings.length > 0) {
      status = "check";
    }

    function renderList(items) {
      return `<ol>${items
        .map(
          (item) =>
          `<li><strong>${__bar_escapeHtml(item.message)}</strong><br>
            Position: <code>${__bar_escapeHtml(item.path)}</code><br>
            <details class="clone">
              <summary><p class="toggleText">Element anzeigen</p></summary>
              <div class="inline-content details-content">
                <div class="clonedElement">${item.cloned}</div>
              </div>
            </details>
          </li>`
        )
        .join("")}</ol>`;
    }

    let content = `
    <p>
      Geprüft wurden <strong>${inspected.length}</strong> wahrscheinlich personenbezogene Eingabefelder<br>
      Nicht einbezogen: <strong>${excluded.length}</strong> Felder ohne klaren Personenbezug oder mit erkanntem Sonderzweck.<br>
      Fehler: <strong>${failures.length}</strong><br>Hinweise: <strong>${warnings.length}</strong>
    </p>
    `;

    if (failures.length > 0) {
      content += "<h4>Fehler</h4>" + renderList(failures);
    }

    if (warnings.length > 0) {
      content += "<h4>Hinweise</h4>" + renderList(warnings);
    }

    if (failures.length === 0 && warnings.length === 0 && inspected.length > 0) {
      content += "<p>Für die erkannten personenbezogenen Eingabefelder wurden passende autocomplete-Angaben gefunden.</p>";
    }

    if (inspected.length === 0) {
      content += "<p>Es wurden keine eindeutig personenbezogenen Eingabefelder erkannt, die unter diese Prüfung fallen.</p>";
    }

    return {
      id: 'R2135',
      reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-1-3-5-eingabefelder-zu-nutzerdaten-vermitteln-den-zweck', 'Prüfschritt aufrufen'],
      reqInfo: ['Prüfschritt 9.1.3.5', 'Eingabefelder zu Nutzerdaten vermitteln den Zweck'],
      title: "<i class='ti ti-text-regex-question'></i> Autocomplete-Attribute prüfen",
      status: status,
      content: content
    };
  },

  pruefeFormularBeschriftungen() {
    const selector = [
      'input:not([type="hidden"]):not([type="submit"]):not([type="reset"]):not([type="button"]):not([type="image"])',
      'select',
      'textarea'
    ].join(',');

    const elements = Array.from(__bar_all(selector));

    function isElementVisible(el) {
      if (!el || !(el instanceof Element)) return false;

      const style = window.getComputedStyle(el);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        style.visibility === 'collapse' ||
        parseFloat(style.opacity) === 0
      ) {
        return false;
      }

      if (el.hidden || el.getAttribute('aria-hidden') === 'true') {
        return false;
      }

      const rects = el.getClientRects();
      return rects.length > 0;
    }

    function isTextNodeVisible(textNode) {
      if (!textNode || !textNode.textContent || !textNode.textContent.trim()) {
        return false;
      }

      const parent = textNode.parentElement;
      if (!parent || !isElementVisible(parent)) {
        return false;
      }

      const range = document.createRange();
      range.selectNodeContents(textNode);

      const rects = range.getClientRects();
      return rects.length > 0;
    }

    function getVisibleTextFromElement(el) {
      if (!el || !isElementVisible(el)) return '';

      const walker = document.createTreeWalker(
        el,
        NodeFilter.SHOW_TEXT,
        {
          acceptNode(node) {
            return node.textContent.trim()
              ? NodeFilter.FILTER_ACCEPT
              : NodeFilter.FILTER_REJECT;
          }
        }
      );

      const parts = [];
      let node;

      while ((node = walker.nextNode())) {
        if (isTextNodeVisible(node)) {
          parts.push(node.textContent.trim());
        }
      }

      return parts.join(' ').replace(/\s+/g, ' ').trim();
    }

    function getLabelByFor(el) {
      if (!el.id) return null;

      const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (!label) return null;

      const text = getVisibleTextFromElement(label);
      if (!text) return null;

      return {
        type: 'label[for]',
        text,
        source: label
      };
    }

    function getWrappingLabel(el) {
      const label = el.closest('label');
      if (!label) return null;

      const text = getVisibleTextFromElement(label);
      if (!text) return null;

      return {
        type: 'wrapping label',
        text,
        source: label
      };
    }

    function getAriaLabelledby(el) {
      const value = el.getAttribute('aria-labelledby');
      if (!value) return null;

      const ids = value.trim().split(/\s+/).filter(Boolean);
      const texts = [];
      const sources = [];

      ids.forEach((id) => {
        const ref = __bar_g(id);
        if (!ref) return;

        const text = getVisibleTextFromElement(ref);
        if (!text) return;

        texts.push(text);
        sources.push(ref);
      });

      if (!texts.length) return null;

      return {
        type: 'aria-labelledby',
        text: texts.join(' ').replace(/\s+/g, ' ').trim(),
        source: sources[0]
      };
    }

    function getNearbyVisibleText(el) {
      const candidates = [];

      if (el.parentElement) candidates.push(el.parentElement);

      const prev = el.previousElementSibling;
      if (prev) candidates.push(prev);

      let current = el.parentElement;
      let depth = 0;
      while (current && depth < 2) {
        const possible = current.querySelector('legend');
        if (possible) candidates.push(possible);
        current = current.parentElement;
        depth++;
      }

      for (const candidate of candidates) {
        const text = getVisibleTextFromElement(candidate);
        if (!text) continue;

        const cleaned = text.replace(/\s+/g, ' ').trim();
        if (cleaned && cleaned.length <= 200) {
          return {
            type: 'nearby text',
            text: cleaned,
            source: candidate
          };
        }
      }

      return null;
    }

    function getVisibleLabelInfo(el) {
      return (
        getLabelByFor(el) ||
        getWrappingLabel(el) ||
        getAriaLabelledby(el) ||
        getNearbyVisibleText(el)
      );
    }

    const relevantElements = elements.filter(isElementVisible);
    const issues = [];
    const warnings = [];
    const passes = [];

    relevantElements.forEach((el) => {
      const labelInfo = getVisibleLabelInfo(el);
      const domPath = getDomPath(el);

      if (!labelInfo) {
        issues.push(`
          <li>
            <strong>Fehlende Beschriftung</strong><br>
            Keine sichtbare Beschriftung gefunden.<br>
            Position: <code>${__bar_escapeHtml(domPath)}</code><br>
            <details class="clone">
              <summary><p class="toggleText">Element anzeigen</p></summary>
              <div class="inline-content details-content">
                <div class="clonedElement">${cloneEl(el)}</div>
              </div>
            </details>
          </li>
        `);
        return;
      }

      const hasProgrammaticAssociation =
        labelInfo.type === 'label[for]' ||
        labelInfo.type === 'wrapping label' ||
        labelInfo.type === 'aria-labelledby';

      if (!hasProgrammaticAssociation) {
        warnings.push(`
          <li>
            Beschriftung: <strong>"${__bar_escapeHtml(labelInfo.text)}"</strong><br>
            Es wurde nur sichtbarer Text in der Umgebung gefunden, aber keine eindeutige technische Zuordnung per <code>label</code> oder <code>aria-labelledby</code>.<br>
            Position: <code>${__bar_escapeHtml(domPath)}</code><br>
            <details class="clone">
              <summary><p class="toggleText">Element anzeigen</p></summary>
              <div class="inline-content details-content">
                <div class="clonedElement">${cloneEl(el)}</div>
              </div>
            </details>
          </li>
        `);
        return;
      }

      passes.push(`<li><code>${__bar_escapeHtml(domPath)}</code></li>`);
    });

    if (!relevantElements.length) {
      return {
        id: 'R1332',
        reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-3-3-2-beschriftungen-von-formularelementen-vorhanden', 'Prüfschritt aufrufen'],
        reqInfo: ['Prüfschritt 9.3.3.2', 'Beschriftungen von Formularelementen vorhanden'],
        title: "<i class='ti ti-forms'></i> Sichtbare Beschriftungen von Formularelementen",
        status: "pass",
        content: "<p>Es wurden keine sichtbaren relevanten Formularelemente gefunden.</p>"
      };
    }

    let status = "pass";
    if (issues.length) {
      status = "fail";
    } else if (warnings.length) {
      status = "check";
    }

    const summary = `
      <p>
        Geprüfte sichtbare Formularelemente: <strong>${relevantElements.length}</strong><br>
        Mit sichtbarer und technisch zugeordneter Beschriftung: <strong>${passes.length}</strong><br>
        Manuell prüfen: <strong>${warnings.length}</strong><br>
        Ohne erkennbare sichtbare Beschriftung: <strong>${issues.length}</strong>
      </p>
    `;

    const details = `
      ${issues.length ? `<h4>Nicht bestanden</h4><ol>${issues.join('')}</ol>` : ''}
      ${warnings.length ? `<h4>Manuell prüfen</h4><ol>${warnings.join('')}</ol>` : ''}
    `;

    return {
      id: 'R1332',
      reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-3-3-2-beschriftungen-von-formularelementen-vorhanden', 'Prüfschritt aufrufen'],
      reqInfo: ['Prüfschritt 9.3.3.2', 'Beschriftungen von Formularelementen vorhanden'],
      title: "<i class='ti ti-forms'></i> Sichtbare Beschriftungen von Formularelementen",
      status,
      content: summary + details
    };
  },

  pruefeTextKontrast() {
    const MIN_NORMAL_TEXT = 4.5;
    const MIN_LARGE_TEXT = 3.0;

    function parseRgb(color) {
      if (!color || color === "transparent") return null;
      const match = color.match(/rgba?\(([^)]+)\)/i);
      if (!match) return null;

      const parts = match[1].split(",").map(v => parseFloat(v.trim()));
      return {
        r: parts[0],
        g: parts[1],
        b: parts[2],
        a: parts.length >= 4 ? parts[3] : 1
      };
    }

    function blendOver(fg, bg) {
      const alpha = fg.a == null ? 1 : fg.a;
      return {
        r: fg.r * alpha + bg.r * (1 - alpha),
        g: fg.g * alpha + bg.g * (1 - alpha),
        b: fg.b * alpha + bg.b * (1 - alpha),
        a: 1
      };
    }

    function relativeLuminance(rgb) {
      function channel(v) {
        v = v / 255;
        return v <= 0.03928
          ? v / 12.92
          : Math.pow((v + 0.055) / 1.055, 2.4);
      }

      return (
        0.2126 * channel(rgb.r) +
        0.7152 * channel(rgb.g) +
        0.0722 * channel(rgb.b)
      );
    }

    function contrastRatio(color1, color2) {
      const l1 = relativeLuminance(color1);
      const l2 = relativeLuminance(color2);
      const lighter = Math.max(l1, l2);
      const darker = Math.min(l1, l2);
      return (lighter + 0.05) / (darker + 0.05);
    }

    function getEffectiveBackgroundColor(el) {
      let current = el;

      while (current && current !== document.documentElement) {
        const bg = parseRgb(getComputedStyle(current).backgroundColor);

        if (bg && bg.a > 0) {
          if (bg.a < 1) {
            return blendOver(bg, { r: 255, g: 255, b: 255, a: 1 });
          }
          return bg;
        }

        current = current.parentElement;
      }

      return { r: 255, g: 255, b: 255, a: 1 };
    }

    function isVisible(el) {
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();

      return (
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        parseFloat(style.opacity) > 0 &&
        rect.width > 0 &&
        rect.height > 0
      );
    }

    function hasOwnVisibleText(el) {
      return Array.from(el.childNodes)
        .filter(node => node.nodeType === Node.TEXT_NODE)
        .some(node => node.textContent.trim().length > 0);
    }

    function isLargeText(style) {
      const fontSize = parseFloat(style.fontSize);
      const fontWeight = parseInt(style.fontWeight, 10) || 400;
      return fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
    }

    function rgbToHex(rgb) {
      const toHex = value =>
        Math.round(value).toString(16).padStart(2, "0").toUpperCase();

      return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`;
    }

    function simulateColorVisionDeficiency(rgb, type) {
      const matrices = {
        protanopia: [
          [0.567, 0.433, 0.000],
          [0.558, 0.442, 0.000],
          [0.000, 0.242, 0.758]
        ],
        deuteranopia: [
          [0.625, 0.375, 0.000],
          [0.700, 0.300, 0.000],
          [0.000, 0.300, 0.700]
        ],
        tritanopia: [
          [0.950, 0.050, 0.000],
          [0.000, 0.433, 0.567],
          [0.000, 0.475, 0.525]
        ]
      };

      const m = matrices[type];

      return {
        r: Math.min(255, Math.max(0, rgb.r * m[0][0] + rgb.g * m[0][1] + rgb.b * m[0][2])),
        g: Math.min(255, Math.max(0, rgb.r * m[1][0] + rgb.g * m[1][1] + rgb.b * m[1][2])),
        b: Math.min(255, Math.max(0, rgb.r * m[2][0] + rgb.g * m[2][1] + rgb.b * m[2][2])),
        a: 1
      };
    }

    function getColorDeficiencyResults(foreground, background) {
      return ["protanopia", "deuteranopia", "tritanopia"].map(type => {
        const simulatedFg = simulateColorVisionDeficiency(foreground, type);
        const simulatedBg = simulateColorVisionDeficiency(background, type);

        return {
          type,
          ratio: Number(contrastRatio(simulatedFg, simulatedBg).toFixed(2))
        };
      });
    }

    const candidates = Array.from(document.body.querySelectorAll("*"))
      .filter(isVisible)
      .filter(hasOwnVisibleText);

    const failures = [];
    const warnings = [];
    let checked = 0;

    candidates.forEach(el => {
      const style = getComputedStyle(el);
      const textColor = parseRgb(style.color);
      const bgColor = getEffectiveBackgroundColor(el);

      if (!textColor || !bgColor) return;

      const foreground = textColor.a < 1 ? blendOver(textColor, bgColor) : textColor;
      const ratio = Number(contrastRatio(foreground, bgColor).toFixed(2));
      const requiredRatio = isLargeText(style) ? MIN_LARGE_TEXT : MIN_NORMAL_TEXT;
      const cvdResults = getColorDeficiencyResults(foreground, bgColor);

      const passesWcag = ratio >= requiredRatio;
      const passesCvd = cvdResults.every(r => r.ratio >= requiredRatio);

      checked++;

      const item = {
        element: el,
        path: getDomPath(el),
        text: el.innerText.trim().replace(/\s+/g, " ").slice(0, 120),
        contrast: ratio,
        required: requiredRatio,
        textColor: rgbToHex(foreground),
        backgroundColor: rgbToHex(bgColor),
        cvdResults
      };

      if (!passesWcag) {
        failures.push(item);
      } else if (!passesCvd) {
        warnings.push(item);
      }
    });

    const failureHtml = failures.map(item => `<li>
        Text: <strong>${__bar_escapeHtml(item.text)}</strong><br>
        Kontrast: <div style="width: 1rem; height: 1rem; position:relative; margin: 0 0.35rem; display: inline-block; background: ${__bar_escapeHtml(item.backgroundColor)};outline: 1px solid #0008; transform: translateY(0.12rem)"><span style="color:${__bar_escapeHtml(item.textColor)};position:absolute;transform:translate(-50%,-50%);top:50%;left:50%">A</span></div><strong>${item.contrast}:1</strong>,
        erforderlich: <strong>${item.required}:1</strong><br>
        Textfarbe: <div style="width: 1rem; height: 1rem; margin: 0 0.35rem; display: inline-block; background: ${__bar_escapeHtml(item.textColor)};outline: 1px solid #0008; transform: translateY(0.12rem)"></div>${__bar_escapeHtml(item.textColor)},
        Hintergrund: <div style="width: 1rem; height: 1rem; margin: 0 0.35rem; display: inline-block; background: ${__bar_escapeHtml(item.backgroundColor)};outline: 1px solid #0008; transform: translateY(0.12rem)"></div>${__bar_escapeHtml(item.backgroundColor)}<br>
        Element: <code>${__bar_escapeHtml(getElTag(item.element))}</code><br>
        Position: <code>${__bar_escapeHtml(item.path)}</code>
        <details class="clone">
          <summary><p class="toggleText">Element anzeigen</p></summary>
          <div class="inline-content details-content">
            <div class="clonedElement">${cloneEl(item.element)}</div>
          </div>
        </details>
      </li>
    `).join("");

    const warningHtml = warnings.map(item => {
      const simulatedText = item.cvdResults
        .map(r => `${r.type}: ${r.ratio}:1`)
        .join(", ");

      return `<li>
          Text: <strong>${__bar_escapeHtml(item.text)}</strong><br>
          Erforderlicher Kontrast: <strong>${item.required}:1</strong><br>
          Simulierte Kontraste: ${__bar_escapeHtml(simulatedText)}<br>
          Hinweis: Der WCAG-Kontrast ist ausreichend, aber eine vereinfachte Farbfehlsichtigkeits-Simulation ist potenziell auffällig.<br>
          Element: <code>${__bar_escapeHtml(getElTag(item.element))}</code><br>
          Position: <code>${__bar_escapeHtml(item.path)}</code>
          <details class="clone">
            <summary><p class="toggleText">Element anzeigen</p></summary>
            <div class="inline-content details-content">
              <div class="clonedElement">${cloneEl(item.element)}</div>
            </div>
          </details>
        </li>
      `;
    }).join("");

    let status = "pass";
    let content = `
      <p>Geprüfte Textelemente: <strong>${checked}</strong></p>
      <p>Keine Kontrastprobleme gefunden.</p>
    `;

    if (warnings.length > 0) {
      status = "neutral";
      content = `
        <p>Geprüfte Textelemente: <strong>${checked}</strong></p>
        <p>Keine WCAG-Kontrastfehler gefunden, aber <strong>${warnings.length}</strong> potenziell problematische Farbkombinationen.</p>
        <ul>${warningHtml}</ul>
      `;
    }

    if (failures.length > 0) {
      status = "fail";
      content = `
        <p>Geprüfte Textelemente: <strong>${checked}</strong><br>
        Das Script prüft Kontrast rechnerisch. Ob Inhalte wirklich für alle Farbfehlsichtigkeiten verständlich sind, kann automatisiert nur angenähert werden.</p>
        <p><strong>${failures.length}</strong> Textelemente unterschreiten den erforderlichen Helligkeitskontrast.</p>
        ${warnings.length > 0 ? `<p>Zusätzlich: <strong>${warnings.length}</strong> potenziell problematische Farbkombinationen.</p>` : ""}
        <p>WCAG-Farbkontraste können mit <a href="https://tools.corvin.de/contrast/" target="_blank">diesem Werkzeug</a> auch manuell geprüft werden.</p>
        <h4>Kontrastfehler</h4>
        <ul>${failureHtml}</ul>
        ${warnings.length > 0 ? `<h4>Hinweise Farbfehlsichtigkeit</h4><ul>${warningHtml}</ul>` : ""}
      `;
    }

    return {
      id: 'R2143',
      reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-1-4-3-kontraste-von-texten-ausreichend', 'Prüfschritt aufrufen'],
      reqInfo: ['Prüfschritt 9.1.4.3', 'Kontraste von Texten ausreichend'],
      title: "<i class='ti ti-circle-half-2'></i> Text-Kontrast und Farbfehlsichtigkeit",
      status: status,
      content: content
    };
  },

  pruefeTextVergroesserung200() {
    const originalHtmlFontSize = document.documentElement.style.fontSize;
    const originalBodyFontSize = document.body.style.fontSize;

    const issues = [];
    const checkedElements = [];

    function isVisible(el) {
      if (!el || !(el instanceof HTMLElement)) return false;

      const style = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();

      return (
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        style.opacity !== "0" &&
        rect.width > 0 &&
        rect.height > 0
      );
    }

    function hasMeaningfulText(el) {
      if (!el || !el.innerText) return false;

      const text = el.innerText.trim();

      return text.length > 0;
    }

    function getTextPreview(el) {
      const text = (el.innerText || "").trim().replace(/\s+/g, " ");
      return __bar_escapeHtml(text.length > 120 ? text.slice(0, 120) + "…" : text);
    }

    function pxToNumber(value) {
      const parsed = parseFloat(value);
      return Number.isFinite(parsed) ? parsed : 0;
    }

    function hasFixedHeight(style) {
      const height = style.height;
      const maxHeight = style.maxHeight;

      const fixedHeight =
        height &&
        height !== "auto" &&
        height !== "none" &&
        height.endsWith("px");

      const fixedMaxHeight =
        maxHeight &&
        maxHeight !== "none" &&
        maxHeight.endsWith("px");

      return fixedHeight || fixedMaxHeight;
    }

    function hasClippingOverflow(style) {
      return (
        style.overflow === "hidden" ||
        style.overflowX === "hidden" ||
        style.overflowY === "hidden" ||
        style.textOverflow === "ellipsis"
      );
    }

    function elementHasOverflow(el) {
      const tolerance = 2;

      return (
        el.scrollWidth > el.clientWidth + tolerance ||
        el.scrollHeight > el.clientHeight + tolerance
      );
    }

    function isTextLikelyCutOff(el, style) {
      if (!hasMeaningfulText(el)) return false;

      const overflow = elementHasOverflow(el);
      const clipping = hasClippingOverflow(style);
      const fixedHeight = hasFixedHeight(style);

      return overflow && (clipping || fixedHeight);
    }

    function isFontSizeAbsolutePx(style) {
      return style.fontSize && style.fontSize.endsWith("px");
    }

    function collectIssue(el, type, severity, message) {
      issues.push({
        element: el,
        type,
        severity,
        path: getDomPath(el),
        text: getTextPreview(el),
        message
      });
    }

    function scanPage(phase) {
      const elements = Array.from(document.body.querySelectorAll("*"));

      elements.forEach((el) => {
        if (!isVisible(el)) return;
        if (!hasMeaningfulText(el)) return;

        const style = window.getComputedStyle(el);

        checkedElements.push(el);

        if (isTextLikelyCutOff(el, style)) {
          collectIssue(
            el,
            "text-cut-off",
            "fail",
            `Nach Textvergrößerung auf 200% wirkt Text abgeschnitten oder nicht vollständig sichtbar.`
          );
        }

        if (hasClippingOverflow(style) && elementHasOverflow(el)) {
          collectIssue(
            el,
            "overflow-hidden",
            "fail",
            `Element hat überlaufenden Inhalt und verwendet overflow:hidden, overflow-x:hidden, overflow-y:hidden oder text-overflow:ellipsis.`
          );
        }

        if (hasFixedHeight(style) && elementHasOverflow(el)) {
          collectIssue(
            el,
            "fixed-height-overflow",
            "fail",
            `Element hat eine feste Höhe oder max-height in px, und der Inhalt läuft über.`
          );
        }

        if (
          phase === "after-resize" &&
          isFontSizeAbsolutePx(style) &&
          pxToNumber(style.fontSize) < 12
        ) {
          collectIssue(
            el,
            "very-small-text",
            "check",
            `Text ist nach der Vergrößerung weiterhin sehr klein. Prüfen, ob eigene CSS-Regeln die Skalierung verhindern.`
          );
        }
      });
    }

    function uniqueIssues(items) {
      const seen = new Set();

      return items.filter((issue) => {
        const key = issue.type + "|" + issue.path + "|" + issue.message;

        if (seen.has(key)) return false;

        seen.add(key);
        return true;
      });
    }

    try {
      // Ausgangszustand prüfen
      scanPage("before-resize");

      // Textvergrößerung simulieren
      document.documentElement.style.fontSize = "200%";
      document.body.style.fontSize = "200%";

      // Layout-Neuberechnung erzwingen
      document.body.offsetHeight;

      // Zustand nach Vergrößerung prüfen
      scanPage("after-resize");

      const finalIssues = uniqueIssues(issues);

      const failIssues = finalIssues.filter((issue) => issue.severity === "fail");
      const checkIssues = finalIssues.filter((issue) => issue.severity === "check");

      let status = "pass";

      if (failIssues.length > 0) {
        status = "fail";
      } else if (checkIssues.length > 0) {
        status = "check";
      }

      let content = "";

      if (status === "pass") {
        content = `
          <p><strong>Keine offensichtlichen Probleme gefunden.</strong></p>
          <p>Es wurden ${checkedElements.length} sichtbare Textelemente geprüft. Die Seite zeigt bei simulierter Textvergrößerung auf 200% keine klar erkennbaren abgeschnittenen oder überlaufenden Textbereiche.</p>
          <p>Hinweis: Die Prüfung ersetzt keinen manuellen Test. Bitte zusätzlich prüfen, ob alle Inhalte und Funktionen bei 200% Textgröße bedienbar bleiben.</p>
        `;
      } else {
        const maxShown = 15;

        const issueList = finalIssues.slice(0, maxShown).map((issue) => {
          return `
            <li>
              <strong>${__bar_escapeHtml(issue.severity)}: ${__bar_escapeHtml(issue.type)}</strong><br>
              ${__bar_escapeHtml(issue.message)}<br>
              Position: <code>${__bar_escapeHtml(issue.path)}</code><br>
              <em>Text:</em> ${issue.text || "<em>kein Textauszug verfügbar</em>"}
              <details class="clone">
                <summary><p class="toggleText">Element anzeigen</p></summary>
                <div class="inline-content details-content">
                  <div class="clonedElement">${cloneEl(issue.element)}</div>
                </div>
              </details>
            </li>
          `;
        }).join("");

        content = `
          <p><strong>${failIssues.length}</strong> potenzielle Fehler gefunden.<br>
          <strong>${checkIssues.length}</strong> manuell zu prüfende Hinweise gefunden.</p>

          <p>Die Seite wurde mit simulierter Textvergrößerung auf 200% geprüft.<br>
          Besonders kritisch sind Elemente mit abgeschnittenem Text, fester Höhe, verstecktem Overflow oder Ellipsen.</p>
          <p>Dennoch sollte manuell geprüft werden: Sind alle Texte vollständig lesbar? Bleiben Buttons, Formulare, Navigation, etc. vollständig erreichbar und nutzbar?

          <ol>
            ${issueList}
          </ol>

          ${
            finalIssues.length > maxShown
              ? `<p>Es werden nur die ersten ${maxShown} von ${finalIssues.length} Treffern angezeigt.</p>`
              : ""
          }
        `;
      }

      return {
        id: 'R2144',
        reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-1-4-4-text-auf-200-vergroesserbar', 'Prüfschritt aufrufen'],
        reqInfo: ['Prüfschritt 9.1.4.4', 'Text auf 200% vergrößerbar'],
        title: "Text auf 200% vergrößerbar",
        status,
        content
      };
    } finally {
      // Originalzustand wiederherstellen
      document.documentElement.style.fontSize = originalHtmlFontSize;
      document.body.style.fontSize = originalBodyFontSize;
    }
  },

  pruefeTextabstaendeAnpassbar() {
    const TEST_CLASS = "wcag-text-spacing-test";
    const STYLE_ID = "wcag-text-spacing-test-style";

    const results = [];
    const warnings = [];
    const maxReportedItems = 30;

    function isVisible(el) {
      if (!el || !(el instanceof Element)) return false;

      const style = window.getComputedStyle(el);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        style.opacity === "0"
      ) {
        return false;
      }

      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }

    function hasRelevantText(el) {
      if (!el || !el.innerText) return false;

      const text = el.innerText.replace(/\s+/g, " ").trim();
      if (text.length < 2) return false;

      const tag = el.tagName.toLowerCase();

      // Elemente mit relevantem sichtbaren Text
      const textTags = [
        "p", "span", "a", "button", "label", "li", "td", "th",
        "div", "section", "article", "header", "footer", "main",
        "h1", "h2", "h3", "h4", "h5", "h6", "blockquote",
        "figcaption", "summary"
      ];

      return textTags.includes(tag);
    }

    function getTextElements() {
      return Array.from(document.body.querySelectorAll("*"))
        .filter(el => isVisible(el) && hasRelevantText(el));
    }

    function getProblemSnippet(el) {
      const text = (el.innerText || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 120);

      return `
        <li>
          <strong>${__bar_escapeHtml(getDomPath(el))}</strong><br>
          <code>${__bar_escapeHtml(text)}</code>
        </li>
      `;
    }

    function rectsOverlap(a, b) {
      return !(
        a.right <= b.left ||
        a.left >= b.right ||
        a.bottom <= b.top ||
        a.top >= b.bottom
      );
    }

    function getOriginalState(elements) {
      return elements.map(el => {
        const rect = el.getBoundingClientRect();
        return {
          el,
          rect,
          scrollWidth: el.scrollWidth,
          scrollHeight: el.scrollHeight,
          clientWidth: el.clientWidth,
          clientHeight: el.clientHeight,
          overflowX: window.getComputedStyle(el).overflowX,
          overflowY: window.getComputedStyle(el).overflowY
        };
      });
    }

    function injectTextSpacingStyles() {
      const style = document.createElement("style");
      style.id = STYLE_ID;

      /*
        WCAG 1.4.12 Text Spacing:
        - line-height: mindestens 1.5-fach
        - paragraph spacing: mindestens 2-fach der Schriftgröße
        - letter-spacing: mindestens 0.12-fach der Schriftgröße
        - word-spacing: mindestens 0.16-fach der Schriftgröße
      */
      style.textContent = `
        body.${TEST_CLASS},
        body.${TEST_CLASS} *:not(script):not(style):not(noscript):not(svg):not(svg *) {
          line-height: 1.5 !important;
          letter-spacing: 0.12em !important;
          word-spacing: 0.16em !important;
        }

        body.${TEST_CLASS} p,
        body.${TEST_CLASS} li,
        body.${TEST_CLASS} blockquote,
        body.${TEST_CLASS} figcaption,
        body.${TEST_CLASS} dd,
        body.${TEST_CLASS} dt {
          margin-bottom: 2em !important;
        }
      `;

      document.head.appendChild(style);
      document.body.classList.add(TEST_CLASS);
    }

    function removeTextSpacingStyles() {
      document.body.classList.remove(TEST_CLASS);
      const style = document.getElementById(STYLE_ID);
      if (style) style.remove();
    }

    function detectClipping(elements) {
      const clipped = [];

      elements.forEach(el => {
        if (!isVisible(el)) return;

        const style = window.getComputedStyle(el);
        const rect = el.getBoundingClientRect();

        const clipsX =
          ["hidden", "clip"].includes(style.overflowX) &&
          el.scrollWidth > el.clientWidth + 2;

        const clipsY =
          ["hidden", "clip"].includes(style.overflowY) &&
          el.scrollHeight > el.clientHeight + 2;

        const fixedHeightWithOverflow =
          rect.height > 0 &&
          el.scrollHeight > el.clientHeight + 2 &&
          ["hidden", "clip"].includes(style.overflowY);

        if (clipsX || clipsY || fixedHeightWithOverflow) {
          clipped.push(el);
        }
      });

      return clipped;
    }

    function detectHorizontalPageScroll() {
      return document.documentElement.scrollWidth > window.innerWidth + 5;
    }

    function detectSuspiciousFixedSizes(elements) {
      const suspicious = [];

      elements.forEach(el => {
        const style = window.getComputedStyle(el);

        const hasFixedHeight =
          style.height &&
          style.height !== "auto" &&
          style.height !== "0px";

        const hasMaxHeight =
          style.maxHeight &&
          style.maxHeight !== "none" &&
          style.maxHeight !== "0px";

        const hasHiddenOverflow =
          ["hidden", "clip"].includes(style.overflow) ||
          ["hidden", "clip"].includes(style.overflowY) ||
          ["hidden", "clip"].includes(style.overflowX);

        if ((hasFixedHeight || hasMaxHeight) && hasHiddenOverflow) {
          suspicious.push(el);
        }
      });

      return suspicious;
    }

    function detectOverlaps(elements) {
      const overlaps = [];

      const candidates = elements
        .filter(isVisible)
        .map(el => ({
          el,
          rect: el.getBoundingClientRect()
        }))
        .filter(item => item.rect.width > 0 && item.rect.height > 0);

      for (let i = 0; i < candidates.length; i++) {
        for (let j = i + 1; j < candidates.length; j++) {
          const a = candidates[i];
          const b = candidates[j];

          // Parent/Child-Überschneidungen sind normal und sollen ignoriert werden.
          if (a.el.contains(b.el) || b.el.contains(a.el)) continue;

          if (!rectsOverlap(a.rect, b.rect)) continue;

          const overlapWidth =
            Math.min(a.rect.right, b.rect.right) -
            Math.max(a.rect.left, b.rect.left);

          const overlapHeight =
            Math.min(a.rect.bottom, b.rect.bottom) -
            Math.max(a.rect.top, b.rect.top);

          if (overlapWidth > 4 && overlapHeight > 4) {
            overlaps.push([a.el, b.el]);
          }

          if (overlaps.length >= maxReportedItems) return overlaps;
        }
      }

      return overlaps;
    }

    function formatElementList(title, elements) {
      if (!elements.length) return "";

      return `
        <h3>${__bar_escapeHtml(title)}</h3>
        <ul>
          ${elements.slice(0, maxReportedItems).map(getProblemSnippet).join("")}
        </ul>
        ${
          elements.length > maxReportedItems
            ? `<p>Weitere ${elements.length - maxReportedItems} Elemente wurden nicht angezeigt.</p>`
            : ""
        }
      `;
    }

    function formatOverlapList(overlaps) {
      if (!overlaps.length) return "";

      return `
        <h3>Mögliche Überlappungen nach Textabstands-Anpassung</h3>
        <ul>
          ${overlaps.slice(0, maxReportedItems).map(pair => {
            const a = pair[0];
            const b = pair[1];

            return `
              <li>
                <strong>${__bar_escapeHtml(getDomPath(a))}</strong><br>
                überlappt möglicherweise mit<br>
                <strong>${__bar_escapeHtml(getDomPath(b))}</strong>
              </li>
            `;
          }).join("")}
        </ul>
        ${
          overlaps.length > maxReportedItems
            ? `<p>Weitere ${overlaps.length - maxReportedItems} Überlappungen wurden nicht angezeigt.</p>`
            : ""
        }
      `;
    }

    try {
      if (!document.body) {
        return {
          id: 'R2148',
          reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-1-3-5-eingabefelder-zu-nutzerdaten-vermitteln-den-zweck', 'Prüfschritt aufrufen'],
          reqInfo: ['Prüfschritt 9.1.4.12', 'Textabstände anpassbar'],
          title: "Textabstände anpassbar",
          status: "check",
          content: "Die Prüfung konnte nicht ausgeführt werden, da kein <code>body</code>-Element gefunden wurde."
        };
      }

      const textElementsBefore = getTextElements();

      if (!textElementsBefore.length) {
        return {
          id: 'R2148',
          reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-1-3-5-eingabefelder-zu-nutzerdaten-vermitteln-den-zweck', 'Prüfschritt aufrufen'],
          reqInfo: ['Prüfschritt 9.1.4.12', 'Textabstände anpassbar'],
          title: "Textabstände anpassbar",
          status: "check",
          content: "Es wurden keine sichtbaren Textelemente gefunden. Bitte manuell prüfen."
        };
      }

      const originalState = getOriginalState(textElementsBefore);
      const suspiciousFixedSizesBefore = detectSuspiciousFixedSizes(textElementsBefore);

      injectTextSpacingStyles();

      // Layout neu berechnen lassen
      document.body.offsetHeight;

      const textElementsAfter = getTextElements();

      const clippedAfter = detectClipping(textElementsAfter);
      const overlapsAfter = detectOverlaps(textElementsAfter);
      const hasHorizontalScrollAfter = detectHorizontalPageScroll();

      removeTextSpacingStyles();

      const problemCount =
        clippedAfter.length +
        overlapsAfter.length +
        suspiciousFixedSizesBefore.length +
        (hasHorizontalScrollAfter ? 1 : 0);

      if (suspiciousFixedSizesBefore.length) {
        warnings.push(`
          <p>
            Es wurden Elemente mit fester Höhe oder maximaler Höhe und verstecktem Overflow gefunden.
            Solche Container sind häufig problematisch, wenn Textabstände durch Nutzer:innen erhöht werden.
          </p>
        `);
      }

      if (hasHorizontalScrollAfter) {
        warnings.push(`
          <p>
            Nach Anwendung der WCAG-Textabstände entsteht horizontales Scrollen auf Seitenebene.
            Das kann auf abgeschnittene oder nicht umbrechende Inhalte hinweisen.
          </p>
        `);
      }

      let status = "pass";

      if (problemCount > 0) {
        status = "check";
      }

      let content = `
        <p>
          Die Seite wurde mit folgenden Textabständen und Einstellungen geprüft:<br>
          <code>line-height: 1.5</code>, <code>letter-spacing: 0.12em</code>, <code>word-spacing: 0.16em</code>, <code>margin-bottom: 2em</code>
        </p>
        <p>
          Geprüfte sichtbare Textelemente: <strong>${textElementsBefore.length}</strong>
        </p>
      `;

      if (status === "pass") {
        content += `
          <p>
            Es wurden keine offensichtlichen Probleme durch angepasste Textabstände erkannt.
            Eine manuelle Sichtprüfung ist dennoch empfohlen, da Überlappungen und abgeschnittene Inhalte nicht immer zuverlässig automatisiert erkannt werden können.
          </p>
        `;
      } else {
        content += `
          <p>
            Es wurden mögliche Probleme gefunden. Bitte die folgenden Stellen manuell prüfen.
            Nicht jede Auffälligkeit ist automatisch ein WCAG-Verstoß.
          </p>
        `;

        content += warnings.join("");

        content += formatElementList(
          "Möglicherweise abgeschnittener Text nach Textabstands-Anpassung",
          clippedAfter
        );

        content += formatElementList(
          "Elemente mit fester Höhe / verstecktem Overflow",
          suspiciousFixedSizesBefore
        );

        content += formatOverlapList(overlapsAfter);
      }

      return {
        id: 'R2148',
        reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-1-3-5-eingabefelder-zu-nutzerdaten-vermitteln-den-zweck', 'Prüfschritt aufrufen'],
        reqInfo: ['Prüfschritt 9.1.4.12', 'Textabstände anpassbar'],
        title: "Textabstände anpassbar",
        status: status,
        content: content
      };

    } catch (error) {
      removeTextSpacingStyles();

      return {
        id: 'R2148',
        reqLink: ['https://bitvtest.de/pruefschritt/bitv-20-web/bitv-20-web-9-1-3-5-eingabefelder-zu-nutzerdaten-vermitteln-den-zweck', 'Prüfschritt aufrufen'],
        reqInfo: ['Prüfschritt 9.1.4.12', 'Textabstände anpassbar'],
        title: "Textabstände anpassbar",
        status: "check",
        content: `
          <p>Die Prüfung konnte nicht vollständig ausgeführt werden.</p>
          <p><strong>Fehler:</strong> ${__bar_escapeHtml(error.message || String(error))}</p>
        `
      };
    }
  }

};

const __bar_g = elId => document.getElementById(elId);
const __bar_all = cssSel => document.querySelectorAll(cssSel);

function __bar_escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function cloneEl(el, container = null) {
  /*return el.parentElement.outerHTML;*/
  el.classList.add("highlight-temp");
  let parent = el.parentElement;
  if (container) parent = container;
  const html = parent.outerHTML;
  el.classList.remove("highlight-temp");
  /*return html;*/
  const iframe = document.createElement("iframe");
  iframe.srcdoc = `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          * {
            font-family: Arial, sans-serif;
          }
            
          body {
            margin: 16px;
          }

          .highlight-temp {
              border: 3px solid #ff00c8 !important;
              outline-offset: 3px !important;
              box-shadow: 0 0 10px #ff00c877;
              border-radius: 4px;
          }
        </style>
      </head>
      <body>
        ${html}
      </body>
    </html>
  `;

  return iframe.outerHTML;
}

function getSelector(el) {
  if (!el) return "(node)";
  let s = (el.tagName || "").toLowerCase();

  if (el.classList && el.classList.length) {
    s += "." + Array.from(el.classList).slice(0, 6).join(".");
  }

  if (el.id) {
    s += "#" + el.id;
  }

  return (s || "(node)");
}

function getElTag(el) {
  const openingTag = el.cloneNode(false).outerHTML;
  return openingTag.slice(0, openingTag.indexOf('</'));
}

function getDomPath(el, container = null) {
  const parts = [];
  let current = el;
  let depth = 0;
  

  while (current && current.nodeType === 1 && depth < 6) {
    let part = current.tagName.toLowerCase();

    if (current.id) {
      part += `#${current.id}`;
      parts.unshift(part);
      break;
    }

    if (current.classList && current.classList.length) {
      part += "." + [...current.classList].slice(0, 3).join(".");
    }

    let parent = current.parentElement;
    if (container) parent = container;
    
    if (parent) {
      const sameTagSiblings = [...parent.children].filter(
        sibling => sibling.tagName === current.tagName
      );

      if (sameTagSiblings.length > 1) {
        part += `:nth-of-type(${sameTagSiblings.indexOf(current) + 1})`;
      }
    }

    parts.unshift(part);
    current = parent;
    depth++;
  }

  return parts.join(" > ");
}

window.PageAnalyzerTests = tests;