$(document).ready(function () {
  console.log("✅ JS Loaded Successfully");

  // ✅ AOS init
  AOS.init({ duration: 800, easing: 'ease-in-out', once: true });

  // ✅ Back to top
  $(window).on('scroll', () => {
    $('#backToTop').toggleClass('show', $(this).scrollTop() > 300);
  });
  $('#backToTop').on('click', e => {
    e.preventDefault(); $('html, body').animate({ scrollTop: 0 }, 800);
  });

  // ✅ Form submission
  $("#contactForm").on("submit", async function (e) {
    e.preventDefault();

    console.log("✅ Form submit started");

    const formResponse = $("#formResponse");
    formResponse.html("⏳ Submitting...");

    const data = {
      firstName: $("#firstName").val(),
      lastName: $("#lastName").val(),
      email: $("#email").val(),
      phone: $("#phone").val(),
      country: $("#country").val(),
      treatment: $("#treatment").val(),
      message: $("#message").val()
    };

    try {
      const response = await fetch("https://script.google.com/macros/s/AKfycbx2oTFhzhKwahfFIzH9-cTv5HOICff0_nhP3yCFmkpdk866-rqugF5IhrnnHU3DOOSPAw/exec", {
        method: "POST",
        mode: "no-cors", // 👈 important for Google Apps Script
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
      });

      // Since 'no-cors' gives an opaque response, we assume success
      $("#contactForm")[0].reset();
      formResponse.html("<span style='color:green;'>✅ Your request has been submitted successfully!</span>");

    } catch (error) {
      console.error("❌ Error while submitting:", error);
      formResponse.html("<span style='color:red;'>❌ Something went wrong. Please try again later.</span>");
    }
  });


});

// ✅ Validation helpers
function validateForm() {
  const form = $('#contactForm')[0];
  $(form).addClass('was-validated');
  return form.checkValidity();
}

function validateField(field) {
  const form = $('#contactForm')[0];
  $(form).addClass('was-validated');
  field.toggleClass('is-invalid', field.is(':invalid'));
  field.toggleClass('is-valid', !field.is(':invalid'));
}

// ✅ Update phone placeholder
function updatePhonePlaceholder(country) {
  const phone = $('#phone');
  const placeholders = {
    'India': '+91 XXXXXXXXXX',
    'UAE': '+971 XX XXX XXXX',
    'Saudi Arabia': '+966 XX XXX XXXX',
    'Oman': '+968 XX XXX XXX',
    'Bangladesh': '+880 XXXXXXXXXX',
    'Nigeria': '+234 XXX XXX XXXX',
    'Kenya': '+254 XXX XXX XXX',
    'Iraq': '+964 XXX XXX XXXX'
  };
  phone.attr('placeholder', placeholders[country] || 'Phone Number with Country Code');
}
