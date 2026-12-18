// Handles payload tab loading, rendering, and dispatching.
// payloads tabs
function loadLastTab() {
    if (user.lastTab == "advanced" && !user.advancedPayloads) {
        // set last tab to tools
        user.lastTab = "tools";
        if (ui.toolsSection) ui.toolsSection.click();
    }
    var targetEl = document.getElementById(user.lastTab);
    if (targetEl) toggleVisibility(targetEl.id, 1);
    var tabEl = document.getElementById(user.lastTab + '-tab');
    if (tabEl) tabEl.setAttribute("aria-selected", "true");
}

function saveLastTab(tab) {
    // Update state
    user.lastTab = tab;
    storage.set('lastTab', tab);

    // Define the map of containers
    var sections = {
        'tools': ui.toolsSection,
        'homebrew': ui.homebrewSection,
        'linux': ui.linuxSection,
        'advanced': ui.advancedPayloadsSection,
        'custom': ui.customPayloadsSection
    };

    // Nuke contents of every section but the active one and custom to free memory
    for (var key in sections) {
        if (sections.hasOwnProperty(key)) {
            if (key !== tab && sections[key] && key !== 'custom') {
                sections[key].innerHTML = '';
            }
        }
    }
}

function Loadpayloads(payload) {
    if (payload.id == "FanThreshold") {
        chooseFanThreshold();
        return;
    }
    if (!isPS4Console()) {
        var inputIp = ui.ps4IpInput ? ui.ps4IpInput.value.trim() : "";
        if (!inputIp || /\s/.test(inputIp)) {
            alert(window.lang.ps4IpInvalid);
            return;
        }

        if (user.ps4Fw == null || user.ps4Fw == 'undefined') {
            if (ui.ps4FwSelect) ui.ps4FwSelect.style.border = "2px solid red";
            return;
        }
        user.ip = inputIp;
    }
    try {
        storage.session.remove('binloader');
        
        if (payload.id == undefined) {
            var payloadFile = ui.customPayloadInput ? ui.customPayloadInput.files[0] : null;
            if (!payloadFile) return;
            customPayload(payloadFile);
        } else {
            payloadRouter(payload);
        }

    } catch (e) {
        alert('Failed to load payload: ' + payload.name + ' | Error: ' + e);
    }
}

function loadFanThreshold(temperature) {
    var supportedTemperatures = {
        "60": true,
        "70": true,
        "80": true,
        "85": true
    };

    if (!Object.prototype.hasOwnProperty.call(supportedTemperatures, temperature)) {
        alert('Invalid fan threshold selection.');
        return;
    }

    toggleVisibility(ui.chooseFanThresholdOverlay.id, false);
    Loadpayloads({
        id: 'FanThreshold' + temperature,
        name: 'Fan Threshold (' + temperature + '°C)',
        specificFW: '4.73 - latest',
        src: payloadsPath + 'fan-thresholds/ps4-fan-threshold' + temperature + '.bin'
    });
}

function renderPayloads(payloads) {
    if (!payloads || !payloads.length) return;

    // Identify the target container
    var firstCategory = payloads[0].category;
    var targetContainer;

    if (firstCategory === 'tools') targetContainer = ui.toolsSection;
    else if (firstCategory === 'homebrew') targetContainer = ui.homebrewSection;
    else if (firstCategory === 'linux') targetContainer = ui.linuxSection;
    else if (firstCategory === 'advanced') targetContainer = ui.advancedPayloadsSection;

    // Clear previous elements to avoid duplication
    if (targetContainer) targetContainer.innerHTML = '';

    for (var i = 0; i < payloads.length; i++) {
        (function (payload) {
            // hide unsupported payloads
            if (hideUnsupportedPayloads) {
                if (typeof user !== 'undefined' && user.ps4Fw) {
                    if (!isPayloadSupported(payload)) {
                        console.log(payload.name + " is not supported on firmware " + user.ps4Fw)
                        return; // Skip rendering this card
                    }
                }
            }

            var payloadCard = document.createElement('div');
            payloadCard.id = payload.id;
            payloadCard.onclick = function () {
                Loadpayloads(payload);
            };
            payloadCard.className = 'payload payload-card relative group cursor-pointer duration-300 transform hover:scale-102';
            payloadCard.dataset.payloadId = payload.id;

            var specificFwHtml = payload.specificFW ? '<span class="fw-pill-badge">FW ' + payload.specificFW + '</span>' : '<span></span>';
            var categoryIconSvg = getPayloadCategoryIcon(payload.category);

            payloadCard.innerHTML =
                '<button class="w-full payloadContainer">' +
                '<div class="bg-gray-800 border border-white/20 rounded-xl h-full">' +
                '<div class="payload-card-top">' +
                '<div class="payload-card-identity">' +
                '<span class="payload-icon-wrap">' + categoryIconSvg + '</span>' +
                '<div>' +
                '<h3 class="text-start font-bold text-white text-base">' + payload.name + '</h3>' +
                '<p class="text-start text-cyan-300" style="font-size: 0.74rem; margin-top: 2px;">' + payload.author + '</p>' +
                '</div>' +
                '</div>' +
                '<span class="px-2 py-1 rounded-full text-xs border ' + getPayloadCategoryClass(payload.category) + '">' +
                payload.category +
                '</span>' +
                '</div>' +
                '<p class="text-start text-white/70 text-sm leading-relaxed">' + payload.description + '</p>' +
                '<div class="payload-card-meta">' +
                specificFwHtml +
                '<span class="payload-run-hint">PS4</span>' +
                '</div>' +
                '</div>' +
                '</button>';

            switch (payload.category) {
                case "tools":
                    if (ui.toolsSection) ui.toolsSection.appendChild(payloadCard);
                    break;
                case "homebrew":
                    if (ui.homebrewSection) ui.homebrewSection.appendChild(payloadCard);
                    break;
                case "linux":
                    if (ui.linuxSection) ui.linuxSection.appendChild(payloadCard);
                    break;
                case "advanced":
                    if (ui.advancedPayloadsSection) ui.advancedPayloadsSection.appendChild(payloadCard);
                    break;
                default:
                    if (ui.toolsSection) ui.toolsSection.appendChild(payloadCard);
                    break;
            }
        })(payloads[i]);
    }
}

function loadAdvancedPayloads() {
    if (user.advancedPayloads) {
        // its true, check the box, show tab and load the payloads
        if (ui.advancedPayloadsInput) ui.advancedPayloadsInput.checked = true;
        if (ui.advancedPayloadsContainer) toggleVisibility(ui.advancedPayloadsContainer.id, 1);
        var advancedPayloads = [];
        if (typeof payloadsList !== 'undefined') {
            for (var i = 0; i < payloadsList.length; i++) {
                if (payloadsList[i].category === 'advanced') {
                    advancedPayloads.push(payloadsList[i]);
                }
            }
        }
        renderPayloads(advancedPayloads);
    }
}

function getPayloadCategoryClass(category) {
    switch (category) {
        case 'tools': return 'category-tools';
        case 'homebrew': return 'category-homebrew';
        case 'linux': return 'category-linux';
        case 'advanced': return 'category-advanced';
        default: return '';
    }
}

function getPayloadCategoryIcon(category) {
    switch (category) {
        case 'tools':
            return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>';
        case 'homebrew':
            return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>';
        case 'linux':
            return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>';
        case 'advanced':
            return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/></svg>';
        default:
            return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>';
    }
}

/**
 * Checks if userFW is supported according to payload.specificFW string.
 * Works with rules like: "5.05, 7.00 - 8.50, 9.00 - latest"
 */
function isPayloadSupported(payload) {
    var userFW = parseFloat(getPs4FwVersion() || user.ps4Fw);
    if (!userFW) return false;

    // If payload has explicit specificFW string
    if (payload.specificFW.trim() == "") return true;
    // Replace 'latest' with max firmware supported
    var rawStr = payload.specificFW.replace(/latest/gi, commonMax);
    var rules = rawStr.split(',');

    for (var i = 0; i < rules.length; i++) {
        var rule = rules[i].trim();

        if (rule.indexOf('-') !== -1) {
            // Range: "9.00 - 14.00"
            var parts = rule.split('-');
            var minVal = parseFloat(parts[0]);
            var maxVal = parseFloat(parts[1]);

            if (userFW >= minVal && userFW <= maxVal) {
                return true;
            }
        } else {
            // Single match: "5.05"
            if (userFW == parseFloat(rule)) {
                return true;
            }
        }
    }
    return false;
}