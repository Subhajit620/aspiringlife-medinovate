// About Us Page JavaScript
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

    // Smooth scrolling for anchor links
    $('a[href^="#"]').on('click', function(e) {
        e.preventDefault();
        const target = $(this.getAttribute('href'));
        if (target.length) {
            $('html, body').animate({
                scrollTop: target.offset().top - 80
            }, 800);
        }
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

    // Team card hover effects
    $('.team-card').on('mouseenter', function() {
        $(this).find('.team-overlay').css('opacity', '1');
    }).on('mouseleave', function() {
        $(this).find('.team-overlay').css('opacity', '0');
    });

    // Achievement counter animation
    function animateCounters() {
        $('.achievement-card h3').each(function() {
            const $this = $(this);
            const countTo = $this.attr('data-count');
            if (!countTo) return;
            
            $({ countNum: 0 }).animate({
                countNum: parseInt(countTo)
            }, {
                duration: 2000,
                easing: 'swing',
                step: function() {
                    $this.text(Math.floor(this.countNum) + ($this.text().includes('%') ? '%' : '+'));
                },
                complete: function() {
                    $this.text(countTo + ($this.text().includes('%') ? '%' : '+'));
                }
            });
        });
    }

    // Initialize counters when achievements section is in view
    const achievementsObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounters();
                achievementsObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });

    const achievementsSection = document.querySelector('.achievement-card');
    if (achievementsSection) {
        achievementsObserver.observe(achievementsSection);
    }

    // Timeline animation
    function animateTimeline() {
        $('.timeline-item').each(function(index) {
            const $item = $(this);
            setTimeout(() => {
                $item.addClass('animated');
            }, index * 200);
        });
    }

    // Initialize timeline when in view
    const timelineObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateTimeline();
                timelineObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.3 });

    const timelineSection = document.querySelector('.story-timeline');
    if (timelineSection) {
        timelineObserver.observe(timelineSection);
    }

    // Value cards animation on scroll
    const valueCardsObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                $(entry.target).addClass('animate__animated animate__fadeInUp');
                valueCardsObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.2 });

    $('.value-card').each(function() {
        valueCardsObserver.observe(this);
    });

    // Feature items animation
    const featureItemsObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                $(entry.target).addClass('animate__animated animate__fadeInRight');
                featureItemsObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.2 });

    $('.feature-item').each(function() {
        featureItemsObserver.observe(this);
    });

    // Media badge click handler
    $('.media-badge').on('click', function() {
        // In a real implementation, this would open a video modal
        alert('Video presentation would play here');
    });

    // Social media links
    $('.social-links a').on('click', function(e) {
        e.preventDefault();
        // In a real implementation, this would open social media profiles
        const platform = $(this).find('i').attr('class').split('-')[1];
        alert(`Redirecting to ${platform} profile`);
    });

    // Navbar scroll effect
    $(window).on('scroll', function() {
        const navbar = $('#mainNav');
        if ($(this).scrollTop() > 100) {
            navbar.addClass('scrolled');
        } else {
            navbar.removeClass('scrolled');
        }
    });

    // Add loading animation for images
    $('img').on('load', function() {
        $(this).addClass('loaded');
    }).each(function() {
        if (this.complete) {
            $(this).load();
        }
    });
});

// Additional utility functions
function debounce(func, wait, immediate) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            timeout = null;
            if (!immediate) func(...args);
        };
        const callNow = immediate && !timeout;
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
        if (callNow) func(...args);
    };
}

// Throttle function for scroll events
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// Make functions available globally
window.debounce = debounce;
window.throttle = throttle;