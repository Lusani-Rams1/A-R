document.addEventListener('DOMContentLoaded', () => {

    const menuToggle = document.getElementById('menuToggle');
    const navMenu = document.getElementById('navMenu');

    if (!menuToggle || !navMenu) return;

    // Toggle mobile navigation
    menuToggle.addEventListener('click', () => {

        const isOpen = navMenu.classList.toggle('active');

        menuToggle.setAttribute('aria-expanded', isOpen);

        menuToggle.setAttribute(
            'aria-label',
            isOpen ? 'Close navigation menu' : 'Open navigation menu'
        );

    });

    // Close menu after clicking a navigation link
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

    // Close menu when clicking outside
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

    // GALLERY CATEGORY FILTERS//
    const galleryFilters = document.querySelectorAll('.gallery-filter');
    const galleryItems = document.querySelectorAll('.gallery-item');

    galleryFilters.forEach(filter => {

        filter.addEventListener('click', () => {

            const selectedCategory = filter.dataset.filter;

            // Update active filter
            galleryFilters.forEach(button => {
                button.classList.remove('active');
            });

            filter.classList.add('active');

            // Filter gallery items
            galleryItems.forEach(item => {

                const itemCategory = item.dataset.category;

                const shouldShow =
                    selectedCategory === 'all' ||
                    selectedCategory === itemCategory;

                item.classList.toggle('hidden', !shouldShow);

            });

        });

    });

    // CONTACT FORM - TEMPORARY FRONTEND HANDLER// 
    const enquiryForm = document.getElementById('enquiryForm');
    const formStatus = document.getElementById('formStatus');

    if (enquiryForm) {

        enquiryForm.addEventListener('submit', (event) => {

            event.preventDefault();

            if (!enquiryForm.checkValidity()) {
                enquiryForm.reportValidity();
                return;
            }

            formStatus.textContent =
                'The form layout is ready. Connect the backend to enable enquiry submissions.';

        });

    }

    // FOOTER - DYNAMIC COPYRIGHT YEAR// 
    const currentYear = document.getElementById('currentYear');

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }

});
