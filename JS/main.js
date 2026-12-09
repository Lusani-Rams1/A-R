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

});
