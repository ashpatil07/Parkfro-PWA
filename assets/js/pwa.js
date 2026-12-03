
"use strict";

/* ==========================================
   PARKFRO PWA - INSTALLATION ENGINE
   Version: 1.0.0
========================================== */

window.ParkfroPWA = (function () {

    /* ======================================
       1. APPLICATION STATE
    ====================================== */

    let deferredInstallPrompt = null;

    let registration = null;

    let waitingWorker = null;

    let initialized = false;

    let isUpdating = false;

    let updateBanner = null;

    let installBtn = null;

    let installDialog = null;

    let installInstructions = null;

    let closeInstallDialog = null;


    /* ======================================
       2. DEVICE DETECTION
    ====================================== */

    function getPlatform() {

        const userAgent =
            navigator.userAgent || "";

        const platform =
            navigator.platform || "";

        const isIOS =

            /iPhone|iPad|iPod/i.test(userAgent) ||

            (
                platform === "MacIntel" &&
                navigator.maxTouchPoints > 1
            );

        if (isIOS) {

            return "ios";

        }

        if (/Android/i.test(userAgent)) {

            return "android";

        }

        if (/Mac/i.test(platform)) {

            return "macos";

        }

        return "desktop";

    }


    /* ======================================
       3. STANDALONE MODE
    ====================================== */

    function isStandalone() {

        return (

            window.matchMedia(
                "(display-mode: standalone)"
            ).matches ||

            navigator.standalone === true

        );

    }


    /* ======================================
       4. BROWSER SUPPORT
    ====================================== */

    function supportsServiceWorker() {

        return (

            window.isSecureContext &&

            "serviceWorker" in navigator

        );

    }


    /* ======================================
       5. INSTALL BUTTON VISIBILITY
    ====================================== */

    function updateInstallButton() {

        if (!installBtn) {

            return;

        }

        installBtn.hidden = isStandalone();

    }


    /* ======================================
       6. INSTALLATION INSTRUCTIONS
    ====================================== */

    function getInstallInstructions() {

        const platform = getPlatform();

        if (platform === "ios") {

            return (

                "1. Open Parkfro in Safari.\n\n" +

                "2. Tap the Share icon.\n\n" +

                "3. Select Add to Home Screen. " +

                "If available, enable Open as Web App.\n\n" +

                "4. Tap Add to install Parkfro."

            );

        }

        if (platform === "android") {

            return (

                "1. Open Parkfro in Chrome.\n\n" +

                "2. Tap the three-dot browser menu.\n\n" +

                "3. Select Install app or " +

                "Add to Home screen, if available.\n\n" +

                "4. Follow the installation instructions."

            );

        }

        if (platform === "macos") {

            return (

                "In Chrome or Edge, open the browser " +

                "menu and look for Install Parkfro " +

                "or an installation option.\n\n" +

                "In supported versions of Safari, " +

                "select File > Add to Dock."

            );

        }

        return (

            "1. Open Parkfro in Chrome or Edge.\n\n" +

            "2. Look for the install icon in the " +

            "address bar or browser menu.\n\n" +

            "3. Select Install Parkfro, if available."

        );

    }


    /* ======================================
       7. SHOW INSTALLATION DIALOG
    ====================================== */

    function showInstallInstructions() {

        const instructions =
            getInstallInstructions();

        if (

            installDialog &&

            installInstructions &&

            typeof installDialog.showModal === "function"

        ) {

            installInstructions.textContent =
                instructions;

            if (!installDialog.open) {

                installDialog.showModal();

            }

        } else {

            window.alert(instructions);

        }

    }


    /* ======================================
       8. HANDLE INSTALLATION REQUEST
    ====================================== */

    async function install() {

        if (isStandalone()) {

            updateInstallButton();

            return;

        }

        if (!deferredInstallPrompt) {

            showInstallInstructions();

            return;

        }

        const promptEvent =
            deferredInstallPrompt;

        deferredInstallPrompt = null;

        try {

            await promptEvent.prompt();

            const choice =
                await promptEvent.userChoice;

            console.info(

                "[Parkfro PWA] Installation choice:",

                choice.outcome

            );

            if (choice.outcome === "accepted") {

                console.info(

                    "[Parkfro PWA] Installation accepted."

                );

            }

        } catch (error) {

            console.warn(

                "[Parkfro PWA] Installation prompt failed:",

                error

            );

            showInstallInstructions();

        }

    }


    /* ======================================
       9. INSTALLATION EVENT LISTENERS
    ====================================== */

    function bindInstallationEvents() {

        window.addEventListener(

            "beforeinstallprompt",

            function (event) {

                event.preventDefault();

                deferredInstallPrompt = event;

                updateInstallButton();

                console.info(

                    "[Parkfro PWA] Installation prompt available."

                );

            }

        );

        window.addEventListener(

            "appinstalled",

            function () {

                deferredInstallPrompt = null;

                if (installBtn) {

                    installBtn.hidden = true;

                }

                console.info(

                    "[Parkfro PWA] Application installed."

                );

                document.dispatchEvent(

                    new CustomEvent(

                        "parkfro:installed",

                        {

                            detail: {

                                platform: getPlatform(),

                                timestamp:
                                    new Date().toISOString()

                            }

                        }

                    )

                );

            }

        );

        const displayMode = window.matchMedia(

            "(display-mode: standalone)"

        );

        if (displayMode.addEventListener) {

            displayMode.addEventListener(

                "change",

                updateInstallButton

            );

        } else if (displayMode.addListener) {

            displayMode.addListener(

                updateInstallButton

            );

        }

    }


    /* ======================================
       10. CREATE UPDATE NOTIFICATION
    ====================================== */

    function createUpdateBanner() {

        if (updateBanner) {

            return updateBanner;

        }

        const style =
            document.createElement("style");

        style.id = "pfPwaUpdateStyles";

        style.textContent = `

            .pf-update-banner {

                position: fixed;

                left: 50%;

                bottom: max(
                    24px,
                    env(safe-area-inset-bottom)
                );

                transform: translateX(-50%);

                width: calc(100% - 32px);

                max-width: 440px;

                padding: 18px;

                border: 1px solid #e5e5e5;

                border-radius: 16px;

                background: #ffffff;

                color: #111111;

                box-shadow:
                    0 8px 32px rgba(0,0,0,.16);

                z-index: 99999;

                font-family:
                    -apple-system,
                    BlinkMacSystemFont,
                    Arial,
                    sans-serif;

                box-sizing: border-box;

            }

            .pf-update-banner[hidden] {

                display: none !important;

            }

            .pf-update-banner h3 {

                margin: 0 0 8px;

                font-size: 16px;

                font-weight: 700;

            }

            .pf-update-banner p {

                margin: 0 0 16px;

                color: #737373;

                font-size: 13px;

                line-height: 1.5;

            }

            .pf-update-actions {

                display: flex;

                gap: 10px;

            }

            .pf-update-actions button {

                flex: 1;

                min-height: 44px;

                padding: 10px 14px;

                border-radius: 24px;

                font: inherit;

                font-size: 13px;

                font-weight: 600;

                cursor: pointer;

            }

            .pf-update-now {

                background: #000000;

                color: #ffffff;

                border: 1px solid #000000;

            }

            .pf-update-later {

                background: #ffffff;

                color: #111111;

                border: 1px solid #d4d4d4;

            }

            .pf-update-actions button:disabled {

                opacity: .6;

                cursor: wait;

            }

        `;

        document.head.appendChild(style);

        updateBanner =
            document.createElement("section");

        updateBanner.id = "pfUpdateBanner";

        updateBanner.className =
            "pf-update-banner";

        updateBanner.hidden = true;

        updateBanner.setAttribute(

            "aria-labelledby",

            "pfUpdateTitle"

        );

        updateBanner.innerHTML = `

            <h3 id="pfUpdateTitle">

                Parkfro update available

            </h3>

            <p id="pfUpdateMessage"
               role="status">

                A new version of Parkfro is ready.
                Updating will reload this screen.

            </p>

            <div class="pf-update-actions">

                <button type="button"
                        class="pf-update-later"
                        id="pfUpdateLater">

                    Later

                </button>

                <button type="button"
                        class="pf-update-now"
                        id="pfUpdateNow">

                    Update now

                </button>

            </div>

        `;

        document.body.appendChild(updateBanner);

        updateBanner.querySelector(

            "#pfUpdateLater"

        ).addEventListener(

            "click",

            function () {

                updateBanner.hidden = true;

            }

        );

        updateBanner.querySelector(

            "#pfUpdateNow"

        ).addEventListener(

            "click",

            applyUpdate

        );

        return updateBanner;

    }


    /* ======================================
       11. SHOW AVAILABLE UPDATE
    ====================================== */

    function showUpdateNotification(worker) {

        if (!worker) {

            return;

        }

        waitingWorker = worker;

        createUpdateBanner();

        updateBanner.hidden = false;

        console.info(

            "[Parkfro PWA] New version available."

        );

    }


    /* ======================================
       12. APPLY APPLICATION UPDATE
    ====================================== */

    function applyUpdate() {

        const worker =

            registration && registration.waiting

                ? registration.waiting

                : waitingWorker;

        if (!worker || worker.state !== "installed") {

            if (updateBanner) {

                updateBanner.hidden = true;

            }

            return;

        }

        if (isUpdating) {

            return;

        }

        isUpdating = true;

        const banner =
            createUpdateBanner();

        const updateNow =
            banner.querySelector("#pfUpdateNow");

        const updateLater =
            banner.querySelector("#pfUpdateLater");

        const message =
            banner.querySelector("#pfUpdateMessage");

        updateNow.disabled = true;

        updateLater.disabled = true;

        updateNow.textContent = "Updating...";

        message.textContent =
            "Preparing the latest version of Parkfro.";

        try {

            worker.postMessage({

                type: "SKIP_WAITING"

            });

        } catch (error) {

            resetUpdateState();

            console.error(

                "[Parkfro PWA] Update failed:",

                error

            );

        }

        window.setTimeout(

            function () {

                if (isUpdating) {

                    resetUpdateState();

                }

            },

            15000

        );

    }


    /* ======================================
       13. RESET UPDATE STATE
    ====================================== */

    function resetUpdateState() {

        isUpdating = false;

        if (!updateBanner) {

            return;

        }

        const updateNow =
            updateBanner.querySelector("#pfUpdateNow");

        const updateLater =
            updateBanner.querySelector("#pfUpdateLater");

        const message =
            updateBanner.querySelector("#pfUpdateMessage");

        updateNow.disabled = false;

        updateLater.disabled = false;

        updateNow.textContent = "Update now";

        message.textContent =

            "The update could not finish automatically. " +

            "Please try again or reopen Parkfro.";

    }


    /* ======================================
       14. MONITOR SERVICE WORKER
    ====================================== */

    function monitorWorker(worker) {

        if (!worker) {

            return;

        }

        function checkState() {

            console.info(

                "[Parkfro PWA] Worker state:",

                worker.state

            );

            if (

                worker.state === "installed" &&

                navigator.serviceWorker.controller

            ) {

                showUpdateNotification(worker);

            }

            if (worker.state === "redundant") {

                console.warn(

                    "[Parkfro PWA] Worker installation failed " +

                    "or the worker was replaced."

                );

            }

        }

        worker.addEventListener(

            "statechange",

            checkState

        );

        checkState();

    }


    /* ======================================
       15. REGISTER SERVICE WORKER
    ====================================== */

    async function registerServiceWorker() {

        if (!supportsServiceWorker()) {

            console.warn(

                "[Parkfro PWA] Service workers require " +

                "HTTPS or localhost."

            );

            return null;

        }

        try {

            registration =

                await navigator.serviceWorker.register(

                    "./sw.js",

                    {

                        scope: "./",

                        updateViaCache: "none"

                    }

                );

            console.info(

                "[Parkfro PWA] Service worker registered:",

                registration.scope

            );

            if (

                registration.waiting &&

                navigator.serviceWorker.controller

            ) {

                showUpdateNotification(

                    registration.waiting

                );

            }

            if (registration.installing) {

                monitorWorker(

                    registration.installing

                );

            }

            registration.addEventListener(

                "updatefound",

                function () {

                    monitorWorker(

                        registration.installing

                    );

                }

            );

            return registration;

        } catch (error) {

            console.error(

                "[Parkfro PWA] Registration failed:",

                error

            );

            return null;

        }

    }


    /* ======================================
       16. CONTROLLER CHANGE
    ====================================== */

    function bindControllerChange() {

        if (!supportsServiceWorker()) {

            return;

        }

        navigator.serviceWorker.addEventListener(

            "controllerchange",

            function () {

                console.info(

                    "[Parkfro PWA] Service worker controller changed."

                );

                if (isUpdating) {

                    isUpdating = false;

                    window.location.reload();

                }

            }

        );

    }


    /* ======================================
       17. CHECK FOR UPDATES
    ====================================== */

    async function checkForUpdates() {

        if (!registration) {

            return false;

        }

        try {

            await registration.update();

            if (registration.waiting) {

                showUpdateNotification(

                    registration.waiting

                );

            }

            console.info(

                "[Parkfro PWA] Update check completed."

            );

            return true;

        } catch (error) {

            console.warn(

                "[Parkfro PWA] Update check failed:",

                error

            );

            return false;

        }

    }


    /* ======================================
       18. SERVICE WORKER VERSION
    ====================================== */

    async function getVersion() {

        if (!supportsServiceWorker()) {

            return null;

        }

        const worker =

            navigator.serviceWorker.controller ||

            (registration && registration.active);

        if (!worker) {

            return null;

        }

        return new Promise(function (resolve) {

            const channel =
                new MessageChannel();

            const timeout = window.setTimeout(

                function () {

                    channel.port1.close();

                    resolve(null);

                },

                5000

            );

            channel.port1.onmessage =

                function (event) {

                    window.clearTimeout(timeout);

                    channel.port1.close();

                    resolve(event.data);

                };

            try {

                worker.postMessage(

                    {

                        type: "GET_VERSION"

                    },

                    [channel.port2]

                );

            } catch (error) {

                window.clearTimeout(timeout);

                channel.port1.close();

                resolve(null);

            }

        });

    }


    /* ======================================
       19. DIAGNOSTICS
    ====================================== */

    async function getStatus() {

        const version =
            await getVersion();

        return {

            platform: getPlatform(),

            standalone: isStandalone(),

            secureContext: window.isSecureContext,

            serviceWorkerSupported:
                supportsServiceWorker(),

            serviceWorkerRegistered:
                registration !== null,

            serviceWorkerActive:

                !!(
                    registration &&
                    registration.active
                ),

            pageControlled:

                supportsServiceWorker() &&

                !!navigator.serviceWorker.controller,

            installPromptAvailable:

                deferredInstallPrompt !== null,

            updateAvailable:

                !!(
                    registration &&
                    registration.waiting
                ),

            online: navigator.onLine,

            cacheVersion:

                version ? version.version : null

        };

    }


    /* ======================================
       20. INITIALIZATION
    ====================================== */

    function init() {

        if (initialized) {

            return;

        }

        initialized = true;

        installBtn =
            document.getElementById("installBtn");

        installDialog =
            document.getElementById("installDialog");

        installInstructions =
            document.getElementById("installInstructions");

        closeInstallDialog =
            document.getElementById("closeInstallDialog");

        if (installBtn) {

            installBtn.addEventListener(

                "click",

                install

            );

        }

        if (closeInstallDialog && installDialog) {

            closeInstallDialog.addEventListener(

                "click",

                function () {

                    installDialog.close();

                }

            );

        }

        updateInstallButton();

        bindControllerChange();

        registerServiceWorker();

        window.addEventListener(

            "pageshow",

            updateInstallButton

        );

        console.info(

            "[Parkfro PWA] Installation engine initialized."

        );

    }


    /* ======================================
       21. PUBLIC API
    ====================================== */

    bindInstallationEvents();

    return {

        init,

        install,

        getPlatform,

        isStandalone,

        supportsServiceWorker,

        checkForUpdates,

        getVersion,

        getStatus

    };

})();


/* ==========================================
   INITIALIZE PARKFRO PWA
========================================== */

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        window.ParkfroPWA.init,

        {

            once: true

        }

    );

} else {

    window.ParkfroPWA.init();

}
