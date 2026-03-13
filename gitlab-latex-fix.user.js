// ==UserScript==
// @name         GitLab Math Content Inline Fix
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Remove overflow-x: auto and display: inline-block declarations from .math-content-inline class in stylesheets
// @author       YourName
// @match        *://*/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function() {
    'use strict';

    const processedSheets = new WeakSet();

    function selectorContainsMathClass(selectorText) {
        if (!selectorText) return false;
        return /\.math-content-inline(?![\w-])/.test(selectorText);
    }

    function removePropsFromRules(rules) {
        if (!rules) return;
        for (let rule of rules) {
            try {
                if (rule.type === CSSRule.STYLE_RULE) {
                    const styleRule = rule;
                    if (selectorContainsMathClass(styleRule.selectorText)) {
                        const style = styleRule.style;
                        if (style.getPropertyValue('overflow-x').trim().toLowerCase() === 'auto') {
                            style.removeProperty('overflow-x');
                        }
                        if (style.getPropertyValue('display').trim().toLowerCase() === 'inline-block') {
                            style.removeProperty('display');
                        }
                    }
                }
                else if (rule.type === CSSRule.MEDIA_RULE) {
                    removePropsFromRules(rule.cssRules);
                }
                else if (rule.type === CSSRule.SUPPORTS_RULE) {
                    removePropsFromRules(rule.cssRules);
                }
            } catch (e) {
                console.debug('Error processing CSS rule:', e);
            }
        }
    }

    function processStyleSheet(sheet) {
        if (!sheet || processedSheets.has(sheet)) return;
        try {
            const rules = sheet.cssRules;
            if (rules) {
                removePropsFromRules(rules);
                processedSheets.add(sheet);
            }
        } catch (e) {
            console.debug('Cannot access stylesheet (possibly cross-origin):', e);
        }
    }

    function processAllStyleSheets() {
        const sheets = Array.from(document.styleSheets);
        sheets.forEach(sheet => processStyleSheet(sheet));
    }

    function handleNewStyleNode(node) {
        if (node.nodeName === 'STYLE') {
            const sheet = node.sheet;
            if (sheet) processStyleSheet(sheet);
        }
        else if (node.nodeName === 'LINK' && node.rel && node.rel.toLowerCase() === 'stylesheet') {
            if (node.sheet) {
                processStyleSheet(node.sheet);
            } else {
                node.addEventListener('load', () => {
                    if (node.sheet) processStyleSheet(node.sheet);
                }, { once: true });
            }
        }
    }

    processAllStyleSheets();

    const observer = new MutationObserver(mutations => {
        mutations.forEach(mutation => {
            if (mutation.type === 'childList') {
                mutation.addedNodes.forEach(node => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        handleNewStyleNode(node);
                    }
                });
            }
        });
    });

    const head = document.head || document.documentElement;
    if (head) {
        observer.observe(head, { childList: true, subtree: true });
    }

    window.addEventListener('popstate', () => {
        setTimeout(processAllStyleSheets, 100);
    });
})();
