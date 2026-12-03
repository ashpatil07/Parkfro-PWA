
/* =========================================================
   PARKFRO PWA
   Profile Page Controller
   File: assets/js/profile.js
   Version: 1.0.1
   Mode: Prototype
========================================================= */

window.ParkfroProfile = (function () {

    "use strict";


    /* =====================================================
       1. CONFIGURATION
    ===================================================== */

    const CONFIG = Object.freeze({

        APP_NAME: "Parkfro",

        APP_VERSION: "1.0.1",

        DEFAULT_NAME: "Parkfro User",

        COUNTRY_CODE: "+91",

        LOGIN_PAGE: "./index.html",

        SHARE_URL: "https://parkfro.com/landing.php",

        STORAGE_KEYS: {

            MOBILE: "pf_mobile",

            VERIFIED: "pf_demo_verified",

            PROFILE: "pf_user_profile"

        }

    });


    /* =====================================================
       2. APPLICATION STATE
    ===================================================== */

    let initialized = false;

    let statusTimer = null;

    let currentUser = null;

    let elements = {};

    const dialogTriggers = new WeakMap();


    /* =====================================================
       3. DOM ELEMENTS
    ===================================================== */

    function cacheElements() {

        elements = {

            profileName:
                document.getElementById("profileName"),

            profileMobile:
                document.getElementById("profileMobile"),

            profileVerification:
                document.getElementById("profileVerification"),

            verificationText:
                document.getElementById("verificationText"),

            editProfileBtn:
                document.getElementById("editProfileBtn"),

            personalInfoBtn:
                document.getElementById("personalInfoBtn"),

            locationSettingsBtn:
                document.getElementById("locationSettingsBtn"),

            shareParkfroBtn:
                document.getElementById("shareParkfroBtn"),

            privacyPolicyBtn:
                document.getElementById("privacyPolicyBtn"),

            termsOfServiceBtn:
                document.getElementById("termsOfServiceBtn"),

            aboutParkfroBtn:
                document.getElementById("aboutParkfroBtn"),

            logoutBtn:
                document.getElementById("logoutBtn"),

            appVersion:
                document.getElementById("appVersion"),

            profileStatus:
                document.getElementById("profileStatus"),

            personalInfoDialog:
                document.getElementById("personalInfoDialog"),

            closePersonalInfoBtn:
                document.getElementById("closePersonalInfoBtn"),

            personalInfoForm:
                document.getElementById("personalInfoForm"),

            fullName:
                document.getElementById("fullName"),

            fullNameError:
                document.getElementById("fullNameError"),

            profileMobileInput:
                document.getElementById("profileMobileInput"),

            profileEmail:
                document.getElementById("profileEmail"),

            profileEmailError:
                document.getElementById("profileEmailError"),

            saveProfileBtn:
                document.getElementById("saveProfileBtn"),

            privacyPolicyDialog:
                document.getElementById("privacyPolicyDialog"),

            closePrivacyPolicyBtn:
                document.getElementById("closePrivacyPolicyBtn"),

            termsOfServiceDialog:
                document.getElementById("termsOfServiceDialog"),

            closeTermsOfServiceBtn:
                document.getElementById("closeTermsOfServiceBtn"),

            aboutParkfroDialog:
                document.getElementById("aboutParkfroDialog"),

            closeAboutParkfroBtn:
                document.getElementById("closeAboutParkfroBtn"),

            logoutDialog:
                document.getElementById("logoutDialog"),

            cancelLogoutBtn:
                document.getElementById("cancelLogoutBtn"),

            confirmLogoutBtn:
                document.getElementById("confirmLogoutBtn")

        };

    }


    /* =====================================================
       4. SESSION STORAGE UTILITIES
    ===================================================== */

    function getStorageItem(key) {

        try {

            return sessionStorage.getItem(key);

        } catch (error) {

            console.error(
                "[Parkfro Profile] Storage read failed.",
                error
            );

            return null;

        }

    }


    function setStorageItem(key, value) {

        try {

            sessionStorage.setItem(key, value);

            return true;

        } catch (error) {

            console.error(
                "[Parkfro Profile] Storage write failed.",
                error
            );

            return false;

        }

    }


    /* =====================================================
       5. SESSION VALIDATION
    ===================================================== */

    function getSession() {

        const mobile = getStorageItem(
            CONFIG.STORAGE_KEYS.MOBILE
        );

        const verified = getStorageItem(
            CONFIG.STORAGE_KEYS.VERIFIED
        ) === "true";

        const validMobile =
            typeof mobile === "string" &&
            /^[6-9]\d{9}$/.test(mobile);

        return {

            mobile: validMobile ? mobile : null,

            verified: verified,

            authenticated: validMobile && verified

        };

    }


    function validateSession() {

        const session = getSession();

        if (!session.authenticated) {

            currentUser = null;

            console.warn(
                "[Parkfro Profile] Valid demo session required."
            );

            window.location.replace(CONFIG.LOGIN_PAGE);

            return false;

        }

        return true;

    }


    /* =====================================================
       6. MOBILE NUMBER FORMATTING
    ===================================================== */

    function formatMobileNumber(mobile) {

        if (!mobile || !/^\d{10}$/.test(mobile)) {

            return "Mobile number unavailable";

        }

        return CONFIG.COUNTRY_CODE +
            " " +
            mobile.substring(0, 5) +
            " " +
            mobile.substring(5);

    }


    /* =====================================================
       7. PROFILE DATA MANAGEMENT

       Prototype storage only.
       Future integration:
       GET /api/v1/user/profile
       PATCH /api/v1/user/profile
    ===================================================== */

    function getDefaultProfile(mobile) {

        return {

            fullName: CONFIG.DEFAULT_NAME,

            mobile: mobile,

            email: "",

            updatedAt: null

        };

    }


    function loadProfile() {

        const session = getSession();

        if (!session.authenticated) {

            return null;

        }

        const defaultProfile = getDefaultProfile(
            session.mobile
        );

        const savedProfile = getStorageItem(
            CONFIG.STORAGE_KEYS.PROFILE
        );

        if (!savedProfile) {

            return defaultProfile;

        }

        try {

            const profile = JSON.parse(savedProfile);

            if (!profile ||
                profile.mobile !== session.mobile) {

                return defaultProfile;

            }

            const name =
                typeof profile.fullName === "string"
                    ? profile.fullName.trim().slice(0, 80)
                    : "";

            return {

                fullName: name || CONFIG.DEFAULT_NAME,

                mobile: session.mobile,

                email:
                    typeof profile.email === "string"
                        ? profile.email.slice(0, 254)
                        : "",

                updatedAt:
                    typeof profile.updatedAt === "string"
                        ? profile.updatedAt
                        : null

            };

        } catch (error) {

            console.warn(
                "[Parkfro Profile] Invalid stored profile."
            );

            return defaultProfile;

        }

    }


    function saveProfile(profile) {

        return setStorageItem(

            CONFIG.STORAGE_KEYS.PROFILE,

            JSON.stringify(profile)

        );

    }


    /* =====================================================
       8. RENDER PROFILE INFORMATION
    ===================================================== */

    function renderProfile() {

        if (!currentUser) {

            return;

        }

        if (elements.profileName) {

            elements.profileName.textContent =
                currentUser.fullName;

        }

        if (elements.profileMobile) {

            elements.profileMobile.textContent =
                formatMobileNumber(currentUser.mobile);

        }

        if (elements.profileVerification) {

            elements.profileVerification.hidden =
                !getSession().authenticated;

        }

        if (elements.verificationText) {

            elements.verificationText.textContent =
                "Demo verification";

        }

        if (elements.appVersion) {

            elements.appVersion.textContent =
                "Version " + CONFIG.APP_VERSION;

        }

    }


    /* =====================================================
       9. ENABLE PROFILE ACTIONS
    ===================================================== */

    function enableProfileActions() {

        const buttons = [

            elements.editProfileBtn,

            elements.personalInfoBtn,

            elements.shareParkfroBtn,

            elements.privacyPolicyBtn,

            elements.termsOfServiceBtn,

            elements.aboutParkfroBtn,

            elements.logoutBtn

        ];

        buttons.forEach(function (button) {

            if (button) {

                button.disabled = false;

            }

        });

    }


    /* =====================================================
       10. STATUS MESSAGES
    ===================================================== */

    function showStatus(message, type = "success") {

        if (!elements.profileStatus) {

            return;

        }

        clearTimeout(statusTimer);

        elements.profileStatus.textContent = message;

        elements.profileStatus.dataset.type = type;

        elements.profileStatus.hidden = false;

        statusTimer = setTimeout(function () {

            elements.profileStatus.hidden = true;

            elements.profileStatus.textContent = "";

        }, 5000);

    }


    /* =====================================================
       11. DIALOG MANAGEMENT
    ===================================================== */

    function openDialog(dialog) {

        if (!dialog || dialog.open) {

            return;

        }

        if (typeof dialog.showModal !== "function") {

            window.alert(
                "This feature requires a supported browser."
            );

            return;

        }

        try {

            dialogTriggers.set(
                dialog,
                document.activeElement
            );

            dialog.showModal();

        } catch (error) {

            console.error(
                "[Parkfro Profile] Unable to open dialog.",
                error
            );

        }

    }


    function closeDialog(dialog) {

        if (dialog && dialog.open) {

            dialog.close();

        }

    }


    function setupDialog(dialog) {

        if (!dialog) {

            return;

        }

        dialog.addEventListener("close", function () {

            const trigger = dialogTriggers.get(dialog);

            if (trigger && trigger.isConnected) {

                trigger.focus();

            }

            dialogTriggers.delete(dialog);

        });

    }


    /* =====================================================
       12. FORM VALIDATION UTILITIES
    ===================================================== */

    function setFieldError(input, errorElement, message) {

        if (input) {

            input.setAttribute("aria-invalid", "true");

            input.classList.add("is-invalid");

        }

        if (errorElement) {

            errorElement.textContent = message;

            errorElement.hidden = false;

        }

    }


    function clearFieldError(input, errorElement) {

        if (input) {

            input.removeAttribute("aria-invalid");

            input.classList.remove("is-invalid");

        }

        if (errorElement) {

            errorElement.textContent = "";

            errorElement.hidden = true;

        }

    }


    function clearFormErrors() {

        clearFieldError(
            elements.fullName,
            elements.fullNameError
        );

        clearFieldError(
            elements.profileEmail,
            elements.profileEmailError
        );

    }


    function normalizeName(value) {

        return value.trim().replace(/\s+/g, " ");

    }


    function isValidName(name) {

        return name.length >= 2 &&
            name.length <= 80 &&
            /\p{L}/u.test(name) &&
            /^[\p{L}\p{M}\s.'’-]+$/u.test(name);

    }


    function isValidEmail(email) {

        if (email === "") {

            return true;

        }

        return email.length <= 254 &&
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    }


    function validateProfileForm(showErrors = true) {

        const name = normalizeName(
            elements.fullName.value
        );

        const email = elements.profileEmail.value.trim();

        const validName = isValidName(name);

        const validEmail =
            isValidEmail(email) &&
            elements.profileEmail.validity.valid;

        if (showErrors) {

            clearFormErrors();

            if (!validName) {

                setFieldError(

                    elements.fullName,

                    elements.fullNameError,

                    "Please enter a valid name between 2 and 80 characters."

                );

            }

            if (!validEmail) {

                setFieldError(

                    elements.profileEmail,

                    elements.profileEmailError,

                    "Please enter a valid email address."

                );

            }

        }

        return validName && validEmail;

    }


    /* =====================================================
       13. PERSONAL INFORMATION
    ===================================================== */

    function populateProfileForm() {

        if (!currentUser) {

            return;

        }

        elements.fullName.value =

            currentUser.fullName === CONFIG.DEFAULT_NAME

                ? ""

                : currentUser.fullName;

        elements.profileMobileInput.value =
            formatMobileNumber(currentUser.mobile);

        elements.profileEmail.value =
            currentUser.email || "";

        clearFormErrors();

        updateSaveButton();

    }


    function openPersonalInformation() {

        if (!validateSession()) {

            return;

        }

        populateProfileForm();

        openDialog(elements.personalInfoDialog);

    }


    function updateSaveButton() {

        if (!elements.saveProfileBtn || !currentUser) {

            return;

        }

        const name = normalizeName(
            elements.fullName.value
        );

        const email = elements.profileEmail.value.trim();

        const originalName =

            currentUser.fullName === CONFIG.DEFAULT_NAME

                ? ""

                : currentUser.fullName;

        const hasChanges =

            name !== originalName ||

            email !== currentUser.email;

        elements.saveProfileBtn.disabled =

            !hasChanges ||

            !validateProfileForm(false);

    }


    function handleProfileSubmit(event) {

        event.preventDefault();

        if (!validateSession()) {

            return;

        }

        if (!validateProfileForm(true)) {

            return;

        }

        const updatedProfile = {

            fullName: normalizeName(
                elements.fullName.value
            ),

            mobile: getSession().mobile,

            email: elements.profileEmail.value.trim(),

            updatedAt: new Date().toISOString()

        };

        const saved = saveProfile(updatedProfile);

        if (!saved) {

            window.alert(
                "Unable to save your profile. Please try again."
            );

            return;

        }

        currentUser = updatedProfile;

        renderProfile();

        closeDialog(elements.personalInfoDialog);

        showStatus(
            "Profile updated successfully."
        );

        document.dispatchEvent(

            new CustomEvent("parkfro:profile-updated", {

                detail: {

                    timestamp: updatedProfile.updatedAt,

                    mode: "prototype"

                }

            })

        );

    }


    /* =====================================================
       14. SHARE PARKFRO
    ===================================================== */

    async function copyShareLink() {

        if (navigator.clipboard &&
            typeof navigator.clipboard.writeText === "function") {

            try {

                await navigator.clipboard.writeText(
                    CONFIG.SHARE_URL
                );

                showStatus(
                    "Parkfro link copied successfully."
                );

                return;

            } catch (error) {

                console.warn(
                    "[Parkfro Profile] Clipboard unavailable."
                );

            }

        }

        window.prompt(

            "Copy this link to share Parkfro:",

            CONFIG.SHARE_URL

        );

    }


    async function shareParkfro() {

        if (!validateSession()) {

            return;

        }

        const shareData = {

            title: CONFIG.APP_NAME,

            text: "Find nearby parking and get directions with Parkfro.",

            url: CONFIG.SHARE_URL

        };

        if (typeof navigator.share === "function") {

            try {

                if (typeof navigator.canShare === "function" &&
                    !navigator.canShare(shareData)) {

                    await copyShareLink();

                    return;

                }

                await navigator.share(shareData);

                return;

            } catch (error) {

                if (error.name === "AbortError") {

                    return;

                }

                console.warn(
                    "[Parkfro Profile] Native sharing unavailable."
                );

            }

        }

        await copyShareLink();

    }


    /* =====================================================
       15. LOGOUT AND SESSION MANAGEMENT
    ===================================================== */

    function openLogoutConfirmation() {

        openDialog(elements.logoutDialog);

    }


    function clearParkfroSession() {

        try {

            const keysToRemove = [];

            for (let i = 0; i < sessionStorage.length; i++) {

                const key = sessionStorage.key(i);

                if (key &&
                    key.startsWith("pf_") &&
                    key !== "pf_promoter_ref") {

                    keysToRemove.push(key);

                }

            }

            keysToRemove.forEach(function (key) {

                sessionStorage.removeItem(key);

            });

            return true;

        } catch (error) {

            console.error(
                "[Parkfro Profile] Logout cleanup failed.",
                error
            );

            return false;

        }

    }


    function logout() {

        if (elements.confirmLogoutBtn) {

            elements.confirmLogoutBtn.disabled = true;

            elements.confirmLogoutBtn.textContent =
                "Logging out...";

        }

        const cleared = clearParkfroSession();

        if (!cleared) {

            if (elements.confirmLogoutBtn) {

                elements.confirmLogoutBtn.disabled = false;

                elements.confirmLogoutBtn.textContent =
                    "Logout";

            }

            window.alert(
                "Unable to clear your session. Please try again."
            );

            return;

        }

        currentUser = null;

        document.dispatchEvent(

            new CustomEvent("parkfro:logout", {

                detail: {

                    timestamp: new Date().toISOString(),

                    mode: "prototype"

                }

            })

        );

        window.location.replace(CONFIG.LOGIN_PAGE);

    }


    /* =====================================================
       16. EVENT LISTENERS
    ===================================================== */

    function bindClick(element, handler) {

        if (element) {

            element.addEventListener("click", handler);

        }

    }


    function bindEvents() {

        bindClick(

            elements.editProfileBtn,

            openPersonalInformation

        );

        bindClick(

            elements.personalInfoBtn,

            openPersonalInformation

        );

        bindClick(

            elements.closePersonalInfoBtn,

            function () {

                closeDialog(elements.personalInfoDialog);

            }

        );


        /* Personal Information Form */

        if (elements.personalInfoForm) {

            elements.personalInfoForm.addEventListener(

                "submit",

                handleProfileSubmit

            );

        }

        if (elements.fullName) {

            elements.fullName.addEventListener(

                "input",

                function () {

                    clearFieldError(

                        elements.fullName,

                        elements.fullNameError

                    );

                    updateSaveButton();

                }

            );

            elements.fullName.addEventListener(

                "blur",

                function () {

                    const name = normalizeName(
                        elements.fullName.value
                    );

                    if (!isValidName(name)) {

                        setFieldError(

                            elements.fullName,

                            elements.fullNameError,

                            "Please enter a valid full name."

                        );

                    }

                }

            );

        }

        if (elements.profileEmail) {

            elements.profileEmail.addEventListener(

                "input",

                function () {

                    clearFieldError(

                        elements.profileEmail,

                        elements.profileEmailError

                    );

                    updateSaveButton();

                }

            );

            elements.profileEmail.addEventListener(

                "blur",

                function () {

                    const email =
                        elements.profileEmail.value.trim();

                    if (!isValidEmail(email) ||
                        !elements.profileEmail.validity.valid) {

                        setFieldError(

                            elements.profileEmail,

                            elements.profileEmailError,

                            "Please enter a valid email address."

                        );

                    }

                }

            );

        }


        /* Share Parkfro */

        bindClick(

            elements.shareParkfroBtn,

            shareParkfro

        );


        /* Privacy Policy */

        bindClick(

            elements.privacyPolicyBtn,

            function () {

                openDialog(elements.privacyPolicyDialog);

            }

        );

        bindClick(

            elements.closePrivacyPolicyBtn,

            function () {

                closeDialog(elements.privacyPolicyDialog);

            }

        );


        /* Terms of Service */

        bindClick(

            elements.termsOfServiceBtn,

            function () {

                openDialog(elements.termsOfServiceDialog);

            }

        );

        bindClick(

            elements.closeTermsOfServiceBtn,

            function () {

                closeDialog(elements.termsOfServiceDialog);

            }

        );


        /* About Parkfro */

        bindClick(

            elements.aboutParkfroBtn,

            function () {

                openDialog(elements.aboutParkfroDialog);

            }

        );

        bindClick(

            elements.closeAboutParkfroBtn,

            function () {

                closeDialog(elements.aboutParkfroDialog);

            }

        );


        /* Logout */

        bindClick(

            elements.logoutBtn,

            openLogoutConfirmation

        );

        bindClick(

            elements.cancelLogoutBtn,

            function () {

                closeDialog(elements.logoutDialog);

            }

        );

        bindClick(

            elements.confirmLogoutBtn,

            logout

        );


        /* Dialog Focus Management */

        [

            elements.personalInfoDialog,

            elements.privacyPolicyDialog,

            elements.termsOfServiceDialog,

            elements.aboutParkfroDialog,

            elements.logoutDialog

        ].forEach(setupDialog);


        /* Session Revalidation */

        window.addEventListener("pageshow", function () {

            if (validateSession()) {

                currentUser = loadProfile();

                renderProfile();

            }

        });

    }


    /* =====================================================
       17. DIAGNOSTIC STATUS
    ===================================================== */

    function getStatus() {

        const session = getSession();

        return {

            initialized: initialized,

            authenticated: session.authenticated,

            demoVerified: session.verified,

            mobileAvailable: Boolean(session.mobile),

            profileLoaded: Boolean(currentUser),

            profileSaved: Boolean(
                currentUser && currentUser.updatedAt
            ),

            profileStorage: "sessionStorage",

            backendConnected: false,

            nativeShareSupported:
                typeof navigator.share === "function",

            clipboardSupported:
                Boolean(navigator.clipboard),

            secureContext: window.isSecureContext,

            version: CONFIG.APP_VERSION,

            mode: "prototype"

        };

    }


    /* =====================================================
       18. INITIALIZATION
    ===================================================== */

    function init() {

        if (initialized) {

            return;

        }

        const profilePage = document.querySelector(
            ".profile-wrapper"
        );

        if (!profilePage) {

            return;

        }

        cacheElements();

        const missingElements = Object.keys(elements)
            .filter(function (key) {

                return !elements[key];

            });

        if (missingElements.length > 0) {

            console.error(

                "[Parkfro Profile] Missing HTML elements:",

                missingElements

            );

            return;

        }

        if (!validateSession()) {

            return;

        }

        currentUser = loadProfile();

        if (!currentUser) {

            return;

        }

        renderProfile();

        bindEvents();

        enableProfileActions();

        initialized = true;

        if (window.lucide) {

            window.lucide.createIcons();

        }

        console.info(
            "[Parkfro Profile] Initialized successfully."
        );

    }


    /* =====================================================
       19. DOM READY
    ===================================================== */

    if (document.readyState === "loading") {

        document.addEventListener(

            "DOMContentLoaded",

            init,

            { once: true }

        );

    } else {

        init();

    }


    /* =====================================================
       20. PUBLIC API
    ===================================================== */

    return Object.freeze({

        init: init,

        getStatus: getStatus

    });

})();
