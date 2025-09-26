// Advanced Search Platform - Main JavaScript
class SearchApp {
    constructor() {
        this.currentMode = 'basic';
        this.searchData = this.generateMockData();
        this.searchHistory = JSON.parse(localStorage.getItem('searchHistory') || '[]');
        this.searchAnalytics = {
            totalSearches: 1247,
            successRate: 94.5,
            avgResponseTime: 156,
            activeUsers: 23
        };
        this.currentResults = [];
        this.currentFilters = {};
        this.currentPage = 1;
        this.resultsPerPage = 12;
        
        this.init();
    }

    init() {
        this.initParticleSystem();
        this.initEventListeners();
        this.initAnimations();
        this.updateAnalytics();
        this.initPerformanceChart();
        
        // Initialize page-specific functionality
        if (document.getElementById('resultsContainer')) {
            this.initResultsPage();
        }
    }

    // Particle System for Background
    initParticleSystem() {
        const canvas = document.getElementById('particleCanvas');
        if (!canvas) return;

        new p5((p) => {
            let particles = [];
            
            p.setup = () => {
                p.createCanvas(canvas.offsetWidth, canvas.offsetHeight);
                
                // Create particles
                for (let i = 0; i < 50; i++) {
                    particles.push({
                        x: p.random(p.width),
                        y: p.random(p.height),
                        vx: p.random(-0.5, 0.5),
                        vy: p.random(-0.5, 0.5),
                        size: p.random(2, 6),
                        opacity: p.random(0.1, 0.3)
                    });
                }
            };
            
            p.draw = () => {
                p.clear();
                
                // Update and draw particles
                particles.forEach(particle => {
                    particle.x += particle.vx;
                    particle.y += particle.vy;
                    
                    // Wrap around edges
                    if (particle.x < 0) particle.x = p.width;
                    if (particle.x > p.width) particle.x = 0;
                    if (particle.y < 0) particle.y = p.height;
                    if (particle.y > p.height) particle.y = 0;
                    
                    // Draw particle
                    p.fill(255, 255, 255, particle.opacity * 255);
                    p.noStroke();
                    p.circle(particle.x, particle.y, particle.size);
                });
                
                // Draw connections
                particles.forEach((particle, i) => {
                    particles.slice(i + 1).forEach(other => {
                        const distance = p.dist(particle.x, particle.y, other.x, other.y);
                        if (distance < 100) {
                            p.stroke(255, 255, 255, (1 - distance / 100) * 50);
                            p.strokeWeight(1);
                            p.line(particle.x, particle.y, other.x, other.y);
                        }
                    });
                });
            };
            
            p.windowResized = () => {
                p.resizeCanvas(canvas.offsetWidth, canvas.offsetHeight);
            };
        }, canvas);
    }

    // Event Listeners
    initEventListeners() {
        // Search mode toggles
        document.querySelectorAll('.mode-toggle').forEach(button => {
            button.addEventListener('click', (e) => {
                this.switchSearchMode(e.target.id.replace('Mode', ''));
            });
        });

        // Search input
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.handleSearchInput(e.target.value);
            });
            
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.performSearch(e.target.value);
                }
            });
        }

        // Search button
        const searchButton = document.getElementById('searchButton');
        if (searchButton) {
            searchButton.addEventListener('click', () => {
                const input = document.getElementById('searchInput');
                if (input && input.value.trim()) {
                    this.performSearch(input.value.trim());
                }
            });
        }

        // Search examples
        document.querySelectorAll('.search-example').forEach(button => {
            button.addEventListener('click', (e) => {
                const query = e.target.dataset.query;
                const searchInput = document.getElementById('searchInput');
                if (searchInput) {
                    searchInput.value = query;
                    this.performSearch(query);
                }
            });
        });

        // Boolean operators
        document.querySelectorAll('.boolean-op').forEach(button => {
            button.addEventListener('click', (e) => {
                const op = e.target.dataset.op;
                this.insertBooleanOperator(op);
            });
        });

        // Demo search items
        document.querySelectorAll('.demo-search-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const demo = e.currentTarget.dataset.demo;
                this.runDemoSearch(demo);
            });
        });

        // Filter event listeners (for results page)
        this.initFilterListeners();
    }

    initFilterListeners() {
        // Category filters
        document.querySelectorAll('.category-filter').forEach(filter => {
            filter.addEventListener('change', () => {
                this.updateFilters();
            });
        });

        // Brand filters
        document.querySelectorAll('.brand-filter').forEach(filter => {
            filter.addEventListener('change', () => {
                this.updateFilters();
            });
        });

        // Rating filters
        document.querySelectorAll('.rating-filter').forEach(filter => {
            filter.addEventListener('change', () => {
                this.updateFilters();
            });
        });

        // Price range
        const priceRange = document.getElementById('priceRange');
        if (priceRange) {
            priceRange.addEventListener('input', (e) => {
                document.getElementById('priceValue').textContent = e.target.value;
                this.updateFilters();
            });
        }

        // Sort dropdown
        const sortSelect = document.getElementById('sortSelect');
        if (sortSelect) {
            sortSelect.addEventListener('change', () => {
                this.sortResults();
            });
        }

        // View toggle
        document.querySelectorAll('.view-toggle').forEach(toggle => {
            toggle.addEventListener('click', (e) => {
                this.toggleView(e.target.id);
            });
        });

        // Clear filters
        const clearFilters = document.getElementById('clearFilters');
        if (clearFilters) {
            clearFilters.addEventListener('click', () => {
                this.clearAllFilters();
            });
        }
    }

    // Search Mode Management
    switchSearchMode(mode) {
        this.currentMode = mode;
        
        // Update active button
        document.querySelectorAll('.mode-toggle').forEach(btn => {
            btn.classList.remove('active');
        });
        document.getElementById(mode + 'Mode').classList.add('active');

        // Update search container styling
        const searchContainer = document.querySelector('.search-mode-basic').parentElement;
        searchContainer.className = searchContainer.className.replace(/search-mode-\w+/, `search-mode-${mode}`);

        // Show/hide advanced panel
        const advancedPanel = document.getElementById('advancedPanel');
        if (advancedPanel) {
            if (mode === 'advanced') {
                advancedPanel.classList.remove('hidden');
                anime({
                    targets: advancedPanel,
                    opacity: [0, 1],
                    translateY: [-20, 0],
                    duration: 300,
                    easing: 'easeOutCubic'
                });
            } else {
                advancedPanel.classList.add('hidden');
            }
        }

        // Animate mode switch
        anime({
            targets: searchContainer,
            scale: [0.98, 1],
            duration: 200,
            easing: 'easeOutCubic'
        });
    }

    // Search Input Handling
    handleSearchInput(value) {
        if (this.currentMode === 'medium' || this.currentMode === 'advanced') {
            this.showAutocomplete(value);
        }
    }

    showAutocomplete(query) {
        const dropdown = document.getElementById('autocompleteDropdown');
        if (!dropdown || query.length < 2) {
            dropdown.classList.add('hidden');
            return;
        }

        const suggestions = this.generateSuggestions(query);
        
        dropdown.innerHTML = suggestions.map(suggestion => `
            <div class="suggestion-item px-4 py-3 cursor-pointer border-b border-gray-100 last:border-b-0" 
                 data-suggestion="${suggestion.text}">
                <div class="flex items-center justify-between">
                    <div>
                        <div class="font-medium text-gray-800">${suggestion.text}</div>
                        <div class="text-sm text-gray-500">${suggestion.category}</div>
                    </div>
                    <div class="text-xs text-gray-400">${suggestion.type}</div>
                </div>
            </div>
        `).join('');

        // Add click listeners to suggestions
        dropdown.querySelectorAll('.suggestion-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const suggestion = e.currentTarget.dataset.suggestion;
                document.getElementById('searchInput').value = suggestion;
                dropdown.classList.add('hidden');
                this.performSearch(suggestion);
            });
        });

        dropdown.classList.remove('hidden');
        
        // Animate dropdown appearance
        anime({
            targets: dropdown,
            opacity: [0, 1],
            translateY: [-10, 0],
            duration: 200,
            easing: 'easeOutCubic'
        });
    }

    generateSuggestions(query) {
        const suggestions = [];
        
        // Add search history suggestions
        this.searchHistory
            .filter(item => item.toLowerCase().includes(query.toLowerCase()))
            .slice(0, 3)
            .forEach(item => {
                suggestions.push({
                    text: item,
                    category: 'Recent Search',
                    type: 'History'
                });
            });

        // Add product suggestions
        this.searchData.products
            .filter(product => product.name.toLowerCase().includes(query.toLowerCase()))
            .slice(0, 4)
            .forEach(product => {
                suggestions.push({
                    text: product.name,
                    category: product.category,
                    type: 'Product'
                });
            });

        // Add popular searches
        const popularSearches = [
            'wireless headphones', 'gaming laptop', 'smartphone', 'running shoes',
            'summer dress', 'bluetooth speaker', 'smart watch', 'camera'
        ];
        
        popularSearches
            .filter(search => search.toLowerCase().includes(query.toLowerCase()) && !suggestions.some(s => s.text === search))
            .slice(0, 2)
            .forEach(search => {
                suggestions.push({
                    text: search,
                    category: 'Popular Search',
                    type: 'Trending'
                });
            });

        return suggestions.slice(0, 8);
    }

    // Search Execution
    performSearch(query) {
        if (!query.trim()) return;

        // Add to search history
        this.addToSearchHistory(query);
        
        // Update analytics
        this.searchAnalytics.totalSearches++;
        this.updateAnalytics();

        // Hide autocomplete
        const dropdown = document.getElementById('autocompleteDropdown');
        if (dropdown) dropdown.classList.add('hidden');

        // Perform search based on mode
        let results = [];
        
        switch (this.currentMode) {
            case 'basic':
                results = this.performBasicSearch(query);
                break;
            case 'medium':
                results = this.performMediumSearch(query);
                break;
            case 'advanced':
                results = this.performAdvancedSearch(query);
                break;
        }

        // Navigate to results page or update current page
        if (!document.getElementById('resultsContainer')) {
            window.location.href = `results.html?q=${encodeURIComponent(query)}&mode=${this.currentMode}`;
        } else {
            this.displayResults(results);
        }
    }

    performBasicSearch(query) {
        return this.searchData.products.filter(product => 
            product.name.toLowerCase().includes(query.toLowerCase()) ||
            product.description.toLowerCase().includes(query.toLowerCase())
        );
    }

    performMediumSearch(query) {
        const results = this.performBasicSearch(query);
        
        // Add fuzzy matching for medium search
        const fuzzyResults = this.searchData.products.filter(product => {
            const productText = (product.name + ' ' + product.description).toLowerCase();
            const queryWords = query.toLowerCase().split(' ');
            
            return queryWords.some(word => {
                return this.calculateLevenshteinDistance(productText, word) <= 2;
            });
        });

        // Merge and deduplicate results
        return [...new Set([...results, ...fuzzyResults])];
    }

    performAdvancedSearch(query) {
        // Parse boolean operators
        const parsedQuery = this.parseBooleanQuery(query);
        return this.executeBooleanSearch(parsedQuery);
    }

    parseBooleanQuery(query) {
        // Simple boolean query parser
        const operators = ['AND', 'OR', 'NOT'];
        const tokens = query.split(/\s+/);
        const stack = [];
        let current = [];

        tokens.forEach(token => {
            if (operators.includes(token.toUpperCase())) {
                current.push(token.toUpperCase());
            } else {
                current.push(token);
            }
        });

        return current;
    }

    executeBooleanSearch(parsedQuery) {
        let results = [];
        let currentOperation = 'OR';
        
        parsedQuery.forEach(token => {
            if (token === 'AND') {
                currentOperation = 'AND';
            } else if (token === 'OR') {
                currentOperation = 'OR';
            } else if (token === 'NOT') {
                currentOperation = 'NOT';
            } else {
                const termResults = this.performBasicSearch(token);
                
                switch (currentOperation) {
                    case 'AND':
                        results = results.filter(item => termResults.includes(item));
                        break;
                    case 'OR':
                        results = [...new Set([...results, ...termResults])];
                        break;
                    case 'NOT':
                        results = results.filter(item => !termResults.includes(item));
                        break;
                }
            }
        });

        return results;
    }

    // Results Display
    displayResults(results) {
        this.currentResults = results;
        this.currentPage = 1;
        
        const container = document.getElementById('resultsContainer');
        const resultsCount = document.getElementById('resultsCount');
        const searchTime = document.getElementById('searchTime');
        const noResultsState = document.getElementById('noResultsState');
        
        if (!container) return;

        // Update results info
        if (resultsCount) resultsCount.textContent = results.length;
        if (searchTime) searchTime.textContent = `(${(Math.random() * 0.5 + 0.1).toFixed(2)} seconds)`;

        if (results.length === 0) {
            container.classList.add('hidden');
            if (noResultsState) noResultsState.classList.remove('hidden');
            return;
        }

        if (noResultsState) noResultsState.classList.add('hidden');
        container.classList.remove('hidden');

        // Apply filters and pagination
        const filteredResults = this.applyFilters(results);
        const paginatedResults = this.paginateResults(filteredResults);
        
        this.renderResults(paginatedResults);
        this.renderPagination(filteredResults.length);
        this.updateFilterCounts(results);
    }

    renderResults(results) {
        const container = document.getElementById('resultsContainer');
        const isListView = document.getElementById('listView')?.classList.contains('active');
        
        if (isListView) {
            container.className = 'space-y-4';
        } else {
            container.className = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6';
        }

        container.innerHTML = results.map(result => {
            if (isListView) {
                return this.renderListResult(result);
            } else {
                return this.renderGridResult(result);
            }
        }).join('');

        // Add fade-in animation
        anime({
            targets: '.result-card',
            opacity: [0, 1],
            translateY: [20, 0],
            delay: anime.stagger(100),
            duration: 600,
            easing: 'easeOutCubic'
        });
    }

    renderGridResult(result) {
        return `
            <div class="result-card p-6 rounded-2xl border border-gray-200">
                <div class="aspect-w-16 aspect-h-9 mb-4">
                    <img src="${result.image}" alt="${result.name}" class="w-full h-48 object-cover rounded-lg">
                </div>
                <div class="flex items-start justify-between mb-2">
                    <h3 class="text-lg font-semibold text-gray-800 line-clamp-2">${result.name}</h3>
                    <span class="text-lg font-bold text-secondary ml-2">$${result.price}</span>
                </div>
                <p class="text-sm text-gray-600 mb-3 line-clamp-2">${result.description}</p>
                <div class="flex items-center justify-between mb-4">
                    <div class="flex items-center space-x-2">
                        <div class="flex text-yellow-400">
                            ${'★'.repeat(Math.floor(result.rating))}${'☆'.repeat(5 - Math.floor(result.rating))}
                        </div>
                        <span class="text-sm text-gray-600">${result.rating} (${result.reviews})</span>
                    </div>
                    <span class="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full capitalize">${result.category}</span>
                </div>
                <div class="flex space-x-2">
                    <button class="flex-1 bg-accent text-white px-4 py-2 rounded-lg font-semibold hover:bg-accent/90 transition-colors" onclick="this.textContent='Added!'">
                        Add to Cart
                    </button>
                    <button class="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors" onclick="this.textContent='♥'">
                        ♡
                    </button>
                </div>
            </div>
        `;
    }

    renderListResult(result) {
        return `
            <div class="result-card p-6 rounded-2xl border border-gray-200 flex space-x-6">
                <div class="w-32 h-32 flex-shrink-0">
                    <img src="${result.image}" alt="${result.name}" class="w-full h-full object-cover rounded-lg">
                </div>
                <div class="flex-1">
                    <div class="flex items-start justify-between mb-2">
                        <h3 class="text-xl font-semibold text-gray-800">${result.name}</h3>
                        <span class="text-xl font-bold text-secondary ml-4">$${result.price}</span>
                    </div>
                    <p class="text-gray-600 mb-4">${result.description}</p>
                    <div class="flex items-center justify-between">
                        <div class="flex items-center space-x-4">
                            <div class="flex items-center space-x-2">
                                <div class="flex text-yellow-400">
                                    ${'★'.repeat(Math.floor(result.rating))}${'☆'.repeat(5 - Math.floor(result.rating))}
                                </div>
                                <span class="text-sm text-gray-600">${result.rating} (${result.reviews})</span>
                            </div>
                            <span class="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full capitalize">${result.category}</span>
                        </div>
                        <div class="flex space-x-2">
                            <button class="bg-accent text-white px-6 py-2 rounded-lg font-semibold hover:bg-accent/90 transition-colors" onclick="this.textContent='Added!'">
                                Add to Cart
                            </button>
                            <button class="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors" onclick="this.textContent='♥'">
                                ♡
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // Filter Management
    updateFilters() {
        const filters = {};
        
        // Category filters
        const categoryFilters = Array.from(document.querySelectorAll('.category-filter:checked'))
            .map(cb => cb.value);
        if (categoryFilters.length > 0) {
            filters.categories = categoryFilters;
        }

        // Brand filters
        const brandFilters = Array.from(document.querySelectorAll('.brand-filter:checked'))
            .map(cb => cb.value);
        if (brandFilters.length > 0) {
            filters.brands = brandFilters;
        }

        // Rating filter
        const ratingFilter = document.querySelector('.rating-filter:checked');
        if (ratingFilter) {
            filters.minRating = parseFloat(ratingFilter.value);
        }

        // Price range
        const priceRange = document.getElementById('priceRange');
        if (priceRange) {
            filters.maxPrice = parseFloat(priceRange.value);
        }

        this.currentFilters = filters;
        this.applyCurrentFilters();
    }

    applyFilters(results) {
        return results.filter(result => {
            // Category filter
            if (this.currentFilters.categories && !this.currentFilters.categories.includes(result.category)) {
                return false;
            }

            // Brand filter
            if (this.currentFilters.brands && !this.currentFilters.brands.includes(result.brand.toLowerCase())) {
                return false;
            }

            // Rating filter
            if (this.currentFilters.minRating && result.rating < this.currentFilters.minRating) {
                return false;
            }

            // Price filter
            if (this.currentFilters.maxPrice && result.price > this.currentFilters.maxPrice) {
                return false;
            }

            return true;
        });
    }

    applyCurrentFilters() {
        const filteredResults = this.applyFilters(this.currentResults);
        const paginatedResults = this.paginateResults(filteredResults);
        
        this.renderResults(paginatedResults);
        this.renderPagination(filteredResults.length);
        this.updateActiveFilters();
    }

    updateActiveFilters() {
        const activeFiltersContainer = document.getElementById('activeFilters');
        const activeFilterTags = document.getElementById('activeFilterTags');
        
        if (!activeFiltersContainer || !activeFilterTags) return;

        const tags = [];

        // Category tags
        if (this.currentFilters.categories) {
            this.currentFilters.categories.forEach(category => {
                tags.push({
                    type: 'category',
                    value: category,
                    label: category.charAt(0).toUpperCase() + category.slice(1)
                });
            });
        }

        // Brand tags
        if (this.currentFilters.brands) {
            this.currentFilters.brands.forEach(brand => {
                tags.push({
                    type: 'brand',
                    value: brand,
                    label: brand.charAt(0).toUpperCase() + brand.slice(1)
                });
            });
        }

        // Rating tag
        if (this.currentFilters.minRating) {
            tags.push({
                type: 'rating',
                value: this.currentFilters.minRating,
                label: `${this.currentFilters.minRating}+ Stars`
            });
        }

        // Price tag
        if (this.currentFilters.maxPrice) {
            tags.push({
                type: 'price',
                value: this.currentFilters.maxPrice,
                label: `Under $${this.currentFilters.maxPrice}`
            });
        }

        if (tags.length > 0) {
            activeFiltersContainer.classList.remove('hidden');
            activeFilterTags.innerHTML = tags.map(tag => `
                <span class="filter-tag px-3 py-1 rounded-full text-sm font-medium flex items-center space-x-2">
                    <span>${tag.label}</span>
                    <button class="hover:text-red-200 transition-colors" onclick="window.SearchApp.removeFilter('${tag.type}', '${tag.value}')">×</button>
                </span>
            `).join('');
        } else {
            activeFiltersContainer.classList.add('hidden');
        }
    }

    removeFilter(type, value) {
        switch (type) {
            case 'category':
                const categoryCb = document.querySelector(`.category-filter[value="${value}"]`);
                if (categoryCb) categoryCb.checked = false;
                break;
            case 'brand':
                const brandCb = document.querySelector(`.brand-filter[value="${value}"]`);
                if (brandCb) brandCb.checked = false;
                break;
            case 'rating':
                const ratingCb = document.querySelector(`.rating-filter[value="${value}"]`);
                if (ratingCb) ratingCb.checked = false;
                break;
            case 'price':
                const priceRange = document.getElementById('priceRange');
                if (priceRange) priceRange.value = 1000;
                break;
        }
        
        this.updateFilters();
    }

    clearAllFilters() {
        document.querySelectorAll('.category-filter, .brand-filter, .rating-filter').forEach(cb => {
            cb.checked = false;
        });
        
        const priceRange = document.getElementById('priceRange');
        if (priceRange) {
            priceRange.value = 1000;
            document.getElementById('priceValue').textContent = '1000';
        }
        
        this.currentFilters = {};
        this.applyCurrentFilters();
    }

    updateFilterCounts(results) {
        const categories = {};
        results.forEach(result => {
            categories[result.category] = (categories[result.category] || 0) + 1;
        });

        Object.keys(categories).forEach(category => {
            const countElement = document.querySelector(`[data-count="${category}"]`);
            if (countElement) {
                countElement.textContent = `(${categories[category]})`;
            }
        });
    }

    // Pagination
    paginateResults(results) {
        const startIndex = (this.currentPage - 1) * this.resultsPerPage;
        const endIndex = startIndex + this.resultsPerPage;
        return results.slice(startIndex, endIndex);
    }

    renderPagination(totalResults) {
        const pagination = document.getElementById('pagination');
        const pageNumbers = document.getElementById('pageNumbers');
        const prevButton = document.getElementById('prevPage');
        const nextButton = document.getElementById('nextPage');
        
        if (!pagination || !pageNumbers) return;

        const totalPages = Math.ceil(totalResults / this.resultsPerPage);
        
        if (totalPages <= 1) {
            pagination.classList.add('hidden');
            return;
        }

        pagination.classList.remove('hidden');

        // Update prev/next buttons
        if (prevButton) {
            prevButton.disabled = this.currentPage === 1;
            prevButton.onclick = () => this.goToPage(this.currentPage - 1);
        }
        
        if (nextButton) {
            nextButton.disabled = this.currentPage === totalPages;
            nextButton.onclick = () => this.goToPage(this.currentPage + 1);
        }

        // Render page numbers
        let pages = [];
        const maxVisiblePages = 5;
        
        if (totalPages <= maxVisiblePages) {
            pages = Array.from({length: totalPages}, (_, i) => i + 1);
        } else {
            if (this.currentPage <= 3) {
                pages = [1, 2, 3, 4, '...', totalPages];
            } else if (this.currentPage >= totalPages - 2) {
                pages = [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
            } else {
                pages = [1, '...', this.currentPage - 1, this.currentPage, this.currentPage + 1, '...', totalPages];
            }
        }

        pageNumbers.innerHTML = pages.map(page => {
            if (page === '...') {
                return '<span class="px-3 py-2 text-gray-500">...</span>';
            } else {
                return `
                    <button class="px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        page === this.currentPage 
                            ? 'bg-accent text-white' 
                            : 'text-gray-600 hover:bg-gray-100'
                    }" onclick="window.SearchApp.goToPage(${page})">
                        ${page}
                    </button>
                `;
            }
        }).join('');
    }

    goToPage(page) {
        this.currentPage = page;
        const filteredResults = this.applyFilters(this.currentResults);
        const paginatedResults = this.paginateResults(filteredResults);
        this.renderResults(paginatedResults);
        this.renderPagination(filteredResults.length);
        
        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Sorting
    sortResults() {
        const sortSelect = document.getElementById('sortSelect');
        if (!sortSelect) return;

        const sortBy = sortSelect.value;
        let sortedResults = [...this.currentResults];

        switch (sortBy) {
            case 'price-low':
                sortedResults.sort((a, b) => a.price - b.price);
                break;
            case 'price-high':
                sortedResults.sort((a, b) => b.price - a.price);
                break;
            case 'rating':
                sortedResults.sort((a, b) => b.rating - a.rating);
                break;
            case 'newest':
                sortedResults.sort((a, b) => b.id - a.id);
                break;
            default:
                // Relevance - keep original order
                break;
        }

        this.currentResults = sortedResults;
        this.applyCurrentFilters();
    }

    // View Toggle
    toggleView(viewType) {
        document.querySelectorAll('.view-toggle').forEach(toggle => {
            toggle.classList.remove('active');
        });
        
        document.getElementById(viewType).classList.add('active');
        
        const filteredResults = this.applyFilters(this.currentResults);
        const paginatedResults = this.paginateResults(filteredResults);
        this.renderResults(paginatedResults);
    }

    // Demo Search
    runDemoSearch(demoType) {
        const demoQueries = {
            basic: 'wireless headphones',
            medium: 'gaming laptop with good graphics',
            advanced: 'smartphone AND camera NOT tablet'
        };

        const query = demoQueries[demoType];
        const searchInput = document.getElementById('searchInput');
        
        if (searchInput) {
            searchInput.value = query;
        }
        
        // Switch to appropriate mode
        this.switchSearchMode(demoType);
        
        // Perform search
        this.performSearch(query);
        
        // Update demo results
        this.updateDemoResults(demoType, query);
    }

    updateDemoResults(demoType, query) {
        const demoResults = document.getElementById('demoResults');
        if (!demoResults) return;

        const results = this.performSearch(query);
        const limitedResults = results.slice(0, 3);

        demoResults.innerHTML = limitedResults.map(result => `
            <div class="result-card p-4 rounded-xl border border-gray-200">
                <div class="flex items-start space-x-3">
                    <div class="w-12 h-12 bg-gray-200 rounded-lg flex-shrink-0">
                        <img src="${result.image}" alt="${result.name}" class="w-full h-full object-cover rounded-lg">
                    </div>
                    <div class="flex-1">
                        <h4 class="font-semibold text-gray-800">${result.name}</h4>
                        <p class="text-sm text-gray-600">$${result.price} • ${result.rating}★</p>
                    </div>
                </div>
            </div>
        `).join('');

        // Animate results
        anime({
            targets: '#demoResults .result-card',
            opacity: [0, 1],
            translateX: [-20, 0],
            delay: anime.stagger(100),
            duration: 400,
            easing: 'easeOutCubic'
        });
    }

    // Analytics
    updateAnalytics() {
        const totalSearches = document.getElementById('totalSearches');
        const successRate = document.getElementById('successRate');
        const avgResponseTime = document.getElementById('avgResponseTime');
        const activeUsers = document.getElementById('activeUsers');

        if (totalSearches) {
            this.animateNumber(totalSearches, this.searchAnalytics.totalSearches);
        }
        if (successRate) {
            this.animateNumber(successRate, this.searchAnalytics.successRate, '%');
        }
        if (avgResponseTime) {
            this.animateNumber(avgResponseTime, this.searchAnalytics.avgResponseTime, 'ms');
        }
        if (activeUsers) {
            this.animateNumber(activeUsers, this.searchAnalytics.activeUsers);
        }
    }

    animateNumber(element, targetValue, suffix = '') {
        const startValue = parseInt(element.textContent) || 0;
        
        anime({
            targets: { value: startValue },
            value: targetValue,
            duration: 2000,
            easing: 'easeOutCubic',
            update: function(anim) {
                const currentValue = Math.round(anim.animatables[0].target.value);
                element.textContent = currentValue + suffix;
            }
        });
    }

    initPerformanceChart() {
        const chartElement = document.getElementById('performanceChart');
        if (!chartElement) return;

        const chart = echarts.init(chartElement);
        
        // Generate mock performance data
        const hours = Array.from({length: 24}, (_, i) => `${i}:00`);
        const searchData = hours.map(() => Math.floor(Math.random() * 100) + 20);
        const responseTimeData = hours.map(() => Math.floor(Math.random() * 100) + 100);

        const option = {
            backgroundColor: 'transparent',
            tooltip: {
                trigger: 'axis',
                backgroundColor: 'rgba(255, 255, 255, 0.9)',
                borderColor: '#63b3ed',
                textStyle: { color: '#333' }
            },
            legend: {
                data: ['Searches', 'Response Time'],
                textStyle: { color: '#fff' }
            },
            grid: {
                left: '3%',
                right: '4%',
                bottom: '3%',
                containLabel: true
            },
            xAxis: {
                type: 'category',
                boundaryGap: false,
                data: hours,
                axisLine: { lineStyle: { color: '#fff' } },
                axisLabel: { color: '#fff' }
            },
            yAxis: [
                {
                    type: 'value',
                    name: 'Searches',
                    axisLine: { lineStyle: { color: '#63b3ed' } },
                    axisLabel: { color: '#fff' }
                },
                {
                    type: 'value',
                    name: 'Response Time (ms)',
                    axisLine: { lineStyle: { color: '#ed8936' } },
                    axisLabel: { color: '#fff' }
                }
            ],
            series: [
                {
                    name: 'Searches',
                    type: 'line',
                    data: searchData,
                    smooth: true,
                    lineStyle: { color: '#63b3ed' },
                    areaStyle: { color: 'rgba(99, 179, 237, 0.1)' }
                },
                {
                    name: 'Response Time',
                    type: 'line',
                    yAxisIndex: 1,
                    data: responseTimeData,
                    smooth: true,
                    lineStyle: { color: '#ed8936' },
                    areaStyle: { color: 'rgba(237, 137, 54, 0.1)' }
                }
            ]
        };

        chart.setOption(option);
        
        // Resize chart on window resize
        window.addEventListener('resize', () => {
            chart.resize();
        });
    }

    // Animations
    initAnimations() {
        // Fade in elements on scroll
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                }
            });
        }, observerOptions);

        document.querySelectorAll('.fade-in').forEach(el => {
            observer.observe(el);
        });

        // Feature cards hover animation
        document.querySelectorAll('.feature-card').forEach(card => {
            card.addEventListener('mouseenter', () => {
                anime({
                    targets: card,
                    scale: 1.05,
                    duration: 300,
                    easing: 'easeOutCubic'
                });
            });

            card.addEventListener('mouseleave', () => {
                anime({
                    targets: card,
                    scale: 1,
                    duration: 300,
                    easing: 'easeOutCubic'
                });
            });
        });
    }

    // Utility Functions
    addToSearchHistory(query) {
        if (!this.searchHistory.includes(query)) {
            this.searchHistory.unshift(query);
            this.searchHistory = this.searchHistory.slice(0, 10); // Keep only last 10
            localStorage.setItem('searchHistory', JSON.stringify(this.searchHistory));
        }
    }

    calculateLevenshteinDistance(str1, str2) {
        const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));

        for (let i = 0; i <= str1.length; i++) {
            matrix[0][i] = i;
        }

        for (let j = 0; j <= str2.length; j++) {
            matrix[j][0] = j;
        }

        for (let j = 1; j <= str2.length; j++) {
            for (let i = 1; i <= str1.length; i++) {
                const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
                matrix[j][i] = Math.min(
                    matrix[j][i - 1] + 1,
                    matrix[j - 1][i] + 1,
                    matrix[j - 1][i - 1] + indicator
                );
            }
        }

        return matrix[str2.length][str1.length];
    }

    insertBooleanOperator(operator) {
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            const currentValue = searchInput.value;
            const cursorPosition = searchInput.selectionStart;
            const newValue = currentValue.slice(0, cursorPosition) + ` ${operator} ` + currentValue.slice(cursorPosition);
            searchInput.value = newValue;
            searchInput.focus();
            searchInput.setSelectionRange(cursorPosition + operator.length + 2, cursorPosition + operator.length + 2);
        }
    }

    // Mock Data Generation
    generateMockData() {
        const categories = ['electronics', 'fashion', 'home', 'books', 'sports'];
        const brands = ['apple', 'samsung', 'nike', 'sony', 'adidas', 'amazon', 'google', 'microsoft'];
        
        const products = [];
        const productNames = [
            'Wireless Bluetooth Headphones', 'Smart Watch Pro', 'Gaming Laptop X1', 'Running Shoes Ultra',
            'Summer Dress Collection', 'Smartphone Camera Lens', 'Portable Bluetooth Speaker', 'Fitness Tracker',
            'Wireless Mouse', 'USB-C Hub', 'Laptop Stand', 'Phone Case', 'Screen Protector', 'Charging Cable',
            'Power Bank', 'Webcam HD', 'Keyboard Mechanical', 'Monitor 4K', 'Graphics Card', 'Router WiFi'
        ];

        for (let i = 0; i < 50; i++) {
            const category = categories[Math.floor(Math.random() * categories.length)];
            const brand = brands[Math.floor(Math.random() * brands.length)];
            const name = productNames[Math.floor(Math.random() * productNames.length)];
            
            products.push({
                id: i + 1,
                name: `${name} ${i + 1}`,
                category: category,
                brand: brand.charAt(0).toUpperCase() + brand.slice(1),
                price: Math.floor(Math.random() * 500) + 20,
                rating: Math.round((Math.random() * 2 + 3) * 10) / 10,
                reviews: Math.floor(Math.random() * 500) + 10,
                image: `https://via.placeholder.com/300x200/${Math.floor(Math.random()*16777215).toString(16)}/FFFFFF?text=Product+${i+1}`,
                description: `High-quality ${name.toLowerCase()} with advanced features and modern design. Perfect for everyday use.`,
                inStock: Math.random() > 0.1
            });
        }

        return { products };
    }

    // Results Page Initialization
    initResultsPage() {
        const urlParams = new URLSearchParams(window.location.search);
        const query = urlParams.get('q') || '';
        const mode = urlParams.get('mode') || 'basic';
        
        // Set search input value
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.value = query;
        }

        // Update breadcrumb
        const searchQuery = document.getElementById('searchQuery');
        if (searchQuery) {
            searchQuery.textContent = `"${query}"`;
        }

        // Perform search
        this.currentMode = mode;
        const results = this.performSearch(query);
        this.displayResults(results);
    }
}

// Initialize the application
window.SearchApp = new SearchApp();

// Additional Global Functions for Enhanced Functionality
window.UserManager = {
    getCurrentUser: function() {
        return JSON.parse(localStorage.getItem('user') || 'null');
    },
    
    isAuthenticated: function() {
        return this.getCurrentUser() !== null;
    },
    
    logout: function() {
        localStorage.removeItem('user');
        localStorage.removeItem('cart');
        window.location.href = 'signin.html';
    },
    
    updateUI: function() {
        const user = this.getCurrentUser();
        const userNameElements = document.querySelectorAll('#userName');
        const loginLinks = document.querySelectorAll('#loginLink');
        const logoutLinks = document.querySelectorAll('#logoutLink');
        const cartCountElements = document.querySelectorAll('#cartCount');
        
        // Update user name
        userNameElements.forEach(el => {
            el.textContent = user ? user.name : 'Account';
        });
        
        // Show/hide login/logout links
        loginLinks.forEach(el => {
            el.style.display = user ? 'none' : 'block';
        });
        
        logoutLinks.forEach(el => {
            el.style.display = user ? 'block' : 'none';
            el.addEventListener('click', (e) => {
                e.preventDefault();
                this.logout();
            });
        });
        
        // Update cart count
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
        cartCountElements.forEach(el => {
            el.textContent = cartCount;
        });
        
        // Add user menu functionality
        const userMenuButtons = document.querySelectorAll('#userMenuButton');
        userMenuButtons.forEach(button => {
            button.addEventListener('click', () => {
                const dropdown = button.nextElementSibling;
                if (dropdown && dropdown.id === 'userDropdown') {
                    dropdown.classList.toggle('hidden');
                }
            });
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('#userMenu')) {
                document.querySelectorAll('#userDropdown').forEach(dropdown => {
                    dropdown.classList.add('hidden');
                });
            }
        });
    }
};

// Enhanced Cart Management
window.CartManager = {
    getCart: function() {
        return JSON.parse(localStorage.getItem('cart') || '[]');
    },
    
    addToCart: function(product) {
        const cart = this.getCart();
        const existingItem = cart.find(item => item.id === product.id);
        
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            cart.push({
                ...product,
                quantity: 1,
                addedAt: new Date().toISOString()
            });
        }
        
        localStorage.setItem('cart', JSON.stringify(cart));
        window.UserManager.updateUI();
        
        // Show success message
        this.showCartMessage('Item added to cart!');
    },
    
    removeFromCart: function(productId) {
        const cart = this.getCart().filter(item => item.id !== productId);
        localStorage.setItem('cart', JSON.stringify(cart));
        window.UserManager.updateUI();
    },
    
    updateQuantity: function(productId, quantity) {
        const cart = this.getCart();
        const item = cart.find(item => item.id === productId);
        if (item) {
            item.quantity = Math.max(0, quantity);
            if (item.quantity === 0) {
                this.removeFromCart(productId);
            } else {
                localStorage.setItem('cart', JSON.stringify(cart));
                window.UserManager.updateUI();
            }
        }
    },
    
    clearCart: function() {
        localStorage.removeItem('cart');
        window.UserManager.updateUI();
    },
    
    getTotal: function() {
        const cart = this.getCart();
        return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    },
    
    getItemCount: function() {
        const cart = this.getCart();
        return cart.reduce((total, item) => total + item.quantity, 0);
    },
    
    showCartMessage: function(message) {
        // Create and show a temporary message
        const messageDiv = document.createElement('div');
        messageDiv.className = 'fixed top-20 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 transform translate-x-full transition-transform duration-300';
        messageDiv.textContent = message;
        
        document.body.appendChild(messageDiv);
        
        // Animate in
        setTimeout(() => {
            messageDiv.classList.remove('translate-x-full');
        }, 100);
        
        // Animate out and remove
        setTimeout(() => {
            messageDiv.classList.add('translate-x-full');
            setTimeout(() => {
                messageDiv.remove();
            }, 300);
        }, 3000);
    }
};

// Order Management
window.OrderManager = {
    getOrders: function() {
        return JSON.parse(localStorage.getItem('orders') || '[]');
    },
    
    addOrder: function(order) {
        const orders = this.getOrders();
        orders.unshift({
            ...order,
            id: order.id || 'ORD-' + Date.now(),
            createdAt: new Date().toISOString()
        });
        localStorage.setItem('orders', JSON.stringify(orders));
        return orders[0];
    },
    
    getOrder: function(orderId) {
        const orders = this.getOrders();
        return orders.find(order => order.id === orderId);
    },
    
    updateOrderStatus: function(orderId, status) {
        const orders = this.getOrders();
        const orderIndex = orders.findIndex(order => order.id === orderId);
        if (orderIndex !== -1) {
            orders[orderIndex].status = status;
            localStorage.setItem('orders', JSON.stringify(orders));
            return orders[orderIndex];
        }
        return null;
    }
};

// Initialize enhanced functionality when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Update UI with user and cart information
    window.UserManager.updateUI();
    
    // Add cart functionality to result cards
    document.addEventListener('click', function(e) {
        if (e.target.textContent === 'Add to Cart' || e.target.textContent === 'Added!') {
            e.preventDefault();
            
            if (e.target.textContent === 'Added!') return;
            
            // Find the product data from the card
            const card = e.target.closest('.result-card');
            if (card) {
                const productName = card.querySelector('h3, h4').textContent;
                const productPrice = parseFloat(card.querySelector('.text-secondary, .text-lg.font-bold').textContent.replace('$', ''));
                const productImage = card.querySelector('img').src;
                
                const product = {
                    id: Date.now() + Math.random(),
                    name: productName,
                    price: productPrice,
                    image: productImage,
                    brand: 'Unknown',
                    rating: 4.5
                };
                
                window.CartManager.addToCart(product);
                e.target.textContent = 'Added!';
                setTimeout(() => {
                    e.target.textContent = 'Add to Cart';
                }, 2000);
            }
        }
        
        // Handle wishlist/favorite buttons
        if (e.target.textContent === '♡' || e.target.textContent === '♥') {
            e.preventDefault();
            e.target.textContent = e.target.textContent === '♡' ? '♥' : '♡';
        }
    });
    
    // Add checkout functionality
    document.addEventListener('click', function(e) {
        if (e.target.textContent === 'Proceed to Checkout') {
            if (!window.UserManager.isAuthenticated()) {
                e.preventDefault();
                alert('Please sign in to proceed with checkout.');
                window.location.href = 'signin.html?redirect=cart.html';
            }
        }
    });
    
    // Add payment processing
    document.addEventListener('click', function(e) {
        if (e.target.textContent === 'Complete Payment' || e.target.textContent === 'Pay') {
            if (!window.UserManager.isAuthenticated()) {
                e.preventDefault();
                alert('Please sign in to make a payment.');
                window.location.href = 'signin.html?redirect=payment.html';
            }
        }
    });
});