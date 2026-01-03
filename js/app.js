// Configuration
const CONFIG = {
    siteName: 'Arcjet Wealth LLP',
    apiBaseUrl: 'https://api.arcjetwealth.com',
    contactEmail: 'info@arcjet-fintech.com',
    contactPhone: '+91-7990779342'
};

// State Management
let currentPage = 'home';
let currentBlogPage = 1;
const BLOGS_PER_PAGE = 6;

// Page Templates
const pageTemplates = {
    home: `<!-- Home page template will be loaded from content/home.html -->`,
    services: `<!-- Services page template -->`,
    insights: `<!-- Insights page template -->`,
    about: `<!-- About page template -->`,
    contact: `<!-- Contact page template -->`
};




// Initialize Application
function initWebsite() {
    console.log('Arcjet Wealth Website Initialized');
    
    // Set up navigation
    setupNavigation();
    
    // Load initial page
    loadPage('home');
    
    // Initialize analytics
    initAnalytics();
    
    // Set up service worker for PWA
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js')
            .then(() => console.log('Service Worker Registered'))
            .catch(err => console.log('Service Worker Registration Failed:', err));
    }
}

// Load Page Function
async function loadPage(pageName) {
    showLoading();
    
    try {
        // Update navigation state
        updateNavigation(pageName);
        
        // Load page content
        await loadPageContent(pageName);
        
        // Update URL
        updateURL(pageName);
        
        // Scroll to top
        scrollToTop();
        
        // Track page view
        trackPageView(pageName);
        
    } catch (error) {
        console.error('Error loading page:', error);
        showError('Failed to load page. Please try again.');
    } finally {
        hideLoading();
    }
}

// Load Page Content
async function loadPageContent(pageName) {
    const pageContent = document.getElementById('page-content');
    
    switch(pageName) {
        case 'home':
            pageContent.innerHTML = await loadHomePage();
            break;
        case 'services':
            pageContent.innerHTML = await loadServicesPage();
            break;
        case 'insights':
            pageContent.innerHTML = await loadBlogsPage();
            break;
        case 'about':
            pageContent.innerHTML = await loadAboutPage();
            break;
        case 'contact':
            pageContent.innerHTML = await loadContactPage();
            break;
        default:
            pageContent.innerHTML = await loadHomePage();
    }
    
    // Update current page
    currentPage = pageName;
}

// Navigation Functions
function setupNavigation() {
    // Mobile menu toggle
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const navLinks = document.getElementById('navLinks');
    
    mobileMenuBtn.addEventListener('click', () => {
        const isExpanded = mobileMenuBtn.getAttribute('aria-expanded') === 'true';
        mobileMenuBtn.setAttribute('aria-expanded', !isExpanded);
        navLinks.classList.toggle('active');
        mobileMenuBtn.innerHTML = isExpanded 
            ? '<i class="fas fa-bars" aria-hidden="true"></i>' 
            : '<i class="fas fa-times" aria-hidden="true"></i>';
    });
    
    // Close mobile menu on link click
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            navLinks.classList.remove('active');
            mobileMenuBtn.setAttribute('aria-expanded', 'false');
            mobileMenuBtn.innerHTML = '<i class="fas fa-bars" aria-hidden="true"></i>';
        });
    });
    
    // Navbar scroll effect
    window.addEventListener('scroll', debounce(handleNavScroll, 100));
}

function updateNavigation(pageName) {
    // Remove active class from all nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        link.setAttribute('aria-current', 'false');
    });
    
    // Add active class to current page link
    const currentLink = document.querySelector(`.nav-link[onclick*="${pageName}"]`);
    if (currentLink) {
        currentLink.classList.add('active');
        currentLink.setAttribute('aria-current', 'page');
    }
}

// Page Loading Functions
async function loadHomePage() {
    try {
        // Try to load from API first
        const response = await fetch('/content/home.json');
        if (response.ok) {
            const data = await response.json();
            return generateHomePage(data);
        }
    } catch (error) {
        console.log('Loading static home page');
    }
    
    // Fallback to static content
    return `
        <!-- Home page will be dynamically generated -->
        <div id="home-page" class="page active">
            <!-- Content will be loaded here -->
        </div>
    `;
}

async function loadBlogsPage(page = 1) {
    try {
        const response = await fetch('/content/blogs.json');
        if (response.ok) {
            const blogs = await response.json();
            return generateBlogsPage(blogs, page);
        }
    } catch (error) {
        console.log('Loading static blogs page');
    }
    
    return `
        <div id="insights-page" class="page active">
            <!-- Blog content will be loaded here -->
        </div>
    `;
}

// Utility Functions
function showLoading() {
    const spinner = document.getElementById('loadingSpinner');
    if (spinner) spinner.style.display = 'block';
}

function hideLoading() {
    const spinner = document.getElementById('loadingSpinner');
    if (spinner) spinner.style.display = 'none';
}

function showError(message) {
    // Implement error toast/notification
    console.error(message);
}

function updateURL(pageName) {
    const title = `${pageName.charAt(0).toUpperCase() + pageName.slice(1)} | ${CONFIG.siteName}`;
    const url = pageName === 'home' ? '/' : `/${pageName}`;
    
    window.history.pushState({ page: pageName }, title, url);
    document.title = title;
}

function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function handleNavScroll() {
    const nav = document.getElementById('mainNav');
    if (window.scrollY > 100) {
        nav.style.padding = '0.5rem 0';
        nav.style.background = 'rgba(10, 25, 49, 0.98)';
    } else {
        nav.style.padding = '1.5rem 0';
        nav.style.background = 'rgba(10, 25, 49, 0.95)';
    }
}

// Analytics
function initAnalytics() {
    // Initialize Google Analytics or other tracking
    window.dataLayer = window.dataLayer || [];
}

function trackPageView(pageName) {
    if (window.gtag) {
        window.gtag('event', 'page_view', {
            page_title: pageName,
            page_location: window.location.href
        });
    }
}

// Debounce utility
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Handle browser back/forward
window.addEventListener('popstate', (event) => {
    if (event.state && event.state.page) {
        loadPage(event.state.page);
    }
});

// Export for use in other modules
window.ArcjetApp = {
    loadPage,
    initWebsite
};