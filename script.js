// ── DEFAULT PRODUCTS (loaded only if localStorage is empty) ──
const JSONBIN_API_KEY = "$2a$10$2rVsDY5gclMYVjtVZATCTu/nA3fsaJDdP2AF4HW4MUK5GedZbAwEW";
const JSONBIN_BIN_ID  = "69afd8a9ef73d7764563d15f";
const defaultProducts = [
  {
    id: 1,
    name: "Linen Overshirt",
    price: 89.00,
    image: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=600&q=80",
    stock: 8
  },
  {
    id: 2,
    name: "Tailored Trousers",
    price: 115.00,
    image: "https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=600&q=80",
    stock: 5
  },
  {
    id: 3,
    name: "Classic White Tee",
    price: 45.00,
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&q=80",
    stock: 12
  },
  {
    id: 4,
    name: "Wool Blend Coat",
    price: 229.00,
    image: "https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?w=600&q=80",
    stock: 3
  },
  {
    id: 5,
    name: "Silk Slip Dress",
    price: 139.00,
    image: "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600&q=80",
    stock: 0
  },
  {
    id: 6,
    name: "Cashmere Knit",
    price: 175.00,
    image: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=600&q=80",
    stock: 6
  }
];

// ── LOAD PRODUCTS FROM localStorage ──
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
  const products = data.record;

  if (!Array.isArray(products) || products.length === 0) {
    await saveProducts(defaultProducts);
    return defaultProducts;
  }

  return products;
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

// ── RENDER PRODUCTS TO GRID ──
async function renderProducts() {
  const grid = document.getElementById("productGrid");
  const emptyState = document.getElementById("emptyState");
  const products = await getProducts();

  grid.innerHTML = "";

  if (products.length === 0) {
    emptyState.style.display = "block";
    return;
  }

  emptyState.style.display = "none";

  products.forEach((product) => {
    const isOutOfStock = product.stock === 0;

    const card = document.createElement("div");
    card.className = "product-card";
    card.innerHTML = `
      <div class="product-img-wrap">
        <img
          src="${product.image}"
          alt="${product.name}"
          onerror="this.src='https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=600&q=80'"
        />
      </div>
      <div class="product-info">
        <div class="product-name">${product.name}</div>
        <div class="product-price">$${parseFloat(product.price).toFixed(2)}</div>
        <div class="product-stock ${isOutOfStock ? "out" : ""}">
          ${isOutOfStock ? "Out of Stock" : `In Stock — ${product.stock} left`}
        </div>
        <button
          class="btn-buy"
          ${isOutOfStock ? "disabled" : ""}
          data-id="${product.id}"
          data-name="${product.name}"
          data-price="$${parseFloat(product.price).toFixed(2)}"
        >
          ${isOutOfStock ? "Unavailable" : "Buy Now"}
        </button>
      </div>
    `;

    grid.appendChild(card);
  });

  // Attach buy button events
  document.querySelectorAll(".btn-buy:not(:disabled)").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openModal(
        btn.dataset.id,
        btn.dataset.name,
        btn.dataset.price
      );
    });
  });
}

// ── MODAL LOGIC ──
const overlay = document.getElementById("modalOverlay");
const modalClose = document.getElementById("modalClose");
const purchaseForm = document.getElementById("purchaseForm");
const successMsg = document.getElementById("successMsg");
const closeSuccess = document.getElementById("closeSuccess");

let currentProductId = null;

function openModal(id, name, price) {
  currentProductId = id;
  document.getElementById("orderProduct").value = name;
  document.getElementById("orderPrice").value = price;
  document.getElementById("customerName").value = "";
  document.getElementById("customerEmail").value = "";
  purchaseForm.style.display = "block";
  successMsg.classList.remove("show");
  overlay.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  overlay.classList.remove("open");
  document.body.style.overflow = "";
  currentProductId = null;
}

modalClose.addEventListener("click", closeModal);
closeSuccess.addEventListener("click", closeModal);

overlay.addEventListener("click", (e) => {
  if (e.target === overlay) closeModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

// ── FORM SUBMISSION ──
purchaseForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const submitBtn = purchaseForm.querySelector(".btn-submit");
  submitBtn.textContent = "Placing Order...";
  submitBtn.disabled = true;

  const formData = new FormData(purchaseForm);

  try {
    const response = await fetch(purchaseForm.action, {
      method: "POST",
      body: formData,
      headers: { Accept: "application/json" }
    });

    if (response.ok) {
      // Decrease stock in localStorage
      await decreaseStock(currentProductId);

      // Show success
      purchaseForm.style.display = "none";
      successMsg.classList.add("show");

      // Re-render grid to reflect stock change
      renderProducts();
    } else {
      alert("Something went wrong. Please try again.");
    }
  } catch (err) {
    alert("Network error. Please check your connection.");
  } finally {
    submitBtn.textContent = "Place Order";
    submitBtn.disabled = false;
  }
});

// ── DECREASE STOCK AFTER PURCHASE ──
async function decreaseStock(id) {
  const products = await getProducts();
  const product = products.find((p) => p.id == id);
  if (product && product.stock > 0) {
    product.stock -= 1;
    await saveProducts(products);
  }
}

// ── INIT ──
document.addEventListener("DOMContentLoaded", async () => {
  await renderProducts();
});