
"use strict";

/* ==========================================
   PARKFRO PWA - FIND PARKING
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

    /* Parking Data */

    const data = window.ParkfroData;

    /* DOM Elements */

    const searchForm =
        document.getElementById("searchForm");

    const parkingSearch =
        document.getElementById("parkingSearch");

    const clearSearchBtn =
        document.getElementById("clearSearchBtn");

    const parkingList =
        document.getElementById("parkingList");

    const parkingResultCount =
        document.getElementById("parkingResultCount");

    const sortLabel =
        document.getElementById("sortLabel");

    const sortText =
        document.getElementById("sortText");

    const emptyState =
        document.getElementById("emptyState");

    const emptyMessage =
        document.getElementById("emptyMessage");

    const resetSearchBtn =
        document.getElementById("resetSearchBtn");

    const manualLocationNotice =
        document.getElementById("manualLocationNotice");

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

    /* Application State */

    const pageParams = new URLSearchParams(
        window.location.search
    );

    const manualMode =

        pageParams.get("mode") === "manual" ||

        sessionStorage.getItem("pf_location_mode")
            === "manual";

    let currentLocation = getSavedLocation();

    /* Render Icons */

    function refreshIcons() {

        if (window.lucide) {

            window.lucide.createIcons();

        }

    }

    /* Read Saved Location */

    function getSavedLocation() {

        if (manualMode) {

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

        const latitude = Number(rawLat);

        const longitude = Number(rawLng);

        if (

            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||

            latitude < -90 ||
            latitude > 90 ||

            longitude < -180 ||
            longitude > 180

        ) {

            return null;

        }

        return {

            latitude,
            longitude

        };

    }

    /* Normalize Search Text */

    function normalizeText(value) {

        return String(value || "")

            .toLowerCase()

            .trim()

            .replace(/\s+/g, " ");

    }

    /* Search Parking */

    function getSearchResults(query) {

        const normalizedQuery =
            normalizeText(query);

        const keywords = normalizedQuery

            .split(" ")

            .filter(Boolean);

        let results = data.getAllParking();

        /* Match All Search Keywords */

        if (keywords.length > 0) {

            results = results.filter(parking => {

                const searchableText = normalizeText(

                    [

                        parking.name,
                        parking.address,
                        parking.area,
                        parking.type

                    ].join(" ")

                );

                return keywords.every(keyword =>

                    searchableText.includes(keyword)

                );

            });

        }

        /* Calculate Distance */

        results = results.map(parking => {

            let distance = null;

            if (currentLocation) {

                distance = data.calculateDistance(

                    currentLocation.latitude,

                    currentLocation.longitude,

                    parking.latitude,

                    parking.longitude

                );

            }

            return {

                ...parking,
                distance

            };

        });

        /* Sort Results */

        if (currentLocation) {

            results.sort((a, b) => {

                return a.distance - b.distance ||

                    a.name.localeCompare(b.name);

            });

        } else {

            results.sort((a, b) =>

                a.name.localeCompare(b.name)

            );

        }

        return results;

    }

    /* Create Lucide Icon */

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

    /* Create Parking Card */

    function createParkingCard(parking, index) {

        const card = document.createElement("article");

        card.className = "parking-card";

        /* Card Header */

        const header = document.createElement("div");

        header.className = "parking-card-header";

        const name = document.createElement("a");

        name.className = "parking-name";

        name.textContent = parking.name;

        name.href =

            "parking-details.html?id=" +

            encodeURIComponent(parking.id);

        header.appendChild(name);

        /* Nearest Result Badge */

        if (

            index === 0 &&

            currentLocation &&

            Number.isFinite(parking.distance)

        ) {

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

        /* Distance Block */

        const distanceBlock =
            document.createElement("div");

        if (

            currentLocation &&

            Number.isFinite(parking.distance)

        ) {

            const distance =
                document.createElement("div");

            distance.className =
                "parking-distance";

            distance.appendChild(

                createIcon("map-pin")

            );

            const distanceValue =
                document.createElement("span");

            distanceValue.className =
                "distance-value";

            distanceValue.textContent =
                data.formatDistance(parking.distance);

            distance.appendChild(distanceValue);

            const caption =
                document.createElement("span");

            caption.className =
                "distance-caption";

            caption.textContent =
                "Straight-line distance";

            distanceBlock.appendChild(distance);

            distanceBlock.appendChild(caption);

        } else {

            const unavailable =
                document.createElement("span");

            unavailable.className =
                "distance-unavailable";

            unavailable.textContent =
                "Distance unavailable";

            distanceBlock.appendChild(unavailable);

        }

        /* Directions Button */

        const directionsBtn =
            document.createElement("button");

        directionsBtn.type = "button";

        directionsBtn.className =
            "directions-button";

        directionsBtn.setAttribute(

            "aria-label",

            "Get directions to " + parking.name

        );

        directionsBtn.appendChild(

            createIcon("navigation")

        );

        directionsBtn.appendChild(

            document.createTextNode(
                "Get directions"
            )

        );

        directionsBtn.addEventListener(

            "click",

            function () {

                openDirections(parking);

            }

        );

        /* Assemble Card */

        bottom.appendChild(distanceBlock);

        bottom.appendChild(directionsBtn);

        card.appendChild(header);

        card.appendChild(bottom);

        return card;

    }

    /* Render Search Results */

    function renderResults() {

        const query = parkingSearch.value.trim();

        const results = getSearchResults(query);

        const count = results.length;

        parkingList.replaceChildren();

        /* Update Result Count */

        parkingResultCount.textContent =

            count +

            (
                count === 1

                    ? " parking location found"

                    : " parking locations found"
            );

        /* Update Clear Button */

        clearSearchBtn.hidden =

            parkingSearch.value.length === 0;

        /* Update Sort Label */

        sortLabel.hidden = count === 0;

        if (currentLocation) {

            sortText.textContent = "Nearest first";

            sortLabel.classList.remove(
                "is-alphabetical"
            );

        } else {

            sortText.textContent = "Name A–Z";

            sortLabel.classList.add(
                "is-alphabetical"
            );

        }

        /* Manual Location Notice */

        manualLocationNotice.hidden =

            currentLocation !== null;

        /* Empty State */

        emptyState.hidden = count !== 0;

        if (count === 0) {

            emptyMessage.textContent = query

                ? 'No parking locations match "' +

                  query +

                  '". Try another search.'

                : "No parking locations are currently available.";

            resetSearchBtn.hidden = !query;

        }

        /* Render Cards */

        const fragment =
            document.createDocumentFragment();

        results.forEach((parking, index) => {

            fragment.appendChild(

                createParkingCard(
                    parking,
                    index
                )

            );

        });

        parkingList.appendChild(fragment);

        refreshIcons();

    }

    /* Clear Search */

    function clearSearch() {

        parkingSearch.value = "";

        renderResults();

        parkingSearch.focus();

    }

    /* Search Events */

    parkingSearch.addEventListener(

        "input",

        renderResults

    );

    searchForm.addEventListener(

        "submit",

        function (event) {

            event.preventDefault();

            renderResults();

            parkingSearch.blur();

        }

    );

    clearSearchBtn.addEventListener(

        "click",

        clearSearch

    );

    resetSearchBtn.addEventListener(

        "click",

        clearSearch

    );

    /* Close Directions Dialog */

    closeDirectionsBtn.addEventListener(

        "click",

        function () {

            directionsDialog.close();

        }

    );

    /* Close Dialog Before Opening Maps */

    [googleMapsLink, appleMapsLink].forEach(link => {

        link.addEventListener("click", function () {

            directionsDialog.close();

        });

    });

    /* Restore Search From URL */

    const initialQuery = pageParams.get("q");

    if (initialQuery) {

        parkingSearch.value =

            initialQuery.slice(0, 150);

    }

    /* Refresh Location On Browser Back */

    window.addEventListener(

        "pageshow",

        function (event) {

            if (event.persisted) {

                currentLocation = getSavedLocation();

                renderResults();

            }

        }

    );

    /* Initialize Application */

    refreshIcons();

    renderResults();

})();
