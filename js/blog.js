// Blog Management System
class BlogSystem {
    constructor() {
        this.blogs = [];
        this.currentPage = 1;
        this.blogsPerPage = 6;
        this.currentCategory = 'all';
        this.searchQuery = '';
        this.init();
    }

    async init() {
        await this.loadBlogs();
        this.setupEventListeners();
        this.renderBlogs();
    }

    async loadBlogs() {
        try {
            // Try to load from API/local storage
            const response = await fetch('/content/blogs/data.json');
            if (response.ok) {
                this.blogs = await response.json();
            } else {
                // Fallback to localStorage
                const storedBlogs = localStorage.getItem('arcjet_blogs');
                if (storedBlogs) {
                    this.blogs = JSON.parse(storedBlogs);
                } else {
                    // Load sample blogs
                    await this.loadSampleBlogs();
                }
            }
            
            // Sort blogs by date (newest first)
            this.blogs.sort((a, b) => new Date(b.date) - new Date(a.date));
            
        } catch (error) {
            console.error('Error loading blogs:', error);
            await this.loadSampleBlogs();
        }
    }

    async loadSampleBlogs() {
        // Load sample blog data
        const sampleBlogs = [
            {
                id: 'blog-001',
                title: 'US Election 2025: Portfolio Balancing for Policy Shifts',
                slug: 'us-election-2025-portfolio-balancing',
                excerpt: 'Analyzing potential market impacts of the 2025 US Presidential election and restructuring portfolios for tax policy changes, infrastructure spending, and regulatory shifts across sectors.',
                content: '# US Election 2025: Portfolio Balancing\n\nFull content here...',
                image: 'https://images.unsplash.com/photo-1551135049-8a33b2fb2f5f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
                date: '2025-01-15',
                topics: ['US Elections', 'Portfolio Strategy'],
                readTime: 8,
                status: 'published',
                author: 'Arcjet Research Team'
            },
            // Add more sample blogs...
        ];
        
        this.blogs = sampleBlogs;
        localStorage.setItem('arcjet_blogs', JSON.stringify(sampleBlogs));
    }

    setupEventListeners() {
        // Search functionality
        const searchForm = document.getElementById('blogSearchForm');
        if (searchForm) {
            searchForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.searchQuery = document.getElementById('blogSearchInput').value;
                this.currentPage = 1;
                this.renderBlogs();
            });
        }

        // Category filtering
        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.currentCategory = btn.dataset.category;
                this.currentPage = 1;
                this.renderBlogs();
                
                // Update active state
                document.querySelectorAll('.category-btn').forEach(b => {
                    b.classList.toggle('active', b === btn);
                });
            });
        });

        // Pagination
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('page-btn')) {
                const page = parseInt(e.target.dataset.page);
                if (page) {
                    this.currentPage = page;
                    this.renderBlogs();
                }
            }
        });

        // Newsletter subscription
        const newsletterForm = document.getElementById('newsletterForm');
        if (newsletterForm) {
            newsletterForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.subscribeNewsletter();
            });
        }
    }

    getFilteredBlogs() {
        let filtered = this.blogs.filter(blog => blog.status === 'published');

        // Apply category filter
        if (this.currentCategory !== 'all') {
            filtered = filtered.filter(blog => 
                blog.topics?.includes(this.currentCategory)
            );
        }

        // Apply search filter
        if (this.searchQuery) {
            const query = this.searchQuery.toLowerCase();
            filtered = filtered.filter(blog =>
                blog.title.toLowerCase().includes(query) ||
                blog.excerpt.toLowerCase().includes(query) ||
                blog.topics?.some(topic => topic.toLowerCase().includes(query))
            );
        }

        return filtered;
    }

    renderBlogs() {
        const container = document.getElementById('blogGrid');
        if (!container) return;

        const filteredBlogs = this.getFilteredBlogs();
        const startIndex = (this.currentPage - 1) * this.blogsPerPage;
        const endIndex = startIndex + this.blogsPerPage;
        const paginatedBlogs = filteredBlogs.slice(startIndex, endIndex);

        if (paginatedBlogs.length === 0) {
            container.innerHTML = this.renderNoBlogs();
            this.renderPagination(filteredBlogs.length);
            return;
        }

        // Show loading skeleton
        container.innerHTML = this.renderLoadingSkeleton();

        // Render blogs after a short delay for smooth transition
        setTimeout(() => {
            container.innerHTML = paginatedBlogs.map(blog => this.renderBlogCard(blog)).join('');
            this.renderPagination(filteredBlogs.length);
            
            // Add click handlers to blog cards
            this.setupBlogCardClickHandlers();
        }, 300);
    }

    renderBlogCard(blog) {
        const formattedDate = this.formatDate(blog.date);
        const topics = blog.topics?.slice(0, 3) || [];
        
        return `
            <article class="blog-card" data-blog-id="${blog.id}">
                <div class="blog-image-container">
                    <img src="${blog.image}" alt="${blog.title}" class="blog-image" loading="lazy">
                    <div class="blog-date-badge">${formattedDate}</div>
                </div>
                
                <div class="blog-content">
                    <div class="blog-meta">
                        ${topics.map(topic => `
                            <span class="blog-topic">${topic}</span>
                        `).join('')}
                        <span class="blog-reading-time">
                            <i class="far fa-clock"></i> ${blog.readTime || 5} min read
                        </span>
                    </div>
                    
                    <h3 class="blog-title">
                        <a href="/blog/${blog.slug}" data-blog-slug="${blog.slug}">${blog.title}</a>
                    </h3>
                    
                    <p class="blog-excerpt">${blog.excerpt}</p>
                    
                    <div class="blog-footer">
                        <div class="blog-author">
                            <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(blog.author)}&background=D4AF37&color=0A1931" 
                                 alt="${blog.author}" class="author-avatar">
                            <span>${blog.author}</span>
                        </div>
                        <a href="/blog/${blog.slug}" class="blog-read-more" data-blog-slug="${blog.slug}">
                            Read More <i class="fas fa-arrow-right"></i>
                        </a>
                    </div>
                </div>
            </article>
        `;
    }

    renderNoBlogs() {
        return `
            <div class="no-blogs">
                <div class="no-blogs-icon">
                    <i class="far fa-newspaper"></i>
                </div>
                <h3>No Blogs Found</h3>
                <p>${this.searchQuery ? 'Try a different search term' : 'Check back soon for new insights'}</p>
                ${this.searchQuery ? `
                    <button class="btn-primary" onclick="blogSystem.clearSearch()">
                        Clear Search
                    </button>
                ` : ''}
            </div>
        `;
    }

    renderLoadingSkeleton() {
        return Array(3).fill(0).map(() => `
            <div class="blog-card-loading">
                <div class="loading-shimmer" style="height: 250px;"></div>
                <div style="padding: 2rem;">
                    <div class="loading-shimmer" style="height: 20px; width: 60%; margin-bottom: 1rem;"></div>
                    <div class="loading-shimmer" style="height: 60px; margin-bottom: 1rem;"></div>
                    <div class="loading-shimmer" style="height: 40px;"></div>
                </div>
            </div>
        `).join('');
    }

    renderPagination(totalBlogs) {
        const totalPages = Math.ceil(totalBlogs / this.blogsPerPage);
        const paginationContainer = document.getElementById('blogPagination');
        
        if (!paginationContainer || totalPages <= 1) {
            if (paginationContainer) paginationContainer.innerHTML = '';
            return;
        }

        let paginationHTML = '';
        
        // Previous button
        paginationHTML += `
            <button class="page-btn" data-page="${this.currentPage - 1}" 
                    ${this.currentPage === 1 ? 'disabled' : ''}>
                <i class="fas fa-chevron-left"></i>
            </button>
        `;

        // Page numbers
        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= this.currentPage - 1 && i <= this.currentPage + 1)) {
                paginationHTML += `
                    <button class="page-btn ${this.currentPage === i ? 'active' : ''}" 
                            data-page="${i}">${i}</button>
                `;
            } else if (i === this.currentPage - 2 || i === this.currentPage + 2) {
                paginationHTML += `<span class="page-dots">...</span>`;
            }
        }

        // Next button
        paginationHTML += `
            <button class="page-btn" data-page="${this.currentPage + 1}" 
                    ${this.currentPage === totalPages ? 'disabled' : ''}>
                <i class="fas fa-chevron-right"></i>
            </button>
        `;

        paginationContainer.innerHTML = paginationHTML;
    }

    setupBlogCardClickHandlers() {
        document.querySelectorAll('[data-blog-slug]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const slug = link.dataset.blogSlug;
                this.loadBlogPost(slug);
            });
        });
    }

    async loadBlogPost(slug) {
        showLoading();
        
        try {
            // Find the blog
            const blog = this.blogs.find(b => b.slug === slug);
            if (!blog) {
                throw new Error('Blog not found');
            }

            // Load blog content
            const content = await this.loadBlogContent(blog.id);
            
            // Render blog post
            this.renderBlogPost(blog, content);
            
            // Update URL
            window.history.pushState({ slug }, blog.title, `/blog/${slug}`);
            
            // Update page title
            document.title = `${blog.title} | Arcjet Wealth`;
            
            // Scroll to top
            window.scrollTo({ top: 0, behavior: 'smooth' });
            
            // Track view
            this.trackBlogView(blog.id);
            
        } catch (error) {
            console.error('Error loading blog post:', error);
            showError('Blog post not found');
        } finally {
            hideLoading();
        }
    }

    async loadBlogContent(blogId) {
        try {
            // Try to load from separate content file
            const response = await fetch(`/content/blogs/${blogId}.json`);
            if (response.ok) {
                const data = await response.json();
                return data.content || data;
            }
        } catch (error) {
            // Fallback to inline content
            const blog = this.blogs.find(b => b.id === blogId);
            return blog?.content || '';
        }
    }

    renderBlogPost(blog, content) {
        const pageContent = document.getElementById('page-content');
        const formattedDate = this.formatDate(blog.date);
        
        pageContent.innerHTML = `
            <div id="blog-post-page" class="page active">
                <section class="blog-hero" style="--blog-hero-bg: url('${blog.image}')">
                    <div class="container">
                        <div class="blog-hero-content">
                            <div class="boutique-badge">Market Insights</div>
                            <h1 class="blog-hero-title">${blog.title}</h1>
                            <p class="blog-hero-description">${blog.excerpt}</p>
                        </div>
                    </div>
                </section>
                
                <div class="container">
                    <article class="blog-post-container">
                        <header class="blog-post-header">
                            <div class="blog-post-meta">
                                <div class="blog-post-date">${formattedDate}</div>
                                <div class="blog-post-topics">
                                    ${(blog.topics || []).map(topic => `
                                        <span class="blog-topic">${topic}</span>
                                    `).join('')}
                                </div>
                            </div>
                            
                            <h1 class="blog-post-title">${blog.title}</h1>
                            <p class="blog-post-excerpt">${blog.excerpt}</p>
                        </header>
                        
                        <img src="${blog.image}" alt="${blog.title}" class="blog-post-featured-image">
                        
                        <div class="blog-post-content" id="blogContent">
                            ${content}
                        </div>
                        
                        <footer class="blog-post-footer">
                            <div class="blog-post-tags">
                                ${(blog.topics || []).map(topic => `
                                    <span class="blog-topic">${topic}</span>
                                `).join('')}
                            </div>
                            
                            <div class="blog-post-author">
                                <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(blog.author)}&size=80&background=D4AF37&color=0A1931" 
                                     alt="${blog.author}" class="author-avatar">
                                <div class="author-bio">
                                    <h4>${blog.author}</h4>
                                    <p>Senior Wealth Advisor at Arcjet Wealth LLP</p>
                                </div>
                            </div>
                        </footer>
                    </article>
                    
                    <!-- Newsletter -->
                    <div class="blog-newsletter">
                        <h3 class="newsletter-title">Stay Updated</h3>
                        <p class="newsletter-description">
                            Subscribe to our newsletter for weekly insights on wealth management, global markets, and portfolio strategies.
                        </p>
                        <form id="newsletterForm" class="newsletter-form">
                            <input type="email" class="newsletter-input" placeholder="Your email address" required>
                            <button type="submit" class="newsletter-btn">Subscribe</button>
                        </form>
                    </div>
                </div>
            </div>
        `;
        
        // Set up back button
        const backButton = document.createElement('button');
        backButton.className = 'btn-secondary';
        backButton.innerHTML = '<i class="fas fa-arrow-left"></i> Back to Insights';
        backButton.style.margin = '2rem auto';
        backButton.style.display = 'block';
        backButton.onclick = () => loadPage('insights');
        
        pageContent.querySelector('.blog-post-container').appendChild(backButton);
    }

    subscribeNewsletter() {
        const emailInput = document.querySelector('#newsletterForm input[type="email"]');
        const email = emailInput.value;
        
        if (!email) return;
        
        // In production, send to your backend
        console.log('Subscribing:', email);
        
        // Show success message
        alert('Thank you for subscribing to our newsletter!');
        emailInput.value = '';
    }

    trackBlogView(blogId) {
        // Track blog view in analytics
        if (window.gtag) {
            gtag('event', 'blog_view', {
                blog_id: blogId,
                page_title: document.title,
                page_location: window.location.href
            });
        }
    }

    clearSearch() {
        this.searchQuery = '';
        document.getElementById('blogSearchInput').value = '';
        this.currentPage = 1;
        this.renderBlogs();
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }
}

// Utility functions
function showLoading() {
    const spinner = document.getElementById('loadingSpinner');
    if (spinner) spinner.style.display = 'block';
}

function hideLoading() {
    const spinner = document.getElementById('loadingSpinner');
    if (spinner) spinner.style.display = 'none';
}

function showError(message) {
    // Implement error notification
    alert(message);
}

// Initialize blog system when on insights page
document.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname.includes('insights') || 
        window.location.pathname.includes('blog')) {
        window.blogSystem = new BlogSystem();
    }
});

// Export for use in main app
window.BlogSystem = BlogSystem;