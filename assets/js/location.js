
"use strict";

/* ==========================================
   PARKFRO PWA - LOCATION HANDLER
========================================== */

(function () {

    /* Development session validation */

    const isVerified =
        sessionStorage.getItem(
            "pf_demo_verified"
        ) === "true";

    if (!isVerified) {

        window.location.replace("index.html");

        return;

    }

    /* Configuration */

    const GEOLOCATION_OPTIONS = {

        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0

    };

    /* DOM Elements */

    const currentLocationBtn =
        document.getElementById("currentLocationBtn");

    const manualLocationBtn =
        document.getElementById("manualLocationBtn");

    const locationBtnText =
        document.getElementById("locationBtnText");

    const locationSpinner =
        document.getElementById("locationSpinner");

    const locationStatus =
        document.getElementById("locationStatus");

    const statusTitle =
        document.getElementById("statusTitle");

    const statusMessage =
        document.getElementById("statusMessage");

    const permissionHelp =
        document.getElementById("permissionHelp");

    const permissionInstructions =
        document.getElementById("permissionInstructions");

    let isLocating = false;

    let isLeaving = false;

    let requestId = 0;

    /* Status Messages */

    function showStatus(type, title, message) {

        locationStatus.classList.remove(
            "is-info",
            "is-success",
            "is-error"
        );

        locationStatus.classList.add(
            "is-" + type
        );

        statusTitle.textContent = title;

        statusMessage.textContent = message;

        locationStatus.hidden = false;

    }

    function clearStatus() {

        locationStatus.hidden = true;

        statusTitle.textContent = "";

        statusMessage.textContent = "";

    }

    /* Loading State */

    function setLoading(loading) {

        isLocating = loading;

        currentLocationBtn.disabled = loading;

        currentLocationBtn.classList.toggle(
            "is-loading",
            loading
        );

        currentLocationBtn.setAttribute(
            "aria-busy",
            String(loading)
        );

        locationSpinner.hidden = !loading;

        locationBtnText.textContent = loading
            ? "Finding your location..."
            : "Use my current location";

    }

    /* Clear Previous Location */

    function clearSavedLocation() {

        const keys = [

            "pf_latitude",
            "pf_longitude",
            "pf_location_accuracy",
            "pf_location_timestamp",
            "pf_location_source",
            "pf_location_mode"

        ];

        keys.forEach(key => {

            sessionStorage.removeItem(key);

        });

    }

    /* Save Current Location */

    function saveLocation(position) {

        const latitude =
            position.coords.latitude;

        const longitude =
            position.coords.longitude;

        const accuracy =
            position.coords.accuracy;

        sessionStorage.setItem(
            "pf_latitude",
            String(latitude)
        );

        sessionStorage.setItem(
            "pf_longitude",
            String(longitude)
        );

        sessionStorage.setItem(
            "pf_location_accuracy",
            String(accuracy)
        );

        sessionStorage.setItem(
            "pf_location_timestamp",
            String(position.timestamp)
        );

        sessionStorage.setItem(
            "pf_location_source",
            "gps"
        );

        sessionStorage.setItem(
            "pf_location_mode",
            "current"
        );

    }

    /* Platform Detection */

    function isAppleMobile() {

        return /iPhone|iPad|iPod/.test(
            navigator.userAgent
        ) || (

            navigator.platform === "MacIntel" &&
            navigator.maxTouchPoints > 1

        );

    }

    /* Permission Instructions */

    function showPermissionHelp() {

        if (isAppleMobile()) {

            permissionInstructions.textContent =

                "1. Check Location Services under " +
                "Settings > Privacy & Security.\n\n" +

                "2. Check Safari's location permission " +
                "and this website's location settings.\n\n" +

                "3. Allow location access, return to " +
                "Parkfro and try again.";

        } else {

            permissionInstructions.textContent =

                "1. Open the site permissions from " +
                "your browser's address bar or settings.\n\n" +

                "2. Set Location permission to Allow.\n\n" +

                "3. Make sure your device's location " +
                "services are enabled, then try again.";

        }

        permissionHelp.hidden = false;

    }

    /* Location Success */

    function handleLocationSuccess(position, id) {

        if (isLeaving || id !== requestId) {

            return;

        }

        const latitude = position.coords.latitude;

        const longitude = position.coords.longitude;

        const accuracy = position.coords.accuracy;

        /* Validate returned coordinates */

        if (

            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            !Number.isFinite(accuracy) ||

            latitude < -90 ||
            latitude > 90 ||

            longitude < -180 ||
            longitude > 180 ||

            accuracy < 0

        ) {

            setLoading(false);

            showStatus(

                "error",

                "Invalid location",

                "Please try again or enter " +
                "your location manually."

            );

            return;

        }

        try {

            saveLocation(position);

        } catch (error) {

            setLoading(false);

            showStatus(

                "error",

                "Unable to save location",

                "Please check your browser settings " +
                "and try again."

            );

            return;

        }

        setLoading(false);

        isLeaving = true;

        permissionHelp.hidden = true;

        currentLocationBtn.disabled = true;

        manualLocationBtn.disabled = true;

        locationBtnText.textContent =
            "Location detected";

        showStatus(

            "success",

            "Location detected successfully",

            "Finding parking near your location..."

        );

        /* Navigate to Home Screen */

        window.setTimeout(function () {

            window.location.replace("home.html");

        }, 600);

    }

    /* Location Error */

    function handleLocationError(error, id) {

        if (isLeaving || id !== requestId) {

            return;

        }

        setLoading(false);

        permissionHelp.hidden = true;

        switch (error.code) {

            /* Permission Denied */

            case 1:

                showStatus(

                    "error",

                    "Location access denied",

                    "Allow location access in your " +
                    "browser settings or enter your " +
                    "location manually."

                );

                showPermissionHelp();

                break;

            /* Position Unavailable */

            case 2:

                showStatus(

                    "error",

                    "Location unavailable",

                    "Make sure your device's location " +
                    "services are enabled and try again."

                );

                break;

            /* Timeout */

            case 3:

                showStatus(

                    "error",

                    "Location request timed out",

                    "We couldn't detect your location. " +
                    "Please try again or enter your " +
                    "location manually."

                );

                break;

            /* Unknown Error */

            default:

                showStatus(

                    "error",

                    "Unable to detect location",

                    "Please try again or enter " +
                    "your location manually."

                );

        }

    }

    /* Request Current Location */

    function requestCurrentLocation() {

        if (isLocating || isLeaving) {

            return;

        }

        clearStatus();

        permissionHelp.hidden = true;

        /* Check Secure Context */

        if (!window.isSecureContext) {

            showStatus(

                "error",

                "Secure connection required",

                "Location access requires HTTPS " +
                "or localhost. Please open Parkfro " +
                "using a secure connection."

            );

            return;

        }

        /* Check Browser Support */

        if (!navigator.geolocation) {

            showStatus(

                "error",

                "Location is not supported",

                "Your browser does not support " +
                "location access. Please enter " +
                "your location manually."

            );

            return;

        }

        clearSavedLocation();

        setLoading(true);

        showStatus(

            "info",

            "Detecting your location",

            "Please allow location access if " +
            "your browser asks for permission."

        );

        const id = ++requestId;

        try {

            navigator.geolocation.getCurrentPosition(

                function (position) {

                    handleLocationSuccess(
                        position,
                        id
                    );

                },

                function (error) {

                    handleLocationError(
                        error,
                        id
                    );

                },

                GEOLOCATION_OPTIONS

            );

        } catch (error) {

            handleLocationError(error, id);

        }

    }

    /* Manual Location */

    function useManualLocation() {

        if (isLeaving) {

            return;

        }

        isLeaving = true;

        /*
         * Invalidate any pending location request.
         * Ignore its callback if it finishes later.
         */

        requestId++;

        clearSavedLocation();

        sessionStorage.setItem(
            "pf_location_mode",
            "manual"
        );

        currentLocationBtn.disabled = true;

        manualLocationBtn.disabled = true;

        window.location.href =
            "find-parking.html?mode=manual";

    }

    /* Event Listeners */

    currentLocationBtn.addEventListener(

        "click",

        requestCurrentLocation

    );

    manualLocationBtn.addEventListener(

        "click",

        useManualLocation

    );

    /* Reset loading state on browser back */

    window.addEventListener(

        "pageshow",

        function (event) {

            if (event.persisted) {

                isLeaving = false;

                requestId++;

                setLoading(false);

                manualLocationBtn.disabled = false;

                clearStatus();

                permissionHelp.hidden = true;

            }

        }

    );

})();
