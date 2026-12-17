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
      // Previously posted to a Google Apps Script endpoint with mode:'no-cors',
      // which gives an opaque response — the old code assumed success
      // unconditionally, so a failed/rejected submission still showed a green
      // checkmark to the visitor. This now goes to the real backend (see
      // /backend/api/contact/submit.php) and reflects what actually happened.
      const result = typeof AMH_API !== 'undefined'
        ? await AMH_API.apiFetch('/contact/submit.php', { method: 'POST', body: data })
        : { success: false, message: 'Contact form is temporarily unavailable.' };

      if (result.success) {
        $("#contactForm")[0].reset();
        formResponse.html("<span style='color:green;'>✅ " + (result.message || 'Your request has been submitted successfully!') + "</span>");
      } else {
        formResponse.html("<span style='color:red;'>❌ " + (result.message || 'Something went wrong. Please try again later.') + "</span>");
      }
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
