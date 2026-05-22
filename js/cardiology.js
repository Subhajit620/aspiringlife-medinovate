// Cardiology Page JavaScript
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

            // Cardiology-specific animations
            const heartIcons = document.querySelectorAll('.fa-heart, .fa-heartbeat');
            heartIcons.forEach(icon => {
                icon.classList.add('heartbeat-animation');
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
        });