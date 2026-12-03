
"use strict";

/* ==========================================
   PARKFRO PWA - HOME SCREEN
========================================== */

(function () {

    /* Demo Session Validation */

    if (
        sessionStorage.getItem("pf_demo_verified")
        !== "true"
    ) {

        window.location.replace("index.html");

        return;

    }

    /* Configuration */

    const SEARCH_RADIUS = 15000;

    const data = window.ParkfroData;

    /* DOM Elements */

    const parkingList =
        document.getElementById("parkingList");

    const parkingResultCount =
        document.getElementById("parkingResultCount");

    const mapParkingCount =
        document.getElementById("mapParkingCount");

    const emptyState =
        document.getElementById("emptyState");

    const recenterBtn =
        document.getElementById("recenterBtn");

    const mapStatus =
        document.getElementById("mapStatus");

    const sortLabel =
        document.getElementById("sortLabel");

    const directionsDialog =
        document.getElementById("directionsDialog");

    const directionsDescription =
        document.getElementById("directionsDescription");

    const googleMapsLink =
        document.getElementById("googleMapsLink");

    const appleMapsLink =
        document.getElementById("appleMapsLink");

    const closeDirectionsBtn =
        document.getElementById("closeDirectionsBtn");

    /* State */

    let map = null;

    let parkingLayer = null;

    let userMarker = null;

    let accuracyCircle = null;

    let currentLocation = getSavedLocation();

    let isRefreshing = false;

    /* Render Lucide Icons */

    function refreshIcons() {

        if (window.lucide) {

            window.lucide.createIcons();

        }

    }

    /* Read Stored GPS Location */

    function getSavedLocation() {

        const rawLat =
            sessionStorage.getItem("pf_latitude");

        const rawLng =
            sessionStorage.getItem("pf_longitude");

        const rawAccuracy =
            sessionStorage.getItem(
                "pf_location_accuracy"
            );

        const latitude = Number(rawLat);

        const longitude = Number(rawLng);

        const accuracy = Number(rawAccuracy);

        if (

            rawLat !== null &&
            rawLng !== null &&

            Number.isFinite(latitude) &&
            Number.isFinite(longitude) &&

            latitude >= -90 &&
            latitude <= 90 &&

            longitude >= -180 &&
            longitude <= 180

        ) {

            return {

                latitude,
                longitude,

                accuracy:
                    rawAccuracy !== null &&
                    Number.isFinite(accuracy) &&
                    accuracy >= 0
                        ? accuracy
                        : null,

                isActual: true

            };

        }

        return {

            ...data.DEFAULT_LOCATION,

            accuracy: null,

            isActual: false

        };

    }

    /* Map Status */

    function showMapStatus(message) {

        mapStatus.textContent = message;

        mapStatus.hidden = false;

    }

    function hideMapStatus() {

        mapStatus.hidden = true;

        mapStatus.textContent = "";

    }

    /* Initialize Map */

    function initializeMap() {

        if (!window.L) {

            showMapStatus(
                "Map unavailable. Check your internet connection."
            );

            return;

        }

        map = L.map("parkingMap", {

            zoomControl: false,

            attributionControl: true,

            scrollWheelZoom: false

        }).setView(

            [
                currentLocation.latitude,
                currentLocation.longitude
            ],

            14

        );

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
                "Map tiles could not load. Parking list is still available."
            );

        });

        L.control.zoom({

            position: "bottomleft"

        }).addTo(map);

        parkingLayer = L.layerGroup().addTo(map);

        updateUserMarker();

    }

    /* User Location Marker */

    function updateUserMarker() {

        if (!map) {

            return;

        }

        if (userMarker) {

            map.removeLayer(userMarker);

            userMarker = null;

        }

        if (accuracyCircle) {

            map.removeLayer(accuracyCircle);

            accuracyCircle = null;

        }

        /*
         * Never show a default city coordinate
         * as the user's actual location.
         */

        if (!currentLocation.isActual) {

            return;

        }

        const coordinates = [

            currentLocation.latitude,

            currentLocation.longitude

        ];

        const icon = L.divIcon({

            className: "user-location-marker",

            html: '<div class="user-location-dot"></div>',

            iconSize: [18, 18],

            iconAnchor: [9, 9]

        });

        userMarker = L.marker(

            coordinates,

            {
                icon,
                zIndexOffset: 1000
            }

        ).addTo(map);

        userMarker.bindTooltip("Your location");

        if (
            Number.isFinite(currentLocation.accuracy)
            && currentLocation.accuracy > 0
        ) {

            accuracyCircle = L.circle(

                coordinates,

                {

                    radius: currentLocation.accuracy,

                    color: "#2563eb",

                    weight: 1,

                    fillColor: "#2563eb",

                    fillOpacity: 0.08,

                    interactive: false

                }

            ).addTo(map);

        }

    }

    /* Parking Markers */

    function renderParkingMarkers(parking) {

        if (!map || !parkingLayer) {

            return;

        }

        parkingLayer.clearLayers();

        parking.forEach(item => {

            const markerIcon = L.divIcon({

                className: "parking-marker",

                html: '<div class="parking-marker-pin">P</div>',

                iconSize: [32, 36],

                iconAnchor: [16, 36],

                popupAnchor: [0, -36]

            });

            const marker = L.marker(

                [
                    item.latitude,
                    item.longitude
                ],

                {
                    icon: markerIcon
                }

            );

            const popup = document.createElement("div");

            const link = document.createElement("a");

            link.href =
                "parking-details.html?id=" +
                encodeURIComponent(item.id);

            link.textContent = item.name;

            popup.appendChild(link);

            const info = document.createElement("p");

            info.textContent =
                currentLocation.isActual

                    ? data.formatDistance(item.distance)
                      + " straight-line distance"

                    : "Sample parking location";

            popup.appendChild(info);

            marker.bindPopup(popup);

            marker.addTo(parkingLayer);

        });

    }

    /* Directions Dialog */

    function openDirections(parking) {

        directionsDescription.textContent =

            "Choose a map application for " +
            parking.name +
            ". This is a demo destination.";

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

    closeDirectionsBtn.addEventListener(

        "click",

        function () {

            directionsDialog.close();

        }

    );

    /* Create Parking Card */

    function createParkingCard(parking, index) {

        const card = document.createElement("article");

        card.className = "parking-card";

        const header = document.createElement("div");

        header.className = "parking-card-header";

        const name = document.createElement("a");

        name.className = "parking-name";

        name.textContent = parking.name;

        name.href =

            "parking-details.html?id=" +

            encodeURIComponent(parking.id);

        header.appendChild(name);

        /* Nearest Badge */

        if (index === 0 && currentLocation.isActual) {

            const badge =
                document.createElement("span");

            badge.className = "nearest-badge";

            badge.textContent = "Nearest";

            header.appendChild(badge);

        }

        /* Card Bottom */

        const bottom =
            document.createElement("div");

        bottom.className = "parking-card-bottom";

        const distanceBlock =
            document.createElement("div");

        const distance =
            document.createElement("div");

        distance.className = "parking-distance";

        const distanceIcon =
            document.createElement("i");

        distanceIcon.setAttribute(
            "data-lucide",
            "map-pin"
        );

        distance.appendChild(distanceIcon);

        const value =
            document.createElement("span");

        value.className = "distance-value";

        value.textContent =
            currentLocation.isActual

                ? data.formatDistance(parking.distance)

                : "—";

        distance.appendChild(value);

        const caption =
            document.createElement("span");

        caption.className = "distance-caption";

        caption.textContent =
            currentLocation.isActual

                ? "Straight-line distance"

                : "Location not available";

        distanceBlock.appendChild(distance);

        distanceBlock.appendChild(caption);

        /* Directions Button */

        const button =
            document.createElement("button");

        button.type = "button";

        button.className = "directions-button";

        button.setAttribute(

            "aria-label",

            "Get directions to " + parking.name

        );

        const icon =
            document.createElement("i");

        icon.setAttribute(
            "data-lucide",
            "navigation"
        );

        button.appendChild(icon);

        button.appendChild(

            document.createTextNode(
                "Get directions"
            )

        );

        button.addEventListener(

            "click",

            function () {

                openDirections(parking);

            }

        );

        bottom.appendChild(distanceBlock);

        bottom.appendChild(button);

        card.appendChild(header);

        card.appendChild(bottom);

        return card;

    }

    /* Render Nearby Parking */

    function renderNearbyParking() {

        const parking = data.getNearbyParking(

            currentLocation.latitude,

            currentLocation.longitude,

            SEARCH_RADIUS

        );

        parkingList.replaceChildren();

        const count = parking.length;

        const label =

            count === 1

                ? " parking location"

                : " parking locations";

        mapParkingCount.textContent =

            count + label +

            (
                currentLocation.isActual
                    ? " nearby"
                    : " in demo area"
            );

        parkingResultCount.textContent =

            count + label + " found";

        sortLabel.hidden =
            !currentLocation.isActual;

        emptyState.hidden = count !== 0;

        parking.forEach((item, index) => {

            parkingList.appendChild(

                createParkingCard(item, index)

            );

        });

        renderParkingMarkers(parking);

        refreshIcons();

    }

    /* Refresh Current Location */

    function refreshLocation() {

        if (isRefreshing) {

            return;

        }

        if (
            !window.isSecureContext ||
            !navigator.geolocation
        ) {

            showMapStatus(

                "Location requires a supported browser " +
                "and HTTPS or localhost."

            );

            return;

        }

        isRefreshing = true;

        recenterBtn.disabled = true;

        showMapStatus(
            "Updating your location..."
        );

        function finishRefresh() {

            isRefreshing = false;

            recenterBtn.disabled = false;

        }

        function onError() {

            finishRefresh();

            showMapStatus(

                "Unable to update location. " +
                "Check permissions or try again."

            );

        }

        function onSuccess(position) {

            const latitude =
                position.coords.latitude;

            const longitude =
                position.coords.longitude;

            const accuracy =
                position.coords.accuracy;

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

                onError();

                return;

            }

            try {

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

            } catch (error) {

                onError();

                return;

            }

            currentLocation = {

                latitude,

                longitude,

                accuracy,

                isActual: true

            };

            updateUserMarker();

            renderNearbyParking();

            if (map) {

                map.setView(

                    [latitude, longitude],

                    14

                );

            }

            finishRefresh();

            hideMapStatus();

        }

        try {

            navigator.geolocation.getCurrentPosition(

                onSuccess,

                onError,

                {

                    enableHighAccuracy: true,

                    timeout: 15000,

                    maximumAge: 0

                }

            );

        } catch (error) {

            onError();

        }

    }

    recenterBtn.addEventListener(

        "click",

        refreshLocation

    );

    /* Initialize Application */

    refreshIcons();

    initializeMap();

    renderNearbyParking();

    if (!currentLocation.isActual) {

        showMapStatus(

            "Showing the Nagpur demo area. " +

            "Tap the location button to find nearby parking."

        );

    }

})();
