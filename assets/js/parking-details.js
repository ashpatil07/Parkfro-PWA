
"use strict";

/* ==========================================
   PARKFRO PWA - PARKING DETAILS
========================================== */

(function () {

    /* Development Session Validation */

    if (
        sessionStorage.getItem("pf_demo_verified")
        !== "true"
    ) {

        window.location.replace("index.html");

        return;

    }

    const data = window.ParkfroData;

    const $ = id => document.getElementById(id);

    /* DOM Elements */

    const backBtn = $("backBtn");

    const parkingDetails = $("parkingDetails");

    const invalidParking = $("invalidParking");

    const detailsFooter = $("detailsFooter");

    const parkingName = $("parkingName");

    const parkingAddress = $("parkingAddress");

    const parkingTypeLabel = $("parkingTypeLabel");

    const parkingType = $("parkingType");

    const parkingHours = $("parkingHours");

    const parkingDistance = $("parkingDistance");

    const distanceDescription = $("distanceDescription");

    const parkingStatus = $("parkingStatus");

    const closedNotice = $("closedNotice");

    const demoNotice = $("demoNotice");

    const vehicleList = $("vehicleList");

    const vehicleEmpty = $("vehicleEmpty");

    const facilityList = $("facilityList");

    const facilityEmpty = $("facilityEmpty");

    const centerMapBtn = $("centerMapBtn");

    const detailsMapStatus = $("detailsMapStatus");

    const getDirectionsBtn = $("getDirectionsBtn");

    const directionsDialog = $("directionsDialog");

    const directionsDescription =
        $("directionsDescription");

    const googleMapsLink = $("googleMapsLink");

    const appleMapsLink = $("appleMapsLink");

    const closeDirectionsBtn =
        $("closeDirectionsBtn");

    /* Read Parking ID */

    const pageParams = new URLSearchParams(
        window.location.search
    );

    const parkingId = pageParams.get("id");

    const parking = parkingId

        ? data.getParkingById(parkingId)

        : null;

    let map = null;

    /* Refresh Icons */

    function refreshIcons() {

        if (window.lucide) {

            window.lucide.createIcons();

        }

    }

    /* Back Navigation */

    backBtn.addEventListener("click", function () {

        let previousPage = null;

        try {

            previousPage = new URL(
                document.referrer
            );

        } catch (error) {

            previousPage = null;

        }

        const allowedPages = [

            "home.html",

            "find-parking.html"

        ];

        if (

            previousPage &&

            previousPage.origin ===
                window.location.origin &&

            allowedPages.includes(

                previousPage.pathname
                    .split("/")
                    .pop()

            ) &&

            previousPage.pathname.substring(
                0,
                previousPage.pathname.lastIndexOf("/")
            ) === window.location.pathname.substring(
                0,
                window.location.pathname.lastIndexOf("/")
            )

        ) {

            window.history.back();

        } else {

            window.location.href =
                "find-parking.html";

        }

    });

    /* Validate Parking Coordinates */

    function hasValidCoordinates(item) {

        return (

            Number.isFinite(item.latitude) &&

            Number.isFinite(item.longitude) &&

            item.latitude >= -90 &&

            item.latitude <= 90 &&

            item.longitude >= -180 &&

            item.longitude <= 180

        );

    }

    /* Invalid Parking ID */

    if (!parking) {

        invalidParking.hidden = false;

        parkingDetails.hidden = true;

        detailsFooter.hidden = true;

        refreshIcons();

        return;

    }

    /* Read User Location */

    function getSavedLocation() {

        if (
            sessionStorage.getItem("pf_location_mode")
            === "manual"
        ) {

            return null;

        }

        const rawLat =
            sessionStorage.getItem("pf_latitude");

        const rawLng =
            sessionStorage.getItem("pf_longitude");

        if (

            rawLat === null ||

            rawLng === null ||

            rawLat.trim() === "" ||

            rawLng.trim() === ""

        ) {

            return null;

        }

        const location = {

            latitude: Number(rawLat),

            longitude: Number(rawLng)

        };

        return hasValidCoordinates(location)

            ? location

            : null;

    }

    /* Render Parking Overview */

    function renderOverview() {

        document.title =
            parking.name + " | Parkfro";

        parkingName.textContent =
            parking.name;

        parkingAddress.textContent =
            parking.address ||
            "Address not available";

        parkingTypeLabel.textContent =
            parking.type || "Parking";

        parkingType.textContent =
            parking.type || "Not available";

        demoNotice.hidden =
            parking.demo !== true;

        renderDistance();

        renderOperatingHours();

    }

    /* Calculate Distance */

    function renderDistance() {

        const userLocation =
            getSavedLocation();

        if (

            !userLocation ||

            !hasValidCoordinates(parking)

        ) {

            parkingDistance.textContent = "—";

            distanceDescription.textContent =
                "Distance unavailable";

            return;

        }

        const distance = data.calculateDistance(

            userLocation.latitude,

            userLocation.longitude,

            parking.latitude,

            parking.longitude

        );

        parkingDistance.textContent =
            data.formatDistance(distance);

        distanceDescription.textContent =
            "Straight-line distance";

    }

    /* Validate HH:MM Time */

    function parseTime(value) {

        if (
            typeof value !== "string" ||
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)
        ) {

            return null;

        }

        const parts = value.split(":");

        return Number(parts[0]) * 60 +
               Number(parts[1]);

    }

    /* Format Time */

    function formatTime(value) {

        const minutes = parseTime(value);

        if (minutes === null) {

            return "";

        }

        const hour = Math.floor(minutes / 60);

        const minute = String(
            minutes % 60
        ).padStart(2, "0");

        const period = hour >= 12

            ? "PM"

            : "AM";

        return (hour % 12 || 12) +

            ":" + minute + " " + period;

    }

    /* Get Current Time in Nagpur */

    function getCurrentMinutes() {

        const formatter = new Intl.DateTimeFormat(

            "en-GB",

            {

                timeZone: "Asia/Kolkata",

                hour: "2-digit",

                minute: "2-digit",

                hourCycle: "h23"

            }

        );

        const parts = formatter.formatToParts(
            new Date()
        );

        const hour = Number(

            parts.find(
                part => part.type === "hour"
            ).value

        );

        const minute = Number(

            parts.find(
                part => part.type === "minute"
            ).value

        );

        return hour * 60 + minute;

    }

    /* Render Operating Hours */

    function renderOperatingHours() {

        let status = "unknown";

        let hoursText = "Not available";

        /*
         * Only use explicitly provided hours.
         *
         * Expected future fields:
         * open24Hours: boolean
         * openTime: "HH:MM"
         * closeTime: "HH:MM"
         *
         * These represent a daily schedule.
         */

        if (parking.open24Hours === true) {

            status = "open";

            hoursText = "Open 24 hours";

        } else {

            const opening =
                parseTime(parking.openTime);

            const closing =
                parseTime(parking.closeTime);

            if (

                opening !== null &&

                closing !== null &&

                opening !== closing

            ) {

                hoursText =

                    formatTime(parking.openTime) +

                    " – " +

                    formatTime(parking.closeTime);

                const now = getCurrentMinutes();

                let isOpen;

                /* Normal Daily Schedule */

                if (opening < closing) {

                    isOpen =

                        now >= opening &&

                        now < closing;

                } else {

                    /* Overnight Schedule */

                    isOpen =

                        now >= opening ||

                        now < closing;

                }

                status = isOpen

                    ? "open"

                    : "closed";

            }

        }

        parkingHours.textContent = hoursText;

        parkingStatus.className =

            "parking-status status-" + status;

        const labels = {

            open: "Open by schedule",

            closed: "Currently closed",

            unknown: "Hours not confirmed"

        };

        parkingStatus.textContent =
            labels[status];

        closedNotice.hidden =
            status !== "closed";

    }

    /* Supported Vehicle Definitions */

    const VEHICLES = {

        car: {

            label: "Car",

            icon: "car-front"

        },

        bike: {

            label: "Two-wheeler",

            icon: "bike"

        },

        suv: {

            label: "SUV",

            icon: "car"

        },

        ev: {

            label: "Electric vehicle",

            icon: "zap"

        }

    };

    /* Facility Definitions */

    const FACILITIES = {

        cctv: {

            label: "CCTV",

            icon: "cctv"

        },

        security: {

            label: "Security",

            icon: "shield-check"

        },

        charging: {

            label: "EV charging",

            icon: "battery-charging"

        },

        washroom: {

            label: "Washroom",

            icon: "toilet"

        },

        shade: {

            label: "Covered shade",

            icon: "umbrella"

        },

        valet: {

            label: "Valet",

            icon: "key-round"

        },

        carWash: {

            label: "Car wash",

            icon: "droplets"

        }

    };

    /* Create Facility Item */

    function createFacilityItem(definition) {

        const item =
            document.createElement("div");

        item.className = "facility-item";

        const icon =
            document.createElement("i");

        icon.setAttribute(

            "data-lucide",

            definition.icon

        );

        icon.setAttribute(
            "aria-hidden",
            "true"
        );

        const label =
            document.createElement("span");

        label.textContent =
            definition.label;

        item.appendChild(icon);

        item.appendChild(label);

        return item;

    }

    /* Render Supported Attributes */

    function renderAttributes(
        container,
        emptyMessage,
        values,
        definitions
    ) {

        container.replaceChildren();

        const items = Object.keys(definitions)

            .filter(key =>

                values && values[key] === true

            );

        items.forEach(key => {

            container.appendChild(

                createFacilityItem(

                    definitions[key]

                )

            );

        });

        emptyMessage.hidden =
            items.length > 0;

        container.hidden =
            items.length === 0;

    }

    /* Render Vehicles */

    function renderVehicles() {

        renderAttributes(

            vehicleList,

            vehicleEmpty,

            parking.vehicles,

            VEHICLES

        );

    }

    /* Render Facilities */

    function renderFacilities() {

        renderAttributes(

            facilityList,

            facilityEmpty,

            parking.facilities,

            FACILITIES

        );

    }

    /* Map Status */

    function showMapStatus(message) {

        detailsMapStatus.textContent =
            message;

        detailsMapStatus.hidden = false;

    }

    /* Initialize Parking Map */

    function initializeMap() {

        if (!hasValidCoordinates(parking)) {

            showMapStatus(
                "Parking coordinates are unavailable."
            );

            centerMapBtn.disabled = true;

            getDirectionsBtn.disabled = true;

            return;

        }

        if (!window.L) {

            showMapStatus(

                "Map unavailable. Check your " +
                "internet connection."

            );

            centerMapBtn.disabled = true;

            return;

        }

        const coordinates = [

            parking.latitude,

            parking.longitude

        ];

        map = L.map("detailsMap", {

            zoomControl: false,

            scrollWheelZoom: false,

            attributionControl: true

        }).setView(coordinates, 17);

        const tiles = L.tileLayer(

            "https://tile.openstreetmap.org/{z}/{x}/{y}.png",

            {

                maxZoom: 19,

                attribution:
                    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

            }

        );

        tiles.addTo(map);

        tiles.on("tileerror", function () {

            showMapStatus(

                "Map tiles could not load. " +
                "Parking information is still available."

            );

        });

        L.control.zoom({

            position: "bottomleft"

        }).addTo(map);

        /* Parking Marker */

        const markerIcon = L.divIcon({

            className: "parking-marker",

            html:
                '<div class="parking-marker-pin">P</div>',

            iconSize: [32, 36],

            iconAnchor: [16, 36],

            popupAnchor: [0, -36]

        });

        const marker = L.marker(

            coordinates,

            {

                icon: markerIcon

            }

        ).addTo(map);

        const popup =
            document.createElement("strong");

        popup.textContent =
            parking.name;

        marker.bindPopup(popup);

        /* Center Map Button */

        centerMapBtn.addEventListener(

            "click",

            function () {

                map.setView(coordinates, 17);

            }

        );

        window.requestAnimationFrame(
            function () {

                map.invalidateSize();

            }
        );

    }

    /* Open Directions */

    function openDirections() {

        if (!hasValidCoordinates(parking)) {

            return;

        }

        directionsDescription.textContent =

            "Choose a map application for " +

            parking.name +

            (
                parking.demo === true

                    ? ". This is a demo destination."

                    : "."
            );

        const destination =

            parking.latitude + "," +

            parking.longitude;

        googleMapsLink.href =

            "https://www.google.com/maps/dir/?api=1" +

            "&destination=" +

            encodeURIComponent(destination) +

            "&travelmode=driving";

        appleMapsLink.href =

            "https://maps.apple.com/?daddr=" +

            encodeURIComponent(destination) +

            "&dirflg=d";

        directionsDialog.showModal();

    }

    getDirectionsBtn.addEventListener(

        "click",

        openDirections

    );

    closeDirectionsBtn.addEventListener(

        "click",

        function () {

            directionsDialog.close();

        }

    );

    [googleMapsLink, appleMapsLink].forEach(

        function (link) {

            link.addEventListener(

                "click",

                function () {

                    directionsDialog.close();

                }

            );

        }

    );

    /* Refresh On Browser Back */

    window.addEventListener(

        "pageshow",

        function () {

            renderDistance();

            renderOperatingHours();

            if (map) {

                map.invalidateSize();

            }

        }

    );

    /* Initialize Screen */

    parkingDetails.hidden = false;

    detailsFooter.hidden = false;

    renderOverview();

    renderVehicles();

    renderFacilities();

    refreshIcons();

    initializeMap();

})();
