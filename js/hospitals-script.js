// Hospitals data
const hospitalsData = [
    {
        id: 1,
        name: "Apollo Hospitals",
        city: "Delhi",
        accreditation: "both",
        specialties: ["cardiology", "orthopedics", "oncology", "transplant", "neuro", "ivf"],
        image: "image/Apollo.jpg",
        rating: 4.9,
        reviews: 2500,
        established: 1983,
        beds: 750,
        description: "Multi-specialty tertiary care hospital with state-of-the-art facilities and world-renowned doctors.",
        features: ["Robotic Surgery", "Advanced ICU", "Transplant Center", "Cancer Institute", "Cardiac Center"],
        departments: [
            "Cardiology & Cardiac Surgery",
            "Orthopedics & Joint Replacement", 
            "Oncology & Cancer Care",
            "Neurosciences",
            "Organ Transplant",
            "Fertility & IVF"
        ],
        address: "Mathura Road, Delhi 110076, India",
        phone: "+91-11-7171-7171",
        email: "info@apollohospitals.com"
    },
    {
        id: 2,
        name: "Fortis Healthcare",
        city: "Mumbai",
        accreditation: "jci",
        specialties: ["cardiology", "orthopedics", "oncology", "neuro"],
        image: "image/fortish.jpg",
        rating: 4.8,
        reviews: 1800,
        established: 2001,
        beds: 500,
        description: "Leading healthcare provider specializing in cardiac care, neurosciences and organ transplant.",
        features: ["Cardiac Sciences", "Neuro Sciences", "Oncology", "Emergency Care", "Robotic Surgery"],
        departments: [
            "Cardiac Sciences",
            "Neuro Sciences",
            "Orthopedics",
            "Oncology",
            "Gastroenterology",
            "Emergency Medicine"
        ],
        address: "Mulund Goregaon Link Road, Mumbai 400078, India",
        phone: "+91-22-6833-4455",
        email: "info@fortishealthcare.com"
    },
    {
        id: 3,
        name: "Max Healthcare",
        city: "Delhi",
        accreditation: "both",
        specialties: ["cardiology", "orthopedics", "oncology", "ivf"],
        image: "image/max-hospital.jpg",
        rating: 4.9,
        reviews: 2200,
        established: 2001,
        beds: 600,
        description: "Premium healthcare with world-class medical infrastructure and expert specialists.",
        features: ["Super Specialty Care", "Advanced Diagnostics", "Minimal Access Surgery", "Fertility Center"],
        departments: [
            "Cardiac Sciences",
            "Orthopedics & Joint Replacement",
            "Oncology",
            "Fertility & IVF",
            "Gastroenterology",
            "Nephrology"
        ],
        address: "Press Enclave Road, Saket, Delhi 110017, India",
        phone: "+91-11-6655-8888",
        email: "info@maxhealthcare.com"
    },
    {
        id: 4,
        name: "Manipal Hospitals",
        city: "Bangalore",
        accreditation: "nabh",
        specialties: ["cardiology", "orthopedics", "neuro", "ivf"],
        image: "image/Manipal-banglore.jpg",
        rating: 4.7,
        reviews: 1500,
        established: 1991,
        beds: 650,
        description: "Comprehensive healthcare services with advanced medical technology and experienced doctors.",
        features: ["Comprehensive Care", "Advanced Technology", "Medical Research", "Health Check-ups"],
        departments: [
            "Cardiology",
            "Neurology & Neurosurgery",
            "Orthopedics",
            "Fertility & IVF",
            "Gastroenterology",
            "Urology"
        ],
        address: "HAL Airport Road, Bangalore 560017, India",
        phone: "+91-80-2502-4444",
        email: "info@manipalhospitals.com"
    },
    {
        id: 5,
        name: "Kokilaben Hospital",
        city: "Mumbai",
        accreditation: "jci",
        specialties: ["cardiology", "oncology", "transplant", "neuro"],
        image: "image/Kokilaben.webp",
        rating: 4.8,
        reviews: 1200,
        established: 2009,
        beds: 750,
        description: "State-of-the-art hospital with comprehensive medical services and advanced technology.",
        features: ["Robotic Surgery", "Organ Transplant", "Cancer Care", "Cardiac Sciences", "Neuro Sciences"],
        departments: [
            "Cardiac Sciences",
            "Oncology",
            "Organ Transplant",
            "Neuro Sciences",
            "Orthopedics",
            "Emergency Medicine"
        ],
        address: "Rao Saheb Achutrao Patwardhan Marg, Mumbai 400053, India",
        phone: "+91-22-3099-9999",
        email: "info@kokilabenhospital.com"
    },
    {
        id: 6,
        name: "Global Hospitals",
        city: "Chennai",
        accreditation: "nabh",
        specialties: ["transplant", "oncology", "cardiology"],
        image: "image/Global-Hospital.webp",
        rating: 4.6,
        reviews: 900,
        established: 1999,
        beds: 450,
        description: "Specialized in multi-organ transplantation and complex medical procedures.",
        features: ["Organ Transplant", "Liver Diseases", "Gastroenterology", "Oncology", "Cardiology"],
        departments: [
            "Liver Transplant",
            "Gastroenterology",
            "Oncology",
            "Cardiology",
            "Nephrology",
            "Emergency Care"
        ],
        address: "439, Cheran Nagar, Chennai 600100, India",
        phone: "+91-44-4477-7777",
        email: "info@globalhospitals.com"
    }
];

// Initialize when document is ready
$(document).ready(function() {
    // Initialize AOS
    AOS.init({
        duration: 800,
        easing: 'ease-in-out',
        once: true,
        mirror: false
    });

    // Set current year in footer
    $('#currentYear').text(new Date().getFullYear());

    // Load initial hospitals
    loadHospitals(hospitalsData);

    // Filter functionality
    $('#cityFilter, #specialtyFilter, #accreditationFilter').on('change', filterHospitals);

    // Reset filters
    $('#resetFilters').on('click', function() {
        $('#cityFilter, #specialtyFilter, #accreditationFilter').val('all');
        loadHospitals(hospitalsData);
    });

    // Load more hospitals
    $('#loadMoreHospitals').on('click', function() {
        // In a real application, this would load more data from an API
        $(this).html('<i class="fas fa-check me-2"></i>All Hospitals Loaded').prop('disabled', true);
    });

    // Back to top button
    $(window).on('scroll', function() {
        if ($(this).scrollTop() > 300) {
            $('#backToTop').addClass('show');
        } else {
            $('#backToTop').removeClass('show');
        }
    });

    $('#backToTop').on('click', function(e) {
        e.preventDefault();
        $('html, body').animate({scrollTop: 0}, 800);
    });
});

// Load hospitals into the page
function loadHospitals(hospitals) {
    const container = $('#hospitalsContainer');
    container.empty();

    hospitals.forEach((hospital, index) => {
        const hospitalCard = createHospitalCard(hospital, index);
        container.append(hospitalCard);
    });
}

// Create hospital card HTML
function createHospitalCard(hospital, index) {
    const delay = (index % 3) * 100;
    const accreditationBadge = getAccreditationBadge(hospital.accreditation);
    
    return `
        <div class="col-md-6 col-lg-4" data-aos="fade-up" data-aos-delay="${delay}">
            <div class="hospital-card-modern card h-100 border-0 shadow-sm overflow-hidden" data-id="${hospital.id}">
                <div class="hospital-image-wrapper position-relative">
                    <img src="${hospital.image}" class="card-img-top" alt="${hospital.name}">
                    <div class="hospital-overlay">
                        <div class="overlay-content">
                            <button class="btn btn-light btn-sm rounded-pill me-2 view-details" data-id="${hospital.id}">
                                <i class="fas fa-eye me-1"></i>Details
                            </button>
                            <a href="contact.html" class="btn btn-primary btn-sm rounded-pill">
                                <i class="fas fa-calendar me-1"></i>Enquire
                            </a>
                        </div>
                    </div>
                    <div class="hospital-badge">
                        ${accreditationBadge}
                    </div>
                </div>
                <div class="card-body p-4">
                    <h5 class="card-title fw-bold mb-2">${hospital.name}</h5>
                    <div class="hospital-meta mb-3">
                        <div class="d-flex align-items-center mb-2">
                            <i class="fas fa-map-marker-alt text-muted me-2"></i>
                            <small class="text-muted">${hospital.city}</small>
                        </div>
                        <div class="d-flex align-items-center mb-2">
                            <i class="fas fa-procedures text-muted me-2"></i>
                            <small class="text-muted">${hospital.beds} Beds</small>
                        </div>
                        <div class="d-flex align-items-center">
                            <i class="fas fa-star text-warning me-2"></i>
                            <small class="text-muted">${hospital.rating}/5 (${hospital.reviews} Reviews)</small>
                        </div>
                    </div>
                    <p class="card-text text-muted small mb-3">${hospital.description}</p>
                    <div class="hospital-features">
                        ${hospital.features.slice(0, 3).map(feature => 
                            `<span class="badge bg-light text-dark">${feature}</span>`
                        ).join('')}
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Get accreditation badge
function getAccreditationBadge(accreditation) {
    switch(accreditation) {
        case 'jci':
            return '<i class="fas fa-globe-americas me-1"></i> JCI';
        case 'nabh':
            return '<i class="fas fa-shield-alt me-1"></i> NABH';
        case 'both':
            return '<i class="fas fa-award me-1"></i> JCI & NABH';
        default:
            return '';
    }
}

// Filter hospitals based on selected filters
function filterHospitals() {
    const city = $('#cityFilter').val();
    const specialty = $('#specialtyFilter').val();
    const accreditation = $('#accreditationFilter').val();

    let filteredHospitals = hospitalsData.filter(hospital => {
        let match = true;
        
        // Filter by city
        if (city !== 'all') {
            const hospitalCity = hospital.city.toLowerCase();
            match = match && hospitalCity.includes(city);
        }
        
        // Filter by specialty
        if (specialty !== 'all') {
            match = match && hospital.specialties.includes(specialty);
        }
        
        // Filter by accreditation
        if (accreditation !== 'all') {
            match = match && hospital.accreditation === accreditation;
        }
        
        return match;
    });

    loadHospitals(filteredHospitals);
}

// View hospital details
$(document).on('click', '.view-details', function() {
    const hospitalId = $(this).data('id');
    const hospital = hospitalsData.find(h => h.id === hospitalId);
    
    if (hospital) {
        showHospitalModal(hospital);
    }
});

// Show hospital modal with details
function showHospitalModal(hospital) {
    const accreditationText = getAccreditationText(hospital.accreditation);
    
    const modalContent = `
        <div class="row g-0">
            <div class="col-md-6">
                <img src="${hospital.image}" class="img-fluid rounded-start h-100" alt="${hospital.name}" style="object-fit: cover;">
            </div>
            <div class="col-md-6">
                <div class="p-4">
                    <h4 class="fw-bold mb-2">${hospital.name}</h4>
                    <p class="text-primary mb-3">${accreditationText}</p>
                    
                    <div class="hospital-details-tabs mb-4">
                        <ul class="nav nav-tabs" id="hospitalTab" role="tablist">
                            <li class="nav-item" role="presentation">
                                <button class="nav-link active" id="overview-tab" data-bs-toggle="tab" data-bs-target="#overview" type="button" role="tab">Overview</button>
                            </li>
                            <li class="nav-item" role="presentation">
                                <button class="nav-link" id="departments-tab" data-bs-toggle="tab" data-bs-target="#departments" type="button" role="tab">Departments</button>
                            </li>
                            <li class="nav-item" role="presentation">
                                <button class="nav-link" id="contact-tab" data-bs-toggle="tab" data-bs-target="#contact" type="button" role="tab">Contact</button>
                            </li>
                        </ul>
                        <div class="tab-content mt-3" id="hospitalTabContent">
                            <div class="tab-pane fade show active" id="overview" role="tabpanel">
                                <p class="mb-3">${hospital.description}</p>
                                <div class="row mb-3">
                                    <div class="col-6">
                                        <strong>Established:</strong><br>
                                        <span class="text-muted">${hospital.established}</span>
                                    </div>
                                    <div class="col-6">
                                        <strong>Bed Capacity:</strong><br>
                                        <span class="text-muted">${hospital.beds} Beds</span>
                                    </div>
                                </div>
                                <div class="row mb-3">
                                    <div class="col-6">
                                        <strong>Rating:</strong><br>
                                        <span class="text-muted">${hospital.rating}/5 (${hospital.reviews} reviews)</span>
                                    </div>
                                    <div class="col-6">
                                        <strong>Location:</strong><br>
                                        <span class="text-muted">${hospital.city}</span>
                                    </div>
                                </div>
                                <div class="features">
                                    <strong>Key Features:</strong><br>
                                    <div class="mt-2">
                                        ${hospital.features.map(feature => 
                                            `<span class="facility-badge">${feature}</span>`
                                        ).join('')}
                                    </div>
                                </div>
                            </div>
                            <div class="tab-pane fade" id="departments" role="tabpanel">
                                ${hospital.departments.map(dept => `
                                    <div class="department-item">
                                        <h6 class="fw-bold">${dept}</h6>
                                    </div>
                                `).join('')}
                            </div>
                            <div class="tab-pane fade" id="contact" role="tabpanel">
                                <div class="contact-info">
                                    <div class="mb-3">
                                        <strong><i class="fas fa-map-marker-alt me-2"></i>Address:</strong><br>
                                        <span class="text-muted">${hospital.address}</span>
                                    </div>
                                    <div class="mb-3">
                                        <strong><i class="fas fa-phone me-2"></i>Phone:</strong><br>
                                        <span class="text-muted">${hospital.phone}</span>
                                    </div>
                                    <div class="mb-3">
                                        <strong><i class="fas fa-envelope me-2"></i>Email:</strong><br>
                                        <span class="text-muted">${hospital.email}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="d-flex gap-2">
                        <a href="contact.html" class="btn btn-primary flex-fill">
                            <i class="fas fa-calendar me-2"></i>Book Appointment
                        </a>
                        <button class="btn btn-outline-secondary" data-bs-dismiss="modal">
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    $('#hospitalModalContent').html(modalContent);
    // Same Bootstrap 4-vs-5 jQuery plugin mismatch as doctors.js's
    // showDoctorModal() — this page loads Bootstrap 5.3.2, which has no
    // `.modal()` jQuery plugin, so this call always threw and the modal
    // never opened.
    const hospitalModalEl = document.getElementById('hospitalModal');
    if (hospitalModalEl && window.bootstrap) {
        bootstrap.Modal.getOrCreateInstance(hospitalModalEl).show();
    }
}

// Get accreditation text
function getAccreditationText(accreditation) {
    switch(accreditation) {
        case 'jci':
            return 'JCI Accredited Hospital';
        case 'nabh':
            return 'NABH Accredited Hospital';
        case 'both':
            return 'JCI & NABH Accredited Hospital';
        default:
            return 'Quality Healthcare Provider';
    }
}