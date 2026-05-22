        // Ophthalmology Page JavaScript

        document.addEventListener('DOMContentLoaded', function() {
            // Initialize AOS Animation
            AOS.init({
                duration: 800,
                easing: 'ease-in-out',
                once: true,
                offset: 100
            });

            // Set current year in footer
            document.getElementById('currentYear').textContent = new Date().getFullYear();

            // Navbar scroll effect
            const navbar = document.getElementById('mainNav');
            window.addEventListener('scroll', function() {
                if (window.scrollY > 100) {
                    navbar.classList.add('scrolled');
                } else {
                    navbar.classList.remove('scrolled');
                }
            });

            // Back to top button functionality
            const backToTopButton = document.getElementById('backToTop');
            
            window.addEventListener('scroll', () => {
                if (window.pageYOffset > 300) {
                    backToTopButton.style.display = 'flex';
                    backToTopButton.style.opacity = '1';
                } else {
                    backToTopButton.style.opacity = '0';
                    setTimeout(() => {
                        if (window.pageYOffset <= 300) {
                            backToTopButton.style.display = 'none';
                        }
                    }, 300);
                }
            });
            
            backToTopButton.addEventListener('click', () => {
                window.scrollTo({
                    top: 0,
                    behavior: 'smooth'
                });
            });

            // Ophthalmology-specific animations
            const ophthalmologyIcons = document.querySelectorAll('.fa-eye, .fa-low-vision, .fa-stethoscope, .fa-eye-dropper, .fa-glasses');
            ophthalmologyIcons.forEach(icon => {
                icon.classList.add('ophthalmology-animation');
            });

            // Treatment card interactions
            const treatmentCards = document.querySelectorAll('.treatment-type-card');
            
            treatmentCards.forEach(card => {
                card.addEventListener('mouseenter', () => {
                    const icon = card.querySelector('.treatment-icon');
                    icon.style.transform = 'scale(1.1) rotate(5deg)';
                    icon.style.transition = 'transform 0.3s ease';
                });
                
                card.addEventListener('mouseleave', () => {
                    const icon = card.querySelector('.treatment-icon');
                    icon.style.transform = 'scale(1) rotate(0deg)';
                });
                
                // Click to scroll to detailed treatment
                card.addEventListener('click', function() {
                    const treatmentType = this.querySelector('h5').textContent.trim();
                    const targetSection = document.querySelector('.detailed-treatments');
                    
                    if (targetSection) {
                        window.scrollTo({
                            top: targetSection.offsetTop - 80,
                            behavior: 'smooth'
                        });
                    }
                });
            });

            // Statistics counter animation
            const statNumbers = document.querySelectorAll('.stat-number');
            
            const observerOptions = {
                threshold: 0.5,
                rootMargin: '0px 0px -100px 0px'
            };
            
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        animateValue(entry.target, 0, parseInt(entry.target.textContent), 2000);
                        observer.unobserve(entry.target);
                    }
                });
            }, observerOptions);
            
            statNumbers.forEach(stat => {
                observer.observe(stat);
            });
            
            function animateValue(obj, start, end, duration) {
                let startTimestamp = null;
                const step = (timestamp) => {
                    if (!startTimestamp) startTimestamp = timestamp;
                    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
                    const value = Math.floor(progress * (end - start) + start);
                    
                    obj.textContent = value.toLocaleString();
                    
                    if (progress < 1) {
                        window.requestAnimationFrame(step);
                    }
                };
                window.requestAnimationFrame(step);
            }

            // Floating elements interaction
            const floatingElements = document.querySelectorAll('.floating-element');
            
            floatingElements.forEach((element, index) => {
                // Randomize animation duration and delay
                const duration = 6 + Math.random() * 4;
                const delay = Math.random() * 5;
                
                element.style.animationDuration = `${duration}s`;
                element.style.animationDelay = `${delay}s`;
                
                // Add interactive behavior
                element.addEventListener('mouseenter', () => {
                    element.style.animationPlayState = 'paused';
                    element.style.transform = 'scale(1.2)';
                    element.style.transition = 'transform 0.3s ease';
                });
                
                element.addEventListener('mouseleave', () => {
                    element.style.animationPlayState = 'running';
                    element.style.transform = 'scale(1)';
                });
            });

            // Enhanced treatment detail card animations
            const treatmentDetailCards = document.querySelectorAll('.treatment-detail-card');
            
            treatmentDetailCards.forEach(card => {
                card.addEventListener('mouseenter', function() {
                    const header = this.querySelector('.treatment-header');
                    header.style.background = 'var(--gradient-ophthalmology-light)';
                    header.style.transition = 'background 0.5s ease';
                });
                
                card.addEventListener('mouseleave', function() {
                    const header = this.querySelector('.treatment-header');
                    header.style.background = 'var(--gradient-ophthalmology)';
                });
            });

            // Consultation sidebar form handling (if any form is added later)
            const consultationForm = document.querySelector('.consultation-sidebar form');
            if (consultationForm) {
                consultationForm.addEventListener('submit', function(e) {
                    e.preventDefault();
                    // Add form submission logic here
                    console.log('Consultation form submitted');
                });
            }
        });

        // Additional ophthalmology-specific functionality
        function initOphthalmologyTools() {
            // This can be expanded for ophthalmology calculators or tools
            console.log('Ophthalmology tools initialized');
        }

        // Initialize when DOM is fully loaded
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initOphthalmologyTools);
        } else {
            initOphthalmologyTools();
        }