
"use strict";

/* ==========================================
   PARKFRO PWA - COMMON APPLICATION JS
========================================== */

/* Preserve QR promoter reference */

const params = new URLSearchParams(window.location.search);
const promoterRef = params.get("ref");

if (promoterRef && /^P\d{3}$/.test(promoterRef)) {

    sessionStorage.setItem(
        "pf_promoter_ref",
        promoterRef
    );

}

/* Login elements */

const loginForm = document.getElementById("loginForm");
const mobileInput = document.getElementById("mobileNumber");
const getOtpBtn = document.getElementById("getOtpBtn");
const mobileError = document.getElementById("mobileError");
const formMessage = document.getElementById("formMessage");

/* Validate Indian mobile number */

function isValidMobile(number) {

    return /^[6-9]\d{9}$/.test(number);

}

/* Display validation error */

function showMobileError(message) {

    mobileError.textContent = message;
    mobileError.hidden = false;

    mobileInput.setAttribute(
        "aria-invalid",
        "true"
    );

    mobileInput.closest(".mobile-input")
        .classList.add("is-invalid");

}

/* Clear validation error */

function clearMobileError() {

    mobileError.textContent = "";
    mobileError.hidden = true;

    mobileInput.removeAttribute("aria-invalid");

    mobileInput.closest(".mobile-input")
        .classList.remove("is-invalid");

}

/* Restore previously entered mobile number */

if (mobileInput) {

    const savedMobile =
        sessionStorage.getItem("pf_mobile");

    if (savedMobile && isValidMobile(savedMobile)) {

        mobileInput.value = savedMobile;
        getOtpBtn.disabled = false;

    }

    /* Restrict input to digits */

    mobileInput.addEventListener("input", function () {

        this.value = this.value
            .replace(/\D/g, "")
            .slice(0, 10);

        clearMobileError();

        if (formMessage) {

            formMessage.hidden = true;

        }

        getOtpBtn.disabled =
            !isValidMobile(this.value);

        if (
            this.value.length === 10 &&
            !isValidMobile(this.value)
        ) {

            showMobileError(
                "Please enter a valid Indian mobile number."
            );

        }

    });

    /* Validate when leaving input */

    mobileInput.addEventListener("blur", function () {

        if (
            this.value &&
            !isValidMobile(this.value)
        ) {

            showMobileError(
                "Please enter a valid 10-digit mobile number."
            );

        }

    });

}

/* Login submission - prototype mode */

if (loginForm) {

    loginForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const mobile = mobileInput.value.trim();

        if (!isValidMobile(mobile)) {

            showMobileError(
                "Please enter a valid mobile number."
            );

            mobileInput.focus();

            return;

        }

        clearMobileError();

        /*
         * DEVELOPMENT MODE ONLY
         *
         * No actual OTP is generated or sent.
         * Replace with server-side OTP request API
         * during backend integration.
         */

        sessionStorage.setItem(
            "pf_mobile",
            mobile
        );

        sessionStorage.removeItem(
            "pf_demo_verified"
        );

        sessionStorage.setItem(
            "pf_otp_requested_at",
            String(Date.now())
        );

        getOtpBtn.disabled = true;

        window.location.href = "otp.html";

    });

}
