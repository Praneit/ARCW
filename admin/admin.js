// Admin Panel JavaScript
class AdminPanel {
    constructor() {
        this.blogs = [];
        this.currentBlog = null;
        this.currentView = 'dashboard';
        this.autoSaveInterval = null;
        this.init();
    }

    async init() {
        // Check authentication
        if (!this.checkAuth()) {
            window.location.href = '/admin/login.html';
            return;
        }

        // Load data
        await this.loadBlogs();
        
        // Setup UI
        this.setupUI();
        this.setupEventListeners();
        
        // Load initial view
        this.loadView(this.currentView);
        
        // Start auto-save if enabled
        this.setupAutoSave();
    }

    checkAuth() {
        // Simple authentication check
        // In production, implement proper authentication
        const token = localStorage.getItem('admin_token');
        const expiry = localStorage.getItem('token_expiry');
        
        if (!token || !expiry) return false;
        
        if (new Date() > new Date(expiry)) {
            localStorage.removeItem('admin_token');
            localStorage.removeItem('token_expiry');
            return false;
        }
        
        return true;
    }

    async loadBlogs() {
        try {
            const response = await fetch('/content/blogs/data.json');
            if (response.ok) {
                const data = await response.json();
                this.blogs = data.blogs || [];
            } else {
                // Load from localStorage as fallback
                const stored = localStorage.getItem('admin_blogs');
                if (stored) {
                    this.blogs = JSON.parse(stored);
                }
            }
        } catch (error) {
            console.error('Error loading blogs:', error);
            const stored = localStorage.getItem('admin_blogs');
            if (stored) {
                this.blogs = JSON.parse(stored);
            }
        }
    }

    setupUI() {
        // Update stats
        this.updateStats();
        
        // Set up tabs
        this.setupTabs();
        
        // Set up rich text editor (simplified version)
        this.setupEditor();
    }

    setupEventListeners() {
        // Navigation
        document.querySelectorAll('[data-view]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const view = e.target.dataset.view;
                this.loadView(view);
            });
        });

        // Blog actions
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('edit-blog')) {
                const blogId = e.target.dataset.blogId;
                this.editBlog(blogId);
            } else if (e.target.classList.contains('delete-blog')) {
                const blogId = e.target.dataset.blogId;
                this.deleteBlog(blogId);
            } else if (e.target.classList.contains('toggle-publish')) {
                const blogId = e.target.dataset.blogId;
                this.togglePublish(blogId);
            } else if (e.target.classList.contains('preview-blog')) {
                const blogId = e.target.dataset.blogId;
                this.previewBlog(blogId);
            }
        });

        // Form submission
        const blogForm = document.getElementById('blogForm');
        if (blogForm) {
            blogForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveBlog();
            });
        }

        // Search
        const searchInput = document.getElementById('blogSearch');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchBlogs(e.target.value);
            });
        }

        // Export/Import
        document.getElementById('exportBtn')?.addEventListener('click', () => this.exportBlogs());
        document.getElementById('importBtn')?.addEventListener('click', () => {
            document.getElementById('importFile').click();
        });
        document.getElementById('importFile')?.addEventListener('change', (e) => {
            this.importBlogs(e.target.files[0]);
        });

        // Logout
        document.getElementById('logoutBtn')?.addEventListener('click', () => {
            this.logout();
        });

        // Auto-slug generation
        const titleInput = document.getElementById('blogTitle');
        if (titleInput) {
            titleInput.addEventListener('input', (e) => {
                if (document.getElementById('autoSlug')?.checked) {
                    const slug = this.generateSlug(e.target.value);
                    document.getElementById('blogSlug').value = slug;
                }
            });
        }

        // Status change shows schedule field
        const statusSelect = document.getElementById('blogStatus');
        if (statusSelect) {
            statusSelect.addEventListener('change', (e) => {
                const scheduleField = document.getElementById('scheduleField');
                if (scheduleField) {
                    scheduleField.style.display = e.target.value === 'scheduled' ? 'block' : 'none';
                }
            });
        }
    }

    setupEditor() {
        // Simple markdown editor setup
        const contentTextarea = document.getElementById('blogContent');
        if (contentTextarea) {
            // Add toolbar
            const toolbar = this.createEditorToolbar(contentTextarea);
            contentTextarea.parentNode.insertBefore(toolbar, contentTextarea);
        }
    }

    createEditorToolbar(textarea) {
        const toolbar = document.createElement('div');
        toolbar.className = 'editor-toolbar';
        toolbar.innerHTML = `
            <button type="button" data-action="bold" title="Bold"><b>B</b></button>
            <button type="button" data-action="italic" title="Italic"><i>I</i></button>
            <button type="button" data-action="heading" title="Heading">H</button>
            <button type="button" data-action="link" title="Link">🔗</button>
            <button type="button" data-action="list" title="List">•</button>
            <button type="button" data-action="image" title="Image">🖼️</button>
            <button type="button" data-action="preview" title="Preview">👁️</button>
        `;

        // Add toolbar button handlers
        toolbar.addEventListener('click', (e) => {
            if (e.target.tagName === 'BUTTON') {
                const action = e.target.dataset.action;
                this.handleEditorAction(action, textarea);
            }
        });

        return toolbar;
    }

    handleEditorAction(action, textarea) {
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = textarea.value.substring(start, end);
        let newText = '';

        switch (action) {
            case 'bold':
                newText = `**${selectedText}**`;
                break;
            case 'italic':
                newText = `*${selectedText}*`;
                break;
            case 'heading':
                newText = `## ${selectedText}`;
                break;
            case 'link':
                const url = prompt('Enter URL:');
                if (url) {
                    newText = `[${selectedText}](${url})`;
                } else {
                    return;
                }
                break;
            case 'list':
                newText = `- ${selectedText}`;
                break;
            case 'image':
                const imageUrl = prompt('Enter image URL:');
                if (imageUrl) {
                    const altText = prompt('Enter alt text:');
                    newText = `![${altText}](${imageUrl})`;
                } else {
                    return;
                }
                break;
            case 'preview':
                this.previewMarkdown(textarea.value);
                return;
        }

        // Replace selected text
        textarea.value = textarea.value.substring(0, start) + 
                         newText + 
                         textarea.value.substring(end);
        
        // Update textarea selection
        textarea.selectionStart = start + newText.length;
        textarea.selectionEnd = start + newText.length;
        textarea.focus();
    }

    previewMarkdown(content) {
        // Simple markdown preview
        const preview = document.createElement('div');
        preview.className = 'markdown-preview';
        preview.innerHTML = this.renderMarkdown(content);
        
        // Show in modal
        this.showModal('Preview', preview.outerHTML);
    }

    renderMarkdown(text) {
        // Basic markdown rendering
        return text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/## (.*?)(\n|$)/g, '<h2>$1</h2>')
            .replace(/### (.*?)(\n|$)/g, '<h3>$1</h3>')
            .replace(/!\[(.*?)\]\((.*?)\)/g, '<img src="$2" alt="$1">')
            .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2">$1</a>')
            .replace(/- (.*?)(\n|$)/g, '<li>$1</li>')
            .replace(/\n/g, '<br>');
    }

    loadView(view) {
        this.currentView = view;
        
        // Hide all views
        document.querySelectorAll('.admin-view').forEach(v => {
            v.style.display = 'none';
        });
        
        // Show current view
        const viewElement = document.getElementById(`${view}View`);
        if (viewElement) {
            viewElement.style.display = 'block';
        }
        
        // Update active nav
        document.querySelectorAll('[data-view]').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.view === view) {
                btn.classList.add('active');
            }
        });
        
        // Load view-specific content
        switch(view) {
            case 'dashboard':
                this.loadDashboard();
                break;
            case 'blogs':
                this.loadBlogList();
                break;
            case 'new':
                this.newBlog();
                break;
            case 'settings':
                this.loadSettings();
                break;
        }
    }

    loadDashboard() {
        this.updateStats();
        this.loadRecentActivity();
        this.loadAnalytics();
    }

    updateStats() {
        const total = this.blogs.length;
        const published = this.blogs.filter(b => b.status === 'published').length;
        const drafts = this.blogs.filter(b => b.status === 'draft').length;
        const scheduled = this.blogs.filter(b => b.status === 'scheduled').length;

        document.getElementById('totalBlogs').textContent = total;
        document.getElementById('publishedBlogs').textContent = published;
        document.getElementById('draftBlogs').textContent = drafts;
        document.getElementById('scheduledBlogs').textContent = scheduled;
    }

    loadRecentActivity() {
        const container = document.getElementById('recentActivity');
        if (!container) return;

        const recent = [...this.blogs]
            .sort((a, b) => new Date(b.updatedAt || b.date) - new Date(a.updatedAt || a.date))
            .slice(0, 5);

        container.innerHTML = recent.map(blog => `
            <div class="activity-item">
                <div class="activity-icon ${blog.status}">
                    <i class="fas fa-${blog.status === 'published' ? 'check-circle' : 'edit'}"></i>
                </div>
                <div class="activity-content">
                    <div class="activity-title">${blog.title}</div>
                    <div class="activity-meta">
                        ${this.formatDate(blog.updatedAt || blog.date)} • 
                        ${blog.status}
                    </div>
                </div>
                <div class="activity-actions">
                    <button class="btn-sm edit-blog" data-blog-id="${blog.id}">
                        <i class="fas fa-edit"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    loadAnalytics() {
        // Simple analytics - in production, connect to Google Analytics
        const container = document.getElementById('analytics');
        if (!container) return;

        const totalViews = this.blogs.reduce((sum, blog) => sum + (blog.views || 0), 0);
        const avgReadTime = this.blogs.reduce((sum, blog) => sum + (blog.readTime || 0), 0) / this.blogs.length;

        container.innerHTML = `
            <div class="analytics-grid">
                <div class="analytics-card">
                    <div class="analytics-value">${totalViews}</div>
                    <div class="analytics-label">Total Views</div>
                </div>
                <div class="analytics-card">
                    <div class="analytics-value">${avgReadTime.toFixed(1)}</div>
                    <div class="analytics-label">Avg. Read Time (min)</div>
                </div>
                <div class="analytics-card">
                    <div class="analytics-value">${this.blogs.length}</div>
                    <div class="analytics-label">Blogs This Month</div>
                </div>
            </div>
        `;
    }

    loadBlogList(filter = 'all') {
        const container = document.getElementById('blogList');
        if (!container) return;

        let filtered = this.blogs;
        if (filter !== 'all') {
            filtered = this.blogs.filter(blog => blog.status === filter);
        }

        container.innerHTML = filtered.map(blog => `
            <div class="blog-list-item">
                <div class="blog-item-preview">
                    <img src="${blog.image}" alt="${blog.title}" class="blog-item-image">
                    <div class="blog-item-status ${blog.status}">${blog.status}</div>
                </div>
                <div class="blog-item-content">
                    <h4 class="blog-item-title">${blog.title}</h4>
                    <div class="blog-item-meta">
                        <span><i class="far fa-calendar"></i> ${this.formatDate(blog.date)}</span>
                        <span><i class="far fa-clock"></i> ${blog.readTime || 5} min read</span>
                        <span><i class="far fa-eye"></i> ${blog.views || 0} views</span>
                    </div>
                    <p class="blog-item-excerpt">${blog.excerpt}</p>
                    <div class="blog-item-topics">
                        ${(blog.topics || []).map(topic => `
                            <span class="topic-tag">${topic}</span>
                        `).join('')}
                    </div>
                </div>
                <div class="blog-item-actions">
                    <button class="btn-sm btn-primary preview-blog" data-blog-id="${blog.id}" title="Preview">
                        <i class="far fa-eye"></i>
                    </button>
                    <button class="btn-sm btn-secondary edit-blog" data-blog-id="${blog.id}" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-sm ${blog.status === 'published' ? 'btn-warning' : 'btn-success'} toggle-publish" 
                            data-blog-id="${blog.id}" title="${blog.status === 'published' ? 'Unpublish' : 'Publish'}">
                        <i class="fas fa-${blog.status === 'published' ? 'times' : 'check'}"></i>
                    </button>
                    <button class="btn-sm btn-danger delete-blog" data-blog-id="${blog.id}" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('') || '<p class="no-blogs">No blogs found.</p>';
    }

    newBlog() {
        this.currentBlog = null;
        const form = document.getElementById('blogForm');
        if (form) {
            form.reset();
            form.dataset.blogId = '';
            document.getElementById('blogStatus').value = 'draft';
            document.getElementById('scheduleField').style.display = 'none';
        }
    }

    editBlog(blogId) {
        const blog = this.blogs.find(b => b.id === blogId);
        if (!blog) return;

        this.currentBlog = blog;
        
        // Load into form
        const form = document.getElementById('blogForm');
        if (form) {
            form.dataset.blogId = blogId;
            document.getElementById('blogTitle').value = blog.title;
            document.getElementById('blogSlug').value = blog.slug || '';
            document.getElementById('blogExcerpt').value = blog.excerpt;
            document.getElementById('blogContent').value = blog.content || '';
            document.getElementById('blogImage').value = blog.image || '';
            document.getElementById('blogTopics').value = (blog.topics || []).join(', ');
            document.getElementById('blogStatus').value = blog.status;
            document.getElementById('blogReadTime').value = blog.readTime || 5;
            
            if (blog.scheduledDate) {
                document.getElementById('blogScheduledDate').value = blog.scheduledDate;
                document.getElementById('scheduleField').style.display = 'block';
            }
            
            this.loadView('new');
        }
    }

    async saveBlog() {
        const form = document.getElementById('blogForm');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const blogData = {
            id: this.currentBlog?.id || this.generateId(),
            title: document.getElementById('blogTitle').value,
            slug: document.getElementById('blogSlug').value || this.generateSlug(document.getElementById('blogTitle').value),
            excerpt: document.getElementById('blogExcerpt').value,
            content: document.getElementById('blogContent').value,
            image: document.getElementById('blogImage').value || 'https://images.unsplash.com/photo-1551135049-8a33b2fb2f5f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            topics: document.getElementById('blogTopics').value
                .split(',')
                .map(t => t.trim())
                .filter(t => t),
            status: document.getElementById('blogStatus').value,
            readTime: parseInt(document.getElementById('blogReadTime').value) || 5,
            date: new Date().toISOString().split('T')[0],
            updatedAt: new Date().toISOString(),
            author: 'Arcjet Research Team'
        };

        if (blogData.status === 'scheduled') {
            blogData.scheduledDate = document.getElementById('blogScheduledDate').value;
        }

        // Update or add blog
        if (this.currentBlog) {
            const index = this.blogs.findIndex(b => b.id === this.currentBlog.id);
            if (index !== -1) {
                this.blogs[index] = { ...this.blogs[index], ...blogData };
            }
        } else {
            this.blogs.push(blogData);
        }

        // Save to localStorage and server
        await this.saveData();
        
        // Update UI
        this.updateStats();
        this.loadRecentActivity();
        
        // Show success message
        this.showNotification('Blog saved successfully!', 'success');
        
        // Return to blogs list
        this.loadView('blogs');
    }

    async deleteBlog(blogId) {
        if (!confirm('Are you sure you want to delete this blog?')) return;

        this.blogs = this.blogs.filter(b => b.id !== blogId);
        await this.saveData();
        
        this.updateStats();
        this.loadRecentActivity();
        this.loadBlogList();
        
        this.showNotification('Blog deleted successfully!', 'success');
    }

    async togglePublish(blogId) {
        const blog = this.blogs.find(b => b.id === blogId);
        if (!blog) return;

        blog.status = blog.status === 'published' ? 'draft' : 'published';
        blog.updatedAt = new Date().toISOString();
        
        await this.saveData();
        this.loadBlogList();
        
        this.showNotification(`Blog ${blog.status === 'published' ? 'published' : 'unpublished'}!`, 'success');
    }

    async previewBlog(blogId) {
        const blog = this.blogs.find(b => b.id === blogId);
        if (!blog) return;

        const previewWindow = window.open('', '_blank');
        previewWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Preview: ${blog.title}</title>
                <style>
                    body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 2rem; }
                    h1 { color: #0A1931; }
                    .meta { color: #666; margin-bottom: 2rem; }
                    img { max-width: 100%; height: auto; }
                </style>
            </head>
            <body>
                <h1>${blog.title}</h1>
                <div class="meta">
                    ${this.formatDate(blog.date)} • ${blog.readTime} min read
                </div>
                <img src="${blog.image}" alt="${blog.title}">
                <div>${this.renderMarkdown(blog.content || blog.excerpt)}</div>
            </body>
            </html>
        `);
    }

    async saveData() {
        // Save to localStorage
        localStorage.setItem('admin_blogs', JSON.stringify(this.blogs));
        
        // Try to save to server
        try {
            const data = {
                blogs: this.blogs,
                lastUpdated: new Date().toISOString()
            };
            
            // In production, send to your API
            console.log('Saving data:', data);
            
            // Example: Save to GitHub via API
            // await this.saveToGitHub(data);
            
        } catch (error) {
            console.error('Error saving data:', error);
        }
    }

    searchBlogs(query) {
        const container = document.getElementById('blogList');
        if (!container) return;

        if (!query.trim()) {
            this.loadBlogList();
            return;
        }

        const filtered = this.blogs.filter(blog => 
            blog.title.toLowerCase().includes(query.toLowerCase()) ||
            blog.excerpt.toLowerCase().includes(query.toLowerCase()) ||
            (blog.topics || []).some(topic => 
                topic.toLowerCase().includes(query.toLowerCase())
            )
        );

        // Update UI with filtered results
        this.loadBlogListWithData(filtered);
    }

    loadBlogListWithData(blogs) {
        const container = document.getElementById('blogList');
        if (!container) return;

        // Similar to loadBlogList but with custom data
        container.innerHTML = blogs.map(blog => `
            <div class="blog-list-item">
                <!-- Same HTML structure as loadBlogList -->
            </div>
        `).join('') || '<p class="no-blogs">No blogs match your search.</p>';
    }

    async exportBlogs() {
        const data = {
            blogs: this.blogs,
            exportedAt: new Date().toISOString(),
            version: '1.0'
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `arcjet-blogs-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    async importBlogs(file) {
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                if (Array.isArray(data.blogs) || Array.isArray(data)) {
                    const importedBlogs = Array.isArray(data.blogs) ? data.blogs : data;
                    
                    // Add imported blogs with new IDs
                    importedBlogs.forEach(blog => {
                        blog.id = this.generateId();
                        blog.imported = true;
                        blog.updatedAt = new Date().toISOString();
                    });
                    
                    this.blogs = [...this.blogs, ...importedBlogs];
                    await this.saveData();
                    
                    this.updateStats();
                    this.loadRecentActivity();
                    this.loadBlogList();
                    
                    this.showNotification(`Successfully imported ${importedBlogs.length} blogs!`, 'success');
                } else {
                    throw new Error('Invalid blog data format');
                }
            } catch (error) {
                this.showNotification('Error importing blogs: ' + error.message, 'error');
            }
        };
        
        reader.readAsText(file);
    }

    logout() {
        if (confirm('Are you sure you want to logout?')) {
            localStorage.removeItem('admin_token');
            localStorage.removeItem('token_expiry');
            window.location.href = '/admin/login.html';
        }
    }

    setupAutoSave() {
        // Auto-save draft every 30 seconds
        this.autoSaveInterval = setInterval(() => {
            if (this.currentBlog || document.getElementById('blogTitle')?.value) {
                this.saveDraft();
            }
        }, 30000);
    }

    saveDraft() {
        const title = document.getElementById('blogTitle')?.value;
        const content = document.getElementById('blogContent')?.value;
        
        if (title || content) {
            const draft = {
                title,
                content,
                lastSaved: new Date().toISOString()
            };
            
            localStorage.setItem('blog_draft', JSON.stringify(draft));
        }
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    generateSlug(text) {
        return text
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        // Add to page
        document.body.appendChild(notification);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.classList.add('fade-out');
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    showModal(title, content) {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>${title}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">${content}</div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Close button
        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });
        
        // Close on background click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    setupTabs() {
        const tabButtons = document.querySelectorAll('.tab-button');
        tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                const tabId = button.dataset.tab;
                
                // Update active tab
                tabButtons.forEach(b => b.classList.remove('active'));
                button.classList.add('active');
                
                // Show tab content
                document.querySelectorAll('.tab-content').forEach(content => {
                    content.style.display = 'none';
                });
                document.getElementById(`${tabId}Tab`).style.display = 'block';
            });
        });
    }

    loadSettings() {
        // Load saved settings
        const settings = JSON.parse(localStorage.getItem('admin_settings') || '{}');
        
        // Apply settings to form
        Object.keys(settings).forEach(key => {
            const element = document.getElementById(key);
            if (element) {
                if (element.type === 'checkbox') {
                    element.checked = settings[key];
                } else {
                    element.value = settings[key];
                }
            }
        });
    }

    saveSettings() {
        const settings = {
            autoSlug: document.getElementById('autoSlug')?.checked || false,
            autoSave: document.getElementById('autoSave')?.checked || false,
            // Add more settings as needed
        };
        
        localStorage.setItem('admin_settings', JSON.stringify(settings));
        this.showNotification('Settings saved successfully!', 'success');
    }
}

// Initialize admin panel when page loads
document.addEventListener('DOMContentLoaded', () => {
    window.adminPanel = new AdminPanel();
});

// CSS for admin panel (add to admin.css or inline)
const adminStyles = `
/* Admin Panel Styles */
.admin-panel {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.notification {
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 1rem 1.5rem;
    background: #0A1931;
    color: white;
    border-radius: 4px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    z-index: 10000;
    animation: slideIn 0.3s ease;
}

.notification-success {
    background: #28a745;
}

.notification-error {
    background: #dc3545;
}

@keyframes slideIn {
    from {
        transform: translateX(100%);
        opacity: 0;
    }
    to {
        transform: translateX(0);
        opacity: 1;
    }
}

.fade-out {
    opacity: 0;
    transition: opacity 0.3s;
}

/* Modal Styles */
.modal {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0,0,0,0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10000;
}

.modal-content {
    background: white;
    border-radius: 8px;
    max-width: 800px;
    width: 90%;
    max-height: 80vh;
    overflow-y: auto;
}

.modal-header {
    padding: 1.5rem;
    border-bottom: 1px solid #eee;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.modal-close {
    background: none;
    border: none;
    font-size: 1.5rem;
    cursor: pointer;
    color: #666;
}

.modal-body {
    padding: 1.5rem;
}

/* Editor Toolbar */
.editor-toolbar {
    display: flex;
    gap: 0.5rem;
    padding: 0.5rem;
    background: #f5f5f5;
    border: 1px solid #ddd;
    border-bottom: none;
    border-radius: 4px 4px 0 0;
}

.editor-toolbar button {
    padding: 0.5rem;
    background: white;
    border: 1px solid #ddd;
    border-radius: 3px;
    cursor: pointer;
    min-width: 36px;
}

.editor-toolbar button:hover {
    background: #f0f0f0;
}

/* Blog List Item */
.blog-list-item {
    display: flex;
    gap: 1rem;
    padding: 1.5rem;
    border: 1px solid #eee;
    border-radius: 8px;
    margin-bottom: 1rem;
    align-items: center;
}

.blog-item-preview {
    position: relative;
    width: 150px;
    height: 100px;
    flex-shrink: 0;
}

.blog-item-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 4px;
}

.blog-item-status {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    padding: 0.25rem 0.5rem;
    border-radius: 3px;
    font-size: 0.75rem;
    font-weight: 500;
}

.blog-item-status.published {
    background: #28a745;
    color: white;
}

.blog-item-status.draft {
    background: #ffc107;
    color: #212529;
}

.blog-item-content {
    flex: 1;
}

.blog-item-title {
    margin: 0 0 0.5rem 0;
    color: #0A1931;
}

.blog-item-meta {
    display: flex;
    gap: 1rem;
    color: #666;
    font-size: 0.875rem;
    margin-bottom: 0.5rem;
}

.blog-item-excerpt {
    color: #666;
    margin: 0 0 0.5rem 0;
    font-size: 0.875rem;
    line-height: 1.4;
}

.blog-item-topics {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
}

.topic-tag {
    padding: 0.25rem 0.5rem;
    background: #f0f0f0;
    border-radius: 3px;
    font-size: 0.75rem;
    color: #666;
}

.blog-item-actions {
    display: flex;
    gap: 0.5rem;
}

/* Activity Item */
.activity-item {
    display: flex;
    gap: 1rem;
    padding: 1rem;
    border: 1px solid #eee;
    border-radius: 8px;
    margin-bottom: 1rem;
    align-items: center;
}

.activity-icon {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.activity-icon.published {
    background: #28a74520;
    color: #28a745;
}

.activity-icon.draft {
    background: #ffc10720;
    color: #ffc107;
}

.activity-content {
    flex: 1;
}

.activity-title {
    font-weight: 500;
    margin-bottom: 0.25rem;
}

.activity-meta {
    color: #666;
    font-size: 0.875rem;
}

.activity-actions {
    flex-shrink: 0;
}

/* Analytics */
.analytics-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 1rem;
    margin: 2rem 0;
}

.analytics-card {
    padding: 1.5rem;
    background: white;
    border: 1px solid #eee;
    border-radius: 8px;
    text-align: center;
}

.analytics-value {
    font-size: 2rem;
    font-weight: bold;
    color: #0A1931;
    margin-bottom: 0.5rem;
}

.analytics-label {
    color: #666;
    font-size: 0.875rem;
}

/* Buttons */
.btn-sm {
    padding: 0.375rem 0.75rem;
    font-size: 0.875rem;
    border-radius: 4px;
    border: none;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
}

.btn-primary {
    background: #D4AF37;
    color: #0A1931;
}

.btn-secondary {
    background: #0A1931;
    color: white;
}

.btn-success {
    background: #28a745;
    color: white;
}

.btn-warning {
    background: #ffc107;
    color: #212529;
}

.btn-danger {
    background: #dc3545;
    color: white;
}

.no-blogs {
    text-align: center;
    padding: 3rem;
    color: #666;
    font-style: italic;
}
`;

// Add styles to document
const styleSheet = document.createElement('style');
styleSheet.textContent = adminStyles;
document.head.appendChild(styleSheet);