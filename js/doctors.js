// Doctors data - In a real application, this would come from an API
const doctorsData = [];

// Append all 15 specialists from the fast-finder modal to the main doctorsData database array
doctorsData.push(
    {
        id: 9,
        name: "Dr. Saraswathi Ramesh",
        specialty: "Gynecology & Obstetrics",
        hospital: "A.V. Hospital, Bangalore",
        experience: "35+ Years",
        rating: 4.9,
        reviews: 550,
        image: "initials:SR",
        category: "gynecology",
        description: "Senior obstetrician and gynecologist with over 35 years of experience specializing in normal deliveries, laparoscopic gynecology, and high-risk pregnancy management.",
        specialties: ["High-Risk Pregnancy", "Normal Delivery", "Laparoscopic Gynecology", "Infertility Care"],
        education: [
            "MBBS - Bangalore Medical College",
            "MD - Obstetrics & Gynecology - Bangalore University",
            "Fellow of Maternal-Fetal Medicine (F.M.A.S, F.U.G)"
        ],
        awards: [
            "Lifetime Achievement in Women's Healthcare 2022",
            "Best Gynecologist in Bangalore 2020",
            "Surgical Excellence Award 2018"
        ],
        languages: ["English", "Kannada", "Hindi", "Telugu"]
    },
    {
        id: 10,
        name: "Dr. Ramesh Makam",
        specialty: "Bariatric & Laparoscopic Surgery",
        hospital: "A.V. Hospital, Bangalore",
        experience: "35+ Years",
        rating: 4.9,
        reviews: 480,
        image: "initials:RM",
        category: "laparoscopic",
        description: "A pioneer in keyhole bariatric and metabolic surgery with over three decades of outstanding clinical record and contributions to minimal access surgery.",
        specialties: ["Bariatric Surgery", "Laparoscopic Hernia Repair", "Gallbladder Surgery", "Keyhole Surgery"],
        education: [
            "MBBS - Bangalore Medical College",
            "DNB - General Surgery - National Board of Examinations",
            "Fellow of the Association of Indian Surgeons (F.A.I.S)"
        ],
        awards: [
            "Pioneer in Bariatric Surgery Award 2021",
            "Surgical Excellence Award 2019",
            "Lifetime Achievement in Surgery 2017"
        ],
        languages: ["English", "Kannada", "Hindi"]
    },
    {
        id: 11,
        name: "Dr. Manjunath Subramanyam",
        specialty: "Cranio-Maxillofacial Surgery",
        hospital: "Meenakshi Maxillofacial Surgery / CMFS, Bangalore",
        experience: "25+ Years",
        rating: 4.9,
        reviews: 320,
        image: "initials:MS",
        category: "maxillofacial",
        description: "Distinguished oral and facial reconstructive surgeon with European fellowships specializing in jaw corrections, trauma, and cleft lip reconstructive surgery.",
        specialties: ["Jaw Correction", "Facial Trauma Surgery", "Cleft Lip Repair", "Microvascular Reconstruction"],
        education: [
            "BDS - Government Dental College, Bangalore",
            "MDS - Oral & Maxillofacial Surgery - Bangalore University",
            "European Fellowship in Cranio-Maxillofacial Surgery"
        ],
        awards: [
            "National Oral & Maxillofacial Excellence 2023",
            "European Reconstructive Surgeon Award 2018"
        ],
        languages: ["English", "Kannada", "Tamil", "Hindi"]
    },
    {
        id: 12,
        name: "Dr. Gopika Rajesh",
        specialty: "Gynecology, Obstetrics & Infertility",
        hospital: "A.V. Multispeciality Hospital, Bangalore",
        experience: "22+ Years",
        rating: 4.9,
        reviews: 420,
        image: "initials:GR",
        category: "gynecology",
        description: "Medical Director and Co-founder. Master clinician with 6 gold medals specializing in IVF, reproductive medicine, laparoscopy, and high-risk obstetrics.",
        specialties: ["IVF & ICSI", "Laparoscopic Gynecology", "High-Risk Obstetrics", "Infertility Management"],
        education: [
            "MBBS - Kasturba Medical College",
            "DCH - Diploma in Child Health - KMC",
            "DNB - Obstetrics & Gynecology - National Board of Examinations"
        ],
        awards: [
            "6 Academic Gold Medals in Medicine - KMC",
            "Distinguished IVF Specialist Award 2022",
            "Healthcare Leadership Award 2021"
        ],
        languages: ["English", "Kannada", "Hindi", "Malayalam"]
    },
    {
        id: 13,
        name: "Dr. Rajesh Murthy",
        specialty: "Radiology & Ultrasonology",
        hospital: "A.V. Multispeciality Hospital, Bangalore",
        experience: "23+ Years",
        rating: 4.8,
        reviews: 310,
        image: "initials:RM",
        category: "radiology",
        description: "Chairman and Co-founder. Internationally trained radiologist (FRCR London) specializing in diagnostic imaging, 4D ultrasounds, and interventional radiology.",
        specialties: ["4D Ultrasound", "Interventional Radiology", "MRI/CT Diagnostics", "Advanced Sonography"],
        education: [
            "MBBS - Dr. B.R. Ambedkar Medical College",
            "DMRD - Medical Radio-Diagnosis - J.S.S. Medical College",
            "FRCR - Royal College of Radiologists, London"
        ],
        awards: [
            "Excellence in Diagnostic Imaging 2022",
            "Radiological Leadership Award 2020",
            "Distinguished Co-founder Award 2019"
        ],
        languages: ["English", "Kannada", "Tamil", "Hindi"]
    },
    {
        id: 14,
        name: "Dr. Anupam Das",
        specialty: "Liver Transplant & Gastro Surgery",
        hospital: "Sarvodaya Hospital, Faridabad",
        experience: "15+ Years",
        rating: 4.8,
        reviews: 210,
        image: "initials:AD",
        category: "transplant",
        description: "Renowned hepatobiliary and liver transplant surgeon specializing in pediatric and adult liver transplantations and GI cancer surgeries.",
        specialties: ["Liver Transplantation", "Gastrointestinal Surgery", "Hepatobiliary Oncology", "Whipple's Procedure"],
        education: [
            "MBBS - Calcutta University",
            "MS - General Surgery - IPGMER, Kolkata",
            "DNB - Surgical Gastroenterology - National Board"
        ],
        awards: [
            "Young Transplant Surgeon Award 2021",
            "Research Excellence in Hepatology 2018"
        ],
        languages: ["English", "Bengali", "Hindi"]
    },
    {
        id: 15,
        name: "Dr. Hitesh Garg",
        specialty: "Spine Surgery",
        hospital: "Artemis Hospital, Gurgaon",
        experience: "18+ Years",
        rating: 4.9,
        reviews: 640,
        image: "initials:HG",
        category: "spine",
        description: "Premier Spine Surgeon with fellowship training from Yale University, USA. Expert in complex spinal reconstructions and scoliosis corrections.",
        specialties: ["Scoliosis Correction", "Spinal Fusion", "Minimally Invasive Spine Surgery", "Disc Replacement"],
        education: [
            "MBBS - All India Institute of Medical Sciences, Delhi",
            "MS - Orthopaedics - KGMU, Lucknow",
            "Fellowship in Spine Surgery - Yale University, USA"
        ],
        awards: [
            "Best Spine Surgeon of North India 2022",
            "Yale Fellowship Achievement Award 2015"
        ],
        languages: ["English", "Hindi"]
    },
    {
        id: 16,
        name: "Dr. Sumit Kumar",
        specialty: "Plastic & Aesthetic Surgery",
        hospital: "Artemis Hospital, Gurgaon",
        experience: "15+ Years",
        rating: 4.8,
        reviews: 190,
        image: "initials:SK",
        category: "plastic",
        description: "Top plastic, aesthetic, and reconstructive surgeon specializing in body contouring, facial aesthetics, rhinoplasty, and microvascular surgeries.",
        specialties: ["Liposuction & Tummy Tuck", "Facelift & Rhinoplasty", "Breast Augmentation", "Microvascular Reconstruction"],
        education: [
            "MBBS - Maulana Azad Medical College, Delhi",
            "MS - General Surgery - AIIMS, Delhi",
            "MCh - Plastic Surgery - AIIMS, Delhi"
        ],
        awards: [
            "Aesthetic Surgeon of the Year 2021",
            "Excellence in Microvascular Surgery 2020"
        ],
        languages: ["English", "Hindi"]
    },
    {
        id: 17,
        name: "Dr. Dheeraj Batheja",
        specialty: "Spine Surgery",
        hospital: "Artemis Hospital, Gurgaon",
        experience: "14+ Years",
        rating: 4.7,
        reviews: 280,
        image: "initials:DB",
        category: "spine",
        description: "Highly skilled spine surgeon with MRCS London. Expert in keyhole back surgeries, sciatica relief, and cervical disc operations.",
        specialties: ["Keyhole Spine Surgery", "Cervical Disc Replacement", "Sciatica Treatment", "Spinal Stenosis"],
        education: [
            "MBBS - Maulana Azad Medical College, Delhi",
            "MS - Orthopedics - Delhi University",
            "MRCS - Royal College of Surgeons, England"
        ],
        awards: [
            "Orthopedic Innovation Award 2022",
            "Royal College of Surgeons Certification 2018"
        ],
        languages: ["English", "Hindi"]
    },
    {
        id: 18,
        name: "Dr. Ashalatha B.",
        specialty: "Cardiology",
        hospital: "SRV Agadi Hospital, Bangalore",
        experience: "16+ Years",
        rating: 4.8,
        reviews: 230,
        image: "initials:AB",
        category: "cardiology",
        description: "Senior cardiologist specializing in heart failure clinics, preventive heart disease strategies, and professional echocardiography diagnostics.",
        specialties: ["Echocardiography", "Preventive Heart Care", "Heart Failure Clinic", "Hypertension Control"],
        education: [
            "MBBS - Bangalore Medical College",
            "MD - General Medicine - Rajiv Gandhi University",
            "DM - Cardiology - National Institute of Cardiology"
        ],
        awards: [
            "Preventive Cardiology Leadership 2021",
            "Women in Cardiology Excellence 2019"
        ],
        languages: ["English", "Kannada", "Hindi"]
    },
    {
        id: 19,
        name: "Dr. Adrin D'Souza",
        specialty: "Dermatology",
        hospital: "SRV Agadi Hospital, Bangalore",
        experience: "11+ Years",
        rating: 4.7,
        reviews: 140,
        image: "initials:AD",
        category: "dermatology",
        description: "Aesthetic dermatologist expert in advanced laser skin care therapies, anti-aging solutions, complex acne scar management, and hair loss control.",
        specialties: ["Laser Skin Therapy", "Acne Scar Resurfacing", "Chemical Peels", "Hair Restoration"],
        education: [
            "MBBS - St. John's Medical College, Bangalore",
            "MD - Dermatology - Rajiv Gandhi University"
        ],
        awards: [
            "Best Clinical Dermatologist Bangalore 2021",
            "Aesthetic Innovation Award 2019"
        ],
        languages: ["English", "Kannada", "Konkani", "Hindi"]
    },
    {
        id: 20,
        name: "Dr. Pallavi Singh",
        specialty: "ENT Specialist",
        hospital: "SRV Agadi Hospital, Bangalore",
        experience: "13+ Years",
        rating: 4.8,
        reviews: 190,
        image: "initials:PS",
        category: "ent",
        description: "Top-rated ENT expert specializing in endoscopic nasal and sinus procedures, tonsils, micro-ear surgeries, and sleeping disorders.",
        specialties: ["Endoscopic Sinus Surgery", "Micro-ear Surgery", "Pediatric ENT Care", "Snoring & Sleep Apnea"],
        education: [
            "MBBS - Delhi University",
            "MS - ENT - Delhi University",
            "MRCS (ENT) - Royal College of Surgeons, Edinburgh"
        ],
        awards: [
            "Best ENT Surgeon in Bangalore 2022",
            "Royal College Recognition 2020"
        ],
        languages: ["English", "Hindi", "Kannada"]
    },
    {
        id: 21,
        name: "Dr. Sumukha",
        specialty: "Gastroenterology",
        hospital: "SRV Agadi Hospital, Bangalore",
        experience: "14+ Years",
        rating: 4.8,
        reviews: 210,
        image: "initials:DS",
        category: "gastroenterology",
        description: "Leading gastro and liver expert with advanced training in diagnostic and therapeutic endoscopies, ERCP, and acid reflux management.",
        specialties: ["Therapeutic Endoscopy", "Colonoscopy Diagnostics", "ERCP Procedures", "Reflux Management"],
        education: [
            "MBBS - Kasturba Medical College",
            "MD - General Medicine - KMC, Manipal",
            "DM - Gastroenterology - NIMHANS, Bangalore"
        ],
        awards: [
            "Gastroenterology Excellence Award 2021",
            "Luminary in Hepatology 2019"
        ],
        languages: ["English", "Kannada", "Hindi"]
    },
    {
        id: 22,
        name: "Dr. Subodh Shetty",
        specialty: "Orthopedic Spine Surgery",
        hospital: "SRV Agadi Hospital, Bangalore",
        experience: "17+ Years",
        rating: 4.9,
        reviews: 310,
        image: "initials:SS",
        category: "spine",
        description: "Senior spine surgical specialist with international fellowship training in spinal fusion, deformity corrections, and knee trauma care.",
        specialties: ["Spine Deformity Fusion", "Keyhole Spine Fusion", "Joint Reconstruction", "Complex Bone Trauma"],
        education: [
            "MBBS - Bangalore Medical College",
            "MS - Orthopedics - Delhi University",
            "Fellowship in Spine Surgery - Seoul, South Korea"
        ],
        awards: [
            "Surgical Innovation in Orthopedics 2021",
            "Seoul Spinal Research Fellowship 2018"
        ],
        languages: ["English", "Kannada", "Hindi"]
    },
    {
        id: 23,
        name: "Dr. Sandeep Subbaiah",
        specialty: "Orthopedic Surgery",
        hospital: "SRV Agadi Hospital, Bangalore",
        experience: "12+ Years",
        rating: 4.8,
        reviews: 180,
        image: "initials:SS",
        category: "orthopedic",
        description: "Highly accomplished sports medicine orthopedist specializing in arthroscopic joint procedures, ligament tears, and athletic injury recoveries.",
        specialties: ["Ligament Reconstruction", "Knee Arthroscopy", "Shoulder Dislocation Repair", "Joint Replacement"],
        education: [
            "MBBS - Rajiv Gandhi University",
            "MS - Orthopedics - Delhi University",
            "Fellowship in Sports Medicine (FNB)"
        ],
        awards: [
            "Sports Medicine Excellence Award 2022",
            "Young Joint Replacement Surgeon 2020"
        ],
        languages: ["English", "Kannada", "Coorgi", "Hindi"]
    }
);

// Additional doctors to load on "Load More"
const moreDoctors = [
    {
        id: 7,
        name: "Dr. Meenakshi Reddy",
        specialty: "Ophthalmologist",
        hospital: "LV Prasad Eye Institute, Hyderabad",
        experience: "14+ Years",
        rating: 4.8,
        reviews: 560,
        image: "image/minakshi.jpeg",
        description: "Specialist in cataract, LASIK, and corneal transplant surgeries with advanced techniques.",
        specialties: ["LASIK Surgery", "Cataract Surgery", "Corneal Transplant", "Glaucoma Treatment"],
        education: [
            "MBBS - Osmania Medical College, Hyderabad",
            "MS - Ophthalmology - LVPEI, Hyderabad",
            "Fellowship - Cornea & Refractive Surgery - USA"
        ],
        awards: [
            "Best Ophthalmologist 2022",
            "Women in Vision Care Award 2021",
            "Young Surgeon Excellence Award 2020"
        ],
        languages: ["English", "Hindi", "Telugu"]
    },
    {
        id: 8,
        name: "Dr. Rakesh Nair",
        specialty: "Cosmetic Surgeon",
        hospital: "Kokilaben Dhirubhai Ambani Hospital, Mumbai",
        experience: "16+ Years",
        rating: 4.9,
        reviews: 890,
        image: "image/dr-nair-photo.jpg",
        description: "Renowned plastic & cosmetic surgeon specializing in facial and body contouring surgeries.",
        specialties: ["Rhinoplasty", "Liposuction", "Facelift", "Body Contouring"],
        education: [
            "MBBS - Grant Medical College, Mumbai",
            "MS - General Surgery - JJ Hospital, Mumbai",
            "MCh - Plastic & Reconstructive Surgery - AIIMS, Delhi"
        ],
        awards: [
            "Best Cosmetic Surgeon 2021",
            "Aesthetic Excellence Award 2020",
            "International Plastic Surgery Innovation 2019"
        ],
        languages: ["English", "Hindi", "Marathi"]
    }
];

// Complete high-fidelity translation maps for premium bilingual doctors list
const BANGLA_TRANSLATIONS = {
    // Locations
    'bangalore': 'বেঙ্গালুরু',
    'faridabad': 'ফরিদাবাদ',
    'gurgaon': 'গুরুগাঁও',
    'delhi': 'দিল্লি',
    'mumbai': 'মুম্বাই',
    'chennai': 'চেন্নাই',
    'hyderabad': 'হায়দ্রাবাদ',
    'বেঙ্গালুরু': 'bangalore',
    'ব্যাঙ্গালোর': 'bangalore',
    'ফরিদাবাদ': 'faridabad',
    'গুরুগাঁও': 'gurgaon',
    'গুরগাঁও': 'gurgaon',
    'দিল্লি': 'delhi',
    'দিল্লী': 'delhi',
    'মুম্বাই': 'mumbai',
    'বম্বে': 'mumbai',
    'চেন্নাই': 'chennai',
    'মাদ্রাজ': 'chennai',
    'হায়দ্রাবাদ': 'hyderabad',
    'হায়দরাবাদ': 'hyderabad',


    // Specialties
    'cardiac surgeon': 'কার্ডিয়াক সার্জন',
    'orthopedic surgeon': 'অর্থোপেডিক সার্জন',
    'oncologist': 'অনকোলজিস্ট',
    'neurologist': 'নিউরোলজিস্ট',
    'transplant surgeon': 'ট্রান্সপ্লান্ট সার্জন',
    'ivf specialist': 'আইভিএফ বিশেষজ্ঞ',
    'gynecology & obstetrics': 'স্ত্রীরোগ ও প্রসূতিবিদ্যা',
    'bariatric & laparoscopic surgery': 'ব্যারিয়াট্রিক ও ল্যাপারোস্কোপিক সার্জারি',
    'cranio-maxillofacial surgery': 'ক্র্যানিও-ম্যাক্সিলোফেসিয়াল সার্জারি',
    'gynecology, obstetrics & infertility': 'স্ত্রীরোগ, প্রসূতিবিদ্যা এবং বন্ধ্যাত্ব',
    'radiology & ultrasonology': 'রেডিওলজি এবং আল্ট্রাসনোলজি',
    'liver transplant & gastro surgery': 'লিভার প্রতিস্থাপন এবং গ্যাস্ট্রো সার্জারি',
    'spine surgery': 'মেরুদণ্ড সার্জারি',
    'plastic & aesthetic surgery': 'প্লাস্টিক এবং নান্দনিক সার্জারি',
    'cardiology': 'কার্ডিওলজি',
    'dermatology': 'চর্মরোগবিদ্যা',
    'ent specialist': 'ইএনটি বিশেষজ্ঞ',
    'gastroenterology': 'গ্যাস্ট্রোএন্টারোলজি',
    'orthopedic spine surgery': 'অর্থোপেডিক স্পাইন সার্জারি',
    'orthopedic spine surgeon': 'অর্থোপেডিক স্পাইন সার্জন',
    'orthopedic surgery': 'অর্থোপেডিক সার্জারি',
    'ophthalmologist': 'চক্ষুরোগ বিশেষজ্ঞ',
    'cosmetic surgeon': 'কসমেটিক সার্জন',

    // Hospitals
    'apollo hospitals, delhi': 'অ্যাপোলো হাসপাতাল, দিল্লি',
    'fortis hospital, mumbai': 'ফোর্টিস হাসপাতাল, মুম্বাই',
    'max healthcare, delhi': 'ম্যাক্স হেলথকেয়ার, দিল্লি',
    'manipal hospitals, bangalore': 'মনিপাল হাসপাতাল, বেঙ্গালুরু',
    'apollo hospitals, chennai': 'অ্যাপোলো হাসপাতাল, চেন্নাই',
    'fortis la femme, delhi': 'ফোর্টিস লা ফেমে, দিল্লি',
    'lv prasad eye institute, hyderabad': 'এলভি প্রসাদ আই ইনস্টিটিউট, হায়দ্রাবাদ',
    'kokilaben dhirubhai ambani hospital, mumbai': 'কোকিলাবেন ধীরুভাই আম্বানি হাসপাতাল, মুম্বাই',
    'a.v. hospital, bangalore': 'এ.ভি. হাসপাতাল, বেঙ্গালুরু',
    'meenakshi maxillofacial surgery / cmfs, bangalore': 'মীনাক্ষী ম্যাক্সিলোফেসিয়াল সার্জারি / সিএমএফএস, বেঙ্গালুরু',
    'a.v. multispeciality hospital, bangalore': 'এ.ভি. মাল্টিস্পেশালিটি হাসপাতাল, বেঙ্গালুরু',
    'sarvodaya hospital, faridabad': 'সর্বোদয় হাসপাতাল, ফরিদাবাদ',
    'artemis hospital, gurgaon': 'আর্টেমিস হাসপাতাল, গুরুগাঁও',
    'srv agadi hospital, bangalore': 'এসআরভি আগাদি হাসপাতাল, বেঙ্গালুরু',

    // Doctor Names
    'dr. rajesh sharma': 'ডাঃ রাজেশ শর্মা',
    'dr. priya singh': 'ডাঃ প্রিয়া সিং',
    'dr. amit patel': 'ডাঃ অমিত প্যাটেল',
    'dr. anjali mehta': 'ডাঃ অঞ্জলি মেহতা',
    'dr. sanjay kumar': 'ডাঃ সঞ্জয় কুমার',
    'dr. neha gupta': 'ডাঃ নেহা গুপ্ত',
    'dr. saraswathi ramesh': 'ডাঃ সরস্বতী রমেশ',
    'dr. ramesh makam': 'ডাঃ রমেশ মাকাম',
    'dr. manjunath subramanyam': 'ডাঃ মঞ্জুনাথ সুব্রমানিয়াম',
    'dr. gopika rajesh': 'ডাঃ গোপিকা রাজেশ',
    'dr. rajesh murthy': 'ডাঃ রাজেশ মূর্তি',
    'dr. anupam das': 'ডাঃ অনুপম দাস',
    'dr. hitesh garg': 'ডাঃ হিতেশ গর্গ',
    'dr. sumit kumar': 'ডাঃ সুমিত কুমার',
    'dr. dheeraj batheja': 'ডাঃ ধীরাজ বাথেজা',
    'dr. ashalatha b.': 'ডাঃ আশালতা বি.',
    'dr. adrin d\'souza': 'ডাঃ অ্যাড্রিন ডি\'সুজা',
    'dr. pallavi singh': 'ডাঃ পল্লবী সিং',
    'dr. sumukha': 'ডাঃ সুমুখ',
    'dr. subodh shetty': 'ডাঃ সুবোধ শেঠি',
    'dr. sandeep subbaiah': 'ডাঃ সন্দীপ সুবাইয়া',
    'dr. meenakshi reddy': 'ডাঃ মীনাক্ষী রেড্ডি',
    'dr. rakesh nair': 'ডাঃ রাকেশ নায়ার',

    // Specialties Sub-badges mapping
    'bypass surgery': 'বাইপাস সার্জারি',
    'valve replacement': 'ভালভ প্রতিস্থাপন',
    'angioplasty': 'অ্যাঞ্জিওপ্লাস্টি',
    'heart transplant': 'হার্ট প্রতিস্থাপন',
    'knee replacement': 'হাঁটু প্রতিস্থাপন',
    'hip surgery': 'হিপ সার্জারি',
    'arthroscopy': 'আর্থ্রোস্কোপি',
    'sports injuries': 'ক্রীড়া আঘাত',
    'chemotherapy': 'কেমোথেরাপি',
    'immunotherapy': 'ইমিউনোথেরাপি',
    'radiation': 'রেডিয়েশন',
    'targeted therapy': 'টারগেটেড থেরাপি',
    'brain surgery': 'মস্তিষ্ক সার্জারি',
    'stroke treatment': 'স্ট্রোক চিকিৎসা',
    'epilepsy': 'মৃগীরোগ',
    'movement disorders': 'আন্দোলন ব্যাধি',
    'liver transplant': 'লিভার প্রতিস্থাপন',
    'kidney transplant': 'কিডনি প্রতিস্থাপন',
    'pancreas transplant': 'অগ্ন্যাশয় প্রতিস্থাপন',
    'multi-organ transplant': 'মাল্টি-অর্গান প্রতিস্থাপন',
    'ivf': 'আইভিএফ',
    'icsi': 'আইসিএসআই',
    'fertility preservation': 'উর্বরতা সংরক্ষণ',
    'recurrent pregnancy loss': 'বারবার গর্ভাবস্থা হ্রাস',
    'high-risk pregnancy': 'উচ্চ ঝুঁকিপূর্ণ গর্ভাবস্থা',
    'normal delivery': 'স্বাভাবিক প্রসব',
    'laparoscopic gynecology': 'ল্যাপারোস্কোপিক গাইনোকোলজি',
    'infertility care': 'বন্ধ্যাত্ব যত্ন',
    'bariatric surgery': 'ব্যারিয়াট্রিক সার্জারি',
    'laparoscopic hernia repair': 'ল্যাপারোস্কোপিক হার্নিয়া মেরামত',
    'gallbladder surgery': 'পিত্তথলি সার্জারি',
    'keyhole surgery': 'কিহোল সার্জারি',
    'jaw correction': 'চোয়াল সংশোধন',
    'facial trauma surgery': 'মুখের ট্রমা সার্জারি',
    'cleft lip repair': 'কাটা ঠোঁট মেরামত',
    'microvascular reconstruction': 'মাইক্রোভাসকুলার পুনর্গঠন',
    'ivf & icsi': 'আইভিএফ এবং আইসিএসআই',
    'high-risk obstetrics': 'উচ্চ ঝুঁকিপূর্ণ প্রসূতিবিদ্যা',
    'infertility management': 'বন্ধ্যাত্ব ব্যবস্থাপনা',
    '4d ultrasound': '৪ডি আল্ট্রাসাউন্ড',
    'interventional radiology': 'ইন্টারভেনশনাল রেডিওলজি',
    'mri/ct diagnostics': 'এমআরআই/সিটি ডায়াগনস্টিকস',
    'advanced sonography': 'উন্নত সোনোগ্রাফি',
    'liver transplantation': 'লিভার প্রতিস্থাপন',
    'gastrointestinal surgery': 'গ্যাস্ট্রোইনটেস্টাইনাল সার্জারি',
    'hepatobiliary oncology': 'হেপাটোবিলিয়ারি অনকোলজি',
    'whipple\'s procedure': 'হুইপল পদ্ধতি',
    'scoliosis correction': 'স্কোলিওসিস সংশোধন',
    'spinal fusion': 'মেরুদণ্ড ফিউশন',
    'minimally invasive spine surgery': 'ন্যূনতম আক্রমণাত্মক মেরুদণ্ড সার্জারি',
    'disc replacement': 'ডিস্ক প্রতিস্থাপন',
    'liposuction & tummy tuck': 'লিপোসাকশন এবং টামি টাক',
    'facelift & rhinoplasty': 'ফেসলিফ্ট এবং রাইনোপ্লাস্টি',
    'breast augmentation': 'স্তন বৃদ্ধি',
    'keyhole spine surgery': 'কিহোল মেরুদণ্ড সার্জারি',
    'cervical disc replacement': 'সার্ভিকাল ডিস্ক প্রতিস্থাপন',
    'sciatica treatment': 'সায়াটিকা চিকিৎসা',
    'spinal stenosis': 'মেরুদণ্ড স্টেনোসিস',
    'echocardiography': 'ইকোকার্ডিওগ্রাফি',
    'preventive heart care': 'প্রতিরোধমূলক হার্ট কেয়ার',
    'heart failure clinic': 'হার্ট ফেইলিউর ক্লিনিক',
    'hypertension control': 'উচ্চ রক্তচাপ নিয়ন্ত্রণ',
    'laser skin therapy': 'লেজার স্কিন থেরাপি',
    'acne scar resurfacing': 'ব্রণের দাগ দূরীকরণ',
    'chemical peels': 'কেমিক্যাল পিলস',
    'hair restoration': 'চুল পুনরুদ্ধার',
    'endoscopic sinus surgery': 'এন্ডোস্কোপিক সাইনাস সার্জারি',
    'micro-ear surgery': 'মাইক্রো-কানের সার্জারি',
    'pediatric ent care': 'পেডিয়াট্রিক ইএনটি কেয়ার',
    'snoring & sleep apnea': 'নাক ডাকা এবং স্লিপ অ্যাপনিয়া',
    'therapeutic endoscopy': 'থেরাপিউটিক এন্ডোস্কোপি',
    'colonoscopy diagnostics': 'কোলনোস্কোপি ডায়াগনস্টিকস',
    'ercp procedures': 'ইআরসিপি পদ্ধতি',
    'reflux management': 'রিফ্লাক্স ব্যবস্থাপনা',
    'spine deformity fusion': 'মেরুদণ্ড বিকৃতি ফিউশন',
    'keyhole spine fusion': 'কিহোল মেরুদণ্ড ফিউশন',
    'joint reconstruction': 'জয়েন্ট পুনর্গঠন',
    'complex bone trauma': 'জটিল হাড়ের ট্রমা',
    'ligament reconstruction': 'লিগামেন্ট পুনর্গঠন',
    'knee arthroscopy': 'হাঁটু আর্থ্রোস্কোপি',
    'shoulder dislocation repair': 'কাঁধের স্থানচ্যুতি মেরামত',
    'joint replacement': 'জয়েন্ট প্রতিস্থাপন',
    'lasik surgery': 'ল্যাসিক সার্জারি',
    'cataract surgery': 'ছানি সার্জারি',
    'corneal transplant': 'কর্নিয়াল প্রতিস্থাপন',
    'glaucoma treatment': 'গ্লুকোমা চিকিৎসা',
    'rhinoplasty': 'রাইনোপ্লাস্টি',
    'liposuction': 'লিপোসাকশন',
    'facelift': 'ফেসলিফ্ট',
    'body contouring': 'বডি কন্টুরিং',

    // Bios / Descriptions
    1: '৫০০০+ সফল পদ্ধতির সাথে জটিল কার্ডিয়াক সার্জারিতে বিশেষজ্ঞ।',
    2: 'আন্তর্জাতিক প্রশিক্ষণের সাথে জয়েন্ট প্রতিস্থাপন এবং ক্রীড়া ওষুধ বিশেষজ্ঞ।',
    3: 'উন্নত ইমিউনোথেরাপি চিকিৎসায় দক্ষতার সাথে শীর্ষস্থানীয় ক্যান্সার বিশেষজ্ঞ।',
    4: 'উন্নত প্রযুক্তির সাথে স্নায়বিক ব্যাধি এবং মস্তিষ্কের সার্জারিতে বিশেষজ্ঞ।',
    5: '১০০০+ সফল অঙ্গ প্রতিস্থাপনের সাথে বিখ্যাত প্রতিস্থাপন সার্জন।',
    6: 'আইভিএফ চিকিৎসায় উচ্চ সাফল্যের হার সহ শীর্ষস্থানীয় উর্বরতা বিশেষজ্ঞ।',
    9: '৩৫ বছরেরও বেশি অভিজ্ঞতাসম্পন্ন সিনিয়র প্রসূতি ও স্ত্রীরোগ বিশেষজ্ঞ, যিনি স্বাভাবিক প্রসব, ল্যাপারোস্কোপিক গাইনোকোলজি এবং উচ্চ ঝুঁকিপূর্ণ গর্ভাবস্থা ব্যবস্থাপনায় বিশেষজ্ঞ।',
    10: 'কিহোল ব্যারিয়াট্রিক এবং মেটাবলিক সার্জারির একজন অগ্রগামী, যার তিন দশকেরও বেশি অসামান্য ক্লিনিকাল রেকর্ড এবং ন্যূনতম অ্যাক্সেস সার্জারিতে অবদান রয়েছে।',
    11: 'চোয়াল সংশোধন, ট্রমা এবং কাটা ঠোঁট পুনর্গঠন সার্জারিতে বিশেষজ্ঞ ইউরোপীয় ফেলোশিপ সহ বিশিষ্ট মৌখিক এবং মুখের পুনর্গঠন সার্জন।',
    12: 'মেডিকেল ডিরেক্টর এবং সহ-প্রতিষ্ঠাতা। ৬টি স্বর্ণপদক সহ মাস্টার ডাক্তার, যিনি আইভিএফ, প্রজনন ওষুধ, ল্যাপারোস্কোপি এবং উচ্চ ঝুঁকিপূর্ণ প্রসূতিবিদ্যায় বিশেষজ্ঞ।',
    13: 'চেয়ারম্যান এবং সহ-প্রতিষ্ঠাতা। আন্তর্জাতিকভাবে প্রশিক্ষিত রেডিওলজিস্ট (এফআরসিআর লন্ডন), যিনি ডায়াগনস্টিক ইমেজিং, ৪ডি আল্ট্রাসাউন্ড এবং ইন্টারভেনশনাল রেডিওলজিতে বিশেষজ্ঞ।',
    14: 'পেডিয়াট্রিক এবং প্রাপ্তবয়স্কদের লিভার প্রতিস্থাপন এবং জিআই ক্যান্সার সার্জারিতে বিশেষজ্ঞ বিখ্যাত হেপাটোবিলিয়ারি এবং লিভার প্রতিস্থাপন সার্জন।',
    15: 'ইয়েল বিশ্ববিদ্যালয়, মার্কিন যুক্তরাষ্ট্র থেকে ফেলোশিপ প্রশিক্ষণ সহ প্রিমিয়ার স্পাইন সার্জন। জটিল মেরুদণ্ড পুনর্গঠন এবং স্কোলিওসিস সংশোধনে বিশেষজ্ঞ।',
    16: 'বডি কন্টুরিং, ফেসিয়াল নান্দনিকতা, রাইনোপ্লাস্টি এবং মাইক্রোভাসকুলার সার্জারিতে বিশেষজ্ঞ শীর্ষ প্লাস্টিক, নান্দনিক এবং পুনর্গঠন সার্জন।',
    17: 'এমআরসিএস লন্ডন সহ অত্যন্ত দক্ষ মেরুদণ্ড সার্জন। কিহোল ব্যাক সার্জারি, সায়াটিকা উপশম এবং সার্ভিকাল ডিস্ক অপারেশনে বিশেষজ্ঞ।',
    18: 'সিনিয়র কার্ডিওলজিস্ট, যিনি হার্ট ফেইলিউর ক্লিনিক, প্রতিরোধমূলক হৃদরোগের কৌশল এবং পেশাদার ইকোকার্ডিওগ্রাফি ডায়াগনস্টিকসে বিশেষজ্ঞ।',
    19: 'উন্নত লেজার স্কিন কেয়ার থেরাপি, অ্যান্টি-এজিং সলিউশন, জটিল ব্রণের দাগ ব্যবস্থাপনা এবং চুল পড়া নিয়ন্ত্রণে চর্মরোগ বিশেষজ্ঞ।',
    20: 'এন্ডোস্কোপিক অনুনাসিক এবং সাইনাস পদ্ধতি, টনসিল, মাইক্রো-কানের সার্জারি এবং ঘুমের ব্যাধিতে বিশেষজ্ঞ শীর্ষ রেটযুক্ত ইএনটি বিশেষজ্ঞ।',
    21: 'ডায়াগনস্টিক এবং থেরাপিউটিক এন্ডোস্কোপি, ইআরসিপি এবং অ্যাসিড রিফ্লাক্স ব্যবস্থাপনায় উন্নত প্রশিক্ষণ সহ শীর্ষস্থানীয় গ্যাস্ট্রো এবং লিভার বিশেষজ্ঞ।',
    22: 'মেরুদণ্ড ফিউশন, বিকৃতি সংশোধন এবং হাঁটুর ট্রমা যত্নে আন্তর্জাতিক ফেলোশিপ প্রশিক্ষণ সহ সিনিয়র স্পাইন সার্জিক্যাল বিশেষজ্ঞ।',
    23: 'আর্থ্রোস্কোপিক জয়েন্ট পদ্ধতি, লিগামেন্ট ছেঁড়া এবং ক্রীড়া আঘাতে পুনরুদ্ধারে বিশেষজ্ঞ অত্যন্ত সফল ক্রীড়া ওষুধ অর্থোপেডিস্ট।',
    7: 'উন্নত প্রযুক্তির সাথে ছানি, ল্যাসিক এবং কর্নিয়াল প্রতিস্থাপন সার্জারিতে বিশেষজ্ঞ।',
    8: 'মুখ এবং শরীরের কন্টুরিং সার্জারিতে বিশেষজ্ঞ বিখ্যাত প্লাস্টিক ও কসমেটিক সার্জন।'
};

// Convert English digits to Bangla digits
function toBanglaDigits(num) {
    if (num === undefined || num === null) return "";
    const banglaDigits = {'0':'০', '1':'১', '2':'২', '3':'৩', '4':'৪', '5':'৫', '6':'৬', '7':'৭', '8':'৮', '9':'৯'};
    return num.toString().split('').map(digit => banglaDigits[digit] || digit).join('');
}

// Translate experience string
function translateExperience(exp, lang) {
    if (lang !== 'bn') return `${exp} Experience`;
    // e.g. "25+ Years" -> "২৫+ বছরের অভিজ্ঞতা"
    const years = exp.replace('Years', '').replace('+', '').trim();
    return `${toBanglaDigits(years)}+ বছরের অভিজ্ঞতা`;
}

// Specialty gradient mapper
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
        default:
            return 'linear-gradient(135deg, #64748b, #334155)'; // Slate
    }
}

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

    // Load initial doctors
    loadDoctors(doctorsData);

    // Filter functionality
    $('#doctorsLocationInput, #doctorsSpecialtyInput').on('input change', filterDoctors);

    // Populate Datalists for Location and Specialty on page load
    populateDoctorsDatalists();

    // Listen for custom language changes to update search input values, datalists and filtered cards instantly
    window.addEventListener('languageChanged', function(e) {
        const targetLang = e.detail && e.detail.lang ? e.detail.lang : 'en';
        
        const locInput = $('#doctorsLocationInput');
        const specInput = $('#doctorsSpecialtyInput');
        const currentLocVal = locInput.val().trim().toLowerCase();
        const currentSpecVal = specInput.val().trim().toLowerCase();
        
        if (targetLang === 'bn') {
            if (currentLocVal && BANGLA_TRANSLATIONS[currentLocVal]) {
                locInput.val(BANGLA_TRANSLATIONS[currentLocVal]);
            }
            if (currentSpecVal && BANGLA_TRANSLATIONS[currentSpecVal]) {
                specInput.val(BANGLA_TRANSLATIONS[currentSpecVal]);
            }
        } else {
            // Translate back to English
            if (currentLocVal) {
                const engLoc = Object.keys(BANGLA_TRANSLATIONS).find(k => BANGLA_TRANSLATIONS[k] === currentLocVal);
                if (engLoc) locInput.val(engLoc.charAt(0).toUpperCase() + engLoc.slice(1));
            }
            if (currentSpecVal) {
                const engSpec = Object.keys(BANGLA_TRANSLATIONS).find(k => BANGLA_TRANSLATIONS[k] === currentSpecVal);
                if (engSpec) {
                    const mappedVal = engSpec.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
                    specInput.val(mappedVal);
                }
            }
        }
        
        populateDoctorsDatalists();
        filterDoctors();
    });

    // Load more doctors
    $('#loadMoreDoctors').on('click', function() {
        loadMoreDoctors(); // 👈 our new function below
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

    // Cross-page direct details modal loading
    const urlParams = new URLSearchParams(window.location.search);
    const docIdParam = urlParams.get('doctor_id');
    if (docIdParam) {
        const id = parseInt(docIdParam);
        const targetDoc = [...doctorsData, ...moreDoctors].find(d => d.id === id);
        if (targetDoc) {
            setTimeout(() => {
                showDoctorModal(targetDoc);
                // Scroll smoothly to the loaded card
                const cardEl = $(`.doctor-card[data-id="${id}"]`);
                if (cardEl.length) {
                    $('html, body').animate({
                        scrollTop: cardEl.offset().top - 100
                    }, 600);
                }
            }, 500);
        }
    }
});

// Load doctors into the page
function loadDoctors(doctors) {
    const container = $('#doctorsContainer');
    container.empty();

    doctors.forEach((doctor, index) => {
        const doctorCard = createDoctorCard(doctor, index);
        container.append(doctorCard);
    });
}

// Create doctor card HTML
function createDoctorCard(doctor, index) {
    const delay = (index % 3) * 100;
    const currentLang = typeof getActiveLanguage === 'function' ? getActiveLanguage() : 'en';

    // Translate fields dynamically if active language is Bangla
    const isBn = currentLang === 'bn';
    const docName = isBn ? BANGLA_TRANSLATIONS[doctor.name.toLowerCase()] || doctor.name : doctor.name;
    const docSpecialty = isBn ? BANGLA_TRANSLATIONS[doctor.specialty.toLowerCase()] || doctor.specialty : doctor.specialty;
    const docHospital = isBn ? BANGLA_TRANSLATIONS[doctor.hospital.toLowerCase()] || doctor.hospital : doctor.hospital;
    const docExpText = translateExperience(doctor.experience, currentLang);
    const docRatingText = isBn 
        ? `${toBanglaDigits(doctor.rating)}/৫ (${toBanglaDigits(doctor.reviews)}+ রিভিউ)` 
        : `${doctor.rating}/5 (${doctor.reviews}+ Reviews)`;
    const docDesc = isBn ? BANGLA_TRANSLATIONS[doctor.id] || doctor.description : doctor.description;
    
    const docBadgeText = isBn ? 'শীর্ষ ডাক্তার' : 'Top Doctor';
    const docBtnProfileText = isBn ? 'প্রোফাইল' : 'Profile';
    const docBtnBookText = isBn ? 'বুক করুন' : 'Book';

    // Support custom initials-avatars as fallback for doctors without standard images
    const imageHtml = doctor.image && doctor.image.startsWith('initials:') ? `
        <div class="doctor-card-avatar-circle d-flex align-items-center justify-content-center text-white fw-bold" style="background: ${getSpecialtyGradient(doctor.category || 'default')}; width: 100%; height: 250px; font-family: 'Poppins', sans-serif; font-size: 4rem; box-shadow: inset 0 -40px 100px rgba(0,0,0,0.15);">
            ${doctor.image.split(':')[1]}
        </div>
    ` : `
        <img src="${doctor.image}" class="card-img-top" alt="${docName}" style="height: 250px; object-fit: cover;">
    `;
    
    const specialtiesBadges = doctor.specialties.map(spec => {
        const transSpec = isBn ? BANGLA_TRANSLATIONS[spec.toLowerCase()] || spec : spec;
        return `<span class="badge bg-light text-dark">${transSpec}</span>`;
    }).join('');

    return `
        <div class="col-md-6 col-lg-4" data-aos="fade-up" data-aos-delay="${delay}">
            <div class="doctor-card card h-100 border-0 shadow-sm overflow-hidden" data-id="${doctor.id}">
                <div class="doctor-image-wrapper position-relative">
                    ${imageHtml}
                    <div class="doctor-overlay">
                        <div class="overlay-content">
                            <button class="btn btn-light btn-sm rounded-pill me-2 view-profile" data-id="${doctor.id}">
                                <i class="fas fa-eye me-1"></i>${docBtnProfileText}
                            </button>
                            <a href="contact.html" class="btn btn-primary btn-sm rounded-pill">
                                <i class="fas fa-calendar me-1"></i>${docBtnBookText}
                            </a>
                        </div>
                    </div>
                    <div class="doctor-badge">
                        <i class="fas fa-award"></i> ${docBadgeText}
                    </div>
                </div>
                <div class="card-body p-4">
                    <h5 class="card-title fw-bold mb-2">${docName}</h5>
                    <p class="text-primary mb-3">${docSpecialty}</p>
                    <div class="doctor-meta mb-3">
                        <div class="d-flex align-items-center mb-2">
                            <i class="fas fa-hospital text-muted me-2"></i>
                            <small class="text-muted">${docHospital}</small>
                        </div>
                        <div class="d-flex align-items-center mb-2">
                            <i class="fas fa-graduation-cap text-muted me-2"></i>
                            <small class="text-muted">${docExpText}</small>
                        </div>
                        <div class="d-flex align-items-center">
                            <i class="fas fa-star text-warning me-2"></i>
                            <small class="text-muted">${docRatingText}</small>
                        </div>
                    </div>
                    <p class="card-text text-muted small">${docDesc}</p>
                    <div class="doctor-specialties">
                        ${specialtiesBadges}
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Global flag to track if load-more doctors are active in display pool
window.allDoctorsLoaded = false;

// Helper to check if string has only English/ASCII characters
function isEnglishString(str) {
    return /^[\x00-\x7F]*$/.test(str);
}

// Filter doctors based on selected inputs (bilingual-safe)
function filterDoctors() {
    let locQuery = $('#doctorsLocationInput').val().trim().toLowerCase();
    let specQuery = $('#doctorsSpecialtyInput').val().trim().toLowerCase();

    // Map any Bangla search terms back to English for uniform internal matching (handles synonyms/variants)
    if (BANGLA_TRANSLATIONS[locQuery] && isEnglishString(BANGLA_TRANSLATIONS[locQuery])) {
        locQuery = BANGLA_TRANSLATIONS[locQuery].toLowerCase();
    }
    if (BANGLA_TRANSLATIONS[specQuery] && isEnglishString(BANGLA_TRANSLATIONS[specQuery])) {
        specQuery = BANGLA_TRANSLATIONS[specQuery].toLowerCase();
    }

    const isSearchActive = locQuery !== "" || specQuery !== "";
    const searchPool = [...doctorsData, ...moreDoctors];

    let filteredDoctors = searchPool.filter(doctor => {
        const docHospital = doctor.hospital.toLowerCase();
        const docSpecialty = doctor.specialty.toLowerCase();
        const docName = doctor.name.toLowerCase();
        
        // Find locations
        const docLoc = doctor.hospital.includes(',') ? doctor.hospital.split(',')[1].trim().toLowerCase() : doctor.hospital.toLowerCase();
        
        // Match using BANGLA_TRANSLATIONS map
        const docLocBn = BANGLA_TRANSLATIONS[docLoc] ? BANGLA_TRANSLATIONS[docLoc].toLowerCase() : "";
        const docSpecBn = BANGLA_TRANSLATIONS[docSpecialty] ? BANGLA_TRANSLATIONS[docSpecialty].toLowerCase() : "";
        const docNameBn = BANGLA_TRANSLATIONS[docName] ? BANGLA_TRANSLATIONS[docName].toLowerCase() : "";

        // Check matching
        const matchLoc = !locQuery || docHospital.includes(locQuery) || docLoc.includes(locQuery) || docLocBn.includes(locQuery);
        const matchSpec = !specQuery || docSpecialty.includes(specQuery) || docSpecBn.includes(specQuery) || 
                          (doctor.specialties && doctor.specialties.some(s => {
                              const sLower = s.toLowerCase();
                              const sBn = BANGLA_TRANSLATIONS[sLower] ? BANGLA_TRANSLATIONS[sLower].toLowerCase() : "";
                              return sLower.includes(specQuery) || sBn.includes(specQuery);
                          }));
        const matchName = !specQuery || docName.includes(specQuery) || docNameBn.includes(specQuery);

        return matchLoc && (matchSpec || matchName);
    });

    if (!isSearchActive) {
        // If search is cleared, show initial set or all depending on load-more status
        const defaultPool = window.allDoctorsLoaded ? [...doctorsData, ...moreDoctors] : doctorsData;
        loadDoctors(defaultPool);
    } else {
        loadDoctors(filteredDoctors);
    }
}

// Populate datalists dynamically based on the available database values
function populateDoctorsDatalists() {
    const locDatalist = document.getElementById('doctorsLocations');
    const specDatalist = document.getElementById('doctorsSpecialties');
    if (!locDatalist || !specDatalist) return;

    const currentLang = typeof getActiveLanguage === 'function' ? getActiveLanguage() : 'en';

    // Extract unique locations from hospital string (after the comma) for all doctors (including moreDoctors)
    const locations = [...new Set([...doctorsData, ...moreDoctors].map(doc => {
        if (doc.hospital.includes(',')) {
            return doc.hospital.split(',')[1].trim();
        }
        return doc.hospital;
    }))].sort();

    // Extract unique specialties for all doctors
    const specializations = [...new Set([...doctorsData, ...moreDoctors].map(doc => doc.specialty))].sort();

    const translatedLocs = locations.map(loc => {
        if (currentLang === 'bn') {
            return BANGLA_TRANSLATIONS[loc.toLowerCase()] || loc;
        }
        return loc;
    });

    const translatedSpecs = specializations.map(spec => {
        if (currentLang === 'bn') {
            return BANGLA_TRANSLATIONS[spec.toLowerCase()] || spec;
        }
        return spec;
    });

    locDatalist.innerHTML = translatedLocs.map(loc => `<option value="${loc}">`).join('');
    specDatalist.innerHTML = translatedSpecs.map(spec => `<option value="${spec}">`).join('');
}

// Load More Doctors Function 👇
function loadMoreDoctors() {
    const container = $('#doctorsContainer');
    moreDoctors.forEach((doctor, index) => {
        const doctorCard = createDoctorCard(doctor, index + doctorsData.length);
        container.append(doctorCard);
    });

    window.allDoctorsLoaded = true;

    // Update button after loading
    $('#loadMoreDoctors')
        .html('<i class="fas fa-check me-2"></i>All Doctors Loaded')
        .prop('disabled', true);

    // Re-init AOS for new elements
    AOS.refresh();
}

// View doctor profile
$(document).on('click', '.view-profile', function() {
    const doctorId = $(this).data('id');
    const allDoctors = [...doctorsData, ...moreDoctors];
    const doctor = allDoctors.find(d => d.id === doctorId);
    
    if (doctor) {
        showDoctorModal(doctor);
    }
});

// Show doctor modal with details
function showDoctorModal(doctor) {
    const currentLang = typeof getActiveLanguage === 'function' ? getActiveLanguage() : 'en';
    const isBn = currentLang === 'bn';

    const docName = isBn ? BANGLA_TRANSLATIONS[doctor.name.toLowerCase()] || doctor.name : doctor.name;
    const docSpecialty = isBn ? BANGLA_TRANSLATIONS[doctor.specialty.toLowerCase()] || doctor.specialty : doctor.specialty;
    const docHospital = isBn ? BANGLA_TRANSLATIONS[doctor.hospital.toLowerCase()] || doctor.hospital : doctor.hospital;
    const docDesc = isBn ? BANGLA_TRANSLATIONS[doctor.id] || doctor.description : doctor.description;
    const docExpText = isBn ? toBanglaDigits(doctor.experience.replace('Years', '').replace('+', '').trim()) + "+ বছর" : doctor.experience;
    const docRatingText = isBn ? `${toBanglaDigits(doctor.rating)}/৫ (${toBanglaDigits(doctor.reviews)} রিভিউ)` : `${doctor.rating}/5 (${doctor.reviews} reviews)`;

    const langMap = {
        'english': 'ইংরেজি',
        'hindi': 'হিন্দি',
        'bengali': 'বাংলা',
        'marathi': 'মারাঠি',
        'telugu': 'তেলুগু',
        'tamil': 'তামিল',
        'kannada': 'কন্নড়'
    };
    const translatedLangs = doctor.languages.map(l => isBn ? langMap[l.toLowerCase()] || l : l).join(', ');

    const tabOverview = isBn ? 'সংক্ষিপ্ত বিবরণ' : 'Overview';
    const tabEducation = isBn ? 'শিক্ষা' : 'Education';
    const tabAwards = isBn ? 'পুরস্কার' : 'Awards';

    const lblHospital = isBn ? 'হাসপাতাল:' : 'Hospital:';
    const lblExperience = isBn ? 'অভিজ্ঞতা:' : 'Experience:';
    const lblRating = isBn ? 'রেটিং:' : 'Rating:';
    const lblLanguages = isBn ? 'ভাষা:' : 'Languages:';
    const lblSpecialties = isBn ? 'বিশেষত্ব:' : 'Specialties:';

    const btnBook = isBn ? 'কনসালটেশন বুক করুন' : 'Book Consultation';
    const btnClose = isBn ? 'বন্ধ করুন' : 'Close';

    const imageHtml = doctor.image && doctor.image.startsWith('initials:') ? `
        <div class="d-flex align-items-center justify-content-center text-white fw-bold h-100" style="background: ${getSpecialtyGradient(doctor.category || 'default')}; font-family: 'Poppins', sans-serif; font-size: 5rem; min-height: 350px; box-shadow: inset -10px 0 30px rgba(0,0,0,0.1);">
            ${doctor.image.split(':')[1]}
        </div>
    ` : `
        <img src="${doctor.image}" class="img-fluid rounded-start h-100" alt="${docName}" style="object-fit: cover; min-height: 350px;">
    `;

    const specialtiesBadges = doctor.specialties.map(spec => {
        const transSpec = isBn ? BANGLA_TRANSLATIONS[spec.toLowerCase()] || spec : spec;
        return `<span class="badge bg-light text-dark me-1 mb-1">${transSpec}</span>`;
    }).join('');

    const modalContent = `
        <div class="row g-0">
            <div class="col-md-5">
                ${imageHtml}
            </div>
            <div class="col-md-7">
                <div class="p-4">
                    <h4 class="fw-bold mb-2">${docName}</h4>
                    <p class="text-primary mb-3">${docSpecialty}</p>
                    
                    <div class="doctor-details-tabs mb-4">
                        <ul class="nav nav-tabs" id="doctorTab" role="tablist">
                            <li class="nav-item" role="presentation">
                                <button class="nav-link active" id="overview-tab" data-bs-toggle="tab" data-bs-target="#overview" type="button" role="tab">${tabOverview}</button>
                            </li>
                            <li class="nav-item" role="presentation">
                                <button class="nav-link" id="education-tab" data-bs-toggle="tab" data-bs-target="#education" type="button" role="tab">${tabEducation}</button>
                            </li>
                            <li class="nav-item" role="presentation">
                                <button class="nav-link" id="awards-tab" data-bs-toggle="tab" data-bs-target="#awards" type="button" role="tab">${tabAwards}</button>
                            </li>
                        </ul>
                        <div class="tab-content mt-3" id="doctorTabContent">
                            <div class="tab-pane fade show active" id="overview" role="tabpanel">
                                <p class="mb-3">${docDesc}</p>
                                <div class="row mb-3">
                                    <div class="col-6">
                                        <strong>${lblHospital}</strong><br>
                                        <span class="text-muted">${docHospital}</span>
                                    </div>
                                    <div class="col-6">
                                        <strong>${lblExperience}</strong><br>
                                        <span class="text-muted">${docExpText}</span>
                                    </div>
                                </div>
                                <div class="row mb-3">
                                    <div class="col-6">
                                        <strong>${lblRating}</strong><br>
                                        <span class="text-muted">${docRatingText}</span>
                                    </div>
                                    <div class="col-6">
                                        <strong>${lblLanguages}</strong><br>
                                        <span class="text-muted">${translatedLangs}</span>
                                    </div>
                                </div>
                                <div class="specialties">
                                    <strong>${lblSpecialties}</strong><br>
                                    <div class="mt-2">
                                        ${specialtiesBadges}
                                    </div>
                                </div>
                            </div>
                            <div class="tab-pane fade" id="education" role="tabpanel">
                                ${doctor.education.map(edu => `
                                    <div class="qualification-item">
                                        <h6 class="fw-bold">${edu}</h6>
                                    </div>
                                `).join('')}
                            </div>
                            <div class="tab-pane fade" id="awards" role="tabpanel">
                                ${doctor.awards.map(award => `
                                    <div class="achievement-badge">
                                        <i class="fas fa-trophy text-warning me-2"></i>
                                        ${award}
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                    
                    <div class="d-flex gap-2">
                        <a href="contact.html" class="btn btn-primary flex-fill">
                            <i class="fas fa-calendar me-2"></i>${btnBook}
                        </a>
                        <button class="btn btn-outline-secondary" data-bs-dismiss="modal">
                            ${btnClose}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    $('#doctorModalContent').html(modalContent);
    $('#doctorModal').modal('show');
}
