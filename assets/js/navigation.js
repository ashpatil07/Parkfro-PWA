
"use strict";

/* ==========================================
   PARKFRO PWA - CENTRALIZED NAVIGATION
========================================== */

window.ParkfroNavigation = (function () {

    /* Application State */

    let dialog = null;

    let selectedParking = null;

    let sourceScreen = "unknown";

    let previousFocus = null;

    let initialized = false;

    /* Device Detection */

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

    /* Current Screen */

    function getCurrentScreen() {

        const page = window.location.pathname
            .split("/")
            .pop();

        const screens = {

            "home.html": "home",

            "find-parking.html": "find",

            "parking-details.html": "details"

        };

        return screens[page] || "unknown";

    }

    /* Coordinate Validation */

    function hasValidCoordinates(parking) {

        if (!parking) {

            return false;

        }

        return (

            Number.isFinite(parking.latitude) &&

            Number.isFinite(parking.longitude) &&

            parking.latitude >= -90 &&

            parking.latitude <= 90 &&

            parking.longitude >= -180 &&

            parking.longitude <= 180

        );

    }

    /* Generate Destination Coordinates */

    function getCoordinates(parking) {

        if (!hasValidCoordinates(parking)) {

            return null;

        }

        return parking.latitude + "," +
               parking.longitude;

    }

    /* Generate Google Maps URL */

    function getGoogleMapsUrl(parking) {

        const coordinates =
            getCoordinates(parking);

        if (!coordinates) {

            return null;

        }

        return (

            "https://www.google.com/maps/dir/" +

            "?api=1" +

            "&destination=" +

            encodeURIComponent(coordinates) +

            "&travelmode=driving"

        );

    }

    /* Generate Apple Maps URL */

    function getAppleMapsUrl(parking) {

        const coordinates =
            getCoordinates(parking);

        if (!coordinates) {

            return null;

        }

        return (

            "https://maps.apple.com/" +

            "?daddr=" +

            encodeURIComponent(coordinates) +

            "&dirflg=d"

        );

    }

    /* Render Icons */

    function refreshIcons() {

        if (window.lucide) {

            window.lucide.createIcons();

        }

    }

    /* Prepare Tracking Event */

    function emitNavigationEvent(
        eventName,
        provider = null
    ) {

        if (!selectedParking) {

            return;

        }

        const promoterRef =
            sessionStorage.getItem(
                "pf_promoter_ref"
            );

        const eventData = {

            event: eventName,

            parking_id: selectedParking.id,

            source_screen: sourceScreen,

            map_provider: provider,

            platform: getPlatform(),

            promoter_ref:

                promoterRef &&
                /^P\d{3}$/.test(promoterRef)

                    ? promoterRef

                    : null,

            is_demo: selectedParking.demo === true,

            timestamp: new Date().toISOString()

        };

        /*
         * DEVELOPMENT MODE
         *
         * Dispatch an event for future tracking.
         * No data is sent to a server.
         */

        document.dispatchEvent(

            new CustomEvent(

                "parkfro:navigation",

                {

                    detail: eventData

                }

            )

        );

        console.info(
            "[Parkfro Navigation]",
            eventData
        );

    }

    /* Create Common Navigation Dialog */

    function createDialog() {

        if (dialog) {

            return dialog;

        }

        dialog = document.createElement("dialog");

        dialog.id = "pfNavigationDialog";

        dialog.className =
            "pf-navigation-dialog";

        dialog.setAttribute(

            "aria-labelledby",

            "pfNavigationTitle"

        );

        /*
         * Static HTML only.
         * Parking data is populated using textContent.
         */

        dialog.innerHTML = `

            <div class="pf-navigation-header">

                <div class="pf-navigation-icon">

                    <i data-lucide="navigation"></i>

                </div>

                <h2 id="pfNavigationTitle">

                    Get directions

                </h2>

                <p>

                    Choose your preferred
                    map application.

                </p>

            </div>

            <div class="pf-navigation-destination">

                <strong id="pfNavigationName"></strong>

                <p id="pfNavigationAddress"></p>

            </div>

            <div id="pfNavigationWarning"
                 class="pf-navigation-warning"
                 hidden>

                This is a sample parking location.
                Do not use it for actual travel.

            </div>

            <div id="pfNavigationOptions"
                 class="pf-navigation-options">

            </div>

            <button type="button"
                    id="pfCopyCoordinates"
                    class="pf-copy-coordinates">

                <i data-lucide="copy"></i>

                Copy parking coordinates

            </button>

            <p id="pfNavigationMessage"
               class="pf-navigation-message"
               role="status"
               aria-live="polite"
               hidden>
            </p>

            <button type="button"
                    id="pfNavigationCancel"
                    class="pf-button pf-button-outline
                           pf-navigation-cancel">

                Cancel

            </button>

        `;

        document.body.appendChild(dialog);

        /* Cancel Button */

        dialog.querySelector(

            "#pfNavigationCancel"

        ).addEventListener(

            "click",

            close

        );

        /* Copy Coordinates */

        dialog.querySelector(

            "#pfCopyCoordinates"

        ).addEventListener(

            "click",

            copyCoordinates

        );

        /* Restore Focus */

        dialog.addEventListener(

            "close",

            function () {

                if (

                    previousFocus &&

                    previousFocus.isConnected

                ) {

                    previousFocus.focus();

                }

                previousFocus = null;

            }

        );

        /* Backdrop Click */

        dialog.addEventListener(

            "click",

            function (event) {

                if (event.target !== dialog) {

                    return;

                }

                const rect =
                    dialog.getBoundingClientRect();

                const outside =

                    event.clientX < rect.left ||

                    event.clientX > rect.right ||

                    event.clientY < rect.top ||

                    event.clientY > rect.bottom;

                if (outside) {

                    close();

                }

            }

        );

        refreshIcons();

        return dialog;

    }

    /* Create Icon */

    function createIcon(name) {

        const icon = document.createElement("i");

        icon.setAttribute(
            "data-lucide",
            name
        );

        icon.setAttribute(
            "aria-hidden",
            "true"
        );

        return icon;

    }

    /* Create Map Option */

    function createMapOption(
        provider,
        preferred
    ) {

        const isGoogle =
            provider === "google";

        const link =
            document.createElement("a");

        link.className =
            "pf-navigation-option";

        link.href = isGoogle

            ? getGoogleMapsUrl(selectedParking)

            : getAppleMapsUrl(selectedParking);

        link.target = "_blank";

        link.rel = "noopener noreferrer";

        /* Provider Icon */

        const iconBox =
            document.createElement("div");

        iconBox.className =
            "pf-navigation-option-icon";

        iconBox.appendChild(

            createIcon(

                isGoogle ? "map-pin" : "map"

            )

        );

        /* Provider Text */

        const textBox =
            document.createElement("div");

        textBox.className =
            "pf-navigation-option-text";

        const title =
            document.createElement("strong");

        title.textContent = isGoogle

            ? "Google Maps"

            : "Apple Maps";

        const subtitle =
            document.createElement("span");

        subtitle.textContent = preferred

            ? "Preferred for this device"

            : "Alternative navigation";

        textBox.appendChild(title);

        textBox.appendChild(subtitle);

        link.appendChild(iconBox);

        link.appendChild(textBox);

        link.appendChild(

            createIcon("external-link")

        );

        /* Track Directions Selection */

        link.addEventListener(

            "click",

            function () {

                emitNavigationEvent(

                    "directions_click",

                    provider

                );

                close();

            }

        );

        return link;

    }

    /* Render Platform Options */

    function renderMapOptions() {

        const container = dialog.querySelector(

            "#pfNavigationOptions"

        );

        container.replaceChildren();

        const platform = getPlatform();

        let providers;

        if (platform === "ios") {

            providers = [

                "apple",

                "google"

            ];

        } else if (platform === "android") {

            providers = [

                "google"

            ];

        } else {

            providers = [

                "google",

                "apple"

            ];

        }

        providers.forEach(

            function (provider, index) {

                container.appendChild(

                    createMapOption(

                        provider,

                        index === 0

                    )

                );

            }

        );

        refreshIcons();

    }

    /* Display Status Message */

    function showMessage(message, type) {

        const element = dialog.querySelector(

            "#pfNavigationMessage"

        );

        element.textContent = message;

        element.className =
            "pf-navigation-message";

        if (type) {

            element.classList.add(

                "is-" + type

            );

        }

        element.hidden = false;

    }

    /* Copy Coordinates */

    async function copyCoordinates() {

        const parking = selectedParking;

        const coordinates =
            getCoordinates(parking);

        if (!coordinates) {

            showMessage(

                "Coordinates are unavailable.",

                "error"

            );

            return;

        }

        try {

            if (

                !window.isSecureContext ||

                !navigator.clipboard ||

                !navigator.clipboard.writeText

            ) {

                throw new Error(
                    "Clipboard unavailable"
                );

            }

            await navigator.clipboard.writeText(

                coordinates

            );

            if (selectedParking !== parking) {

                return;

            }

            showMessage(

                "Parking coordinates copied.",

                "success"

            );

            emitNavigationEvent(

                "coordinates_copy"

            );

        } catch (error) {

            if (selectedParking !== parking) {

                return;

            }

            showMessage(

                "Copy these coordinates manually: " +

                coordinates,

                "error"

            );

        }

    }

    /* Open Navigation Dialog */

    function open(parking, source) {

        if (!hasValidCoordinates(parking)) {

            window.alert(

                "Directions are unavailable " +

                "for this parking location."

            );

            return false;

        }

        if (

            sessionStorage.getItem(
                "pf_demo_verified"
            ) !== "true"

        ) {

            window.location.replace(
                "index.html"
            );

            return false;

        }

        createDialog();

        selectedParking = {

            ...parking

        };

        sourceScreen =

            source || getCurrentScreen();

        previousFocus =
            document.activeElement;

        dialog.querySelector(

            "#pfNavigationName"

        ).textContent = parking.name;

        dialog.querySelector(

            "#pfNavigationAddress"

        ).textContent =

            parking.address ||

            "Address not available";

        dialog.querySelector(

            "#pfNavigationWarning"

        ).hidden = parking.demo !== true;

        dialog.querySelector(

            "#pfNavigationMessage"

        ).hidden = true;

        renderMapOptions();

        if (!dialog.open) {

            dialog.showModal();

        }

        emitNavigationEvent(

            "directions_dialog_open"

        );

        return true;

    }

    /* Close Dialog */

    function close() {

        if (dialog && dialog.open) {

            dialog.close();

        }

    }

    /* Identify Parking From Existing Cards */

    function getParkingFromButton(button) {

        let parkingId = null;

        /* Details Screen */

        if (button.id === "getDirectionsBtn") {

            const params = new URLSearchParams(

                window.location.search

            );

            parkingId = params.get("id");

        } else {

            /* Home and Find Parking Cards */

            const card = button.closest(

                ".parking-card"

            );

            if (!card) {

                return null;

            }

            const link = card.querySelector(

                ".parking-name"

            );

            if (!link) {

                return null;

            }

            try {

                const url = new URL(

                    link.href,

                    window.location.href

                );

                parkingId = url.searchParams.get(

                    "id"

                );

            } catch (error) {

                return null;

            }

        }

        if (!parkingId || !window.ParkfroData) {

            return null;

        }

        return window.ParkfroData.getParkingById(

            parkingId

        );

    }

    /* Compatibility Event Handler */

    function handleDirectionsClick(event) {

        if (!(event.target instanceof Element)) {

            return;

        }

        const button = event.target.closest(

            ".directions-button, #getDirectionsBtn"

        );

        if (!button || button.disabled) {

            return;

        }

        const parking =
            getParkingFromButton(button);

        /*
         * Prevent the previous screen-specific
         * directions handlers from running.
         */

        event.preventDefault();

        event.stopImmediatePropagation();

        if (!parking) {

            window.alert(

                "Parking information is unavailable."

            );

            return;

        }

        open(

            parking,

            getCurrentScreen()

        );

    }

    /* Initialize Navigation Module */

    function init() {

        if (initialized) {

            return;

        }

        initialized = true;

        /*
         * Capture phase intercepts existing
         * button handlers before they execute.
         */

        document.addEventListener(

            "click",

            handleDirectionsClick,

            true

        );

    }

    /* Public API */

    return {

        init,

        open,

        close,

        getPlatform,

        getGoogleMapsUrl,

        getAppleMapsUrl,

        hasValidCoordinates

    };

})();

/* Initialize */

window.ParkfroNavigation.init();
