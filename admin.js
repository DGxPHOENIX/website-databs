// ── CONSTANTS ──
const JSONBIN_API_KEY = "$2a$10$2rVsDY5gclMYVjtVZATCTu/nA3fsaJDdP2AF4HW4MUK5GedZbAwEW";
const JSONBIN_BIN_ID  = "69afd8a9ef73d7764563d15f";
const ADMIN_PASSWORD = "storeadmin123";
const STORAGE_KEY    = "maison_products";

// ── STATE ──
let editingId     = null;
let deletingId    = null;

// ── DOM REFS ──
const gate          = document.getElementById("gate");
const adminWrap     = document.getElementById("adminWrap");
const passwordInput = document.getElementById("passwordInput");
const loginBtn      = document.getElementById("loginBtn");
const gateError     = document.getElementById("gateError");
const logoutBtn     = document.getElementById("logoutBtn");

const tabProducts   = document.getElementById("tab-products");
const tabAdd        = document.getElementById("tab-add");
const navItems      = document.querySelectorAll(".nav-item");
const tabTitle      = document.getElementById("tabTitle");
const tabSub        = document.getElementById("tabSub");

const productTableBody = document.getElementById("productTableBody");
const noProducts       = document.getElementById("noProducts");

const fieldName     = document.getElementById("fieldName");
const fieldPrice    = document.getElementById("fieldPrice");
const fieldImage    = document.getElementById("fieldImage");
const fieldStock    = document.getElementById("fieldStock");
const saveProductBtn   = document.getElementById("saveProductBtn");
const cancelEditBtn    = document.getElementById("cancelEditBtn");
const formTitle        = document.getElementById("formTitle");
const formFeedback     = document.getElementById("formFeedback");
const imgPreview       = document.getElementById("imgPreview");
const imgPreviewWrap   = document.getElementById("imgPreviewWrap");

const deleteOverlay    = document.getElementById("deleteOverlay");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
const cancelDeleteBtn  = document.getElementById("cancelDeleteBtn");

// ── HELPERS ──
async function getProducts() {
  const response = await fetch(
    `https://api.jsonbin.io/v3/b/${JSONBIN_BIN_ID}/latest`,
    {
      headers: {
        "X-Master-Key": JSONBIN_API_KEY
      }
    }
  );
  const data = await response.json();
  return Array.isArray(data.record) ? data.record : [];
}

async function saveProducts(products) {
  await fetch(
    `https://api.jsonbin.io/v3/b/${JSONBIN_BIN_ID}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "X-Master-Key": JSONBIN_API_KEY
      },
      body: JSON.stringify(products)
    }
  );
}

function generateId() {
  return Date.now();
}

function showFeedback(msg, type = "success") {
  formFeedback.textContent = msg;
  formFeedback.className   = "form-feedback " + type;
  setTimeout(() => {
    formFeedback.textContent = "";
    formFeedback.className   = "form-feedback";
  }, 3000);
}

function clearForm() {
  fieldName.value  = "";
  fieldPrice.value = "";
  fieldImage.value = "";
  fieldStock.value = "";
  imgPreview.src   = "";
  imgPreviewWrap.style.display = "none";
  editingId        = null;
  formTitle.textContent        = "Add New Product";
  saveProductBtn.textContent   = "Save Product";
  cancelEditBtn.style.display  = "none";
  formFeedback.textContent     = "";
}

// ── AUTH ──
function tryLogin() {
  const val = passwordInput.value.trim();
  if (val === ADMIN_PASSWORD) {
    gate.style.display      = "none";
    adminWrap.style.display = "flex";
    renderTable();
  } else {
    gateError.classList.add("show");
    passwordInput.value = "";
    passwordInput.focus();
    setTimeout(() => gateError.classList.remove("show"), 2500);
  }
}

loginBtn.addEventListener("click", tryLogin);

passwordInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") tryLogin();
});

logoutBtn.addEventListener("click", () => {
  adminWrap.style.display = "none";
  gate.style.display      = "flex";
  passwordInput.value     = "";
});

// ── TAB NAVIGATION ──
navItems.forEach((item) => {
  item.addEventListener("click", (e) => {
    e.preventDefault();
    const tab = item.dataset.tab;
    switchTab(tab);
  });
});

function switchTab(tab) {
  navItems.forEach((n) => n.classList.remove("active"));
  document.querySelector(`[data-tab="${tab}"]`).classList.add("active");

  tabProducts.style.display = "none";
  tabAdd.style.display      = "none";

  if (tab === "products") {
    tabProducts.style.display = "block";
    tabTitle.textContent      = "All Products";
    tabSub.textContent        = "Manage your store inventory.";
    renderTable();
  } else if (tab === "add") {
    tabAdd.style.display  = "block";
    tabTitle.textContent  = editingId ? "Edit Product" : "Add Product";
    tabSub.textContent    = editingId
      ? "Update the product details below."
      : "Fill in the details to add a new product.";
  }
}

// ── RENDER TABLE ──
function renderTable() {
  const products = getProducts();
  productTableBody.innerHTML = "";

  if (products.length === 0) {
    noProducts.style.display = "block";
    return;
  }

  noProducts.style.display = "none";

  products.forEach((p) => {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>
        <img
          class="table-img"
          src="${p.image}"
          alt="${p.name}"
          onerror="this.src='https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=200&q=60'"
        />
      </td>
      <td><div class="table-name">${p.name}</div></td>
      <td>$${parseFloat(p.price).toFixed(2)}</td>
      <td>
        <div style="display:flex; align-items:center; gap:8px;">
          <input
            class="stock-input ${p.stock === 0 ? "stock-zero" : ""}"
            type="number"
            min="0"
            value="${p.stock}"
            data-id="${p.id}"
          />
          <button class="btn-stock-save" data-id="${p.id}">Update</button>
        </div>
      </td>
      <td>
        <div class="table-actions">
          <button class="btn-edit"   data-id="${p.id}">Edit</button>
          <button class="btn-delete" data-id="${p.id}">Delete</button>
        </div>
      </td>
    `;

    productTableBody.appendChild(tr);
  });

  // Stock update buttons
  document.querySelectorAll(".btn-stock-save").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id    = parseInt(btn.dataset.id);
      const input = document.querySelector(`.stock-input[data-id="${id}"]`);
      const newStock = parseInt(input.value);

      if (isNaN(newStock) || newStock < 0) {
        input.style.borderColor = "#c0392b";
        setTimeout(() => input.style.borderColor = "", 1500);
        return;
      }

      const products = getProducts();
      const product  = products.find((p) => p.id === id);
      if (product) {
        product.stock = newStock;
        saveProducts(products);
        renderTable();
        showStockToast("Stock updated successfully.");
      }
    });
  });

  // Edit buttons
  document.querySelectorAll(".btn-edit").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id      = parseInt(btn.dataset.id);
      const products = getProducts();
      const product  = products.find((p) => p.id === id);
      if (!product) return;

      editingId            = id;
      fieldName.value      = product.name;
      fieldPrice.value     = product.price;
      fieldImage.value     = product.image;
      fieldStock.value     = product.stock;

      // Show preview
      if (product.image) {
        imgPreview.src               = product.image;
        imgPreviewWrap.style.display = "block";
      }

      formTitle.textContent       = "Edit Product";
      saveProductBtn.textContent  = "Update Product";
      cancelEditBtn.style.display = "inline-block";

      switchTab("add");
    });
  });

  // Delete buttons
  document.querySelectorAll(".btn-delete").forEach((btn) => {
    btn.addEventListener("click", () => {
      deletingId = parseInt(btn.dataset.id);
      deleteOverlay.classList.add("open");
    });
  });
}

// ── STOCK TOAST ──
function showStockToast(msg) {
  let toast = document.getElementById("stockToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "stockToast";
    toast.style.cssText = `
      position: fixed;
      bottom: 28px;
      right: 28px;
      background: #1a1a1a;
      color: #fff;
      padding: 12px 22px;
      border-radius: 50px;
      font-size: 12px;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      font-family: 'Jost', sans-serif;
      box-shadow: 0 8px 28px rgba(0,0,0,0.18);
      z-index: 9999;
      opacity: 0;
      transition: opacity 0.3s ease;
    `;
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.style.opacity = "1";
  setTimeout(() => { toast.style.opacity = "0"; }, 2500);
}

// ── IMAGE PREVIEW ON URL INPUT ──
fieldImage.addEventListener("input", () => {
  const url = fieldImage.value.trim();
  if (url) {
    imgPreview.src               = url;
    imgPreviewWrap.style.display = "block";
  } else {
    imgPreviewWrap.style.display = "none";
  }
});

// ── SAVE / UPDATE PRODUCT ──
saveProductBtn.addEventListener("click", () => {
  const name  = fieldName.value.trim();
  const price = parseFloat(fieldPrice.value);
  const image = fieldImage.value.trim();
  const stock = parseInt(fieldStock.value);

  // Validation
  if (!name) {
    showFeedback("Please enter a product name.", "error"); return;
  }
  if (isNaN(price) || price < 0) {
    showFeedback("Please enter a valid price.", "error"); return;
  }
  if (!image) {
    showFeedback("Please enter an image URL.", "error"); return;
  }
  if (isNaN(stock) || stock < 0) {
    showFeedback("Please enter a valid stock quantity.", "error"); return;
  }

  const products = getProducts();

  if (editingId !== null) {
    // UPDATE existing
    const idx = products.findIndex((p) => p.id === editingId);
    if (idx !== -1) {
      products[idx] = { id: editingId, name, price, image, stock };
      saveProducts(products);
      showFeedback("Product updated successfully.", "success");
      clearForm();
      switchTab("products");
    }
  } else {
    // ADD new
    const newProduct = { id: generateId(), name, price, image, stock };
    products.push(newProduct);
    saveProducts(products);
    showFeedback("Product added successfully.", "success");
    clearForm();
    switchTab("products");
  }
});

// ── CANCEL EDIT ──
cancelEditBtn.addEventListener("click", () => {
  clearForm();
  switchTab("products");
});

// ── DELETE CONFIRM ──
confirmDeleteBtn.addEventListener("click", () => {
  if (deletingId === null) return;

  const products = getProducts().filter((p) => p.id !== deletingId);
  saveProducts(products);
  deletingId = null;
  deleteOverlay.classList.remove("open");
  renderTable();
  showStockToast("Product deleted.");
});

cancelDeleteBtn.addEventListener("click", () => {
  deletingId = null;
  deleteOverlay.classList.remove("open");
});

deleteOverlay.addEventListener("click", (e) => {
  if (e.target === deleteOverlay) {
    deletingId = null;
    deleteOverlay.classList.remove("open");
  }
});