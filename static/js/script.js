document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const imageInput = document.getElementById('imageInput');
    const dropArea = document.getElementById('dropArea');
    const imagePreview = document.getElementById('imagePreview');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const clearBtn = document.getElementById('clearBtn');
    const loading = document.getElementById('loading');
    const resultsContent = document.getElementById('resultsContent');
    const resultsSection = document.getElementById('resultsSection');
    
    // Result elements
    const treeSpecies = document.getElementById('treeSpecies');
    const confidenceValue = document.getElementById('confidenceValue');
    const confidenceFill = document.getElementById('confidenceFill');
    const classId = document.getElementById('classId');
    const statusEl = document.getElementById('status');
    const responseJson = document.getElementById('responseJson');
    
    // API endpoint - Change this if your backend runs on a different port
    const API_URL = 'http://localhost:8000/classify-simple/';
    
    // Current image file
    let currentImageFile = null;
    
    // Drag and drop functionality
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropArea.addEventListener(eventName, preventDefaults, false);
    });
    
    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }
    
    ['dragenter', 'dragover'].forEach(eventName => {
        dropArea.addEventListener(eventName, highlight, false);
    });
    
    ['dragleave', 'drop'].forEach(eventName => {
        dropArea.addEventListener(eventName, unhighlight, false);
    });
    
    function highlight() {
        dropArea.classList.add('drag-over');
    }
    
    function unhighlight() {
        dropArea.classList.remove('drag-over');
    }
    
    dropArea.addEventListener('drop', handleDrop, false);
    
    function handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFiles(files);
    }
    
    // File input change
    imageInput.addEventListener('change', function(e) {
        handleFiles(this.files);
    });
    
    function handleFiles(files) {
        if (files.length > 0) {
            const file = files[0];
            if (file.type.startsWith('image/')) {
                currentImageFile = file;
                displayImagePreview(file);
                analyzeBtn.disabled = false;
                clearBtn.disabled = false;
                resetResults();
            } else {
                alert('Please select an image file (JPG, PNG, etc.)');
            }
        }
    }
    
    function displayImagePreview(file) {
        const reader = new FileReader();
        
        reader.onload = function(e) {
            imagePreview.innerHTML = '';
            const img = document.createElement('img');
            img.src = e.target.result;
            img.alt = 'Leaf preview';
            imagePreview.appendChild(img);
        };
        
        reader.readAsDataURL(file);
    }
    
    // Clear button functionality
    clearBtn.addEventListener('click', function() {
        imageInput.value = '';
        imagePreview.innerHTML = `
            <div class="placeholder">
                <i class="fas fa-leaf"></i>
                <p>No image selected</p>
            </div>
        `;
        currentImageFile = null;
        analyzeBtn.disabled = true;
        clearBtn.disabled = true;
        resetResults();
    });
    
    // Analyze button functionality
    analyzeBtn.addEventListener('click', analyzeImage);
    
    async function analyzeImage() {
        if (!currentImageFile) {
            alert('Please select an image first');
            return;
        }
        
        // Show loading state
        loading.style.display = 'block';
        resultsContent.style.display = 'none';
        statusEl.textContent = 'Processing...';
        
        // Prepare form data
        const formData = new FormData();
        formData.append('image', currentImageFile);
        
        try {
            // Send request to API
            const response = await fetch(API_URL, {
                method: 'POST',
                body: formData
            });
            
            // Parse response
            const data = await response.json();
            
            // Update UI with results
            displayResults(data);
            
            // Update response JSON display
            responseJson.textContent = JSON.stringify(data, null, 2);
            
        } catch (error) {
            console.error('Error:', error);
            statusEl.textContent = 'Error occurred';
            statusEl.style.color = '#f44336';
            
            responseJson.textContent = JSON.stringify({
                error: 'Failed to connect to API',
                details: error.message
            }, null, 2);
            
        } finally {
            // Hide loading
            loading.style.display = 'none';
            resultsContent.style.display = 'grid';
        }
    }
    
    function displayResults(data) {
        if (data.success) {
            // Update tree species
            treeSpecies.textContent = data.predicted_class || 'Unknown';
            treeSpecies.style.color = '#2E7D32';
            
            // Update confidence
            const confidence = data.confidence * 100;
            confidenceValue.textContent = `${confidence.toFixed(1)}%`;
            confidenceFill.style.width = `${confidence}%`;
            
            // Update class ID
            classId.textContent = data.class_id || 'N/A';
            
            // Update status
            statusEl.textContent = 'Analysis Complete';
            statusEl.style.color = '#4CAF50';
            
        } else if (data.error) {
            // Handle error
            treeSpecies.textContent = 'Error';
            treeSpecies.style.color = '#f44336';
            
            confidenceValue.textContent = '0%';
            confidenceFill.style.width = '0%';
            
            classId.textContent = 'N/A';
            
            statusEl.textContent = `Error: ${data.error}`;
            statusEl.style.color = '#f44336';
        }
    }
    
    function resetResults() {
        treeSpecies.textContent = '-';
        treeSpecies.style.color = '#2c3e50';
        
        confidenceValue.textContent = '0%';
        confidenceFill.style.width = '0%';
        
        classId.textContent = '-';
        
        statusEl.textContent = 'Waiting for image...';
        statusEl.style.color = '#2c3e50';
        
        responseJson.textContent = JSON.stringify({
            status: 'No data yet'
        }, null, 2);
        
        loading.style.display = 'none';
        resultsContent.style.display = 'grid';
    }
    
    // Instructions for user
    console.log('Leaf Classification Frontend Loaded');
    console.log('Make sure your Django backend is running on http://localhost:8000');
    console.log('API Endpoint:', API_URL);
    
    // Add keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        // Ctrl + O to open file dialog
        if (e.ctrlKey && e.key === 'o') {
            e.preventDefault();
            imageInput.click();
        }
        
        // Ctrl + A to analyze (when image is selected)
        if (e.ctrlKey && e.key === 'a' && !analyzeBtn.disabled) {
            e.preventDefault();
            analyzeImage();
        }
        
        // Escape to clear
        if (e.key === 'Escape' && !clearBtn.disabled) {
            clearBtn.click();
        }
    });
});