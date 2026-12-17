// Immediate synchronous check to prevent flash of English content if selected language is Bangla.
// This runs instantly as soon as translate.js is loaded in the <head>.
try {
    if (localStorage.getItem('selected_lang') === 'bn') {
        document.documentElement.classList.add('translation-loading');
    }
} catch (e) {
    console.warn("localStorage read is restricted in this environment:", e);
}

// Define the Google Translate callback immediately in the global scope.
// This is critical to prevent race conditions where Google's element.js script executes
// before DOMContentLoaded fires, causing initialization failures.
window.googleTranslateElementInit = function() {
    new google.translate.TranslateElement({
        pageLanguage: 'en',
        includedLanguages: 'bn,en',
        autoDisplay: false
    }, 'google_translate_element'); // Omit layout so that the standard HTML select element (.goog-te-combo) is rendered in the DOM.
};

function initTranslation() {
    const BANGLA_TEXT = "\u09ac\u09be\u0982\u09b2\u09be"; 

    // Safe Storage Helpers to prevent SecurityError exceptions on strict file:/// protocols
    let inMemoryLang = 'en';

    function safeGetLang() {
        try {
            return localStorage.getItem('selected_lang') || 'en';
        } catch (e) {
            console.warn("localStorage read is restricted in this environment, using in-memory state:", e);
            return inMemoryLang;
        }
    }

    function safeSetLang(val) {
        try {
            localStorage.setItem('selected_lang', val);
        } catch (e) {
            console.warn("localStorage write is restricted in this environment, using in-memory state:", e);
            inMemoryLang = val;
        }
    }

    // Function to remove loading state and reveal page smoothly
    function revealPage() {
        document.documentElement.classList.remove('translation-loading');
    }

    // Function to watch translation progress
    function watchTranslation() {
        const target = document.documentElement;
        
        // Safety timeout to reveal page if translation takes too long (e.g., 2s max)
        const safetyTimeout = setTimeout(() => {
            console.warn("Translation timed out, revealing page.");
            revealPage();
        }, 2000);

        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    if (target.classList.contains('translated-ltr') || target.classList.contains('translated-rtl')) {
                        clearTimeout(safetyTimeout);
                        revealPage();
                        observer.disconnect();
                    }
                }
            });
        });

        // Start observing class attribute changes on <html>
        observer.observe(target, {
            attributes: true,
            attributeFilter: ['class']
        });

        // Check immediately in case it's already translated
        if (target.classList.contains('translated-ltr') || target.classList.contains('translated-rtl')) {
            clearTimeout(safetyTimeout);
            revealPage();
            observer.disconnect();
        }
    }

    // 1. Inject hidden Google Translate container and premium CSS overrides to hide Google banners
    const gtStyle = document.createElement('style');
    gtStyle.innerHTML = `
        /* Hide standard Google Translate frames, balloon tooltip, and headers */
        body { top: 0px !important; }
        .skiptranslate, .goog-te-banner-frame, #goog-gt-tt, .goog-te-balloon-frame { 
            display: none !important; 
        }
        #google_translate_element { 
            display: none !important; 
        }
        .goog-text-highlight { 
            background-color: transparent !important; 
            box-shadow: none !important; 
            border: none !important;
        }
    `;
    document.head.appendChild(gtStyle);

    // Defensive check: only create google_translate_element if it doesn't exist
    let gtDiv = document.getElementById('google_translate_element');
    if (!gtDiv) {
        gtDiv = document.createElement('div');
        gtDiv.id = 'google_translate_element';
        gtDiv.style.display = 'none';
        document.body.appendChild(gtDiv);
    }

    // Defensive check: only load google element script if not already present
    const scriptLoaded = Array.from(document.querySelectorAll('script')).some(s => s.src.includes('translate.google.com') || s.src.includes('translate_a/element.js'));
    if (!scriptLoaded) {
        const gtScript = document.createElement('script');
        gtScript.type = 'text/javascript';
        gtScript.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
        document.body.appendChild(gtScript);
    } else {
        // If script is already parsed, trigger initialization manually if google is ready
        if (typeof google !== 'undefined' && google.translate) {
            window.googleTranslateElementInit();
        }
    }

    // Cookie helpers for cross-page persistence
    function setCookie(key, value, expiryDays) {
        try {
            const d = new Date();
            d.setTime(d.getTime() + (expiryDays * 24 * 60 * 60 * 1000));
            const expires = "expires=" + d.toUTCString();
            document.cookie = key + "=" + value + ";" + expires + ";path=/";
        } catch (e) {
            console.warn("Cookies are restricted or blocked in this environment:", e);
        }
    }

    // Function to programmatically switch languages
    function changeLanguage(langCode) {
        const select = document.querySelector('.goog-te-combo');
        if (select) {
            select.value = langCode;
            select.dispatchEvent(new Event('change'));
            // Dispatch custom event for dynamic scripts to update
            window.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang: langCode } }));
            return true;
        }
        return false;
    }

    // Initial check for loading overlay
    const currentLang = safeGetLang();
    if (currentLang === 'bn') {
        watchTranslation();
    } else {
        revealPage();
    }

    // Apply translation when Google combo becomes available
    let checkInterval = setInterval(function() {
        const currentLang = safeGetLang();
        if (document.querySelector('.goog-te-combo')) {
            if (currentLang === 'bn') {
                changeLanguage('bn');
            }
            clearInterval(checkInterval);
        }
    }, 100);

    // Timeout to clear interval if translation fails to load
    setTimeout(() => {
        clearInterval(checkInterval);
    }, 10000);

    // Setup Custom Language Button Trigger
    function setupLanguageButton() {
        // Direct, robust selection by specialized CSS class present on all pages!
        const langBtn = document.querySelector('.lang-toggle-btn');
        if (!langBtn) return;

        // Sync button text on page load based on current language
        const currentLang = safeGetLang();
        if (currentLang === 'bn') {
            langBtn.textContent = 'English';
        } else {
            // Force clean unicode 'বাংলা' to instantly cure any HTML charset/mojibake errors!
            langBtn.textContent = BANGLA_TEXT;
        }

        langBtn.addEventListener('click', function(e) {
            e.preventDefault();
            const currentLang = safeGetLang();
            
            if (currentLang === 'bn') {
                // Switch to English
                safeSetLang('en');
                setCookie('googtrans', '/en/en', 7);
                langBtn.textContent = BANGLA_TEXT;
                if (!changeLanguage('en')) {
                    location.reload();
                }
            } else {
                // Switch to Bangla
                safeSetLang('bn');
                setCookie('googtrans', '/en/bn', 7);
                langBtn.textContent = 'English';
                document.documentElement.classList.add('translation-loading');
                watchTranslation();
                if (!changeLanguage('bn')) {
                    location.reload();
                }
            }
        });
    }

    // Try setting it up immediately
    setupLanguageButton();
}

// Crucial: Execute immediately if DOM is already fully loaded and interactive,
// otherwise bind to the DOMContentLoaded listener. This guarantees script activation on all pages.
if (document.readyState !== 'loading') {
    initTranslation();
} else {
    document.addEventListener("DOMContentLoaded", initTranslation);
}

// ==========================================
// ===== DOCTORS ON BOARD FAST-FINDER =====
// ==========================================

const TRANSLATION_MAP = {
    // Locations
    'bangalore': 'বেঙ্গালুরু',
    'faridabad': 'ফরিদাবাদ',
    'gurgaon': 'গুরুগাঁও',
    
    // Specialties
    'gynecology & obstetrics': 'স্ত্রীরোগ ও প্রসূতিবিদ্যা',
    'bariatric & laparoscopic surgery': 'ব্যারিয়াট্রিক ও ল্যাপারোস্কোপিক সার্জারি',
    'cranio-maxillofacial surgery': 'ক্র্যানিও-ম্যাক্সিলোফেসিয়াল সার্জারি',
    'gynecology, obstetrics & infertility': 'স্ত্রীরোগ, প্রসূতিবিদ্যা এবং বন্ধ্যাত্ব',
    'radiology & ultrasonology': 'রেডিওলজি এবং আল্ট্রাসনোলজি',
    'liver transplant & hepatobiliary surgery': 'লিভার প্রতিস্থাপন এবং হেপাটোবিলিয়ারি সার্জারি',
    'spine surgery': 'মেরুদণ্ড সার্জারি',
    'plastic & aesthetic surgery': 'প্লাস্টিক এবং নান্দনিক সার্জারি',
    'cardiology': 'কার্ডিওলজি',
    'dermatology': 'চর্মরোগবিদ্যা',
    'ent specialist': 'ইএনটি বিশেষজ্ঞ',
    'gastroenterology': 'গ্যাস্ট্রোএন্টারোলজি',
    'orthopedic spine surgeon': 'অর্থোপেডিক স্পাইন সার্জন',
    'orthopedic surgery': 'অর্থোপেডিক সার্জারি',
    'fortis hospital, cunningham road': 'ফোর্টিস হাসপাতাল, কানিংহাম রোড',
    'cardio thoracic vascular surgery': 'কার্ডিও থোরাসিক ভাস্কুলার সার্জারি',
    'urology/andrology / robotics': 'ইউরোলজি/অ্যান্ড্রোলজি/রোবোটিক্স',
    'nephrology': 'মেডিডেল অনকোলজি',
    'medical oncology': 'মেডিকেল অনকোলজি',
    'surgical oncology': 'সার্জিক্যাল অনকোলজি',
    'gynaecology / uro - gynaecology / gyn- oncology / robotics': 'গাইনোকোলজি / ইউরো-গাইনোকোলজি / গাইন-অনকোলজি / রোবোটিক্স',
    'orthopaedics': 'অর্থোপেডিকস',
    'neuro surgery': 'নিউরোলজিক্যাল সার্জারি',
    'pulmonology': 'পালমোনোলজি',
    'surgical gastroenterology / general surgery / robotics': 'সার্জিক্যাল গ্যাস্ট্রোএন্টারোলজি / জেনারেল সার্জারি / রোবোটিক্স',
    'medical gastroenterology': 'মেডিকেল গ্যাস্ট্রোএন্টারোলজি',
    'internal medicine': 'ইন্টারনাল মেডিসিন',
    'endocrinology': 'এন্ডোক্রাইনোলজি',
    'dental science': 'ডেন্টাল সায়েন্স',
    'ent': 'ইএনটি',
    'ophthalmology': 'চক্ষু রোগ',
    'vascular surgery': 'ভাস্কুলার সার্জারি',
    'critical care': 'ক্রিটিক্যাল কেয়ার',
    'emergency': 'ইমার্জেন্সি',
    'psychiatry': 'সাইকিয়াট্রি',
    'orthopedics & sports medicine': 'অর্থোপেডics এবং ক্রীড়া ওষুধ',
    'neurology': 'নিউরোলজি',

    // Categories (for backup matching)
    'gynecology': 'স্ত্রীরোগ',
    'laparoscopic': 'ল্যাপারোস্কোপিক',
    'maxillofacial': 'ম্যাক্সিলোফেসিয়াল',
    'radiology': 'রেডিওলজি',
    'transplant': 'প্রতিস্থাপন',
    'spine': 'মেরুদণ্ড',
    'plastic': 'প্লাস্টিক',
    'orthopedic': 'অর্থোপেডিক',
    'ent': 'ইএনটি'
};

function getActiveLanguage() {
    try {
        return localStorage.getItem('selected_lang') || 'en';
    } catch (e) {
        const match = document.cookie.match(/(^| )googtrans=([^;]+)/);
        if (match && match[2].includes('/bn')) {
            return 'bn';
        }
        return 'en';
    }
}

function syncDatalistsLanguage() {
    const locDatalist = document.getElementById('fastFinderLocations');
    const specDatalist = document.getElementById('fastFinderSpecialities');
    if (!locDatalist || !specDatalist) return;

    const currentLang = getActiveLanguage();
    
    const locations = [...new Set(fastFinderDoctors.map(d => d.location))].sort();
    const specializations = [...new Set(fastFinderDoctors.map(d => d.specialization))].sort();

    const translatedLocs = locations.map(loc => {
        if (currentLang === 'bn') {
            return TRANSLATION_MAP[loc.toLowerCase()] || loc;
        }
        return loc;
    });

    const translatedSpecs = specializations.map(spec => {
        if (currentLang === 'bn') {
            return TRANSLATION_MAP[spec.toLowerCase()] || spec;
        }
        return spec;
    });

    locDatalist.innerHTML = translatedLocs.map(loc => `<option value="${loc}">`).join('');
    specDatalist.innerHTML = translatedSpecs.map(spec => `<option value="${spec}">`).join('');
}

const fastFinderDoctors = [
    {
        name: "Dr. Saraswathi Ramesh",
        qualification: "MBBS, MD (OBG), F.M.A.S, F.U.G",
        specialization: "Gynecology & Obstetrics",
        hospital: "A.V. Hospital",
        location: "Bangalore",
        timing: "10:00 AM - 02:00 PM & 07:00 PM - 09:00 PM",
        days: "Mon - Sat",
        category: "gynecology",
        featured: true
    },
    {
        name: "Dr. Ramesh Makam",
        qualification: "MBBS, DNB (Gen Surg), F.A.I.S, F.I.C.S, F.M.A.S",
        specialization: "Bariatric & Laparoscopic Surgery",
        hospital: "A.V. Hospital",
        location: "Bangalore",
        timing: "10:00 AM - 02:00 PM & 07:00 PM - 09:00 PM",
        days: "Mon - Sat",
        category: "laparoscopic",
        featured: true
    },
    {
        name: "Dr. Manjunath Subramanyam",
        qualification: "BDS, MDS (Maxillofacial Surgery), EU Fellowships",
        specialization: "Cranio-Maxillofacial Surgery",
        hospital: "Meenakshi Maxillofacial Surgery / CMFS",
        location: "Bangalore",
        timing: "10:00 AM - 05:00 PM (By Appt)",
        days: "Mon - Sat",
        category: "maxillofacial",
        featured: true
    },
    {
        name: "Dr. Gopika Rajesh",
        qualification: "MBBS, DCH, DNB (OBG)",
        specialization: "Gynecology, Obstetrics & Infertility",
        hospital: "A.V. Multispeciality Hospital",
        location: "Bangalore",
        timing: "12:30 PM - 05:00 PM",
        days: "Mon - Sat",
        category: "gynecology",
        featured: true
    },
    {
        name: "Dr. Subrata Saha",
        qualification: "MBBS, MD (Radio-Diagnosis), DMRD, FICR",
        specialization: "Radiology & Imaging Specialist",
        hospital: "Aspiring Medinovate Multispeciality Hospital",
        location: "Bangalore",
        timing: "09:00 AM - 01:00 PM & 05:00 PM - 08:00 PM",
        days: "Mon - Sat",
        category: "radiology",
        featured: true
    },
    {
        name: "Dr. Rajesh Murthy",
        qualification: "MBBS, DMRD, FRCR (London)",
        specialization: "Radiology & Ultrasonology",
        hospital: "A.V. Multispeciality Hospital",
        location: "Bangalore",
        timing: "09:30 AM - 01:30 PM & 05:30 PM - 08:30 PM",
        days: "Mon - Sat",
        category: "radiology",
        featured: true
    },
    {
        name: "Dr. Anupam Das",
        qualification: "MBBS, MS (Gen Surg), DNB (Surg Gastro)",
        specialization: "Liver Transplant & Hepatobiliary Surgery",
        hospital: "Sarvodaya Hospital",
        location: "Faridabad",
        timing: "09:00 AM - 05:00 PM (By Appt)",
        days: "Mon - Sat",
        category: "transplant",
        featured: false
    },
    {
        name: "Dr. Hitesh Garg",
        qualification: "MBBS, MS (Orthopaedics), Spine Fellowship (Yale, USA)",
        specialization: "Spine Surgery",
        hospital: "Artemis Hospital",
        location: "Gurgaon",
        timing: "10:00 AM - 04:00 PM (By Appt)",
        days: "Mon - Fri",
        category: "spine",
        featured: true
    },
    {
        name: "Dr. Sumit Kumar",
        qualification: "MBBS, MS (Gen Surg), MCh (Plastic Surgery)",
        specialization: "Plastic & Aesthetic Surgery",
        hospital: "Artemis Hospital",
        location: "Gurgaon",
        timing: "09:00 AM - 05:00 PM (By Appt)",
        days: "Mon - Sat",
        category: "plastic",
        featured: false
    },
    {
        name: "Dr. Dheeraj Batheja",
        qualification: "MBBS (MAMC), MS (Ortho), DNB, MRCS (England)",
        specialization: "Spine Surgery",
        hospital: "Artemis Hospital",
        location: "Gurgaon",
        timing: "09:00 AM - 06:00 PM",
        days: "Mon - Sat",
        category: "spine",
        featured: false
    },
    {
        name: "Dr. Ashalatha B.",
        qualification: "MBBS, MD (Gen Med), DM (Cardiology)",
        specialization: "Cardiology",
        hospital: "SRV Agadi Hospital",
        location: "Bangalore",
        timing: "06:00 PM - 07:00 PM",
        days: "Mon - Sat",
        category: "cardiology",
        featured: false
    },
    {
        name: "Dr. Adrin D'Souza",
        qualification: "MBBS, MD (DVL)",
        specialization: "Dermatology",
        hospital: "SRV Agadi Hospital",
        location: "Bangalore",
        timing: "04:45 PM - 05:00 PM (By Appt)",
        days: "Mon, Wed, Fri, Sat",
        category: "dermatology",
        featured: false
    },
    {
        name: "Dr. Pallavi Singh",
        qualification: "MBBS, MS (ENT), DNB, MRCS (ENT)",
        specialization: "ENT Specialist",
        hospital: "SRV Agadi Hospital",
        location: "Bangalore",
        timing: "10:00 AM - 02:00 PM",
        days: "Mon - Sat",
        category: "ent",
        featured: false
    },
    {
        name: "Dr. Sumukha",
        qualification: "MBBS, MD, DNB (Gastroenterology)",
        specialization: "Gastroenterology",
        hospital: "SRV Agadi Hospital",
        location: "Bangalore",
        timing: "05:30 PM - 06:30 PM",
        days: "Mon - Sat",
        category: "gastroenterology",
        featured: false
    },
    {
        name: "Dr. Subodh Shetty",
        qualification: "MBBS, MS (Ortho), Fellowship in Spine Surgery",
        specialization: "Orthopedic Spine Surgeon",
        hospital: "SRV Agadi Hospital",
        location: "Bangalore",
        timing: "12:00 PM - 01:00 PM (By Appt)",
        days: "Tue, Thu, Sat",
        category: "spine",
        featured: false
    },
    {
        name: "Dr. Sandeep Subbaiah",
        qualification: "MBBS, MS (Ortho), DNB (Ortho), FNB (Sports Med)",
        specialization: "Orthopedic Surgery",
        hospital: "SRV Agadi Hospital",
        location: "Bangalore",
        timing: "05:30 PM - 07:30 PM",
        days: "Tue, Thu, Fri",
        category: "orthopedic",
        featured: false
    }
];

// Append new doctors from Fortis Cunningham Road
fastFinderDoctors.push(
    {"id":24,"name":"Dr. Vivek Jawali","qualification":"MS, M.Ch, DNB, FIACS","specialization":"Cardio Thoracic Vascular Surgery","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"09:00 AM - 12:00 PM","days":"Thur & Sat","category":"cardiology","featured":false},
    {"id":25,"name":"Dr. Sanjay BS","qualification":"MBBS, MS","specialization":"Cardio Thoracic Vascular Surgery","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"11:00 AM - 01:00 PM","days":"Mon - Sat","category":"cardiology","featured":false},
    {"id":26,"name":"Dr. Gopi Aniyathodiyil","qualification":"MBBS, MD, DNB, DM","specialization":"Cardiology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:30 AM - 12:30 PM & 03:00 PM - 04:00 PM","days":"Mon - Sat","category":"cardiology","featured":false},
    {"id":27,"name":"Dr. Sridhara N","qualification":"MBBS, MD (Internal Medicine), DM (Cardiology)","specialization":"Cardiology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"02:00 PM - 03:30 PM","days":"Mon - Sat","category":"cardiology","featured":false},
    {"id":28,"name":"Dr. Prabhakar C Koregol","qualification":"MD, DM","specialization":"Cardiology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"08:30 AM - 09:30 AM","days":"Tue, Fri","category":"cardiology","featured":false},
    {"id":29,"name":"Dr. Mitesh Kumar","qualification":"MBBS, MD, DM","specialization":"Cardiology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:00 AM - 05:00 PM","days":"Mon - Sat","category":"cardiology","featured":false},
    {"id":30,"name":"Dr. Basavaraj Utagi","qualification":"MBBS, MD (Med), DM (Cardiology), FSCAI, IFESC","specialization":"Cardiology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:00 AM - 05:00 PM","days":"Mon - Sat","category":"cardiology","featured":false},
    {"id":31,"name":"Dr. Rangaraj R","qualification":"MBBS, MD (Internal Med), DM (Cardiolog)","specialization":"Cardiology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"01:30 PM - 02:30 PM","days":"Mon - Sat","category":"cardiology","featured":false},
    {"id":32,"name":"Dr. Jayaprakash Shenthar","qualification":"MBBS, MD, DNB (Internal Med), DM (Cardiolog), DNB","specialization":"Cardiology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"11:00 AM - 12:00 PM & 04:00 PM - 05:30 PM","days":"Mon - Fri","category":"cardiology","featured":false},
    {"id":33,"name":"Dr. Harsha G","qualification":"MBBS, MS (Ortho), M.Sc (Dip) Sports Medicine (UK)","specialization":"Orthopedics & Sports Medicine","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"11:00 AM - 04:00 PM & 02:00 PM - 04:00 PM","days":"Mon, Tue, Wed, Thu, Fri, Sat","category":"orthopedic","featured":false},
    {"id":34,"name":"Dr. Akash Gopi","qualification":"MBBS, MD (Internal Medicine), DrNB (Cardiology)","specialization":"Cardiology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"11:00 AM - 03:30 PM","days":"Mon - Sat","category":"cardiology","featured":false},
    {"id":35,"name":"Dr. Mohan Keshavamurthy","qualification":"MS, M.Ch (Uro), Fellow (HALIFAX), Fellow AST","specialization":"Urology/Andrology / Robotics","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"08:00 AM - 09:00 AM","days":"Mon, Wed, Fri","category":"urology","featured":false},
    {"id":36,"name":"Dr. Shakir Tabrez","qualification":"MBBS, MS, M.Ch, FICS, Dip MAS, Dip Robotic Surg","specialization":"Urology/Andrology / Robotics","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:30 AM - 02:30 PM","days":"Mon - Sat","category":"urology","featured":false},
    {"id":37,"name":"Dr. Shreyas N","qualification":"MBBS, MD, DNB (Urology)","specialization":"Urology/Andrology / Robotics","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"11:00 AM - 01:00 PM","days":"Mon - Sat","category":"urology","featured":false},
    {"id":38,"name":"Dr. Raghavendra N","qualification":"MD (Gen Med), DM (Nephrology)","specialization":"Nephrology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"02:30 PM - 05:00 PM","days":"Mon, Wed, Fri, Sat","category":"nephrology","featured":false},
    {"id":39,"name":"Dr. Vinod Nagesh","qualification":"MBBS, MD (Med) PGIMER, DM (Nephrology)","specialization":"Nephrology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"09:30 AM - 02:30 PM","days":"Mon - Sat","category":"nephrology","featured":false},
    {"id":40,"name":"Dr. Niti Raizada & Team","qualification":"MBBS, MD (Gen Med), DNB, DM (Oncol), MRCP","specialization":"Medical Oncology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:00 AM - 05:00 PM","days":"Mon - Sat","category":"oncology","featured":false},
    {"id":41,"name":"Dr. Rahul S. Kanaka","qualification":"MBBS, MS (Gen Surg), M.Ch (Surg Oncol), Fellow","specialization":"Surgical Oncology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:00 AM - 04:00 PM","days":"Mon - Sat","category":"oncology","featured":false},
    {"id":42,"name":"Dr. Ganesh Kumar K R","qualification":"MBBS, MS, DNB (OBG), DrNB (Surg Oncol), Fellow","specialization":"Surgical Oncology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:00 AM - 04:00 PM","days":"Mon - Sat","category":"oncology","featured":false},
    {"id":43,"name":"Dr. Shruthi S","qualification":"MBBS, MS (Gen Surg), M.Ch (Surg Oncol), FIAGES, FALS","specialization":"Surgical Oncology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:00 AM - 12:00 PM","days":"Mon - Sat","category":"oncology","featured":false},
    {"id":44,"name":"Dr. Rubina Shanawaz & Team","qualification":"MBBS, MS - OG, FICS, DRN (Germany), CU","specialization":"Gynaecology / Uro - Gynaecology / Gyn- Oncology / Robotics","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:00 AM - 01:30 PM","days":"Mon - Sat","category":"gynecology","featured":false},
    {"id":45,"name":"Dr. Punyashree R M","qualification":"MBBS, MS OBG, Fellowship Gynaec Oncol, FMAS","specialization":"Gynaecology / Uro - Gynaecology / Gyn- Oncology / Robotics","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"09:30 AM - 01:30 PM","days":"Wed & Fri","category":"gynecology","featured":false},
    {"id":46,"name":"Dr. Anand Chavan & Team","qualification":"MBBS, D.ORTHO","specialization":"Orthopaedics","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:00 AM - 03:00 PM","days":"Mon - Sat","category":"orthopedic","featured":false},
    {"id":47,"name":"Dr. Jayateerth W Kulkarni","qualification":"MBBS, MS, DNB (Ortho), FRCS, Fellow UK & Canada","specialization":"Orthopaedics","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"01:30 PM - 03:30 PM","days":"Tue, Thu, Sat","category":"orthopedic","featured":false},
    {"id":48,"name":"Dr. Sai Krishna B Naidu","qualification":"MBBS, MRCS, Dip SICOT, FRCS Ortho, M.Ch","specialization":"Orthopaedics","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"03:00 PM - 04:00 PM","days":"Mon - Sat","category":"orthopedic","featured":false},
    {"id":49,"name":"Dr. Deepak G Shivarathre","qualification":"MBBS, MRCS, FRCS (Tr & Orth), CCT (UK)","specialization":"Orthopaedics","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:00 AM - 04:00 PM","days":"Mon - Sat","category":"orthopedic","featured":false},
    {"id":50,"name":"Dr. Harish G Puranik","qualification":"MBBS, MS (Ortho), MSc Sports Med, Fellow UK & Ger","specialization":"Orthopaedics","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:00 AM - 04:00 PM","days":"Mon - Sat","category":"orthopedic","featured":false},
    {"id":51,"name":"Dr. Darshan Kumar A Jain","qualification":"MBBS, MS, FNB, MNAMS, Fellow NUH Singapore","specialization":"Orthopaedics","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"11:00 AM - 01:00 PM","days":"Mon, Wed, Fri","category":"orthopedic","featured":false},
    {"id":52,"name":"Dr. Chandana R Gowda","qualification":"MBBS, MD (Gen Med), DM (Neurology)","specialization":"Neurology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:00 AM - 03:30 PM","days":"Mon - Sat","category":"neurology","featured":false},
    {"id":53,"name":"Dr. Mohamed Mujahid Usman","qualification":"MBBS, MS (Gen Surg), M.Ch (Neurosurg)","specialization":"Neuro Surgery","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:30 AM - 03:00 PM","days":"Mon - Sat","category":"spine","featured":false},
    {"id":54,"name":"Dr. Sunil Buddappa","qualification":"MBBS, MS (Gen Surg), MCh (Neurosurg)","specialization":"Neuro Surgery","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:30 AM - 03:30 PM","days":"Mon - Sat","category":"spine","featured":false},
    {"id":55,"name":"Dr. Padma Sundaram","qualification":"MBBS, MD (TB & Chest), DNB (Resp Med)","specialization":"Pulmonology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:30 AM - 01:30 PM","days":"Mon - Sat","category":"pulmonology","featured":false},
    {"id":56,"name":"Dr. Bhimasena Rao","qualification":"MBBS, DNB Respiratory Diseases","specialization":"Pulmonology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"03:00 PM - 04:30 PM","days":"Tue & Thu","category":"pulmonology","featured":false},
    {"id":57,"name":"Dr. Srivatsa Lokeshwaran & Team","qualification":"MBBS, MD, Fellow Singapore & Japan, MABIP","specialization":"Pulmonology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:00 AM - 05:00 PM","days":"Mon - Sat","category":"pulmonology","featured":false},
    {"id":58,"name":"Dr. Shivaraj Kumar K V","qualification":"MBBS, MD, DNB (Respiratory Med)","specialization":"Pulmonology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:00 AM - 02:00 PM","days":"Mon, Thu, Sat","category":"pulmonology","featured":false},
    {"id":59,"name":"Dr. Chandrakant K","qualification":"MBBS, MD (Internal Med), DNB (Medical Gastro)","specialization":"Medical Gastroenterology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"11:00 AM - 03:30 PM","days":"Mon - Sat","category":"gastroenterology","featured":false},
    {"id":60,"name":"Dr. Shashikiran B D","qualification":"MBBS, MS, MCLS, Mch (Surg Gastro & Liver)","specialization":"Surgical Gastroenterology / General Surgery / Robotics","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"11:00 AM - 03:00 PM","days":"Tue, Thu, Sat","category":"gastroenterology","featured":false},
    {"id":61,"name":"Dr. Shashikiran N J","qualification":"MBBS, MS, M.Ch (AIIMS) (Minimal Access Surgery)","specialization":"Surgical Gastroenterology / General Surgery / Robotics","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"11:00 AM - 01:00 PM","days":"Tue, Thu, Sat","category":"gastroenterology","featured":false},
    {"id":62,"name":"Dr. Bhanu Prakash Raju","qualification":"MBBS, MS, FNB (Minimal Access & Bariatric)","specialization":"Surgical Gastroenterology / General Surgery / Robotics","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"11:00 AM - 01:00 PM","days":"Mon, Wed, Fri","category":"gastroenterology","featured":false},
    {"id":63,"name":"Dr. Pradeep C","qualification":"MBBS, MD (General Medicine)","specialization":"Internal Medicine","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"09:30 AM - 03:00 PM","days":"Mon - Sat","category":"medicine","featured":false},
    {"id":64,"name":"Dr. G Nasiruddin","qualification":"MBBS, MD (General Medicine)","specialization":"Internal Medicine","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"11:00 AM - 03:00 PM","days":"Mon - Sat","category":"medicine","featured":false},
    {"id":65,"name":"Dr. Someshekar Reddy","qualification":"MBBS, MD (Med), DM (Endocrinology)","specialization":"Endocrinology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"12:30 PM - 01:30 PM","days":"Mon, Wed, Fri","category":"endocrinology","featured":false},
    {"id":66,"name":"Dr. Sanjay A C Reddy","qualification":"MBBS, MD (Gen Medicine)","specialization":"Endocrinology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"09:30 AM - 12:30 PM","days":"Tue, Thu, Sat","category":"endocrinology","featured":false},
    {"id":67,"name":"Dr. Jaidev Yadav","qualification":"MD (Dermatology), FRGUHS (Lasers & Cosmetology)","specialization":"Dermatology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"11:00 AM - 04:00 PM","days":"Mon - Sat","category":"dermatology","featured":false},
    {"id":68,"name":"Dr. Geetha K Patil","qualification":"BDS, MDS","specialization":"Dental Science","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"11:00 AM - 03:00 PM","days":"Wed - Sat","category":"dental","featured":false},
    {"id":69,"name":"Dr. Ravi Manohar","qualification":"MBBS, DLO, FRCS","specialization":"ENT","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"09:30 AM - 12:00 PM","days":"Mon - Sat","category":"ent","featured":false},
    {"id":70,"name":"Dr. Babu M S","qualification":"MBBS, DLO","specialization":"ENT","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"03:00 PM - 03:30 PM","days":"Mon - Sat","category":"ent","featured":false},
    {"id":71,"name":"Dr. Rekha B Patil","qualification":"MBBS, MS","specialization":"Ophthalmology","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"10:30 AM - 12:30 PM","days":"Mon - Sat","category":"ophthalmology","featured":false},
    {"id":72,"name":"Dr. Sumanth Raj KB","qualification":"MBBS, MS (Gen Surg), Fellow Vascular & Endovas","specialization":"Vascular Surgery","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"02:00 PM - 03:30 PM","days":"Mon - Sat","category":"vascular","featured":false},
    {"id":73,"name":"Dr. Shankar Kalgudi","qualification":"MBBS, MD, IDCCM, EDIC, FCCM, FECMO","specialization":"Critical Care","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"11:00 AM - 12:00 PM","days":"Mon - Sat","category":"critical","featured":false},
    {"id":74,"name":"Dr. Amjad Khan","qualification":"MBBS, PGDCC","specialization":"Emergency","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"24/7 (Emergency Duty)","days":"Mon - Sun","category":"emergency","featured":false},
    {"id":75,"name":"Dr. Darshan YJ","qualification":"MBBS, MD (Psychiatry)","specialization":"Psychiatry","hospital":"Fortis Hospital, Cunningham Road","location":"Bangalore","timing":"02:00 PM - 04:00 PM","days":"Mon - Sat","category":"psychiatry","featured":false}
);

// Assign sequential IDs to fastFinderDoctors dynamically for cross-page links (IDs 9 to 23)
fastFinderDoctors.forEach((doc, idx) => {
    if (!doc.id) {
        doc.id = 9 + idx;
    }
});

function getSpecialtyGradient(category) {
    switch (category) {
        case 'cardiology':
            return 'linear-gradient(135deg, #0d9488, #0f766e)'; // Teal
        case 'spine':
        case 'orthopedic':
            return 'linear-gradient(135deg, #3b82f6, #1d4ed8)'; // Blue
        case 'gynecology':
            return 'linear-gradient(135deg, #ec4899, #be185d)'; // Pink/Rose
        case 'maxillofacial':
        case 'laparoscopic':
            return 'linear-gradient(135deg, #10b981, #047857)'; // Emerald
        case 'transplant':
        case 'oncology':
            return 'linear-gradient(135deg, #f59e0b, #b45309)'; // Amber
        case 'plastic':
            return 'linear-gradient(135deg, #8b5cf6, #5b21b6)'; // Purple
        case 'radiology':
            return 'linear-gradient(135deg, #6366f1, #4f46e5)'; // Indigo
        case 'urology':
            return 'linear-gradient(135deg, #0284c7, #0369a1)'; // Light Blue
        case 'nephrology':
            return 'linear-gradient(135deg, #06b6d4, #0891b2)'; // Cyan
        case 'pulmonology':
            return 'linear-gradient(135deg, #475569, #334155)'; // Slate/Gray
        case 'gastroenterology':
            return 'linear-gradient(135deg, #f97316, #ea580c)'; // Orange
        case 'medicine':
            return 'linear-gradient(135deg, #7c3aed, #6d28d9)'; // Violet
        case 'endocrinology':
            return 'linear-gradient(135deg, #f43f5e, #e11d48)'; // Rose
        case 'dermatology':
            return 'linear-gradient(135deg, #ec4899, #be185d)'; // Pink/Rose
        case 'dental':
            return 'linear-gradient(135deg, #10b981, #047857)'; // Emerald
        case 'ent':
            return 'linear-gradient(135deg, #64748b, #334155)'; // Slate
        case 'ophthalmology':
            return 'linear-gradient(135deg, #6366f1, #4f46e5)'; // Indigo
        case 'vascular':
            return 'linear-gradient(135deg, #b91c1c, #991b1b)'; // Dark Red
        case 'critical':
            return 'linear-gradient(135deg, #ef4444, #dc2626)'; // Red
        case 'emergency':
            return 'linear-gradient(135deg, #ea580c, #c2410c)'; // Dark Orange
        case 'psychiatry':
            return 'linear-gradient(135deg, #d946ef, #c026d3)'; // Fuchsia
        case 'neurology':
            return 'linear-gradient(135deg, #3b82f6, #1d4ed8)'; // Blue
        default:
            return 'linear-gradient(135deg, #64748b, #334155)'; // Slate
    }
}

function getDoctorInitials(name) {
    const parts = name.replace('Dr.', '').trim().split(' ');
    if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0] ? parts[0].substring(0, 2).toUpperCase() : 'DR';
}

function injectFastFinderStyles() {
    if (document.getElementById('fastFinderStyles')) return;
    const styleSheet = document.createElement('style');
    styleSheet.id = 'fastFinderStyles';
    styleSheet.textContent = `
    /* ===== Fast Finder Hover Panel (Doctors On Board) ===== */
    .fast-finder-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(15, 23, 42, 0.4);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      z-index: 1040;
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.4s;
    }

    .fast-finder-overlay.active {
      opacity: 1;
      visibility: visible;
    }

    .fast-finder-panel {
      position: fixed;
      top: 90px;
      left: 50%;
      transform: translateX(-50%) translateY(-20px);
      width: 90%;
      max-width: 1100px;
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: 1px solid rgba(255, 255, 255, 0.4);
      border-radius: 24px;
      box-shadow: 0 20px 40px -15px rgba(15, 23, 42, 0.2), 
                  0 0 0 1px rgba(15, 23, 42, 0.05),
                  inset 0 1px 0 rgba(255, 255, 255, 0.6);
      z-index: 1050;
      opacity: 0;
      visibility: hidden;
      padding: 30px;
      transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s, visibility 0.4s;
      max-height: 80vh;
      display: flex;
      flex-direction: column;
    }

    .fast-finder-panel.active {
      opacity: 1;
      visibility: visible;
      transform: translateX(-50%) translateY(0);
    }

    .fast-finder-header {
      border-bottom: 1px solid rgba(13, 148, 136, 0.1);
      padding-bottom: 15px;
      margin-bottom: 20px;
    }

    .fast-finder-title {
      font-family: 'Poppins', sans-serif;
      font-size: 1.5rem;
      font-weight: 700;
      background: linear-gradient(135deg, #0d9488, #0f766e);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin-bottom: 5px;
    }

    .fast-finder-subtitle {
      font-size: 0.9rem;
      color: #64748b;
      margin-bottom: 0;
    }

    .search-bars-container {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-bottom: 25px;
    }

    .search-field-wrapper {
      position: relative;
    }

    .search-field-icon {
      position: absolute;
      left: 20px;
      top: 50%;
      transform: translateY(-50%);
      color: #0d9488;
      font-size: 1.1rem;
      pointer-events: none;
    }

    .search-field-input {
      width: 100%;
      padding: 14px 20px 14px 50px;
      border-radius: 14px;
      border: 1px solid rgba(13, 148, 136, 0.2);
      background: rgba(255, 255, 255, 0.75);
      font-family: 'Inter', sans-serif;
      font-size: 0.95rem;
      font-weight: 500;
      color: #1e293b;
      box-shadow: inset 0 2px 4px rgba(13, 148, 136, 0.02);
      transition: all 0.3s ease;
    }

    .search-field-input:focus {
      outline: none;
      border-color: #0d9488;
      background: #ffffff;
      box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.15), 
                  0 4px 12px rgba(15, 23, 42, 0.05);
    }

    .results-scroll-container {
      overflow-y: auto;
      flex-grow: 1;
      padding-right: 5px;
      margin-right: -5px;
    }

    /* Beautiful custom scrollbar */
    .results-scroll-container::-webkit-scrollbar {
      width: 6px;
    }

    .results-scroll-container::-webkit-scrollbar-track {
      background: transparent;
    }

    .results-scroll-container::-webkit-scrollbar-thumb {
      background: rgba(13, 148, 136, 0.2);
      border-radius: 10px;
    }

    .results-scroll-container::-webkit-scrollbar-thumb:hover {
      background: rgba(13, 148, 136, 0.4);
    }

    .results-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 15px;
    }

    .doctor-mini-card {
      display: flex;
      align-items: center;
      gap: 15px;
      background: #ffffff;
      border-radius: 16px;
      padding: 15px;
      border: 1px solid rgba(13, 148, 136, 0.08);
      box-shadow: 0 4px 6px -1px rgba(15, 23, 42, 0.03);
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      position: relative;
      overflow: hidden;
    }

    .doctor-mini-card:hover {
      transform: translateY(-2px);
      border-color: rgba(13, 148, 136, 0.3);
      box-shadow: 0 10px 20px -8px rgba(15, 23, 42, 0.08), 
                  0 0 0 1px rgba(13, 148, 136, 0.05);
    }

    .doctor-mini-avatar {
      width: 60px;
      height: 60px;
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Poppins', sans-serif;
      font-weight: 700;
      font-size: 1.25rem;
      color: white;
      flex-shrink: 0;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);
    }

    .doctor-mini-details {
      flex-grow: 1;
      min-width: 0;
    }

    .doctor-mini-name {
      font-family: 'Poppins', sans-serif;
      font-size: 1rem;
      font-weight: 600;
      color: #1e293b;
      margin-bottom: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .doctor-mini-degree {
      font-size: 0.75rem;
      color: #64748b;
      font-style: italic;
      margin-bottom: 4px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .doctor-mini-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-bottom: 6px;
    }

    .doctor-mini-badge {
      font-size: 0.68rem;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 50px;
    }

    .badge-specialty {
      background: rgba(13, 148, 136, 0.1);
      color: #0d9488;
    }

    .badge-location {
      background: rgba(245, 158, 11, 0.1);
      color: #d97706;
    }

    .doctor-mini-hospital {
      font-size: 0.75rem;
      font-weight: 500;
      color: #475569;
      display: flex;
      align-items: center;
      gap: 4px;
      margin-bottom: 2px;
    }

    .doctor-mini-hospital i {
      color: #94a3b8;
      font-size: 0.8rem;
    }

    .doctor-mini-timing {
      font-size: 0.72rem;
      color: #64748b;
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .doctor-mini-timing i {
      color: #94a3b8;
      font-size: 0.75rem;
    }

    .doctor-mini-action {
      padding: 8px;
      border-radius: 10px;
      background: rgba(13, 148, 136, 0.05);
      color: #0d9488;
      border: none;
      font-size: 0.9rem;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s ease;
      flex-shrink: 0;
      text-decoration: none;
    }

    .doctor-mini-action:hover {
      background: #0d9488;
      color: white;
      transform: scale(1.05);
    }

    .no-results-view {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px 20px;
      text-align: center;
      background: rgba(255, 255, 255, 0.5);
      border-radius: 16px;
      border: 1px dashed rgba(13, 148, 136, 0.2);
    }

    .no-results-icon {
      font-size: 2.5rem;
      color: #94a3b8;
      margin-bottom: 12px;
    }

    .no-results-text {
      font-family: 'Poppins', sans-serif;
      font-size: 1.1rem;
      font-weight: 600;
      color: #475569;
      margin-bottom: 4px;
    }

    .no-results-sub {
      font-size: 0.85rem;
      color: #64748b;
      max-width: 350px;
      margin-bottom: 15px;
    }

    .no-results-btn {
      padding: 8px 20px;
      border-radius: 50px;
      font-size: 0.85rem;
      font-weight: 600;
      text-decoration: none;
    }

    @media (max-width: 991px) {
      .fast-finder-panel {
        width: 95%;
        padding: 20px;
        top: 80px;
      }
      .results-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 767px) {
      .search-bars-container {
        grid-template-columns: 1fr;
        gap: 10px;
      }
      .fast-finder-panel {
        max-height: 75vh;
      }
    }
    `;
    document.head.appendChild(styleSheet);
}

function injectFastFinderPanel() {
    if (document.getElementById('fastFinderOverlay')) return;

    // Inject styles dynamically so they load cleanly on any page (even page-specific ones)
    injectFastFinderStyles();

    // Create Fast-Finder Overlay & Panel HTML
    const overlayDiv = document.createElement('div');
    overlayDiv.id = 'fastFinderOverlay';
    overlayDiv.className = 'fast-finder-overlay';
    
    const panelDiv = document.createElement('div');
    panelDiv.id = 'fastFinderPanel';
    panelDiv.className = 'fast-finder-panel';
    panelDiv.innerHTML = `
        <div class="fast-finder-header">
            <h3 class="fast-finder-title"><i class="fas fa-search me-2"></i>Doctors Fast-Finder</h3>
            <p class="fast-finder-subtitle">Hovered! Search or select from the options below to find the best specialists instantly.</p>
        </div>
        <div class="search-bars-container">
            <div class="search-field-wrapper">
                <i class="fas fa-map-marker-alt search-field-icon"></i>
                <input type="text" id="fastFinderLocationInput" class="search-field-input" placeholder="Search by Location/City... (e.g. Bangalore)" list="fastFinderLocations" autocomplete="off">
                <datalist id="fastFinderLocations"></datalist>
            </div>
            <div class="search-field-wrapper">
                <i class="fas fa-stethoscope search-field-icon"></i>
                <input type="text" id="fastFinderSpecializationInput" class="search-field-input" placeholder="Search by Specialty... (e.g. Spine Surgery)" list="fastFinderSpecialities" autocomplete="off">
                <datalist id="fastFinderSpecialities"></datalist>
            </div>
        </div>
        <div class="results-scroll-container">
            <div id="fastFinderResults" class="results-grid"></div>
        </div>
    `;

    document.body.appendChild(overlayDiv);
    document.body.appendChild(panelDiv);

    // Dynamic translation synchronization
    syncDatalistsLanguage();

    // Initial render (featured doctors)
    renderFastFinderResults();
}

function renderFastFinderResults() {
    const resultsContainer = document.getElementById('fastFinderResults');
    if (!resultsContainer) return;

    const locQuery = document.getElementById('fastFinderLocationInput').value.trim().toLowerCase();
    const specQuery = document.getElementById('fastFinderSpecializationInput').value.trim().toLowerCase();

    let filtered = [];
    let isSearchActive = locQuery !== "" || specQuery !== "";

    if (isSearchActive) {
        filtered = fastFinderDoctors.filter(doc => {
            const locLower = doc.location.toLowerCase();
            const specLower = doc.specialization.toLowerCase();
            const catLower = doc.category.toLowerCase();

            const locBn = TRANSLATION_MAP[locLower] ? TRANSLATION_MAP[locLower].toLowerCase() : "";
            const specBn = TRANSLATION_MAP[specLower] ? TRANSLATION_MAP[specLower].toLowerCase() : "";
            const catBn = TRANSLATION_MAP[catLower] ? TRANSLATION_MAP[catLower].toLowerCase() : "";

            const matchLoc = !locQuery || locLower.includes(locQuery) || locBn.includes(locQuery);
            const matchSpec = !specQuery || specLower.includes(specQuery) || specBn.includes(specQuery) || catLower.includes(specQuery) || catBn.includes(specQuery);

            return matchLoc && matchSpec;
        });
    } else {
        // Show featured doctors if no search query
        filtered = fastFinderDoctors.filter(doc => doc.featured);
    }

    resultsContainer.innerHTML = "";

    if (filtered.length > 0) {
        filtered.forEach(doc => {
            const initials = getDoctorInitials(doc.name);
            const gradient = getSpecialtyGradient(doc.category);
            
            const card = document.createElement('div');
            card.className = 'doctor-mini-card';
            card.innerHTML = `
                <div class="doctor-mini-avatar" style="background: ${gradient};">
                    ${initials}
                </div>
                <div class="doctor-mini-details">
                    <h4 class="doctor-mini-name">${doc.name}</h4>
                    <div class="doctor-mini-degree">${doc.qualification}</div>
                    <div class="doctor-mini-badges">
                        <span class="doctor-mini-badge badge-specialty">${doc.specialization}</span>
                        <span class="doctor-mini-badge badge-location"><i class="fas fa-map-marker-alt me-1"></i>${doc.location}</span>
                    </div>
                    <div class="doctor-mini-hospital">
                        <i class="fas fa-hospital"></i> ${doc.hospital}
                    </div>
                    <div class="doctor-mini-timing">
                        <i class="far fa-clock"></i> ${doc.timing} (${doc.days})
                    </div>
                </div>
                <div class="d-flex flex-column gap-2" style="flex-shrink: 0;">
                    <a href="doctors.html?doctor_id=${doc.id}" class="doctor-mini-action" title="View Details" style="background: rgba(14, 165, 233, 0.08); color: #0284c7;">
                        <i class="fas fa-eye"></i>
                    </a>
                    <a href="contact.html" class="doctor-mini-action" title="Book Consultation">
                        <i class="fas fa-calendar-check"></i>
                    </a>
                </div>
            `;
            resultsContainer.appendChild(card);
        });
    } else {
        resultsContainer.innerHTML = `
            <div class="no-results-view col-span-2" style="grid-column: span 2;">
                <div class="no-results-icon">
                    <i class="fas fa-user-md-slash"></i>
                </div>
                <div class="no-results-text">No Specialists Found</div>
                <div class="no-results-sub">We couldn't find a doctor matching those criteria. However, we have many more on-call specialists available.</div>
                <a href="contact.html" class="btn btn-teal no-results-btn" style="background-color: #0d9488; color: white; border-radius: 50px; font-weight: 600;">Contact Our Coordinators</a>
            </div>
        `;
    }
}

function setupFastFinderListeners() {
    // Look for navlinks matching Doctors on board
    const navlinks = Array.from(document.querySelectorAll('a')).filter(a => 
        a.textContent.trim().toLowerCase().includes('doctors on board') || 
        a.getAttribute('href')?.includes('doctors.html')
    );

    const overlay = document.getElementById('fastFinderOverlay');
    const panel = document.getElementById('fastFinderPanel');
    const locInput = document.getElementById('fastFinderLocationInput');
    const specInput = document.getElementById('fastFinderSpecializationInput');

    if (!panel || !overlay) return;

    let hoverTimer = null;

    function showPanel() {
        if (hoverTimer) clearTimeout(hoverTimer);
        injectFastFinderPanel(); // safeguard
        
        // Sync datalists language dynamically every time panel is shown
        syncDatalistsLanguage();

        // Reposition right under the sticky navbar/topbar (ignoring vertical sidebar nav)
        const header = document.querySelector('.navbar.sticky-top') || 
                       document.querySelector('.dash-topbar') || 
                       document.querySelector('.navbar') || 
                       document.querySelector('nav:not(.sidebar-nav)');
        if (header) {
            const rect = header.getBoundingClientRect();
            panel.style.top = `${rect.bottom + 5}px`;
        } else {
            panel.style.top = '80px'; // safe fallback
        }

        panel.classList.add('active');
        overlay.classList.add('active');
    }

    function hidePanel() {
        if (hoverTimer) clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => {
            // Keep panel visible if either search input is currently focused
            const activeEl = document.activeElement;
            if (activeEl === locInput || activeEl === specInput) {
                return;
            }
            panel.classList.remove('active');
            overlay.classList.remove('active');
        }, 250); // 250ms anti-flicker buffer
    }

    function cancelHide() {
        if (hoverTimer) clearTimeout(hoverTimer);
    }

    // Bind hover to navlinks
    navlinks.forEach(link => {
        link.addEventListener('mouseenter', showPanel);
        link.addEventListener('mouseleave', hidePanel);
    });

    // Bind hover to panel and overlay so mouse movement into it keeps it open
    panel.addEventListener('mouseenter', cancelHide);
    panel.addEventListener('mouseleave', hidePanel);
    overlay.addEventListener('mouseenter', cancelHide);
    overlay.addEventListener('mouseleave', hidePanel);

    // Close panel when clicking outside of it and the navlinks
    document.addEventListener('click', function(e) {
        const isClickInsidePanel = panel.contains(e.target);
        const isClickInsideNavLink = navlinks.some(link => link.contains(e.target));
        if (!isClickInsidePanel && !isClickInsideNavLink) {
            panel.classList.remove('active');
            overlay.classList.remove('active');
        }
    });

    // Handle blur event on inputs to trigger closing if the mouse is already outside
    const handleInputBlur = () => {
        setTimeout(() => {
            const activeEl = document.activeElement;
            if (activeEl !== locInput && activeEl !== specInput) {
                // Check if mouse is hover-outside (activeEl is outside the panel)
                // If cursor is outside panel, close it
                if (!panel.matches(':hover') && !navlinks.some(link => link.matches(':hover'))) {
                    panel.classList.remove('active');
                    overlay.classList.remove('active');
                }
            }
        }, 150);
    };

    if (locInput) locInput.addEventListener('blur', handleInputBlur);
    if (specInput) specInput.addEventListener('blur', handleInputBlur);

    // Bind real-time input filtering
    if (locInput) {
        locInput.addEventListener('input', renderFastFinderResults);
        locInput.addEventListener('change', renderFastFinderResults);
    }
    if (specInput) {
        specInput.addEventListener('input', renderFastFinderResults);
        specInput.addEventListener('change', renderFastFinderResults);
    }
}

// Ensure execution inside DOMContentLoaded context globally
if (document.readyState !== 'loading') {
    injectFastFinderPanel();
    setupFastFinderListeners();
} else {
    document.addEventListener("DOMContentLoaded", function() {
        injectFastFinderPanel();
        setupFastFinderListeners();
    });
}
