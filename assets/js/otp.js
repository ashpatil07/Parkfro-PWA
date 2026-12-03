
"use strict";

/* ==========================================
   PARKFRO PWA - OTP VERIFICATION
   DEVELOPMENT MODE ONLY
========================================== */

(function () {

    const DEMO_OTP = "123456";
    const RESEND_SECONDS = 30;

    const mobile =
        sessionStorage.getItem("pf_mobile");

    const requestedAt =
        Number(
            sessionStorage.getItem(
                "pf_otp_requested_at"
            )
        );

    /* Prevent direct access without login */

    if (
        !mobile ||
        !/^[6-9]\d{9}$/.test(mobile) ||
        !requestedAt
    ) {

        window.location.replace("index.html");

        return;

    }

    /* DOM elements */

    const displayMobile =
        document.getElementById("displayMobile");

    const otpForm =
        document.getElementById("otpForm");

    const otpInputs =
        Array.from(
            document.querySelectorAll(".otp-input")
        );

    const otpInputGroup =
        document.getElementById("otpInputGroup");

    const verifyBtn =
        document.getElementById("verifyBtn");

    const otpError =
        document.getElementById("otpError");

    const resendBtn =
        document.getElementById("resendBtn");

    const countdown =
        document.getElementById("countdown");

    const countdownText =
        document.getElementById("countdownText");

    let timer = null;

    /* Display mobile number */

    displayMobile.textContent =
        "+91 " +
        mobile.slice(0, 5) +
        " " +
        mobile.slice(5);

    /* Get entered OTP */

    function getOtp() {

        return otpInputs
            .map(input => input.value)
            .join("");

    }

    /* Update input and button states */

    function updateOtpState() {

        otpInputs.forEach(input => {

            input.classList.toggle(
                "is-filled",
                input.value.length === 1
            );

        });

        verifyBtn.disabled =
            !/^\d{6}$/.test(getOtp());

    }

    /* Clear error */

    function clearOtpError() {

        otpError.textContent = "";
        otpError.hidden = true;

        otpInputGroup.classList.remove(
            "is-invalid"
        );

        otpInputs.forEach(input => {

            input.removeAttribute(
                "aria-invalid"
            );

        });

    }

    /* Show error */

    function showOtpError(message) {

        otpError.textContent = message;
        otpError.hidden = false;

        otpInputGroup.classList.add(
            "is-invalid"
        );

        otpInputs.forEach(input => {

            input.setAttribute(
                "aria-invalid",
                "true"
            );

        });

    }

    /* Distribute pasted or autofilled digits */

    function fillOtpDigits(value, startIndex) {

        const digits = value
            .replace(/\D/g, "")
            .slice(0, 6);

        if (!digits.length) {

            updateOtpState();

            return;

        }

        if (digits.length === 6) {

            startIndex = 0;

        }

        let nextIndex = startIndex;

        for (
            let i = 0;
            i < digits.length &&
            nextIndex < otpInputs.length;
            i++
        ) {

            otpInputs[nextIndex].value =
                digits[i];

            nextIndex++;

        }

        clearOtpError();
        updateOtpState();

        const focusIndex = Math.min(
            nextIndex,
            otpInputs.length - 1
        );

        otpInputs[focusIndex].focus();

        otpInputs[focusIndex].select();

    }

    /* OTP input interactions */

    otpInputs.forEach((input, index) => {

        input.addEventListener("input", function () {

            const digits = this.value
                .replace(/\D/g, "");

            clearOtpError();

            if (digits.length > 1) {

                this.value = "";

                fillOtpDigits(digits, index);

                return;

            }

            this.value = digits.slice(0, 1);

            if (
                this.value &&
                index < otpInputs.length - 1
            ) {

                otpInputs[index + 1].focus();

                otpInputs[index + 1].select();

            }

            updateOtpState();

        });

        /* Backspace and arrow navigation */

        input.addEventListener("keydown", function (event) {

            if (
                event.key === "Backspace" &&
                !this.value &&
                index > 0
            ) {

                event.preventDefault();

                otpInputs[index - 1].value = "";

                otpInputs[index - 1].focus();

                clearOtpError();
                updateOtpState();

            }

            if (
                event.key === "ArrowLeft" &&
                index > 0
            ) {

                event.preventDefault();

                otpInputs[index - 1].focus();

            }

            if (
                event.key === "ArrowRight" &&
                index < otpInputs.length - 1
            ) {

                event.preventDefault();

                otpInputs[index + 1].focus();

            }

        });

        /* Paste complete OTP */

        input.addEventListener("paste", function (event) {

            event.preventDefault();

            const pastedValue =
                event.clipboardData.getData("text");

            fillOtpDigits(pastedValue, index);

        });

        /* Select existing digit on focus */

        input.addEventListener("focus", function () {

            this.select();

        });

    });

    /* Clear all OTP fields */

    function resetOtpInputs() {

        otpInputs.forEach(input => {

            input.value = "";

        });

        clearOtpError();
        updateOtpState();

    }

    /* Resend countdown */

    function startCountdown() {

        if (timer !== null) {

            clearInterval(timer);

        }

        const requestTime = Number(
            sessionStorage.getItem(
                "pf_otp_requested_at"
            )
        );

        const endTime =
            requestTime + RESEND_SECONDS * 1000;

        function tick() {

            const remaining = Math.max(
                0,
                Math.ceil(
                    (endTime - Date.now()) / 1000
                )
            );

            const minutes = String(
                Math.floor(remaining / 60)
            ).padStart(2, "0");

            const seconds = String(
                remaining % 60
            ).padStart(2, "0");

            countdown.textContent =
                minutes + ":" + seconds;

            resendBtn.disabled = remaining > 0;

            countdownText.hidden = remaining === 0;

            if (remaining === 0 && timer !== null) {

                clearInterval(timer);

                timer = null;

            }

        }

        timer = setInterval(tick, 1000);

        tick();

    }

    /* Resend OTP - development mode */

    resendBtn.addEventListener("click", function () {

        if (resendBtn.disabled) {

            return;

        }

        sessionStorage.setItem(
            "pf_otp_requested_at",
            String(Date.now())
        );

        resetOtpInputs();

        startCountdown();

        otpInputs[0].focus();

    });

    /* Verify OTP - development mode */

    otpForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const enteredOtp = getOtp();

        if (!/^\d{6}$/.test(enteredOtp)) {

            showOtpError(
                "Please enter the complete 6-digit OTP."
            );

            return;

        }

        if (enteredOtp !== DEMO_OTP) {

            showOtpError(
                "Incorrect OTP. Please try again."
            );

            otpInputs[0].focus();

            return;

        }

        clearOtpError();

        verifyBtn.disabled = true;

        verifyBtn.textContent = "Verified";

        /*
         * This flag is for UI demonstration only.
         * It must never be treated as real authentication.
         */

        sessionStorage.setItem(
            "pf_demo_verified",
            "true"
        );

        window.location.href = "location.html";

    });

    /* Initialize */

    updateOtpState();

    startCountdown();

})();
