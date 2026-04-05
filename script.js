// LocalStorage Key
const STORAGE_KEY = 'super_shopping_list';

// Selectores
const shoppingForm = document.getElementById('shopping-form');
const itemInput = document.getElementById('item-input');
const quantityInput = document.getElementById('quantity-input');
const priceInput = document.getElementById('price-input');
const shoppingList = document.getElementById('shopping-list');
const totalPriceEl = document.getElementById('total-price');
const clearListBtn = document.getElementById('clear-list');

// Scanner Elements
const startScannerBtn = document.getElementById('start-scanner');
const stopScannerBtn = document.getElementById('stop-scanner');
const scannerContainer = document.getElementById('scanner-container');
const captureBtn = document.getElementById('capture-photo'); 
const photoCanvas = document.getElementById('photo-canvas');
const photoPreviewContainer = document.getElementById('photo-preview-container');
const photoPreviewImg = document.getElementById('photo-preview');
const removePhotoBtn = document.getElementById('remove-photo');

let html5QrCode;
let currentPhotoBase64 = null;

// Cargar items desde localStorage al iniciar
let items = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

// --- Funciones de Foto y Escaneo ---
const capturePhoto = () => {
    const video = document.querySelector('#reader video');
    if (video) {
        photoCanvas.width = video.videoWidth;
        photoCanvas.height = video.videoHeight;
        const context = photoCanvas.getContext('2d');
        context.drawImage(video, 0, 0, photoCanvas.width, photoCanvas.height);
        
        // Comprimir para no saturar LocalStorage
        currentPhotoBase64 = photoCanvas.toDataURL('image/jpeg', 0.5); 
        photoPreviewImg.src = currentPhotoBase64;
        photoPreviewContainer.style.display = 'block';
        stopScanner();
    }
};

const removePhoto = () => {
    currentPhotoBase64 = null;
    photoPreviewContainer.style.display = 'none';
};

removePhotoBtn.addEventListener('click', removePhoto);
captureBtn.addEventListener('click', capturePhoto);

const onScanSuccess = (decodedText, decodedResult) => {
    // Cuando detecta el código, lo pone en el input del producto
    itemInput.value = decodedText;
    stopScanner();
    // Opcional: Sonido o vibración para confirmar
    if (navigator.vibrate) navigator.vibrate(100);
    priceInput.focus();
};

const startScanner = async () => {
    scannerContainer.style.display = 'block';
    html5QrCode = new Html5Qrcode("reader");
    
    const config = { fps: 10, qrbox: { width: 250, height: 250 } };
    
    try {
        await html5QrCode.start({ facingMode: "environment" }, config, onScanSuccess);
    } catch (err) {
        console.error("Error al iniciar cámara:", err);
        alert("No se pudo acceder a la cámara. Asegúrate de dar permisos.");
        scannerContainer.style.display = 'none';
    }
};

const stopScanner = async () => {
    if (html5QrCode) {
        await html5QrCode.stop();
        html5QrCode = null;
    }
    scannerContainer.style.display = 'none';
};

startScannerBtn.addEventListener('click', startScanner);
stopScannerBtn.addEventListener('click', stopScanner);

// --- Lógica de la Lista ---

// Función para guardar en localStorage
const saveToLocalStorage = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
};


// Función para formatear moneda
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
};

// Función para calcular y renderizar el total
const renderTotal = () => {
    const total = items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
    totalPriceEl.textContent = formatCurrency(total);
};

// Función para renderizar la lista completa
const renderList = () => {
    shoppingList.innerHTML = '';
    
    items.forEach((item, index) => {
        const itemTotal = item.quantity * item.price;
        const li = document.createElement('li');
        li.className = `shopping-item ${item.completed ? 'completed' : ''}`;
        
        const photoHtml = item.photo ? `<img src="${item.photo}" class="item-thumb">` : '';

        li.innerHTML = `
            <div class="item-info" onclick="toggleComplete(${index})">
                <div class="item-main-info">
                   ${photoHtml}
                   <strong>${item.name}</strong>
                </div>
                <div class="item-details">
                    ${item.quantity} x $${formatCurrency(item.price)} = <strong>$${formatCurrency(itemTotal)}</strong>
                </div>
            </div>
            <button class="delete-btn" onclick="removeItem(${index})">×</button>
        `;
        
        shoppingList.appendChild(li);
    });

    renderTotal();
};

// Agregar un nuevo item
shoppingForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const itemName = itemInput.value.trim();
    const quantity = parseFloat(quantityInput.value);
    const price = parseFloat(priceInput.value);

    if (itemName && !isNaN(quantity) && !isNaN(price)) {
        items.push({
            name: itemName,
            quantity: quantity,
            price: price,
            photo: currentPhotoBase64,
            completed: false
        });
        
        itemInput.value = '';
        quantityInput.value = '1';
        priceInput.value = '';
        currentPhotoBase64 = null;
        photoPreviewContainer.style.display = 'none';
        itemInput.focus();

        saveToLocalStorage();
        renderList();
    }
});

// Marcar como completado / Pendiente
window.toggleComplete = (index) => {
    items[index].completed = !items[index].completed;
    saveToLocalStorage();
    renderList();
};

// Eliminar un item
window.removeItem = (index) => {
    items.splice(index, 1);
    saveToLocalStorage();
    renderList();
};

// Vaciar la lista
clearListBtn.addEventListener('click', () => {
    if (items.length === 0) return;
    
    if (confirm('¿Estás seguro de que quieres vaciar toda la lista?')) {
        items = [];
        saveToLocalStorage();
        renderList();
    }
});

// Inicializar la vista
renderList();
