// Initialize when document is ready
document.addEventListener('DOMContentLoaded', function() {
  // Initialize AOS (Animate On Scroll)
  AOS.init({
    duration: 800,
    easing: 'ease-in-out',
    once: true,
    mirror: false
  });

  // Navbar scroll effect
  const navbar = document.getElementById('mainNav');
  if (navbar) {
    window.addEventListener('scroll', function() {
      if (window.scrollY > 100) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    });
  }

  // Counter animation for stats
  const initCounter = () => {
    const counters = document.querySelectorAll('.stat-number');
    
    counters.forEach(counter => {
      const target = parseInt(counter.getAttribute('data-count'));
      const duration = 2000; // 2 seconds
      const step = target / (duration / 16); // 60fps
      let current = 0;
      
      const updateCounter = () => {
        current += step;
        if (current < target) {
          counter.textContent = Math.floor(current);
          requestAnimationFrame(updateCounter);
        } else {
          counter.textContent = target;
        }
      };
      
      // Start animation when element is in viewport
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            updateCounter();
            observer.unobserve(entry.target);
          }
        });
      });
      
      observer.observe(counter);
    });
  };

  // Initialize counter when page loads
  initCounter();

  // Back to top button
  const backToTopButton = document.getElementById('backToTop');
  if (backToTopButton) {
    window.addEventListener('scroll', function() {
      if (window.pageYOffset > 300) {
        backToTopButton.classList.add('show');
      } else {
        backToTopButton.classList.remove('show');
      }
    });
    
    backToTopButton.addEventListener('click', function(e) {
      e.preventDefault();
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    });
  }

  // Current year for footer
  const currentYearElement = document.getElementById('currentYear');
  if (currentYearElement) {
    currentYearElement.textContent = new Date().getFullYear();
  }

  // Add animation to stat progress bars
  const initProgressBars = () => {
    const progressBars = document.querySelectorAll('.stat-progress-bar');
    
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.width = '100%';
          observer.unobserve(entry.target);
        }
      });
    });
    
    progressBars.forEach(bar => {
      observer.observe(bar);
    });
  };

  // Initialize progress bars
  initProgressBars();

  // Enhanced carousel controls
  const heroCarousel = document.getElementById('heroCarousel');
  if (heroCarousel) {
    // Pause carousel on hover
    heroCarousel.addEventListener('mouseenter', function() {
      this.querySelector('.carousel').carousel('pause');
    });
    
    heroCarousel.addEventListener('mouseleave', function() {
      this.querySelector('.carousel').carousel('cycle');
    });
  }

  // Smooth scrolling for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      e.preventDefault();
      
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      
      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        window.scrollTo({
          top: targetElement.offsetTop - 80,
          behavior: 'smooth'
        });
      }
    });
  });

  // Form handling (skip auth forms — they have their own handler in auth.js)
  const contactForms = document.querySelectorAll('form');
  contactForms.forEach(form => {
    if (form.id === 'loginForm' || form.id === 'registerForm') return; // skip auth forms
    form.addEventListener('submit', function(e) {
      e.preventDefault();
      
      // Get form data
      const formData = new FormData(this);
      const formObject = {};
      formData.forEach((value, key) => {
        formObject[key] = value;
      });
      
      // Here you would typically send the data to a server
      console.log('Form submitted:', formObject);
      
      // Show success message (in a real application)
      alert('Thank you for your message. We will get back to you soon!');
      this.reset();
    });
  });

  // Lazy loading for images
  if ('IntersectionObserver' in window) {
    const imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.dataset.src;
          img.classList.remove('lazy');
          imageObserver.unobserve(img);
        }
      });
    });
    
    document.querySelectorAll('img[data-src]').forEach(img => {
      imageObserver.observe(img);
    });
  }

  // Add loading animation
  const showLoading = () => {
    const loader = document.createElement('div');
    loader.className = 'page-loader';
    loader.innerHTML = `
      <div class="loader-content">
        <div class="loader-spinner"></div>
        <p>Loading...</p>
      </div>
    `;
    document.body.appendChild(loader);
    
    // Remove loader when page is loaded
    window.addEventListener('load', function() {
      setTimeout(function() {
        loader.style.opacity = '0';
        setTimeout(function() {
          document.body.removeChild(loader);
        }, 500);
      }, 500);
    });
  };

  // Uncomment to enable loading animation
  // showLoading();

  // Add CSS for loader (dynamically)
  const loaderStyles = `
    .page-loader {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: var(--gradient-teal);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      transition: opacity 0.5s ease;
    }
    
    .loader-content {
      text-align: center;
      color: white;
    }
    
    .loader-spinner {
      width: 50px;
      height: 50px;
      border: 5px solid rgba(255, 255, 255, 0.3);
      border-radius: 50%;
      border-top-color: white;
      animation: spin 1s ease-in-out infinite;
      margin: 0 auto 1rem;
    }
    
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `;
  
  const styleSheet = document.createElement('style');
  styleSheet.textContent = loaderStyles;
  document.head.appendChild(styleSheet);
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
  }
}

// Make functions available globally
window.debounce = debounce;
window.throttle = throttle;

// Treatment Packages Interactive Features
document.addEventListener('DOMContentLoaded', function() {
    // Package selection functionality
    const packageCards = document.querySelectorAll('.package-card');
    
    packageCards.forEach(card => {
        card.addEventListener('click', function() {
            packageCards.forEach(c => c.classList.remove('selected'));
            this.classList.add('selected');
            
            // Add smooth scroll to contact form
            const packageType = this.querySelector('.card-header h4').textContent;
            localStorage.setItem('selectedPackage', packageType);
        });
    });

    // Visa process animation
    const visaSteps = document.querySelectorAll('.process-step');
    
    const visaObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateX(0)';
            }
        });
    }, { threshold: 0.5 });

    visaSteps.forEach((step, index) => {
        step.style.opacity = '0';
        step.style.transform = 'translateX(-20px)';
        step.style.transition = `opacity 0.5s ease ${index * 0.2}s, transform 0.5s ease ${index * 0.2}s`;
        visaObserver.observe(step);
    });

    // Air ambulance emergency contact
    const emergencyBtn = document.createElement('div');
    emergencyBtn.innerHTML = `
        <a href="tel:+919051773700" class="emergency-call-btn">
            <i class="fas fa-ambulance"></i>
            <span>Emergency Air Ambulance</span>
        </a>
    `;
    document.body.appendChild(emergencyBtn);

    // Add emergency button styles
    const emergencyStyles = `
        .emergency-call-btn {
            position: fixed;
            bottom: 30px;
            left: 30px;
            background: linear-gradient(45deg, #dc3545, #e74c3c);
            color: white;
            padding: 12px 20px;
            border-radius: 50px;
            text-decoration: none;
            font-weight: 600;
            box-shadow: 0 4px 15px rgba(220, 53, 69, 0.4);
            z-index: 1000;
            display: flex;
            align-items: center;
            gap: 8px;
            transition: all 0.3s ease;
        }
        
        .emergency-call-btn:hover {
            transform: translateY(-3px);
            box-shadow: 0 6px 20px rgba(220, 53, 69, 0.6);
            color: white;
        }
        
        .emergency-call-btn i {
            font-size: 1.2rem;
        }
        
        @media (max-width: 768px) {
            .emergency-call-btn {
                bottom: 180px;
                left: 20px;
                padding: 10px 16px;
                font-size: 0.9rem;
            }
            
            .emergency-call-btn span {
                display: none;
            }
        }
    `;
    
    const styleSheet = document.createElement('style');
    styleSheet.textContent = emergencyStyles;
    document.head.appendChild(styleSheet);
});

// Doctors Fast-Finder is now globally loaded via translate.js so that it works seamlessly on all 14 pages!


