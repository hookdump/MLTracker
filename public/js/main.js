/**
 * MLTracker Frontend JavaScript
 * Pure vanilla JS - no jQuery dependencies
 * Handles dashboard functionality, AJAX calls, auto-refresh, and UI interactions
 */

class MLTracker {
    constructor() {
        this.refreshInterval = null;
        this.countdownInterval = null;
        this.refreshTimer = 30; // seconds
        this.isRefreshing = false;
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.initializeComponents();
        this.setLastUpdated();
        this.checkConnectionStatus();
    }
    
    bindEvents() {
        // DOM Content Loaded
        document.addEventListener('DOMContentLoaded', () => {
            this.onDOMReady();
        });
        
        // Mobile menu toggle
        const mobileMenuToggle = document.getElementById('mobileMenuToggle');
        const mobileNav = document.getElementById('mobileNav');
        const mobileOverlay = document.getElementById('mobileOverlay');
        
        if (mobileMenuToggle && mobileNav) {
            mobileMenuToggle.addEventListener('click', () => this.toggleMobileMenu());
        }
        
        if (mobileOverlay) {
            mobileOverlay.addEventListener('click', () => this.closeMobileMenu());
        }
        
        // User dropdown menu
        const userMenuToggle = document.getElementById('userMenuToggle');
        const userDropdown = document.getElementById('userDropdown');
        
        if (userMenuToggle && userDropdown) {
            userMenuToggle.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleUserDropdown();
            });
            
            // Close dropdown when clicking outside
            document.addEventListener('click', () => {
                this.closeUserDropdown();
            });
        }
        
        // Filter buttons
        const filterButtons = document.querySelectorAll('.filter-btn');
        filterButtons.forEach(btn => {
            btn.addEventListener('click', (e) => this.handleFilterChange(e));
        });
        
        // Track buttons
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('track-btn') || e.target.closest('.track-btn')) {
                e.preventDefault();
                const btn = e.target.classList.contains('track-btn') ? e.target : e.target.closest('.track-btn');
                const shippingId = btn.dataset.shippingId;
                if (shippingId) {
                    this.trackPackage(shippingId);
                }
            }
        });
        
        // Refresh button
        const refreshOrder = document.getElementById('refreshOrder');
        if (refreshOrder) {
            refreshOrder.addEventListener('click', () => this.refreshOrderDetails());
        }
        
        // Mobile footer buttons
        const mobileRefreshBtn = document.getElementById('mobileRefreshBtn');
        if (mobileRefreshBtn) {
            mobileRefreshBtn.addEventListener('click', () => this.refreshOrders());
        }
        
        // Theme toggle
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => this.toggleTheme());
        }
        
        // Back to top
        const backToTop = document.getElementById('backToTop');
        if (backToTop) {
            backToTop.addEventListener('click', () => this.scrollToTop());
        }
        
        // Handle page visibility changes for auto-refresh
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.pauseAutoRefresh();
            } else {
                this.resumeAutoRefresh();
            }
        });
    }
    
    onDOMReady() {
        // Initialize dashboard if on dashboard page
        if (document.querySelector('.dashboard-container')) {
            this.initDashboard();
        }
        
        // Initialize order detail if on order page
        if (document.querySelector('.order-detail-container')) {
            this.initOrderDetail();
        }
        
        // Show back to top button on scroll
        window.addEventListener('scroll', () => this.handleScroll());
    }
    
    initializeComponents() {
        // Initialize tooltips, if any
        this.initTooltips();
        
        // Initialize lazy loading for images
        this.initLazyLoading();
        
        // Set up keyboard navigation
        this.initKeyboardNavigation();
    }
    
    // Dashboard functionality
    initDashboard() {
        this.startAutoRefresh();
        this.initOrderFiltering();
    }
    
    startAutoRefresh() {
        if (this.refreshInterval) return;
        
        this.startCountdown();
        this.refreshInterval = setInterval(() => {
            if (!this.isRefreshing) {
                this.refreshOrders();
            }
        }, this.refreshTimer * 1000);
    }
    
    pauseAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
        if (this.countdownInterval) {
            clearInterval(this.countdownInterval);
            this.countdownInterval = null;
        }
    }
    
    resumeAutoRefresh() {
        if (!this.refreshInterval) {
            this.startAutoRefresh();
        }
    }
    
    startCountdown() {
        const countdownElement = document.getElementById('countdown');
        if (!countdownElement) return;
        
        let timeLeft = this.refreshTimer;
        
        this.countdownInterval = setInterval(() => {
            timeLeft--;
            countdownElement.textContent = timeLeft;
            
            if (timeLeft <= 0) {
                timeLeft = this.refreshTimer;
            }
        }, 1000);
    }
    
    async refreshOrders() {
        if (this.isRefreshing) return;
        
        this.isRefreshing = true;
        this.showRefreshingState();
        
        try {
            const response = await fetch('/api/orders/refresh', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                credentials: 'same-origin'
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.success) {
                // Update orders display
                await this.updateOrdersDisplay(data.orders);
                this.showSuccessMessage('Orders refreshed successfully');
            } else {
                throw new Error(data.message || 'Failed to refresh orders');
            }
        } catch (error) {
            console.error('Error refreshing orders:', error);
            this.showErrorMessage('Failed to refresh orders. Please try again.');
        } finally {
            this.isRefreshing = false;
            this.hideRefreshingState();
            this.setLastUpdated();
        }
    }
    
    async updateOrdersDisplay(orders) {
        const ordersGrid = document.getElementById('ordersGrid');
        if (!ordersGrid) return;
        
        // Animate out current orders
        const currentCards = ordersGrid.querySelectorAll('.order-card');
        currentCards.forEach(card => {
            card.style.opacity = '0.5';
            card.style.transform = 'scale(0.95)';
        });
        
        // Wait for animation
        await this.delay(200);
        
        // Update content (this would typically be done by re-rendering the template)
        // For now, we'll just refresh the page or make a partial update
        if (orders && orders.length > 0) {
            // This is where you'd update individual order cards
            // For a full implementation, you'd need to rebuild the HTML structure
            window.location.reload(); // Simple solution for now
        }
    }
    
    showRefreshingState() {
        const loadingSpinner = document.getElementById('loadingSpinner');
        const refreshText = document.querySelector('.refresh-text');
        
        if (loadingSpinner && refreshText) {
            loadingSpinner.style.display = 'inline-block';
            refreshText.style.display = 'none';
        }
        
        // Disable refresh button if exists
        const refreshBtn = document.getElementById('mobileRefreshBtn');
        if (refreshBtn) {
            refreshBtn.disabled = true;
            refreshBtn.innerHTML = '<span class="refresh-icon">⏳</span>';
        }
    }
    
    hideRefreshingState() {
        const loadingSpinner = document.getElementById('loadingSpinner');
        const refreshText = document.querySelector('.refresh-text');
        
        if (loadingSpinner && refreshText) {
            loadingSpinner.style.display = 'none';
            refreshText.style.display = 'inline';
        }
        
        // Re-enable refresh button
        const refreshBtn = document.getElementById('mobileRefreshBtn');
        if (refreshBtn) {
            refreshBtn.disabled = false;
            refreshBtn.innerHTML = '<span class="refresh-icon">🔄</span>';
        }
    }
    
    // Order filtering
    initOrderFiltering() {
        this.currentFilter = 'all';
        this.applyFilter(this.currentFilter);
    }
    
    handleFilterChange(event) {
        const filterBtn = event.target;
        const filter = filterBtn.dataset.filter;
        
        // Update active state
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        filterBtn.classList.add('active');
        
        this.currentFilter = filter;
        this.applyFilter(filter);
    }
    
    applyFilter(filter) {
        const orderCards = document.querySelectorAll('.order-card');
        let visibleCount = 0;
        
        orderCards.forEach(card => {
            const orderStatus = card.dataset.status;
            let shouldShow = true;
            
            switch (filter) {
                case 'in_transit':
                    shouldShow = ['shipped', 'handling', 'in_transit'].includes(orderStatus);
                    break;
                case 'delivered':
                    shouldShow = orderStatus === 'delivered';
                    break;
                case 'pending':
                    shouldShow = ['pending', 'confirmed', 'paid'].includes(orderStatus);
                    break;
                case 'all':
                default:
                    shouldShow = true;
                    break;
            }
            
            if (shouldShow) {
                card.style.display = 'block';
                card.style.animation = 'fadeIn 0.3s ease';
                visibleCount++;
            } else {
                card.style.display = 'none';
            }
        });
        
        // Show empty state if no orders match filter
        this.toggleEmptyState(visibleCount === 0, filter);
    }
    
    toggleEmptyState(show, filter) {
        const ordersGrid = document.getElementById('ordersGrid');
        if (!ordersGrid) return;
        
        let emptyState = ordersGrid.querySelector('.filter-empty-state');
        
        if (show) {
            if (!emptyState) {
                emptyState = document.createElement('div');
                emptyState.className = 'filter-empty-state empty-state';
                emptyState.innerHTML = `
                    <div class="empty-icon">🔍</div>
                    <h3>No orders found</h3>
                    <p>No orders match the selected filter: ${filter}</p>
                `;
                ordersGrid.appendChild(emptyState);
            }
            emptyState.style.display = 'block';
        } else if (emptyState) {
            emptyState.style.display = 'none';
        }
    }
    
    // Order detail functionality
    initOrderDetail(orderId) {
        this.currentOrderId = orderId;
        // No auto-refresh for order details to avoid disrupting user reading
    }
    
    async refreshOrderDetails() {
        if (!this.currentOrderId || this.isRefreshing) return;
        
        this.isRefreshing = true;
        this.showLoadingOverlay('Refreshing order details...');
        
        try {
            const response = await fetch(`/api/orders/${this.currentOrderId}/refresh`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                credentials: 'same-origin'
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.success) {
                // Refresh the page to show updated order details
                window.location.reload();
            } else {
                throw new Error(data.message || 'Failed to refresh order details');
            }
        } catch (error) {
            console.error('Error refreshing order details:', error);
            this.showErrorMessage('Failed to refresh order details. Please try again.');
        } finally {
            this.isRefreshing = false;
            this.hideLoadingOverlay();
        }
    }
    
    async trackPackage(shippingId) {
        this.showLoadingOverlay('Loading tracking information...');
        
        try {
            const response = await fetch(`/api/tracking/${shippingId}`, {
                headers: {
                    'Accept': 'application/json'
                },
                credentials: 'same-origin'
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.success) {
                this.showTrackingModal(data.tracking);
            } else {
                throw new Error(data.message || 'Failed to get tracking information');
            }
        } catch (error) {
            console.error('Error tracking package:', error);
            this.showErrorMessage('Failed to load tracking information. Please try again.');
        } finally {
            this.hideLoadingOverlay();
        }
    }
    
    // UI Helper methods
    showLoadingOverlay(message = 'Loading...') {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) {
            const messageElement = overlay.querySelector('p');
            if (messageElement) {
                messageElement.textContent = message;
            }
            overlay.style.display = 'flex';
        }
    }
    
    hideLoadingOverlay() {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
    }
    
    showTrackingModal(trackingData) {
        // Create and show tracking modal
        const modal = this.createTrackingModal(trackingData);
        document.body.appendChild(modal);
        
        // Show modal
        requestAnimationFrame(() => {
            modal.classList.add('show');
        });
    }
    
    createTrackingModal(trackingData) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-dialog">
                <div class="modal-header">
                    <h3>Package Tracking</h3>
                    <button class="modal-close" aria-label="Close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="tracking-info">
                        <h4>Tracking ID: ${trackingData.id || 'N/A'}</h4>
                        <div class="tracking-status">${trackingData.status || 'Unknown'}</div>
                        ${this.formatTrackingEvents(trackingData.events || [])}
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary modal-close">Close</button>
                </div>
            </div>
        `;
        
        // Add event listeners
        const closeButtons = modal.querySelectorAll('.modal-close');
        closeButtons.forEach(btn => {
            btn.addEventListener('click', () => this.closeModal(modal));
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeModal(modal);
            }
        });
        
        return modal;
    }
    
    formatTrackingEvents(events) {
        if (!events || events.length === 0) {
            return '<p>No tracking events available.</p>';
        }
        
        return `
            <div class="tracking-events">
                ${events.map(event => `
                    <div class="tracking-event">
                        <div class="event-date">${this.formatDate(event.date)}</div>
                        <div class="event-description">${event.description}</div>
                        ${event.location ? `<div class="event-location">${event.location}</div>` : ''}
                    </div>
                `).join('')}
            </div>
        `;
    }
    
    closeModal(modal) {
        modal.classList.add('closing');
        setTimeout(() => {
            if (modal.parentNode) {
                modal.parentNode.removeChild(modal);
            }
        }, 300);
    }
    
    // Mobile menu
    toggleMobileMenu() {
        const mobileNav = document.getElementById('mobileNav');
        const mobileOverlay = document.getElementById('mobileOverlay');
        const toggle = document.getElementById('mobileMenuToggle');
        
        if (mobileNav && mobileOverlay) {
            const isOpen = mobileNav.classList.contains('show');
            
            if (isOpen) {
                this.closeMobileMenu();
            } else {
                mobileNav.classList.add('show');
                mobileOverlay.classList.add('show');
                toggle.setAttribute('aria-expanded', 'true');
                document.body.style.overflow = 'hidden';
            }
        }
    }
    
    closeMobileMenu() {
        const mobileNav = document.getElementById('mobileNav');
        const mobileOverlay = document.getElementById('mobileOverlay');
        const toggle = document.getElementById('mobileMenuToggle');
        
        if (mobileNav && mobileOverlay) {
            mobileNav.classList.remove('show');
            mobileOverlay.classList.remove('show');
            toggle.setAttribute('aria-expanded', 'false');
            document.body.style.overflow = '';
        }
    }
    
    // User dropdown
    toggleUserDropdown() {
        const dropdown = document.getElementById('userDropdown');
        if (dropdown) {
            dropdown.classList.toggle('show');
        }
    }
    
    closeUserDropdown() {
        const dropdown = document.getElementById('userDropdown');
        if (dropdown) {
            dropdown.classList.remove('show');
        }
    }
    
    // Theme toggle
    toggleTheme() {
        const body = document.body;
        const isDark = body.classList.toggle('dark-theme');
        
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
        
        const themeIcon = document.querySelector('.theme-icon');
        if (themeIcon) {
            themeIcon.textContent = isDark ? '☀️' : '🌙';
        }
    }
    
    // Scroll handling
    handleScroll() {
        const backToTop = document.getElementById('backToTop');
        if (backToTop) {
            if (window.pageYOffset > 300) {
                backToTop.style.display = 'flex';
            } else {
                backToTop.style.display = 'none';
            }
        }
    }
    
    scrollToTop() {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    }
    
    // Utility methods
    formatDate(dateString) {
        if (!dateString) return 'Unknown';
        
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
    
    setLastUpdated() {
        const lastUpdatedElement = document.getElementById('lastUpdated');
        if (lastUpdatedElement) {
            const now = new Date();
            lastUpdatedElement.textContent = `Last updated: ${this.formatDate(now)}`;
        }
    }
    
    checkConnectionStatus() {
        const statusIndicator = document.getElementById('statusIndicator');
        const statusText = document.getElementById('statusText');
        
        const updateStatus = () => {
            if (navigator.onLine) {
                if (statusIndicator) statusIndicator.className = 'status-indicator online';
                if (statusText) statusText.textContent = 'Connected';
            } else {
                if (statusIndicator) statusIndicator.className = 'status-indicator offline';
                if (statusText) statusText.textContent = 'Offline';
            }
        };
        
        window.addEventListener('online', updateStatus);
        window.addEventListener('offline', updateStatus);
        updateStatus();
    }
    
    showSuccessMessage(message) {
        this.showToast(message, 'success');
    }
    
    showErrorMessage(message) {
        this.showToast(message, 'error');
    }
    
    showToast(message, type = 'info') {
        // Remove existing toasts
        const existingToasts = document.querySelectorAll('.toast');
        existingToasts.forEach(toast => toast.remove());
        
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <span class="toast-message">${message}</span>
            <button class="toast-close" aria-label="Close">&times;</button>
        `;
        
        document.body.appendChild(toast);
        
        // Show toast
        requestAnimationFrame(() => {
            toast.classList.add('show');
        });
        
        // Auto dismiss after 5 seconds
        setTimeout(() => {
            this.dismissToast(toast);
        }, 5000);
        
        // Close button
        const closeBtn = toast.querySelector('.toast-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.dismissToast(toast));
        }
    }
    
    dismissToast(toast) {
        toast.classList.add('dismissing');
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    }
    
    initTooltips() {
        // Initialize tooltips if needed
    }
    
    initLazyLoading() {
        if ('IntersectionObserver' in window) {
            const images = document.querySelectorAll('img[loading="lazy"]');
            const imageObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const img = entry.target;
                        img.classList.add('loaded');
                        imageObserver.unobserve(img);
                    }
                });
            });
            
            images.forEach(img => imageObserver.observe(img));
        }
    }
    
    initKeyboardNavigation() {
        document.addEventListener('keydown', (e) => {
            // ESC key closes modals and dropdowns
            if (e.key === 'Escape') {
                this.closeUserDropdown();
                this.closeMobileMenu();
                
                const modals = document.querySelectorAll('.modal-overlay');
                modals.forEach(modal => this.closeModal(modal));
            }
        });
    }
    
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize the app
const mlTracker = new MLTracker();

// Global functions for EJS templates
window.initDashboard = function() {
    mlTracker.initDashboard();
};

window.initOrderDetail = function(orderId) {
    mlTracker.initOrderDetail(orderId);
};

// Add CSS for toast notifications and modals
const additionalCSS = `
/* Toast Notifications */
.toast {
    position: fixed;
    top: 20px;
    right: 20px;
    background: var(--bg-primary);
    border: 1px solid var(--border-light);
    border-radius: var(--radius-md);
    padding: var(--space-md) var(--space-lg);
    box-shadow: var(--shadow-lg);
    z-index: var(--z-tooltip);
    display: flex;
    align-items: center;
    gap: var(--space-md);
    min-width: 300px;
    transform: translateX(100%);
    opacity: 0;
    transition: all var(--transition-base);
}

.toast.show {
    transform: translateX(0);
    opacity: 1;
}

.toast.dismissing {
    transform: translateX(100%);
    opacity: 0;
}

.toast-success {
    border-left: 4px solid var(--success-color);
}

.toast-error {
    border-left: 4px solid var(--error-color);
}

.toast-info {
    border-left: 4px solid var(--info-color);
}

.toast-message {
    flex: 1;
    color: var(--text-primary);
}

.toast-close {
    background: none;
    border: none;
    color: var(--text-muted);
    cursor: pointer;
    font-size: 1.2em;
    padding: 0;
    line-height: 1;
}

.toast-close:hover {
    color: var(--text-primary);
}

/* Modal */
.modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: var(--bg-overlay);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: var(--z-modal);
    opacity: 0;
    visibility: hidden;
    transition: all var(--transition-base);
}

.modal-overlay.show {
    opacity: 1;
    visibility: visible;
}

.modal-overlay.closing {
    opacity: 0;
    visibility: hidden;
}

.modal-dialog {
    background: var(--bg-primary);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-xl);
    max-width: 600px;
    width: 90vw;
    max-height: 80vh;
    overflow: hidden;
    transform: scale(0.9) translateY(-20px);
    transition: transform var(--transition-base);
}

.modal-overlay.show .modal-dialog {
    transform: scale(1) translateY(0);
}

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: var(--space-lg);
    border-bottom: 1px solid var(--border-light);
}

.modal-header h3 {
    margin: 0;
}

.modal-close {
    background: none;
    border: none;
    font-size: 1.5em;
    cursor: pointer;
    color: var(--text-muted);
    padding: var(--space-sm);
    line-height: 1;
}

.modal-close:hover {
    color: var(--text-primary);
}

.modal-body {
    padding: var(--space-lg);
    max-height: 60vh;
    overflow-y: auto;
}

.modal-footer {
    padding: var(--space-lg);
    border-top: 1px solid var(--border-light);
    display: flex;
    justify-content: flex-end;
    gap: var(--space-md);
}

/* Tracking Events */
.tracking-events {
    display: flex;
    flex-direction: column;
    gap: var(--space-md);
}

.tracking-event {
    padding: var(--space-md);
    border: 1px solid var(--border-light);
    border-radius: var(--radius-md);
    background: var(--bg-secondary);
}

.event-date {
    font-weight: 600;
    color: var(--text-primary);
    margin-bottom: var(--space-xs);
}

.event-description {
    color: var(--text-secondary);
    margin-bottom: var(--space-xs);
}

.event-location {
    font-size: var(--font-size-sm);
    color: var(--text-muted);
}

@keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 768px) {
    .toast {
        right: 10px;
        left: 10px;
        min-width: auto;
        transform: translateY(-100%);
    }
    
    .toast.show {
        transform: translateY(0);
    }
    
    .toast.dismissing {
        transform: translateY(-100%);
    }
    
    .modal-dialog {
        width: 95vw;
        margin: var(--space-md);
    }
}
`;

// Inject additional CSS
const style = document.createElement('style');
style.textContent = additionalCSS;
document.head.appendChild(style);