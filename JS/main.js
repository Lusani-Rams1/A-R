document.addEventListener('DOMContentLoaded', () => {

    // 1. MOBILE NAVIGATION// 
    const menuToggle = document.getElementById('menuToggle');
    const navMenu = document.getElementById('navMenu');

    if (menuToggle && navMenu) {

        menuToggle.addEventListener('click', () => {

            const isOpen = navMenu.classList.toggle('active');

            menuToggle.setAttribute('aria-expanded', isOpen);

            menuToggle.setAttribute(
                'aria-label',
                isOpen ? 'Close navigation menu' : 'Open navigation menu'
            );

        });

        const navLinks = navMenu.querySelectorAll('a');

        navLinks.forEach(link => {

            link.addEventListener('click', () => {

                navMenu.classList.remove('active');

                menuToggle.setAttribute('aria-expanded', 'false');

                menuToggle.setAttribute(
                    'aria-label',
                    'Open navigation menu'
                );

            });

        });

        document.addEventListener('click', (event) => {

            const clickedInsideMenu = navMenu.contains(event.target);
            const clickedToggle = menuToggle.contains(event.target);

            if (!clickedInsideMenu && !clickedToggle) {

                navMenu.classList.remove('active');

                menuToggle.setAttribute('aria-expanded', 'false');

                menuToggle.setAttribute(
                    'aria-label',
                    'Open navigation menu'
                );

            }

        });

    }

    // 2. GALLERY CATEGORY FILTERS // 
    const galleryFilters = document.querySelectorAll('.gallery-filter');
    const galleryItems = document.querySelectorAll('.gallery-item');

    galleryFilters.forEach(filter => {

        filter.addEventListener('click', () => {

            const selectedCategory = filter.dataset.filter;

            galleryFilters.forEach(button => {
                button.classList.remove('active');
            });

            filter.classList.add('active');

            galleryItems.forEach(item => {

                const itemCategory = item.dataset.category;

                const shouldShow =
                    selectedCategory === 'all' ||
                    selectedCategory === itemCategory;

                item.classList.toggle('hidden', !shouldShow);

            });

        });

    });

    // 3. CONTACT / ENQUIRY FORM//
    const enquiryForm = document.getElementById('enquiryForm');
    const formStatus = document.getElementById('formStatus');

    if (enquiryForm) {

        enquiryForm.addEventListener('submit', (event) => {

            event.preventDefault();

            if (!enquiryForm.checkValidity()) {

                enquiryForm.reportValidity();
                return;

            }

            if (formStatus) {

                formStatus.textContent =
                    'The form layout is ready. Connect the backend to enable enquiry submissions.';

            }

        });

    }

    // 4. FOOTER - DYNAMIC COPYRIGHT YEAR//
    const currentYear = document.getElementById('currentYear');

    if (currentYear) {

        currentYear.textContent = new Date().getFullYear();

    }

    // 5. QUOTATION FORM// 
    const quotationForm = document.getElementById('quotationForm');

    if (quotationForm) {

        const eventDateInput = document.getElementById('eventDate');

        // Prevent customers from selecting past dates
        if (eventDateInput) {

            const updateMinimumDate = () => {

                const now = new Date();

                const year = now.getFullYear();
                const month = String(now.getMonth() + 1).padStart(2, '0');
                const day = String(now.getDate()).padStart(2, '0');

                const today = `${year}-${month}-${day}`;

                eventDateInput.setAttribute('min', today);

            };

            updateMinimumDate();

        }


        // Handle quotation submission
        quotationForm.addEventListener('submit', async (event) => {

            event.preventDefault();

            // Check browser form validation
            if (!quotationForm.checkValidity()) {

                quotationForm.reportValidity();
                return;

            }

            // Get selected services
            const selectedServices = Array.from(
                quotationForm.querySelectorAll(
                    'input[name="services"]:checked'
                )
            ).map(service => service.value);

            // Require at least one service
            if (selectedServices.length === 0) {

                alert('Please select at least one service.');

                const firstService = quotationForm.querySelector(
                    'input[name="services"]'
                );

                if (firstService) {
                    firstService.focus();
                }

                return;

            }

            // Prepare quotation information
            const formData = {

                eventType: document.getElementById('eventType').value,

                eventDate: document.getElementById('eventDate').value,

                eventVenue: document.getElementById('eventVenue').value.trim(),

                eventLocation: document.getElementById('eventLocation').value.trim(),

                guestCount: Number(document.getElementById('guestCount').value),

                eventTime: document.getElementById('eventTime').value || null,

                services: selectedServices,

                budget: document.getElementById('budget').value,

                theme: document.getElementById('theme').value.trim(),

                requirements: document.getElementById('requirements').value.trim(),

                fullName: document.getElementById('fullName').value.trim(),

                email: document.getElementById('email').value.trim(),

                phone: document.getElementById('phone').value.trim(),

                preferredContact:
                    document.getElementById('preferredContact').value || 'WhatsApp'

            };

            // Get submit button
            const submitButton = quotationForm.querySelector(
                'button[type="submit"]'
            );

            if (!submitButton) {

                console.error('Quotation submit button was not found.');
                return;

            }

            const originalButtonText = submitButton.innerHTML;

            // Submit quotation to backend
            try {

                submitButton.disabled = true;
                submitButton.textContent = 'Submitting...';

                const response = await fetch(
                    'http://localhost:5000/api/quotations',
                    {
                        method: 'POST',

                        headers: {
                            'Content-Type': 'application/json'
                        },

                        body: JSON.stringify(formData)
                    }
                );

                const result = await response.json();

                if (!response.ok) {

                    throw new Error(
                        result.message || 'Unable to submit quotation.'
                    );

                }

                // Successful submission
                alert(
                    `${result.message}\nYour reference: ${result.quotationReference}`
                );

                quotationForm.reset();

                // Restore the minimum date after resetting
                if (eventDateInput) {

                    const today = new Date();

                    const year = today.getFullYear();
                    const month = String(today.getMonth() + 1).padStart(2, '0');
                    const day = String(today.getDate()).padStart(2, '0');

                    eventDateInput.min = `${year}-${month}-${day}`;

                }

            } catch (error) {

                console.error('Quotation submission error:', error);

                alert(
                    error.message ||
                    'Something went wrong. Please try again.'
                );

            } finally {

                submitButton.disabled = false;
                submitButton.innerHTML = originalButtonText;

            }

        });

    }

});
